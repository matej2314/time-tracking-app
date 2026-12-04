import { cookies } from "next/headers";
import { apiBaseUrl } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  const jar = await cookies();
  const cookieHeader = cookieHeaderFrom(jar);
  const upstream = await fetch(`${apiBaseUrl()}/events/day-feed`, {
    method: "GET",
    headers: {
      accept: "text/event-stream",
      ...(cookieHeader ? { cookie: cookieHeader } : {}),
    },
    cache: "no-store",
    signal: request.signal,
  });

  if (!upstream.ok || upstream.body == null) {
    const text = await upstream.text().catch(() => "");
    return new Response(text || "Unauthorized", {
      status: upstream.status === 401 ? 401 : upstream.status || 502,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  return new Response(upstream.body, {
    status: 200,
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    },
  });
}
