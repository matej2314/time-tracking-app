import { jest } from "@jest/globals";
import {
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import { OAuth2Client } from "google-auth-library";
import { Prisma } from "@prisma/client";
import { decryptGoogleRefreshToken } from "@time-tracking/shared/crypto";
import { GoogleLoginService } from "./google-login.service";
import { GOOGLE_LOGIN_SCOPES } from "./google-login.constants";
import { signGoogleLoginOAuthState } from "./google-login-oauth-state";

const ENC_KEY = Buffer.alloc(32, 5).toString("base64");
const USER_ID = "33333333-3333-4333-8333-333333333333";
const EMAIL = "google.user@example.com";
const PLAIN_REFRESH = "plain-google-login-refresh";
const JWT = "test-jwt-secret-google-login-min-32-chars";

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
    GOOGLE_LOGIN_REDIRECT_URI: "http://localhost:3000/api/auth/google/callback",
  };
}

describe("google_login_service", () => {
  const prev = {
    nodeEnv: process.env.NODE_ENV,
    enc: process.env.GOOGLE_TOKEN_ENCRYPTION_KEY,
  };

  beforeEach(() => {
    process.env.NODE_ENV = "production";
    // Shared crypto encrypt still reads process.env by default (out of Faza 28).
    process.env.GOOGLE_TOKEN_ENCRYPTION_KEY = ENC_KEY;
  });

  afterAll(() => {
    if (prev.nodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = prev.nodeEnv;
    }
    if (prev.enc === undefined) {
      delete process.env.GOOGLE_TOKEN_ENCRYPTION_KEY;
    } else {
      process.env.GOOGLE_TOKEN_ENCRYPTION_KEY = prev.enc;
    }
  });

  it("createStart rejects outside production", () => {
    process.env.NODE_ENV = "development";
    const service = new GoogleLoginService(
      {} as never,
      mockConfig(defaultConfigMap()),
    );
    expect(() => service.createStart()).toThrow(NotFoundException);
  });

  it("createStart uses identity + Sheets scopes", () => {
    const service = new GoogleLoginService(
      {} as never,
      mockConfig(defaultConfigMap()),
    );
    const generateAuthUrl = jest
      .spyOn(OAuth2Client.prototype, "generateAuthUrl")
      .mockReturnValue("https://accounts.google.com/o/oauth2/v2/auth?x=1");

    try {
      const start = service.createStart();
      expect(start.authUrl).toContain("accounts.google.com");
      expect(start.state.length).toBeGreaterThan(0);
      expect(generateAuthUrl).toHaveBeenCalledWith(
        expect.objectContaining({
          access_type: "offline",
          prompt: "consent",
          scope: [...GOOGLE_LOGIN_SCOPES],
        }),
      );
    } finally {
      generateAuthUrl.mockRestore();
    }
  });

  it("completeCallback creates passwordless user and stores ciphertext", async () => {
    const create = jest.fn().mockResolvedValue({
      id: USER_ID,
      login: EMAIL,
      passwordHash: null,
      googleRefreshToken: null,
    });
    const update = jest.fn().mockResolvedValue({});
    const findUnique = jest.fn().mockResolvedValue(null);
    const prisma = { user: { findUnique, create, update } };
    const service = new GoogleLoginService(
      prisma as never,
      mockConfig(defaultConfigMap()),
    );
    const state = signGoogleLoginOAuthState(JWT);

    const getToken = jest
      .spyOn(OAuth2Client.prototype, "getToken")
      .mockResolvedValue({
        tokens: { id_token: "id-token", refresh_token: PLAIN_REFRESH },
        res: null,
      } as never);
    const verifyIdToken = jest
      .spyOn(OAuth2Client.prototype, "verifyIdToken")
      .mockResolvedValue({
        getPayload: () => ({ email: EMAIL, email_verified: true }),
      } as never);

    try {
      const result = await service.completeCallback("auth-code", state, state);

      expect(result.user).toEqual({ id: USER_ID, login: EMAIL });
      expect(create).toHaveBeenCalledWith({
        data: { login: EMAIL, passwordHash: null },
      });
      expect(update).toHaveBeenCalledTimes(1);
      const arg = update.mock.calls[0][0] as {
        where: { id: string };
        data: { googleRefreshToken: string };
      };
      expect(arg.where.id).toBe(USER_ID);
      expect(arg.data.googleRefreshToken).not.toBe(PLAIN_REFRESH);
      expect(
        decryptGoogleRefreshToken(arg.data.googleRefreshToken, ENC_KEY),
      ).toBe(PLAIN_REFRESH);
    } finally {
      getToken.mockRestore();
      verifyIdToken.mockRestore();
    }
  });

  it("completeCallback reuses existing login without second create", async () => {
    const existingCipher = "existing-cipher";
    const findUnique = jest.fn().mockResolvedValue({
      id: USER_ID,
      login: EMAIL,
      passwordHash: "hash",
      googleRefreshToken: existingCipher,
    });
    const create = jest.fn();
    const update = jest.fn().mockResolvedValue({});
    const service = new GoogleLoginService(
      {
        user: { findUnique, create, update },
      } as never,
      mockConfig(defaultConfigMap()),
    );
    const state = signGoogleLoginOAuthState(JWT);

    const getToken = jest
      .spyOn(OAuth2Client.prototype, "getToken")
      .mockResolvedValue({
        tokens: { id_token: "id-token", refresh_token: PLAIN_REFRESH },
        res: null,
      } as never);
    const verifyIdToken = jest
      .spyOn(OAuth2Client.prototype, "verifyIdToken")
      .mockResolvedValue({
        getPayload: () => ({ email: EMAIL, email_verified: true }),
      } as never);

    try {
      const result = await service.completeCallback("auth-code", state, state);
      expect(result.user.login).toBe(EMAIL);
      expect(create).not.toHaveBeenCalled();
      expect(update).toHaveBeenCalled();
    } finally {
      getToken.mockRestore();
      verifyIdToken.mockRestore();
    }
  });

  it("completeCallback resolves create race on P2002 to existing user", async () => {
    const existing = {
      id: USER_ID,
      login: EMAIL,
      passwordHash: null,
      googleRefreshToken: null,
    };
    const findUnique = jest
      .fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(existing);
    const create = jest.fn().mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("unique", {
        code: "P2002",
        clientVersion: "test",
        meta: { target: ["login"] },
      }),
    );
    const update = jest.fn().mockResolvedValue({});
    const service = new GoogleLoginService(
      {
        user: { findUnique, create, update },
      } as never,
      mockConfig(defaultConfigMap()),
    );
    const state = signGoogleLoginOAuthState(JWT);

    const getToken = jest
      .spyOn(OAuth2Client.prototype, "getToken")
      .mockResolvedValue({
        tokens: { id_token: "id-token", refresh_token: PLAIN_REFRESH },
        res: null,
      } as never);
    const verifyIdToken = jest
      .spyOn(OAuth2Client.prototype, "verifyIdToken")
      .mockResolvedValue({
        getPayload: () => ({ email: EMAIL, email_verified: true }),
      } as never);

    try {
      const result = await service.completeCallback("auth-code", state, state);
      expect(result.user).toEqual({ id: USER_ID, login: EMAIL });
      expect(create).toHaveBeenCalledTimes(1);
      expect(findUnique).toHaveBeenCalledTimes(2);
      expect(update).toHaveBeenCalled();
    } finally {
      getToken.mockRestore();
      verifyIdToken.mockRestore();
    }
  });

  it("completeCallback allows missing refresh when SoT already exists (R1)", async () => {
    const findUnique = jest.fn().mockResolvedValue({
      id: USER_ID,
      login: EMAIL,
      passwordHash: null,
      googleRefreshToken: "already-there",
    });
    const update = jest.fn();
    const service = new GoogleLoginService(
      {
        user: { findUnique, create: jest.fn(), update },
      } as never,
      mockConfig(defaultConfigMap()),
    );
    const state = signGoogleLoginOAuthState(JWT);

    const getToken = jest
      .spyOn(OAuth2Client.prototype, "getToken")
      .mockResolvedValue({
        tokens: { id_token: "id-token" },
        res: null,
      } as never);
    const verifyIdToken = jest
      .spyOn(OAuth2Client.prototype, "verifyIdToken")
      .mockResolvedValue({
        getPayload: () => ({ email: EMAIL, email_verified: true }),
      } as never);

    try {
      await expect(
        service.completeCallback("auth-code", state, state),
      ).resolves.toEqual({
        user: { id: USER_ID, login: EMAIL },
      });
      expect(update).not.toHaveBeenCalled();
    } finally {
      getToken.mockRestore();
      verifyIdToken.mockRestore();
    }
  });

  it("completeCallback rejects missing refresh without SoT", async () => {
    const findUnique = jest.fn().mockResolvedValue({
      id: USER_ID,
      login: EMAIL,
      passwordHash: null,
      googleRefreshToken: null,
    });
    const service = new GoogleLoginService(
      {
        user: { findUnique, create: jest.fn(), update: jest.fn() },
      } as never,
      mockConfig(defaultConfigMap()),
    );
    const state = signGoogleLoginOAuthState(JWT);

    const getToken = jest
      .spyOn(OAuth2Client.prototype, "getToken")
      .mockResolvedValue({
        tokens: { id_token: "id-token" },
        res: null,
      } as never);
    const verifyIdToken = jest
      .spyOn(OAuth2Client.prototype, "verifyIdToken")
      .mockResolvedValue({
        getPayload: () => ({ email: EMAIL, email_verified: true }),
      } as never);

    try {
      await expect(
        service.completeCallback("auth-code", state, state),
      ).rejects.toBeInstanceOf(ServiceUnavailableException);
    } finally {
      getToken.mockRestore();
      verifyIdToken.mockRestore();
    }
  });

  it("completeCallback rejects missing id_token", async () => {
    const service = new GoogleLoginService(
      {
        user: { findUnique: jest.fn() },
      } as never,
      mockConfig(defaultConfigMap()),
    );
    const state = signGoogleLoginOAuthState(JWT);
    const getToken = jest
      .spyOn(OAuth2Client.prototype, "getToken")
      .mockResolvedValue({
        tokens: { refresh_token: PLAIN_REFRESH },
        res: null,
      } as never);

    try {
      await expect(
        service.completeCallback("auth-code", state, state),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    } finally {
      getToken.mockRestore();
    }
  });

  it("completeCallback rejects unverified email", async () => {
    const service = new GoogleLoginService(
      {
        user: { findUnique: jest.fn() },
      } as never,
      mockConfig(defaultConfigMap()),
    );
    const state = signGoogleLoginOAuthState(JWT);
    const getToken = jest
      .spyOn(OAuth2Client.prototype, "getToken")
      .mockResolvedValue({
        tokens: { id_token: "id-token", refresh_token: PLAIN_REFRESH },
        res: null,
      } as never);
    const verifyIdToken = jest
      .spyOn(OAuth2Client.prototype, "verifyIdToken")
      .mockResolvedValue({
        getPayload: () => ({ email: EMAIL, email_verified: false }),
      } as never);

    try {
      await expect(
        service.completeCallback("auth-code", state, state),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    } finally {
      getToken.mockRestore();
      verifyIdToken.mockRestore();
    }
  });

  it("completeCallback rejects outside production", async () => {
    process.env.NODE_ENV = "test";
    const service = new GoogleLoginService(
      {} as never,
      mockConfig(defaultConfigMap()),
    );
    await expect(
      service.completeCallback("c", "s", "s"),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
