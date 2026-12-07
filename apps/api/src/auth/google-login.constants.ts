import { GOOGLE_SHEETS_SCOPES } from "../integrations/sheets/sheets-oauth.constants";

export const GOOGLE_LOGIN_OAUTH_STATE_COOKIE =
  "tt_google_login_oauth_state" as const;

export const ENV_GOOGLE_LOGIN_REDIRECT_URI =
  "GOOGLE_LOGIN_REDIRECT_URI" as const;

/** Identity + Sheets — jeden consent na Google login path (SPEC-BEZPIECZENSTWO F-9). */
export const GOOGLE_LOGIN_SCOPES = [
  "openid",
  "email",
  ...GOOGLE_SHEETS_SCOPES,
] as const;

export const GOOGLE_LOGIN_CODE = {
  DENIED: "GOOGLE_LOGIN_DENIED",
  GOOGLE_ERROR: "GOOGLE_LOGIN_GOOGLE_ERROR",
  INVALID_STATE: "GOOGLE_LOGIN_INVALID_STATE",
  NO_EMAIL: "GOOGLE_LOGIN_NO_EMAIL",
  NO_REFRESH_TOKEN: "GOOGLE_LOGIN_NO_REFRESH_TOKEN",
  CONFIG: "GOOGLE_LOGIN_CONFIG",
} as const;

export type GoogleLoginCode =
  (typeof GOOGLE_LOGIN_CODE)[keyof typeof GOOGLE_LOGIN_CODE];
