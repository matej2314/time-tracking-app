"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactElement,
} from "react";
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
import type {
  CatalogEmployer,
  CatalogProject,
} from "@/features/catalog/catalog.types";
import { SummaryStatsBlock } from "@/features/summary/summary-stats-block";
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

function errorMessage(body: unknown, status: number): string {
  if (
    body != null &&
    typeof body === "object" &&
    "message" in body &&
    typeof (body as { message: unknown }).message === "string"
  ) {
    return (body as { message: string }).message;
  }
  return `Błąd ${status}`;
}

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

function formatStartDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const date = d.toISOString().slice(0, 10);
  const time = d.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${date} ${time}`;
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

function confirmDeleteInterval(
  item: IntervalListItem,
  onDeleted: () => void,
): void {
  toast(`Czy na pewno chcesz usunąć ten interwał?`, {
    id: `confirm-delete-summary-interval-${item.id}`,
    toasterId: CONFIRM_TOASTER_ID,
    duration: Infinity,
    action: {
      label: "Usuń",
      onClick: () => {
        void (async () => {
          const res = await apiFetch(`/api/intervals/${item.id}`, {
            method: "DELETE",
          });
          if (!res.ok && res.status !== 204) {
            toast.error(
              errorMessage(await res.json().catch(() => null), res.status),
            );
            return;
          }
          toast.success("Usunięto interwał.");
          onDeleted();
        })();
      },
    },
    cancel: { label: "Anuluj", onClick: () => undefined },
  });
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
          toast.error(errorMessage(body, res.status));
          return;
        }
        setResult(body as IntervalsListResult);
        setPage(nextPage);
      } catch {
        if (seq !== loadSeq.current) return;
        toast.error("Nie udało się pobrać intervali");
      } finally {
        if (seq === loadSeq.current) setLoading(false);
      }
    },
    [],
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
    { value: FILTER_ALL, label: "Wszystkie" },
    ...projects.map((project) => ({
      value: project.id,
      label: project.name,
    })),
  ];
  const employerItems = [
    { value: FILTER_ALL, label: "Wszystkie" },
    ...employers.map((employer) => ({
      value: employer.id,
      label: employer.name,
    })),
  ];
  const typeItems = [
    { value: FILTER_ALL, label: "wszystkie" },
    { value: "work", label: "work" },
    { value: "pause", label: "pause" },
  ];
  const pageSizeItems = PAGE_SIZES.map((size) => ({
    value: String(size),
    label: String(size),
  }));

  return (
    <div className="w-full">
      <div className="grid grid-cols-1 gap-3 sm:max-md:grid-cols-2 md:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="summary-project" className={labelClassName}>
            Projekt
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
              <SelectItem value={FILTER_ALL}>Wszystkie</SelectItem>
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
            Pracodawca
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
              <SelectItem value={FILTER_ALL}>Wszystkie</SelectItem>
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
            Typ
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
              <SelectItem value={FILTER_ALL}>wszystkie</SelectItem>
              <SelectItem value="work">work</SelectItem>
              <SelectItem value="pause">pause</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="summary-from" className={labelClassName}>
            Od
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
            Do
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
            pageSize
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
            Wyczyść filtry
          </Button>
        </div>
      </div>

      <SummaryStatsBlock revision={statsRevision} />

      <ul className="mt-4 flex flex-col gap-2 md:hidden">
        {result.items.length === 0 ? (
          <li className="border-b border-border py-3 text-muted-foreground">
            Brak intervali
          </li>
        ) : (
          result.items.map((item) => (
            <li
              key={item.id}
              className="rounded-[calc(var(--radius)+2px)] border border-border bg-card px-3 py-3"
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
                {item.employerName === "" ? "—" : item.employerName} ·{" "}
                {item.type} · {formatStartDateTime(item.startedAt)}
              </p>
              {item.endedAt ? (
                <div className="mt-2">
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
                    Usuń
                  </Button>
                </div>
              ) : null}
            </li>
          ))
        )}
      </ul>

      <div className="mt-2 hidden md:block">
        <Table data-testid="summary-table">
          <TableHeader>
            <TableRow>
              <TableHead>Projekt</TableHead>
              <TableHead>Pracodawca</TableHead>
              <TableHead>Typ</TableHead>
              <TableHead>Czas</TableHead>
              <TableHead>Start</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-muted-foreground">
                  Brak intervali
                </TableCell>
              </TableRow>
            ) : (
              result.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.projectName}</TableCell>
                  <TableCell>
                    {item.employerName === "" ? "—" : item.employerName}
                  </TableCell>
                  <TableCell>{item.type}</TableCell>
                  <TableCell>{formatDuration(item.durationMs)}</TableCell>
                  <TableCell>{formatStartDateTime(item.startedAt)}</TableCell>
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
                        Usuń
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))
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
          Poprzednia
        </Button>
        <span className="text-muted-foreground">
          Strona {page} / {totalPages}
        </span>
        <Button
          type="button"
          variant="ghost"
          className="h-11 md:h-8"
          disabled={loading || page >= totalPages}
          onClick={() => void load(filters, page + 1)}
        >
          Następna
        </Button>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const raw = new FormData(e.currentTarget).get("page");
            const n = typeof raw === "string" ? Number.parseInt(raw, 10) : NaN;
            if (!Number.isFinite(n) || n < 1 || n > totalPages) {
              toast.error("Nieprawidłowy numer strony");
              return;
            }
            void load(filters, n);
          }}
        >
          <Label htmlFor="summary-jump-page" className="sr-only">
            Skocz do strony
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
            Skocz do strony
          </Button>
        </form>
      </div>
    </div>
  );
}
