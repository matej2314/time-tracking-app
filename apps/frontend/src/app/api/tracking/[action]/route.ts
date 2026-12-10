import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

const ACTIONS = new Set(["start", "pause", "resume", "stop"]);

const StartBody = z.object({
  projectId: z.string().uuid(),
  taskId: z.string().uuid().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ action: string }> },
): Promise<Response> {
  const { action } = await context.params;
  if (!ACTIONS.has(action)) {
    return NextResponse.json({ message: "Unknown action" }, { status: 404 });
  }

  const jar = await cookies();
  let body: unknown = undefined;
  if (action === "start") {
    const parsed = StartBody.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { message: "Invalid start payload", issues: parsed.error.issues },
        { status: 400 },
      );
    }
    body = parsed.data;
  }

  const result = await proxyToApi(`/tracking/${action}`, {
    method: "POST",
    body,
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}
