const REFRESH_PATH = "/api/auth/refresh";

let refreshInFlight: Promise<boolean> | null = null;

/** Single-flight POST /api/auth/refresh — shared by apiFetch and EventSource recovery. */
export function refreshSession(): Promise<boolean> {
  if (refreshInFlight) {
    return refreshInFlight;
  }
  const pending = (async (): Promise<boolean> => {
    try {
      const res = await fetch(REFRESH_PATH, { method: "POST" });
      return res.ok;
    } catch {
      return false;
    }
  })();
  refreshInFlight = pending;
  void pending.finally(() => {
    if (refreshInFlight === pending) {
      refreshInFlight = null;
    }
  });
  return pending;
}

function requestPath(input: RequestInfo | URL): string {
  if (typeof input === "string") {
    return input.split("?")[0] ?? input;
  }
  if (input instanceof URL) {
    return input.pathname;
  }
  try {
    return new URL(input.url, "http://local").pathname;
  } catch {
    return input.url;
  }
}

function shouldRefreshOn401(input: RequestInfo | URL): boolean {
  const path = requestPath(input);
  return (
    path !== REFRESH_PATH &&
    path !== "/api/auth/login" &&
    path !== "/api/auth/register"
  );
}

/**
 * Same-origin fetch with one refresh+retry on 401 (except auth login/register/refresh).
 * Body must be replayable (string / Blob / URLSearchParams) — callers use JSON strings.
 */
export async function apiFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const res = await fetch(input, init);
  if (res.status !== 401 || !shouldRefreshOn401(input)) {
    return res;
  }
  const refreshed = await refreshSession();
  if (!refreshed) {
    return res;
  }
  return fetch(input, init);
}
