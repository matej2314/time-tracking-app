import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export async function POST(): Promise<Response> {
  const jar = await cookies();
  const result = await proxyToApi("/auth/refresh", {
    method: "POST",
    cookieHeader: cookieHeaderFrom(jar),
  });
  const response = NextResponse.json(result.body, { status: result.status });
  for (const cookie of result.setCookie) {
    response.headers.append("set-cookie", cookie);
  }
  return response;
}
