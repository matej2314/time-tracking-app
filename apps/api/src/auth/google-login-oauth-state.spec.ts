import { createHmac } from "node:crypto";
import {
  GOOGLE_LOGIN_OAUTH_STATE_MAX_AGE_MS,
  signGoogleLoginOAuthState,
  verifyGoogleLoginOAuthState,
} from "./google-login-oauth-state";

const JWT = "test-jwt-secret-for-google-login-oauth-state";

describe("google_login_oauth_state", () => {
  it("sign → verify returns nonce and timestamp", () => {
    const state = signGoogleLoginOAuthState(JWT);
    const payload = verifyGoogleLoginOAuthState(state, JWT);
    expect(typeof payload.n).toBe("string");
    expect(payload.n.length).toBeGreaterThan(0);
    expect(typeof payload.t).toBe("number");
  });

  it("rejects tampered signature", () => {
    const state = signGoogleLoginOAuthState(JWT);
    const [body] = state.split(".");
    expect(() =>
      verifyGoogleLoginOAuthState(`${body}.tampered-sig`, JWT),
    ).toThrow(/signature|format/);
  });

  it("rejects expired state", () => {
    const body = Buffer.from(
      JSON.stringify({
        n: "deadbeef",
        t: Date.now() - GOOGLE_LOGIN_OAUTH_STATE_MAX_AGE_MS - 1,
      }),
      "utf8",
    ).toString("base64url");
    const sig = createHmac("sha256", JWT).update(body).digest("base64url");
    expect(() => verifyGoogleLoginOAuthState(`${body}.${sig}`, JWT)).toThrow(
      /expired/,
    );
  });
});
