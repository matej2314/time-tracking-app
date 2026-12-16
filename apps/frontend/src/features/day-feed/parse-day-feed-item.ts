import type { DayFeedListItem } from "@/features/day-feed/day-feed.types";

function isIntervalType(value: unknown): value is "work" | "pause" {
  return value === "work" || value === "pause";
}

function optionalStringOrNull(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") return value;
  return null;
}

export function parseDayFeedItem(raw: unknown): DayFeedListItem | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (
    typeof r.id !== "string" ||
    typeof r.trackingId !== "string" ||
    typeof r.projectId !== "string" ||
    typeof r.projectName !== "string" ||
    (typeof r.employerId !== "string" && r.employerId !== null) ||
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
    employerIsSystem: r.employerIsSystem === true,
    taskId: optionalStringOrNull(r.taskId),
    taskName: optionalStringOrNull(r.taskName),
    type: r.type,
    startedAt: r.startedAt,
    endedAt: r.endedAt,
    durationMs: r.durationMs,
  };
}
