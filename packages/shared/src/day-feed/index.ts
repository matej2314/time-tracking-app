import type {
  EmployerId,
  ProjectId,
  TrackingId,
  TrackingIntervalId,
} from "../ids";
import type { IntervalType } from "../session";

/** Zamknięty interwał w evencie feedu dnia (SSE). */
export type DayFeedInterval = {
  id: TrackingIntervalId;
  trackingId: TrackingId;
  projectId: ProjectId;
  projectName: string;
  employerId: EmployerId | null;
  employerName: string;
  type: IntervalType;
  startedAt: string;
  endedAt: string;
  durationMs: number;
};

/** Upsert zamkniętego interwału; remove po `DELETE /intervals/:intervalId`. */
export type DayFeedEvent =
  | { op: "upsert"; interval: DayFeedInterval }
  | { op: "remove"; intervalId: TrackingIntervalId };
