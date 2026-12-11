# Time Tracking App — feature plan: Faza 30 pływający box interwału

**Kotwica major:** Faza 30 — Pływający box interwału (poza `/home`) (Kroki 30.1–30.4)  
**Źródła:** `docs/frontend_ux.md`, `docs/dokumentacja_koncepcyjna.md`, `docs/dictionary.md`, `spec/SPEC-FRONTEND.md` (F-21), `spec/SPEC-TESTY.md`, `time-tracking-app_major_plan.md`  
**Świadome odłożenie:** Faza 9 major = `ODŁOŻONA` — potwierdzone przez użytkownika przed tym planem.

**Statusy kroków feature:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Pełna Faza 30 major |
| Plik | `feature-plans/time-tracking-app_feature_plan_faza-30-floating-interval-box.md` |
| Prefiks ścieżki wstecz | Fazy przed 30 = `WYKONANY` albo `ODŁOŻONA` (Faza 9); milestone’e A–D = `OSIĄGNIĘTY` |
| Pass rozwojowy | Extract wspólnej logiki przed UI; major **30.2+30.3 → KROK 2**; montaż (**30.1 → KROK 3**) po komponencie; E2E = **30.4 → KROK 4**. Kolejność `KROK` ≠ numeracja major. |
| Poza zakresem wycinka | Nowe endpointy API/BFF; feed dnia / Statystyki / Dodaj–Usuń w boxie; `localStorage` / cookie / backend dla expand; zmiany historii `WYKONANY` Fazy 4 / 16; Faza 9 |
| Po implementacji (informacyjnie) | Major: Faza 30 + Kroki 30.1–30.4 → `WYKONANY` — **edycja major poza tym skillem** |

---

## Założenia

- Stack: istniejący frontend (Next 16, React 19, shadcn Button/Select/Label, Sonner, `apiFetch`); **bez** nowych zależności npm.
- HTTP: te same BFF co `/home` — `GET /api/projects`, `GET /api/tracking/active`, `POST /api/tracking/{start\|pause\|resume\|stop}` (`SPEC-FRONTEND` F-21 / F-2).
- Breakpoint default expand: Tailwind `md` = `min-width: 768px` (jak shell).
- `sessionStorage` key: `tt-floating-interval-box`; wartości `open` \| `minimized`.
- Typy: reuse `TrackingSession` z `@time-tracking/shared`; `TrackingProjectOption` / `TrackingAction` z `tracking.types.ts`; parsery z `tracking-parse.ts`.
- E2E: Playwright `^1.65` — `page.setViewportSize`, `page.sessionStorage` (Context7 `/microsoft/playwright`). Wzorce: `helpers.ts` (`loginAsDemo`, `stopIfActive`).
- Ponytail: jeden hook współdzielony z panelem `/home`; jeden komponent boxa; montaż w `AppShell` warunkiem trasy — bez global store / Context.

---

## FAZA 1 — Pływający box interwału (major Faza 30)

### KROK 1 — Wspólna logika trackingu (extract z TrackingPanel)

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Wydzielić stan sesji, tick timera, `call` BFF i flagi `disabled` do hooka + helperów formatowania, żeby panel `/home` i box miały **identyczną** semantykę sterowania. Odniesienie: major 30.3 (semantyka 1:1), `SPEC-FRONTEND.md` F-21 / F-3, `docs/frontend_ux.md` (licznik segmentowy).

**Artefakty:**

- Nowy: `apps/frontend/src/features/tracking/tracking-format.ts`
- Nowy: `apps/frontend/src/features/tracking/use-tracking-session.ts`
- Zmiana: `apps/frontend/src/features/tracking/tracking-panel.tsx`

#### Nowy plik — `tracking-format.ts` (kompletny kod)

```ts
import type { TrackingSession } from "@time-tracking/shared";

export function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

export function sessionWithDateIntervals(
  session: TrackingSession,
): TrackingSession {
  const intervals = (session.intervals ?? []).map((i) => ({
    type: i.type,
    startedAt: new Date(i.startedAt),
    endedAt: i.endedAt ? new Date(i.endedAt) : null,
  }));
  if (session.status === "stopped") {
    return {
      ...session,
      startedAt: new Date(session.startedAt),
      stoppedAt: new Date(session.stoppedAt),
      intervals,
    };
  }
  return {
    ...session,
    startedAt: new Date(session.startedAt),
    intervals,
  };
}

export function segmentLabel(session: TrackingSession | null): string {
  if (session == null || session.status === "stopped") {
    return "segment · idle";
  }
  if (session.status === "paused") {
    return "segment · pauza";
  }
  return "segment · praca";
}

/** Typ interwału do etykiety boxa (idle / work / pause). */
export function intervalTypeLabel(session: TrackingSession | null): string {
  if (session == null || session.status === "stopped") {
    return "idle";
  }
  if (session.status === "paused") {
    return "pause";
  }
  return "work";
}
```

#### Nowy plik — `use-tracking-session.ts` (kompletny kod)

```ts
"use client";

import { useEffect, useState } from "react";
import {
  currentSegmentDurationMs,
  type TrackingSession,
} from "@time-tracking/shared";
import { toast } from "sonner";
import {
  projectsFromBody,
  sessionFromActive,
  sessionFromBody,
} from "@/features/tracking/tracking-parse";
import {
  formatDuration,
  sessionWithDateIntervals,
} from "@/features/tracking/tracking-format";
import { apiFetch } from "@/lib/api-fetch";
import type {
  TrackingAction,
  TrackingProjectOption,
} from "@/features/tracking/tracking.types";

export type UseTrackingSessionSource =
  | {
      kind: "provided";
      initialProjects: TrackingProjectOption[];
      initialSession: TrackingSession | null;
    }
  | { kind: "fetch" };

export type UseTrackingSessionResult = {
  ready: boolean;
  projects: TrackingProjectOption[];
  projectId: string;
  setProjectId: (id: string) => void;
  taskId: string;
  setTaskId: (id: string) => void;
  session: TrackingSession | null;
  displayMs: number;
  displayFormatted: string;
  selectedProject: TrackingProjectOption | undefined;
  selectedTasks: TrackingProjectOption["tasks"];
  selectedTask: TrackingProjectOption["tasks"][number] | undefined;
  canStart: boolean;
  canPause: boolean;
  canResume: boolean;
  canStop: boolean;
  projectLocked: boolean;
  showTaskSelect: boolean;
  call: (action: TrackingAction) => Promise<void>;
};

export function useTrackingSession(
  source: UseTrackingSessionSource,
): UseTrackingSessionResult {
  const provided =
    source.kind === "provided"
      ? source
      : { initialProjects: [] as TrackingProjectOption[], initialSession: null };

  const [ready, setReady] = useState(source.kind === "provided");
  const [projects, setProjects] = useState(provided.initialProjects);
  const [projectId, setProjectId] = useState(
    provided.initialSession?.projectId ??
      provided.initialProjects[0]?.id ??
      "",
  );
  const [taskId, setTaskId] = useState("");
  const [session, setSession] = useState<TrackingSession | null>(
    provided.initialSession,
  );
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (source.kind !== "fetch") return;
    let cancelled = false;
    void (async () => {
      const [projectsRes, activeRes] = await Promise.all([
        apiFetch("/api/projects"),
        apiFetch("/api/tracking/active"),
      ]);
      if (cancelled) return;
      const projectsBody: unknown = projectsRes.ok
        ? await projectsRes.json().catch(() => null)
        : null;
      const nextProjects = projectsFromBody(projectsBody);
      let nextSession: TrackingSession | null = null;
      if (activeRes.status === 204) {
        nextSession = null;
      } else if (activeRes.ok) {
        const body: unknown = await activeRes.json().catch(() => null);
        nextSession = sessionFromActive(activeRes.status, body);
      }
      setProjects(nextProjects);
      setSession(nextSession);
      setProjectId(
        nextSession?.projectId ?? nextProjects[0]?.id ?? "",
      );
      setTaskId("");
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [source.kind]);

  const providedProjects =
    source.kind === "provided" ? source.initialProjects : null;

  useEffect(() => {
    if (providedProjects == null) return;
    const nextProjects = providedProjects ?? [];
    setProjects(nextProjects);
    if (
      nextProjects.length > 0 &&
      !nextProjects.some((p) => p.id === projectId)
    ) {
      setProjectId(nextProjects[0]?.id ?? "");
      setTaskId("");
    }
  }, [providedProjects, projectId]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const displayMs = currentSegmentDurationMs(
    session == null ? null : sessionWithDateIntervals(session),
    now,
  );

  const selectedProject = projects.find((p) => p.id === projectId);
  const selectedTasks = selectedProject?.tasks ?? [];
  const selectedTask = selectedTasks.find((t) => t.id === taskId);

  async function call(action: TrackingAction): Promise<void> {
    const res = await apiFetch(`/api/tracking/${action}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body:
        action === "start"
          ? JSON.stringify({
              projectId,
              ...(taskId ? { taskId } : {}),
            })
          : undefined,
    });
    if (res.status === 204) {
      setSession(null);
      return;
    }
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as {
        message?: string;
        code?: string;
      } | null;
      toast.error(data?.message ?? `Błąd ${res.status}`);
      return;
    }
    const data: unknown = await res.json().catch(() => null);
    const next = sessionFromBody(data);
    if (next == null) {
      toast.error("Nieprawidłowa odpowiedź sesji");
      return;
    }
    setSession(next);
  }

  const canStart =
    Boolean(projectId) && (session == null || session.status === "stopped");
  const canPause = session?.status === "running";
  const canResume = session?.status === "paused";
  const canStop =
    session != null &&
    (session.status === "running" || session.status === "paused");
  const projectLocked = session != null && session.status !== "stopped";
  const showTaskSelect = canStart && selectedTasks.length > 0;

  return {
    ready,
    projects,
    projectId,
    setProjectId,
    taskId,
    setTaskId,
    session,
    displayMs,
    displayFormatted: formatDuration(displayMs),
    selectedProject,
    selectedTasks,
    selectedTask,
    canStart,
    canPause,
    canResume,
    canStop,
    projectLocked,
    showTaskSelect,
    call,
  };
}
```

#### Refaktor — `tracking-panel.tsx` (`teraz` → `zamień na`)

**1) Importy**

**Teraz:**

```tsx
import { useEffect, useState, type ReactElement } from "react";
import {
  currentSegmentDurationMs,
  type TrackingSession,
} from "@time-tracking/shared";
import { toast } from "sonner";
// … Button/Select …
import { sessionFromBody } from "@/features/tracking/tracking-parse";
import { apiFetch } from "@/lib/api-fetch";
import type {
  TrackingAction,
  TrackingProjectOption,
} from "@/features/tracking/tracking.types";
```

**Zamień na:**

```tsx
import { type ReactElement } from "react";
import type { TrackingSession } from "@time-tracking/shared";
// … Button/Select — bez zmian …
import { segmentLabel } from "@/features/tracking/tracking-format";
import { useTrackingSession } from "@/features/tracking/use-tracking-session";
import type { TrackingProjectOption } from "@/features/tracking/tracking.types";
```

**2) Usuń** lokalne funkcje `formatDuration`, `sessionWithDateIntervals`, `segmentLabel` oraz cały blok `useState` / `useEffect` / `call` / flagi `can*` (linie od stanu do `showTaskSelect` włącznie).

**3) Na początku `TrackingPanel` — podłącz hook**

**Teraz:**

```tsx
  const safeInitialProjects = initialProjects ?? [];
  const [projects, setProjects] = useState(safeInitialProjects);
  // … pozostały lokalny stan …
  const showTaskSelect = canStart && selectedTasks.length > 0;
  const dayFeed = useDayFeed();
```

**Zamień na:**

```tsx
  const {
    projects,
    projectId,
    setProjectId,
    taskId,
    setTaskId,
    session,
    displayFormatted,
    selectedProject,
    selectedTasks,
    selectedTask,
    canStart,
    canPause,
    canResume,
    canStop,
    projectLocked,
    showTaskSelect,
    call,
  } = useTrackingSession({
    kind: "provided",
    initialProjects: initialProjects ?? [],
    initialSession,
  });

  const statusText = session?.status ?? "idle";
  const projectLine = selectedProject
    ? selectedTask
      ? `${selectedProject.name} · ${selectedTask.taskName} · status ${statusText}`
      : `${selectedProject.name} · status ${statusText}`
    : `status ${statusText}`;

  const dayFeed = useDayFeed();
```

**4) Timer display**

**Teraz:** `{formatDuration(displayMs)}`  
**Zamień na:** `{displayFormatted}`

Reszta JSX (`data-testid`, klasy, `DailyStatsBlock`, `DayFeedList`, selecty, buttony) **bez zmian** — nadal woła `call` / `setProjectId` / `setTaskId`.

**DoD kroku:**

- `TrackingPanel` kompiluje się i zachowuje zachowanie `/home` (start/pause/resume/stop, selecty, timer segmentowy).
- Hook eksportuje ten sam kontrakt flag `can*` / `call` do użycia w boxie.
- Brak nowych endpointów.

---

### KROK 2 — Komponent boxa: stany + `sessionStorage` + sterowanie 1:1

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Powierzchnia `position: fixed` (prawy dolny róg): otwarty / zminimalizowany + toggle; treść i sterowanie wg F-21; pamięć expand w `sessionStorage`; default desktop otwarty / mobile zminimalizowany. Odniesienie: major 30.2 + 30.3, `SPEC-FRONTEND.md` F-21, `docs/frontend_ux.md`, `docs/dictionary.md`.

**Artefakty:**

- Nowy: `apps/frontend/src/features/tracking/floating-interval-box.tsx`

#### Nowy plik — kompletny kod

```tsx
"use client";

import { Icon } from "@iconify/react";
import { useEffect, useState, type ReactElement } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  intervalTypeLabel,
} from "@/features/tracking/tracking-format";
import { useTrackingSession } from "@/features/tracking/use-tracking-session";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "tt-floating-interval-box";
const PROJECT_EMPTY = "__none__";
const TASK_EMPTY = "__none__";
const MD_QUERY = "(min-width: 768px)";

function readExpandedInitial(): boolean {
  if (typeof window === "undefined") {
    return true;
  }
  const stored = window.sessionStorage.getItem(STORAGE_KEY);
  if (stored === "open") return true;
  if (stored === "minimized") return false;
  return window.matchMedia(MD_QUERY).matches;
}

export function FloatingIntervalBox(): ReactElement | null {
  const tracking = useTrackingSession({ kind: "fetch" });
  const [expanded, setExpanded] = useState(readExpandedInitial);

  useEffect(() => {
    window.sessionStorage.setItem(
      STORAGE_KEY,
      expanded ? "open" : "minimized",
    );
  }, [expanded]);

  if (!tracking.ready) {
    return null;
  }

  const {
    projects,
    projectId,
    setProjectId,
    taskId,
    setTaskId,
    session,
    displayFormatted,
    selectedProject,
    selectedTasks,
    selectedTask,
    canStart,
    canPause,
    canResume,
    canStop,
    projectLocked,
    showTaskSelect,
    call,
  } = tracking;

  const projectName = selectedProject?.name ?? "—";
  const typeLabel = intervalTypeLabel(session);

  function toggleExpanded(): void {
    setExpanded((v) => !v);
  }

  const controls = (
    <div className="grid grid-cols-4 gap-1.5">
      <Button
        type="button"
        data-testid="floating-tracking-start"
        size="sm"
        className="h-9 rounded-full px-2 text-xs md:h-7"
        disabled={!canStart}
        onClick={() => void call("start")}
      >
        Start
      </Button>
      <Button
        type="button"
        data-testid="floating-tracking-pause"
        size="sm"
        className="h-9 rounded-full px-2 text-xs md:h-7"
        disabled={!canPause}
        onClick={() => void call("pause")}
      >
        Pause
      </Button>
      <Button
        type="button"
        data-testid="floating-tracking-resume"
        size="sm"
        className="h-9 rounded-full px-2 text-xs md:h-7"
        disabled={!canResume}
        onClick={() => void call("resume")}
      >
        Resume
      </Button>
      <Button
        type="button"
        data-testid="floating-tracking-stop"
        size="sm"
        variant="destructive"
        className="h-9 rounded-full bg-destructive/15 px-2 text-xs hover:bg-destructive/25 md:h-7"
        disabled={!canStop}
        onClick={() => void call("stop")}
      >
        Stop
      </Button>
    </div>
  );

  return (
    <aside
      data-testid="floating-interval-box"
      data-expanded={expanded ? "true" : "false"}
      className={cn(
        "fixed right-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40",
        "w-[min(100vw-1.5rem,22rem)] rounded-[calc(var(--radius)+4px)] border border-border bg-card p-3 shadow-md",
      )}
      aria-label="Pływający box interwału"
    >
      <div className="mb-2 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div
            data-testid="floating-interval-project"
            className="truncate text-sm font-medium"
          >
            {projectName}
          </div>
          {expanded && selectedTask ? (
            <div
              data-testid="floating-interval-task"
              className="truncate text-xs text-muted-foreground"
            >
              {selectedTask.taskName}
            </div>
          ) : null}
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
            <span data-testid="floating-interval-type">{typeLabel}</span>
            <span
              data-testid="floating-interval-timer"
              className="font-heading tabular-nums text-foreground"
            >
              {displayFormatted}
            </span>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid="floating-interval-toggle"
          className="h-9 shrink-0 px-2 md:h-7"
          aria-expanded={expanded}
          aria-label={expanded ? "Zminimalizuj box" : "Rozwiń box"}
          onClick={toggleExpanded}
        >
          <Icon
            icon={expanded ? "mdi:chevron-down" : "mdi:chevron-up"}
            className="size-4"
            aria-hidden
          />
        </Button>
      </div>

      {expanded ? (
        <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-stretch">
          <div className="min-w-0 flex-1">
            <Select
              value={projectId === "" ? PROJECT_EMPTY : projectId}
              onValueChange={(value) => {
                if (typeof value === "string" && value !== PROJECT_EMPTY) {
                  setProjectId(value);
                  setTaskId("");
                }
              }}
              items={
                projects.length === 0
                  ? [{ value: PROJECT_EMPTY, label: "Brak projektów" }]
                  : projects.map((p) => ({
                      value: p.id,
                      label: `${p.name} (${p.employerName === "" ? "—" : p.employerName})`,
                    }))
              }
              disabled={projectLocked || projects.length === 0}
            >
              <SelectTrigger
                data-testid="floating-tracking-project"
                className="h-9 w-full min-w-0 data-[size=default]:h-9 text-sm"
              >
                <SelectValue placeholder="Projekt" />
              </SelectTrigger>
              <SelectContent>
                {projects.length === 0 ? (
                  <SelectItem value={PROJECT_EMPTY}>Brak projektów</SelectItem>
                ) : (
                  projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} (
                      {p.employerName === "" ? "—" : p.employerName})
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>
          {showTaskSelect ? (
            <div className="min-w-0 flex-1">
              <Select
                value={taskId === "" ? TASK_EMPTY : taskId}
                onValueChange={(value) => {
                  if (typeof value !== "string") return;
                  setTaskId(value === TASK_EMPTY ? "" : value);
                }}
                items={[
                  { value: TASK_EMPTY, label: "bez taska" },
                  ...selectedTasks.map((t) => ({
                    value: t.id,
                    label: t.taskName,
                  })),
                ]}
              >
                <SelectTrigger
                  data-testid="floating-tracking-task"
                  className="h-9 w-full min-w-0 data-[size=default]:h-9 text-sm"
                >
                  <SelectValue placeholder="Task" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={TASK_EMPTY}>bez taska</SelectItem>
                  {selectedTasks.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.taskName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
        </div>
      ) : null}

      {controls}
    </aside>
  );
}
```

**Biblioteki / API:** `sessionStorage` / `matchMedia` — Web API; Playwright asercje storage: `page.sessionStorage` (Context7 `/microsoft/playwright` v1.65). Breakpoint: stała `768px` = Tailwind `md`.

**DoD kroku:**

- Toggle zmienia `data-expanded`; zapis `open`/`minimized` w `sessionStorage`.
- Bez klucza: desktop (≥768) startuje otwarty, mobile zminimalizowany.
- Otwarty: projekt, opcjonalny task, typ, timer, selecty (mogą obok siebie), 4 buttony.
- Zminimalizowany: projekt, typ, timer, wszystkie 4 buttony z `disabled` 1:1 z flagami hooka.
- Toggle ≠ pause/resume.

---

### KROK 3 — Montaż w AppShell (widoczność tras)

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Box widoczny na trasach `(app)` poza `/home`; brak na `/home` (i poza appą — layout `(app)` nie obejmuje `/`). Odniesienie: major 30.1, Faza 16 shell (`WYKONANY`), `SPEC-FRONTEND.md` F-21.

**Artefakty:**

- Zmiana: `apps/frontend/src/components/app-shell.tsx`

#### Refaktor — `teraz` → `zamień na`

**1) Import**

**Teraz:**

```tsx
import { ApiKeysDialog } from "@/features/api-keys/api-keys-dialog";
import { apiFetch } from "@/lib/api-fetch";
import { cn } from "@/lib/utils";
```

**Zamień na:**

```tsx
import { ApiKeysDialog } from "@/features/api-keys/api-keys-dialog";
import { FloatingIntervalBox } from "@/features/tracking/floating-interval-box";
import { apiFetch } from "@/lib/api-fetch";
import { cn } from "@/lib/utils";
```

**2) Montaż obok `ApiKeysDialog`**

**Teraz:**

```tsx
      <ApiKeysDialog open={apiKeysOpen} onOpenChange={setApiKeysOpen} />
    </div>
  );
}
```

**Zamień na:**

```tsx
      <ApiKeysDialog open={apiKeysOpen} onOpenChange={setApiKeysOpen} />
      {pathname !== "/home" ? <FloatingIntervalBox /> : null}
    </div>
  );
}
```

**DoD kroku:**

- Na `/projects` / `/summary` / itd. istnieje `[data-testid=floating-interval-box]`.
- Na `/home` brak tego elementu; panel `TrackingPanel` bez zmian montażu.
- `/` bez boxa (brak `AppShell`).

---

### KROK 4 — Smoke E2E / regresja `/home`

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Obserwowalny DoD fazy: brak boxa na `/home`; obecność poza; timer; persistence UI; Start z innego widoku; brak regresji panelu `/home`. Odniesienie: major 30.4, `SPEC-TESTY.md` F-3 (smoke obok ścieżki krytycznej).

**Artefakty:**

- Nowy: `apps/frontend/e2e/floating-interval-box.spec.ts`

#### Nowy plik — kompletny kod testu

```ts
import { expect, test } from "@playwright/test";
import { loginAsDemo, stopIfActive } from "./helpers";

test.describe("floating interval box", () => {
  test("absent on /home, present on /projects", async ({ page }) => {
    await loginAsDemo(page);
    await expect(page.getByTestId("tracking-timer")).toBeVisible();
    await expect(page.getByTestId("floating-interval-box")).toHaveCount(0);

    await page.getByTestId("nav-projects").click();
    await expect(page).toHaveURL(/\/projects/);
    await expect(page.getByTestId("floating-interval-box")).toBeVisible({
      timeout: 15_000,
    });
  });

  test("desktop default expanded; toggle persists in sessionStorage", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await loginAsDemo(page);
    await page.getByTestId("nav-summary").click();
    await expect(page.getByTestId("floating-interval-box")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByTestId("floating-interval-box")).toHaveAttribute(
      "data-expanded",
      "true",
    );

    await page.getByTestId("floating-interval-toggle").click();
    await expect(page.getByTestId("floating-interval-box")).toHaveAttribute(
      "data-expanded",
      "false",
    );
    await expect
      .poll(async () => page.sessionStorage.getItem("tt-floating-interval-box"))
      .toBe("minimized");

    await page.reload();
    await expect(page.getByTestId("floating-interval-box")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByTestId("floating-interval-box")).toHaveAttribute(
      "data-expanded",
      "false",
    );
  });

  test("mobile default minimized", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.sessionStorage.clear();
    await loginAsDemo(page);
    await page.getByTestId("nav-export").click();
    await expect(page.getByTestId("floating-interval-box")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByTestId("floating-interval-box")).toHaveAttribute(
      "data-expanded",
      "false",
    );
  });

  test("start from /projects then home panel still works", async ({ page }) => {
    await loginAsDemo(page);
    await stopIfActive(page);

    await page.getByTestId("nav-projects").click();
    await expect(page.getByTestId("floating-interval-box")).toBeVisible({
      timeout: 15_000,
    });
    const box = page.getByTestId("floating-interval-box");
    if ((await box.getAttribute("data-expanded")) === "false") {
      await page.getByTestId("floating-interval-toggle").click();
    }
    await page.getByTestId("floating-tracking-start").click();
    await expect(page.getByTestId("floating-interval-type")).toContainText(
      "work",
    );

    await page.getByTestId("nav-home").click();
    await expect(page.getByTestId("floating-interval-box")).toHaveCount(0);
    await expect(page.getByTestId("tracking-segment-label")).toContainText(
      "praca",
    );
    await page.getByTestId("tracking-stop").click();
    await expect(page.getByTestId("tracking-segment-label")).toContainText(
      "idle",
    );
  });
});
```

**DoD kroku:**

- Suite przechodzi lokalnie / w CI jak pozostałe E2E frontu.
- Kryteria DoD Fazy 30 major spełnione obserwowalnie.
- Panel `/home` bez regresji (ostatni scenariusz + istniejący `critical-path`).

---

#### Propozycja commit message

```text
feat(tracking): add floating interval box outside /home

Reuse shared session controls so non-home app routes can start/pause/resume/stop
with the same segment timer semantics, without new API endpoints.
```

---

## Weryfikacja wycinka

| Kryterium | Jak sprawdzić |
|-----------|----------------|
| Box poza `/home`, brak na `/home` i `/` | E2E + ręcznie |
| Otwarty / zminimalizowany + toggle ≠ pause | UI + `data-expanded` |
| Timer = segment | Start → pause → timer ~0 |
| `disabled` 1:1 | Porównanie flag z `/home` przy tych samych stanach sesji |
| `sessionStorage` + default md | E2E desktop/mobile |
| Brak nowych endpointów | Diff tylko frontend |
| F-21 / docs | Trace powyżej |

**Zgodność:** `SPEC-FRONTEND` F-21 wygrywa przy konflikcie z praktyką zewnętrzną. Brak odwołań do planów pomocniczych w rootcie.

---

## Ślad do major (informacyjnie — poza tym skillem)

Po implementacji (osobna sesja / ręcznie):

- Faza 30 → `WYKONANY`
- Kroki 30.1–30.4 → `WYKONANY`

Ten skill **nie** edytuje major.
