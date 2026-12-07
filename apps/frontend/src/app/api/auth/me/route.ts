import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export async function GET(): Promise<Response> {
  const jar = await cookies();
  const result = await proxyToApi("/auth/me", {
    method: "GET",
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}
