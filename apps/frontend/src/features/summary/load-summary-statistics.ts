import { parseSummaryStatistics } from "@/features/summary/parse-summary-statistics";
import { apiFetch } from "@/lib/api-fetch";
import type { SummaryStatistics } from "@time-tracking/shared";

export async function loadSummaryStatistics(): Promise<SummaryStatistics> {
  const res = await apiFetch("/api/statistics/summary");
  if (!res.ok) {
    throw new Error(`statistics/summary ${res.status}`);
  }
  const body: unknown = await res.json();
  const parsed = parseSummaryStatistics(body);
  if (parsed == null) {
    throw new Error("statistics/summary invalid body");
  }
  return parsed;
}
