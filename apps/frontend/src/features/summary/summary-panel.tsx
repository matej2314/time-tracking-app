"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactElement,
} from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  CatalogEmployer,
  CatalogProject,
} from "@/features/catalog/catalog.types";
import type { IntervalsListResult } from "@/features/summary/summary.types";

const PAGE_SIZES = [10, 25, 50, 100] as const;

type PageSize = (typeof PAGE_SIZES)[number];

type Filters = {
  projectId: string;
  employerId: string;
  type: "" | "work" | "pause";
  from: string;
  to: string;
  pageSize: PageSize;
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

const selectClassName =
  "h-11 w-full min-w-0 rounded-[var(--radius)] border border-border bg-card px-3.5 text-base text-foreground disabled:opacity-50 md:h-auto md:py-2.5 md:text-[0.95rem]";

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
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const loadSeq = useRef(0);

  const load = useCallback(
    async (nextFilters: Filters, nextPage: number): Promise<void> => {
      const seq = ++loadSeq.current;
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/intervals?${buildQuery(nextFilters, nextPage)}`,
        );
        const body: unknown = await res.json().catch(() => null);
        if (seq !== loadSeq.current) return;
        if (!res.ok) {
          setError(errorMessage(body, res.status));
          return;
        }
        setResult(body as IntervalsListResult);
        setPage(nextPage);
      } catch {
        if (seq !== loadSeq.current) return;
        setError("Nie udało się pobrać intervali");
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

  return (
    <div className="w-full">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">
        Summary
      </h1>
      <p className="mt-1 text-muted-foreground">
        GET /intervals — filtry + paginacja (nie Sheets).
      </p>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:max-md:grid-cols-2 md:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
        <div className="flex min-w-0 flex-col gap-1.5 text-[0.95rem]">
          <Label htmlFor="summary-project">Projekt</Label>
          <select
            id="summary-project"
            data-testid="summary-project"
            className={selectClassName}
            value={filters.projectId}
            onChange={(ev) => onFilterChange("projectId", ev.target.value)}
            disabled={loading}
          >
            <option value="">Wszystkie</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5 text-[0.95rem]">
          <Label htmlFor="summary-employer">Pracodawca</Label>
          <select
            id="summary-employer"
            data-testid="summary-employer"
            className={selectClassName}
            value={filters.employerId}
            onChange={(ev) => onFilterChange("employerId", ev.target.value)}
            disabled={loading}
          >
            <option value="">Wszystkie</option>
            {employers.map((employer) => (
              <option key={employer.id} value={employer.id}>
                {employer.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5 text-[0.95rem]">
          <Label htmlFor="summary-type">Typ</Label>
          <select
            id="summary-type"
            data-testid="summary-type"
            className={selectClassName}
            value={filters.type}
            onChange={(ev) =>
              onFilterChange("type", ev.target.value as Filters["type"])
            }
            disabled={loading}
          >
            <option value="">wszystkie</option>
            <option value="work">work</option>
            <option value="pause">pause</option>
          </select>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5 text-[0.95rem]">
          <Label htmlFor="summary-from">Od</Label>
          <Input
            id="summary-from"
            data-testid="summary-from"
            type="date"
            className="h-11 md:h-8"
            value={filters.from}
            onChange={(ev) => onFilterChange("from", ev.target.value)}
            disabled={loading}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5 text-[0.95rem]">
          <Label htmlFor="summary-to">Do</Label>
          <Input
            id="summary-to"
            data-testid="summary-to"
            type="date"
            className="h-11 md:h-8"
            value={filters.to}
            onChange={(ev) => onFilterChange("to", ev.target.value)}
            disabled={loading}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5 text-[0.95rem]">
          <Label htmlFor="summary-page-size">pageSize</Label>
          <select
            id="summary-page-size"
            data-testid="summary-page-size"
            className={selectClassName}
            value={filters.pageSize}
            onChange={(ev) =>
              onFilterChange(
                "pageSize",
                Number(ev.target.value) as PageSize,
              )
            }
            disabled={loading}
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>
      </div>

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
                {item.employerName} · {item.type} ·{" "}
                {formatStartDateTime(item.startedAt)}
              </p>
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
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-muted-foreground">
                  Brak intervali
                </TableCell>
              </TableRow>
            ) : (
              result.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.projectName}</TableCell>
                  <TableCell>{item.employerName}</TableCell>
                  <TableCell>{item.type}</TableCell>
                  <TableCell>{formatDuration(item.durationMs)}</TableCell>
                  <TableCell>{formatStartDateTime(item.startedAt)}</TableCell>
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
      </div>

      {error ? (
        <p className="mt-3 text-[0.9rem] text-destructive">{error}</p>
      ) : null}
    </div>
  );
}
