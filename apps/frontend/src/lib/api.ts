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

export type OAuthProxyResult = {
  status: number;
  body: unknown;
  setCookie: string[];
  location: string | null;
};

/** GET to Nest for OAuth: do not follow redirects; forward Location + Set-Cookie. */
export async function proxyOAuthGetToApi(
  pathWithQuery: string,
  cookieHeader?: string | null,
): Promise<OAuthProxyResult> {
  const headers = new Headers();
  if (cookieHeader) {
    headers.set("cookie", cookieHeader);
  }
  const res = await fetch(`${apiBaseUrl()}${pathWithQuery}`, {
    method: "GET",
    headers,
    redirect: "manual",
    cache: "no-store",
  });
  const setCookie =
    typeof res.headers.getSetCookie === "function"
      ? res.headers.getSetCookie()
      : [];
  const location = res.headers.get("location");
  let body: unknown = null;
  // 3xx: Location only; 2xx success + 4xx/5xx Nest envelope still parsed
  if (res.status < 300 || res.status >= 400) {
    const text = await res.text();
    if (text) {
      try {
        body = JSON.parse(text) as unknown;
      } catch {
        body = text;
      }
    }
  }
  return { status: res.status, body, setCookie, location };
}

export type BinaryProxyResult = {
  status: number;
  body: ArrayBuffer;
  contentType: string | null;
  contentDisposition: string | null;
};

/** GET binary (xlsx): do not JSON-parse body; forward Content-Type / Disposition. */
export async function proxyBinaryToApi(
  pathWithQuery: string,
  cookieHeader?: string | null,
): Promise<BinaryProxyResult> {
  const headers = new Headers();
  if (cookieHeader) {
    headers.set("cookie", cookieHeader);
  }
  const res = await fetch(`${apiBaseUrl()}${pathWithQuery}`, {
    method: "GET",
    headers,
    cache: "no-store",
  });
  return {
    status: res.status,
    body: await res.arrayBuffer(),
    contentType: res.headers.get("content-type"),
    contentDisposition: res.headers.get("content-disposition"),
  };
}
