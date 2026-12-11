import { jest } from "@jest/globals";
import {
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import { OAuth2Client } from "google-auth-library";
import { Prisma } from "@prisma/client";
import { decryptGoogleRefreshToken } from "@time-tracking/shared/crypto";
import { signSheetsOAuthState } from "./oauth-state";
import { SheetsOauthService } from "./sheets-oauth.service";

const ENC_KEY = Buffer.alloc(32, 3).toString("base64");
const USER_ID = "22222222-2222-4222-8222-222222222222";
const JWT = "test-jwt-secret-sheets-oauth";

function mockConfig(map: Record<string, string | undefined>): ConfigService {
  return {
    get: (key: string) => map[key],
  } as ConfigService;
}

function defaultConfigMap(): Record<string, string | undefined> {
  return {
    JWT_SECRET: JWT,
    GOOGLE_TOKEN_ENCRYPTION_KEY: ENC_KEY,
    GOOGLE_CLIENT_ID: "client-id",
    GOOGLE_CLIENT_SECRET: "client-secret",
    GOOGLE_REDIRECT_URI: "http://localhost:3000/callback",
  };
}

describe("sheets_oauth_service", () => {
  const prevEnc = process.env.GOOGLE_TOKEN_ENCRYPTION_KEY;

  beforeEach(() => {
    // Shared crypto encrypt still reads process.env by default (out of Faza 28).
    process.env.GOOGLE_TOKEN_ENCRYPTION_KEY = ENC_KEY;
  });

  afterAll(() => {
    if (prevEnc === undefined) {
      delete process.env.GOOGLE_TOKEN_ENCRYPTION_KEY;
    } else {
      process.env.GOOGLE_TOKEN_ENCRYPTION_KEY = prevEnc;
    }
  });

  it("createStart rejects missing encryption key before Google redirect", () => {
    const map = defaultConfigMap();
    delete map.GOOGLE_TOKEN_ENCRYPTION_KEY;
    const service = new SheetsOauthService({} as never, mockConfig(map));
    expect(() => service.createStart(USER_ID)).toThrow(
      ServiceUnavailableException,
    );
  });

  it("completeCallback rejects invalid state", async () => {
    const service = new SheetsOauthService(
      {} as never,
      mockConfig(defaultConfigMap()),
    );
    await expect(
      service.completeCallback("code", "state-a", "state-b"),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("completeCallback rejects missing expected state", async () => {
    const service = new SheetsOauthService(
      {} as never,
      mockConfig(defaultConfigMap()),
    );
    await expect(
      service.completeCallback("code", "state-a", undefined),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("completeCallback stores ciphertext for verified user", async () => {
    const update = jest.fn().mockResolvedValue({});
    const prisma = { user: { update } };
    const service = new SheetsOauthService(
      prisma as never,
      mockConfig(defaultConfigMap()),
    );
    const state = signSheetsOAuthState(USER_ID, JWT);
    const getToken = jest
      .spyOn(OAuth2Client.prototype, "getToken")
      .mockResolvedValue({
        tokens: { refresh_token: "plain-refresh-token" },
        res: null,
      } as never);

    try {
      await service.completeCallback("auth-code", state, state);

      expect(getToken).toHaveBeenCalledWith("auth-code");
      expect(update).toHaveBeenCalledTimes(1);
      const arg = update.mock.calls[0][0] as {
        where: { id: string };
        data: { googleRefreshToken: string };
      };
      expect(arg.where.id).toBe(USER_ID);
      expect(arg.data.googleRefreshToken).not.toBe("plain-refresh-token");
      expect(
        decryptGoogleRefreshToken(arg.data.googleRefreshToken, ENC_KEY),
      ).toBe("plain-refresh-token");
      // SoT is DB ciphertext — update is the only persistence side-effect.
      expect(Object.keys(arg.data)).toEqual(["googleRefreshToken"]);
    } finally {
      getToken.mockRestore();
    }
  });

  it("completeCallback rejects missing encryption key before getToken", async () => {
    const map = defaultConfigMap();
    delete map.GOOGLE_TOKEN_ENCRYPTION_KEY;
    const service = new SheetsOauthService(
      {
        user: { update: jest.fn() },
      } as never,
      mockConfig(map),
    );
    const state = signSheetsOAuthState(USER_ID, JWT);
    const getToken = jest.spyOn(OAuth2Client.prototype, "getToken");

    await expect(
      service.completeCallback("auth-code", state, state),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(getToken).not.toHaveBeenCalled();

    getToken.mockRestore();
  });

  it("completeCallback maps missing user to UnauthorizedException", async () => {
    const update = jest.fn().mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("Record to update not found.", {
        code: "P2025",
        clientVersion: "test",
      }),
    );
    const service = new SheetsOauthService(
      { user: { update } } as never,
      mockConfig(defaultConfigMap()),
    );
    const state = signSheetsOAuthState(USER_ID, JWT);
    const getToken = jest
      .spyOn(OAuth2Client.prototype, "getToken")
      .mockResolvedValue({
        tokens: { refresh_token: "plain-refresh-token" },
        res: null,
      } as never);

    await expect(
      service.completeCallback("auth-code", state, state),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    getToken.mockRestore();
  });

  it("completeCallback R1 keeps existing token when Google omits refresh_token", async () => {
    const findUnique = jest
      .fn()
      .mockResolvedValue({ googleRefreshToken: "existing-ciphertext" });
    const update = jest.fn();
    const service = new SheetsOauthService(
      {
        user: { findUnique, update },
      } as never,
      mockConfig(defaultConfigMap()),
    );
    const state = signSheetsOAuthState(USER_ID, JWT);
    const getToken = jest
      .spyOn(OAuth2Client.prototype, "getToken")
      .mockResolvedValue({
        tokens: {},
        res: null,
      } as never);

    try {
      const result = await service.completeCallback("auth-code", state, state);
      expect(result).toEqual({ outcome: "already_linked" });
      expect(findUnique).toHaveBeenCalledWith({
        where: { id: USER_ID },
        select: { googleRefreshToken: true },
      });
      expect(update).not.toHaveBeenCalled();
    } finally {
      getToken.mockRestore();
    }
  });

  it("completeCallback rejects missing refresh_token when user has none stored", async () => {
    const findUnique = jest
      .fn()
      .mockResolvedValue({ googleRefreshToken: null });
    const service = new SheetsOauthService(
      {
        user: { findUnique, update: jest.fn() },
      } as never,
      mockConfig(defaultConfigMap()),
    );
    const state = signSheetsOAuthState(USER_ID, JWT);
    const getToken = jest
      .spyOn(OAuth2Client.prototype, "getToken")
      .mockResolvedValue({
        tokens: {},
        res: null,
      } as never);

    await expect(
      service.completeCallback("auth-code", state, state),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);

    getToken.mockRestore();
  });
});
