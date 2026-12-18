import type { EmployerId, ProjectId, TaskId, TrackingId } from "../ids";
import type { IntervalType } from "../session";

export type DayStatisticsSegment = {
  type: IntervalType;
  durationMs: number;
};

export type DayStatisticsProject = {
  projectId: ProjectId;
  projectName: string;
  workDurationMs: number;
  pauseDurationMs: number;
  segments: DayStatisticsSegment[];
};

/** Agregat bieżącej doby lokalnej (`GET /statistics/day`). */
export type DayStatistics = {
  workDurationMs: number;
  pauseDurationMs: number;
  projects: DayStatisticsProject[];
};

export type SummaryStatisticsProject = {
  projectId: ProjectId;
  projectName: string;
  workDurationMs: number;
};

/** Agregat całej historii (`GET /statistics/summary`) — bez pause/segmentów per projekt. */
export type SummaryStatistics = {
  workDurationMs: number;
  pauseDurationMs: number;
  projects: SummaryStatisticsProject[];
};

export type StatsGrain = "daily" | "weekly" | "monthly" | "all";

export type StatsDurationBucketKey =
  | "lt30m"
  | "m30to60"
  | "h1to2"
  | "h2to4"
  | "ge4h";

export type StatsSeriesBucket = {
  key: string;
  workDurationMs: number;
  pauseDurationMs: number;
  totalDurationMs: number;
};

export type StatsKpi = {
  workDurationMs: number;
  pauseDurationMs: number;
  totalDurationMs: number;
  pauseShare: number | null;
  closedSessionCount: number;
  closedWorkIntervalCount: number;
  closedPauseIntervalCount: number;
  activeDayCount: number;
  avgWorkPerActiveDayMs: number;
  avgSessionWorkMs: number;
  maxSessionWorkMs: number;
};

export type StatsMixItem = {
  id: string | null;
  name: string;
  employerIsSystem: boolean;
  workDurationMs: number;
  pauseDurationMs: number;
  totalDurationMs: number;
};

export type StatsHeatmapCell = {
  isoWeekday: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  hour: number;
  workDurationMs: number;
};

export type StatsSessionAnatomy = {
  avgPauseCountPerSession: number;
  avgWorkSegmentCountPerSession: number;
  pauseShare: number | null;
  durationBuckets: {
    key: StatsDurationBucketKey;
    sessionCount: number;
    workDurationMs: number;
  }[];
};

export type StatsContext = {
  kind: "project" | "employer";
  kpi: StatsKpi;
  mix: StatsMixItem[];
  workShareOfUser: number | null;
};

export type StatsSessionRow = {
  trackingId: TrackingId;
  projectId: ProjectId;
  projectName: string;
  employerId: EmployerId | null;
  employerName: string | null;
  employerIsSystem: boolean;
  startedAt: string;
  stoppedAt: string | null;
  workDurationMs: number;
  pauseDurationMs: number;
};

export type StatsFilterOptions = {
  projects: { projectId: ProjectId; projectName: string }[];
  employers: {
    employerId: EmployerId;
    employerName: string;
    employerIsSystem: boolean;
  }[];
  tasks: { taskId: TaskId; taskName: string; projectId: ProjectId }[];
  hasNoEmployer: boolean;
  hasNoTask: boolean;
};

export type StatsSeriesByGrain = Record<StatsGrain, StatsSeriesBucket[]>;

/** Agregat widoku `/stats` (`GET /statistics/stats`). */
export type StatsStatistics = {
  kpi: StatsKpi;
  series: StatsSeriesByGrain;
  mix: {
    projects: StatsMixItem[];
    employers: StatsMixItem[];
    tasks: StatsMixItem[];
  };
  rankings: {
    projects: StatsMixItem[];
    employers: StatsMixItem[];
    tasks: StatsMixItem[];
  };
  heatmap: StatsHeatmapCell[];
  sessionAnatomy: StatsSessionAnatomy;
  context: StatsContext | null;
  tables: {
    projects: StatsMixItem[];
    employers: StatsMixItem[];
    tasks: StatsMixItem[];
    sessions: StatsSessionRow[];
  };
  filterOptions: StatsFilterOptions;
};
