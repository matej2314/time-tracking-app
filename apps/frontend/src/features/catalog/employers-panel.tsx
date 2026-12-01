"use client";

import {
  useState,
  type FormEvent,
  type ReactElement,
} from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CatalogEmployer } from "@/features/catalog/catalog.types";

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

export function EmployersPanel({
  initialEmployers,
}: {
  initialEmployers: CatalogEmployer[];
}): ReactElement {
  const router = useRouter();
  const [employers, setEmployers] = useState(initialEmployers);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function refresh(): Promise<void> {
    const res = await fetch("/api/employers");
    if (res.ok) {
      setEmployers((await res.json()) as CatalogEmployer[]);
      router.refresh();
    }
  }

  async function createEmployer(e: FormEvent): Promise<void> {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/employers", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (!res.ok) {
      setError(errorMessage(await res.json().catch(() => null), res.status));
      return;
    }
    setName("");
    await refresh();
  }

  async function deleteEmployer(id: string, employerName: string): Promise<void> {
    if (!window.confirm(`Usunąć pracodawcę „${employerName}”?`)) return;
    setError(null);
    const res = await fetch(`/api/employers/${id}`, { method: "DELETE" });
    if (!res.ok && res.status !== 204) {
      setError(errorMessage(await res.json().catch(() => null), res.status));
      return;
    }
    await refresh();
  }

  return (
    <div className="w-full">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight">
        Employers
      </h1>
      <p className="mt-1 text-muted-foreground">CRUD pracodawców przez BFF.</p>

      <ul className="mt-4">
        {employers.map((employer) => (
          <li
            key={employer.id}
            className="flex items-center justify-between gap-3 border-b border-border py-3"
          >
            <span>{employer.name}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void deleteEmployer(employer.id, employer.name)}
            >
              Usuń
            </Button>
          </li>
        ))}
        {employers.length === 0 ? (
          <li className="border-b border-border py-3 text-muted-foreground">
            Brak pracodawców
          </li>
        ) : null}
      </ul>

      <form
        className="mt-4 flex flex-wrap items-end gap-2"
        onSubmit={(e) => void createEmployer(e)}
      >
        <div className="flex min-w-[12rem] flex-1 flex-col gap-1.5">
          <Label htmlFor="employer-name">Nazwa</Label>
          <Input
            id="employer-name"
            placeholder="np. self"
            value={name}
            onChange={(ev) => setName(ev.target.value)}
            required
          />
        </div>
        <Button type="submit" className="rounded-full">
          Dodaj
        </Button>
      </form>

      {error ? (
        <p className="mt-3 text-[0.9rem] text-destructive">{error}</p>
      ) : null}
    </div>
  );
}
