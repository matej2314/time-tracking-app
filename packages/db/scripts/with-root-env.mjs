#!/usr/bin/env node
/**
 * Load monorepo root `.env` into process.env then run a command.
 * - Host: override (Studio/migrate/seed must win over stale shell DATABASE_URL).
 * - Docker: never override — compose/Dockerfile already set @db hostnames;
 *   the migrate service mounts the repo so root `.env` exists but points at 127.0.0.1.
 */
import { spawnSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootEnv = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../../.env",
);
const inDocker = existsSync("/.dockerenv");

if (existsSync(rootEnv)) {
  for (const raw of readFileSync(rootEnv, "utf8").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }
    const eq = line.indexOf("=");
    if (eq <= 0) {
      continue;
    }
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (inDocker && process.env[key] !== undefined) {
      continue;
    }
    process.env[key] = value;
  }
} else if (!inDocker) {
  console.warn(`No root .env at ${rootEnv} — using existing environment`);
}

const [cmd, ...args] = process.argv.slice(2);
if (!cmd) {
  console.error("Usage: with-root-env.mjs <command> [args...]");
  process.exit(1);
}

const result = spawnSync(cmd, args, {
  stdio: "inherit",
  env: process.env,
});
process.exit(result.status ?? 1);
