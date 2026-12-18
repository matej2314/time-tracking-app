import {
  asEmployerId,
  asProjectId,
  asTaskId,
  asTrackingId,
  warsawIsoWeekKey,
  warsawMonthKey,
  warsawParts,
  warsawYmdKey,
  type StatsDurationBucketKey,
  type StatsFilterOptions,
  type StatsGrain,
  type StatsHeatmapCell,
  type StatsKpi,
  type StatsMixItem,
  type StatsSeriesBucket,
  type StatsSeriesByGrain,
  type StatsSessionRow,
  type StatsStatistics,
} from "@time-tracking/shared";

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
    projectId: string;
    project: {
      name: string;
      employerId: string | null;
      employer: { id: string; name: string; isSystem: boolean } | null;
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

const BUCKETS: StatsDurationBucketKey[] = [
  "lt30m",
  "m30to60",
  "h1to2",
  "h2to4",
  "ge4h",
];

function durationMs(row: StatsAggRow): number {
  return Math.max(0, row.endedAt.getTime() - row.startedAt.getTime());
}

function pauseShare(workMs: number, pauseMs: number): number | null {
  const total = workMs + pauseMs;
  if (total <= 0) return null;
  return pauseMs / total;
}

function bucketKey(workMs: number): StatsDurationBucketKey {
  const min = workMs / 60_000;
  if (min < 30) return "lt30m";
  if (min < 60) return "m30to60";
  if (min < 120) return "h1to2";
  if (min < 240) return "h2to4";
  return "ge4h";
}

function grainKey(grain: StatsGrain, startedAt: Date): string {
  if (grain === "all") return "all";
  if (grain === "daily") return warsawYmdKey(startedAt);
  if (grain === "weekly") return warsawIsoWeekKey(startedAt);
  return warsawMonthKey(startedAt);
}

function addSeries(
  map: Map<string, StatsSeriesBucket>,
  key: string,
  type: "work" | "pause",
  ms: number,
): void {
  let bucket = map.get(key);
  if (bucket == null) {
    bucket = {
      key,
      workDurationMs: 0,
      pauseDurationMs: 0,
      totalDurationMs: 0,
    };
    map.set(key, bucket);
  }
  if (type === "work") bucket.workDurationMs += ms;
  else bucket.pauseDurationMs += ms;
  bucket.totalDurationMs += ms;
}

function seriesFrom(rows: StatsAggRow[], grain: StatsGrain): StatsSeriesBucket[] {
  const map = new Map<string, StatsSeriesBucket>();
  if (grain === "all") {
    map.set("all", {
      key: "all",
      workDurationMs: 0,
      pauseDurationMs: 0,
      totalDurationMs: 0,
    });
  }
  for (const row of rows) {
    addSeries(map, grainKey(grain, row.startedAt), row.type, durationMs(row));
  }
  return [...map.values()].sort((a, b) => a.key.localeCompare(b.key));
}

function mixSort(items: StatsMixItem[]): StatsMixItem[] {
  return items.slice().sort((a, b) => b.workDurationMs - a.workDurationMs);
}

function emptyMix(
  id: string | null,
  name: string,
  employerIsSystem: boolean,
): StatsMixItem {
  return {
    id,
    name,
    employerIsSystem,
    workDurationMs: 0,
    pauseDurationMs: 0,
    totalDurationMs: 0,
  };
}

function addMix(
  map: Map<string, StatsMixItem>,
  key: string,
  seed: StatsMixItem,
  type: "work" | "pause",
  ms: number,
): void {
  let item = map.get(key);
  if (item == null) {
    item = { ...seed };
    map.set(key, item);
  }
  if (type === "work") item.workDurationMs += ms;
  else item.pauseDurationMs += ms;
  item.totalDurationMs += ms;
}

function kpiFrom(rows: StatsAggRow[]): StatsKpi {
  let workDurationMs = 0;
  let pauseDurationMs = 0;
  let closedWorkIntervalCount = 0;
  let closedPauseIntervalCount = 0;
  const days = new Set<string>();
  const sessions = new Map<
    string,
    { stopped: boolean; workMs: number; pauseMs: number; workN: number; pauseN: number }
  >();

  for (const row of rows) {
    const ms = durationMs(row);
    days.add(warsawYmdKey(row.startedAt));
    if (row.type === "work") {
      workDurationMs += ms;
      closedWorkIntervalCount += 1;
    } else {
      pauseDurationMs += ms;
      closedPauseIntervalCount += 1;
    }
    const sid = row.tracking.id;
    let session = sessions.get(sid);
    if (session == null) {
      session = {
        stopped: row.tracking.stoppedAt != null,
        workMs: 0,
        pauseMs: 0,
        workN: 0,
        pauseN: 0,
      };
      sessions.set(sid, session);
    }
    if (row.type === "work") {
      session.workMs += ms;
      session.workN += 1;
    } else {
      session.pauseMs += ms;
      session.pauseN += 1;
    }
  }

  const closed = [...sessions.values()].filter((s) => s.stopped);
  const closedSessionCount = closed.length;
  const workOnClosed = closed.reduce((n, s) => n + s.workMs, 0);
  const maxSessionWorkMs = closed.reduce((n, s) => Math.max(n, s.workMs), 0);
  const activeDayCount = days.size;

  return {
    workDurationMs,
    pauseDurationMs,
    totalDurationMs: workDurationMs + pauseDurationMs,
    pauseShare: pauseShare(workDurationMs, pauseDurationMs),
    closedSessionCount,
    closedWorkIntervalCount,
    closedPauseIntervalCount,
    activeDayCount,
    avgWorkPerActiveDayMs:
      activeDayCount === 0 ? 0 : Math.floor(workDurationMs / activeDayCount),
    avgSessionWorkMs:
      closedSessionCount === 0 ? 0 : Math.floor(workOnClosed / closedSessionCount),
    maxSessionWorkMs,
  };
}

export function matchesContentFilter(
  row: StatsAggRow,
  filter: StatsContentFilter,
): boolean {
  if (filter.projectId !== undefined && row.tracking.projectId !== filter.projectId) {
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
  const projects = new Map<string, { projectId: ReturnType<typeof asProjectId>; projectName: string }>();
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
    const projectId = asProjectId(row.tracking.projectId);
    if (!projects.has(row.tracking.projectId)) {
      projects.set(row.tracking.projectId, {
        projectId,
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
    tasks: [...tasks.values()].sort((a, b) => a.taskName.localeCompare(b.taskName)),
    hasNoEmployer,
    hasNoTask,
  };
}

export function aggregateStats(
  rangeRows: StatsAggRow[],
  filteredRows: StatsAggRow[],
  filter: StatsContentFilter,
): StatsStatistics {
  const kpi = kpiFrom(filteredRows);
  const series: StatsSeriesByGrain = {
    daily: seriesFrom(filteredRows, "daily"),
    weekly: seriesFrom(filteredRows, "weekly"),
    monthly: seriesFrom(filteredRows, "monthly"),
    all: seriesFrom(filteredRows, "all"),
  };

  const projectMix = new Map<string, StatsMixItem>();
  const employerMix = new Map<string, StatsMixItem>();
  const taskMix = new Map<string, StatsMixItem>();

  for (const row of filteredRows) {
    const ms = durationMs(row);
    addMix(
      projectMix,
      row.tracking.projectId,
      emptyMix(row.tracking.projectId, row.tracking.project.name, false),
      row.type,
      ms,
    );
    const employer = row.tracking.project.employer;
    if (employer == null) {
      addMix(
        employerMix,
        "__none__",
        emptyMix(null, "", false),
        row.type,
        ms,
      );
    } else {
      addMix(
        employerMix,
        employer.id,
        emptyMix(employer.id, employer.name, employer.isSystem),
        row.type,
        ms,
      );
    }
    if (row.task == null) {
      addMix(taskMix, "__none__", emptyMix(null, "", false), row.type, ms);
    } else {
      addMix(
        taskMix,
        row.task.id,
        emptyMix(row.task.id, row.task.taskName, false),
        row.type,
        ms,
      );
    }
  }

  const projects = [...projectMix.values()].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  const employers = [...employerMix.values()].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  const tasks = [...taskMix.values()].sort((a, b) => a.name.localeCompare(b.name));

  const heat = new Map<string, StatsHeatmapCell>();
  for (const row of filteredRows) {
    if (row.type !== "work") continue;
    const p = warsawParts(row.startedAt);
    const key = `${p.isoWeekday}:${p.hour}`;
    const prev = heat.get(key);
    const add = durationMs(row);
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

  const sessionMap = new Map<
    string,
    {
      row: StatsAggRow;
      workMs: number;
      pauseMs: number;
      workN: number;
      pauseN: number;
    }
  >();
  for (const row of filteredRows) {
    const ms = durationMs(row);
    let session = sessionMap.get(row.tracking.id);
    if (session == null) {
      session = { row, workMs: 0, pauseMs: 0, workN: 0, pauseN: 0 };
      sessionMap.set(row.tracking.id, session);
    }
    if (row.type === "work") {
      session.workMs += ms;
      session.workN += 1;
    } else {
      session.pauseMs += ms;
      session.pauseN += 1;
    }
  }

  const closedSessions = [...sessionMap.values()].filter(
    (s) => s.row.tracking.stoppedAt != null,
  );
  const bucketAcc = new Map<
    StatsDurationBucketKey,
    { sessionCount: number; workDurationMs: number }
  >();
  for (const key of BUCKETS) {
    bucketAcc.set(key, { sessionCount: 0, workDurationMs: 0 });
  }
  let pauseN = 0;
  let workN = 0;
  for (const session of closedSessions) {
    pauseN += session.pauseN;
    workN += session.workN;
    const key = bucketKey(session.workMs);
    const acc = bucketAcc.get(key);
    if (acc != null) {
      acc.sessionCount += 1;
      acc.workDurationMs += session.workMs;
    }
  }
  const closedN = closedSessions.length;

  const sessions: StatsSessionRow[] = [...sessionMap.values()]
    .map((s) => ({
      trackingId: asTrackingId(s.row.tracking.id),
      projectId: asProjectId(s.row.tracking.projectId),
      projectName: s.row.tracking.project.name,
      employerId:
        s.row.tracking.project.employerId == null
          ? null
          : asEmployerId(s.row.tracking.project.employerId),
      employerName: s.row.tracking.project.employer?.name ?? null,
      employerIsSystem: s.row.tracking.project.employer?.isSystem ?? false,
      startedAt: s.row.tracking.startedAt.toISOString(),
      stoppedAt: s.row.tracking.stoppedAt?.toISOString() ?? null,
      workDurationMs: s.workMs,
      pauseDurationMs: s.pauseMs,
    }))
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));

  let context: StatsStatistics["context"] = null;
  const userWork = rangeRows
    .filter((r) => r.type === "work")
    .reduce((n, r) => n + durationMs(r), 0);
  if (filter.projectId !== undefined) {
    const slice = filteredRows;
    const sliceKpi = kpiFrom(slice);
    const taskSlice = new Map<string, StatsMixItem>();
    for (const row of slice) {
      const ms = durationMs(row);
      if (row.task == null) {
        addMix(taskSlice, "__none__", emptyMix(null, "", false), row.type, ms);
      } else {
        addMix(
          taskSlice,
          row.task.id,
          emptyMix(row.task.id, row.task.taskName, false),
          row.type,
          ms,
        );
      }
    }
    context = {
      kind: "project",
      kpi: sliceKpi,
      mix: mixSort([...taskSlice.values()]),
      workShareOfUser: userWork === 0 ? null : sliceKpi.workDurationMs / userWork,
    };
  } else if (filter.employerId !== undefined || filter.noEmployer === true) {
    const sliceKpi = kpiFrom(filteredRows);
    context = {
      kind: "employer",
      kpi: sliceKpi,
      mix: mixSort(projects),
      workShareOfUser: userWork === 0 ? null : sliceKpi.workDurationMs / userWork,
    };
  }

  return {
    kpi,
    series,
    mix: { projects, employers, tasks },
    rankings: {
      projects: mixSort(projects),
      employers: mixSort(employers),
      tasks: mixSort(tasks),
    },
    heatmap: [...heat.values()].sort(
      (a, b) => a.isoWeekday - b.isoWeekday || a.hour - b.hour,
    ),
    sessionAnatomy: {
      avgPauseCountPerSession: closedN === 0 ? 0 : pauseN / closedN,
      avgWorkSegmentCountPerSession: closedN === 0 ? 0 : workN / closedN,
      pauseShare: kpi.pauseShare,
      durationBuckets: BUCKETS.map((key) => ({
        key,
        sessionCount: bucketAcc.get(key)?.sessionCount ?? 0,
        workDurationMs: bucketAcc.get(key)?.workDurationMs ?? 0,
      })),
    },
    context,
    tables: { projects, employers, tasks, sessions },
    filterOptions: filterOptionsFrom(rangeRows),
  };
}
