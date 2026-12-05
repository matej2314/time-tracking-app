import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

/** One-shot gate so (app)/layout does not loop refresh-redirect ↔ /home. */
export const REFRESH_BOUNCE_COOKIE = "tt_refresh_bounce";

/** Same-origin relative path only (open-redirect guard). */
function safeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/home";
  }
  return raw;
}

/** Relative Location — avoids bind-host 0.0.0.0 from request.url in Docker. */
function redirectRelative(location: string): NextResponse {
  return new NextResponse(null, {
    status: 302,
    headers: { Location: location },
  });
}

/** Re-issue tt_access/tt_refresh then redirect — for RSC layouts that cannot Set-Cookie. */
export async function GET(request: Request): Promise<Response> {
  const incoming = new URL(request.url);
  const next = safeNextPath(incoming.searchParams.get("next"));
  const jar = await cookies();

  if (!jar.has("tt_refresh")) {
    return redirectRelative("/");
  }

  const result = await proxyToApi("/auth/refresh", {
    method: "POST",
    cookieHeader: cookieHeaderFrom(jar),
  });

  if (result.status < 200 || result.status >= 300) {
    return redirectRelative("/");
  }

  const response = redirectRelative(next);
  for (const cookie of result.setCookie) {
    response.headers.append("set-cookie", cookie);
  }
  response.cookies.set(REFRESH_BOUNCE_COOKIE, "1", {
    path: "/",
    maxAge: 60,
    httpOnly: true,
    sameSite: "lax",
  });
  return response;
}
