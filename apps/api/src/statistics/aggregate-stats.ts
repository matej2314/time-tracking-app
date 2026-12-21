import {
  asEmployerId,
  asProjectId,
  asTaskId,
  clipSpan,
  splitByWarsawHour,
  splitByWarsawMidnight,
  warsawIsoWeekKey,
  warsawMonthKey,
  warsawParts,
  warsawYmdKey,
} from "@time-tracking/shared";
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
  StatsGrain,
  StatsHeatmapCell,
  StatsKpi,
  StatsPeriodComparison,
  StatsPeriodMetrics,
  StatsSankey,
  StatsSankeyLink,
  StatsSankeyNode,
  StatsGeneral,
  StatsSettlement,
  StatsStatistics,
} from "@time-tracking/shared";
import { generalFrom, type StatsCatalogProject } from "./general-stats";

export type StatsAggRow = {
  type: "work" | "pause";
  startedAt: Date;
  endedAt: Date;
  taskId: string | null;
  task: { id: string; taskName: string; projectId: string } | null;
  tracking: {
    id: string;
    startedAt: Date;
    stoppedAt: Date | null;
    isSynced: boolean;
    projectId: string;
    project: {
      name: string;
      deletedAt: Date | null;
      employerId: string | null;
      employer: { id: string; name: string; isSystem: boolean } | null;
      hasSheet: boolean;
    };
  };
};

export type StatsContentFilter = {
  projectId?: string;
  employerId?: string;
  taskId?: string;
  type?: "work" | "pause";
  noEmployer?: boolean;
  noTask?: boolean;
};

const FOCUS_KEYS: StatsFocusBucketKey[] = [
  "lt15m",
  "m15to45",
  "m45to90",
  "ge90m",
];

function durationMs(row: { startedAt: Date; endedAt: Date }): number {
  return Math.max(0, row.endedAt.getTime() - row.startedAt.getTime());
}

function employerBucket(row: StatsAggRow): "clients" | "own" | "none" {
  const employer = row.tracking.project.employer;
  if (employer == null) return "none";
  if (employer.isSystem) return "own";
  return "clients";
}

function medianMs(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const hi = sorted[mid];
  if (hi === undefined) return null;
  if (sorted.length % 2 === 1) return hi;
  const lo = sorted[mid - 1];
  if (lo === undefined) return null;
  return (lo + hi) / 2;
}

function share(part: number, whole: number): number | null {
  if (whole <= 0) return null;
  return part / whole;
}

function focusKey(workMs: number): StatsFocusBucketKey {
  if (workMs < 15 * 60_000) return "lt15m";
  if (workMs < 45 * 60_000) return "m15to45";
  if (workMs < 90 * 60_000) return "m45to90";
  return "ge90m";
}

function grainKey(grain: StatsGrain, instant: Date): string {
  if (grain === "all") return "all";
  if (grain === "daily") return warsawYmdKey(instant);
  if (grain === "weekly") return warsawIsoWeekKey(instant);
  return warsawMonthKey(instant);
}

export function clipRows(
  rows: StatsAggRow[],
  from: Date | undefined,
  to: Date | undefined,
): StatsAggRow[] {
  const out: StatsAggRow[] = [];
  for (const row of rows) {
    const clipped = clipSpan(row.startedAt, row.endedAt, from, to);
    if (clipped == null) continue;
    out.push({
      ...row,
      startedAt: clipped.startedAt,
      endedAt: clipped.endedAt,
    });
  }
  return out;
}

export function matchesContentFilter(
  row: StatsAggRow,
  filter: StatsContentFilter,
): boolean {
  if (
    filter.projectId !== undefined &&
    row.tracking.projectId !== filter.projectId
  ) {
    return false;
  }
  if (filter.noEmployer === true && row.tracking.project.employerId != null) {
    return false;
  }
  if (
    filter.employerId !== undefined &&
    row.tracking.project.employerId !== filter.employerId
  ) {
    return false;
  }
  if (filter.noTask === true && row.taskId != null) return false;
  if (filter.taskId !== undefined && row.taskId !== filter.taskId) return false;
  if (filter.type !== undefined && row.type !== filter.type) return false;
  return true;
}

export function filterOptionsFrom(rows: StatsAggRow[]): StatsFilterOptions {
  const projects = new Map<
    string,
    { projectId: ReturnType<typeof asProjectId>; projectName: string }
  >();
  const employers = new Map<
    string,
    {
      employerId: ReturnType<typeof asEmployerId>;
      employerName: string;
      employerIsSystem: boolean;
    }
  >();
  const tasks = new Map<
    string,
    {
      taskId: ReturnType<typeof asTaskId>;
      taskName: string;
      projectId: ReturnType<typeof asProjectId>;
    }
  >();
  let hasNoEmployer = false;
  let hasNoTask = false;

  for (const row of rows) {
    if (!projects.has(row.tracking.projectId)) {
      projects.set(row.tracking.projectId, {
        projectId: asProjectId(row.tracking.projectId),
        projectName: row.tracking.project.name,
      });
    }
    const employer = row.tracking.project.employer;
    if (employer == null) {
      hasNoEmployer = true;
    } else if (!employers.has(employer.id)) {
      employers.set(employer.id, {
        employerId: asEmployerId(employer.id),
        employerName: employer.name,
        employerIsSystem: employer.isSystem,
      });
    }
    if (row.task == null) {
      hasNoTask = true;
    } else if (!tasks.has(row.task.id)) {
      tasks.set(row.task.id, {
        taskId: asTaskId(row.task.id),
        taskName: row.task.taskName,
        projectId: asProjectId(row.task.projectId),
      });
    }
  }

  return {
    projects: [...projects.values()].sort((a, b) =>
      a.projectName.localeCompare(b.projectName),
    ),
    employers: [...employers.values()].sort((a, b) =>
      a.employerName.localeCompare(b.employerName),
    ),
    tasks: [...tasks.values()].sort((a, b) =>
      a.taskName.localeCompare(b.taskName),
    ),
    hasNoEmployer,
    hasNoTask,
  };
}

function forWhomSeries(
  rows: StatsAggRow[],
  grain: StatsGrain,
): StatsForWhomBucket[] {
  const map = new Map<string, StatsForWhomBucket>();
  if (grain === "all") {
    map.set("all", {
      key: "all",
      clientsWorkDurationMs: 0,
      ownWorkDurationMs: 0,
      noEmployerWorkDurationMs: 0,
    });
  }
  for (const row of rows) {
    if (row.type !== "work") continue;
    for (const slice of splitByWarsawMidnight({
      startedAt: row.startedAt,
      endedAt: row.endedAt,
    })) {
      const key = grainKey(grain, slice.startedAt);
      let bucket = map.get(key);
      if (bucket == null) {
        bucket = {
          key,
          clientsWorkDurationMs: 0,
          ownWorkDurationMs: 0,
          noEmployerWorkDurationMs: 0,
        };
        map.set(key, bucket);
      }
      const ms = durationMs(slice);
      const kind = employerBucket(row);
      if (kind === "clients") bucket.clientsWorkDurationMs += ms;
      else if (kind === "own") bucket.ownWorkDurationMs += ms;
      else bucket.noEmployerWorkDurationMs += ms;
    }
  }
  return [...map.values()].sort((a, b) => a.key.localeCompare(b.key));
}

function kpiFrom(rows: StatsAggRow[]): StatsKpi {
  let workDurationMs = 0;
  let noTaskWorkDurationMs = 0;
  const workSegments: number[] = [];
  const workDays = new Set<string>();

  for (const row of rows) {
    if (row.type !== "work") continue;
    const ms = durationMs(row);
    workDurationMs += ms;
    workSegments.push(ms);
    if (row.taskId == null) noTaskWorkDurationMs += ms;
    for (const slice of splitByWarsawMidnight({
      startedAt: row.startedAt,
      endedAt: row.endedAt,
    })) {
      if (durationMs(slice) > 0) workDays.add(warsawYmdKey(slice.startedAt));
    }
  }

  return {
    workDurationMs,
    medianWorkSegmentMs: medianMs(workSegments),
    workDayCount: workDays.size,
    noTaskWorkDurationMs,
    noTaskWorkShare: share(noTaskWorkDurationMs, workDurationMs),
  };
}

function periodMetrics(rows: StatsAggRow[]): StatsPeriodMetrics {
  const kpi = kpiFrom(rows);
  let clientsWorkDurationMs = 0;
  let ownWorkDurationMs = 0;
  let noEmployerWorkDurationMs = 0;
  for (const row of rows) {
    if (row.type !== "work") continue;
    const ms = durationMs(row);
    const kind = employerBucket(row);
    if (kind === "clients") clientsWorkDurationMs += ms;
    else if (kind === "own") ownWorkDurationMs += ms;
    else noEmployerWorkDurationMs += ms;
  }
  return {
    workDurationMs: kpi.workDurationMs,
    clientsShare: share(clientsWorkDurationMs, kpi.workDurationMs),
    ownShare: share(ownWorkDurationMs, kpi.workDurationMs),
    noEmployerShare: share(noEmployerWorkDurationMs, kpi.workDurationMs),
    medianWorkSegmentMs: kpi.medianWorkSegmentMs,
    workDayCount: kpi.workDayCount,
  };
}

function sankeyFrom(rows: StatsAggRow[]): StatsSankey {
  const nodes = new Map<string, StatsSankeyNode>();
  const links = new Map<string, StatsSankeyLink>();
  const projectWork = new Map<string, number>();
  let workTotal = 0;

  function addNode(node: StatsSankeyNode): void {
    if (!nodes.has(node.id)) nodes.set(node.id, node);
  }
  function addLink(source: string, target: string, ms: number): void {
    const key = `${source}>${target}`;
    const prev = links.get(key);
    if (prev == null) links.set(key, { source, target, workDurationMs: ms });
    else prev.workDurationMs += ms;
  }

  for (const row of rows) {
    if (row.type !== "work") continue;
    const ms = durationMs(row);
    workTotal += ms;
    const employer = row.tracking.project.employer;
    const employerId =
      employer == null
        ? "e:none"
        : employer.isSystem
          ? "e:own"
          : `e:${employer.id}`;
    addNode({
      id: employerId,
      name: employer == null ? "" : employer.name,
      kind: "employer",
      employerIsSystem: employer?.isSystem ?? false,
    });
    const projectId = `p:${row.tracking.projectId}`;
    addNode({
      id: projectId,
      name: row.tracking.project.name,
      kind: "project",
      employerIsSystem: false,
    });
    const taskId =
      row.task == null
        ? `t:none:${row.tracking.projectId}`
        : `t:${row.task.id}`;
    addNode({
      id: taskId,
      name: row.task == null ? "" : row.task.taskName,
      kind: "task",
      employerIsSystem: false,
    });
    addLink(employerId, projectId, ms);
    addLink(projectId, taskId, ms);
    projectWork.set(
      row.tracking.projectId,
      (projectWork.get(row.tracking.projectId) ?? 0) + ms,
    );
  }

  const ranked = [...projectWork.values()].sort((a, b) => b - a);
  const top1 = ranked[0] ?? 0;
  const top3 = ranked.slice(0, 3).reduce((n, v) => n + v, 0);

  return {
    nodes: [...nodes.values()],
    links: [...links.values()],
    top1ProjectShare: share(top1, workTotal),
    top3ProjectShare: share(top3, workTotal),
  };
}

function heatmapFrom(rows: StatsAggRow[]): StatsHeatmapCell[] {
  const heat = new Map<string, StatsHeatmapCell>();
  for (const row of rows) {
    if (row.type !== "work") continue;
    for (const daySlice of splitByWarsawMidnight({
      startedAt: row.startedAt,
      endedAt: row.endedAt,
    })) {
      for (const hourSlice of splitByWarsawHour(daySlice)) {
        const p = warsawParts(hourSlice.startedAt);
        const key = `${p.isoWeekday}:${p.hour}`;
        const add = durationMs(hourSlice);
        const prev = heat.get(key);
        if (prev == null) {
          heat.set(key, {
            isoWeekday: p.isoWeekday,
            hour: p.hour,
            workDurationMs: add,
          });
        } else {
          prev.workDurationMs += add;
        }
      }
    }
  }
  return [...heat.values()].sort(
    (a, b) => a.isoWeekday - b.isoWeekday || a.hour - b.hour,
  );
}

function calendarFrom(rows: StatsAggRow[]): StatsCalendarDay[] {
  const map = new Map<string, number>();
  for (const row of rows) {
    if (row.type !== "work") continue;
    for (const slice of splitByWarsawMidnight({
      startedAt: row.startedAt,
      endedAt: row.endedAt,
    })) {
      const ymd = warsawYmdKey(slice.startedAt);
      map.set(ymd, (map.get(ymd) ?? 0) + durationMs(slice));
    }
  }
  return [...map.entries()]
    .map(([ymd, workDurationMs]) => ({ ymd, workDurationMs }))
    .sort((a, b) => a.ymd.localeCompare(b.ymd));
}

function emptyDayHours(): StatsDayHourCell[] {
  return Array.from({ length: 24 }, (_, hour) => ({
    hour,
    workDurationMs: 0,
    pauseDurationMs: 0,
  }));
}

export function dayHoursFrom(rows: StatsAggRow[]): StatsDayHours[] {
  const days = new Map<string, StatsDayHourCell[]>();
  for (const row of rows) {
    for (const daySlice of splitByWarsawMidnight({
      startedAt: row.startedAt,
      endedAt: row.endedAt,
    })) {
      const ymd = warsawYmdKey(daySlice.startedAt);
      let hours = days.get(ymd);
      if (hours == null) {
        hours = emptyDayHours();
        days.set(ymd, hours);
      }
      for (const hourSlice of splitByWarsawHour(daySlice)) {
        const hour = warsawParts(hourSlice.startedAt).hour;
        const cell = hours[hour];
        if (cell == null) continue;
        const add = durationMs(hourSlice);
        if (row.type === "work") cell.workDurationMs += add;
        else cell.pauseDurationMs += add;
      }
    }
  }
  return [...days.entries()]
    .map(([ymd, hours]) => ({ ymd, hours }))
    .sort((a, b) => a.ymd.localeCompare(b.ymd));
}

function dayShapeFrom(rows: StatsAggRow[]): StatsDayShape[] {
  const days = new Map<
    string,
    { work: number; pause: number; start: number; end: number }
  >();
  for (const row of rows) {
    for (const slice of splitByWarsawMidnight({
      startedAt: row.startedAt,
      endedAt: row.endedAt,
    })) {
      const ymd = warsawYmdKey(slice.startedAt);
      const ms = durationMs(slice);
      let day = days.get(ymd);
      if (day == null) {
        day = {
          work: 0,
          pause: 0,
          start: slice.startedAt.getTime(),
          end: slice.endedAt.getTime(),
        };
        days.set(ymd, day);
      }
      if (row.type === "work") day.work += ms;
      else day.pause += ms;
      day.start = Math.min(day.start, slice.startedAt.getTime());
      day.end = Math.max(day.end, slice.endedAt.getTime());
    }
  }
  return [...days.entries()]
    .map(([ymd, day]) => ({
      ymd,
      workDurationMs: day.work,
      pauseDurationMs: day.pause,
      gapDurationMs: Math.max(0, day.end - day.start - day.work - day.pause),
    }))
    .sort((a, b) => a.ymd.localeCompare(b.ymd));
}

function focusFrom(rows: StatsAggRow[]): StatsFocus {
  const hist = new Map<
    StatsFocusBucketKey,
    { intervalCount: number; workDurationMs: number }
  >();
  for (const key of FOCUS_KEYS)
    hist.set(key, { intervalCount: 0, workDurationMs: 0 });
  for (const row of rows) {
    if (row.type !== "work") continue;
    const ms = durationMs(row);
    const acc = hist.get(focusKey(ms));
    if (acc != null) {
      acc.intervalCount += 1;
      acc.workDurationMs += ms;
    }
  }

  return {
    workSegmentHistogram: FOCUS_KEYS.map((key) => ({
      key,
      intervalCount: hist.get(key)?.intervalCount ?? 0,
      workDurationMs: hist.get(key)?.workDurationMs ?? 0,
    })),
  };
}

function settlementFrom(rows: StatsAggRow[]): StatsSettlement {
  const sessions = new Map<string, StatsAggRow>();
  for (const row of rows) {
    if (!sessions.has(row.tracking.id)) sessions.set(row.tracking.id, row);
  }
  let syncedSessionCount = 0;
  let pendingSessionCount = 0;
  let noSheetSessionCount = 0;
  for (const row of sessions.values()) {
    if (!row.tracking.project.hasSheet) noSheetSessionCount += 1;
    else if (row.tracking.isSynced) syncedSessionCount += 1;
    else pendingSessionCount += 1;
  }
  return { syncedSessionCount, pendingSessionCount, noSheetSessionCount };
}

export function aggregateStats(input: {
  rangeRows: StatsAggRow[];
  filteredRows: StatsAggRow[];
  comparison: StatsPeriodComparison | null;
  closedRows: StatsAggRow[];
  catalog: StatsCatalogProject[];
  now?: Date;
}): StatsStatistics {
  const { rangeRows, filteredRows, comparison, closedRows, catalog, now } =
    input;
  const forWhom: StatsForWhomSeries = {
    daily: forWhomSeries(filteredRows, "daily"),
    weekly: forWhomSeries(filteredRows, "weekly"),
    monthly: forWhomSeries(filteredRows, "monthly"),
    all: forWhomSeries(filteredRows, "all"),
  };
  const general: StatsGeneral = generalFrom({
    closedRows,
    catalog,
    ...(now !== undefined ? { now } : {}),
  });
  return {
    kpi: kpiFrom(filteredRows),
    general,
    forWhom,
    sankey: sankeyFrom(filteredRows),
    heatmap: heatmapFrom(filteredRows),
    calendar: calendarFrom(filteredRows),
    dayHours: dayHoursFrom(filteredRows),
    dayShape: dayShapeFrom(filteredRows),
    focus: focusFrom(filteredRows),
    comparison,
    settlement: settlementFrom(filteredRows),
    filterOptions: filterOptionsFrom(rangeRows),
  };
}

export function comparisonFrom(
  currentRows: StatsAggRow[],
  previousRows: StatsAggRow[],
  previousFrom: Date,
  previousTo: Date,
): StatsPeriodComparison {
  return {
    previousFrom: previousFrom.toISOString(),
    previousTo: previousTo.toISOString(),
    current: periodMetrics(currentRows),
    previous: periodMetrics(previousRows),
  };
}
