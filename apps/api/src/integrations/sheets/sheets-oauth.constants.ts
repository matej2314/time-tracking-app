export const SHEETS_OAUTH_STATE_COOKIE = "tt_sheets_oauth_state" as const;

export const GOOGLE_SHEETS_SCOPES = [
  "https://www.googleapis.com/auth/spreadsheets",
  "https://www.googleapis.com/auth/drive.file",
] as const;

export const ENV_GOOGLE_CLIENT_ID = "GOOGLE_CLIENT_ID" as const;
export const ENV_GOOGLE_CLIENT_SECRET = "GOOGLE_CLIENT_SECRET" as const;
export const ENV_GOOGLE_REDIRECT_URI = "GOOGLE_REDIRECT_URI" as const;
export const ENV_GOOGLE_REFRESH_TOKEN = "GOOGLE_REFRESH_TOKEN" as const;

/** Runtime OAuth refresh token file — not Vault `.env`. */
export const GOOGLE_ENV_FILENAME = ".env.google" as const;
