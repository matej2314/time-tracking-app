import { createHmac } from "node:crypto";
import {
  SHEETS_OAUTH_STATE_MAX_AGE_MS,
  signSheetsOAuthState,
  verifySheetsOAuthState,
} from "./oauth-state";

const JWT = "test-jwt-secret-for-oauth-state";

describe("oauth_state", () => {
  it("sign → verify returns same user id", () => {
    const userId = "11111111-1111-4111-8111-111111111111";
    const state = signSheetsOAuthState(userId, JWT);
    expect(verifySheetsOAuthState(state, JWT).u).toBe(userId);
  });

  it("rejects tampered signature", () => {
    const state = signSheetsOAuthState("user-a", JWT);
    const [body] = state.split(".");
    expect(() => verifySheetsOAuthState(`${body}.tampered-sig`, JWT)).toThrow(
      /signature|format/,
    );
  });

  it("rejects expired state", () => {
    const body = Buffer.from(
      JSON.stringify({
        n: "deadbeef",
        u: "user-a",
        t: Date.now() - SHEETS_OAUTH_STATE_MAX_AGE_MS - 1,
      }),
      "utf8",
    ).toString("base64url");
    const sig = createHmac("sha256", JWT).update(body).digest("base64url");
    expect(() => verifySheetsOAuthState(`${body}.${sig}`, JWT)).toThrow(
      /expired/,
    );
  });
});
