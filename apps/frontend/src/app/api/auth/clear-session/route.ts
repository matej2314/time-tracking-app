import { NextResponse } from "next/server";
import { clearUiSessionCookies } from "@/lib/cookies";

/** Relative Location — avoids bind-host 0.0.0.0 from request.url in Docker. */
function redirectRelative(location: string): NextResponse {
  return new NextResponse(null, {
    status: 302,
    headers: { Location: location },
  });
}

/** Clear tt_* session cookies then land on login — for RSC gates that cannot Set-Cookie. */
export async function GET(): Promise<Response> {
  const response = redirectRelative("/");
  clearUiSessionCookies(response);
  return response;
}
