import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

const DayStatisticsQuery = z.object({
  from: z.iso.datetime({ offset: true }),
  to: z.iso.datetime({ offset: true }),
});

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const raw = Object.fromEntries(url.searchParams.entries());
  const parsed = DayStatisticsQuery.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid statistics/day query", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const qs = new URLSearchParams({
    from: parsed.data.from,
    to: parsed.data.to,
  });
  const jar = await cookies();
  const result = await proxyToApi(`/statistics/day?${qs.toString()}`, {
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}
