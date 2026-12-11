import type { NextResponse } from "next/server";

export const ACCESS_COOKIE = "tt_access";
export const REFRESH_COOKIE = "tt_refresh";
export const REFRESH_BOUNCE_COOKIE = "tt_refresh_bounce";

export function cookieHeaderFrom(jar: {
  getAll: () => Array<{ name: string; value: string }>;
}): string {
  return jar
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");
}

/** Expire UI session cookies on a Route Handler response (RSC cannot mutate cookies). */
export function clearUiSessionCookies(response: NextResponse): void {
  for (const name of [
    ACCESS_COOKIE,
    REFRESH_COOKIE,
    REFRESH_BOUNCE_COOKIE,
  ] as const) {
    response.cookies.set(name, "", {
      path: "/",
      maxAge: 0,
      httpOnly: true,
      sameSite: "lax",
      // same source as Nest setAuthCookies — hardcoding true would break clear on HTTP
      secure: process.env.COOKIE_SECURE === "true",
    });
  }
}
