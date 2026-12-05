import {
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

export type OAuthStatePayload = {
  n: string;
  u: string;
};

function requireJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set");
  }
  return secret;
}

export function signSheetsOAuthState(userId: string): string {
  const payload: OAuthStatePayload = {
    n: randomBytes(16).toString("hex"),
    u: userId,
  };
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const sig = createHmac("sha256", requireJwtSecret())
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

export function verifySheetsOAuthState(state: string): OAuthStatePayload {
  const dot = state.indexOf(".");
  if (dot <= 0 || dot === state.length - 1) {
    throw new Error("Invalid OAuth state format");
  }
  const body = state.slice(0, dot);
  const sig = state.slice(dot + 1);
  const expected = createHmac("sha256", requireJwtSecret())
    .update(body)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (
    sigBuf.length !== expectedBuf.length ||
    !timingSafeEqual(sigBuf, expectedBuf)
  ) {
    throw new Error("Invalid OAuth state signature");
  }
  const parsed = JSON.parse(
    Buffer.from(body, "base64url").toString("utf8"),
  ) as unknown;
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    typeof (parsed as OAuthStatePayload).n !== "string" ||
    typeof (parsed as OAuthStatePayload).u !== "string" ||
    (parsed as OAuthStatePayload).u.length === 0
  ) {
    throw new Error("Invalid OAuth state payload");
  }
  return parsed as OAuthStatePayload;
}
