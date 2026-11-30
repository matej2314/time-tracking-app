import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  ENV_GOOGLE_REFRESH_TOKEN,
  GOOGLE_ENV_FILENAME,
} from "./sheets-oauth.constants";
import { findMonorepoRoot } from "./find-monorepo-root";

/**
 * Upsert keys in monorepo root `.env.google` only.
 * Never writes Vault-managed `.env`. Does not log values.
 */
export function upsertGoogleEnvKeys(
  entries: Readonly<Record<string, string>>,
  startDir: string = process.cwd(),
): string {
  const root = findMonorepoRoot(startDir);
  const envPath = join(root, GOOGLE_ENV_FILENAME);
  const existing = existsSync(envPath) ? readFileSync(envPath, "utf8") : "";
  const lines = existing.length > 0 ? existing.split(/\r?\n/) : [];
  const keys = new Set(Object.keys(entries));
  const next: string[] = [];

  for (const line of lines) {
    const match = /^([A-Za-z_][A-Za-z0-9_]*)=/.exec(line);
    if (match && keys.has(match[1]!)) {
      continue;
    }
    next.push(line);
  }

  while (next.length > 0 && next[next.length - 1] === "") {
    next.pop();
  }

  for (const [key, value] of Object.entries(entries)) {
    next.push(`${key}=${escapeEnvValue(value)}`);
  }
  next.push("");

  writeFileSync(envPath, next.join("\n"), { encoding: "utf8", mode: 0o600 });
  return envPath;
}

/** Convenience: persist refresh token from OAuth callback. */
export function upsertGoogleRefreshToken(
  refreshToken: string,
  startDir?: string,
): string {
  return upsertGoogleEnvKeys(
    { [ENV_GOOGLE_REFRESH_TOKEN]: refreshToken },
    startDir,
  );
}

function escapeEnvValue(value: string): string {
  if (/[\s#"']/.test(value)) {
    return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
  }
  return value;
}
