import { signSheetsOAuthState, verifySheetsOAuthState } from "./oauth-state";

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
});
