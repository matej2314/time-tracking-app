import { parseSummaryStatistics } from "@/features/summary/parse-summary-statistics";
import { apiFetch } from "@/lib/api-fetch";
import type { SummaryStatistics } from "@time-tracking/shared";

export type SummaryContentFilters = {
  projectId: string;
  employerId: string;
  type: "" | "work" | "pause";
  from: string;
  to: string;
};

function buildSummaryQuery(filters: SummaryContentFilters): string {
  const qs = new URLSearchParams();
  if (filters.projectId) qs.set("projectId", filters.projectId);
  if (filters.employerId) qs.set("employerId", filters.employerId);
  if (filters.type) qs.set("type", filters.type);
  // te same UTC day bounds co buildQuery listy
  if (filters.from) qs.set("from", `${filters.from}T00:00:00.000Z`);
  if (filters.to) qs.set("to", `${filters.to}T23:59:59.999Z`);
  return qs.toString();
}

export async function loadSummaryStatistics(
  filters: SummaryContentFilters,
): Promise<SummaryStatistics> {
  const q = buildSummaryQuery(filters);
  const path =
    q.length > 0 ? `/api/statistics/summary?${q}` : "/api/statistics/summary";
  const res = await apiFetch(path);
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
