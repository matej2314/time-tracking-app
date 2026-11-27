import { NextResponse } from "next/server";
import { z } from "zod";
import { proxyToApi } from "@/lib/api";

const LoginBody = z.object({
  login: z.string().min(1),
  password: z.string().min(4),
});

export async function POST(request: Request): Promise<Response> {
  const parsed = LoginBody.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid login payload", issues: parsed.error.issues },
      { status: 400 },
    );
  }
  const result = await proxyToApi("/auth/login", {
    method: "POST",
    body: parsed.data,
  });
  const response = NextResponse.json(result.body, { status: result.status });
  for (const cookie of result.setCookie) {
    response.headers.append("set-cookie", cookie);
  }
  return response;
}
