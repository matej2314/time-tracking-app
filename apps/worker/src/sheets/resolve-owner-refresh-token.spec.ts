import { jest } from "@jest/globals";
import {
  encryptGoogleRefreshToken,
  ENV_GOOGLE_TOKEN_ENCRYPTION_KEY,
} from "@time-tracking/shared/crypto";
import {
  resolveOwnerRefreshToken,
  resolveOwnerSheetsAuth,
} from "./resolve-owner-refresh-token";

const KEY = Buffer.alloc(32, 7).toString("base64");

describe("resolveOwnerRefreshToken", () => {
  const previousKey = process.env[ENV_GOOGLE_TOKEN_ENCRYPTION_KEY];

  beforeEach(() => {
    process.env[ENV_GOOGLE_TOKEN_ENCRYPTION_KEY] = KEY;
  });

  afterAll(() => {
    if (previousKey === undefined) {
      delete process.env[ENV_GOOGLE_TOKEN_ENCRYPTION_KEY];
    } else {
      process.env[ENV_GOOGLE_TOKEN_ENCRYPTION_KEY] = previousKey;
    }
  });

  it("throws when user has no googleRefreshToken", async () => {
    const prisma = {
      user: {
        findUnique: jest.fn(async () => ({ googleRefreshToken: null })),
      },
    };

    await expect(
      resolveOwnerRefreshToken(prisma as never, "user-1"),
    ).rejects.toThrow(/Sheets credentials missing for userId=user-1/);
  });

  it("decrypts ciphertext with encryption key", async () => {
    const plaintext = "owner-refresh-token";
    const ciphertext = encryptGoogleRefreshToken(plaintext, KEY);
    const prisma = {
      user: {
        findUnique: jest.fn(async () => ({
          googleRefreshToken: ciphertext,
        })),
      },
    };

    await expect(
      resolveOwnerRefreshToken(prisma as never, "user-1"),
    ).resolves.toBe(plaintext);
  });

  it("wraps decrypt failure with userId", async () => {
    const prisma = {
      user: {
        findUnique: jest.fn(async () => ({
          googleRefreshToken: "not-valid-ciphertext",
        })),
      },
    };

    await expect(
      resolveOwnerRefreshToken(prisma as never, "user-1"),
    ).rejects.toThrow(
      /Sheets credentials undecryptable for userId=user-1 \(check GOOGLE_TOKEN_ENCRYPTION_KEY\)/,
    );
  });
});

describe("resolveOwnerSheetsAuth", () => {
  const previousKey = process.env[ENV_GOOGLE_TOKEN_ENCRYPTION_KEY];
  const previousAdapter = process.env.SHEETS_ADAPTER;

  afterEach(() => {
    if (previousAdapter === undefined) {
      delete process.env.SHEETS_ADAPTER;
    } else {
      process.env.SHEETS_ADAPTER = previousAdapter;
    }
    if (previousKey === undefined) {
      delete process.env[ENV_GOOGLE_TOKEN_ENCRYPTION_KEY];
    } else {
      process.env[ENV_GOOGLE_TOKEN_ENCRYPTION_KEY] = previousKey;
    }
  });

  it("returns undefined for mock without reading user", async () => {
    process.env.SHEETS_ADAPTER = "mock";
    const findUnique = jest.fn(async () => ({ googleRefreshToken: null }));
    const prisma = { user: { findUnique } };

    await expect(
      resolveOwnerSheetsAuth(prisma as never, "user-1"),
    ).resolves.toBeUndefined();
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("returns refreshToken for google adapter", async () => {
    process.env.SHEETS_ADAPTER = "google";
    process.env[ENV_GOOGLE_TOKEN_ENCRYPTION_KEY] = KEY;
    const plaintext = "owner-refresh-token";
    const ciphertext = encryptGoogleRefreshToken(plaintext, KEY);
    const prisma = {
      user: {
        findUnique: jest.fn(async () => ({
          googleRefreshToken: ciphertext,
        })),
      },
    };

    await expect(
      resolveOwnerSheetsAuth(prisma as never, "user-1"),
    ).resolves.toEqual({ refreshToken: plaintext });
  });
});
