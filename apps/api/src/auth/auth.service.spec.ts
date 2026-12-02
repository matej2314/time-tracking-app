import { jest } from "@jest/globals";
import {
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { PasswordHasher } from "@nestjs/authentication";
import { Prisma } from "@prisma/client";
import type { Response } from "express";
import { AuthService } from "./auth.service";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "./auth.constants";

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
    const service = new AuthService(prisma as never);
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
    const service = new AuthService(prisma as never);
    await expect(
      service.login("demo", "wrong", mockRes()),
    ).rejects.toBeInstanceOf(UnauthorizedException);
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
    const service = new AuthService(prisma as never);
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
  const previousKey = process.env.API_ACCESS_KEY;
  const key = "unit-test-api-access-key";

  beforeEach(() => {
    process.env.API_ACCESS_KEY = key;
  });

  afterAll(() => {
    if (previousKey === undefined) {
      delete process.env.API_ACCESS_KEY;
    } else {
      process.env.API_ACCESS_KEY = previousKey;
    }
  });

  it("returns first user when key matches", async () => {
    const prisma = {
      user: {
        findFirst: jest.fn(async () => ({
          id: "11111111-1111-4111-8111-111111111111",
          login: "demo",
        })),
      },
    };
    const service = new AuthService(prisma as never);
    await expect(service.userFromApiAccessKey(key)).resolves.toEqual({
      id: "11111111-1111-4111-8111-111111111111",
      login: "demo",
    });
  });

  it("returns null on wrong key or length mismatch", async () => {
    const prisma = {
      user: { findFirst: jest.fn(async () => null) },
    };
    const service = new AuthService(prisma as never);
    await expect(service.userFromApiAccessKey("wrong-key")).resolves.toBeNull();
    await expect(service.userFromApiAccessKey("x")).resolves.toBeNull();
    expect(prisma.user.findFirst).not.toHaveBeenCalled();
  });

  it("returns null when key matches but DB has no users", async () => {
    const prisma = {
      user: { findFirst: jest.fn(async () => null) },
    };
    const service = new AuthService(prisma as never);
    await expect(service.userFromApiAccessKey(key)).resolves.toBeNull();
  });
});

describe("auth_register", () => {
  const previousEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = previousEnv;
  });

  function prismaForRegister(opts: {
    count: number;
    created?: { id: string; login: string; passwordHash: string };
  }) {
    const create = jest.fn(
      async (args: { data: { login: string; passwordHash: string } }) => {
        if (!opts.created) {
          throw new Error("create not expected");
        }
        return { ...opts.created, login: args.data.login };
      },
    );
    return {
      create,
      $transaction: jest.fn(
        async (
          fn: (tx: unknown) => Promise<unknown>,
          _options?: { isolationLevel?: string },
        ) => {
          const tx = {
            user: {
              count: jest.fn(async () => opts.count),
              create,
            },
          };
          return fn(tx);
        },
      ),
    };
  }

  it("creates first user in production with hashed password", async () => {
    process.env.NODE_ENV = "production";
    const created = {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      login: "owner@example.com",
      passwordHash: "hash",
    };
    const prisma = prismaForRegister({ count: 0, created });
    const service = new AuthService(prisma as never);
    const user = await service.register("owner@example.com", "secret12");
    expect(user).toEqual({
      id: created.id,
      login: "owner@example.com",
    });
    expect(prisma.$transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    });
    expect(prisma.create).toHaveBeenCalledWith({
      data: {
        login: "owner@example.com",
        passwordHash: expect.any(String),
      },
    });
    const storedHash = (
      prisma.create.mock.calls[0] as [
        { data: { login: string; passwordHash: string } },
      ]
    )[0].data.passwordHash;
    expect(storedHash).not.toBe("secret12");
    expect(storedHash.length).toBeGreaterThan(0);
  });

  it("rejects second user with ConflictException", async () => {
    process.env.NODE_ENV = "production";
    const prisma = prismaForRegister({ count: 1 });
    const service = new AuthService(prisma as never);
    await expect(
      service.register("other@example.com", "secret12"),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.create).not.toHaveBeenCalled();
  });

  it("maps serialization failure to ConflictException", async () => {
    process.env.NODE_ENV = "production";
    const prisma = {
      $transaction: jest.fn(async () => {
        throw new Prisma.PrismaClientKnownRequestError("write conflict", {
          code: "P2034",
          clientVersion: "test",
        });
      }),
    };
    const service = new AuthService(prisma as never);
    await expect(
      service.register("owner@example.com", "secret12"),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it("is unavailable outside production", async () => {
    process.env.NODE_ENV = "development";
    const prisma = prismaForRegister({ count: 0 });
    const service = new AuthService(prisma as never);
    await expect(
      service.register("owner@example.com", "secret12"),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
