import type { ProjectId } from "../ids";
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
