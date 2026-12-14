import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

const ManualBody = z.object({
  projectId: z.string().uuid(),
  taskId: z.string().uuid().optional(),
  startedAt: z.iso.datetime({ offset: true }),
  stoppedAt: z.iso.datetime({ offset: true }),
  from: z.iso.datetime({ offset: true }),
  to: z.iso.datetime({ offset: true }),
});

export async function POST(request: Request): Promise<Response> {
  const parsed = ManualBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      {
        message: "Invalid manual tracking payload",
        issues: parsed.error.issues,
      },
      { status: 400 },
    );
  }
  const jar = await cookies();
  const result = await proxyToApi("/tracking/manual", {
    method: "POST",
    body: parsed.data,
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}
