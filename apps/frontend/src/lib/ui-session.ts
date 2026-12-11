import { proxyToApi } from "@/lib/api";
import {
  ACCESS_COOKIE,
  REFRESH_BOUNCE_COOKIE,
  REFRESH_COOKIE,
  cookieHeaderFrom,
} from "@/lib/cookies";

export type UiSessionDecision =
  | { kind: "anonymous" }
  | { kind: "authed"; userLogin: string }
  | { kind: "renew" }
  | { kind: "dead" };

type CookieJar = {
  getAll: () => Array<{ name: string; value: string }>;
  has: (name: string) => boolean;
};

function loginFromMeBody(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const user = (body as { user?: unknown }).user;
  if (!user || typeof user !== "object") return null;
  const login = (user as { login?: unknown }).login;
  return typeof login === "string" && login.length > 0 ? login : null;
}

/**
 * Shared gate for `/` and `(app)` — cookie presence alone is never "logged in".
 * renew → BFF refresh-redirect; dead → clear-session Route Handler.
 */
export async function decideUiSession(
  jar: CookieJar,
): Promise<UiSessionDecision> {
  const hasAccess = jar.has(ACCESS_COOKIE);
  const hasRefresh = jar.has(REFRESH_COOKIE);
  if (!hasAccess && !hasRefresh) {
    return { kind: "anonymous" };
  }

  if (hasAccess) {
    const me = await proxyToApi("/auth/me", {
      cookieHeader: cookieHeaderFrom(jar),
    });
    if (me.status === 200) {
      const userLogin = loginFromMeBody(me.body);
      if (userLogin) {
        return { kind: "authed", userLogin };
      }
      return { kind: "dead" };
    }
    if (hasRefresh && !jar.has(REFRESH_BOUNCE_COOKIE)) {
      return { kind: "renew" };
    }
    return { kind: "dead" };
  }

  if (hasRefresh && !jar.has(REFRESH_BOUNCE_COOKIE)) {
    return { kind: "renew" };
  }
  return { kind: "dead" };
}
