import { createHmac } from "node:crypto";
import {
  SHEETS_OAUTH_STATE_MAX_AGE_MS,
  signSheetsOAuthState,
  verifySheetsOAuthState,
} from "./oauth-state";

describe("oauth_state", () => {
  const prevSecret = process.env.JWT_SECRET;

  beforeEach(() => {
    process.env.JWT_SECRET = "test-jwt-secret-for-oauth-state";
  });

  afterAll(() => {
    if (prevSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = prevSecret;
    }
  });

  it("sign → verify returns same user id", () => {
    const userId = "11111111-1111-4111-8111-111111111111";
    const state = signSheetsOAuthState(userId);
    expect(verifySheetsOAuthState(state).u).toBe(userId);
  });

  it("rejects tampered signature", () => {
    const state = signSheetsOAuthState("user-a");
    const [body] = state.split(".");
    expect(() => verifySheetsOAuthState(`${body}.tampered-sig`)).toThrow(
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
    const sig = createHmac("sha256", process.env.JWT_SECRET as string)
      .update(body)
      .digest("base64url");
    expect(() => verifySheetsOAuthState(`${body}.${sig}`)).toThrow(/expired/);
  });
});
