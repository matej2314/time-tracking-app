export const SHEETS_OAUTH_STATE_COOKIE = "tt_sheets_oauth_state" as const;

export const GOOGLE_SHEETS_SCOPES = [
  "https://www.googleapis.com/auth/spreadsheets",
  "https://www.googleapis.com/auth/drive.file",
] as const;

export const ENV_GOOGLE_CLIENT_ID = "GOOGLE_CLIENT_ID" as const;
export const ENV_GOOGLE_CLIENT_SECRET = "GOOGLE_CLIENT_SECRET" as const;
export const ENV_GOOGLE_REDIRECT_URI = "GOOGLE_REDIRECT_URI" as const;

/** Stable codes in Nest error envelope / success body (BFF maps to query). */
export const SHEETS_OAUTH_CODE = {
  DENIED: "SHEETS_OAUTH_DENIED",
  GOOGLE_ERROR: "SHEETS_OAUTH_GOOGLE_ERROR",
  INVALID_STATE: "SHEETS_OAUTH_INVALID_STATE",
  NO_REFRESH_TOKEN: "SHEETS_OAUTH_NO_REFRESH_TOKEN",
  CONFIG: "SHEETS_OAUTH_CONFIG",
  ALREADY_LINKED: "already_linked",
  LINKED: "linked",
} as const;

export type SheetsOauthCode =
  (typeof SHEETS_OAUTH_CODE)[keyof typeof SHEETS_OAUTH_CODE];
