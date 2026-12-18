"use client";

import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState, type ReactElement } from "react";
import { toast } from "sonner";
import { DatePicker } from "@/components/date-picker";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  StatsAnatomyChart,
  StatsMixChart,
  StatsRankChart,
  StatsSeriesChart,
  StatsTrendChart,
} from "@/features/stats/stats-charts";
import {
  loadStatsStatistics,
  type StatsQueryFilters,
} from "@/features/stats/load-stats-statistics";
import {
  currentWarsawWeekLayoutBuckets,
  defaultStatsRange,
  rangeFromPreset,
  rangeFromYmd,
  type StatsRange,
  type StatsRangePreset,
} from "@/features/stats/stats-range";
import { formatDuration } from "@/features/tracking/tracking-format";
import { envelopeToastMessage } from "@/lib/envelope-message";
import { displayEmployerLabel } from "@/lib/employer-label";
import type {
  StatsGrain,
  StatsMixItem,
  StatsStatistics,
} from "@time-tracking/shared";

const FILTER_ALL = "__all__";
const FILTER_NONE = "__none__";
const GRAINS: StatsGrain[] = ["daily", "weekly", "monthly", "all"];

type ContentFilters = {
  projectId: string;
  employerKey: string;
  taskKey: string;
  type: "" | "work" | "pause";
};

const EMPTY_CONTENT: ContentFilters = {
  projectId: "",
  employerKey: "",
  taskKey: "",
  type: "",
};

function shareLabel(share: number | null, dash: string): string {
  if (share == null) return dash;
  return `${Math.round(share * 100)}%`;
}

function mixName(
  item: StatsMixItem,
  ownProject: string,
  dash: string,
  noneLabel: string,
): string {
  if (item.id == null) return noneLabel;
  if (item.employerIsSystem) return ownProject;
  return item.name === "" ? dash : item.name;
}

function isEmpty(stats: StatsStatistics): boolean {
  return (
    stats.kpi.closedWorkIntervalCount + stats.kpi.closedPauseIntervalCount === 0
  );
}

function queryFrom(
  range: StatsRange,
  content: ContentFilters,
): StatsQueryFilters {
  return {
    projectId: content.projectId,
    employerId:
      content.employerKey !== "" && content.employerKey !== FILTER_NONE
        ? content.employerKey
        : "",
    taskId:
      content.taskKey !== "" && content.taskKey !== FILTER_NONE
        ? content.taskKey
        : "",
    type: content.type,
    noEmployer: content.employerKey === FILTER_NONE,
    noTask: content.taskKey === FILTER_NONE,
    fromIso: range.fromIso,
    toIso: range.toIso,
  };
}

function isPreset(value: string): value is Exclude<StatsRangePreset, "custom"> {
  return (
    value === "currentMonth" ||
    value === "previousMonth" ||
    value === "currentYear" ||
    value === "allHistory"
  );
}

export function StatsPanel(): ReactElement {
  const t = useTranslations("stats");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const [range, setRange] = useState<StatsRange>(() => defaultStatsRange());
  const [content, setContent] = useState<ContentFilters>(EMPTY_CONTENT);
  const [seriesGrain, setSeriesGrain] = useState<StatsGrain>("daily");
  const [trendGrain, setTrendGrain] = useState<StatsGrain>("monthly");
  const [stats, setStats] = useState<StatsStatistics | null>(null);
  const [loading, setLoading] = useState(false);

  const filters = useMemo(() => queryFrom(range, content), [range, content]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        const next = await loadStatsStatistics(filters);
        if (!cancelled) setStats(next);
      } catch (err) {
        if (cancelled) return;
        const body =
          err != null && typeof err === "object" && "body" in err
            ? (err as { body: unknown }).body
            : null;
        const status =
          err != null && typeof err === "object" && "status" in err
            ? Number((err as { status: unknown }).status)
            : 0;
        toast.error(
          status > 0
            ? envelopeToastMessage(tErrors, body, status)
            : t("loadFailed"),
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [filters, t, tErrors]);

  function clearFilters(): void {
    setRange(defaultStatsRange());
    setContent(EMPTY_CONTENT);
  }

  const dash = tCommon("dash");
  const ownProject = tCommon("ownProject");
  const empty = stats != null && isEmpty(stats);
  const heatMax =
    stats == null
      ? 0
      : stats.heatmap.reduce((n, c) => Math.max(n, c.workDurationMs), 0);

  const presetItems = [
    { value: "currentMonth", label: t("presetCurrentMonth") },
    { value: "previousMonth", label: t("presetPreviousMonth") },
    { value: "currentYear", label: t("presetCurrentYear") },
    { value: "allHistory", label: t("presetAllHistory") },
    ...(range.preset === "custom"
      ? [{ value: "custom", label: `${range.fromYmd} – ${range.toYmd}` }]
      : []),
  ];
  const projectItems = [
    { value: FILTER_ALL, label: tCommon("all") },
    ...(stats?.filterOptions.projects ?? []).map((p) => ({
      value: p.projectId,
      label: p.projectName,
    })),
  ];
  const employerItems = [
    { value: FILTER_ALL, label: tCommon("all") },
    ...(stats?.filterOptions.employers ?? []).map((e) => ({
      value: e.employerId,
      label: displayEmployerLabel(
        e.employerName,
        e.employerIsSystem,
        ownProject,
        dash,
      ),
    })),
    ...(stats?.filterOptions.hasNoEmployer
      ? [{ value: FILTER_NONE, label: t("noEmployer") }]
      : []),
  ];
  const taskItems = [
    { value: FILTER_ALL, label: tCommon("all") },
    ...(stats?.filterOptions.tasks ?? []).map((task) => ({
      value: task.taskId,
      label: task.taskName,
    })),
    ...(stats?.filterOptions.hasNoTask
      ? [{ value: FILTER_NONE, label: t("noTask") }]
      : []),
  ];
  const typeItems = [
    { value: FILTER_ALL, label: tCommon("all") },
    { value: "work", label: t("typeWork") },
    { value: "pause", label: t("typePause") },
  ];

  return (
    <div className="flex flex-col gap-6 pb-10">
      <div
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        data-testid="stats-filters"
      >
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label>{t("preset")}</Label>
          <Select
            value={range.preset}
            items={presetItems}
            onValueChange={(value) => {
              if (typeof value !== "string") return;
              if (!isPreset(value)) return;
              setRange(rangeFromPreset(value));
            }}
          >
            <SelectTrigger className="h-11 w-full text-[1rem] md:h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="currentMonth">
                {t("presetCurrentMonth")}
              </SelectItem>
              <SelectItem value="previousMonth">
                {t("presetPreviousMonth")}
              </SelectItem>
              <SelectItem value="currentYear">
                {t("presetCurrentYear")}
              </SelectItem>
              <SelectItem value="allHistory">
                {t("presetAllHistory")}
              </SelectItem>
              {range.preset === "custom" ? (
                <SelectItem value="custom">
                  {range.fromYmd} – {range.toYmd}
                </SelectItem>
              ) : null}
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="stats-from">{t("from")}</Label>
          <DatePicker
            id="stats-from"
            value={range.fromYmd}
            onChange={(next) => {
              const parsed = rangeFromYmd(next, range.toYmd || next);
              if (parsed != null) setRange(parsed);
            }}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="stats-to">{t("to")}</Label>
          <DatePicker
            id="stats-to"
            value={range.toYmd}
            onChange={(next) => {
              const parsed = rangeFromYmd(range.fromYmd || next, next);
              if (parsed != null) setRange(parsed);
            }}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label>{t("project")}</Label>
          <Select
            value={content.projectId === "" ? FILTER_ALL : content.projectId}
            items={projectItems}
            onValueChange={(value) => {
              if (typeof value !== "string") return;
              setContent((prev) => ({
                ...prev,
                projectId: value === FILTER_ALL ? "" : value,
              }));
            }}
          >
            <SelectTrigger className="h-11 w-full text-[1rem] md:h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={FILTER_ALL}>{tCommon("all")}</SelectItem>
              {(stats?.filterOptions.projects ?? []).map((p) => (
                <SelectItem key={p.projectId} value={p.projectId}>
                  {p.projectName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label>{t("employer")}</Label>
          <Select
            value={
              content.employerKey === "" ? FILTER_ALL : content.employerKey
            }
            items={employerItems}
            onValueChange={(value) => {
              if (typeof value !== "string") return;
              setContent((prev) => ({
                ...prev,
                employerKey: value === FILTER_ALL ? "" : value,
              }));
            }}
          >
            <SelectTrigger className="h-11 w-full text-[1rem] md:h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={FILTER_ALL}>{tCommon("all")}</SelectItem>
              {(stats?.filterOptions.employers ?? []).map((e) => (
                <SelectItem key={e.employerId} value={e.employerId}>
                  {displayEmployerLabel(
                    e.employerName,
                    e.employerIsSystem,
                    ownProject,
                    dash,
                  )}
                </SelectItem>
              ))}
              {stats?.filterOptions.hasNoEmployer ? (
                <SelectItem value={FILTER_NONE}>{t("noEmployer")}</SelectItem>
              ) : null}
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label>{t("task")}</Label>
          <Select
            value={content.taskKey === "" ? FILTER_ALL : content.taskKey}
            items={taskItems}
            onValueChange={(value) => {
              if (typeof value !== "string") return;
              setContent((prev) => ({
                ...prev,
                taskKey: value === FILTER_ALL ? "" : value,
              }));
            }}
          >
            <SelectTrigger className="h-11 w-full text-[1rem] md:h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={FILTER_ALL}>{tCommon("all")}</SelectItem>
              {(stats?.filterOptions.tasks ?? []).map((task) => (
                <SelectItem key={task.taskId} value={task.taskId}>
                  {task.taskName}
                </SelectItem>
              ))}
              {stats?.filterOptions.hasNoTask ? (
                <SelectItem value={FILTER_NONE}>{t("noTask")}</SelectItem>
              ) : null}
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label>{t("type")}</Label>
          <Select
            value={content.type === "" ? FILTER_ALL : content.type}
            items={typeItems}
            onValueChange={(value) => {
              if (
                value !== "work" &&
                value !== "pause" &&
                value !== FILTER_ALL
              ) {
                return;
              }
              setContent((prev) => ({
                ...prev,
                type: value === FILTER_ALL ? "" : value,
              }));
            }}
          >
            <SelectTrigger className="h-11 w-full text-[1rem] md:h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={FILTER_ALL}>{tCommon("all")}</SelectItem>
              <SelectItem value="work">{t("typeWork")}</SelectItem>
              <SelectItem value="pause">{t("typePause")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end">
          <Button
            type="button"
            variant="outline"
            data-testid="stats-clear-filters"
            disabled={loading}
            onClick={clearFilters}
          >
            {t("clearFilters")}
          </Button>
        </div>
      </div>

      {stats == null ? null : empty ? (
        <p data-testid="stats-empty">{t("empty")}</p>
      ) : (
        <>
          <section
            data-testid="stats-kpi"
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          >
            <Kpi
              label={t("kpiTotal")}
              value={formatDuration(stats.kpi.totalDurationMs)}
            />
            <Kpi
              label={t("kpiWork")}
              value={formatDuration(stats.kpi.workDurationMs)}
            />
            <Kpi
              label={t("kpiPause")}
              value={formatDuration(stats.kpi.pauseDurationMs)}
            />
            <Kpi
              label={t("kpiPauseShare")}
              value={shareLabel(stats.kpi.pauseShare, dash)}
            />
            <Kpi
              label={t("kpiSessions")}
              value={String(stats.kpi.closedSessionCount)}
            />
            <Kpi
              label={t("kpiIntervals")}
              value={`${stats.kpi.closedWorkIntervalCount} / ${stats.kpi.closedPauseIntervalCount}`}
            />
            <Kpi
              label={t("kpiActiveDays")}
              value={String(stats.kpi.activeDayCount)}
            />
            <Kpi
              label={t("kpiAvgWorkDay")}
              value={formatDuration(stats.kpi.avgWorkPerActiveDayMs)}
            />
            <Kpi
              label={t("kpiAvgSession")}
              value={formatDuration(stats.kpi.avgSessionWorkMs)}
            />
            <Kpi
              label={t("kpiMaxSession")}
              value={formatDuration(stats.kpi.maxSessionWorkMs)}
            />
          </section>

          <GrainBlock
            title={t("series")}
            grain={seriesGrain}
            onGrain={setSeriesGrain}
            buckets={stats.series[seriesGrain]}
            workLabel={t("kpiWork")}
            pauseLabel={t("kpiPause")}
            grainLabel={(g) => t(`grain.${g}`)}
          />
          <section>
            <h2 className="mb-2 text-base font-semibold">{t("weekLayout")}</h2>
            <StatsSeriesChart
              buckets={currentWarsawWeekLayoutBuckets(
                stats.series.daily,
                (isoWeekday) => t(`weekday.${isoWeekday}`),
              )}
              workLabel={t("kpiWork")}
              pauseLabel={t("kpiPause")}
            />
          </section>
          <GrainBlock
            title={t("trend")}
            grain={trendGrain}
            onGrain={setTrendGrain}
            buckets={stats.series[trendGrain]}
            workLabel={t("kpiWork")}
            pauseLabel={t("kpiPause")}
            grainLabel={(g) => t(`grain.${g}`)}
            chart="line"
          />

          <section>
            <h2 className="mb-2 text-base font-semibold">{t("heatmap")}</h2>
            <div
              className="grid gap-px overflow-x-auto"
              style={{
                gridTemplateColumns: "2.5rem repeat(24, minmax(0.7rem, 1fr))",
              }}
              data-testid="stats-heatmap"
            >
              <span />
              {Array.from({ length: 24 }, (_, hour) => (
                <span
                  key={hour}
                  className="text-center text-[0.65rem] text-muted-foreground"
                >
                  {hour}
                </span>
              ))}
              {([1, 2, 3, 4, 5, 6, 7] as const).map((day) => (
                <HeatRow
                  key={day}
                  day={day}
                  label={t(`weekday.${day}`)}
                  cells={stats.heatmap}
                  max={heatMax}
                />
              ))}
            </div>
          </section>

          <section>
            <h2 className="mb-2 text-base font-semibold">
              {t("rankProjects")}
            </h2>
            <StatsRankChart
              rows={stats.rankings.projects}
              nameOf={(item) => mixName(item, ownProject, dash, t("noProject"))}
              durationLabel={t("kpiWork")}
            />
          </section>
          <MixChart
            title={t("rankEmployers")}
            rows={stats.rankings.employers}
            nameOf={(item) => mixName(item, ownProject, dash, t("noEmployer"))}
          />
          <MixChart
            title={t("rankTasks")}
            rows={stats.rankings.tasks}
            nameOf={(item) => mixName(item, ownProject, dash, t("noTask"))}
          />

          <section>
            <h2 className="mb-2 text-base font-semibold">{t("anatomy")}</h2>
            <p>
              {t("avgPauses")}:{" "}
              {stats.sessionAnatomy.avgPauseCountPerSession.toFixed(2)}
            </p>
            <p>
              {t("avgWorkSegments")}:{" "}
              {stats.sessionAnatomy.avgWorkSegmentCountPerSession.toFixed(2)}
            </p>
            <StatsAnatomyChart
              buckets={stats.sessionAnatomy.durationBuckets.map((b) => ({
                key: b.key,
                label: t(`bucket.${b.key}`),
                sessionCount: b.sessionCount,
                workDurationMs: b.workDurationMs,
              }))}
              countLabel={t("kpiSessions")}
            />
          </section>

          {stats.context != null ? (
            <section data-testid="stats-context">
              <h2 className="mb-2 text-base font-semibold">{t("context")}</h2>
              <p>
                {t("kpiWork")}:{" "}
                {formatDuration(stats.context.kpi.workDurationMs)}
              </p>
              <p>
                {t("workShare")}:{" "}
                {shareLabel(stats.context.workShareOfUser, dash)}
              </p>
              <MixChart
                title={t("contextMix")}
                rows={stats.context.mix}
                nameOf={(item) => mixName(item, ownProject, dash, t("noTask"))}
              />
            </section>
          ) : null}

          <section>
            <h2 className="mb-2 text-base font-semibold">
              {t("tableSessions")}
            </h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("project")}</TableHead>
                  <TableHead>{t("kpiWork")}</TableHead>
                  <TableHead>{t("kpiPause")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.tables.sessions.map((row) => (
                  <TableRow key={row.trackingId}>
                    <TableCell>{row.projectName}</TableCell>
                    <TableCell>{formatDuration(row.workDurationMs)}</TableCell>
                    <TableCell>{formatDuration(row.pauseDurationMs)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>
        </>
      )}
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }): ReactElement {
  return (
    <div className="border border-border bg-card px-3 py-2">
      <div className="text-[0.8rem] text-muted-foreground">{label}</div>
      <div className="text-lg font-semibold">{value}</div>
    </div>
  );
}

function GrainBlock({
  title,
  grain,
  onGrain,
  buckets,
  workLabel,
  pauseLabel,
  grainLabel,
  chart = "bar",
}: {
  title: string;
  grain: StatsGrain;
  onGrain: (next: StatsGrain) => void;
  buckets: StatsStatistics["series"]["daily"];
  workLabel: string;
  pauseLabel: string;
  grainLabel: (grain: StatsGrain) => string;
  chart?: "bar" | "line";
}): ReactElement {
  const grainItems = GRAINS.map((g) => ({
    value: g,
    label: grainLabel(g),
  }));
  return (
    <section>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <h2 className="text-base font-semibold">{title}</h2>
        <Select
          value={grain}
          items={grainItems}
          onValueChange={(value) => {
            if (
              value === "daily" ||
              value === "weekly" ||
              value === "monthly" ||
              value === "all"
            ) {
              onGrain(value);
            }
          }}
        >
          <SelectTrigger className="h-8 w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {GRAINS.map((g) => (
              <SelectItem key={g} value={g}>
                {grainLabel(g)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {chart === "line" ? (
        <StatsTrendChart
          buckets={buckets}
          workLabel={workLabel}
          pauseLabel={pauseLabel}
        />
      ) : (
        <StatsSeriesChart
          buckets={buckets}
          workLabel={workLabel}
          pauseLabel={pauseLabel}
        />
      )}
    </section>
  );
}

function HeatRow({
  day,
  label,
  cells,
  max,
}: {
  day: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  label: string;
  cells: StatsStatistics["heatmap"];
  max: number;
}): ReactElement {
  return (
    <>
      <span className="text-[0.7rem] text-muted-foreground">{label}</span>
      {Array.from({ length: 24 }, (_, hour) => {
        const cell = cells.find((c) => c.isoWeekday === day && c.hour === hour);
        const ms = cell?.workDurationMs ?? 0;
        const alpha = max <= 0 ? 0 : ms / max;
        return (
          <span
            key={hour}
            title={formatDuration(ms)}
            className="h-4 bg-primary"
            style={{ opacity: ms === 0 ? 0.08 : 0.2 + alpha * 0.8 }}
          />
        );
      })}
    </>
  );
}

function MixChart({
  title,
  rows,
  nameOf,
}: {
  title: string;
  rows: StatsMixItem[];
  nameOf: (item: StatsMixItem) => string;
}): ReactElement {
  return (
    <section>
      <h2 className="mb-2 text-base font-semibold">{title}</h2>
      <StatsMixChart rows={rows} nameOf={nameOf} />
    </section>
  );
}
