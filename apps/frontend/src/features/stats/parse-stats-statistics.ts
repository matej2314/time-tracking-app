import { asEmployerId, asProjectId, asTaskId } from "@time-tracking/shared";
import type {
  StatsCalendarDay,
  StatsDayHourCell,
  StatsDayHours,
  StatsDayShape,
  StatsFilterOptions,
  StatsFocus,
  StatsFocusBucketKey,
  StatsForWhomBucket,
  StatsForWhomSeries,
  StatsGeneral,
  StatsGeneralEmployerCount,
  StatsGeneralSeries,
  StatsHeatmapCell,
  StatsKpi,
  StatsPeriodComparison,
  StatsPeriodMetrics,
  StatsSankey,
  StatsSettlement,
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

function parseKpi(raw: unknown): StatsKpi | null {
  if (!isRecord(raw)) return null;
  if (
    !isNum(raw.workDurationMs) ||
    !(raw.medianWorkSegmentMs === null || isNum(raw.medianWorkSegmentMs)) ||
    !isNum(raw.workDayCount) ||
    !isNum(raw.noTaskWorkDurationMs) ||
    !isShare(raw.noTaskWorkShare)
  ) {
    return null;
  }
  return {
    workDurationMs: raw.workDurationMs,
    medianWorkSegmentMs: raw.medianWorkSegmentMs,
    workDayCount: raw.workDayCount,
    noTaskWorkDurationMs: raw.noTaskWorkDurationMs,
    noTaskWorkShare: raw.noTaskWorkShare,
  };
}

function parseForWhomBucket(raw: unknown): StatsForWhomBucket | null {
  if (!isRecord(raw) || typeof raw.key !== "string") return null;
  if (
    !isNum(raw.clientsWorkDurationMs) ||
    !isNum(raw.ownWorkDurationMs) ||
    !isNum(raw.noEmployerWorkDurationMs)
  ) {
    return null;
  }
  return {
    key: raw.key,
    clientsWorkDurationMs: raw.clientsWorkDurationMs,
    ownWorkDurationMs: raw.ownWorkDurationMs,
    noEmployerWorkDurationMs: raw.noEmployerWorkDurationMs,
  };
}

function parseForWhomList(raw: unknown): StatsForWhomBucket[] | null {
  if (!Array.isArray(raw)) return null;
  const out: StatsForWhomBucket[] = [];
  for (const item of raw) {
    const parsed = parseForWhomBucket(item);
    if (parsed == null) return null;
    out.push(parsed);
  }
  return out;
}

function parseForWhom(raw: unknown): StatsForWhomSeries | null {
  if (!isRecord(raw)) return null;
  const daily = parseForWhomList(raw.daily);
  const weekly = parseForWhomList(raw.weekly);
  const monthly = parseForWhomList(raw.monthly);
  const all = parseForWhomList(raw.all);
  if (daily == null || weekly == null || monthly == null || all == null) {
    return null;
  }
  return { daily, weekly, monthly, all };
}

function parseSankey(raw: unknown): StatsSankey | null {
  if (
    !isRecord(raw) ||
    !Array.isArray(raw.nodes) ||
    !Array.isArray(raw.links)
  ) {
    return null;
  }
  if (!isShare(raw.top1ProjectShare) || !isShare(raw.top3ProjectShare)) {
    return null;
  }
  const nodes: StatsSankey["nodes"] = [];
  for (const item of raw.nodes) {
    if (
      !isRecord(item) ||
      typeof item.id !== "string" ||
      typeof item.name !== "string"
    ) {
      return null;
    }
    if (
      item.kind !== "employer" &&
      item.kind !== "project" &&
      item.kind !== "task"
    ) {
      return null;
    }
    if (typeof item.employerIsSystem !== "boolean") return null;
    nodes.push({
      id: item.id,
      name: item.name,
      kind: item.kind,
      employerIsSystem: item.employerIsSystem,
    });
  }
  const links: StatsSankey["links"] = [];
  for (const item of raw.links) {
    if (
      !isRecord(item) ||
      typeof item.source !== "string" ||
      typeof item.target !== "string"
    ) {
      return null;
    }
    if (!isNum(item.workDurationMs)) return null;
    links.push({
      source: item.source,
      target: item.target,
      workDurationMs: item.workDurationMs,
    });
  }
  return {
    nodes,
    links,
    top1ProjectShare: raw.top1ProjectShare,
    top3ProjectShare: raw.top3ProjectShare,
  };
}

function parseHeatmap(raw: unknown): StatsHeatmapCell[] | null {
  if (!Array.isArray(raw)) return null;
  const out: StatsHeatmapCell[] = [];
  for (const item of raw) {
    if (!isRecord(item) || !isNum(item.hour) || !isNum(item.workDurationMs)) {
      return null;
    }
    const d = item.isoWeekday;
    if (
      d !== 1 &&
      d !== 2 &&
      d !== 3 &&
      d !== 4 &&
      d !== 5 &&
      d !== 6 &&
      d !== 7
    ) {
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

function parseCalendar(raw: unknown): StatsCalendarDay[] | null {
  if (!Array.isArray(raw)) return null;
  const out: StatsCalendarDay[] = [];
  for (const item of raw) {
    if (
      !isRecord(item) ||
      typeof item.ymd !== "string" ||
      !isNum(item.workDurationMs)
    ) {
      return null;
    }
    out.push({ ymd: item.ymd, workDurationMs: item.workDurationMs });
  }
  return out;
}

function isHour(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 23
  );
}

function parseDayHourCell(raw: unknown): StatsDayHourCell | null {
  if (!isRecord(raw) || !isHour(raw.hour)) return null;
  if (!isNum(raw.workDurationMs) || !isNum(raw.pauseDurationMs)) return null;
  return {
    hour: raw.hour,
    workDurationMs: raw.workDurationMs,
    pauseDurationMs: raw.pauseDurationMs,
  };
}

function parseDayHours(raw: unknown): StatsDayHours[] | null {
  if (!Array.isArray(raw)) return null;
  const out: StatsDayHours[] = [];
  for (const item of raw) {
    if (!isRecord(item) || typeof item.ymd !== "string") return null;
    if (!Array.isArray(item.hours) || item.hours.length !== 24) return null;
    const hours: StatsDayHourCell[] = [];
    for (let i = 0; i < 24; i++) {
      const cell = parseDayHourCell(item.hours[i]);
      if (cell == null || cell.hour !== i) return null;
      hours.push(cell);
    }
    out.push({ ymd: item.ymd, hours });
  }
  return out;
}

function parseDayShape(raw: unknown): StatsDayShape[] | null {
  if (!Array.isArray(raw)) return null;
  const out: StatsDayShape[] = [];
  for (const item of raw) {
    if (!isRecord(item) || typeof item.ymd !== "string") return null;
    if (
      !isNum(item.workDurationMs) ||
      !isNum(item.pauseDurationMs) ||
      !isNum(item.gapDurationMs)
    ) {
      return null;
    }
    out.push({
      ymd: item.ymd,
      workDurationMs: item.workDurationMs,
      pauseDurationMs: item.pauseDurationMs,
      gapDurationMs: item.gapDurationMs,
    });
  }
  return out;
}

const FOCUS_KEYS: StatsFocusBucketKey[] = [
  "lt15m",
  "m15to45",
  "m45to90",
  "ge90m",
];
function isFocusKey(value: string): value is StatsFocusBucketKey {
  return (FOCUS_KEYS as readonly string[]).includes(value);
}

function parseFocus(raw: unknown): StatsFocus | null {
  if (!isRecord(raw) || !Array.isArray(raw.workSegmentHistogram)) return null;
  const workSegmentHistogram: StatsFocus["workSegmentHistogram"] = [];
  for (const item of raw.workSegmentHistogram) {
    if (
      !isRecord(item) ||
      typeof item.key !== "string" ||
      !isFocusKey(item.key)
    ) {
      return null;
    }
    if (!isNum(item.intervalCount) || !isNum(item.workDurationMs)) return null;
    workSegmentHistogram.push({
      key: item.key,
      intervalCount: item.intervalCount,
      workDurationMs: item.workDurationMs,
    });
  }
  return { workSegmentHistogram };
}

function parsePeriodMetrics(raw: unknown): StatsPeriodMetrics | null {
  if (!isRecord(raw)) return null;
  if (
    !isNum(raw.workDurationMs) ||
    !isShare(raw.clientsShare) ||
    !isShare(raw.ownShare) ||
    !isShare(raw.noEmployerShare) ||
    !(raw.medianWorkSegmentMs === null || isNum(raw.medianWorkSegmentMs)) ||
    !isNum(raw.workDayCount)
  ) {
    return null;
  }
  return {
    workDurationMs: raw.workDurationMs,
    clientsShare: raw.clientsShare,
    ownShare: raw.ownShare,
    noEmployerShare: raw.noEmployerShare,
    medianWorkSegmentMs: raw.medianWorkSegmentMs,
    workDayCount: raw.workDayCount,
  };
}

function parseComparison(
  raw: unknown,
): StatsPeriodComparison | null | undefined {
  if (raw === null) return null;
  if (!isRecord(raw)) return undefined;
  if (
    typeof raw.previousFrom !== "string" ||
    typeof raw.previousTo !== "string"
  ) {
    return undefined;
  }
  const current = parsePeriodMetrics(raw.current);
  const previous = parsePeriodMetrics(raw.previous);
  if (current == null || previous == null) return undefined;
  return {
    previousFrom: raw.previousFrom,
    previousTo: raw.previousTo,
    current,
    previous,
  };
}

function parseSettlement(raw: unknown): StatsSettlement | null {
  if (!isRecord(raw)) return null;
  if (
    !isNum(raw.syncedSessionCount) ||
    !isNum(raw.pendingSessionCount) ||
    !isNum(raw.noSheetSessionCount)
  ) {
    return null;
  }
  return {
    syncedSessionCount: raw.syncedSessionCount,
    pendingSessionCount: raw.pendingSessionCount,
    noSheetSessionCount: raw.noSheetSessionCount,
  };
}

function parseFilterOptions(raw: unknown): StatsFilterOptions | null {
  if (!isRecord(raw)) return null;
  if (!Array.isArray(raw.projects) || !Array.isArray(raw.employers))
    return null;
  if (!Array.isArray(raw.tasks)) return null;
  if (
    typeof raw.hasNoEmployer !== "boolean" ||
    typeof raw.hasNoTask !== "boolean"
  ) {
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
    if (
      typeof item.taskName !== "string" ||
      typeof item.projectId !== "string"
    ) {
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

function parseGeneralCount(raw: unknown): StatsGeneralEmployerCount | null {
  if (!isRecord(raw) || typeof raw.key !== "string") return null;
  if (typeof raw.name !== "string") return null;
  if (typeof raw.employerIsSystem !== "boolean") return null;
  if (!isNum(raw.projectCount)) return null;
  return {
    key: raw.key,
    name: raw.name,
    employerIsSystem: raw.employerIsSystem,
    projectCount: raw.projectCount,
  };
}

function parseGeneralSeries(raw: unknown): StatsGeneralSeries | null {
  if (!isRecord(raw) || typeof raw.key !== "string") return null;
  if (typeof raw.name !== "string") return null;
  if (typeof raw.employerIsSystem !== "boolean") return null;
  if (!Array.isArray(raw.points)) return null;
  const points: StatsGeneralSeries["points"] = [];
  for (const item of raw.points) {
    if (
      !isRecord(item) ||
      typeof item.ymd !== "string" ||
      !isNum(item.workDurationMs)
    ) {
      return null;
    }
    points.push({ ymd: item.ymd, workDurationMs: item.workDurationMs });
  }
  return {
    key: raw.key,
    name: raw.name,
    employerIsSystem: raw.employerIsSystem,
    points,
  };
}

function parseGeneral(raw: unknown): StatsGeneral | null {
  if (!isRecord(raw)) return null;
  if (
    !Array.isArray(raw.employerProjectCounts) ||
    !Array.isArray(raw.days) ||
    !Array.isArray(raw.employerHours) ||
    !Array.isArray(raw.projectHours)
  ) {
    return null;
  }
  const employerProjectCounts: StatsGeneralEmployerCount[] = [];
  for (const item of raw.employerProjectCounts) {
    const parsed = parseGeneralCount(item);
    if (parsed == null) return null;
    employerProjectCounts.push(parsed);
  }
  const days: string[] = [];
  for (const item of raw.days) {
    if (typeof item !== "string") return null;
    days.push(item);
  }
  const employerHours: StatsGeneralSeries[] = [];
  for (const item of raw.employerHours) {
    const parsed = parseGeneralSeries(item);
    if (parsed == null) return null;
    employerHours.push(parsed);
  }
  const projectHours: StatsGeneralSeries[] = [];
  for (const item of raw.projectHours) {
    const parsed = parseGeneralSeries(item);
    if (parsed == null) return null;
    projectHours.push(parsed);
  }
  return { employerProjectCounts, days, employerHours, projectHours };
}

export function parseStatsStatistics(raw: unknown): StatsStatistics | null {
  if (!isRecord(raw)) return null;
  const kpi = parseKpi(raw.kpi);
  const general = parseGeneral(raw.general);
  const forWhom = parseForWhom(raw.forWhom);
  const sankey = parseSankey(raw.sankey);
  const heatmap = parseHeatmap(raw.heatmap);
  const calendar = parseCalendar(raw.calendar);
  const dayHours = parseDayHours(raw.dayHours);
  const dayShape = parseDayShape(raw.dayShape);
  const focus = parseFocus(raw.focus);
  const comparison = parseComparison(raw.comparison);
  const settlement = parseSettlement(raw.settlement);
  const filterOptions = parseFilterOptions(raw.filterOptions);
  if (
    kpi == null ||
    general == null ||
    forWhom == null ||
    sankey == null ||
    heatmap == null ||
    calendar == null ||
    dayHours == null ||
    dayShape == null ||
    focus == null ||
    comparison === undefined ||
    settlement == null ||
    filterOptions == null
  ) {
    return null;
  }
  return {
    kpi,
    general,
    forWhom,
    sankey,
    heatmap,
    calendar,
    dayHours,
    dayShape,
    focus,
    comparison,
    settlement,
    filterOptions,
  };
}
