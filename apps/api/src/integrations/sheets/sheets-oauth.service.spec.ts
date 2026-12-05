import { jest } from "@jest/globals";
import {
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { OAuth2Client } from "google-auth-library";
import { Prisma } from "@prisma/client";
import { decryptGoogleRefreshToken } from "@time-tracking/shared/crypto";
import { signSheetsOAuthState } from "./oauth-state";
import { SheetsOauthService } from "./sheets-oauth.service";

const ENC_KEY = Buffer.alloc(32, 3).toString("base64");
const USER_ID = "22222222-2222-4222-8222-222222222222";

describe("sheets_oauth_service", () => {
  const prev = {
    jwt: process.env.JWT_SECRET,
    enc: process.env.GOOGLE_TOKEN_ENCRYPTION_KEY,
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    redirect: process.env.GOOGLE_REDIRECT_URI,
  };

  beforeEach(() => {
    process.env.JWT_SECRET = "test-jwt-secret-sheets-oauth";
    process.env.GOOGLE_TOKEN_ENCRYPTION_KEY = ENC_KEY;
    process.env.GOOGLE_CLIENT_ID = "client-id";
    process.env.GOOGLE_CLIENT_SECRET = "client-secret";
    process.env.GOOGLE_REDIRECT_URI = "http://localhost:3000/callback";
  });

  afterAll(() => {
    restoreEnv("JWT_SECRET", prev.jwt);
    restoreEnv("GOOGLE_TOKEN_ENCRYPTION_KEY", prev.enc);
    restoreEnv("GOOGLE_CLIENT_ID", prev.clientId);
    restoreEnv("GOOGLE_CLIENT_SECRET", prev.clientSecret);
    restoreEnv("GOOGLE_REDIRECT_URI", prev.redirect);
  });

  it("createStart rejects missing encryption key before Google redirect", () => {
    delete process.env.GOOGLE_TOKEN_ENCRYPTION_KEY;
    const service = new SheetsOauthService({} as never);
    expect(() => service.createStart(USER_ID)).toThrow(
      ServiceUnavailableException,
    );
  });

  it("completeCallback rejects invalid state", async () => {
    const service = new SheetsOauthService({} as never);
    await expect(
      service.completeCallback("code", "state-a", "state-b"),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("completeCallback rejects missing expected state", async () => {
    const service = new SheetsOauthService({} as never);
    await expect(
      service.completeCallback("code", "state-a", undefined),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("completeCallback stores ciphertext for verified user", async () => {
    const update = jest.fn().mockResolvedValue({});
    const prisma = { user: { update } };
    const service = new SheetsOauthService(prisma as never);
    const state = signSheetsOAuthState(USER_ID);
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
    delete process.env.GOOGLE_TOKEN_ENCRYPTION_KEY;
    const service = new SheetsOauthService({
      user: { update: jest.fn() },
    } as never);
    const state = signSheetsOAuthState(USER_ID);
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
    const service = new SheetsOauthService({ user: { update } } as never);
    const state = signSheetsOAuthState(USER_ID);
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
    const service = new SheetsOauthService({
      user: { findUnique, update },
    } as never);
    const state = signSheetsOAuthState(USER_ID);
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
    const service = new SheetsOauthService({
      user: { findUnique, update: jest.fn() },
    } as never);
    const state = signSheetsOAuthState(USER_ID);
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

function restoreEnv(key: string, value: string | undefined): void {
  if (value === undefined) {
    delete process.env[key];
  } else {
    process.env[key] = value;
  }
}
