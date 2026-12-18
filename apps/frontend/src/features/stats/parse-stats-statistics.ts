import {
  asEmployerId,
  asProjectId,
  asTaskId,
  asTrackingId,
} from "@time-tracking/shared";
import type {
  StatsContext,
  StatsDurationBucketKey,
  StatsFilterOptions,
  StatsHeatmapCell,
  StatsKpi,
  StatsMixItem,
  StatsSeriesBucket,
  StatsSeriesByGrain,
  StatsSessionAnatomy,
  StatsSessionRow,
  StatsStatistics,
} from "@time-tracking/shared";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNum(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isShare(value: unknown): value is number | null {
  return value === null || isNum(value);
}

const BUCKETS: StatsDurationBucketKey[] = [
  "lt30m",
  "m30to60",
  "h1to2",
  "h2to4",
  "ge4h",
];

function isBucketKey(value: string): value is StatsDurationBucketKey {
  return (BUCKETS as readonly string[]).includes(value);
}

function parseKpi(raw: unknown): StatsKpi | null {
  if (!isRecord(raw)) return null;
  if (
    !isNum(raw.workDurationMs) ||
    !isNum(raw.pauseDurationMs) ||
    !isNum(raw.totalDurationMs) ||
    !isShare(raw.pauseShare) ||
    !isNum(raw.closedSessionCount) ||
    !isNum(raw.closedWorkIntervalCount) ||
    !isNum(raw.closedPauseIntervalCount) ||
    !isNum(raw.activeDayCount) ||
    !isNum(raw.avgWorkPerActiveDayMs) ||
    !isNum(raw.avgSessionWorkMs) ||
    !isNum(raw.maxSessionWorkMs)
  ) {
    return null;
  }
  return {
    workDurationMs: raw.workDurationMs,
    pauseDurationMs: raw.pauseDurationMs,
    totalDurationMs: raw.totalDurationMs,
    pauseShare: raw.pauseShare,
    closedSessionCount: raw.closedSessionCount,
    closedWorkIntervalCount: raw.closedWorkIntervalCount,
    closedPauseIntervalCount: raw.closedPauseIntervalCount,
    activeDayCount: raw.activeDayCount,
    avgWorkPerActiveDayMs: raw.avgWorkPerActiveDayMs,
    avgSessionWorkMs: raw.avgSessionWorkMs,
    maxSessionWorkMs: raw.maxSessionWorkMs,
  };
}

function parseBucket(raw: unknown): StatsSeriesBucket | null {
  if (!isRecord(raw) || typeof raw.key !== "string") return null;
  if (
    !isNum(raw.workDurationMs) ||
    !isNum(raw.pauseDurationMs) ||
    !isNum(raw.totalDurationMs)
  ) {
    return null;
  }
  return {
    key: raw.key,
    workDurationMs: raw.workDurationMs,
    pauseDurationMs: raw.pauseDurationMs,
    totalDurationMs: raw.totalDurationMs,
  };
}

function parseBucketList(raw: unknown): StatsSeriesBucket[] | null {
  if (!Array.isArray(raw)) return null;
  const out: StatsSeriesBucket[] = [];
  for (const item of raw) {
    const parsed = parseBucket(item);
    if (parsed == null) return null;
    out.push(parsed);
  }
  return out;
}

function parseSeries(raw: unknown): StatsSeriesByGrain | null {
  if (!isRecord(raw)) return null;
  const daily = parseBucketList(raw.daily);
  const weekly = parseBucketList(raw.weekly);
  const monthly = parseBucketList(raw.monthly);
  const all = parseBucketList(raw.all);
  if (daily == null || weekly == null || monthly == null || all == null) {
    return null;
  }
  return { daily, weekly, monthly, all };
}

function parseMixItem(raw: unknown): StatsMixItem | null {
  if (!isRecord(raw)) return null;
  if (raw.id !== null && typeof raw.id !== "string") return null;
  if (typeof raw.name !== "string" || typeof raw.employerIsSystem !== "boolean") {
    return null;
  }
  if (
    !isNum(raw.workDurationMs) ||
    !isNum(raw.pauseDurationMs) ||
    !isNum(raw.totalDurationMs)
  ) {
    return null;
  }
  return {
    id: raw.id,
    name: raw.name,
    employerIsSystem: raw.employerIsSystem,
    workDurationMs: raw.workDurationMs,
    pauseDurationMs: raw.pauseDurationMs,
    totalDurationMs: raw.totalDurationMs,
  };
}

function parseMixList(raw: unknown): StatsMixItem[] | null {
  if (!Array.isArray(raw)) return null;
  const out: StatsMixItem[] = [];
  for (const item of raw) {
    const parsed = parseMixItem(item);
    if (parsed == null) return null;
    out.push(parsed);
  }
  return out;
}

function parseMixGroup(raw: unknown): StatsStatistics["mix"] | null {
  if (!isRecord(raw)) return null;
  const projects = parseMixList(raw.projects);
  const employers = parseMixList(raw.employers);
  const tasks = parseMixList(raw.tasks);
  if (projects == null || employers == null || tasks == null) return null;
  return { projects, employers, tasks };
}

function parseHeatmap(raw: unknown): StatsHeatmapCell[] | null {
  if (!Array.isArray(raw)) return null;
  const out: StatsHeatmapCell[] = [];
  for (const item of raw) {
    if (!isRecord(item) || !isNum(item.hour) || !isNum(item.workDurationMs)) {
      return null;
    }
    const d = item.isoWeekday;
    if (d !== 1 && d !== 2 && d !== 3 && d !== 4 && d !== 5 && d !== 6 && d !== 7) {
      return null;
    }
    out.push({
      isoWeekday: d,
      hour: item.hour,
      workDurationMs: item.workDurationMs,
    });
  }
  return out;
}

function parseAnatomy(raw: unknown): StatsSessionAnatomy | null {
  if (!isRecord(raw) || !Array.isArray(raw.durationBuckets)) return null;
  if (
    !isNum(raw.avgPauseCountPerSession) ||
    !isNum(raw.avgWorkSegmentCountPerSession) ||
    !isShare(raw.pauseShare)
  ) {
    return null;
  }
  const durationBuckets: StatsSessionAnatomy["durationBuckets"] = [];
  for (const item of raw.durationBuckets) {
    if (!isRecord(item) || typeof item.key !== "string") return null;
    if (!isBucketKey(item.key)) return null;
    if (!isNum(item.sessionCount) || !isNum(item.workDurationMs)) return null;
    durationBuckets.push({
      key: item.key,
      sessionCount: item.sessionCount,
      workDurationMs: item.workDurationMs,
    });
  }
  return {
    avgPauseCountPerSession: raw.avgPauseCountPerSession,
    avgWorkSegmentCountPerSession: raw.avgWorkSegmentCountPerSession,
    pauseShare: raw.pauseShare,
    durationBuckets,
  };
}

function parseContext(raw: unknown): StatsContext | null | undefined {
  if (raw === null) return null;
  if (!isRecord(raw)) return undefined;
  if (raw.kind !== "project" && raw.kind !== "employer") return undefined;
  const kpi = parseKpi(raw.kpi);
  const mix = parseMixList(raw.mix);
  if (kpi == null || mix == null || !isShare(raw.workShareOfUser)) {
    return undefined;
  }
  return { kind: raw.kind, kpi, mix, workShareOfUser: raw.workShareOfUser };
}

function parseSession(raw: unknown): StatsSessionRow | null {
  if (!isRecord(raw)) return null;
  if (
    typeof raw.trackingId !== "string" ||
    typeof raw.projectId !== "string" ||
    typeof raw.projectName !== "string" ||
    typeof raw.startedAt !== "string" ||
    typeof raw.employerIsSystem !== "boolean" ||
    !isNum(raw.workDurationMs) ||
    !isNum(raw.pauseDurationMs)
  ) {
    return null;
  }
  if (raw.employerId !== null && typeof raw.employerId !== "string") return null;
  if (raw.employerName !== null && typeof raw.employerName !== "string") {
    return null;
  }
  if (raw.stoppedAt !== null && typeof raw.stoppedAt !== "string") return null;
  return {
    trackingId: asTrackingId(raw.trackingId),
    projectId: asProjectId(raw.projectId),
    projectName: raw.projectName,
    employerId: raw.employerId == null ? null : asEmployerId(raw.employerId),
    employerName: raw.employerName,
    employerIsSystem: raw.employerIsSystem,
    startedAt: raw.startedAt,
    stoppedAt: raw.stoppedAt,
    workDurationMs: raw.workDurationMs,
    pauseDurationMs: raw.pauseDurationMs,
  };
}

function parseFilterOptions(raw: unknown): StatsFilterOptions | null {
  if (!isRecord(raw)) return null;
  if (!Array.isArray(raw.projects) || !Array.isArray(raw.employers)) return null;
  if (!Array.isArray(raw.tasks)) return null;
  if (typeof raw.hasNoEmployer !== "boolean" || typeof raw.hasNoTask !== "boolean") {
    return null;
  }
  const projects: StatsFilterOptions["projects"] = [];
  for (const item of raw.projects) {
    if (!isRecord(item) || typeof item.projectId !== "string") return null;
    if (typeof item.projectName !== "string") return null;
    projects.push({
      projectId: asProjectId(item.projectId),
      projectName: item.projectName,
    });
  }
  const employers: StatsFilterOptions["employers"] = [];
  for (const item of raw.employers) {
    if (!isRecord(item) || typeof item.employerId !== "string") return null;
    if (
      typeof item.employerName !== "string" ||
      typeof item.employerIsSystem !== "boolean"
    ) {
      return null;
    }
    employers.push({
      employerId: asEmployerId(item.employerId),
      employerName: item.employerName,
      employerIsSystem: item.employerIsSystem,
    });
  }
  const tasks: StatsFilterOptions["tasks"] = [];
  for (const item of raw.tasks) {
    if (!isRecord(item) || typeof item.taskId !== "string") return null;
    if (typeof item.taskName !== "string" || typeof item.projectId !== "string") {
      return null;
    }
    tasks.push({
      taskId: asTaskId(item.taskId),
      taskName: item.taskName,
      projectId: asProjectId(item.projectId),
    });
  }
  return {
    projects,
    employers,
    tasks,
    hasNoEmployer: raw.hasNoEmployer,
    hasNoTask: raw.hasNoTask,
  };
}

export function parseStatsStatistics(raw: unknown): StatsStatistics | null {
  if (!isRecord(raw) || !isRecord(raw.tables)) return null;
  const kpi = parseKpi(raw.kpi);
  const series = parseSeries(raw.series);
  const mix = parseMixGroup(raw.mix);
  const rankings = parseMixGroup(raw.rankings);
  const heatmap = parseHeatmap(raw.heatmap);
  const sessionAnatomy = parseAnatomy(raw.sessionAnatomy);
  const context = parseContext(raw.context);
  const filterOptions = parseFilterOptions(raw.filterOptions);
  if (
    kpi == null ||
    series == null ||
    mix == null ||
    rankings == null ||
    heatmap == null ||
    sessionAnatomy == null ||
    context === undefined ||
    filterOptions == null
  ) {
    return null;
  }
  const projects = parseMixList(raw.tables.projects);
  const employers = parseMixList(raw.tables.employers);
  const tasks = parseMixList(raw.tables.tasks);
  if (
    projects == null ||
    employers == null ||
    tasks == null ||
    !Array.isArray(raw.tables.sessions)
  ) {
    return null;
  }
  const sessions: StatsSessionRow[] = [];
  for (const item of raw.tables.sessions) {
    const parsed = parseSession(item);
    if (parsed == null) return null;
    sessions.push(parsed);
  }
  return {
    kpi,
    series,
    mix,
    rankings,
    heatmap,
    sessionAnatomy,
    context,
    tables: { projects, employers, tasks, sessions },
    filterOptions,
  };
}
