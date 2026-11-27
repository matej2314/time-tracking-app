const API_URL = process.env.API_URL ?? "http://127.0.0.1:3001";

export function apiBaseUrl(): string {
  return API_URL.replace(/\/$/, "");
}

export type ProxyResult = {
  status: number;
  body: unknown;
  setCookie: string[];
};

export async function proxyToApi(
  path: string,
  init: {
    method?: string;
    body?: unknown;
    cookieHeader?: string | null;
  } = {},
): Promise<ProxyResult> {
  const headers = new Headers();
  headers.set("content-type", "application/json");
  if (init.cookieHeader) {
    headers.set("cookie", init.cookieHeader);
  }
  const res = await fetch(`${apiBaseUrl()}${path}`, {
    method: init.method ?? "GET",
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  });

  const setCookie =
    typeof res.headers.getSetCookie === "function"
      ? res.headers.getSetCookie()
      : [];

  const text = await res.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text) as unknown;
    } catch {
      body = text;
    }
  }
  return { status: res.status, body, setCookie };
}
