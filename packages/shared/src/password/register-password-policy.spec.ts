import {
  REGISTER_PASSWORD_SPECIALS,
  meetsRegisterPasswordPolicy,
} from "./register-password-policy";

describe("meetsRegisterPasswordPolicy", () => {
  it("accepts a compliant password", () => {
    expect(meetsRegisterPasswordPolicy("RegPassword1!")).toBe(true);
  });

  it("rejects too short", () => {
    expect(meetsRegisterPasswordPolicy("Abcdef1!xy")).toBe(false);
  });

  it("rejects too long", () => {
    expect(meetsRegisterPasswordPolicy(`${"A".repeat(31)}1!`)).toBe(false);
  });

  it("accepts exactly min length", () => {
    expect(meetsRegisterPasswordPolicy("Abcdefghij1!")).toBe(true);
  });

  it("accepts exactly max length", () => {
    expect(meetsRegisterPasswordPolicy(`${"A".repeat(30)}1!`)).toBe(true);
  });

  it("rejects missing digit", () => {
    expect(meetsRegisterPasswordPolicy("RegPassword!!")).toBe(false);
  });

  it("rejects missing uppercase", () => {
    expect(meetsRegisterPasswordPolicy("regpassword1!")).toBe(false);
  });

  it("rejects missing special from allow-list", () => {
    expect(meetsRegisterPasswordPolicy("RegPassword12")).toBe(false);
  });

  it("rejects special outside allow-list only", () => {
    expect(meetsRegisterPasswordPolicy("RegPassword1~")).toBe(false);
  });

  it("does not require lowercase", () => {
    expect(meetsRegisterPasswordPolicy("ABCDEFGHIJ1!")).toBe(true);
  });

  it("exposes the documented special set", () => {
    expect(REGISTER_PASSWORD_SPECIALS).toBe("!@#$%^&*()_+-=[]{}|;:,.<>?");
  });
});
