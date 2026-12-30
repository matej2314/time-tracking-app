import type { EmployerId, ProjectId, TaskId, UserId } from "../ids";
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

export type StatsFocusBucketKey = "lt15m" | "m15to45" | "m45to90" | "ge90m";

export type StatsKpi = {
  workDurationMs: number;
  medianWorkSegmentMs: number | null;
  workDayCount: number;
  noTaskWorkDurationMs: number;
  noTaskWorkShare: number | null;
};

export type StatsForWhomBucket = {
  key: string;
  clientsWorkDurationMs: number;
  ownWorkDurationMs: number;
  noEmployerWorkDurationMs: number;
};

export type StatsForWhomSeries = Record<StatsGrain, StatsForWhomBucket[]>;

export type StatsSankeyNode = {
  id: string;
  name: string;
  kind: "employer" | "project" | "task";
  employerIsSystem: boolean;
};

export type StatsSankeyLink = {
  source: string;
  target: string;
  workDurationMs: number;
};

export type StatsSankey = {
  nodes: StatsSankeyNode[];
  links: StatsSankeyLink[];
  top1ProjectShare: number | null;
  top3ProjectShare: number | null;
};

export type StatsHeatmapCell = {
  isoWeekday: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  hour: number;
  workDurationMs: number;
};

export type StatsCalendarDay = {
  ymd: string;
  workDurationMs: number;
};

export type StatsDayHourCell = {
  hour: number;
  workDurationMs: number;
  pauseDurationMs: number;
};

export type StatsDayHours = {
  ymd: string;
  hours: StatsDayHourCell[];
};

export type StatsDayShape = {
  ymd: string;
  workDurationMs: number;
  pauseDurationMs: number;
  gapDurationMs: number;
};

export type StatsFocus = {
  workSegmentHistogram: {
    key: StatsFocusBucketKey;
    intervalCount: number;
    workDurationMs: number;
  }[];
};

export type StatsPeriodMetrics = {
  workDurationMs: number;
  clientsShare: number | null;
  ownShare: number | null;
  noEmployerShare: number | null;
  medianWorkSegmentMs: number | null;
  workDayCount: number;
};

export type StatsPeriodComparison = {
  previousFrom: string;
  previousTo: string;
  current: StatsPeriodMetrics;
  previous: StatsPeriodMetrics;
};

export type StatsSettlement = {
  syncedSessionCount: number;
  pendingSessionCount: number;
  noSheetSessionCount: number;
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

export type StatsGeneralEmployerCount = {
  key: string;
  name: string;
  employerIsSystem: boolean;
  projectCount: number;
};

export type StatsGeneralSeriesPoint = {
  ymd: string;
  workDurationMs: number;
};

export type StatsGeneralSeries = {
  key: string;
  name: string;
  employerIsSystem: boolean;
  points: StatsGeneralSeriesPoint[];
};

export type StatsGeneral = {
  employerProjectCounts: StatsGeneralEmployerCount[];
  days: string[];
  employerHours: StatsGeneralSeries[];
  projectHours: StatsGeneralSeries[];
};

/** Agregat widoku `/stats` (`GET /statistics/stats`). */
export type StatsStatistics = {
  kpi: StatsKpi;
  general: StatsGeneral;
  forWhom: StatsForWhomSeries;
  sankey: StatsSankey;
  heatmap: StatsHeatmapCell[];
  calendar: StatsCalendarDay[];
  dayHours: StatsDayHours[];
  dayShape: StatsDayShape[];
  focus: StatsFocus;
  comparison: StatsPeriodComparison | null;
  settlement: StatsSettlement;
  filterOptions: StatsFilterOptions;
};

export type AdminStatisticsUser = {
  userId: UserId;
  email: string;
  projectCount: number;
  workMs: number;
  /** ISO-8601 UTC; koniec najpóźniejszego zamkniętego `work` */
  lastActivityAt: string | null;
  /** ISO-8601 UTC; start niezatrzymanej sesji */
  openSessionStartedAt: string | null;
  /** ISO-8601 UTC */
  registeredAt: string;
};

/** Odpowiedź `GET /statistics/admin`. */
export type AdminStatistics = {
  users: AdminStatisticsUser[];
};
