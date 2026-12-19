import {
  currentWarsawMonthBounds,
  currentWarsawYearBounds,
  previousWarsawMonthBounds,
  warsawDayEndUtc,
  warsawDayStartUtc,
  warsawYmdKey,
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

export function warsawIsoWeekRangeLabel(
  weekKey: string,
  locale: "pl" | "en",
): string {
  const match = /^(\d{4})-W(\d{2})$/.exec(weekKey);
  if (match == null) return weekKey;
  const year = Number(match[1]);
  const week = Number(match[2]);
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Day = jan4.getUTCDay() || 7;
  const monday = new Date(jan4);
  monday.setUTCDate(jan4.getUTCDate() - jan4Day + 1 + (week - 1) * 7);
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  const fmt = (d: Date): string =>
    `${String(d.getUTCDate()).padStart(2, "0")}.${String(d.getUTCMonth() + 1).padStart(2, "0")}.${d.getUTCFullYear()}`;
  return locale === "en"
    ? `week from ${fmt(monday)} to ${fmt(sunday)}`
    : `tydzień od ${fmt(monday)} do ${fmt(sunday)}`;
}
