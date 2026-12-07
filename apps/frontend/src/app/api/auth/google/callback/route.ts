import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { proxyOAuthGetToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

const GOOGLE_LOGIN_OAUTH_STATE_COOKIE = "tt_google_login_oauth_state";

function redirectRelative(location: string): NextResponse {
  return new NextResponse(null, {
    status: 302,
    headers: { Location: location },
  });
}

export async function GET(request: Request): Promise<Response> {
  const incoming = new URL(request.url);
  const jar = await cookies();
  const cookieHeader = cookieHeaderFrom(jar);

  const clearState = (response: NextResponse): void => {
    response.cookies.delete({
      name: GOOGLE_LOGIN_OAUTH_STATE_COOKIE,
      path: "/",
    });
  };

  if (incoming.searchParams.get("error")) {
    const response = redirectRelative("/?google_auth=denied");
    clearState(response);
    return response;
  }

  const result = await proxyOAuthGetToApi(
    `/auth/google/callback${incoming.search}`,
    cookieHeader,
  );

  if (result.status >= 200 && result.status < 300) {
    const response = redirectRelative("/home");
    clearState(response);
    for (const cookie of result.setCookie) {
      response.headers.append("set-cookie", cookie);
    }
    return response;
  }

  const response = redirectRelative("/?google_auth=error");
  clearState(response);
  for (const cookie of result.setCookie) {
    response.headers.append("set-cookie", cookie);
  }
  return response;
}
