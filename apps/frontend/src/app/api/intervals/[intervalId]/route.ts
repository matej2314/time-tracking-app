import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

const IntervalId = z.string().uuid();

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ intervalId: string }> },
): Promise<Response> {
  const { intervalId } = await context.params;
  const parsed = IntervalId.safeParse(intervalId);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid intervalId" },
      { status: 400 },
    );
  }
  const jar = await cookies();
  const result = await proxyToApi(`/intervals/${parsed.data}`, {
    method: "DELETE",
    cookieHeader: cookieHeaderFrom(jar),
  });
  if (result.status === 204) {
    return new NextResponse(null, { status: 204 });
  }
  return NextResponse.json(result.body, { status: result.status });
}
