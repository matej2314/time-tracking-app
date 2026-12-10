"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
} from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@iconify/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Collapse } from "@/components/ui/collapse";
import { CONFIRM_TOASTER_ID } from "@/components/ui/sonner";
import {
  Dialog,
  DialogClose,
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
import { Switch } from "@/components/ui/switch";
import { apiFetch } from "@/lib/api-fetch";
import { cn } from "@/lib/utils";
import type {
  CatalogEmployer,
  CatalogProject,
} from "@/features/catalog/catalog.types";

const SUCCESS_CLOSE_MS = 600;
const EMPLOYER_NONE = "__none__";

type DialogMode = { kind: "create" } | { kind: "edit"; projectId: string };

type DraftTask = {
  key: string;
  taskId?: string;
  taskName: string;
  taskDescription: string;
};

function newDraftKey(): string {
  return `draft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function displayEmployerName(name: string): string {
  return name === "" ? "—" : name;
}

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
  const [mode, setMode] = useState<DialogMode>({ kind: "create" });
  const [name, setName] = useState("");
  const [isSelfProject, setIsSelfProject] = useState(false);
  const [employerId, setEmployerId] = useState(EMPLOYER_NONE);
  const [stack, setStack] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [draftTasks, setDraftTasks] = useState<DraftTask[]>([]);
  const [tasksOpen, setTasksOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const closeGenerationRef = useRef(0);

  useEffect(() => {
    setEmployers(initialEmployers);
    if (
      employerId !== EMPLOYER_NONE &&
      !initialEmployers.some((e) => e.id === employerId)
    ) {
      setEmployerId(EMPLOYER_NONE);
    }
  }, [initialEmployers, employerId]);

  useEffect(() => {
    setProjects(initialProjects);
  }, [initialProjects]);

  function resetForm(): void {
    setName("");
    setStack("");
    setGithubUrl("");
    setIsSelfProject(false);
    setEmployerId(EMPLOYER_NONE);
    setDraftTasks([]);
    setTasksOpen(false);
  }

  function handleOpenChange(next: boolean): void {
    setOpen(next);
    if (!next) {
      closeGenerationRef.current += 1;
      resetForm();
      setMode({ kind: "create" });
    }
  }

  function openCreate(): void {
    setMode({ kind: "create" });
    resetForm();
    setOpen(true);
  }

  function openEdit(project: CatalogProject): void {
    setName(project.name);
    setStack(project.stack ?? "");
    setGithubUrl(project.githubUrl ?? "");
    const isSelf = project.employerName === "projekt własny";
    setIsSelfProject(isSelf);
    setEmployerId(
      isSelf
        ? EMPLOYER_NONE
        : (project.employerId ?? EMPLOYER_NONE),
    );
    const nextTasks = (project.tasks ?? []).map((t) => ({
      key: t.taskId,
      taskId: t.taskId,
      taskName: t.taskName,
      taskDescription: t.taskDescription ?? "",
    }));
    setDraftTasks(nextTasks);
    setTasksOpen(nextTasks.length > 0);
    setMode({ kind: "edit", projectId: project.id });
    setOpen(true);
  }

  async function refresh(): Promise<void> {
    const [empRes, projRes] = await Promise.all([
      apiFetch("/api/employers"),
      apiFetch("/api/projects"),
    ]);
    if (empRes.ok) {
      const list = (await empRes.json()) as CatalogEmployer[];
      setEmployers(list);
      if (
        employerId !== EMPLOYER_NONE &&
        !list.some((e) => e.id === employerId)
      ) {
        setEmployerId(EMPLOYER_NONE);
      }
    }
    if (projRes.ok) {
      setProjects((await projRes.json()) as CatalogProject[]);
      router.refresh();
    }
  }

  async function submitProject(e: FormEvent): Promise<void> {
    e.preventDefault();
    if (draftTasks.some((t) => !t.taskName.trim())) {
      toast.error("Każdy task musi mieć nazwę.");
      return;
    }
    setSubmitting(true);
    const closeGen = closeGenerationRef.current;
    try {
      const isEdit = mode.kind === "edit";
      const tasks = draftTasks.map((t) => ({
        taskName: t.taskName.trim(),
        ...(t.taskId !== undefined ? { taskId: t.taskId } : {}),
        ...(t.taskDescription.trim()
          ? { taskDescription: t.taskDescription.trim() }
          : { taskDescription: null }),
      }));
      const body = isEdit
        ? {
          name,
          self: isSelfProject,
          ...(isSelfProject
            ? {}
            : employerId !== EMPLOYER_NONE
              ? { employerId }
              : {}),
          stack: stack.trim() ? stack.trim() : null,
          githubUrl: githubUrl.trim() ? githubUrl.trim() : null,
          tasks,
        }
        : {
          name,
          ...(isSelfProject
            ? { self: true }
            : employerId !== EMPLOYER_NONE
              ? { employerId }
              : {}),
          ...(stack ? { stack } : {}),
          ...(githubUrl ? { githubUrl } : {}),
          ...(tasks.length > 0 ? { tasks } : {}),
        };

      const res = await apiFetch(
        isEdit ? `/api/projects/${mode.projectId}` : "/api/projects",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      if (closeGen !== closeGenerationRef.current) {
        return;
      }
      if (!res.ok) {
        toast.error(
          errorMessage(await res.json().catch(() => null), res.status),
        );
        return;
      }
      toast.success(isEdit ? "Zaktualizowano projekt." : "Dodano projekt.");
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
            const res = await apiFetch(`/api/projects/${id}`, {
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

  const employerItems = [
    ...employers.map((employer) => ({
      value: employer.id,
      label: employer.name,
    })),
    { value: EMPLOYER_NONE, label: "bez pracodawcy" },
  ];

  return (
    <div className="w-full">
      <h1 className="font-(family-name:--font-display) text-3xl font-semibold tracking-tight">
        Projects
      </h1>
      <div className="mt-4 flex justify-end">
        <Button
          type="button"
          data-testid="project-add"
          className="h-11 rounded-full text-[1rem] md:h-8"
          onClick={openCreate}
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
            <span className="min-w-0 flex-1 wrap-break-word text-[1.125rem]">
              {project.name}{" "}
              <span className="text-muted-foreground">
                ({displayEmployerName(project.employerName)})
              </span>
            </span>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11 md:h-7 md:text-[0.875rem]"
                data-testid="project-edit"
                onClick={() => openEdit(project)}
              >
                Edytuj
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11 md:h-7 md:text-[0.875rem]"
                onClick={() => void deleteProject(project.id, project.name)}
              >
                Usuń
              </Button>
            </div>
          </li>
        ))}
        {projects.length === 0 ? (
          <li className="border-b border-border py-3 text-[1.125rem] text-muted-foreground">
            Brak projektów
          </li>
        ) : null}
      </ul>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {mode.kind === "edit" ? "Edytuj projekt" : "Nowy projekt"}
            </DialogTitle>
          </DialogHeader>
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => void submitProject(e)}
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
            <div className="flex items-center justify-between gap-3 text-[0.95rem]">
              <Label htmlFor="project-self">Projekt własny</Label>
              <Switch
                id="project-self"
                data-testid="project-self"
                checked={isSelfProject}
                onCheckedChange={(checked) => {
                  setIsSelfProject(checked);
                }}
                disabled={submitting}
              />
            </div>
            <div className="flex flex-col gap-1.5 text-[0.95rem]">
              <Label htmlFor="project-employer">Pracodawca</Label>
              <Select
                value={employerId}
                onValueChange={(value) => {
                  if (typeof value === "string") {
                    setEmployerId(value);
                  }
                }}
                items={employerItems}
                disabled={isSelfProject || submitting}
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
                  <SelectItem value={EMPLOYER_NONE}>bez pracodawcy</SelectItem>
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
            <div
              className="flex flex-col gap-2 text-[0.95rem]"
              data-testid="project-tasks"
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  data-testid="project-tasks-toggle"
                  className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm font-medium"
                  aria-expanded={tasksOpen}
                  disabled={submitting}
                  onClick={() => setTasksOpen((v) => !v)}
                >
                  <span>Taski</span>
                  <Icon
                    icon="lucide:chevron-down"
                    className={cn(
                      "size-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-out",
                      tasksOpen && "rotate-180",
                    )}
                    aria-hidden
                  />
                </button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-11 shrink-0 md:h-7"
                  data-testid="project-task-add"
                  disabled={submitting}
                  onClick={() => {
                    setTasksOpen(true);
                    setDraftTasks((prev) => [
                      ...prev,
                      {
                        key: newDraftKey(),
                        taskName: "",
                        taskDescription: "",
                      },
                    ]);
                  }}
                >
                  Dodaj task
                </Button>
              </div>
              <Collapse open={tasksOpen}>
                <div className="flex flex-col gap-2 pt-1">
                  {draftTasks.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Brak tasków — dodaj opcjonalnie.
                    </p>
                  ) : null}
                  {draftTasks.map((task) => (
                    <div
                      key={task.key}
                      className="flex animate-in flex-col gap-1.5 border-b border-border pb-2 fade-in-0 slide-in-from-top-1 duration-200"
                      data-testid="project-task-row"
                    >
                      <Input
                        data-testid="project-task-name"
                        placeholder="Nazwa taska"
                        value={task.taskName}
                        onChange={(ev) => {
                          const value = ev.target.value;
                          setDraftTasks((prev) =>
                            prev.map((row) =>
                              row.key === task.key
                                ? { ...row, taskName: value }
                                : row,
                            ),
                          );
                        }}
                        disabled={submitting}
                        required={tasksOpen}
                      />
                      <Input
                        data-testid="project-task-description"
                        placeholder="Opis (opcjonalnie)"
                        value={task.taskDescription}
                        onChange={(ev) => {
                          const value = ev.target.value;
                          setDraftTasks((prev) =>
                            prev.map((row) =>
                              row.key === task.key
                                ? { ...row, taskDescription: value }
                                : row,
                            ),
                          );
                        }}
                        disabled={submitting}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-11 self-end md:h-7"
                        data-testid="project-task-remove"
                        disabled={submitting}
                        onClick={() =>
                          setDraftTasks((prev) =>
                            prev.filter((row) => row.key !== task.key),
                          )
                        }
                      >
                        Usuń
                      </Button>
                    </div>
                  ))}
                </div>
              </Collapse>
            </div>
            <DialogFooter>
              <DialogClose
                render={
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 rounded-full text-[1rem] md:h-8"
                    disabled={submitting}
                  />
                }
              >
                Anuluj
              </DialogClose>
              <Button
                type="submit"
                data-testid="project-submit"
                className="h-11 rounded-full text-[1rem] md:h-8"
                disabled={submitting || !name.trim()}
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
