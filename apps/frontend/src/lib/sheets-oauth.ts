/** Query values for `/home?sheets_oauth=` — toast UI. */
export type SheetsOauthQueryCode =
  | "success"
  | "denied"
  | "google_error"
  | "invalid_state"
  | "no_refresh_token"
  | "config"
  | "failed";

const NEST_TO_QUERY: Record<string, SheetsOauthQueryCode> = {
  SHEETS_OAUTH_DENIED: "denied",
  SHEETS_OAUTH_GOOGLE_ERROR: "google_error",
  SHEETS_OAUTH_INVALID_STATE: "invalid_state",
  SHEETS_OAUTH_NO_REFRESH_TOKEN: "no_refresh_token",
  SHEETS_OAUTH_CONFIG: "config",
};

export function sheetsOauthQueryFromGoogleError(
  error: string,
): SheetsOauthQueryCode {
  return error === "access_denied" ? "denied" : "google_error";
}

export function sheetsOauthQueryFromNestBody(
  status: number,
  body: unknown,
): SheetsOauthQueryCode {
  if (typeof body === "object" && body !== null && "code" in body) {
    const nestCode = (body as { code?: unknown }).code;
    if (typeof nestCode === "string") {
      const mapped = NEST_TO_QUERY[nestCode];
      if (mapped) {
        return mapped;
      }
    }
  }
  if (status === 401) {
    return "invalid_state";
  }
  if (status === 503) {
    return "config";
  }
  return "failed";
}
