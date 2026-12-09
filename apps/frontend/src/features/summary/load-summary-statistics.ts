import { parseDayStatistics } from "@/features/day-stats/parse-day-statistics";
import { apiFetch } from "@/lib/api-fetch";
import type { DayStatistics } from "@time-tracking/shared";

export async function loadSummaryStatistics(): Promise<DayStatistics> {
  const res = await apiFetch("/api/statistics/summary");
  if (!res.ok) {
    throw new Error(`statistics/summary ${res.status}`);
  }
  const body: unknown = await res.json();
  const parsed = parseDayStatistics(body);
  if (parsed == null) {
    throw new Error("statistics/summary invalid body");
  }
  return parsed;
}
