import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

const SHEET_PAGE_SIZES = [10, 25, 50, 100] as const;

const SheetsQuery = z.object({
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce
    .number()
    .int()
    .refine((n): n is (typeof SHEET_PAGE_SIZES)[number] =>
      (SHEET_PAGE_SIZES as readonly number[]).includes(n),
    )
    .optional(),
});

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const raw = Object.fromEntries(url.searchParams.entries());
  const parsed = SheetsQuery.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid sheets query", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  // Forward tylko obecne klucze — bez XOR / bez domyślania (dual-mode w api).
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(parsed.data)) {
    if (value !== undefined) qs.set(key, String(value));
  }
  const path = qs.size > 0 ? `/sheets?${qs.toString()}` : "/sheets";

  const jar = await cookies();
  const result = await proxyToApi(path, {
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}
