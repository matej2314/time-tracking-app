import { warsawYmdKey } from "@time-tracking/shared";
import type {
  StatsGeneralSeries,
  StatsPeriodComparison,
  StatsSettlement,
} from "@time-tracking/shared";

export type ComparisonBarRow = {
  key: string;
  current: number | null;
  previous: number | null;
};

export type SheetsChartRow = {
  name: string;
  syncedPct: number;
  pendingPct: number;
  noSheetPct: number;
  synced: number;
  pending: number;
  noSheet: number;
};

export function ymdDots(ymd: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (
    match == null ||
    match[1] == null ||
    match[2] == null ||
    match[3] == null
  ) {
    return ymd;
  }
  return `${match[3]}.${match[2]}.${match[1]}`;
}

export function isoToYmdDots(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return ymdDots(warsawYmdKey(date));
}

export function sharePercent(share: number | null): number | null {
  if (share == null) return null;
  return share * 100;
}

export function comparisonDurationRows(
  comparison: StatsPeriodComparison,
  workLabel: string,
  medianLabel: string,
): ComparisonBarRow[] {
  return [
    {
      key: workLabel,
      current: comparison.current.workDurationMs,
      previous: comparison.previous.workDurationMs,
    },
    {
      key: medianLabel,
      current: comparison.current.medianWorkSegmentMs,
      previous: comparison.previous.medianWorkSegmentMs,
    },
  ];
}

export function comparisonShareRows(
  comparison: StatsPeriodComparison,
  clientsLabel: string,
  ownLabel: string,
  noneLabel: string,
): ComparisonBarRow[] {
  return [
    {
      key: clientsLabel,
      current: sharePercent(comparison.current.clientsShare),
      previous: sharePercent(comparison.previous.clientsShare),
    },
    {
      key: ownLabel,
      current: sharePercent(comparison.current.ownShare),
      previous: sharePercent(comparison.previous.ownShare),
    },
    {
      key: noneLabel,
      current: sharePercent(comparison.current.noEmployerShare),
      previous: sharePercent(comparison.previous.noEmployerShare),
    },
  ];
}

export function sheetsTotal(settlement: StatsSettlement): number {
  return (
    settlement.syncedSessionCount +
    settlement.pendingSessionCount +
    settlement.noSheetSessionCount
  );
}

export function sheetsChartRow(
  settlement: StatsSettlement,
  name: string,
): SheetsChartRow {
  const total = sheetsTotal(settlement);
  const synced = settlement.syncedSessionCount;
  const pending = settlement.pendingSessionCount;
  const noSheet = settlement.noSheetSessionCount;
  if (total <= 0) {
    return {
      name,
      syncedPct: 0,
      pendingPct: 0,
      noSheetPct: 0,
      synced,
      pending,
      noSheet,
    };
  }
  return {
    name,
    syncedPct: (synced / total) * 100,
    pendingPct: (pending / total) * 100,
    noSheetPct: (noSheet / total) * 100,
    synced,
    pending,
    noSheet,
  };
}

export type GeneralLineRow = {
  ymd: string;
  [seriesKey: string]: string | number;
};

export function generalLineRows(
  days: string[],
  series: StatsGeneralSeries[],
): GeneralLineRow[] {
  return days.map((ymd, i) => {
    const row: GeneralLineRow = { ymd };
    for (const item of series) {
      row[item.key] = item.points[i]?.workDurationMs ?? 0;
    }
    return row;
  });
}
