import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** Same window as SHEETS_OAUTH_STATE_COOKIE maxAge. */
export const SHEETS_OAUTH_STATE_MAX_AGE_MS = 10 * 60 * 1000;

export type OAuthStatePayload = {
  n: string;
  u: string;
  t: number;
};

function requireJwtSecret(jwtSecret: string): string {
  if (!jwtSecret) {
    throw new Error("JWT_SECRET is not set");
  }
  return jwtSecret;
}

export function signSheetsOAuthState(
  userId: string,
  jwtSecret: string,
): string {
  const payload: OAuthStatePayload = {
    n: randomBytes(16).toString("hex"),
    u: userId,
    t: Date.now(),
  };
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const sig = createHmac("sha256", requireJwtSecret(jwtSecret))
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

export function verifySheetsOAuthState(
  state: string,
  jwtSecret: string,
): OAuthStatePayload {
  const secret = requireJwtSecret(jwtSecret);
  const dot = state.indexOf(".");
  if (dot <= 0 || dot === state.length - 1) {
    throw new Error("Invalid OAuth state format");
  }
  const body = state.slice(0, dot);
  const sig = state.slice(dot + 1);
  const expected = createHmac("sha256", secret)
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
    (parsed as OAuthStatePayload).u.length === 0 ||
    typeof (parsed as OAuthStatePayload).t !== "number"
  ) {
    throw new Error("Invalid OAuth state payload");
  }
  const ageMs = Date.now() - (parsed as OAuthStatePayload).t;
  if (ageMs < 0 || ageMs > SHEETS_OAUTH_STATE_MAX_AGE_MS) {
    throw new Error("Invalid OAuth state expired");
  }
  return parsed as OAuthStatePayload;
}
