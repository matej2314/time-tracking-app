import { parseStatsStatistics } from "@/features/stats/parse-stats-statistics";
import { apiFetch } from "@/lib/api-fetch";
import type { StatsStatistics } from "@time-tracking/shared";

export type StatsQueryFilters = {
  projectId: string;
  employerId: string;
  taskId: string;
  type: "" | "work" | "pause";
  noEmployer: boolean;
  noTask: boolean;
  fromIso: string | null;
  toIso: string | null;
};

export function buildStatsQuery(filters: StatsQueryFilters): string {
  const qs = new URLSearchParams();
  if (filters.projectId) qs.set("projectId", filters.projectId);
  if (filters.noEmployer) qs.set("noEmployer", "true");
  else if (filters.employerId) qs.set("employerId", filters.employerId);
  if (filters.noTask) qs.set("noTask", "true");
  else if (filters.taskId) qs.set("taskId", filters.taskId);
  if (filters.type) qs.set("type", filters.type);
  if (filters.fromIso) qs.set("from", filters.fromIso);
  if (filters.toIso) qs.set("to", filters.toIso);
  return qs.toString();
}

export async function loadStatsStatistics(
  filters: StatsQueryFilters,
): Promise<StatsStatistics> {
  const q = buildStatsQuery(filters);
  const path = q.length > 0 ? `/api/statistics/stats?${q}` : "/api/statistics/stats";
  const res = await apiFetch(path);
  const body: unknown = await res.json();
  if (!res.ok) {
    throw Object.assign(new Error(`statistics/stats ${res.status}`), {
      status: res.status,
      body,
    });
  }
  const parsed = parseStatsStatistics(body);
  if (parsed == null) {
    throw new Error("statistics/stats invalid body");
  }
  return parsed;
}
