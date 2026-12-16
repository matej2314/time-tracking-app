import type {
  EmployerId,
  ProjectId,
  TaskId,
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
  /** `true` → UI tłumaczy etykietę (systemowy `self`); Sheets zostają przy `employerName`. */
  employerIsSystem: boolean;
  /** `null` gdy Interval bez taska. */
  taskId: TaskId | null;
  /** Nazwa z join Task (także soft-deleted); brak relacji → `null`. */
  taskName: string | null;
  type: IntervalType;
  startedAt: string;
  endedAt: string;
  durationMs: number;
};

/** Upsert zamkniętego interwału; remove po `DELETE /intervals/:intervalId`. */
export type DayFeedEvent =
  | { op: "upsert"; interval: DayFeedInterval }
  | { op: "remove"; intervalId: TrackingIntervalId };
