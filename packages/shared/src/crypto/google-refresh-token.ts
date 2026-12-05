import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm" as const;
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;
const KEY_LENGTH = 32;

export const ENV_GOOGLE_TOKEN_ENCRYPTION_KEY =
  "GOOGLE_TOKEN_ENCRYPTION_KEY" as const;

function resolveEncryptionKey(
  rawKey: string | undefined = process.env[ENV_GOOGLE_TOKEN_ENCRYPTION_KEY],
): Buffer {
  if (!rawKey) {
    throw new Error(`${ENV_GOOGLE_TOKEN_ENCRYPTION_KEY} is not set`);
  }
  const key = Buffer.from(rawKey, "base64");
  if (key.length !== KEY_LENGTH) {
    throw new Error(
      `${ENV_GOOGLE_TOKEN_ENCRYPTION_KEY} must decode to ${KEY_LENGTH} bytes (base64)`,
    );
  }
  return key;
}

/** Encrypt plaintext refresh token → DB ciphertext (base64url). */
export function encryptGoogleRefreshToken(
  plaintext: string,
  rawKey?: string,
): string {
  if (plaintext.length === 0) {
    throw new Error("refresh token plaintext must be non-empty");
  }
  const key = resolveEncryptionKey(rawKey);
  const iv = randomBytes(IV_LENGTH);
  const gcm = { authTagLength: AUTH_TAG_LENGTH };
  const cipher = createCipheriv(ALGORITHM, key, iv, gcm);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, encrypted]).toString("base64url");
}

/** Decrypt DB ciphertext → plaintext refresh token. */
export function decryptGoogleRefreshToken(
  ciphertext: string,
  rawKey?: string,
): string {
  if (ciphertext.length === 0) {
    throw new Error("refresh token ciphertext must be non-empty");
  }
  const key = resolveEncryptionKey(rawKey);
  const buf = Buffer.from(ciphertext, "base64url");
  if (buf.length <= IV_LENGTH + AUTH_TAG_LENGTH) {
    throw new Error("refresh token ciphertext is truncated");
  }
  const iv = buf.subarray(0, IV_LENGTH);
  const authTag = buf.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
  const encrypted = buf.subarray(IV_LENGTH + AUTH_TAG_LENGTH);
  const gcm = { authTagLength: AUTH_TAG_LENGTH };
  const decipher = createDecipheriv(ALGORITHM, key, iv, gcm);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString(
    "utf8",
  );
}
