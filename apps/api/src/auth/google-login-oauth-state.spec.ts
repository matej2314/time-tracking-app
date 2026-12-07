import { createHmac } from "node:crypto";
import {
  GOOGLE_LOGIN_OAUTH_STATE_MAX_AGE_MS,
  signGoogleLoginOAuthState,
  verifyGoogleLoginOAuthState,
} from "./google-login-oauth-state";

describe("google_login_oauth_state", () => {
  const prevSecret = process.env.JWT_SECRET;

  beforeEach(() => {
    process.env.JWT_SECRET = "test-jwt-secret-for-google-login-oauth-state";
  });

  afterAll(() => {
    if (prevSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = prevSecret;
    }
  });

  it("sign → verify returns nonce and timestamp", () => {
    const state = signGoogleLoginOAuthState();
    const payload = verifyGoogleLoginOAuthState(state);
    expect(typeof payload.n).toBe("string");
    expect(payload.n.length).toBeGreaterThan(0);
    expect(typeof payload.t).toBe("number");
  });

  it("rejects tampered signature", () => {
    const state = signGoogleLoginOAuthState();
    const [body] = state.split(".");
    expect(() => verifyGoogleLoginOAuthState(`${body}.tampered-sig`)).toThrow(
      /signature|format/,
    );
  });

  it("rejects expired state", () => {
    const body = Buffer.from(
      JSON.stringify({
        n: "deadbeef",
        t: Date.now() - GOOGLE_LOGIN_OAUTH_STATE_MAX_AGE_MS - 1,
      }),
      "utf8",
    ).toString("base64url");
    const sig = createHmac("sha256", process.env.JWT_SECRET as string)
      .update(body)
      .digest("base64url");
    expect(() => verifyGoogleLoginOAuthState(`${body}.${sig}`)).toThrow(
      /expired/,
    );
  });
});
