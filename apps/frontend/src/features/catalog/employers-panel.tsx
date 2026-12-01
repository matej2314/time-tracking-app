"use client";

import {
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
} from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CatalogEmployer } from "@/features/catalog/catalog.types";

const SUCCESS_CLOSE_MS = 600;

type FormFeedback =
  | { readonly kind: "error"; readonly text: string }
  | { readonly kind: "success"; readonly text: string };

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
  const [feedback, setFeedback] = useState<FormFeedback | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const closeGenerationRef = useRef(0);

  function resetForm(): void {
    setName("");
    setFeedback(null);
  }

  function handleOpenChange(next: boolean): void {
    setOpen(next);
    if (!next) {
      closeGenerationRef.current += 1;
      resetForm();
    }
  }

  async function refresh(): Promise<void> {
    const res = await fetch("/api/employers");
    if (res.ok) {
      setEmployers((await res.json()) as CatalogEmployer[]);
      router.refresh();
    }
  }

  async function createEmployer(e: FormEvent): Promise<void> {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    const closeGen = closeGenerationRef.current;
    try {
      const res = await fetch("/api/employers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (closeGen !== closeGenerationRef.current) {
        return;
      }
      if (!res.ok) {
        setFeedback({
          kind: "error",
          text: errorMessage(await res.json().catch(() => null), res.status),
        });
        return;
      }
      setFeedback({ kind: "success", text: "Dodano pracodawcę." });
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, SUCCESS_CLOSE_MS);
      });
      if (closeGen !== closeGenerationRef.current) {
        await refresh();
        return;
      }
      handleOpenChange(false);
      await refresh();
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteEmployer(id: string, employerName: string): Promise<void> {
    if (!window.confirm(`Usunąć pracodawcę „${employerName}”?`)) return;
    setListError(null);
    const res = await fetch(`/api/employers/${id}`, { method: "DELETE" });
    if (!res.ok && res.status !== 204) {
      setListError(errorMessage(await res.json().catch(() => null), res.status));
      return;
    }
    await refresh();
  }

  return (
    <div className="w-full">
      <h1 className="font-(family-name:--font-display) text-3xl font-semibold tracking-tight">
        Employers
      </h1>
      <p className="mt-1 text-muted-foreground">CRUD pracodawców przez BFF.</p>

      <div className="mt-4 flex justify-end">
        <Button
          type="button"
          className="h-11 rounded-full md:h-8"
          onClick={() => handleOpenChange(!open)}
        >
          Dodaj
        </Button>
      </div>

      <ul className="mt-4">
        {employers.map((employer) => (
          <li
            key={employer.id}
            className="flex items-center justify-between gap-3 border-b border-border py-3"
          >
            <span className="min-w-0 flex-1 wrap-break-word">{employer.name}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-11 shrink-0 md:h-7"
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

      {listError ? (
        <p className="mt-3 text-[0.9rem] text-destructive">{listError}</p>
      ) : null}

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nowy pracodawca</DialogTitle>
          </DialogHeader>
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => void createEmployer(e)}
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="employer-name">Nazwa</Label>
              <Input
                id="employer-name"
                placeholder="np. self"
                value={name}
                onChange={(ev) => setName(ev.target.value)}
                required
                disabled={submitting}
              />
              {feedback ? (
                <p
                  className={
                    feedback.kind === "error"
                      ? "text-[0.9rem] text-destructive"
                      : "text-[0.9rem] text-muted-foreground"
                  }
                >
                  {feedback.text}
                </p>
              ) : null}
            </div>
            <DialogFooter>
              <Button
                type="submit"
                className="h-11 rounded-full md:h-8"
                disabled={submitting}
              >
                Zapisz
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
