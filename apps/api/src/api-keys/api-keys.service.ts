import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import {
  asApiKeyId,
  asUserId,
  type ApiKeyId,
  type UserId,
} from "@time-tracking/shared";
import { PrismaService } from "../prisma/prisma.service";
import {
  apiKeyHasherPolicy,
  createApiKeyHasher,
  toCompactKeyHash,
  toEncodedKeyHash,
} from "./api-key-hasher";
import {
  generateApiKeyPlaintext,
  parseApiKeyPlaintext,
} from "./api-key-plaintext";

export const MAX_API_KEYS_PER_USER = 3;

export type ApiKeyListItem = {
  keyId: ApiKeyId;
  keyName: string;
  createdAt: string;
};

export type ApiKeyCreated = ApiKeyListItem & {
  plaintext: string;
};

@Injectable()
export class ApiKeysService {
  private readonly hasher = createApiKeyHasher();
  private readonly hasherPolicy = apiKeyHasherPolicy();

  constructor(private readonly prisma: PrismaService) {}

  async list(userId: UserId): Promise<ApiKeyListItem[]> {
    const rows = await this.prisma.apiKey.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { id: true, keyName: true, createdAt: true },
    });
    return rows.map((r) => ({
      keyId: asApiKeyId(r.id),
      keyName: r.keyName,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async create(userId: UserId, keyName: string): Promise<ApiKeyCreated> {
    const trimmed = keyName.trim();
    if (!trimmed) {
      throw new ConflictException("keyName required");
    }
    const { keyId, plaintext } = generateApiKeyPlaintext();
    const keyHash = toCompactKeyHash(await this.hasher.hash(plaintext));
    try {
      const row = await this.prisma.$transaction(async (tx) => {
        const count = await tx.apiKey.count({ where: { userId } });
        if (count >= MAX_API_KEYS_PER_USER) {
          throw new ConflictException("API key limit reached");
        }
        return tx.apiKey.create({
          data: {
            id: keyId,
            keyName: trimmed,
            keyHash,
            userId,
          },
        });
      });
      return {
        keyId: asApiKeyId(row.id),
        keyName: row.keyName,
        createdAt: row.createdAt.toISOString(),
        plaintext,
      };
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        throw new ConflictException("keyName already exists");
      }
      throw err;
    }
  }

  async remove(userId: UserId, keyId: ApiKeyId): Promise<void> {
    const result = await this.prisma.apiKey.deleteMany({
      where: { id: keyId, userId },
    });
    if (result.count === 0) {
      throw new NotFoundException("API key not found");
    }
  }

  /** Lookup Bearera (KROK 4) — O(1) po keyId z formatu plaintextu + verify hash. */
  async userIdFromBearerPlaintext(bearerToken: string): Promise<UserId | null> {
    const parsed = parseApiKeyPlaintext(bearerToken);
    if (!parsed) {
      await this.hasher.verify(bearerToken, undefined);
      return null;
    }
    const row = await this.prisma.apiKey.findUnique({
      where: { id: parsed.keyId },
      select: { keyHash: true, userId: true },
    });
    const encoded = row?.keyHash
      ? toEncodedKeyHash(row.keyHash, this.hasherPolicy)
      : undefined;
    const ok = await this.hasher.verify(parsed.plaintext, encoded);
    if (!ok || !row) {
      return null;
    }
    return asUserId(row.userId);
  }
}
