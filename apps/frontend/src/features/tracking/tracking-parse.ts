import type { TrackingSession } from "@time-tracking/shared";
import type { TrackingProjectOption } from "@/features/tracking/tracking.types";

export function projectsFromBody(body: unknown): TrackingProjectOption[] {
  return Array.isArray(body) ? (body as TrackingProjectOption[]) : [];
}

export function sessionFromBody(body: unknown): TrackingSession | null {
  if (body == null || typeof body !== "object") {
    return null;
  }
  const candidate = body as { status?: unknown; intervals?: unknown };
  if (
    candidate.status !== "running" &&
    candidate.status !== "paused" &&
    candidate.status !== "stopped"
  ) {
    return null;
  }
  if (!Array.isArray(candidate.intervals)) {
    return null;
  }
  return body as TrackingSession;
}

export function sessionFromActive(
  status: number,
  body: unknown,
): TrackingSession | null {
  if (status === 204 || status !== 200) {
    return null;
  }
  return sessionFromBody(body);
}
