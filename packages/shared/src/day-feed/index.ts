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

/** Faza 10: tylko upsert. `remove` dojdzie z mutacjami Tracking (Faza 9). */
export type DayFeedEvent = {
  op: "upsert";
  interval: DayFeedInterval;
};
