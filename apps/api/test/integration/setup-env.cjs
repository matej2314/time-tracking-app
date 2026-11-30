/**
 * Runs before the integration suite imports AppModule.
 * ConfigModule.forRoot() validates env at import time, so DATABASE_URL /
 * JWT_SECRET must already be on process.env (INTEGRATION_DB_URL → DATABASE_URL).
 */
const { existsSync, readFileSync } = require("node:fs");
const { resolve } = require("node:path");

function loadDotEnv(filePath) {
  if (!existsSync(filePath)) {
    return;
  }
  for (const raw of readFileSync(filePath, "utf8").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }
    const eq = line.indexOf("=");
    if (eq <= 0) {
      continue;
    }
    const key = line.slice(0, eq).trim();
    if (process.env[key] !== undefined) {
      continue;
    }
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

loadDotEnv(resolve(__dirname, "../../../../.env"));

const integrationDbUrl =
  process.env.INTEGRATION_DB_URL ??
  "postgresql://postgres:postgres@127.0.0.1:5433/time_tracking_integration";

process.env.INTEGRATION_DB_URL ??= integrationDbUrl;
// Prisma / Nest read DATABASE_URL; never keep the app DATABASE_URL here.
process.env.DATABASE_URL = integrationDbUrl;
process.env.QUEUE_DRIVER = "memory";
process.env.COOKIE_SECURE ??= "false";
process.env.JWT_SECRET ??= "integration-test-jwt-secret-min-32-chars!!";
process.env.API_ACCESS_KEY ??= "integration-test-api-access-key";
