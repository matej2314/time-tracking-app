import {
  asProjectId,
  type SummaryStatistics,
  type SummaryStatisticsProject,
} from "@time-tracking/shared";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function parseSummaryStatistics(raw: unknown): SummaryStatistics | null {
  if (!isRecord(raw)) return null;
  if (
    typeof raw.workDurationMs !== "number" ||
    typeof raw.pauseDurationMs !== "number" ||
    !Array.isArray(raw.projects)
  ) {
    return null;
  }
  const projects: SummaryStatisticsProject[] = [];
  for (const item of raw.projects) {
    if (!isRecord(item)) return null;
    if (
      typeof item.projectId !== "string" ||
      typeof item.projectName !== "string" ||
      typeof item.workDurationMs !== "number"
    ) {
      return null;
    }
    projects.push({
      projectId: asProjectId(item.projectId),
      projectName: item.projectName,
      workDurationMs: item.workDurationMs,
    });
  }
  return {
    workDurationMs: raw.workDurationMs,
    pauseDurationMs: raw.pauseDurationMs,
    projects,
  };
}
