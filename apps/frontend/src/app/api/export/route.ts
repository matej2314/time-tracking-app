import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { proxyBinaryToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

const ExportQuery = z.object({
  projectId: z.string().uuid().optional(),
  employerId: z.string().uuid().optional(),
  from: z.iso.datetime({ offset: true }).optional(),
  to: z.iso.datetime({ offset: true }).optional(),
});

const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const raw = Object.fromEntries(url.searchParams.entries());
  const parsed = ExportQuery.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid export query", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(parsed.data)) {
    if (value !== undefined) qs.set(key, String(value));
  }
  const path = qs.size > 0 ? `/export?${qs.toString()}` : "/export";

  const jar = await cookies();
  const result = await proxyBinaryToApi(path, cookieHeaderFrom(jar));

  if (result.status >= 400) {
    const text = new TextDecoder().decode(result.body);
    let body: unknown = text;
    try {
      body = JSON.parse(text) as unknown;
    } catch {
      // keep text
    }
    return NextResponse.json(
      typeof body === "object" && body !== null
        ? body
        : { message: "Export failed", statusCode: result.status },
      { status: result.status },
    );
  }

  const headers = new Headers();
  headers.set("Content-Type", result.contentType ?? XLSX_MIME);
  headers.set(
    "Content-Disposition",
    result.contentDisposition ?? 'attachment; filename="intervals-export.xlsx"',
  );
  return new NextResponse(result.body, { status: result.status, headers });
}
