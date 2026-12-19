import {
  splitByWarsawMidnight,
  warsawDayStartUtc,
  warsawParts,
  warsawYmdKey,
} from "@time-tracking/shared";
import type {
  StatsGeneral,
  StatsGeneralEmployerCount,
  StatsGeneralSeries,
} from "@time-tracking/shared";
import type { StatsAggRow } from "./aggregate-stats";

export type StatsCatalogProject = {
  id: string;
  name: string;
  deletedAt: Date | null;
  employerId: string | null;
  employer: { id: string; name: string; isSystem: boolean } | null;
};

type BucketMeta = {
  key: string;
  name: string;
  employerIsSystem: boolean;
};

function durationMs(row: { startedAt: Date; endedAt: Date }): number {
  return Math.max(0, row.endedAt.getTime() - row.startedAt.getTime());
}

function employerMeta(
  employerId: string | null,
  employer: { id: string; name: string; isSystem: boolean } | null,
): BucketMeta {
  if (employer == null || employerId == null) {
    return { key: "none", name: "", employerIsSystem: false };
  }
  if (employer.isSystem) {
    return { key: "own", name: employer.name, employerIsSystem: true };
  }
  return {
    key: employer.id,
    name: employer.name,
    employerIsSystem: false,
  };
}

function nextWarsawYmd(ymd: string): string {
  const year = Number(ymd.slice(0, 4));
  const month = Number(ymd.slice(5, 7));
  const day = Number(ymd.slice(8, 10));
  const start = warsawDayStartUtc(year, month, day);
  const parts = warsawParts(start);
  const nextNoon = new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day + 1, 12, 0, 0),
  );
  return warsawYmdKey(nextNoon);
}

function warsawDaysInclusive(fromYmd: string, toYmd: string): string[] {
  if (fromYmd > toYmd) return [];
  const out: string[] = [];
  let cursor = fromYmd;
  while (cursor <= toYmd) {
    out.push(cursor);
    if (cursor === toYmd) break;
    cursor = nextWarsawYmd(cursor);
  }
  return out;
}

function addDaily(
  daily: Map<string, Map<string, number>>,
  meta: Map<string, BucketMeta>,
  bucket: BucketMeta,
  ymd: string,
  ms: number,
): void {
  if (ms <= 0) return;
  if (!meta.has(bucket.key)) meta.set(bucket.key, bucket);
  let byDay = daily.get(bucket.key);
  if (byDay == null) {
    byDay = new Map();
    daily.set(bucket.key, byDay);
  }
  byDay.set(ymd, (byDay.get(ymd) ?? 0) + ms);
}

function seriesFromDaily(
  days: string[],
  daily: Map<string, Map<string, number>>,
  meta: Map<string, BucketMeta>,
): StatsGeneralSeries[] {
  return [...meta.values()]
    .sort((a, b) => a.name.localeCompare(b.name) || a.key.localeCompare(b.key))
    .map((bucket) => {
      const byDay = daily.get(bucket.key) ?? new Map<string, number>();
      let running = 0;
      return {
        key: bucket.key,
        name: bucket.name,
        employerIsSystem: bucket.employerIsSystem,
        points: days.map((ymd) => {
          running += byDay.get(ymd) ?? 0;
          return { ymd, workDurationMs: running };
        }),
      };
    });
}

export function generalFrom(input: {
  closedRows: StatsAggRow[];
  catalog: StatsCatalogProject[];
  now?: Date;
}): StatsGeneral {
  const counts = new Map<string, StatsGeneralEmployerCount>();
  for (const project of input.catalog) {
    if (project.deletedAt != null) continue;
    const bucket = employerMeta(project.employerId, project.employer);
    const prev = counts.get(bucket.key);
    if (prev == null) {
      counts.set(bucket.key, {
        key: bucket.key,
        name: bucket.name,
        employerIsSystem: bucket.employerIsSystem,
        projectCount: 1,
      });
    } else {
      prev.projectCount += 1;
    }
  }
  const employerProjectCounts = [...counts.values()].sort((a, b) => {
    if (b.projectCount !== a.projectCount)
      return b.projectCount - a.projectCount;
    return a.name.localeCompare(b.name) || a.key.localeCompare(b.key);
  });

  const employerDaily = new Map<string, Map<string, number>>();
  const employerMetaMap = new Map<string, BucketMeta>();
  const projectDaily = new Map<string, Map<string, number>>();
  const projectMetaMap = new Map<string, BucketMeta>();
  let firstYmd: string | null = null;

  for (const row of input.closedRows) {
    if (row.type !== "work") continue;
    const emp = employerMeta(
      row.tracking.project.employerId,
      row.tracking.project.employer,
    );
    const proj: BucketMeta = {
      key: row.tracking.projectId,
      name: row.tracking.project.name,
      employerIsSystem: false,
    };
    for (const slice of splitByWarsawMidnight({
      startedAt: row.startedAt,
      endedAt: row.endedAt,
    })) {
      const ymd = warsawYmdKey(slice.startedAt);
      const ms = durationMs(slice);
      if (ms <= 0) continue;
      if (firstYmd == null || ymd < firstYmd) firstYmd = ymd;
      addDaily(employerDaily, employerMetaMap, emp, ymd, ms);
      addDaily(projectDaily, projectMetaMap, proj, ymd, ms);
    }
  }

  const today = warsawYmdKey(input.now ?? new Date());
  const days = firstYmd == null ? [] : warsawDaysInclusive(firstYmd, today);

  return {
    employerProjectCounts,
    days,
    employerHours: seriesFromDaily(days, employerDaily, employerMetaMap),
    projectHours: seriesFromDaily(days, projectDaily, projectMetaMap),
  };
}
