/** Allowed special characters for register password policy (docs/auth_security). */
export const REGISTER_PASSWORD_SPECIALS = "!@#$%^&*()_+-=[]{}|;:,.<>?";

export const REGISTER_PASSWORD_MIN_LENGTH = 12;
export const REGISTER_PASSWORD_MAX_LENGTH = 32;

/**
 * Register-only password policy: length 12–32, ≥1 digit 0-9, ≥1 A-Z,
 * ≥1 special from REGISTER_PASSWORD_SPECIALS. No lowercase requirement.
 */
export function meetsRegisterPasswordPolicy(password: string): boolean {
  if (
    password.length < REGISTER_PASSWORD_MIN_LENGTH ||
    password.length > REGISTER_PASSWORD_MAX_LENGTH
  ) {
    return false;
  }

  let hasDigit = false;
  let hasUpper = false;
  let hasSpecial = false;

  for (const ch of password) {
    if (ch >= "0" && ch <= "9") {
      hasDigit = true;
    } else if (ch >= "A" && ch <= "Z") {
      hasUpper = true;
    } else if (REGISTER_PASSWORD_SPECIALS.includes(ch)) {
      hasSpecial = true;
    }
  }

  return hasDigit && hasUpper && hasSpecial;
}
