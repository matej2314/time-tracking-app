"use client";

import {
  useState,
  type FormEvent,
  type ReactElement,
} from "react";
import { useRouter } from "next/navigation";

type Employer = { id: string; name: string };
type Project = {
  id: string;
  name: string;
  stack: string | null;
  employerId: string;
  employerName: string;
};

export function CatalogPanel({
  initialEmployers,
  initialProjects,
}: {
  initialEmployers: Employer[];
  initialProjects: Project[];
}): ReactElement {
  const router = useRouter();
  const [employers, setEmployers] = useState(initialEmployers);
  const [projects, setProjects] = useState(initialProjects);
  const [employerName, setEmployerName] = useState("");
  const [projectName, setProjectName] = useState("");
  const [employerId, setEmployerId] = useState(
    initialEmployers[0]?.id ?? "",
  );
  const [stack, setStack] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function refresh(): Promise<void> {
    const [empRes, projRes] = await Promise.all([
      fetch("/api/employers"),
      fetch("/api/projects"),
    ]);
    if (empRes.ok) {
      setEmployers((await empRes.json()) as Employer[]);
    }
    if (projRes.ok) {
      const list = (await projRes.json()) as Project[];
      setProjects(list);
      router.refresh();
    }
  }

  async function createEmployer(e: FormEvent): Promise<void> {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/employers", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: employerName }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as {
        message?: string;
      } | null;
      setError(body?.message ?? `Błąd ${res.status}`);
      return;
    }
    setEmployerName("");
    await refresh();
  }

  async function createProject(e: FormEvent): Promise<void> {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: projectName,
        employerId,
        ...(stack ? { stack } : {}),
      }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as {
        message?: string;
      } | null;
      setError(body?.message ?? `Błąd ${res.status}`);
      return;
    }
    setProjectName("");
    setStack("");
    await refresh();
  }

  async function deleteEmployer(id: string, name: string): Promise<void> {
    if (!window.confirm(`Usunąć pracodawcę „${name}”?`)) return;
    setError(null);
    const res = await fetch(`/api/employers/${id}`, { method: "DELETE" });
    if (!res.ok && res.status !== 204) {
      const body = (await res.json().catch(() => null)) as {
        message?: string;
      } | null;
      setError(body?.message ?? `Błąd ${res.status}`);
      return;
    }
    await refresh();
  }

  async function deleteProject(id: string, name: string): Promise<void> {
    if (!window.confirm(`Usunąć projekt „${name}”?`)) return;
    setError(null);
    const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
    if (!res.ok && res.status !== 204) {
      const body = (await res.json().catch(() => null)) as {
        message?: string;
      } | null;
      setError(body?.message ?? `Błąd ${res.status}`);
      return;
    }
    await refresh();
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Pracodawcy</h2>
        <ul className="flex flex-col gap-1 text-sm">
          {employers.map((e) => (
            <li
              key={e.id}
              className="flex items-center justify-between gap-2 border-b border-neutral-200 py-1"
            >
              <span>{e.name}</span>
              <button
                type="button"
                className="text-red-700 underline"
                onClick={() => void deleteEmployer(e.id, e.name)}
              >
                Usuń
              </button>
            </li>
          ))}
        </ul>
        <form className="flex gap-2" onSubmit={(e) => void createEmployer(e)}>
          <input
            className="flex-1 rounded border border-neutral-300 px-2 py-1 text-sm"
            placeholder="Nazwa (np. self)"
            value={employerName}
            onChange={(ev) => setEmployerName(ev.target.value)}
            required
          />
          <button
            type="submit"
            className="rounded bg-neutral-900 px-3 py-1 text-sm text-white"
          >
            Dodaj
          </button>
        </form>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Projekty</h2>
        <ul className="flex flex-col gap-1 text-sm">
          {projects.map((p) => (
            <li
              key={p.id}
              className="flex items-center justify-between gap-2 border-b border-neutral-200 py-1"
            >
              <span>
                {p.name}{" "}
                <span className="text-neutral-500">({p.employerName})</span>
              </span>
              <button
                type="button"
                className="text-red-700 underline"
                onClick={() => void deleteProject(p.id, p.name)}
              >
                Usuń
              </button>
            </li>
          ))}
        </ul>
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => void createProject(e)}
        >
          <input
            className="rounded border border-neutral-300 px-2 py-1 text-sm"
            placeholder="Nazwa projektu"
            value={projectName}
            onChange={(ev) => setProjectName(ev.target.value)}
            required
          />
          <select
            className="rounded border border-neutral-300 px-2 py-1 text-sm"
            value={employerId}
            onChange={(ev) => setEmployerId(ev.target.value)}
            required
          >
            {employers.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
          <input
            className="rounded border border-neutral-300 px-2 py-1 text-sm"
            placeholder="Stack (opcjonalnie)"
            value={stack}
            onChange={(ev) => setStack(ev.target.value)}
          />
          <button
            type="submit"
            className="rounded bg-neutral-900 px-3 py-1 text-sm text-white disabled:opacity-40"
            disabled={!employerId}
          >
            Dodaj projekt
          </button>
        </form>
      </section>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
