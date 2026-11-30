import type { ProjectId, TrackingId } from "../ids";

export type SessionStatus = "running" | "paused" | "stopped";

export type IntervalType = "work" | "pause";

export type TrackingIntervalView = {
  type: IntervalType;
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

/** Work duration in ms: sum only intervals with type "work". */
export function sessionWorkDurationMs(
  intervals: readonly TrackingIntervalView[],
  now: Date = new Date(),
): number {
  return intervals.reduce((sum, interval) => {
    if (interval.type !== "work") {
      return sum;
    }
    const end = interval.endedAt ?? now;
    return sum + Math.max(0, end.getTime() - interval.startedAt.getTime());
  }, 0);
}

/**
 * UI segment clock (D-16): running = open work interval only; paused = open pause
 * (legacy fallback: since last endedAt); idle / stopped = 0.
 */
export function currentSegmentDurationMs(
  session: TrackingSession | null,
  now: Date = new Date(),
): number {
  if (session == null || session.status === "stopped") {
    return 0;
  }

  if (session.status === "running") {
    let open: TrackingIntervalView | undefined;
    for (let i = session.intervals.length - 1; i >= 0; i -= 1) {
      const interval = session.intervals[i];
      if (
        interval != null &&
        interval.endedAt == null &&
        interval.type === "work"
      ) {
        open = interval;
        break;
      }
    }
    if (open == null) {
      return 0;
    }
    return Math.max(0, now.getTime() - open.startedAt.getTime());
  }

  let openPause: TrackingIntervalView | undefined;
  for (let i = session.intervals.length - 1; i >= 0; i -= 1) {
    const interval = session.intervals[i];
    if (
      interval != null &&
      interval.endedAt == null &&
      interval.type === "pause"
    ) {
      openPause = interval;
      break;
    }
  }
  if (openPause != null) {
    return Math.max(0, now.getTime() - openPause.startedAt.getTime());
  }

  const last = session.intervals[session.intervals.length - 1];
  if (last?.endedAt == null) {
    return 0;
  }
  return Math.max(0, now.getTime() - last.endedAt.getTime());
}
