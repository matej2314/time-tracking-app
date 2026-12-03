import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readGoogleRefreshToken } from "./read-google-refresh-token";

describe("readGoogleRefreshToken", () => {
  function tmpMonorepo(): string {
    const root = mkdtempSync(join(tmpdir(), "tt-read-google-env-"));
    writeFileSync(join(root, "pnpm-workspace.yaml"), "packages:\n  - apps/*\n");
    writeFileSync(join(root, ".env"), "GOOGLE_REFRESH_TOKEN=from-dotenv\n");
    return root;
  }

  it("returns the token from .env.google when process env is empty", () => {
    const root = tmpMonorepo();
    writeFileSync(
      join(root, ".env.google"),
      "GOOGLE_REFRESH_TOKEN=from-file\n",
    );
    const previous = process.env.GOOGLE_REFRESH_TOKEN;
    delete process.env.GOOGLE_REFRESH_TOKEN;

    try {
      expect(readGoogleRefreshToken(root)).toBe("from-file");
    } finally {
      if (previous === undefined) {
        delete process.env.GOOGLE_REFRESH_TOKEN;
      } else {
        process.env.GOOGLE_REFRESH_TOKEN = previous;
      }
    }
  });

  it("returns undefined when the file is missing or the token is empty", () => {
    const root = tmpMonorepo();
    expect(readGoogleRefreshToken(root)).toBeUndefined();

    writeFileSync(
      join(root, ".env.google"),
      "# comment\nOTHER=stay\nGOOGLE_REFRESH_TOKEN=\n",
    );
    expect(readGoogleRefreshToken(root)).toBeUndefined();
  });

  it("sees a token written after the first read", () => {
    const root = tmpMonorepo();
    writeFileSync(join(root, ".env.google"), "GOOGLE_REFRESH_TOKEN=first\n");
    expect(readGoogleRefreshToken(root)).toBe("first");

    writeFileSync(
      join(root, ".env.google"),
      'OTHER=stay\nGOOGLE_REFRESH_TOKEN="second token"\n',
    );
    expect(readGoogleRefreshToken(root)).toBe("second token");
  });

  it("unescapes quotes the same way the API writer escapes them", () => {
    const root = tmpMonorepo();
    writeFileSync(
      join(root, ".env.google"),
      'GOOGLE_REFRESH_TOKEN="a\\"b\\\\c"\n',
    );
    expect(readGoogleRefreshToken(root)).toBe('a"b\\c');
  });
});
