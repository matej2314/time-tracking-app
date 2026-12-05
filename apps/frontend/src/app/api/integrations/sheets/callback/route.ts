import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { proxyOAuthGetToApi, proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

/** Mirrors apps/api SHEETS_OAUTH_STATE_COOKIE — clear via Next, not Nest Set-Cookie. */
const SHEETS_OAUTH_STATE_COOKIE = "tt_sheets_oauth_state";

export async function GET(request: Request): Promise<Response> {
  const incoming = new URL(request.url);
  const jar = await cookies();
  const cookieHeader = cookieHeaderFrom(jar);
  const result = await proxyOAuthGetToApi(
    `/integrations/sheets/callback${incoming.search}`,
    cookieHeader,
  );

  if (result.status < 200 || result.status >= 300) {
    const response = NextResponse.json(result.body, { status: result.status });
    for (const cookie of result.setCookie) {
      response.headers.append("set-cookie", cookie);
    }
    return response;
  }

  const response = NextResponse.redirect(
    new URL("/home", incoming.origin),
    302,
  );
  // Do not forward Nest clearCookie Set-Cookie — can drop UI session on 302.
  response.cookies.delete({
    name: SHEETS_OAUTH_STATE_COOKIE,
    path: "/",
  });

  if (jar.has("tt_refresh")) {
    const refreshed = await proxyToApi("/auth/refresh", {
      method: "POST",
      cookieHeader,
    });
    if (refreshed.status >= 200 && refreshed.status < 300) {
      for (const cookie of refreshed.setCookie) {
        response.headers.append("set-cookie", cookie);
      }
    }
  }

  return response;
}
