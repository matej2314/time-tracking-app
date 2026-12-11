import { createApiKeyHasher } from "./api-key-hasher";
import { generateApiKeyPlaintext } from "./api-key-plaintext";

describe("api key hasher policy", () => {
  it("hashes and verifies with separate logN instance", async () => {
    const hasher = createApiKeyHasher(10);
    const { plaintext } = generateApiKeyPlaintext();
    const hash = await hasher.hash(plaintext);
    await expect(hasher.verify(plaintext, hash)).resolves.toBe(true);
    await expect(hasher.verify("wrong", hash)).resolves.toBe(false);
    expect(hash.startsWith("$scrypt$ln=10,")).toBe(true);
  });
});
