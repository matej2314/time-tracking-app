import { jest } from "@jest/globals";
import { ConflictException, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { asApiKeyId, asUserId } from "@time-tracking/shared";
import { ApiKeysService, MAX_API_KEYS_PER_USER } from "./api-keys.service";

const USER_ID = asUserId("11111111-1111-4111-8111-111111111111");
const OTHER_KEY_ID = asApiKeyId("22222222-2222-4222-8222-222222222222");

function prismaWithTx(apiKey: Record<string, unknown>) {
  const prisma = {
    apiKey,
    $transaction: jest.fn(
      async (fn: (tx: { apiKey: typeof apiKey }) => unknown) => fn({ apiKey }),
    ),
  };
  return prisma;
}

describe("ApiKeysService", () => {
  it("create returns meta + plaintext; list omits plaintext and keyHash", async () => {
    const createdAt = new Date("2026-12-11T12:00:00.000Z");
    const apiKey = {
      count: jest.fn(async () => 0),
      create: jest.fn(
        async (args: {
          data: {
            id: string;
            keyName: string;
            keyHash: string;
            userId: string;
          };
        }) => ({
          id: args.data.id,
          keyName: args.data.keyName,
          keyHash: args.data.keyHash,
          createdAt,
        }),
      ),
      findMany: jest.fn(async () => [
        {
          id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          keyName: "mcp",
          createdAt,
        },
      ]),
    };
    const service = new ApiKeysService(prismaWithTx(apiKey) as never);
    const created = await service.create(USER_ID, "mcp");
    expect(created.keyName).toBe("mcp");
    expect(created.plaintext.startsWith("ttak_")).toBe(true);
    expect(created.keyId).toBeTruthy();
    expect(created.createdAt).toBe(createdAt.toISOString());

    const createArg = apiKey.create.mock.calls[0]?.[0] as {
      data: { keyHash: string };
    };
    expect(createArg.data.keyHash.includes("$scrypt$")).toBe(false);
    expect(createArg.data.keyHash.includes("ln=")).toBe(false);

    const listed = await service.list(USER_ID);
    expect(listed).toEqual([
      {
        keyId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        keyName: "mcp",
        createdAt: createdAt.toISOString(),
      },
    ]);
    expect(listed[0]).not.toHaveProperty("plaintext");
    expect(listed[0]).not.toHaveProperty("keyHash");
  });

  it("rejects 4th create with ConflictException", async () => {
    const apiKey = {
      count: jest.fn(async () => MAX_API_KEYS_PER_USER),
      create: jest.fn(),
    };
    const prisma = prismaWithTx(apiKey);
    const service = new ApiKeysService(prisma as never);
    await expect(service.create(USER_ID, "fourth")).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(apiKey.create).not.toHaveBeenCalled();
  });

  it("rejects duplicate keyName with ConflictException", async () => {
    const apiKey = {
      count: jest.fn(async () => 0),
      create: jest.fn(async () => {
        throw new Prisma.PrismaClientKnownRequestError("unique", {
          code: "P2002",
          clientVersion: "test",
        });
      }),
    };
    const service = new ApiKeysService(prismaWithTx(apiKey) as never);
    await expect(service.create(USER_ID, "dup")).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it("delete foreign keyId throws NotFoundException", async () => {
    const prisma = {
      apiKey: {
        deleteMany: jest.fn(async () => ({ count: 0 })),
      },
    };
    const service = new ApiKeysService(prisma as never);
    await expect(service.remove(USER_ID, OTHER_KEY_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
