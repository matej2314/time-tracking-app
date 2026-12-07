"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
} from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CONFIRM_TOASTER_ID } from "@/components/ui/sonner";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  CatalogEmployer,
  CatalogProject,
} from "@/features/catalog/catalog.types";

const SUCCESS_CLOSE_MS = 600;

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
  const [githubUrl, setGithubUrl] = useState("");
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const closeGenerationRef = useRef(0);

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

  function resetForm(): void {
    setName("");
    setStack("");
    setGithubUrl("");
    setEmployerId(employers[0]?.id ?? "");
  }

  function handleOpenChange(next: boolean): void {
    setOpen(next);
    if (!next) {
      closeGenerationRef.current += 1;
      resetForm();
    }
  }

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
    setSubmitting(true);
    const closeGen = closeGenerationRef.current;
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name,
          employerId,
          ...(stack ? { stack } : {}),
          ...(githubUrl ? { githubUrl } : {}),
        }),
      });
      if (closeGen !== closeGenerationRef.current) {
        return;
      }
      if (!res.ok) {
        toast.error(
          errorMessage(await res.json().catch(() => null), res.status),
        );
        return;
      }
      toast.success("Dodano projekt.");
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

  function deleteProject(id: string, projectName: string): void {
    toast(`Usunąć projekt „${projectName}”?`, {
      id: "confirm-delete-project",
      toasterId: CONFIRM_TOASTER_ID,
      duration: Infinity,
      action: {
        label: "Usuń",
        onClick: () => {
          void (async () => {
            const res = await fetch(`/api/projects/${id}`, {
              method: "DELETE",
            });
            if (!res.ok && res.status !== 204) {
              toast.error(
                errorMessage(await res.json().catch(() => null), res.status),
              );
              return;
            }
            await refresh();
          })();
        },
      },
      cancel: {
        label: "Anuluj",
        onClick: () => undefined,
      },
    });
  }

  return (
    <div className="w-full">
      <h1 className="font-(family-name:--font-display) text-3xl font-semibold tracking-tight">
        Projects
      </h1>
      <div className="mt-4 flex justify-end">
        <Button
          type="button"
          data-testid="project-add"
          className="h-11 rounded-full md:h-8"
          onClick={() => handleOpenChange(!open)}
        >
          Dodaj
        </Button>
      </div>

      <ul className="mt-4" data-testid="project-list">
        {projects.map((project) => (
          <li
            key={project.id}
            data-testid={`project-item-${project.id}`}
            className="flex items-center justify-between gap-3 border-b border-border py-3"
          >
            <span className="min-w-0 flex-1 wrap-break-word">
              {project.name}{" "}
              <span className="text-muted-foreground">
                ({project.employerName})
              </span>
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-11 shrink-0 md:h-7"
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

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nowy projekt</DialogTitle>
          </DialogHeader>
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => void createProject(e)}
          >
            <div className="flex flex-col gap-1.5 text-[0.95rem]">
              <Label htmlFor="project-name">Nazwa projektu</Label>
              <Input
                id="project-name"
                data-testid="project-name"
                placeholder="Nazwa"
                value={name}
                onChange={(ev) => setName(ev.target.value)}
                required
                disabled={submitting}
              />
            </div>
            <div className="flex flex-col gap-1.5 text-[0.95rem]">
              <Label htmlFor="project-employer">Pracodawca</Label>
              <Select
                value={employerId || null}
                onValueChange={(value) => {
                  if (typeof value === "string") {
                    setEmployerId(value);
                  }
                }}
                items={employers.map((employer) => ({
                  value: employer.id,
                  label: employer.name,
                }))}
                disabled={employers.length === 0 || submitting}
              >
                <SelectTrigger
                  id="project-employer"
                  data-testid="project-employer"
                  className="w-full"
                >
                  <SelectValue placeholder="Wybierz pracodawcę" />
                </SelectTrigger>
                <SelectContent>
                  {employers.map((employer) => (
                    <SelectItem key={employer.id} value={employer.id}>
                      {employer.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5 text-[0.95rem]">
              <Label htmlFor="project-stack">Stack (opcjonalnie)</Label>
              <Input
                id="project-stack"
                placeholder="Nest / Next"
                value={stack}
                onChange={(ev) => setStack(ev.target.value)}
                disabled={submitting}
              />
            </div>
            <div className="flex flex-col gap-1.5 text-[0.95rem]">
              <Label htmlFor="project-github-url">
                URL repozytorium (opcjonalnie)
              </Label>
              <Input
                id="project-github-url"
                data-testid="project-github-url"
                type="url"
                placeholder="https://…"
                value={githubUrl}
                onChange={(ev) => setGithubUrl(ev.target.value)}
                disabled={submitting}
              />
            </div>
            <DialogFooter>
              <Button
                type="submit"
                data-testid="project-submit"
                className="h-11 rounded-full md:h-8"
                disabled={!employerId || submitting}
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
