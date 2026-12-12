import type { TrackingSession } from "@time-tracking/shared";

export function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

export function sessionWithDateIntervals(
  session: TrackingSession,
): TrackingSession {
  const intervals = (session.intervals ?? []).map((i) => ({
    type: i.type,
    startedAt: new Date(i.startedAt),
    endedAt: i.endedAt ? new Date(i.endedAt) : null,
  }));
  if (session.status === "stopped") {
    return {
      ...session,
      startedAt: new Date(session.startedAt),
      stoppedAt: new Date(session.stoppedAt),
      intervals,
    };
  }
  return {
    ...session,
    startedAt: new Date(session.startedAt),
    intervals,
  };
}

export function segmentLabel(session: TrackingSession | null): string {
  if (session == null || session.status === "stopped") {
    return "segment · idle";
  }
  if (session.status === "paused") {
    return "segment · pauza";
  }
  return "segment · praca";
}

/** Typ interwału do etykiety boxa (idle / work / pause). */
export function intervalTypeLabel(session: TrackingSession | null): string {
  if (session == null || session.status === "stopped") {
    return "idle";
  }
  if (session.status === "paused") {
    return "pause";
  }
  return "work";
}
