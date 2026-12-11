import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

type RouteContext = { params: Promise<{ keyId: string }> };

export async function DELETE(
  _request: Request,
  context: RouteContext,
): Promise<Response> {
  const { keyId } = await context.params;
  const jar = await cookies();
  const result = await proxyToApi(`/api-keys/${keyId}`, {
    method: "DELETE",
    cookieHeader: cookieHeaderFrom(jar),
  });
  if (result.status === 204) {
    return new NextResponse(null, { status: 204 });
  }
  return NextResponse.json(result.body, { status: result.status });
}
