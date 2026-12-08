import type { ProjectId } from "../ids";

export type DayStatisticsProject = {
  projectId: ProjectId;
  projectName: string;
  workDurationMs: number;
};

/** Agregat bieżącej doby lokalnej (`GET /statistics/day`). */
export type DayStatistics = {
  workDurationMs: number;
  pauseDurationMs: number;
  projects: DayStatisticsProject[];
};
