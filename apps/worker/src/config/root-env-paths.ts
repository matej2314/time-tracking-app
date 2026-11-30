import { join } from "node:path";
import { findMonorepoRoot } from "./find-monorepo-root";

/** Nest `envFilePath`: Vault `.env` first, then OAuth `.env.google`. */
export function rootEnvFilePaths(startDir: string = process.cwd()): string[] {
  const root = findMonorepoRoot(startDir);
  return [join(root, ".env"), join(root, ".env.google")];
}
