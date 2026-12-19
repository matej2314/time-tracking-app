"use client";

import { useMemo, type ReactElement } from "react";
import {
  Bar,
  BarChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
  type TooltipContentProps,
  type TreemapNode,
  type XAxisTickContentProps,
} from "recharts";
import {
  comparisonDurationRows,
  comparisonShareRows,
  sheetsChartRow,
  ymdDots,
  type ComparisonBarRow,
  type SheetsChartRow,
} from "@/features/stats/stats-chart-data";
import { formatDuration } from "@/features/tracking/tracking-format";
import type {
  StatsDayShape,
  StatsForWhomBucket,
  StatsPeriodComparison,
  StatsSankey,
  StatsSettlement,
} from "@time-tracking/shared";

const BAR_ACTIVE = {
  fillOpacity: 0.65,
  stroke: "var(--foreground)",
  strokeWidth: 1,
} as const;

// Recharts default tooltip stays white; dark-theme --foreground makes the date header unreadable.
const TOOLTIP_LABEL_STYLE = { color: "oklch(0.46 0.13 240)" } as const;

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

export function StatsForWhomChart({
  buckets,
  clientsLabel,
  ownLabel,
  noneLabel,
}: {
  buckets: StatsForWhomBucket[];
  clientsLabel: string;
  ownLabel: string;
  noneLabel: string;
}): ReactElement {
  return (
    <div data-testid="stats-for-whom-chart">
      <ChartLegend
        items={[
          { fillClass: "bg-primary", label: clientsLabel },
          { fillClass: "bg-(--day-shape-gap)", label: ownLabel },
          { fillClass: "bg-muted-foreground", label: noneLabel },
        ]}
      />
      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={buckets}>
            <XAxis dataKey="key" />
            <YAxis tickFormatter={axisDuration} />
            <Tooltip
              cursor={false}
              shared={false}
              formatter={tooltipDuration}
              labelStyle={TOOLTIP_LABEL_STYLE}
            />
            <Bar
              dataKey="clientsWorkDurationMs"
              name={clientsLabel}
              stackId="whom"
              fill="var(--primary)"
              activeBar={{ ...BAR_ACTIVE, fill: "var(--primary)" }}
            />
            <Bar
              dataKey="ownWorkDurationMs"
              name={ownLabel}
              stackId="whom"
              fill="var(--day-shape-gap)"
              activeBar={{ ...BAR_ACTIVE, fill: "var(--day-shape-gap)" }}
            />
            <Bar
              dataKey="noEmployerWorkDurationMs"
              name={noneLabel}
              stackId="whom"
              fill="var(--muted-foreground)"
              activeBar={{ ...BAR_ACTIVE, fill: "var(--muted-foreground)" }}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

const TILE_LABEL_MAX = 22;
const EMPLOYER_FILL = [
  "var(--primary)",
  "var(--chart-2)",
  "var(--muted-foreground)",
] as const;

type TimeFlowTile = {
  name: string;
  value: number;
  fill: string;
  path: string;
  children?: TimeFlowTile[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function displayNodeName(node: StatsSankey["nodes"][number]): string {
  return node.name === "" ? node.id : node.name;
}

function clipTileLabel(name: string): string {
  if (name.length <= TILE_LABEL_MAX) return name;
  return `${name.slice(0, TILE_LABEL_MAX - 1)}…`;
}

function tileFill(node: TreemapNode): string {
  return typeof node.fill === "string" ? node.fill : "var(--primary)";
}

function tilePath(node: TreemapNode): string {
  return typeof node.path === "string" ? node.path : node.name;
}

function treemapFromSankey(sankey: StatsSankey): TimeFlowTile[] {
  const byId = new Map(sankey.nodes.map((node) => [node.id, node]));
  const employerOfProject = new Map<string, string>();
  const tasksByProject = new Map<
    string,
    { name: string; workDurationMs: number }[]
  >();

  for (const link of sankey.links) {
    const source = byId.get(link.source);
    const target = byId.get(link.target);
    if (source == null || target == null) continue;
    if (source.kind === "employer" && target.kind === "project") {
      employerOfProject.set(target.id, source.id);
    }
    if (source.kind === "project" && target.kind === "task") {
      const tasks = tasksByProject.get(source.id) ?? [];
      tasks.push({
        name: displayNodeName(target),
        workDurationMs: link.workDurationMs,
      });
      tasksByProject.set(source.id, tasks);
    }
  }

  const employers: TimeFlowTile[] = [];
  const employerIndex = new Map<string, number>();
  for (const node of sankey.nodes) {
    if (node.kind !== "employer") continue;
    const name = displayNodeName(node);
    const fill =
      EMPLOYER_FILL[employers.length % EMPLOYER_FILL.length] ??
      "var(--primary)";
    employerIndex.set(node.id, employers.length);
    employers.push({
      name,
      value: 0,
      fill,
      path: name,
      children: [],
    });
  }

  for (const node of sankey.nodes) {
    if (node.kind !== "project") continue;
    const employerId = employerOfProject.get(node.id);
    if (employerId == null) continue;
    const index = employerIndex.get(employerId);
    if (index == null) continue;
    const employer = employers[index];
    if (employer == null || employer.children == null) continue;
    const tasks = tasksByProject.get(node.id) ?? [];
    if (tasks.length === 0) continue;
    const projectName = displayNodeName(node);
    const children = tasks.map((task) => ({
      name: task.name,
      value: task.workDurationMs,
      fill: employer.fill,
      path: `${employer.name} / ${projectName} / ${task.name}`,
    }));
    const value = children.reduce((sum, task) => sum + task.value, 0);
    employer.children.push({
      name: projectName,
      value,
      fill: employer.fill,
      path: `${employer.name} / ${projectName}`,
      children,
    });
    employer.value += value;
  }

  return employers.filter(
    (employer) => employer.children != null && employer.children.length > 0,
  );
}

function StatsTreemapCell(node: TreemapNode): ReactElement {
  if (node.depth === 0 || node.width <= 0 || node.height <= 0) {
    return <g />;
  }
  const isLeaf = node.children == null || node.children.length === 0;
  const fill = isLeaf ? tileFill(node) : "transparent";
  const pathParts = tilePath(node).split(" / ");
  const employerName = pathParts[0] ?? "";
  const projectName = pathParts[1] ?? "";
  const taskName = pathParts[2] ?? node.name;
  const showEmployer = isLeaf && node.width >= 72 && node.height >= 64;
  const showProject = isLeaf && node.width >= 72 && node.height >= 48;
  const showTask = isLeaf && node.width >= 56 && node.height >= 32;
  const showDuration = isLeaf && node.width >= 44 && node.height >= 18;
  const labelLines = [
    showEmployer ? employerName : null,
    showProject ? projectName : null,
    showTask ? taskName : null,
    showDuration ? formatDuration(node.value) : null,
  ].filter((line): line is string => line != null);
  return (
    <g>
      <rect
        x={node.x}
        y={node.y}
        width={node.width}
        height={node.height}
        fill={fill}
        stroke="var(--background)"
        strokeWidth={isLeaf ? 1 : 2}
      />
      {labelLines.map((line, index) => (
        <text
          key={`${node.tooltipIndex ?? node.name}-${index}`}
          x={node.x + 8}
          y={node.y + 18 + index * 16}
          fontSize={index === labelLines.length - 1 && showDuration ? 11 : 12}
          fill="var(--primary-foreground)"
        >
          {clipTileLabel(line)}
        </text>
      ))}
    </g>
  );
}

function StatsTreemapTooltip({
  active,
  payload,
}: TooltipContentProps): ReactElement | null {
  if (!active || payload.length === 0) return null;
  const entry = payload[0];
  if (entry == null) return null;
  const raw = isRecord(entry.payload) ? entry.payload : null;
  const nested = raw != null && isRecord(raw.payload) ? raw.payload : raw;
  const path =
    nested != null && typeof nested.path === "string"
      ? nested.path
      : nested != null && typeof nested.name === "string"
        ? nested.name
        : typeof entry.name === "string"
          ? entry.name
          : "";
  if (path === "") return null;
  const ms =
    nested != null && typeof nested.value === "number"
      ? nested.value
      : typeof entry.value === "number"
        ? entry.value
        : 0;
  return (
    <div className="border border-border bg-popover px-2 py-1.5 text-sm text-popover-foreground shadow-sm">
      <div>{path.replaceAll(" / ", " → ")}</div>
      <div className="font-medium">{formatDuration(ms)}</div>
    </div>
  );
}

export function StatsTreemapChart({
  sankey,
}: {
  sankey: StatsSankey;
}): ReactElement {
  const data = useMemo(() => treemapFromSankey(sankey), [sankey]);
  return (
    <div
      className="h-[152px] w-full min-w-0 overflow-hidden"
      data-testid="stats-treemap-chart"
    >
      <ResponsiveContainer width="100%" height="100%" debounce={50}>
        <Treemap
          data={data}
          dataKey="value"
          nameKey="name"
          type="flat"
          nodeInset={0}
          nodeGap={2}
          isAnimationActive={false}
          content={StatsTreemapCell}
        >
          <Tooltip
            content={StatsTreemapTooltip}
            isAnimationActive={false}
            cursor={false}
          />
        </Treemap>
      </ResponsiveContainer>
    </div>
  );
}

export function StatsDayShapeChart({
  days,
  workLabel,
  pauseLabel,
  gapLabel,
}: {
  days: StatsDayShape[];
  workLabel: string;
  pauseLabel: string;
  gapLabel: string;
}): ReactElement {
  return (
    <div data-testid="stats-day-shape-chart">
      <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block size-2.5 bg-primary" aria-hidden />
          {workLabel}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block size-2.5 bg-muted-foreground"
            aria-hidden
          />
          {pauseLabel}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block size-2.5 bg-(--day-shape-gap)"
            aria-hidden
          />
          {gapLabel}
        </span>
      </div>
      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={days}>
            <XAxis dataKey="ymd" />
            <YAxis tickFormatter={axisDuration} />
            <Tooltip
              cursor={false}
              formatter={tooltipDuration}
              labelStyle={TOOLTIP_LABEL_STYLE}
            />
            <Bar
              dataKey="workDurationMs"
              name={workLabel}
              stackId="day"
              fill="var(--primary)"
            />
            <Bar
              dataKey="pauseDurationMs"
              name={pauseLabel}
              stackId="day"
              fill="var(--muted-foreground)"
            />
            <Bar
              dataKey="gapDurationMs"
              name={gapLabel}
              stackId="day"
              fill="var(--day-shape-gap)"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function StatsFocusHistChart({
  buckets,
  countLabel,
}: {
  buckets: { key: string; label: string; intervalCount: number }[];
  countLabel: string;
}): ReactElement {
  return (
    <div className="h-[240px] w-full" data-testid="stats-focus-hist">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={buckets}>
          <XAxis dataKey="label" />
          <YAxis allowDecimals={false} />
          <Tooltip cursor={false} shared={false} />
          <Bar
            dataKey="intervalCount"
            name={countLabel}
            fill="var(--primary)"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function ChartLegend({
  items,
}: {
  items: { fillClass: string; label: string }[];
}): ReactElement {
  return (
    <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <span
            className={`inline-block size-2.5 ${item.fillClass}`}
            aria-hidden
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}

function axisShare(value: number): string {
  return `${Math.round(value)}%`;
}

function wrapAxisLabel(value: string): string[] {
  const words = value.split(" ").filter((word) => word.length > 0);
  if (words.length <= 1) return [value];
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(" "), words.slice(mid).join(" ")];
}

function tickCoord(value: number | string | undefined): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

function StatsAxisTick({ x, y, payload }: XAxisTickContentProps): ReactElement {
  const cx = tickCoord(x);
  const cy = tickCoord(y);
  const raw = payload.value;
  const lines = wrapAxisLabel(typeof raw === "string" ? raw : String(raw));
  return (
    <text
      x={cx}
      y={cy}
      textAnchor="middle"
      fill="var(--muted-foreground)"
      fontSize={11}
    >
      {lines.map((line, index) => (
        <tspan key={`${line}-${index}`} x={cx} dy={index === 0 ? 12 : 13}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

function isComparisonRow(value: unknown): value is ComparisonBarRow {
  if (!isRecord(value) || typeof value.key !== "string") return false;
  const currentOk = value.current === null || typeof value.current === "number";
  const previousOk =
    value.previous === null || typeof value.previous === "number";
  return currentOk && previousOk;
}

function StatsComparisonTooltip({
  active,
  payload,
  currentLabel,
  previousLabel,
  dash,
  formatValue,
}: TooltipContentProps & {
  currentLabel: string;
  previousLabel: string;
  dash: string;
  formatValue: (value: number) => string;
}): ReactElement | null {
  if (!active || payload.length === 0) return null;
  const raw = payload[0]?.payload;
  if (!isComparisonRow(raw)) return null;
  return (
    <div className="border border-border bg-popover px-2 py-1.5 text-sm text-popover-foreground shadow-sm">
      <div>{raw.key}</div>
      <div>
        {currentLabel}: {raw.current == null ? dash : formatValue(raw.current)}
      </div>
      <div>
        {previousLabel}:{" "}
        {raw.previous == null ? dash : formatValue(raw.previous)}
      </div>
    </div>
  );
}

export function StatsComparisonCharts({
  comparison,
  currentLabel,
  previousLabel,
  workLabel,
  medianLabel,
  clientsLabel,
  ownLabel,
  noneLabel,
  dash,
}: {
  comparison: StatsPeriodComparison;
  currentLabel: string;
  previousLabel: string;
  workLabel: string;
  medianLabel: string;
  clientsLabel: string;
  ownLabel: string;
  noneLabel: string;
  dash: string;
}): ReactElement {
  const durationRows = comparisonDurationRows(
    comparison,
    workLabel,
    medianLabel,
  );
  const shareRows = comparisonShareRows(
    comparison,
    clientsLabel,
    ownLabel,
    noneLabel,
  );
  return (
    <div data-testid="stats-comparison-charts">
      <ChartLegend
        items={[
          { fillClass: "bg-primary", label: currentLabel },
          { fillClass: "bg-(--chart-2)", label: previousLabel },
        ]}
      />
      <div className="h-[260px] w-full" data-testid="stats-comparison-duration">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={durationRows}>
            <XAxis
              dataKey="key"
              interval={0}
              height={44}
              tick={StatsAxisTick}
            />
            <YAxis tickFormatter={axisDuration} width={72} />
            <Tooltip
              cursor={false}
              content={(props) => (
                <StatsComparisonTooltip
                  {...props}
                  currentLabel={currentLabel}
                  previousLabel={previousLabel}
                  dash={dash}
                  formatValue={formatDuration}
                />
              )}
            />
            <Bar
              dataKey="current"
              name={currentLabel}
              fill="var(--primary)"
              activeBar={{ ...BAR_ACTIVE, fill: "var(--primary)" }}
            />
            <Bar
              dataKey="previous"
              name={previousLabel}
              fill="var(--chart-2)"
              activeBar={{ ...BAR_ACTIVE, fill: "var(--chart-2)" }}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div
        className="mt-3 h-[260px] w-full"
        data-testid="stats-comparison-shares"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={shareRows}>
            <XAxis
              dataKey="key"
              interval={0}
              height={44}
              tick={StatsAxisTick}
            />
            <YAxis domain={[0, 100]} tickFormatter={axisShare} />
            <Tooltip
              cursor={false}
              content={(props) => (
                <StatsComparisonTooltip
                  {...props}
                  currentLabel={currentLabel}
                  previousLabel={previousLabel}
                  dash={dash}
                  formatValue={(value) => `${Math.round(value)}%`}
                />
              )}
            />
            <Bar
              dataKey="current"
              name={currentLabel}
              fill="var(--primary)"
              activeBar={{ ...BAR_ACTIVE, fill: "var(--primary)" }}
            />
            <Bar
              dataKey="previous"
              name={previousLabel}
              fill="var(--chart-2)"
              activeBar={{ ...BAR_ACTIVE, fill: "var(--chart-2)" }}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function isSheetsRow(value: unknown): value is SheetsChartRow {
  return (
    isRecord(value) &&
    typeof value.synced === "number" &&
    typeof value.pending === "number" &&
    typeof value.noSheet === "number"
  );
}

function StatsSheetsTooltip({
  active,
  payload,
  syncedLabel,
  pendingLabel,
  noSheetLabel,
}: TooltipContentProps & {
  syncedLabel: string;
  pendingLabel: string;
  noSheetLabel: string;
}): ReactElement | null {
  if (!active || payload.length === 0) return null;
  const raw = payload[0]?.payload;
  if (!isSheetsRow(raw)) return null;
  return (
    <div className="border border-border bg-popover px-2 py-1.5 text-sm text-popover-foreground shadow-sm">
      <div>
        {syncedLabel}: {raw.synced}
      </div>
      <div>
        {pendingLabel}: {raw.pending}
      </div>
      <div>
        {noSheetLabel}: {raw.noSheet}
      </div>
    </div>
  );
}

export function StatsSheetsChart({
  settlement,
  syncedLabel,
  pendingLabel,
  noSheetLabel,
}: {
  settlement: StatsSettlement;
  syncedLabel: string;
  pendingLabel: string;
  noSheetLabel: string;
}): ReactElement {
  const data = [sheetsChartRow(settlement, "")];
  return (
    <div data-testid="stats-sheets-chart">
      <ChartLegend
        items={[
          { fillClass: "bg-primary", label: syncedLabel },
          { fillClass: "bg-(--chart-2)", label: pendingLabel },
          { fillClass: "bg-muted-foreground", label: noSheetLabel },
        ]}
      />
      <div className="h-[96px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical">
            <XAxis type="number" domain={[0, 100]} tickFormatter={axisShare} />
            <YAxis type="category" dataKey="name" hide />
            <Tooltip
              cursor={false}
              content={(props) => (
                <StatsSheetsTooltip
                  {...props}
                  syncedLabel={syncedLabel}
                  pendingLabel={pendingLabel}
                  noSheetLabel={noSheetLabel}
                />
              )}
            />
            <Bar
              dataKey="syncedPct"
              name={syncedLabel}
              stackId="sheets"
              fill="var(--primary)"
              activeBar={{ ...BAR_ACTIVE, fill: "var(--primary)" }}
            />
            <Bar
              dataKey="pendingPct"
              name={pendingLabel}
              stackId="sheets"
              fill="var(--chart-2)"
              activeBar={{ ...BAR_ACTIVE, fill: "var(--chart-2)" }}
            />
            <Bar
              dataKey="noSheetPct"
              name={noSheetLabel}
              stackId="sheets"
              fill="var(--muted-foreground)"
              activeBar={{ ...BAR_ACTIVE, fill: "var(--muted-foreground)" }}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

const LINE_STROKES = [
  "var(--primary)",
  "var(--chart-2)",
  "var(--muted-foreground)",
  "var(--day-shape-gap)",
] as const;

export function StatsEmployerProjectCountChart({
  buckets,
  countLabel,
}: {
  buckets: { key: string; label: string; projectCount: number }[];
  countLabel: string;
}): ReactElement {
  return (
    <div data-testid="stats-employer-project-count-chart">
      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={buckets}>
            <XAxis dataKey="label" />
            <YAxis allowDecimals={false} />
            <Tooltip
              cursor={false}
              formatter={(value) =>
                typeof value === "number" ? String(value) : countLabel
              }
              labelStyle={TOOLTIP_LABEL_STYLE}
            />
            <Bar
              dataKey="projectCount"
              name={countLabel}
              fill="var(--primary)"
              activeBar={{ ...BAR_ACTIVE, fill: "var(--primary)" }}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function StatsCumulativeHoursChart({
  testId,
  rows,
  series,
}: {
  testId: string;
  rows: { ymd: string; [key: string]: string | number }[];
  series: { key: string; label: string }[];
}): ReactElement {
  return (
    <div data-testid={testId}>
      <ChartLegend
        items={series.map((item, index) => ({
          fillClass:
            index % 4 === 0
              ? "bg-primary"
              : index % 4 === 1
                ? "bg-(--chart-2)"
                : index % 4 === 2
                  ? "bg-muted-foreground"
                  : "bg-(--day-shape-gap)",
          label: item.label,
        }))}
      />
      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows}>
            <XAxis dataKey="ymd" tickFormatter={ymdDots} />
            <YAxis tickFormatter={axisDuration} />
            <Tooltip
              cursor={false}
              formatter={tooltipDuration}
              labelFormatter={(label) =>
                typeof label === "string" ? ymdDots(label) : String(label)
              }
              labelStyle={TOOLTIP_LABEL_STYLE}
            />
            {series.map((item, index) => (
              <Line
                key={item.key}
                type="monotone"
                dataKey={item.key}
                name={item.label}
                stroke={LINE_STROKES[index % LINE_STROKES.length]}
                dot={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
