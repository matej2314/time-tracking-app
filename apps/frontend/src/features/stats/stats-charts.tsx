"use client";

import {
  Bar,
  BarChart,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatDuration } from "@/features/tracking/tracking-format";
import type { ReactElement } from "react";
import type {
  StatsDurationBucketKey,
  StatsMixItem,
  StatsSeriesBucket,
} from "@time-tracking/shared";

const PIE_FILLS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-4)",
  "var(--primary)",
  "var(--muted-foreground)",
] as const;

const BAR_ACTIVE = {
  fillOpacity: 0.65,
  stroke: "var(--foreground)",
  strokeWidth: 1,
} as const;

function tooltipDuration(value: unknown): string {
  if (typeof value === "number") return formatDuration(value);
  if (typeof value === "string") {
    const n = Number(value);
    return formatDuration(Number.isFinite(n) ? n : 0);
  }
  return formatDuration(0);
}

function axisDuration(value: number): string {
  return formatDuration(value);
}

export function StatsSeriesChart({
  buckets,
  workLabel,
  pauseLabel,
}: {
  buckets: StatsSeriesBucket[];
  workLabel: string;
  pauseLabel: string;
}): ReactElement {
  return (
    <div className="h-[240px] w-full" data-testid="stats-series-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={buckets}>
          <XAxis dataKey="key" />
          <YAxis tickFormatter={axisDuration} />
          <Tooltip cursor={false} shared={false} formatter={tooltipDuration} />
          <Bar
            dataKey="workDurationMs"
            name={workLabel}
            fill="var(--primary)"
            activeBar={{ ...BAR_ACTIVE, fill: "var(--primary)" }}
          />
          <Bar
            dataKey="pauseDurationMs"
            name={pauseLabel}
            fill="var(--muted-foreground)"
            activeBar={{ ...BAR_ACTIVE, fill: "var(--muted-foreground)" }}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StatsTrendChart({
  buckets,
  workLabel,
  pauseLabel,
}: {
  buckets: StatsSeriesBucket[];
  workLabel: string;
  pauseLabel: string;
}): ReactElement {
  return (
    <div className="h-[240px] w-full" data-testid="stats-trend-chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={buckets}>
          <XAxis dataKey="key" />
          <YAxis tickFormatter={axisDuration} />
          <Tooltip formatter={tooltipDuration} />
          <Line
            type="monotone"
            dataKey="workDurationMs"
            name={workLabel}
            stroke="var(--primary)"
            dot={{ r: 3 }}
          />
          <Line
            type="monotone"
            dataKey="pauseDurationMs"
            name={pauseLabel}
            stroke="var(--muted-foreground)"
            dot={{ r: 3 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

type MixSlice = {
  key: string;
  name: string;
  value: number;
};

function mixSlices(
  rows: StatsMixItem[],
  nameOf: (item: StatsMixItem) => string,
): MixSlice[] {
  const workSum = rows.reduce((n, row) => n + row.workDurationMs, 0);
  return rows
    .map((row) => ({
      key: row.id ?? "__none__",
      name: nameOf(row),
      value: workSum > 0 ? row.workDurationMs : row.totalDurationMs,
    }))
    .filter((slice) => slice.value > 0);
}

export type StatsAnatomyBar = {
  key: StatsDurationBucketKey;
  label: string;
  sessionCount: number;
  workDurationMs: number;
};

function isAnatomyBar(value: unknown): value is StatsAnatomyBar {
  if (value == null || typeof value !== "object") return false;
  return (
    "label" in value &&
    typeof value.label === "string" &&
    "sessionCount" in value &&
    typeof value.sessionCount === "number" &&
    "workDurationMs" in value &&
    typeof value.workDurationMs === "number"
  );
}

export function StatsAnatomyChart({
  buckets,
  countLabel,
}: {
  buckets: StatsAnatomyBar[];
  countLabel: string;
}): ReactElement {
  return (
    <div className="h-[240px] w-full" data-testid="stats-anatomy-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={buckets}>
          <XAxis dataKey="label" />
          <YAxis allowDecimals={false} />
          <Tooltip
            cursor={false}
            shared={false}
            content={({ active, payload }) => {
              const row = payload?.[0]?.payload;
              if (!active || !isAnatomyBar(row)) return null;
              return (
                <div className="border border-border bg-card px-2 py-1 text-sm">
                  <div>{row.label}</div>
                  <div>
                    {countLabel}: {row.sessionCount}
                  </div>
                  <div>{formatDuration(row.workDurationMs)}</div>
                </div>
              );
            }}
          />
          <Bar
            dataKey="sessionCount"
            name={countLabel}
            fill="var(--primary)"
            activeBar={{ ...BAR_ACTIVE, fill: "var(--primary)" }}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StatsRankChart({
  rows,
  nameOf,
  durationLabel,
}: {
  rows: StatsMixItem[];
  nameOf: (item: StatsMixItem) => string;
  durationLabel: string;
}): ReactElement {
  const slices = mixSlices(rows, nameOf);
  return (
    <div className="h-[240px] w-full" data-testid="stats-rank-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={slices} layout="vertical">
          <XAxis type="number" tickFormatter={axisDuration} />
          <YAxis type="category" dataKey="name" width="auto" />
          <Tooltip cursor={false} shared={false} formatter={tooltipDuration} />
          <Bar
            dataKey="value"
            name={durationLabel}
            fill="var(--primary)"
            activeBar={{ ...BAR_ACTIVE, fill: "var(--primary)" }}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StatsMixChart({
  rows,
  nameOf,
}: {
  rows: StatsMixItem[];
  nameOf: (item: StatsMixItem) => string;
}): ReactElement {
  const slices = mixSlices(rows, nameOf);
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="h-[240px] w-full sm:w-1/2" data-testid="stats-mix-chart">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={slices} dataKey="value" nameKey="name" cx="50%" cy="50%">
              {slices.map((slice, index) => (
                <Cell
                  key={slice.key}
                  fill={PIE_FILLS[index % PIE_FILLS.length]}
                />
              ))}
            </Pie>
            <Tooltip formatter={tooltipDuration} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="min-w-0 flex-1 text-sm">
        {slices.map((slice, index) => (
          <li key={slice.key} className="flex items-center gap-2 py-0.5">
            <span
              className="inline-block size-2.5 shrink-0"
              style={{ background: PIE_FILLS[index % PIE_FILLS.length] }}
            />
            <span className="min-w-0 truncate">{slice.name}</span>
            <span className="ml-auto tabular-nums">
              {formatDuration(slice.value)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
