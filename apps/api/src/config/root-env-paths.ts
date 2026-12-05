import { join } from "node:path";
import { findMonorepoRoot } from "../integrations/sheets/find-monorepo-root";

/** Nest `envFilePath`: Vault / root `.env` only. */
export function rootEnvFilePaths(startDir: string = process.cwd()): string[] {
  const root = findMonorepoRoot(startDir);
  return [join(root, ".env")];
}
