import {
  decryptGoogleRefreshToken,
  encryptGoogleRefreshToken,
} from "./google-refresh-token";

const KEY = Buffer.alloc(32, 7).toString("base64");

describe("google_refresh_token_crypto", () => {
  it("round-trips plaintext", () => {
    const plain = "refresh-token-value";
    const cipher = encryptGoogleRefreshToken(plain, KEY);
    expect(cipher).not.toContain(plain);
    expect(decryptGoogleRefreshToken(cipher, KEY)).toBe(plain);
  });

  it("rejects wrong key", () => {
    const cipher = encryptGoogleRefreshToken("x", KEY);
    const other = Buffer.alloc(32, 9).toString("base64");
    expect(() => decryptGoogleRefreshToken(cipher, other)).toThrow();
  });

  it("rejects missing key", () => {
    const prev = process.env.GOOGLE_TOKEN_ENCRYPTION_KEY;
    delete process.env.GOOGLE_TOKEN_ENCRYPTION_KEY;
    try {
      expect(() => encryptGoogleRefreshToken("x")).toThrow(
        /GOOGLE_TOKEN_ENCRYPTION_KEY/,
      );
    } finally {
      if (prev === undefined) {
        delete process.env.GOOGLE_TOKEN_ENCRYPTION_KEY;
      } else {
        process.env.GOOGLE_TOKEN_ENCRYPTION_KEY = prev;
      }
    }
  });

  it("rejects truncated ciphertext", () => {
    expect(() => decryptGoogleRefreshToken("YQ", KEY)).toThrow(/truncated/);
  });

  it("rejects wrong key length", () => {
    expect(() =>
      encryptGoogleRefreshToken("x", Buffer.alloc(16).toString("base64")),
    ).toThrow(/32 bytes/);
  });
});
