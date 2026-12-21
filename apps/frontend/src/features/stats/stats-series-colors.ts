import {
  PROJECT_PALETTE,
  hashProjectId,
} from "@/features/summary/summary-row-chrome";

export const STATS_SERIES_HUES = [
  "rose",
  "gold",
  "olive",
  "green",
  "teal",
  "sky",
  "blue",
  "slate",
  "pink",
  "crimson",
] as const;

export type StatsSeriesHue = (typeof STATS_SERIES_HUES)[number];

export const STATS_SERIES_TEAL = "var(--stats-series-teal)";
export const STATS_SERIES_GOLD = "var(--stats-series-gold)";
export const STATS_SERIES_ROSE = "var(--stats-series-rose)";

export function statsSeriesColor(hue: StatsSeriesHue): string {
  return `var(--stats-series-${hue})`;
}

export function assignStatsSeriesColors(keys: readonly string[]): string[] {
  const colors: string[] = [];
  let previousIndex: number | undefined;
  for (const key of keys) {
    let index = hashProjectId(key) % PROJECT_PALETTE.length;
    if (previousIndex !== undefined && index === previousIndex) {
      index = (index + 1) % PROJECT_PALETTE.length;
    }
    const hue = STATS_SERIES_HUES[index];
    colors.push(hue === undefined ? STATS_SERIES_TEAL : statsSeriesColor(hue));
    previousIndex = index;
  }
  return colors;
}
