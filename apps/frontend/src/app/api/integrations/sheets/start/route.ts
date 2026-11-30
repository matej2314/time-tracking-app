import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { proxyOAuthGetToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export async function GET(): Promise<Response> {
  const jar = await cookies();
  const result = await proxyOAuthGetToApi(
    "/integrations/sheets/start",
    cookieHeaderFrom(jar),
  );
  if (result.status >= 300 && result.status < 400 && result.location) {
    const response = NextResponse.redirect(result.location, result.status);
    for (const cookie of result.setCookie) {
      response.headers.append("set-cookie", cookie);
    }
    return response;
  }
  const response = NextResponse.json(
    result.body ?? { message: "OAuth start failed" },
    {
      status: result.status,
    },
  );
  for (const cookie of result.setCookie) {
    response.headers.append("set-cookie", cookie);
  }
  return response;
}
