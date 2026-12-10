import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

const ProjectTaskItem = z.object({
  taskId: z.string().uuid().optional(),
  taskName: z.string().min(1).max(200),
  taskDescription: z.string().max(2000).nullable().optional(),
});

const CreateProjectBody = z.object({
  name: z.string().min(1).max(120),
  employerId: z.string().uuid().optional(),
  self: z.boolean().optional(),
  stack: z.string().max(200).optional(),
  githubUrl: z.string().url().max(500).optional(),
  tasks: z.array(ProjectTaskItem).optional(),
});

export async function GET(): Promise<Response> {
  const jar = await cookies();
  const result = await proxyToApi("/projects", {
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}

export async function POST(request: Request): Promise<Response> {
  const parsed = CreateProjectBody.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid project payload", issues: parsed.error.issues },
      { status: 400 },
    );
  }
  const jar = await cookies();
  const result = await proxyToApi("/projects", {
    method: "POST",
    body: parsed.data,
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}
