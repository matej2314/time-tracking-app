import type { DayFeedListItem } from "@/features/day-feed/day-feed.types";

function isIntervalType(value: unknown): value is "work" | "pause" {
  return value === "work" || value === "pause";
}

/** Zawęża unknown z API / SSE do zamkniętego wpisu feedu. */
export function parseDayFeedItem(raw: unknown): DayFeedListItem | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (
    typeof r.id !== "string" ||
    typeof r.trackingId !== "string" ||
    typeof r.projectId !== "string" ||
    typeof r.projectName !== "string" ||
    typeof r.employerId !== "string" ||
    typeof r.employerName !== "string" ||
    !isIntervalType(r.type) ||
    typeof r.startedAt !== "string" ||
    typeof r.endedAt !== "string" ||
    typeof r.durationMs !== "number"
  ) {
    return null;
  }
  return {
    id: r.id,
    trackingId: r.trackingId,
    projectId: r.projectId,
    projectName: r.projectName,
    employerId: r.employerId,
    employerName: r.employerName,
    type: r.type,
    startedAt: r.startedAt,
    endedAt: r.endedAt,
    durationMs: r.durationMs,
  };
}
