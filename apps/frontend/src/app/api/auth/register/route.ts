import { NextResponse } from "next/server";
import { meetsRegisterPasswordPolicy } from "@time-tracking/shared";
import { z } from "zod";
import { proxyToApi } from "@/lib/api";

const RegisterBody = z
  .object({
    email: z.string().email().min(1),
    password: z.string().refine(meetsRegisterPasswordPolicy, {
      error:
        "Password must be 12-32 characters with digit, A-Z, and an allowed special character",
    }),
    passwordConfirm: z.string().min(1),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    error: "Passwords do not match",
    path: ["passwordConfirm"],
  });

export async function POST(request: Request): Promise<Response> {
  const parsed = RegisterBody.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid register payload", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const { email, password } = parsed.data;
  const result = await proxyToApi("/auth/register", {
    method: "POST",
    body: { email, password },
  });

  // Register never establishes UI session — do not forward Set-Cookie.
  return NextResponse.json(result.body, { status: result.status });
}
