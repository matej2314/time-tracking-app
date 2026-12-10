"use client";

import { useEffect, useRef, useState, type ReactElement } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import { apiFetch } from "@/lib/api-fetch";
import type {
  CatalogProject,
  CatalogProjectTask,
} from "@/features/catalog/catalog.types";

type RowDraft = {
  key: string;
  taskId?: string;
  taskName: string;
  taskDescription: string;
  baselineName: string;
  baselineDescription: string;
};

function newDraftKey(): string {
  return `draft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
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

function rowsFromProject(tasks: CatalogProjectTask[]): RowDraft[] {
  // Kolejność API bez zmian; UI newest-first = odwrócenie.
  return [...tasks].reverse().map((t) => ({
    key: t.taskId,
    taskId: t.taskId,
    taskName: t.taskName,
    taskDescription: t.taskDescription ?? "",
    baselineName: t.taskName,
    baselineDescription: t.taskDescription ?? "",
  }));
}

function isDirty(row: RowDraft): boolean {
  if (row.taskId === undefined) {
    return true;
  }
  return (
    row.taskName !== row.baselineName ||
    row.taskDescription !== row.baselineDescription
  );
}

function toTaskPayload(row: RowDraft): {
  taskId?: string;
  taskName: string;
  taskDescription: string | null;
} {
  return {
    ...(row.taskId !== undefined ? { taskId: row.taskId } : {}),
    taskName: row.taskName.trim(),
    taskDescription: row.taskDescription.trim()
      ? row.taskDescription.trim()
      : null,
  };
}

export function ProjectTasksDialog({
  project,
  open,
  onOpenChange,
  onSaved,
}: {
  project: CatalogProject | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (updated: CatalogProject) => void;
}): ReactElement {
  const [rows, setRows] = useState<RowDraft[]>([]);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const projectId = project?.id ?? null;
  // Odświeżenie listy w panelu podmienia referencję projektu — przeładowanie
  // wierszy tylko przy otwarciu, żeby nie kasować edycji w trakcie pisania.
  const tasksRef = useRef<CatalogProjectTask[]>([]);
  tasksRef.current = project?.tasks ?? [];

  useEffect(() => {
    if (open && projectId !== null) {
      setRows(rowsFromProject(tasksRef.current));
      setSavingKey(null);
      setFocusKey(null);
    }
  }, [open, projectId]);

  function addRow(): void {
    const key = newDraftKey();
    setRows((prev) => [
      {
        key,
        taskName: "",
        taskDescription: "",
        baselineName: "",
        baselineDescription: "",
      },
      ...prev,
    ]);
    setFocusKey(key);
  }

  async function patchTasks(
    nextPersisted: RowDraft[],
  ): Promise<CatalogProject | null> {
    if (project === null) {
      return null;
    }
    // Pominięte taskId = soft delete; wiersz bez nazwy nie trafia do body.
    const bodyTasks = nextPersisted
      .map(toTaskPayload)
      .filter((t) => t.taskName.length > 0);

    const res = await apiFetch(`/api/projects/${project.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ tasks: bodyTasks }),
    });
    if (!res.ok) {
      toast.error(
        errorMessage(await res.json().catch(() => null), res.status),
      );
      return null;
    }
    return (await res.json()) as CatalogProject;
  }

  async function saveRow(key: string): Promise<void> {
    const row = rows.find((r) => r.key === key);
    if (row === undefined || project === null) {
      return;
    }
    if (!row.taskName.trim()) {
      toast.error("Nazwa zadania jest wymagana.");
      return;
    }
    setSavingKey(key);
    try {
      // Per wiersz: zapisujemy ten draft; pozostałe zapisane wiersze idą z baseline.
      const payloadRows: RowDraft[] = rows
        .filter((r) => r.taskId !== undefined || r.key === key)
        .map((r) => {
          if (r.key === key || r.taskId === undefined) {
            return r;
          }
          return {
            ...r,
            taskName: r.baselineName,
            taskDescription: r.baselineDescription,
          };
        });

      const updated = await patchTasks(payloadRows);
      if (updated === null) {
        return;
      }
      toast.success("Zapisano zadanie.");
      setRows(rowsFromProject(updated.tasks ?? []));
      onSaved(updated);
    } finally {
      setSavingKey(null);
    }
  }

  function removeLocal(key: string): void {
    setRows((prev) => prev.filter((r) => r.key !== key));
  }

  function confirmDeleteSaved(row: RowDraft): void {
    if (row.taskId === undefined || project === null) {
      removeLocal(row.key);
      return;
    }
    toast(`Usunąć zadanie „${row.taskName || row.baselineName}”?`, {
      id: `confirm-delete-task-${row.taskId}`,
      toasterId: CONFIRM_TOASTER_ID,
      duration: Infinity,
      action: {
        label: "Usuń",
        onClick: () => {
          void (async () => {
            setSavingKey(row.key);
            try {
              const remaining = rows
                .filter((r) => r.key !== row.key && r.taskId !== undefined)
                .map((r) => ({
                  ...r,
                  taskName: r.baselineName,
                  taskDescription: r.baselineDescription,
                }));
              const updated = await patchTasks(remaining);
              if (updated === null) {
                return;
              }
              toast.success("Usunięto zadanie.");
              const drafts = rows.filter(
                (r) => r.taskId === undefined && r.key !== row.key,
              );
              setRows([...drafts, ...rowsFromProject(updated.tasks ?? [])]);
              onSaved(updated);
            } finally {
              setSavingKey(null);
            }
          })();
        },
      },
      cancel: {
        label: "Anuluj",
        onClick: () => undefined,
      },
    });
  }

  const busy = savingKey !== null;
  const titleName = project?.name ?? "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="flex flex-col overflow-hidden sm:max-w-md"
        data-testid="project-tasks-dialog"
      >
        <DialogHeader className="shrink-0">
          <DialogTitle>Zadania{titleName ? ` — ${titleName}` : ""}</DialogTitle>
        </DialogHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          <div className="flex shrink-0 justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-11 md:h-7"
              data-testid="project-tasks-dialog-add"
              disabled={busy || project === null}
              onClick={addRow}
            >
              Dodaj zadanie
            </Button>
          </div>
          <div
            className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto pr-1"
            data-testid="project-tasks-dialog-list"
          >
            {rows.length === 0 ? (
              <p className="py-2 text-sm text-muted-foreground">
                Brak zadań — dodaj opcjonalnie.
              </p>
            ) : null}
            <ul className="flex flex-col gap-2">
              {rows.map((row) => {
                const canSave =
                  isDirty(row) &&
                  row.taskName.trim().length > 0 &&
                  savingKey !== row.key;
                return (
                  <li
                    key={row.key}
                    className="flex flex-col gap-1.5 border-b border-border pb-2"
                    data-testid="project-tasks-dialog-row"
                  >
                    <Input
                      data-testid="project-tasks-dialog-name"
                      placeholder="Nazwa zadania"
                      value={row.taskName}
                      disabled={busy}
                      autoFocus={row.key === focusKey}
                      onChange={(ev) => {
                        const value = ev.target.value;
                        setRows((prev) =>
                          prev.map((r) =>
                            r.key === row.key ? { ...r, taskName: value } : r,
                          ),
                        );
                      }}
                    />
                    <Input
                      data-testid="project-tasks-dialog-description"
                      placeholder="Opis (opcjonalnie)"
                      value={row.taskDescription}
                      disabled={busy}
                      onChange={(ev) => {
                        const value = ev.target.value;
                        setRows((prev) =>
                          prev.map((r) =>
                            r.key === row.key
                              ? { ...r, taskDescription: value }
                              : r,
                          ),
                        );
                      }}
                    />
                    <div className="flex items-center justify-end gap-2">
                      {canSave ? (
                        <Button
                          type="button"
                          size="sm"
                          className="h-11 md:h-7"
                          data-testid="project-tasks-dialog-save"
                          disabled={busy}
                          onClick={() => void saveRow(row.key)}
                        >
                          Zapisz
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-11 md:h-7"
                        data-testid="project-tasks-dialog-remove"
                        disabled={busy}
                        onClick={() => {
                          if (row.taskId === undefined) {
                            removeLocal(row.key);
                            return;
                          }
                          confirmDeleteSaved(row);
                        }}
                      >
                        Usuń
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        <DialogFooter className="shrink-0">
          <DialogClose
            render={
              <Button
                type="button"
                variant="outline"
                className="h-11 rounded-full text-[1rem] md:h-8"
                data-testid="project-tasks-dialog-close"
                disabled={busy}
              />
            }
          >
            Zamknij
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
