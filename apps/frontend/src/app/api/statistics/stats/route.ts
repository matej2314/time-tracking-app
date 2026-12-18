import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

const StatsStatisticsQuery = z.object({
  projectId: z.string().uuid().optional(),
  employerId: z.string().uuid().optional(),
  taskId: z.string().uuid().optional(),
  type: z.enum(["work", "pause"]).optional(),
  from: z.iso.datetime({ offset: true }).optional(),
  to: z.iso.datetime({ offset: true }).optional(),
  noEmployer: z.literal("true").optional(),
  noTask: z.literal("true").optional(),
});

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const raw = Object.fromEntries(url.searchParams.entries());
  const parsed = StatsStatisticsQuery.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      {
        message: "Invalid statistics/stats query",
        issues: parsed.error.issues,
      },
      { status: 400 },
    );
  }

  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(parsed.data)) {
    if (value !== undefined) qs.set(key, String(value));
  }
  const path =
    qs.size > 0 ? `/statistics/stats?${qs.toString()}` : "/statistics/stats";

  const jar = await cookies();
  const result = await proxyToApi(path, {
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}
