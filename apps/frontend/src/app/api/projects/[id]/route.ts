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

const UpdateProjectBody = z.object({
  name: z.string().min(1).max(120).optional(),
  employerId: z.string().uuid().optional(),
  self: z.boolean().optional(),
  stack: z.string().max(200).nullable().optional(),
  githubUrl: z.string().url().max(500).nullable().optional(),
  tasks: z.array(ProjectTaskItem).optional(),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  const { id } = await context.params;
  const parsed = UpdateProjectBody.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid project payload", issues: parsed.error.issues },
      { status: 400 },
    );
  }
  const jar = await cookies();
  const result = await proxyToApi(`/projects/${id}`, {
    method: "PATCH",
    body: parsed.data,
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}

export async function DELETE(
  _request: Request,
  context: RouteContext,
): Promise<Response> {
  const { id } = await context.params;
  const jar = await cookies();
  const result = await proxyToApi(`/projects/${id}`, {
    method: "DELETE",
    cookieHeader: cookieHeaderFrom(jar),
  });
  if (result.status === 204) {
    return new NextResponse(null, { status: 204 });
  }
  return NextResponse.json(result.body, { status: result.status });
}
