# Time Tracking App — feature plan: Faza 24 modal „Zadania” na `/projects`

**Kotwica major:** Faza 24 — Modal „Zadania” na `/projects` (rozdzielenie od Edytuj) (Kroki 24.1–24.4)  
**Źródła:** `docs/frontend_ux.md`, `docs/dokumentacja_komunikacji.md`, `spec/SPEC-FRONTEND.md` (F-8 / F-8a), `spec/SPEC-KOMUNIKACJA.md`, `spec/SPEC-TESTY.md`, `time-tracking-app_major_plan.md`  
**Statusy kroków feature:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | UI `/projects`: zadania startowe tylko w create; osobny Dialog „Zadania”; Edytuj bez `tasks` |
| Major | Faza 24 / Kroki 24.1–24.4 |
| Prefiks ścieżki wstecz | Fazy przed 24 = `WYKONANY` albo `ODŁOŻONA` (Faza 9 — świadome odłożenie potwierdzone w sesji feature planu); milestone’e A–D = `OSIĄGNIĘTY` |
| Pass rozwojowy | Scalenie major 24.2 + 24.3 w `KROK 2` (trigger z licznikiem = jedyne wejście do Dialogu). Kolejność `KROK` ≠ 1:1 numeracja major. |
| Poza zakresem wycinka | Nowe endpointy HTTP Task; zmiany `components/ui/dialog`; Faza 9 (mutacje Tracking z `/summary`); API/BFF poza istniejącym `PATCH` z `tasks[]`; kolejność tasków w selekcie `/home` |
| Po implementacji (informacyjnie) | Major: Faza 24 + Kroki 24.1–24.4 → `WYKONANY` — **edycja major poza tym skillem** |

---

## Założenia

- Stack: istniejący frontend (`ProjectsPanel`, Dialog/Collapse/Button/Input, Sonner + `CONFIRM_TOASTER_ID`); bez nowych zależności npm.
- HTTP: `POST /projects` z opcjonalnym nested `tasks[]`; `PATCH /projects/:id` — pominięcie `tasks` = zadania nietknięte; sam `tasks[]` = synchronizacja listy bez metadanych (`SPEC-KOMUNIKACJA.md`). Soft delete = brak taska na liście w body.
- Typy: reuse `CatalogProject` / `CatalogProjectTask` z `catalog.types.ts`; lokalny `DraftTask` jak dziś.
- Kontrakt UX: `docs/frontend_ux.md` + `SPEC-FRONTEND.md` F-8 / F-8a; wygrywa SPEC przy konflikcie z praktyką zewnętrzną.
- E2E: Playwright `^1.65` — wzorce jak w `project-crud-smoke.spec.ts` (`getByTestId`, `locator.filter({ hasText })`, toast confirm `.toaster-confirm`). Źródło API: Context7 `/microsoft/playwright`.
- Ponytail: jeden nowy plik Dialogu „Zadania”; create zostaje w `projects-panel.tsx`; wspólny Dialog UI nietknięty (tylko `className` z zewnątrz).

---

## FAZA 1 — Modal „Zadania” + create UX (major Faza 24)

### KROK 1 — Create `/projects`: przewijanie, Enter, pusty wiersz

**Status:** `WYKONANY`

**Cel:** W modalu **nowego** projektu utrzymać sekcję zadań startowych (nested `tasks[]` w `POST`); lista we własnym obszarze przewijania ze stopką zawsze widoczną; Enter w otwartej sekcji dodaje wiersz + fokus; pusty wiersz przy zapisie odrzucany po cichu. Sekcja **tylko** w trybie create (przygotowanie pod KROK 2). Odniesienie: major 24.1, `SPEC-FRONTEND.md` F-8, `docs/frontend_ux.md`.

**Artefakty:**

- Zmiana: `apps/frontend/src/features/catalog/projects-panel.tsx`

### Refaktor — `teraz` → `zamień na`

#### 1) `openEdit` — bez ładowania tasków do formularza metadanych

**Teraz:**

```tsx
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
```

**Zamień na:**

```tsx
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
    setDraftTasks([]);
    setTasksOpen(false);
    setMode({ kind: "edit", projectId: project.id });
    setOpen(true);
  }
```

#### 2) `submitProject` — create: ciche odrzucenie pustych; edit: bez `tasks`

**Teraz (fragment mapowania + body edit):**

```tsx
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
```

**Zamień na:**

```tsx
    setSubmitting(true);
    const closeGen = closeGenerationRef.current;
    try {
      const isEdit = mode.kind === "edit";
      const tasks = draftTasks
        .filter((t) => t.taskName.trim().length > 0)
        .map((t) => ({
          taskName: t.taskName.trim(),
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
```

#### 3) Sekcja zadań — tylko create; scroll; Enter; bez `required` HTML

Owiń listę w `max-h-48 overflow-y-auto` (albo równoważne); `DialogContent` create/edit dostaje z zewnątrz `className` z `overflow-hidden` gdy create (stopka poza scrollem listy). Render sekcji `data-testid="project-tasks"` **tylko** gdy `mode.kind === "create"`.

**Teraz (Dodaj task + wiersz — skrót):**

```tsx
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
…
                        required={tasksOpen}
```

**Zamień na (idea + Enter):**

- Stan `createTaskFocusKey: string | null`; `addCreateTaskRow()`: append wiersza, `setTasksOpen(true)`, `setCreateTaskFocusKey(key)`; na `project-task-name`: `autoFocus={task.key === createTaskFocusKey}`.
- Na polach nazwy/opisu w sekcji create: `onKeyDown` — gdy `tasksOpen` i `e.key === "Enter"`: `e.preventDefault()`; `addCreateTaskRow()`.
- Usunąć `required={tasksOpen}`.
- Całą sekcję zadań owinąć `{mode.kind === "create" ? ( … ) : null}`.
- W `Collapse`: kontener listy `className="max-h-48 overflow-y-auto …"` (`data-testid="project-tasks-scroll"`).

**Biblioteki / API:** brak nowych; Dialog — istniejący `className` na `DialogContent` (bez edycji `components/ui/dialog.tsx`).

**Testy:** pokrycie w KROK 3 (E2E); w tym kroku wystarczy ręczne / późniejsze E2E create z pustym wierszem.

**DoD kroku:**

- Create: sekcja zadań z przewijaniem; stopka Zapisz/Anuluj widoczna przy długiej liście.
- Enter w otwartej sekcji dodaje wiersz i fokusuje nazwę; Enter poza sekcją / przy zwiniętej → submit jak dotąd.
- Pusty wiersz przy Zapisz create nie blokuje i nie trafia do `POST`.
- Edit: brak sekcji `project-tasks` w DOM po `openEdit` (już w tym kroku).

---

### KROK 2 — Dialog „Zadania” + trigger z licznikiem (major 24.2 + 24.3)

**Status:** `WYKONANY`

**Cel:** Osobny Dialog „Zadania”: zapis per wiersz (`PATCH` z samym `tasks[]`); modal otwarty po zapisie; newest-first; nowy wiersz na górze; Usuń stale / Zapisz przy dirty; soft delete z potwierdzeniem toastem. Przycisk z licznikiem aktywnych zadań na wierszu listy otwiera Dialog. Odniesienie: major 24.2–24.3, `SPEC-FRONTEND.md` F-8a, `SPEC-KOMUNIKACJA.md`.

**Artefakty:**

- Nowy: `apps/frontend/src/features/catalog/project-tasks-dialog.tsx`
- Zmiana: `apps/frontend/src/features/catalog/projects-panel.tsx` (trigger + montaż Dialogu; refresh listy po mutacji)

### Nowy plik — kompletny kod

```tsx
"use client";

import { useEffect, useState, type ReactElement } from "react";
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
  // API order unchanged; UI newest-first = reverse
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

  useEffect(() => {
    if (open && project !== null) {
      setRows(rowsFromProject(project.tasks ?? []));
      setSavingKey(null);
      setFocusKey(null);
    }
  }, [open, project]);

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
    const tasks = nextPersisted
      .filter((r) => r.taskName.trim().length > 0 || r.taskId !== undefined)
      .map(toTaskPayload)
      .filter((t) => t.taskName.length > 0 || t.taskId !== undefined);

    // Soft-delete omitted taskIds; new rows without name skipped.
    const bodyTasks = tasks.filter((t) => t.taskName.length > 0);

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
    const updated = (await res.json()) as CatalogProject;
    return updated;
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
      // Per-row: persist this draft; other dirty persisted rows keep baseline in body.
      const payloadRows: RowDraft[] = rows
        .filter((r) => r.taskId !== undefined || r.key === key)
        .map((r) => {
          if (r.key === key) {
            return r;
          }
          if (r.taskId === undefined) {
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
              setRows([
                ...drafts,
                ...rowsFromProject(updated.tasks ?? []),
              ]);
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
        className="flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden sm:max-w-md"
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
            className="min-h-0 flex-1 overflow-y-auto"
            data-testid="project-tasks-dialog-list"
          >
            {rows.length === 0 ? (
              <p className="py-2 text-sm text-muted-foreground">
                Brak zadań — dodaj opcjonalnie.
              </p>
            ) : null}
            <ul className="flex flex-col gap-2">
              {rows.map((row) => {
                const dirty = isDirty(row);
                const canSave =
                  dirty &&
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
```

### Refaktor panelu — trigger + montaż

W `projects-panel.tsx`:

1. Import `ProjectTasksDialog`.
2. Stan: `tasksProjectId: string | null` (albo `CatalogProject | null`).
3. Na wierszu listy, obok Edytuj/Usuń:

```tsx
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11 md:h-7 md:text-[0.875rem]"
                data-testid="project-tasks-open"
                onClick={() => setTasksProjectId(project.id)}
              >
                Zadania ({(project.tasks ?? []).length})
              </Button>
```

4. Montaż:

```tsx
      <ProjectTasksDialog
        project={
          tasksProjectId === null
            ? null
            : (projects.find((p) => p.id === tasksProjectId) ?? null)
        }
        open={tasksProjectId !== null}
        onOpenChange={(next) => {
          if (!next) {
            setTasksProjectId(null);
          }
        }}
        onSaved={(updated) => {
          setProjects((prev) =>
            prev.map((p) => (p.id === updated.id ? updated : p)),
          );
          void refresh();
        }}
      />
```

5. Potwierdzić: `submitProject` w trybie edit **nie** wysyła `tasks` (KROK 1).

**Biblioteki / API:** Sonner confirm jak delete projektu; `apiFetch` PATCH BFF `/api/projects/:id`. Playwright nie w tym kroku.

**DoD kroku:**

- Licznik aktywnych zadań na wierszu otwiera Dialog „Zadania”.
- Zapis per wiersz: `PATCH` z samym `tasks[]`; toast sukcesu; Dialog zostaje otwarty.
- Newest-first; nowy wiersz na górze; Usuń lokalny bez API; Usuń zapisany → confirm → soft delete.
- Zapisz widoczny tylko przy dirty + niepustej nazwie.
- Edytuj bez sekcji zadań i bez `tasks` w body.

---

### KROK 3 — Regresja E2E Playwright (major 24.4)

**Status:** `WYKONANY`

**Cel:** Scenariusz modalu „Zadania” + regresja braku sekcji zadań w Edytuj; smoke CRUD projektu bez zmian zakresu. Odniesienie: `SPEC-TESTY.md`, major 24.4.

**Artefakty:**

- Nowy: `apps/frontend/e2e/project-tasks-modal.spec.ts`
- Bez zmian w istniejących asercjach smoke CRUD (opcjonalnie jedna asercja w `edit project` — brak `project-tasks` po otwarciu Edytuj; wolno dodać w nowym pliku zamiast ruszać smoke).

### Nowy plik — kompletny kod testu

```ts
import { expect, test } from "@playwright/test";
import { loginAsDemo } from "./helpers";

async function deleteProjectRow(
  page: import("@playwright/test").Page,
  name: string,
): Promise<void> {
  const row = page
    .locator('[data-testid^="project-item-"]')
    .filter({ hasText: name });
  if ((await row.count()) === 0) {
    return;
  }
  await row.getByRole("button", { name: "Usuń" }).click();
  await page
    .locator(".toaster-confirm")
    .getByRole("button", { name: "Usuń" })
    .click();
  await expect(page.getByTestId("project-list")).not.toContainText(name);
}

test.describe("project tasks modal", () => {
  test("add rename delete task; edit has no tasks section", async ({
    page,
  }) => {
    await loginAsDemo(page);
    await page.getByTestId("nav-projects").click();
    await expect(page).toHaveURL(/\/projects/);

    const name = `e2e-proj-tasks-${Date.now()}`;
    try {
      await page.getByTestId("project-add").click();
      await page.getByTestId("project-name").fill(name);
      await page.getByTestId("project-submit").click();
      await expect(page.getByTestId("project-list")).toContainText(name);

      const row = page
        .locator('[data-testid^="project-item-"]')
        .filter({ hasText: name });

      await row.getByTestId("project-edit").click();
      await expect(page.getByTestId("project-tasks")).toHaveCount(0);
      await page.getByRole("button", { name: "Anuluj" }).click();

      await row.getByTestId("project-tasks-open").click();
      await expect(page.getByTestId("project-tasks-dialog")).toBeVisible();

      await page.getByTestId("project-tasks-dialog-add").click();
      const taskRow = page.getByTestId("project-tasks-dialog-row").first();
      await taskRow.getByTestId("project-tasks-dialog-name").fill("Task A");
      await taskRow.getByTestId("project-tasks-dialog-save").click();
      await expect(page.getByTestId("project-tasks-dialog")).toBeVisible();
      await expect(row.getByTestId("project-tasks-open")).toContainText("1");

      await taskRow
        .getByTestId("project-tasks-dialog-name")
        .fill("Task A renamed");
      await taskRow.getByTestId("project-tasks-dialog-save").click();
      await expect(
        taskRow.getByTestId("project-tasks-dialog-name"),
      ).toHaveValue("Task A renamed");

      await taskRow.getByTestId("project-tasks-dialog-remove").click();
      await page
        .locator(".toaster-confirm")
        .getByRole("button", { name: "Usuń" })
        .click();
      await expect(page.getByTestId("project-tasks-dialog-row")).toHaveCount(
        0,
      );
      await expect(row.getByTestId("project-tasks-open")).toContainText("0");

      await page.getByTestId("project-tasks-dialog-close").click();
      await expect(page.getByTestId("project-tasks-dialog")).toHaveCount(0);
    } finally {
      await deleteProjectRow(page, name);
    }
  });
});
```

**Biblioteki:** Playwright — `expect(locator).toBeVisible` / `toHaveCount` / `filter({ hasText })` (Context7 `/microsoft/playwright`).

**DoD kroku:**

- Suite zawiera scenariusz dodaj / zmień nazwę / usuń z potwierdzeniem.
- Regresja: brak `project-tasks` w Edytuj.
- Smoke CRUD w `project-crud-smoke.spec.ts` bez regresji zakresu.

---

#### Propozycja commit message

```text
feat(projects): split task management into Zadania dialog

Keep starter tasks only on create; edit patches metadata without tasks.
Per-row PATCH keeps the dialog open and matches F-8a on /projects.
```

---

## Weryfikacja wycinka

| Kryterium | Jak sprawdzić |
|-----------|----------------|
| Create: scroll + stopka, Enter, pusty wiersz | DoD KROK 1 + ręczne / E2E create |
| Edytuj bez zadań / bez `tasks` w PATCH | DOM + network (brak pola) / E2E |
| Modal „Zadania” + licznik + soft delete | E2E KROK 3 |
| Brak zmian Dialog UI shared | diff bez `components/ui/dialog.tsx` |
| Zgodność docs/SPEC | F-8 / F-8a, komunikacja PATCH, SPEC-TESTY |
| Major nietknięty w tej sesji | brak edycji `time-tracking-app_major_plan.md` |

---

## Ślad do major (informacyjnie, po implementacji)

| Pozycja major | Po implementacji |
|---------------|------------------|
| Faza 24 | `WYKONANY` |
| Krok 24.1 | `WYKONANY` |
| Krok 24.2 | `WYKONANY` |
| Krok 24.3 | `WYKONANY` |
| Krok 24.4 | `WYKONANY` |

Bez nowego `MILESTONE`. Edycja statusów major — poza tym skillem (zwykle po `/feature-implementation`).
