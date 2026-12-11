import {
  apiKeyHasherPolicy,
  createApiKeyHasher,
  toCompactKeyHash,
  toEncodedKeyHash,
} from "./api-key-hasher";
import { generateApiKeyPlaintext } from "./api-key-plaintext";

describe("api key hasher policy", () => {
  it("hashes PHC then compact round-trips verify without policy in compact", async () => {
    const logN = 10;
    const hasher = createApiKeyHasher(logN);
    const policy = apiKeyHasherPolicy(logN);
    const { plaintext } = generateApiKeyPlaintext();
    const encoded = await hasher.hash(plaintext);
    expect(encoded.startsWith(`$scrypt$ln=${logN},`)).toBe(true);

    const compact = toCompactKeyHash(encoded);
    expect(compact.includes("$scrypt$")).toBe(false);
    expect(compact.includes("ln=")).toBe(false);
    expect(compact.split("$")).toHaveLength(2);

    const rehydrated = toEncodedKeyHash(compact, policy);
    expect(rehydrated).toBe(encoded);
    await expect(hasher.verify(plaintext, rehydrated)).resolves.toBe(true);
    await expect(hasher.verify("wrong", rehydrated)).resolves.toBe(false);
  });

  it("rejects legacy PHC stored as compact (no dual-read)", () => {
    const legacy =
      "$scrypt$ln=10,r=8,p=1$AAAAAAAAAAAAAAAAAAAAAA$BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB";
    expect(toEncodedKeyHash(legacy)).toBeUndefined();
  });
});
