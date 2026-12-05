import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { proxyOAuthGetToApi, proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";
import {
  sheetsOauthQueryFromGoogleError,
  sheetsOauthQueryFromNestBody,
  type SheetsOauthQueryCode,
} from "@/lib/sheets-oauth";

/** Mirrors apps/api SHEETS_OAUTH_STATE_COOKIE — clear via Next, not Nest Set-Cookie. */
const SHEETS_OAUTH_STATE_COOKIE = "tt_sheets_oauth_state";

type CookieJar = Awaited<ReturnType<typeof cookies>>;

/** Relative Location only — absolute request.url can be http://0.0.0.0 when Next binds all interfaces. */
function redirectRelative(location: string): NextResponse {
  return new NextResponse(null, {
    status: 302,
    headers: { Location: location },
  });
}

async function redirectHome(
  jar: CookieJar,
  cookieHeader: string,
  sheetsOauth?: SheetsOauthQueryCode,
): Promise<Response> {
  const location = sheetsOauth
    ? `/home?sheets_oauth=${encodeURIComponent(sheetsOauth)}`
    : "/home";
  const response = redirectRelative(location);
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

export async function GET(request: Request): Promise<Response> {
  const incoming = new URL(request.url);
  const jar = await cookies();
  const cookieHeader = cookieHeaderFrom(jar);

  const googleError = incoming.searchParams.get("error");
  if (googleError) {
    return redirectHome(
      jar,
      cookieHeader,
      sheetsOauthQueryFromGoogleError(googleError),
    );
  }

  const result = await proxyOAuthGetToApi(
    `/integrations/sheets/callback${incoming.search}`,
    cookieHeader,
  );

  if (result.status >= 200 && result.status < 300) {
    // Silent success (incl. R1 already_linked) — toast later.
    return redirectHome(jar, cookieHeader);
  }

  return redirectHome(
    jar,
    cookieHeader,
    sheetsOauthQueryFromNestBody(result.status, result.body),
  );
}
