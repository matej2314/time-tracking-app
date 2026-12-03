import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { findMonorepoRoot } from "./find-monorepo-root";

const GOOGLE_ENV_FILENAME = ".env.google";
const REFRESH_TOKEN_KEY = "GOOGLE_REFRESH_TOKEN";

/**
 * Live read of the OAuth refresh token. The API writes `.env.google` after
 * worker boot, so this must not rely on the process env snapshot.
 */
export function readGoogleRefreshToken(
  startDir: string = process.cwd(),
): string | undefined {
  const envPath = join(findMonorepoRoot(startDir), GOOGLE_ENV_FILENAME);
  if (!existsSync(envPath)) {
    return undefined;
  }
  let text: string;
  try {
    text = readFileSync(envPath, "utf8");
  } catch (err: unknown) {
    if (isEnoent(err)) {
      return undefined;
    }
    throw err;
  }
  return refreshTokenFromEnvText(text);
}

function refreshTokenFromEnvText(text: string): string | undefined {
  let token: string | undefined;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.length === 0 || line.startsWith("#")) {
      continue;
    }
    const eq = line.indexOf("=");
    if (eq <= 0) {
      continue;
    }
    const key = line.slice(0, eq).trim();
    if (key !== REFRESH_TOKEN_KEY) {
      continue;
    }
    const value = unescapeEnvValue(line.slice(eq + 1).trim());
    token = value.length > 0 ? value : undefined;
  }
  return token;
}

/** Inverse of the API writer: a leading backslash escapes the next character. */
function unescapeEnvValue(value: string): string {
  if (!(value.length >= 2 && value.startsWith('"') && value.endsWith('"'))) {
    return value;
  }
  const inner = value.slice(1, -1);
  let out = "";
  for (let i = 0; i < inner.length; i++) {
    const current = inner[i];
    if (current === "\\" && i + 1 < inner.length) {
      i += 1;
      out += inner[i] ?? "";
      continue;
    }
    out += current ?? "";
  }
  return out;
}

function isEnoent(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    err.code === "ENOENT"
  );
}
