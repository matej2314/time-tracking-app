"use client";

import { useState, type ReactElement } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type {
  CatalogEmployer,
  CatalogProject,
} from "@/features/catalog/catalog.types";

type Filters = {
  projectId: string;
  employerId: string;
  from: string;
  to: string;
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

function buildQuery(filters: Filters): string {
  const qs = new URLSearchParams();
  if (filters.projectId) qs.set("projectId", filters.projectId);
  if (filters.employerId) qs.set("employerId", filters.employerId);
  if (filters.from) qs.set("from", `${filters.from}T00:00:00.000Z`);
  if (filters.to) qs.set("to", `${filters.to}T23:59:59.999Z`);
  return qs.toString();
}

function downloadFileName(
  projectId: string,
  projects: CatalogProject[],
): string {
  const project = projects.find((p) => p.id === projectId);
  const raw = project?.name.trim() || "intervals-export";
  const safe = raw.replace(/[\\/:*?"<>|]+/g, "_").replace(/\s+/g, " ").trim();
  return `${safe || "intervals-export"}.xlsx`;
}

const selectClassName =
  "h-11 w-full min-w-0 rounded-[var(--radius)] border border-border bg-card px-3.5 text-base text-foreground disabled:opacity-50 md:h-auto md:py-2.5 md:text-[0.95rem]";

export function ExportPanel({
  initialEmployers,
  initialProjects,
}: {
  initialEmployers: CatalogEmployer[];
  initialProjects: CatalogProject[];
}): ReactElement {
  const [employers] = useState(initialEmployers);
  const [projects] = useState(initialProjects);
  const [filters, setFilters] = useState<Filters>({
    projectId: "",
    employerId: "",
    from: "",
    to: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function download(): Promise<void> {
    setLoading(true);
    setError(null);
    try {
      const qs = buildQuery(filters);
      const res = await fetch(qs ? `/api/export?${qs}` : "/api/export");
      if (!res.ok) {
        const body: unknown = await res.json().catch(() => null);
        setError(errorMessage(body, res.status));
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = downloadFileName(filters.projectId, projects);
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Nie udało się pobrać eksportu");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">
        Export
      </h1>
      <p className="mt-1 text-muted-foreground">
        Ręczny eksport intervali do `.xlsx` (filtry łączone; nie Sheets).
      </p>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:max-md:grid-cols-2 md:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
        <div className="flex min-w-0 flex-col gap-1.5 text-[0.95rem]">
          <Label htmlFor="export-project">Projekt</Label>
          <select
            id="export-project"
            data-testid="export-project"
            className={selectClassName}
            value={filters.projectId}
            onChange={(ev) =>
              setFilters((f) => ({ ...f, projectId: ev.target.value }))
            }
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
          <Label htmlFor="export-employer">Pracodawca</Label>
          <select
            id="export-employer"
            data-testid="export-employer"
            className={selectClassName}
            value={filters.employerId}
            onChange={(ev) =>
              setFilters((f) => ({ ...f, employerId: ev.target.value }))
            }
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
          <Label htmlFor="export-from">Od</Label>
          <Input
            id="export-from"
            data-testid="export-from"
            type="date"
            className="h-11 md:h-8"
            value={filters.from}
            onChange={(ev) =>
              setFilters((f) => ({ ...f, from: ev.target.value }))
            }
            disabled={loading}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5 text-[0.95rem]">
          <Label htmlFor="export-to">Do</Label>
          <Input
            id="export-to"
            data-testid="export-to"
            type="date"
            className="h-11 md:h-8"
            value={filters.to}
            onChange={(ev) =>
              setFilters((f) => ({ ...f, to: ev.target.value }))
            }
            disabled={loading}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          type="button"
          data-testid="export-download"
          disabled={loading}
          onClick={() => void download()}
        >
          {loading ? "Generowanie…" : "Pobierz .xlsx"}
        </Button>
        {error ? (
          <p className="text-[0.95rem] text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
