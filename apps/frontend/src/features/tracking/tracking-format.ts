import type { TrackingSession } from "@time-tracking/shared";

export function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

type DurationTranslate = (
  key: "durationHoursMinutes" | "durationMinutes",
  values: { h?: number; m: string | number },
) => string;

/** Format jak w mockupie 1: `3 h 18 min` / `8 min` (zaokrąglenie do minut). */
export function formatHumanDuration(ms: number): string {
  const total = Math.max(0, Math.round(ms / 60_000));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? `${h} h ${String(m).padStart(2, "0")} min` : `${m} min`;
}

export function formatHumanDurationI18n(
  ms: number,
  t: DurationTranslate,
): string {
  const total = Math.max(0, Math.round(ms / 60_000));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h
    ? t("durationHoursMinutes", {
        h,
        m: String(m).padStart(2, "0"),
      })
    : t("durationMinutes", { m });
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
