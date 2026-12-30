import { jest } from "@jest/globals";
import {
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import { PasswordHasher } from "@nestjs/authentication";
import { Prisma } from "@prisma/client";
import type { Response } from "express";
import { AuthService } from "./auth.service";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "./auth.constants";

const REGISTER_OK = "RegPassword1!";

function mockConfig(map: Record<string, string | undefined>): ConfigService {
  return {
    get: (key: string) => map[key],
  } as ConfigService;
}

function mockRes(): Response & {
  cookies: Record<string, string>;
} {
  const cookies: Record<string, string> = {};
  return {
    cookies,
    cookie: jest.fn((name: string, value: string) => {
      cookies[name] = value;
    }),
    clearCookie: jest.fn((name: string) => {
      delete cookies[name];
    }),
  } as unknown as Response & { cookies: Record<string, string> };
}

const JWT_FOR_UNIT =
  process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32
    ? process.env.JWT_SECRET
    : "unit-test-jwt-secret-min-32-characters!";

const unitConfig = () =>
  mockConfig({ JWT_SECRET: JWT_FOR_UNIT, COOKIE_SECURE: "false" });

const noopApiKeys = {
  userIdFromBearerPlaintext: async () => null,
} as never;

describe("auth_login_sets_jwt_cookies", () => {
  it("sets access and refresh cookies on valid login", async () => {
    const hasher = new PasswordHasher({ logN: 10 });
    const passwordHash = await hasher.hash("demo1234");
    const prisma = {
      user: {
        findUnique: jest.fn(async ({ where }: { where: { login: string } }) => {
          if (where.login !== "demo") return null;
          return {
            id: "11111111-1111-4111-8111-111111111111",
            login: "demo",
            passwordHash,
          };
        }),
      },
    };
    const service = new AuthService(prisma as never, noopApiKeys, unitConfig());
    const res = mockRes();
    const user = await service.login("demo", "demo1234", res);
    expect(user.login).toBe("demo");
    expect(res.cookies[ACCESS_COOKIE]).toBeTruthy();
    expect(res.cookies[REFRESH_COOKIE]).toBeTruthy();
  });
});

describe("auth_login_invalid_credentials_rejected", () => {
  it("rejects bad password", async () => {
    const hasher = new PasswordHasher({ logN: 10 });
    const passwordHash = await hasher.hash("demo1234");
    const prisma = {
      user: {
        findUnique: jest.fn(async () => ({
          id: "11111111-1111-4111-8111-111111111111",
          login: "demo",
          passwordHash,
        })),
      },
    };
    const service = new AuthService(prisma as never, noopApiKeys, unitConfig());
    await expect(
      service.login("demo", "wrong", mockRes()),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("password_login_rejects_google_only_user", async () => {
    const prisma = {
      user: {
        findUnique: jest.fn(async () => ({
          id: "11111111-1111-4111-8111-111111111111",
          login: "google-only@example.com",
          passwordHash: null,
        })),
      },
    };
    const service = new AuthService(prisma as never, noopApiKeys, unitConfig());
    await expect(
      service.login("google-only@example.com", "anything", mockRes()),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});

describe("auth_establishSession", () => {
  it("sets tt_access and tt_refresh cookies", () => {
    const service = new AuthService(
      {
        user: { findUnique: jest.fn() },
      } as never,
      noopApiKeys,
      unitConfig(),
    );
    const res = mockRes();
    service.establishSession(res, "11111111-1111-4111-8111-111111111111");
    expect(res.cookies[ACCESS_COOKIE]).toBeTruthy();
    expect(res.cookies[REFRESH_COOKIE]).toBeTruthy();
  });
});

describe("auth_refresh_rotates_or_renews_session", () => {
  it("issues new cookies from valid refresh", async () => {
    const hasher = new PasswordHasher({ logN: 10 });
    const passwordHash = await hasher.hash("demo1234");
    const userId = "11111111-1111-4111-8111-111111111111";
    const prisma = {
      user: {
        findUnique: jest.fn(
          async ({ where }: { where: { login?: string; id?: string } }) => {
            if (where.login === "demo" || where.id === userId) {
              return { id: userId, login: "demo", passwordHash };
            }
            return null;
          },
        ),
      },
    };
    const service = new AuthService(prisma as never, noopApiKeys, unitConfig());
    const loginRes = mockRes();
    await service.login("demo", "demo1234", loginRes);
    const refreshToken = loginRes.cookies[REFRESH_COOKIE];
    const refreshRes = mockRes();
    const user = await service.refresh(refreshToken, refreshRes);
    expect(user.login).toBe("demo");
    expect(refreshRes.cookies[ACCESS_COOKIE]).toBeTruthy();
    expect(refreshRes.cookies[REFRESH_COOKIE]).toBeTruthy();
  });
});

describe("auth_userFromApiAccessKey", () => {
  const userId = "11111111-1111-4111-8111-111111111111";
  const plaintext = "ttak_11111111-1111-4111-8111-111111111111_secret";

  it("returns user when ApiKeysService resolves owner", async () => {
    const prisma = {
      user: {
        findUnique: jest.fn(async () => ({
          id: userId,
          login: "demo",
        })),
      },
    };
    const apiKeys = {
      userIdFromBearerPlaintext: jest.fn(async () => userId),
    };
    const service = new AuthService(
      prisma as never,
      apiKeys as never,
      unitConfig(),
    );
    await expect(service.userFromApiAccessKey(plaintext)).resolves.toEqual({
      id: userId,
      login: "demo",
    });
    expect(apiKeys.userIdFromBearerPlaintext).toHaveBeenCalledWith(plaintext);
  });

  it("returns null on missing bearer or unknown key", async () => {
    const prisma = {
      user: { findUnique: jest.fn(async () => null) },
    };
    const apiKeys = {
      userIdFromBearerPlaintext: jest.fn(async () => null),
    };
    const service = new AuthService(
      prisma as never,
      apiKeys as never,
      unitConfig(),
    );
    await expect(service.userFromApiAccessKey(undefined)).resolves.toBeNull();
    await expect(service.userFromApiAccessKey("wrong")).resolves.toBeNull();
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it("returns null when key resolves but user row is missing", async () => {
    const prisma = {
      user: { findUnique: jest.fn(async () => null) },
    };
    const apiKeys = {
      userIdFromBearerPlaintext: jest.fn(async () => userId),
    };
    const service = new AuthService(
      prisma as never,
      apiKeys as never,
      unitConfig(),
    );
    await expect(service.userFromApiAccessKey(plaintext)).resolves.toBeNull();
  });
});

describe("auth_register", () => {
  const previousEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = previousEnv;
  });

  function prismaForRegister(opts: {
    created?: { id: string; login: string; passwordHash: string };
    onCreate?: (args: {
      data: { login: string; passwordHash: string };
    }) => Promise<never> | never;
  }) {
    const create = jest.fn(
      async (args: { data: { login: string; passwordHash: string } }) => {
        if (opts.onCreate) {
          await opts.onCreate(args);
        }
        if (!opts.created) {
          throw new Error("create not expected");
        }
        return { ...opts.created, login: args.data.login };
      },
    );
    return {
      user: { create },
    };
  }

  it("creates user in production with hashed password", async () => {
    process.env.NODE_ENV = "production";
    const created = {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      login: "owner@example.com",
      passwordHash: "hash",
    };
    const prisma = prismaForRegister({ created });
    const service = new AuthService(prisma as never, noopApiKeys, unitConfig());
    const user = await service.register("owner@example.com", REGISTER_OK);
    expect(user).toEqual({
      id: created.id,
      login: "owner@example.com",
    });
    expect(prisma.user.create).toHaveBeenCalledWith({
      data: {
        login: "owner@example.com",
        passwordHash: expect.any(String),
      },
    });
    const storedHash = (
      prisma.user.create.mock.calls[0] as [
        { data: { login: string; passwordHash: string } },
      ]
    )[0].data.passwordHash;
    expect(storedHash).not.toBe(REGISTER_OK);
    expect(storedHash.length).toBeGreaterThan(0);
  });

  it("allows another user when accounts already exist", async () => {
    process.env.NODE_ENV = "production";
    const created = {
      id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      login: "second@example.com",
      passwordHash: "hash",
    };
    const prisma = prismaForRegister({ created });
    const service = new AuthService(prisma as never, noopApiKeys, unitConfig());
    const user = await service.register("second@example.com", REGISTER_OK);
    expect(user.login).toBe("second@example.com");
    expect(prisma.user.create).toHaveBeenCalled();
  });

  it("maps unique login conflict to ConflictException", async () => {
    process.env.NODE_ENV = "production";
    const prisma = prismaForRegister({
      onCreate: () => {
        throw new Prisma.PrismaClientKnownRequestError("unique", {
          code: "P2002",
          clientVersion: "test",
          meta: { target: ["login"] },
        });
      },
    });
    const service = new AuthService(prisma as never, noopApiKeys, unitConfig());
    await expect(
      service.register("owner@example.com", REGISTER_OK),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it("is unavailable outside production", async () => {
    process.env.NODE_ENV = "development";
    const prisma = prismaForRegister({});
    const service = new AuthService(prisma as never, noopApiKeys, unitConfig());
    await expect(
      service.register("owner@example.com", REGISTER_OK),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe("auth_me_has_sheets_credential_flag", () => {
  it("returns true when googleRefreshToken is set; never exposes the token", async () => {
    const prisma = {
      user: {
        findUnique: jest.fn(
          async ({
            where,
            select,
          }: {
            where: { id: string };
            select: { googleRefreshToken: true };
          }) => {
            expect(where.id).toBe("11111111-1111-4111-8111-111111111111");
            expect(select).toEqual({ googleRefreshToken: true });
            return { googleRefreshToken: "encrypted-secret" };
          },
        ),
      },
    };
    const service = new AuthService(prisma as never, noopApiKeys, unitConfig());
    const flag = await service.findUserCredentialFlag(
      "11111111-1111-4111-8111-111111111111" as never,
    );
    expect(flag).toBe(true);
  });

  it("returns false when googleRefreshToken is null or empty", async () => {
    const prisma = {
      user: {
        findUnique: jest
          .fn()
          .mockResolvedValueOnce({ googleRefreshToken: null })
          .mockResolvedValueOnce({ googleRefreshToken: "" }),
      },
    };
    const service = new AuthService(prisma as never, noopApiKeys, unitConfig());
    await expect(
      service.findUserCredentialFlag(
        "11111111-1111-4111-8111-111111111111" as never,
      ),
    ).resolves.toBe(false);
    await expect(
      service.findUserCredentialFlag(
        "11111111-1111-4111-8111-111111111111" as never,
      ),
    ).resolves.toBe(false);
  });
});

describe("auth_admin", () => {
  const ADMIN = "Admin@example.com";
  const serviceWith = (admin: string | undefined) =>
    new AuthService(
      {} as never,
      noopApiKeys,
      mockConfig({ JWT_SECRET: JWT_FOR_UNIT, ADMIN_EMAIL_ADDRESS: admin }),
    );

  it("matches only the exact login", () => {
    const service = serviceWith(ADMIN);
    expect(service.isAdmin(ADMIN)).toBe(true);
    expect(service.isAdmin("admin@example.com")).toBe(false);
  });

  it("treats unset or empty variable as no admin", () => {
    expect(serviceWith(undefined).isAdmin(ADMIN)).toBe(false);
    expect(serviceWith("").isAdmin("")).toBe(false);
  });
});
