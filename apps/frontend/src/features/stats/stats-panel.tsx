"use client";

import { Icon } from "@iconify/react";
import { useLocale, useTranslations } from "next-intl";
import {
  useEffect,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { DatePicker } from "@/components/date-picker";
import { Button } from "@/components/ui/button";
import { Collapse } from "@/components/ui/collapse";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  generalLineRows,
  isoToYmdDots,
  sheetsTotal,
  ymdDots,
} from "@/features/stats/stats-chart-data";
import {
  StatsComparisonCharts,
  StatsCumulativeHoursChart,
  StatsDayShapeChart,
  StatsEmployerProjectCountChart,
  StatsFocusHistChart,
  StatsForWhomChart,
  StatsSheetsChart,
  StatsTreemapChart,
} from "@/features/stats/stats-charts";
import {
  loadStatsStatistics,
  type StatsQueryFilters,
} from "@/features/stats/load-stats-statistics";
import {
  defaultStatsRange,
  rangeFromPreset,
  rangeFromYmd,
  warsawIsoWeekRangeLabel,
  type StatsRange,
  type StatsRangePreset,
} from "@/features/stats/stats-range";
import { formatDuration } from "@/features/tracking/tracking-format";
import { envelopeToastMessage } from "@/lib/envelope-message";
import { displayEmployerLabel } from "@/lib/employer-label";
import { cn } from "@/lib/utils";
import type {
  StatsGrain,
  StatsSankey,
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

function isEmpty(stats: StatsStatistics): boolean {
  return stats.kpi.workDurationMs === 0;
}

function eachYmd(fromYmd: string, toYmd: string): string[] {
  const fromMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fromYmd);
  const toMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(toYmd);
  if (fromMatch == null || toMatch == null) return [];
  const out: string[] = [];
  const cursor = new Date(
    Date.UTC(
      Number(fromMatch[1]),
      Number(fromMatch[2]) - 1,
      Number(fromMatch[3]),
    ),
  );
  const end = Date.UTC(
    Number(toMatch[1]),
    Number(toMatch[2]) - 1,
    Number(toMatch[3]),
  );
  while (cursor.getTime() <= end) {
    out.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return out;
}

function calendarDaysForRange(
  days: StatsStatistics["calendar"],
  fromYmd: string,
  toYmd: string,
): StatsStatistics["calendar"] {
  const workByYmd = new Map(days.map((day) => [day.ymd, day.workDurationMs]));
  let from = fromYmd;
  let to = toYmd;
  if (from === "" || to === "") {
    const keys = days.map((day) => day.ymd).sort();
    const first = keys[0];
    const last = keys[keys.length - 1];
    if (first == null || last == null) return [];
    from = first;
    to = last;
  }
  return eachYmd(from, to).map((ymd) => ({
    ymd,
    workDurationMs: workByYmd.get(ymd) ?? 0,
  }));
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

type StatsChartSectionId =
  "general" | "time" | "characteristics" | "comparative";

function toggleStatsChartSection(
  current: StatsChartSectionId | null,
  clicked: StatsChartSectionId,
): StatsChartSectionId | null {
  return current === clicked ? null : clicked;
}

function StatsChartSection({
  sectionId,
  title,
  open,
  onToggle,
  children,
}: {
  sectionId: StatsChartSectionId;
  title: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}): ReactElement {
  return (
    <section
      data-testid={`stats-section-${sectionId}`}
      className="border-t border-border text-left"
      aria-label={title}
    >
      <button
        type="button"
        data-testid={`stats-section-${sectionId}-toggle`}
        className="flex w-full items-center gap-2.5 py-3 text-left font-heading text-base font-semibold transition-colors hover:text-primary"
        aria-expanded={open}
        onClick={onToggle}
      >
        <Icon
          icon="mdi:chevron-right"
          className={cn(
            "size-[1.35rem] shrink-0 text-muted-foreground transition-transform duration-200 ease-out",
            open && "rotate-90",
          )}
          aria-hidden
        />
        {title}
      </button>
      <Collapse open={open}>
        <div
          data-testid={`stats-section-${sectionId}-body`}
          className="flex flex-col gap-6 px-1 pt-1 pb-4"
        >
          {children}
        </div>
      </Collapse>
    </section>
  );
}

function localizeSankey(
  sankey: StatsSankey,
  labels: { own: string; noEmployer: string; noTask: string },
): StatsSankey {
  return {
    ...sankey,
    nodes: sankey.nodes.map((node) => {
      if (node.id === "e:own" || node.employerIsSystem) {
        return { ...node, name: labels.own };
      }
      if (node.id === "e:none") return { ...node, name: labels.noEmployer };
      if (node.id.startsWith("t:none:"))
        return { ...node, name: labels.noTask };
      return node;
    }),
  };
}

export function StatsPanel(): ReactElement {
  const t = useTranslations("stats");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const locale = useLocale() === "en" ? "en" : "pl";
  const [range, setRange] = useState<StatsRange>(() => defaultStatsRange());
  const [content, setContent] = useState<ContentFilters>(EMPTY_CONTENT);
  const [forWhomGrain, setForWhomGrain] = useState<StatsGrain>("daily");
  const [stats, setStats] = useState<StatsStatistics | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [openSection, setOpenSection] = useState<StatsChartSectionId | null>(
    "general",
  );
  const [hadChartData, setHadChartData] = useState(false);
  const [selectedYmd, setSelectedYmd] = useState<string | null>(null);

  const filters = useMemo(() => queryFrom(range, content), [range, content]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        const next = await loadStatsStatistics(filters);
        if (!cancelled) {
          setStats(next);
          setLoadFailed(false);
        }
      } catch (err) {
        if (cancelled) return;
        setStats(null);
        setLoadFailed(true);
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
  const rangeEmpty = stats != null && isEmpty(stats);
  const hasGeneral =
    stats != null &&
    (stats.general.employerProjectCounts.length > 0 ||
      stats.general.days.length > 0);
  const fullEmpty = stats != null && rangeEmpty && !hasGeneral;
  const showRangeCharts = stats != null && !rangeEmpty && !loadFailed;
  const showGeneral = stats != null && hasGeneral && !loadFailed;

  useEffect(() => {
    if (!(showGeneral || showRangeCharts)) {
      setHadChartData(false);
      return;
    }
    if (showGeneral && !showRangeCharts) {
      setOpenSection("general");
      setHadChartData(true);
      return;
    }
    if (!hadChartData) {
      setOpenSection("general");
      setHadChartData(true);
    }
  }, [showGeneral, showRangeCharts, hadChartData]);

  const heatMax =
    stats == null
      ? 0
      : stats.heatmap.reduce((n, c) => Math.max(n, c.workDurationMs), 0);
  const calendarDays =
    stats == null
      ? []
      : calendarDaysForRange(stats.calendar, range.fromYmd, range.toYmd);
  const calMax = calendarDays.reduce(
    (n, d) => Math.max(n, d.workDurationMs),
    0,
  );

  useEffect(() => {
    if (selectedYmd == null || stats == null) return;
    const days = calendarDaysForRange(
      stats.calendar,
      range.fromYmd,
      range.toYmd,
    );
    const day = days.find((item) => item.ymd === selectedYmd);
    if (day == null || day.workDurationMs <= 0) setSelectedYmd(null);
  }, [stats, range.fromYmd, range.toYmd, selectedYmd]);

  const selectedDayHours =
    selectedYmd == null || stats == null
      ? null
      : (stats.dayHours.find((day) => day.ymd === selectedYmd)?.hours ??
        Array.from({ length: 24 }, (_, hour) => ({
          hour,
          workDurationMs: 0,
          pauseDurationMs: 0,
        })));
  const showPauseRow = content.type !== "work";

  const forWhomBuckets =
    stats == null
      ? []
      : stats.forWhom[forWhomGrain].map((bucket) => ({
          ...bucket,
          key:
            forWhomGrain === "weekly"
              ? warsawIsoWeekRangeLabel(bucket.key, locale)
              : bucket.key,
        }));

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

      {loadFailed ? (
        <p data-testid="stats-load-failed">{t("loadFailed")}</p>
      ) : stats == null ? null : fullEmpty ? (
        <p data-testid="stats-empty">{t("empty")}</p>
      ) : (
        <>
          {showRangeCharts ? (
            <section
              data-testid="stats-kpi"
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
            >
              <Kpi
                label={t("kpiWork")}
                value={formatDuration(stats.kpi.workDurationMs)}
              />
              <Kpi
                label={t("kpiMedian")}
                value={
                  stats.kpi.medianWorkSegmentMs == null
                    ? dash
                    : formatDuration(stats.kpi.medianWorkSegmentMs)
                }
              />
              <Kpi
                label={t("kpiWorkDays")}
                value={String(stats.kpi.workDayCount)}
              />
              <Kpi
                label={t("kpiNoTask")}
                value={`${formatDuration(stats.kpi.noTaskWorkDurationMs)} · ${shareLabel(stats.kpi.noTaskWorkShare, dash)}`}
              />
            </section>
          ) : rangeEmpty && hasGeneral ? (
            <p data-testid="stats-empty">{t("empty")}</p>
          ) : null}

          {showGeneral ? (
            <StatsChartSection
              sectionId="general"
              title={t("sectionGeneral")}
              open={openSection === "general"}
              onToggle={() =>
                setOpenSection((current) =>
                  toggleStatsChartSection(current, "general"),
                )
              }
            >
              <section data-testid="stats-employer-project-count">
                <h2 className="mb-2 text-base font-semibold">
                  {t("employerProjectCount")}
                </h2>
                <StatsEmployerProjectCountChart
                  buckets={stats.general.employerProjectCounts.map(
                    (bucket) => ({
                      key: bucket.key,
                      projectCount: bucket.projectCount,
                      label:
                        bucket.key === "own" || bucket.employerIsSystem
                          ? ownProject
                          : bucket.key === "none"
                            ? t("noEmployer")
                            : bucket.name,
                    }),
                  )}
                  countLabel={t("projectCount")}
                />
              </section>
              <section data-testid="stats-employer-hours">
                <h2 className="mb-2 text-base font-semibold">
                  {t("employerHours")}
                </h2>
                <StatsCumulativeHoursChart
                  testId="stats-employer-hours-chart"
                  rows={generalLineRows(
                    stats.general.days,
                    stats.general.employerHours,
                  )}
                  series={stats.general.employerHours.map((item) => ({
                    key: item.key,
                    label:
                      item.key === "own" || item.employerIsSystem
                        ? ownProject
                        : item.key === "none"
                          ? t("noEmployer")
                          : item.name,
                  }))}
                />
              </section>
              <section data-testid="stats-project-hours">
                <h2 className="mb-2 text-base font-semibold">
                  {t("projectHours")}
                </h2>
                <StatsCumulativeHoursChart
                  testId="stats-project-hours-chart"
                  rows={generalLineRows(
                    stats.general.days,
                    stats.general.projectHours,
                  )}
                  series={stats.general.projectHours.map((item) => ({
                    key: item.key,
                    label: item.name,
                  }))}
                />
              </section>
            </StatsChartSection>
          ) : null}

          {showRangeCharts ? (
            <>
              <StatsChartSection
                sectionId="time"
                title={t("sectionTime")}
                open={openSection === "time"}
                onToggle={() =>
                  setOpenSection((current) =>
                    toggleStatsChartSection(current, "time"),
                  )
                }
              >
                <section data-testid="stats-for-whom">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold">{t("forWhom")}</h2>
                    <Select
                      value={forWhomGrain}
                      items={GRAINS.map((g) => ({
                        value: g,
                        label: t(`grain.${g}`),
                      }))}
                      onValueChange={(value) => {
                        if (
                          value === "daily" ||
                          value === "weekly" ||
                          value === "monthly" ||
                          value === "all"
                        ) {
                          setForWhomGrain(value);
                        }
                      }}
                    >
                      <SelectTrigger className="h-8 w-36">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {GRAINS.map((g) => (
                          <SelectItem key={g} value={g}>
                            {t(`grain.${g}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <StatsForWhomChart
                    buckets={forWhomBuckets}
                    clientsLabel={t("clients")}
                    ownLabel={ownProject}
                    noneLabel={t("noEmployer")}
                  />
                </section>

                <section data-testid="stats-time-flow">
                  <h2 className="mb-2 text-base font-semibold">
                    {t("timeFlow")}
                  </h2>
                  {stats.sankey.links.length === 0 ? (
                    <p>{t("sparse")}</p>
                  ) : (
                    <StatsTreemapChart
                      sankey={localizeSankey(stats.sankey, {
                        own: ownProject,
                        noEmployer: t("noEmployer"),
                        noTask: t("noTask"),
                      })}
                    />
                  )}
                </section>
              </StatsChartSection>

              <StatsChartSection
                sectionId="characteristics"
                title={t("sectionCharacteristics")}
                open={openSection === "characteristics"}
                onToggle={() =>
                  setOpenSection((current) =>
                    toggleStatsChartSection(current, "characteristics"),
                  )
                }
              >
                <section data-testid="stats-when">
                  <div className="mb-2 flex items-center gap-1.5">
                    <h2 className="text-base font-semibold">
                      {t("whenIWork")}
                    </h2>
                    <span className="group/info relative inline-flex">
                      <button
                        type="button"
                        className="peer inline-flex size-[1.15rem] items-center justify-center border-0 bg-transparent p-0 text-muted-foreground hover:text-accent-foreground focus-visible:text-accent-foreground focus-visible:outline-none"
                        aria-describedby="stats-when-hint"
                        aria-label={tCommon("hintAria", {
                          label: t("whenIWork"),
                        })}
                      >
                        <Icon
                          icon="mdi:help-circle-outline"
                          className="size-4"
                          aria-hidden
                        />
                      </button>
                      <span
                        id="stats-when-hint"
                        role="tooltip"
                        className="pointer-events-none invisible absolute bottom-[calc(100%+0.45rem)] left-0 z-20 w-max max-w-[min(18rem,70vw)] border border-(--border-strong) bg-card px-2.5 py-2 text-left text-[0.78rem] leading-snug font-normal tracking-normal text-muted-foreground normal-case opacity-0 transition-[opacity,visibility] duration-120 peer-hover:visible peer-hover:opacity-100 peer-focus-visible:visible peer-focus-visible:opacity-100"
                      >
                        {t("whenIWorkHint")}
                      </span>
                    </span>
                    {selectedYmd != null ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        data-testid="stats-when-reset"
                        aria-label={t("whenIWorkReset")}
                        onClick={() => setSelectedYmd(null)}
                      >
                        <Icon
                          icon="carbon:reset"
                          className="size-4"
                          aria-hidden
                        />
                      </Button>
                    ) : null}
                  </div>
                  {selectedYmd == null || selectedDayHours == null ? (
                    <div
                      className="grid gap-px overflow-x-auto"
                      style={{
                        gridTemplateColumns:
                          "2.5rem repeat(24, minmax(0.7rem, 1fr))",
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
                  ) : (
                    <div data-testid="stats-day-view">
                      <p className="mb-2 text-sm text-muted-foreground">
                        {ymdDots(selectedYmd)}
                      </p>
                      <div
                        className="grid gap-px overflow-x-auto"
                        style={{
                          gridTemplateColumns:
                            "4.5rem repeat(24, minmax(0.7rem, 1fr))",
                        }}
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
                        <DayHourRow
                          label={t("typeWork")}
                          hours={selectedDayHours}
                          kind="work"
                        />
                        {showPauseRow ? (
                          <DayHourRow
                            label={t("typePause")}
                            hours={selectedDayHours}
                            kind="pause"
                          />
                        ) : null}
                      </div>
                    </div>
                  )}
                  <div className="mt-3" data-testid="stats-consistency">
                    <h3 className="mb-2 text-sm font-medium">
                      {t("consistency")}
                    </h3>
                    <div
                      className="flex flex-wrap gap-1"
                      data-testid="stats-calendar"
                    >
                      {calendarDays.map((day) => {
                        const alpha =
                          calMax <= 0 ? 0 : day.workDurationMs / calMax;
                        const duration = formatDuration(day.workDurationMs);
                        return day.workDurationMs > 0 ? (
                          <button
                            key={day.ymd}
                            type="button"
                            title={`${day.ymd} ${duration}`}
                            aria-label={`${day.ymd} ${duration}`}
                            aria-pressed={selectedYmd === day.ymd}
                            className="inline-flex size-7 items-center justify-center bg-primary text-[0.65rem] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            style={{
                              opacity: 0.45 + alpha * 0.55,
                            }}
                            onClick={() => setSelectedYmd(day.ymd)}
                          >
                            {Number(day.ymd.slice(8))}
                          </button>
                        ) : (
                          <span
                            key={day.ymd}
                            title={`${day.ymd} ${duration}`}
                            aria-label={`${day.ymd} ${duration}`}
                            className="inline-flex size-7 items-center justify-center bg-primary text-[0.65rem] text-foreground"
                            style={{ opacity: 0.28 }}
                          >
                            {Number(day.ymd.slice(8))}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </section>

                <section data-testid="stats-day-shape">
                  <div className="mb-2 flex items-center gap-1.5">
                    <h2 className="text-base font-semibold">{t("dayShape")}</h2>
                    <span className="group/info relative inline-flex">
                      <button
                        type="button"
                        className="peer inline-flex size-[1.15rem] items-center justify-center border-0 bg-transparent p-0 text-muted-foreground hover:text-accent-foreground focus-visible:text-accent-foreground focus-visible:outline-none"
                        aria-describedby="stats-day-shape-hint"
                        aria-label={tCommon("hintAria", {
                          label: t("dayShape"),
                        })}
                      >
                        <Icon
                          icon="mdi:help-circle-outline"
                          className="size-4"
                          aria-hidden
                        />
                      </button>
                      <span
                        id="stats-day-shape-hint"
                        role="tooltip"
                        className="pointer-events-none invisible absolute bottom-[calc(100%+0.45rem)] left-0 z-20 w-max max-w-[min(18rem,70vw)] border border-(--border-strong) bg-card px-2.5 py-2 text-left text-[0.78rem] leading-snug font-normal tracking-normal text-muted-foreground normal-case opacity-0 transition-[opacity,visibility] duration-120 peer-hover:visible peer-hover:opacity-100 peer-focus-visible:visible peer-focus-visible:opacity-100"
                      >
                        {t("dayShapeHint")}
                      </span>
                    </span>
                  </div>
                  <StatsDayShapeChart
                    days={stats.dayShape}
                    workLabel={t("kpiWork")}
                    pauseLabel={t("kpiPause")}
                    gapLabel={t("gap")}
                  />
                </section>

                <section data-testid="stats-focus">
                  <h2 className="mb-2 text-base font-semibold">{t("focus")}</h2>
                  <h3 className="mb-1 text-sm font-medium">
                    {t("focusWorkSegments")}
                  </h3>
                  <p className="mb-2 text-sm text-muted-foreground">
                    {t("focusWorkSegmentsHint")}
                  </p>
                  <StatsFocusHistChart
                    buckets={stats.focus.workSegmentHistogram.map((b) => ({
                      key: b.key,
                      label: t(`focusBucket.${b.key}`),
                      intervalCount: b.intervalCount,
                    }))}
                    countLabel={t("segments")}
                  />
                </section>
              </StatsChartSection>

              <StatsChartSection
                sectionId="comparative"
                title={t("sectionComparative")}
                open={openSection === "comparative"}
                onToggle={() =>
                  setOpenSection((current) =>
                    toggleStatsChartSection(current, "comparative"),
                  )
                }
              >
                {stats.comparison != null ? (
                  <section data-testid="stats-comparison">
                    <h2 className="mb-2 text-base font-semibold">
                      {t("comparison")}
                    </h2>
                    <p className="mb-2 text-sm text-muted-foreground">
                      {t("comparisonCurrent")}: {ymdDots(range.fromYmd)}–
                      {ymdDots(range.toYmd)}
                      {" · "}
                      {t("comparisonPrevious")}:{" "}
                      {isoToYmdDots(stats.comparison.previousFrom)}–
                      {isoToYmdDots(stats.comparison.previousTo)}
                    </p>
                    <StatsComparisonCharts
                      comparison={stats.comparison}
                      currentLabel={t("comparisonCurrent")}
                      previousLabel={t("comparisonPrevious")}
                      workLabel={t("kpiWork")}
                      medianLabel={t("kpiMedian")}
                      clientsLabel={t("clients")}
                      ownLabel={ownProject}
                      noneLabel={t("noEmployer")}
                      dash={dash}
                    />
                    <p className="mt-2">
                      {t("kpiWorkDays")}:{" "}
                      {stats.comparison.current.workDayCount} →{" "}
                      {stats.comparison.previous.workDayCount}
                    </p>
                  </section>
                ) : null}

                <section data-testid="stats-settlement">
                  <h2 className="mb-2 text-base font-semibold">
                    {t("settlement")}
                  </h2>
                  {sheetsTotal(stats.settlement) === 0 ? (
                    <p data-testid="stats-sheets-empty">{t("sheetsEmpty")}</p>
                  ) : (
                    <StatsSheetsChart
                      settlement={stats.settlement}
                      syncedLabel={t("synced")}
                      pendingLabel={t("pending")}
                      noSheetLabel={t("noSheet")}
                    />
                  )}
                </section>
              </StatsChartSection>
            </>
          ) : null}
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

function DayHourRow({
  label,
  hours,
  kind,
}: {
  label: string;
  hours: StatsStatistics["dayHours"][number]["hours"];
  kind: "work" | "pause";
}): ReactElement {
  const max = hours.reduce((n, cell) => {
    const ms = kind === "work" ? cell.workDurationMs : cell.pauseDurationMs;
    return Math.max(n, ms);
  }, 0);
  return (
    <>
      <span className="text-[0.7rem] text-muted-foreground">{label}</span>
      {hours.map((cell) => {
        const ms = kind === "work" ? cell.workDurationMs : cell.pauseDurationMs;
        const alpha = max <= 0 ? 0 : ms / max;
        return (
          <span
            key={cell.hour}
            title={formatDuration(ms)}
            className="h-4 bg-primary"
            style={{ opacity: ms === 0 ? 0.08 : 0.2 + alpha * 0.8 }}
            data-empty={ms === 0 ? "true" : "false"}
          />
        );
      })}
    </>
  );
}
