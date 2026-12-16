import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

const SummaryStatisticsQuery = z.object({
  projectId: z.string().uuid().optional(),
  employerId: z.string().uuid().optional(),
  type: z.enum(["work", "pause"]).optional(),
  from: z.iso.datetime({ offset: true }).optional(),
  to: z.iso.datetime({ offset: true }).optional(),
});

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const raw = Object.fromEntries(url.searchParams.entries());
  const parsed = SummaryStatisticsQuery.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      {
        message: "Invalid statistics/summary query",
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
    qs.size > 0
      ? `/statistics/summary?${qs.toString()}`
      : "/statistics/summary";

  const jar = await cookies();
  const result = await proxyToApi(path, {
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}
