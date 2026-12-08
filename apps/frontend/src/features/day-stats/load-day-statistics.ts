import { localDayBounds } from "@/features/day-feed/day-bounds";
import { parseDayStatistics } from "@/features/day-stats/parse-day-statistics";
import { apiFetch } from "@/lib/api-fetch";
import type { DayStatistics } from "@time-tracking/shared";

export async function loadDayStatistics(
  now: Date = new Date(),
): Promise<DayStatistics> {
  const bounds = localDayBounds(now);
  const qs = new URLSearchParams({
    from: bounds.from,
    to: bounds.to,
  });
  const res = await apiFetch(`/api/statistics/day?${qs.toString()}`);
  if (!res.ok) {
    throw new Error(`statistics/day ${res.status}`);
  }
  const body: unknown = await res.json();
  const parsed = parseDayStatistics(body);
  if (parsed == null) {
    throw new Error("statistics/day invalid body");
  }
  return parsed;
}
