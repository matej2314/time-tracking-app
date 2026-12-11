import { randomBytes, randomUUID } from "node:crypto";
import { asApiKeyId, type ApiKeyId } from "@time-tracking/shared";

const PREFIX = "ttak";

export type ParsedApiKeyPlaintext = {
  keyId: ApiKeyId;
  plaintext: string;
};

/** Generuje id + jednorazowy plaintext `ttak_<uuid>_<secret>`. */
export function generateApiKeyPlaintext(): ParsedApiKeyPlaintext {
  const id = randomUUID();
  const secret = randomBytes(32).toString("base64url");
  const plaintext = `${PREFIX}_${id}_${secret}`;
  return { keyId: asApiKeyId(id), plaintext };
}

/** Parse Bearera; zły kształt → null (bez throw). */
export function parseApiKeyPlaintext(
  token: string,
): ParsedApiKeyPlaintext | null {
  const parts = token.split("_");
  if (parts.length < 3 || parts[0] !== PREFIX) {
    return null;
  }
  const keyId = parts[1];
  if (
    keyId === undefined ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      keyId,
    )
  ) {
    return null;
  }
  return { keyId: asApiKeyId(keyId), plaintext: token };
}
