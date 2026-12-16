"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactElement,
} from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { envelopeToastMessage } from "@/lib/envelope-message";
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
import { CONFIRM_TOASTER_ID } from "@/components/ui/sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiFetch } from "@/lib/api-fetch";
import { displayEmployerLabel } from "@/lib/employer-label";
import { cn } from "@/lib/utils";
import type {
  CatalogEmployer,
  CatalogProject,
} from "@/features/catalog/catalog.types";
import { SummaryStatsBlock } from "@/features/summary/summary-stats-block";
import {
  isoWeekUtc,
  periodBoundaryBetween,
  projectColorIndex,
  projectRowGradientStyle,
  type PeriodBoundary,
} from "@/features/summary/summary-row-chrome";
import type {
  IntervalListItem,
  IntervalsListResult,
} from "@/features/summary/summary.types";

const PAGE_SIZES = [10, 25, 50, 100] as const;
const FILTER_ALL = "__all__";
const labelClassName = "text-[0.875rem]";
const triggerClassName = "h-11 w-full text-[1rem] md:h-8";
const datePickerClassName = "text-[1rem]";

type PageSize = (typeof PAGE_SIZES)[number];

type Filters = {
  projectId: string;
  employerId: string;
  type: "" | "work" | "pause";
  from: string;
  to: string;
  pageSize: PageSize;
};

const DEFAULT_FILTERS: Filters = {
  projectId: "",
  employerId: "",
  type: "",
  from: "",
  to: "",
  pageSize: 25,
};

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

/** Lokalna data+czas; wołać dopiero po mount (TZ przeglądarki ≠ Node SSR). */
function formatStartDateTime(iso: string, locale: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const date = new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
  const time = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
  return `${date} ${time}`;
}

function StartDateTime({
  iso,
  locale,
}: {
  iso: string;
  locale: string;
}): ReactElement {
  const [label, setLabel] = useState("");
  useEffect(() => {
    setLabel(formatStartDateTime(iso, locale));
  }, [iso, locale]);
  // SSR + pierwszy paint: pusty (stabilny); po mount — lokalna strefa
  return <span>{label}</span>;
}

function buildQuery(filters: Filters, page: number): string {
  const qs = new URLSearchParams();
  if (filters.projectId) qs.set("projectId", filters.projectId);
  if (filters.employerId) qs.set("employerId", filters.employerId);
  if (filters.type) qs.set("type", filters.type);
  // date picker → UTC day bounds (docs: from/to as UTC range)
  if (filters.from) qs.set("from", `${filters.from}T00:00:00.000Z`);
  if (filters.to) qs.set("to", `${filters.to}T23:59:59.999Z`);
  qs.set("page", String(page));
  qs.set("pageSize", String(filters.pageSize));
  return qs.toString();
}

function asFilterValue(id: string): string {
  return id === "" ? FILTER_ALL : id;
}

function fromFilterValue(value: string): string {
  return value === FILTER_ALL ? "" : value;
}

function rowChrome(
  items: IntervalListItem[],
  index: number,
  projectFilterActive: boolean,
): {
  boundary: PeriodBoundary | null;
  style: ReturnType<typeof projectRowGradientStyle>;
  gradientEnabled: boolean;
} {
  const item = items[index]!;
  const newer = items[index - 1];
  const boundary =
    newer == null
      ? null
      : periodBoundaryBetween(
        new Date(newer.startedAt),
        new Date(item.startedAt),
      );
  const gradientEnabled = !projectFilterActive;
  return {
    boundary,
    style: projectRowGradientStyle(item.projectId, gradientEnabled),
    gradientEnabled,
  };
}

export function SummaryPanel({
  initialEmployers,
  initialProjects,
  initialIntervals,
}: {
  initialEmployers: CatalogEmployer[];
  initialProjects: CatalogProject[];
  initialIntervals: IntervalsListResult;
}): ReactElement {
  const locale = useLocale();
  const t = useTranslations("summary");
  const tTracking = useTranslations("tracking");
  const tProjects = useTranslations("projects");
  const tDay = useTranslations("dayFeed");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const [employers] = useState(initialEmployers);
  const [projects] = useState(initialProjects);
  const [result, setResult] = useState(initialIntervals);
  const [filters, setFilters] = useState<Filters>({
    projectId: "",
    employerId: "",
    type: "",
    from: "",
    to: "",
    pageSize: initialIntervals.meta.pageSize,
  });
  const [page, setPage] = useState(initialIntervals.meta.page);
  const [loading, setLoading] = useState(false);
  const [statsRevision, setStatsRevision] = useState(0);
  const loadSeq = useRef(0);

  function confirmDeleteInterval(
    item: IntervalListItem,
    onDeleted: () => void,
  ): void {
    toast(t("deleteIntervalConfirm"), {
      id: `confirm-delete-summary-interval-${item.id}`,
      toasterId: CONFIRM_TOASTER_ID,
      duration: Infinity,
      action: {
        label: tCommon("delete"),
        onClick: () => {
          void (async () => {
            const res = await apiFetch(`/api/intervals/${item.id}`, {
              method: "DELETE",
            });
            if (!res.ok && res.status !== 204) {
              toast.error(
                envelopeToastMessage(
                  tErrors,
                  await res.json().catch(() => null),
                  res.status,
                ),
              );
              return;
            }
            toast.success(t("deleted"));
            onDeleted();
          })();
        },
      },
      cancel: { label: tCommon("cancel"), onClick: () => undefined },
    });
  }

  const load = useCallback(
    async (nextFilters: Filters, nextPage: number): Promise<void> => {
      const seq = ++loadSeq.current;
      setLoading(true);
      try {
        const res = await apiFetch(
          `/api/intervals?${buildQuery(nextFilters, nextPage)}`,
        );
        const body: unknown = await res.json().catch(() => null);
        if (seq !== loadSeq.current) return;
        if (!res.ok) {
          toast.error(envelopeToastMessage(tErrors, body, res.status));
          return;
        }
        setResult(body as IntervalsListResult);
        setPage(nextPage);
      } catch {
        if (seq !== loadSeq.current) return;
        toast.error(t("loadFailed"));
      } finally {
        if (seq === loadSeq.current) setLoading(false);
      }
    },
    [t, tErrors],
  );

  useEffect(() => {
    setResult(initialIntervals);
    setPage(initialIntervals.meta.page);
  }, [initialIntervals]);

  function onFilterChange<K extends keyof Filters>(
    key: K,
    value: Filters[K],
  ): void {
    const next = { ...filters, [key]: value };
    setFilters(next);
    void load(next, 1);
  }

  const totalPages = Math.max(1, result.meta.totalPages);
  const projectItems = [
    { value: FILTER_ALL, label: tCommon("all") },
    ...projects.map((project) => ({
      value: project.id,
      label: project.name,
    })),
  ];
  const employerItems = [
    { value: FILTER_ALL, label: tCommon("all") },
    ...employers.map((employer) => ({
      value: employer.id,
      label: employer.name,
    })),
  ];
  const typeItems = [
    { value: FILTER_ALL, label: tCommon("all") },
    { value: "work", label: tDay("typeWork") },
    { value: "pause", label: tDay("typePause") },
  ];
  const pageSizeItems = PAGE_SIZES.map((size) => ({
    value: String(size),
    label: String(size),
  }));
  const projectFilterActive = filters.projectId !== "";

  function periodLabel(boundary: PeriodBoundary): string {
    if (boundary.kind === "month") {
      const monthLabel = new Intl.DateTimeFormat(locale, {
        month: "long",
        timeZone: "UTC",
      }).format(boundary.at);
      return t("periodMonth", {
        month: monthLabel,
        year: boundary.at.getUTCFullYear(),
      });
    }
    const { week, year } = isoWeekUtc(boundary.at);
    return t("periodWeek", { week, year });
  }

  return (
    <div className="w-full">
      <div className="grid grid-cols-1 gap-3 sm:max-md:grid-cols-2 md:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="summary-project" className={labelClassName}>
            {tTracking("project")}
          </Label>
          <Select
            value={asFilterValue(filters.projectId)}
            onValueChange={(value) => {
              if (typeof value === "string") {
                onFilterChange("projectId", fromFilterValue(value));
              }
            }}
            items={projectItems}
            disabled={loading}
          >
            <SelectTrigger
              id="summary-project"
              data-testid="summary-project"
              className={triggerClassName}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={FILTER_ALL}>{tCommon("all")}</SelectItem>
              {projects.map((project) => (
                <SelectItem key={project.id} value={project.id}>
                  {project.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="summary-employer" className={labelClassName}>
            {tProjects("employer")}
          </Label>
          <Select
            value={asFilterValue(filters.employerId)}
            onValueChange={(value) => {
              if (typeof value === "string") {
                onFilterChange("employerId", fromFilterValue(value));
              }
            }}
            items={employerItems}
            disabled={loading}
          >
            <SelectTrigger
              id="summary-employer"
              data-testid="summary-employer"
              className={triggerClassName}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={FILTER_ALL}>{tCommon("all")}</SelectItem>
              {employers.map((employer) => (
                <SelectItem key={employer.id} value={employer.id}>
                  {employer.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="summary-type" className={labelClassName}>
            {t("type")}
          </Label>
          <Select
            value={asFilterValue(filters.type)}
            onValueChange={(value) => {
              if (typeof value !== "string") return;
              const next = fromFilterValue(value);
              if (next === "" || next === "work" || next === "pause") {
                onFilterChange("type", next);
              }
            }}
            items={typeItems}
            disabled={loading}
          >
            <SelectTrigger
              id="summary-type"
              data-testid="summary-type"
              className={triggerClassName}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={FILTER_ALL}>{tCommon("all")}</SelectItem>
              <SelectItem value="work">{tDay("typeWork")}</SelectItem>
              <SelectItem value="pause">{tDay("typePause")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="summary-from" className={labelClassName}>
            {tDay("from")}
          </Label>
          <DatePicker
            id="summary-from"
            data-testid="summary-from"
            value={filters.from}
            onChange={(next) => onFilterChange("from", next)}
            disabled={loading}
            className={datePickerClassName}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="summary-to" className={labelClassName}>
            {tDay("to")}
          </Label>
          <DatePicker
            id="summary-to"
            data-testid="summary-to"
            value={filters.to}
            onChange={(next) => onFilterChange("to", next)}
            disabled={loading}
            className={datePickerClassName}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="summary-page-size" className={labelClassName}>
            {tCommon("pageSize")}
          </Label>
          <Select
            value={String(filters.pageSize)}
            onValueChange={(value) => {
              if (typeof value !== "string") return;
              const size = Number(value);
              if ((PAGE_SIZES as readonly number[]).includes(size)) {
                onFilterChange("pageSize", size as PageSize);
              }
            }}
            items={pageSizeItems}
            disabled={loading}
          >
            <SelectTrigger
              id="summary-page-size"
              data-testid="summary-page-size"
              className={triggerClassName}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZES.map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="mt-2 flex flex-wrap justify-end gap-2 sm:col-span-full">
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="summary-clear-filters"
            disabled={loading}
            onClick={() => {
              setFilters(DEFAULT_FILTERS);
              void load(DEFAULT_FILTERS, 1);
            }}
          >
            {tCommon("clearFilters")}
          </Button>
        </div>
      </div>

      <SummaryStatsBlock
        filters={{
          projectId: filters.projectId,
          employerId: filters.employerId,
          type: filters.type,
          from: filters.from,
          to: filters.to,
        }}
        revision={statsRevision}
      />

      <ul className="mt-4 flex flex-col gap-2 md:hidden">
        {result.items.length === 0 ? (
          <li className="border-b border-border py-3 text-muted-foreground">
            {t("emptyIntervals")}
          </li>
        ) : (
          result.items.map((item, index) => {
            const { boundary, style } = rowChrome(
              result.items,
              index,
              projectFilterActive,
            );
            return (
              <Fragment key={item.id}>
                {boundary != null ? (
                  <li
                    data-testid="summary-period-sep"
                    className={cn(
                      "list-none border-t px-1 py-2 text-xs tracking-[0.04em]",
                      boundary.kind === "month"
                        ? "border-foreground/40 font-medium text-foreground"
                        : "border-border text-muted-foreground",
                    )}
                  >
                    {periodLabel(boundary)}
                  </li>
                ) : null}
                <li
                  className="rounded-[calc(var(--radius)+2px)] border border-border bg-card px-3 py-3"
                  style={style}
                  data-project-color-index={
                    projectFilterActive
                      ? undefined
                      : String(projectColorIndex(item.projectId))
                  }
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 font-medium wrap-break-word">
                      {item.projectName}
                    </span>
                    <span className="shrink-0 font-heading tabular-nums">
                      {formatDuration(item.durationMs)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {displayEmployerLabel(
                      item.employerName,
                      item.employerIsSystem,
                      tCommon("ownProject"),
                      tCommon("dash"),
                    )}{" "}
                    ·{" "}
                    {item.type === "work"
                      ? tDay("typeWork")
                      : tDay("typePause")}{" "}
                    · <StartDateTime iso={item.startedAt} locale={locale} />
                  </p>
                  {item.endedAt ? (
                    <div className="mt-2 flex justify-end">
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="md:text-[0.875rem]"
                        data-testid={`summary-delete-${item.id}-mobile`}
                        disabled={loading}
                        onClick={() =>
                          confirmDeleteInterval(item, () => {
                            void load(filters, page);
                            setStatsRevision((n) => n + 1);
                          })
                        }
                      >
                        {tCommon("delete")}
                      </Button>
                    </div>
                  ) : null}
                </li>
              </Fragment>
            );
          })
        )}
      </ul>

      <div className="mt-2 hidden md:block">
        <Table data-testid="summary-table">
          <TableHeader>
            <TableRow>
              <TableHead>{tTracking("project")}</TableHead>
              <TableHead>{tProjects("employer")}</TableHead>
              <TableHead>{t("type")}</TableHead>
              <TableHead>{t("colDuration")}</TableHead>
              <TableHead>{t("colStart")}</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-muted-foreground">
                  {t("emptyIntervals")}
                </TableCell>
              </TableRow>
            ) : (
              result.items.flatMap((item, index): ReactElement[] => {
                const { boundary, style, gradientEnabled } = rowChrome(
                  result.items,
                  index,
                  projectFilterActive,
                );
                const rows: ReactElement[] = [];
                if (boundary != null) {
                  rows.push(
                    <TableRow key={`sep-${item.id}`}>
                      <TableCell
                        colSpan={6}
                        data-testid="summary-period-sep"
                        className={cn(
                          "border-t py-2 text-xs tracking-[0.04em]",
                          boundary.kind === "month"
                            ? "border-foreground/40 font-medium text-foreground"
                            : "border-border text-muted-foreground",
                        )}
                      >
                        {periodLabel(boundary)}
                      </TableCell>
                    </TableRow>,
                  );
                }
                rows.push(
                  <TableRow
                    key={item.id}
                    style={style}
                    data-project-color-index={
                      gradientEnabled
                        ? String(projectColorIndex(item.projectId))
                        : undefined
                    }
                  >
                    <TableCell>{item.projectName}</TableCell>
                    <TableCell>
                      {displayEmployerLabel(
                        item.employerName,
                        item.employerIsSystem,
                        tCommon("ownProject"),
                        tCommon("dash"),
                      )}
                    </TableCell>
                    <TableCell>
                      {item.type === "work"
                        ? tDay("typeWork")
                        : tDay("typePause")}
                    </TableCell>
                    <TableCell>{formatDuration(item.durationMs)}</TableCell>
                    <TableCell>
                      <StartDateTime iso={item.startedAt} locale={locale} />
                    </TableCell>
                    <TableCell className="text-right">
                      {item.endedAt ? (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="md:text-[0.875rem]"
                          data-testid={`summary-delete-${item.id}-desktop`}
                          disabled={loading}
                          onClick={() =>
                            confirmDeleteInterval(item, () => {
                              void load(filters, page);
                              setStatsRevision((n) => n + 1);
                            })
                          }
                        >
                          {tCommon("delete")}
                        </Button>
                      ) : null}
                    </TableCell>
                  </TableRow>,
                );
                return rows;
              })
            )}
          </TableBody>
        </Table>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          className="h-11 md:h-8"
          disabled={loading || page <= 1}
          onClick={() => void load(filters, page - 1)}
        >
          {tCommon("prevPage")}
        </Button>
        <span className="text-muted-foreground">
          {tCommon("pageOf", { page, total: totalPages })}
        </span>
        <Button
          type="button"
          variant="ghost"
          className="h-11 md:h-8"
          disabled={loading || page >= totalPages}
          onClick={() => void load(filters, page + 1)}
        >
          {tCommon("nextPage")}
        </Button>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const raw = new FormData(e.currentTarget).get("page");
            const n = typeof raw === "string" ? Number.parseInt(raw, 10) : NaN;
            if (!Number.isFinite(n) || n < 1 || n > totalPages) {
              toast.error(tCommon("invalidPage"));
              return;
            }
            void load(filters, n);
          }}
        >
          <Label htmlFor="summary-jump-page" className="sr-only">
            {tCommon("pageJump")}
          </Label>
          <input
            id="summary-jump-page"
            name="page"
            type="number"
            min={1}
            max={totalPages}
            defaultValue={page}
            key={page}
            className="h-8 w-16 border border-border bg-background px-2 text-sm tabular-nums"
            data-testid="summary-jump-page"
            disabled={loading || totalPages <= 1}
          />
          <Button
            type="submit"
            variant="outline"
            size="sm"
            data-testid="summary-jump-submit"
            disabled={loading || totalPages <= 1}
          >
            {tCommon("pageJump")}
          </Button>
        </form>
      </div>
    </div>
  );
}
