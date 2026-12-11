import { PasswordHasher } from "@nestjs/authentication";

/** Osobna polityka względem haseł UI (`AuthService` = logN 14). */
export const API_KEY_HASHER_LOG_N = 12;
/** Defaults PasswordHasher — jawne, bo compact w DB nie niesie polityki. */
export const API_KEY_HASHER_R = 8;
export const API_KEY_HASHER_P = 1;

const PHC_POLICY_PREFIX = /^\$scrypt\$ln=\d{1,2},r=\d{1,3},p=\d{1,3}\$/;

export type ApiKeyHasherPolicy = {
  logN: number;
  r: number;
  p: number;
};

export function apiKeyHasherPolicy(
  logN: number = API_KEY_HASHER_LOG_N,
): ApiKeyHasherPolicy {
  return { logN, r: API_KEY_HASHER_R, p: API_KEY_HASHER_P };
}

export function createApiKeyHasher(
  logN: number = API_KEY_HASHER_LOG_N,
): PasswordHasher {
  const { r, p } = apiKeyHasherPolicy(logN);
  return new PasswordHasher({ logN, r, p });
}

/**
 * PHC z `PasswordHasher.hash` → materiał `salt$digest` (bez `$scrypt$` / ln/r/p).
 * Unexpected encoding → throw (błąd programisty przy create).
 */
export function toCompactKeyHash(encoded: string): string {
  if (!PHC_POLICY_PREFIX.test(encoded)) {
    throw new Error("unexpected api key hash encoding");
  }
  return encoded.replace(PHC_POLICY_PREFIX, "");
}

/**
 * Compact z DB → PHC pod `PasswordHasher.verify`.
 * Legacy PHC / ślad polityki w kolumnie → `undefined` (verify jak unknown; bez dual-read).
 */
export function toEncodedKeyHash(
  compact: string,
  policy: ApiKeyHasherPolicy = apiKeyHasherPolicy(),
): string | undefined {
  if (
    compact.length === 0 ||
    compact.includes("$scrypt$") ||
    /(?:^|[,$])ln=/.test(compact)
  ) {
    return undefined;
  }
  const { logN, r, p } = policy;
  return `$scrypt$ln=${logN},r=${r},p=${p}$${compact}`;
}
