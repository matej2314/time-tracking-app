import { PasswordHasher } from "@nestjs/authentication";

/** Osobna polityka względem haseł UI (`AuthService` = logN 14). */
export const API_KEY_HASHER_LOG_N = 12;

export function createApiKeyHasher(
  logN: number = API_KEY_HASHER_LOG_N,
): PasswordHasher {
  return new PasswordHasher({ logN });
}
