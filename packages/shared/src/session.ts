import type { ProjectId, TrackingId } from "./ids";

export type SessionStatus = "running" | "paused" | "stopped";

export type TrackingIntervalView = {
  startedAt: Date;
  endedAt: Date | null;
};

export type TrackingSession =
  | {
      status: "running";
      trackingId: TrackingId;
      projectId: ProjectId;
      startedAt: Date;
      intervals: TrackingIntervalView[];
    }
  | {
      status: "paused";
      trackingId: TrackingId;
      projectId: ProjectId;
      startedAt: Date;
      intervals: TrackingIntervalView[];
    }
  | {
      status: "stopped";
      trackingId: TrackingId;
      projectId: ProjectId;
      startedAt: Date;
      stoppedAt: Date;
      intervals: TrackingIntervalView[];
    };

export type SessionTransition =
  | { from: null; to: "running"; action: "start" }
  | { from: "running"; to: "paused"; action: "pause" }
  | { from: "paused"; to: "running"; action: "resume" }
  | { from: "running" | "paused"; to: "stopped"; action: "stop" };

const ALLOWED: ReadonlySet<string> = new Set([
  "null->running:start",
  "running->paused:pause",
  "paused->running:resume",
  "running->stopped:stop",
  "paused->stopped:stop",
]);

export function assertSessionTransition(
  from: SessionStatus | null,
  to: SessionStatus,
  action: SessionTransition["action"],
): void {
  const key = `${from === null ? "null" : from}->${to}:${action}`;
  if (!ALLOWED.has(key)) {
    throw new Error(`Invalid session transition: ${key}`);
  }
}

/** Work duration in ms: sum of (endedAt ?? now) - startedAt over intervals. */
export function sessionWorkDurationMs(
  intervals: readonly TrackingIntervalView[],
  now: Date = new Date(),
): number {
  return intervals.reduce((sum, interval) => {
    const end = interval.endedAt ?? now;
    return sum + Math.max(0, end.getTime() - interval.startedAt.getTime());
  }, 0);
}
