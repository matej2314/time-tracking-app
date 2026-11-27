import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

const CreateEmployerBody = z.object({
  name: z.string().min(1).max(120),
});

export async function GET(): Promise<Response> {
  const jar = await cookies();
  const result = await proxyToApi("/employers", {
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}

export async function POST(request: Request): Promise<Response> {
  const parsed = CreateEmployerBody.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid employer payload", issues: parsed.error.issues },
      { status: 400 },
    );
  }
  const jar = await cookies();
  const result = await proxyToApi("/employers", {
    method: "POST",
    body: parsed.data,
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}
