import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readGoogleRefreshToken } from "../../../../worker/src/config/read-google-refresh-token";
import {
  ENV_GOOGLE_REFRESH_TOKEN,
  GOOGLE_ENV_FILENAME,
} from "./sheets-oauth.constants";
import {
  upsertGoogleEnvKeys,
  upsertGoogleRefreshToken,
} from "./upsert-google-env";

describe("upsert_google_env", () => {
  function tmpMonorepo(): string {
    const root = mkdtempSync(join(tmpdir(), "tt-google-env-"));
    writeFileSync(join(root, "pnpm-workspace.yaml"), "packages:\n  - apps/*\n");
    writeFileSync(join(root, ".env"), "VAULT_SECRET=keep-me\n");
    return root;
  }

  it("writes refresh token only to .env.google and leaves .env untouched", () => {
    const root = tmpMonorepo();
    const path = upsertGoogleRefreshToken("token-one", root);

    expect(path).toBe(join(root, GOOGLE_ENV_FILENAME));
    expect(readFileSync(path, "utf8")).toContain(
      `${ENV_GOOGLE_REFRESH_TOKEN}=token-one`,
    );
    expect(readFileSync(join(root, ".env"), "utf8")).toBe(
      "VAULT_SECRET=keep-me\n",
    );
    expect(statSync(path).mode & 0o777).toBe(0o600);
  });

  it("replaces existing key in .env.google without touching other keys", () => {
    const root = tmpMonorepo();
    writeFileSync(
      join(root, GOOGLE_ENV_FILENAME),
      "OTHER=stay\nGOOGLE_REFRESH_TOKEN=old\n",
    );

    upsertGoogleEnvKeys({ [ENV_GOOGLE_REFRESH_TOKEN]: "new-token" }, root);

    const content = readFileSync(join(root, GOOGLE_ENV_FILENAME), "utf8");
    expect(content).toContain("OTHER=stay");
    expect(content).toContain(`${ENV_GOOGLE_REFRESH_TOKEN}=new-token`);
    expect(content).not.toContain("old");
    expect(readFileSync(join(root, ".env"), "utf8")).toBe(
      "VAULT_SECRET=keep-me\n",
    );
  });

  it("worker reads the token the API just wrote, without a process restart", () => {
    const root = tmpMonorepo();
    upsertGoogleRefreshToken("token-after-oauth", root);
    expect(readGoogleRefreshToken(root)).toBe("token-after-oauth");

    upsertGoogleRefreshToken('token "two"', root);
    expect(readGoogleRefreshToken(root)).toBe('token "two"');
  });

  it("creates .env.google when missing", () => {
    const root = tmpMonorepo();
    mkdirSync(join(root, "apps"), { recursive: true });
    upsertGoogleRefreshToken("fresh", root);
    expect(readFileSync(join(root, GOOGLE_ENV_FILENAME), "utf8")).toContain(
      "GOOGLE_REFRESH_TOKEN=fresh",
    );
  });
});
