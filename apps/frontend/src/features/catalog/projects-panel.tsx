"use client";

import {
  useEffect,
  useState,
  type FormEvent,
  type ReactElement,
} from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type {
  CatalogEmployer,
  CatalogProject,
} from "@/features/catalog/catalog.types";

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

export function ProjectsPanel({
  initialEmployers,
  initialProjects,
}: {
  initialEmployers: CatalogEmployer[];
  initialProjects: CatalogProject[];
}): ReactElement {
  const router = useRouter();
  const [employers, setEmployers] = useState(initialEmployers);
  const [projects, setProjects] = useState(initialProjects);
  const [name, setName] = useState("");
  const [employerId, setEmployerId] = useState(
    initialEmployers[0]?.id ?? "",
  );
  const [stack, setStack] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setEmployers(initialEmployers);
    if (
      initialEmployers.length > 0 &&
      !initialEmployers.some((e) => e.id === employerId)
    ) {
      setEmployerId(initialEmployers[0]?.id ?? "");
    }
  }, [initialEmployers, employerId]);

  useEffect(() => {
    setProjects(initialProjects);
  }, [initialProjects]);

  async function refresh(): Promise<void> {
    const [empRes, projRes] = await Promise.all([
      fetch("/api/employers"),
      fetch("/api/projects"),
    ]);
    if (empRes.ok) {
      const list = (await empRes.json()) as CatalogEmployer[];
      setEmployers(list);
      if (list.length > 0 && !list.some((e) => e.id === employerId)) {
        setEmployerId(list[0]?.id ?? "");
      }
    }
    if (projRes.ok) {
      setProjects((await projRes.json()) as CatalogProject[]);
      router.refresh();
    }
  }

  async function createProject(e: FormEvent): Promise<void> {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name,
        employerId,
        ...(stack ? { stack } : {}),
      }),
    });
    if (!res.ok) {
      setError(errorMessage(await res.json().catch(() => null), res.status));
      return;
    }
    setName("");
    setStack("");
    await refresh();
  }

  async function deleteProject(id: string, projectName: string): Promise<void> {
    if (!window.confirm(`Usunąć projekt „${projectName}”?`)) return;
    setError(null);
    const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
    if (!res.ok && res.status !== 204) {
      setError(errorMessage(await res.json().catch(() => null), res.status));
      return;
    }
    await refresh();
  }

  return (
    <div className="w-full">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight">
        Projects
      </h1>
      <p className="mt-1 text-muted-foreground">CRUD projektów przez BFF.</p>

      <ul className="mt-4">
        {projects.map((project) => (
          <li
            key={project.id}
            className="flex items-center justify-between gap-3 border-b border-border py-3"
          >
            <span>
              {project.name}{" "}
              <span className="text-muted-foreground">
                ({project.employerName})
              </span>
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void deleteProject(project.id, project.name)}
            >
              Usuń
            </Button>
          </li>
        ))}
        {projects.length === 0 ? (
          <li className="border-b border-border py-3 text-muted-foreground">
            Brak projektów
          </li>
        ) : null}
      </ul>

      <form
        className="mt-4 flex flex-col gap-3"
        onSubmit={(e) => void createProject(e)}
      >
        <div className="flex flex-col gap-1.5 text-[0.95rem]">
          <Label htmlFor="project-name">Nazwa projektu</Label>
          <Input
            id="project-name"
            placeholder="Nazwa"
            value={name}
            onChange={(ev) => setName(ev.target.value)}
            required
          />
        </div>
        <div className="flex flex-col gap-1.5 text-[0.95rem]">
          <Label htmlFor="project-employer">Pracodawca</Label>
          <select
            id="project-employer"
            className="rounded-[var(--radius)] border border-border bg-card px-3.5 py-2.5 text-foreground disabled:opacity-50"
            value={employerId}
            onChange={(ev) => setEmployerId(ev.target.value)}
            required
            disabled={employers.length === 0}
          >
            {employers.length === 0 ? (
              <option value="">Brak pracodawców</option>
            ) : null}
            {employers.map((employer) => (
              <option key={employer.id} value={employer.id}>
                {employer.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5 text-[0.95rem]">
          <Label htmlFor="project-stack">Stack (opcjonalnie)</Label>
          <Input
            id="project-stack"
            placeholder="Nest / Next"
            value={stack}
            onChange={(ev) => setStack(ev.target.value)}
          />
        </div>
        <Button
          type="submit"
          className="self-start rounded-full"
          disabled={!employerId}
        >
          Dodaj projekt
        </Button>
      </form>

      {error ? (
        <p className="mt-3 text-[0.9rem] text-destructive">{error}</p>
      ) : null}
    </div>
  );
}
