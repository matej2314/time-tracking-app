import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { proxyOAuthGetToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export async function GET(request: Request): Promise<Response> {
  const incoming = new URL(request.url);
  const jar = await cookies();
  const result = await proxyOAuthGetToApi(
    `/integrations/sheets/callback${incoming.search}`,
    cookieHeaderFrom(jar),
  );
  const response = NextResponse.json(result.body, { status: result.status });
  for (const cookie of result.setCookie) {
    response.headers.append("set-cookie", cookie);
  }
  return response;
}
