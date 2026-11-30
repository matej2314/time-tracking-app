import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

/** Walk up from `startDir` until `pnpm-workspace.yaml` (monorepo root). */
export function findMonorepoRoot(startDir: string): string {
  let dir = startDir;
  for (;;) {
    if (existsSync(join(dir, "pnpm-workspace.yaml"))) {
      return dir;
    }
    const parent = dirname(dir);
    if (parent === dir) {
      throw new Error("Monorepo root (pnpm-workspace.yaml) not found");
    }
    dir = parent;
  }
}
