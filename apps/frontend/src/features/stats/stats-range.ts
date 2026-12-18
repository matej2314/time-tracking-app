import {
  currentWarsawMonthBounds,
  currentWarsawYearBounds,
  previousWarsawMonthBounds,
  warsawDayEndUtc,
  warsawDayStartUtc,
  warsawParts,
  warsawYmdKey,
  type StatsSeriesBucket,
} from "@time-tracking/shared";

export type StatsRangePreset =
  | "currentMonth"
  | "previousMonth"
  | "currentYear"
  | "allHistory"
  | "custom";

export type StatsRange = {
  preset: StatsRangePreset;
  fromIso: string | null;
  toIso: string | null;
  fromYmd: string;
  toYmd: string;
};

export function rangeFromPreset(
  preset: Exclude<StatsRangePreset, "custom">,
  now: Date = new Date(),
): StatsRange {
  if (preset === "allHistory") {
    return {
      preset,
      fromIso: null,
      toIso: null,
      fromYmd: "",
      toYmd: "",
    };
  }
  const bounds =
    preset === "previousMonth"
      ? previousWarsawMonthBounds(now)
      : preset === "currentYear"
        ? currentWarsawYearBounds(now)
        : currentWarsawMonthBounds(now);
  return {
    preset,
    fromIso: bounds.from.toISOString(),
    toIso: bounds.to.toISOString(),
    fromYmd: warsawYmdKey(bounds.from),
    toYmd: warsawYmdKey(bounds.to),
  };
}

export function rangeFromYmd(
  fromYmd: string,
  toYmd: string,
): StatsRange | null {
  const fromMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fromYmd);
  const toMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(toYmd);
  if (fromMatch == null || toMatch == null) return null;
  const from = warsawDayStartUtc(
    Number(fromMatch[1]),
    Number(fromMatch[2]),
    Number(fromMatch[3]),
  );
  const to = warsawDayEndUtc(
    Number(toMatch[1]),
    Number(toMatch[2]),
    Number(toMatch[3]),
  );
  if (from.getTime() > to.getTime()) return null;
  return {
    preset: "custom",
    fromIso: from.toISOString(),
    toIso: to.toISOString(),
    fromYmd,
    toYmd,
  };
}

export function defaultStatsRange(now: Date = new Date()): StatsRange {
  return rangeFromPreset("currentMonth", now);
}

const ISO_WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;

function ymdFromUtcDate(utcMs: number): string {
  const d = new Date(utcMs);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

/** Siedem dni bieżącego tygodnia ISO (Pn–Nd, Europe/Warsaw); brak kubełka = zera. */
export function currentWarsawWeekLayoutBuckets(
  daily: StatsSeriesBucket[],
  weekdayLabel: (isoWeekday: 1 | 2 | 3 | 4 | 5 | 6 | 7) => string,
  now: Date = new Date(),
): StatsSeriesBucket[] {
  const p = warsawParts(now);
  const mondayUtc =
    Date.UTC(p.year, p.month - 1, p.day) - (p.isoWeekday - 1) * 86_400_000;
  const byKey = new Map(daily.map((bucket) => [bucket.key, bucket]));
  return ISO_WEEKDAYS.map((isoWeekday, index) => {
    const found = byKey.get(ymdFromUtcDate(mondayUtc + index * 86_400_000));
    return {
      key: weekdayLabel(isoWeekday),
      workDurationMs: found?.workDurationMs ?? 0,
      pauseDurationMs: found?.pauseDurationMs ?? 0,
      totalDurationMs: found?.totalDurationMs ?? 0,
    };
  });
}
