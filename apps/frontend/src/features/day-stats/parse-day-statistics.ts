import {
  asProjectId,
  type DayStatistics,
  type DayStatisticsProject,
  type DayStatisticsSegment,
  type IntervalType,
} from "@time-tracking/shared";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isIntervalType(value: unknown): value is IntervalType {
  return value === "work" || value === "pause";
}

export function parseDayStatistics(raw: unknown): DayStatistics | null {
  if (!isRecord(raw)) return null;
  if (
    typeof raw.workDurationMs !== "number" ||
    typeof raw.pauseDurationMs !== "number" ||
    !Array.isArray(raw.projects)
  ) {
    return null;
  }
  const projects: DayStatisticsProject[] = [];
  for (const item of raw.projects) {
    if (!isRecord(item)) return null;
    if (
      typeof item.projectId !== "string" ||
      typeof item.projectName !== "string" ||
      typeof item.workDurationMs !== "number" ||
      typeof item.pauseDurationMs !== "number" ||
      !Array.isArray(item.segments)
    ) {
      return null;
    }
    const segments: DayStatisticsSegment[] = [];
    for (const seg of item.segments) {
      if (!isRecord(seg)) return null;
      if (!isIntervalType(seg.type) || typeof seg.durationMs !== "number") {
        return null;
      }
      segments.push({ type: seg.type, durationMs: seg.durationMs });
    }
    projects.push({
      projectId: asProjectId(item.projectId),
      projectName: item.projectName,
      workDurationMs: item.workDurationMs,
      pauseDurationMs: item.pauseDurationMs,
      segments,
    });
  }
  return {
    workDurationMs: raw.workDurationMs,
    pauseDurationMs: raw.pauseDurationMs,
    projects,
  };
}
