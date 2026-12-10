"use client";

import { useState, type ReactElement } from "react";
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
import { apiFetch } from "@/lib/api-fetch";
import type {
  CatalogEmployer,
  CatalogProject,
} from "@/features/catalog/catalog.types";

const FILTER_ALL = "__all__";
const labelClassName = "text-[0.875rem]";
const triggerClassName = "h-11 w-full text-[1rem] md:h-8";
const datePickerClassName = "text-[1rem]";

function asFilterValue(id: string): string {
  return id === "" ? FILTER_ALL : id;
}

function fromFilterValue(value: string): string {
  return value === FILTER_ALL ? "" : value;
}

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
  const [loading, setLoading] = useState(false);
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

  async function download(): Promise<void> {
    setLoading(true);
    try {
      const qs = buildQuery(filters);
      const res = await apiFetch(qs ? `/api/export?${qs}` : "/api/export");
      if (!res.ok) {
        const body: unknown = await res.json().catch(() => null);
        toast.error(errorMessage(body, res.status));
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
      toast.error("Nie udało się pobrać eksportu");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">
        Eksport
      </h1>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:max-md:grid-cols-2 md:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="export-project" className={labelClassName}>
            Projekt
          </Label>
          <Select
            value={asFilterValue(filters.projectId)}
            onValueChange={(value) => {
              if (typeof value === "string") {
                setFilters((f) => ({
                  ...f,
                  projectId: fromFilterValue(value),
                }));
              }
            }}
            items={projectItems}
            disabled={loading}
          >
            <SelectTrigger
              id="export-project"
              data-testid="export-project"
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
          <Label htmlFor="export-employer" className={labelClassName}>
            Pracodawca
          </Label>
          <Select
            value={asFilterValue(filters.employerId)}
            onValueChange={(value) => {
              if (typeof value === "string") {
                setFilters((f) => ({
                  ...f,
                  employerId: fromFilterValue(value),
                }));
              }
            }}
            items={employerItems}
            disabled={loading}
          >
            <SelectTrigger
              id="export-employer"
              data-testid="export-employer"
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
          <Label htmlFor="export-from" className={labelClassName}>
            Od
          </Label>
          <DatePicker
            id="export-from"
            data-testid="export-from"
            value={filters.from}
            onChange={(next) =>
              setFilters((f) => ({ ...f, from: next }))
            }
            disabled={loading}
            className={datePickerClassName}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="export-to" className={labelClassName}>
            Do
          </Label>
          <DatePicker
            id="export-to"
            data-testid="export-to"
            value={filters.to}
            onChange={(next) =>
              setFilters((f) => ({ ...f, to: next }))
            }
            disabled={loading}
            className={datePickerClassName}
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
      </div>
    </div>
  );
}
