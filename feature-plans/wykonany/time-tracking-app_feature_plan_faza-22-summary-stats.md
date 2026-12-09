# Time Tracking App — feature plan: Faza 22 statystyki na `/summary`

**Kotwica major:** Faza 22 — Statystyki na `/summary` (kroki 22.1–22.3)  
**Źródła:** `docs/dokumentacja_koncepcyjna.md`, `docs/frontend_ux.md`, `docs/dokumentacja_komunikacji.md`, `docs/data_flow.md`, `docs/dictionary.md`, `docs/architektura.md`; `spec/SPEC-KOMUNIKACJA.md` (F-1, F-15), `SPEC-FRONTEND.md` (F-1, F-4), `SPEC-TESTY.md`; major `time-tracking-app_major_plan.md`  
**Plik:** `feature-plans/time-tracking-app_feature_plan_faza-22-summary-stats.md`  
**Statusy kroków:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

**Uwaga wejścia:** Faza 9 major = `ODŁOŻONA` — świadome pominięcie potwierdzone w sesji. Faza 21 major = `NIE_ROZPOCZĘTY` — świadome chwilowe pominięcie (pilny wycinek F22) potwierdzone w sesji; ten plan **nie** implementuje Task / edycji projektu / kolumny Sheets.

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Cała Faza 22 major: `GET /statistics/summary` + BFF proxy + zwijany blok „Statystyki” na `/summary` |
| Poza zakresem | Trasa `/stats`, dalsze `/statistics/*` poza `day`+`summary`, migracje DB, Faza 9, Faza 21, przepisywanie bloku „Statystyki dzienne” na `/home`, filtry query na `summary` |
| Pass rozwojowy | API → BFF → UI. **Brak przesunięć** względem major 22.1→22.2→22.3 |
| Biblioteki | NestJS 12 `@Controller` / `@Get` / `@UseGuards` (Context7 `/websites/nestjs`); Prisma 6 `findMany` jak `StatisticsService.day`; Next 16 Route Handler + `cookies()` jak `/api/statistics/day`; Zod **nie** potrzebny (brak query) |

---

## Założenia

- Normy: `SPEC-KOMUNIKACJA` F-1 / F-15; `SPEC-FRONTEND` F-1 / F-4; `docs/data_flow.md` §6a″; `docs/frontend_ux.md` (`/summary`).
- **Kształt odpowiedzi:** ten sam co `GET /statistics/day` — reuse typu `DayStatistics` / `DayStatisticsProject` z `@time-tracking/shared` oraz parsera `parseDayStatistics` (bez nowego typu „na zapas”).
- **Zakres:** cała historia użytkownika; tylko zamknięte interwały (`endedAt != null`); **bez** query `from`/`to`; **bez** filtrów listy `/summary`.
- **Czas:** `durationMs = endedAt - startedAt`; per projekt tylko `work`; **bez** liczby interwałów.
- **UI:** filtry → blok „Statystyki” → tabela / paginacja; domyślnie zwinięty; ukryty gdy agregat pusty (0 work + 0 pause + puste projekty); fetch **niezależny** od filtrów / paginacji; **bez** sumowania tabeli.
- **Typy:** brandowane `ProjectId` / `UserId`; bez `any`. Frontend: bez unitów komponentów (`SPEC-TESTY` F-4) — unit serwisu API.

---

## FAZA 1 — Statystyki na `/summary`

Mapowanie: major 22.1–22.3.

### KROK 1 — API: `GET /statistics/summary`

**Status:** `WYKONANY`

**Cel:** Chroniony agregat całej historii w istniejącym module `statistics` — major 22.1, `SPEC-KOMUNIKACJA` F-15; bez regresji `GET /statistics/day` (Faza 20.5).

**Artefakty:**

- Zmiana: `apps/api/src/statistics/statistics.service.ts` (`summary` + wspólna agregacja)
- Zmiana: `apps/api/src/statistics/statistics.controller.ts` (`@Get("summary")`)
- Zmiana: `apps/api/src/statistics/statistics.service.spec.ts` (case `summary`)

**Implementacja**

#### Refaktor — `apps/api/src/statistics/statistics.service.ts`

`teraz` (cały plik — metoda `day` z inline pętlą):

```typescript
import { BadRequestException, Injectable } from "@nestjs/common";
import {
  asProjectId,
  type DayStatistics,
  type DayStatisticsProject,
  type UserId,
} from "@time-tracking/shared";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class StatisticsService {
  constructor(private readonly prisma: PrismaService) {}

  async day(
    userId: UserId,
    from: Date,
    to: Date,
  ): Promise<DayStatistics> {
    if (!(from.getTime() <= to.getTime())) {
      throw new BadRequestException("`from` must be <= `to`");
    }

    const rows = await this.prisma.trackingInterval.findMany({
      where: {
        AND: [
          { endedAt: { not: null } },
          { startedAt: { lte: to } },
          { endedAt: { gte: from } },
          { tracking: { userId } },
        ],
      },
      include: {
        tracking: {
          include: { project: true },
        },
      },
    });

    let workDurationMs = 0;
    let pauseDurationMs = 0;
    const byProject = new Map<
      string,
      { projectName: string; workDurationMs: number }
    >();

    for (const row of rows) {
      const endedAt = row.endedAt;
      if (endedAt == null) continue;
      const durationMs = Math.max(0, endedAt.getTime() - row.startedAt.getTime());
      if (row.type === "work") {
        workDurationMs += durationMs;
        const projectId = row.tracking.projectId;
        const prev = byProject.get(projectId);
        if (prev == null) {
          byProject.set(projectId, {
            projectName: row.tracking.project.name,
            workDurationMs: durationMs,
          });
        } else {
          prev.workDurationMs += durationMs;
        }
      } else {
        pauseDurationMs += durationMs;
      }
    }

    const projects: DayStatisticsProject[] = [...byProject.entries()]
      .map(([id, v]) => ({
        projectId: asProjectId(id),
        projectName: v.projectName,
        workDurationMs: v.workDurationMs,
      }))
      .sort((a, b) => a.projectName.localeCompare(b.projectName));

    return { workDurationMs, pauseDurationMs, projects };
  }
}
```

`zamień na`:

```typescript
import { BadRequestException, Injectable } from "@nestjs/common";
import {
  asProjectId,
  type DayStatistics,
  type DayStatisticsProject,
  type UserId,
} from "@time-tracking/shared";
import { PrismaService } from "../prisma/prisma.service";

type IntervalAggRow = {
  type: "work" | "pause";
  startedAt: Date;
  endedAt: Date | null;
  tracking: {
    projectId: string;
    project: { name: string };
  };
};

@Injectable()
export class StatisticsService {
  constructor(private readonly prisma: PrismaService) {}

  async day(
    userId: UserId,
    from: Date,
    to: Date,
  ): Promise<DayStatistics> {
    if (!(from.getTime() <= to.getTime())) {
      throw new BadRequestException("`from` must be <= `to`");
    }

    const rows = await this.prisma.trackingInterval.findMany({
      where: {
        AND: [
          { endedAt: { not: null } },
          { startedAt: { lte: to } },
          { endedAt: { gte: from } },
          { tracking: { userId } },
        ],
      },
      include: {
        tracking: {
          include: { project: true },
        },
      },
    });

    return this.aggregateClosed(rows);
  }

  async summary(userId: UserId): Promise<DayStatistics> {
    const rows = await this.prisma.trackingInterval.findMany({
      where: {
        endedAt: { not: null },
        tracking: { userId },
      },
      include: {
        tracking: {
          include: { project: true },
        },
      },
    });

    return this.aggregateClosed(rows);
  }

  private aggregateClosed(rows: IntervalAggRow[]): DayStatistics {
    let workDurationMs = 0;
    let pauseDurationMs = 0;
    const byProject = new Map<
      string,
      { projectName: string; workDurationMs: number }
    >();

    for (const row of rows) {
      const endedAt = row.endedAt;
      if (endedAt == null) continue;
      const durationMs = Math.max(
        0,
        endedAt.getTime() - row.startedAt.getTime(),
      );
      if (row.type === "work") {
        workDurationMs += durationMs;
        const projectId = row.tracking.projectId;
        const prev = byProject.get(projectId);
        if (prev == null) {
          byProject.set(projectId, {
            projectName: row.tracking.project.name,
            workDurationMs: durationMs,
          });
        } else {
          prev.workDurationMs += durationMs;
        }
      } else {
        pauseDurationMs += durationMs;
      }
    }

    const projects: DayStatisticsProject[] = [...byProject.entries()]
      .map(([id, v]) => ({
        projectId: asProjectId(id),
        projectName: v.projectName,
        workDurationMs: v.workDurationMs,
      }))
      .sort((a, b) => a.projectName.localeCompare(b.projectName));

    return { workDurationMs, pauseDurationMs, projects };
  }
}
```

#### Refaktor — `apps/api/src/statistics/statistics.controller.ts`

`teraz`:

```typescript
@Controller("statistics")
@UseGuards(AuthGuard)
export class StatisticsController {
  constructor(private readonly statistics: StatisticsService) {}

  @Get("day")
  day(
    @CurrentUser() user: AuthUser,
    @Query() query: DayStatisticsQueryDto,
  ): Promise<DayStatistics> {
    return this.statistics.day(
      user.id,
      new Date(query.from),
      new Date(query.to),
    );
  }
}
```

`zamień na`:

```typescript
@Controller("statistics")
@UseGuards(AuthGuard)
export class StatisticsController {
  constructor(private readonly statistics: StatisticsService) {}

  @Get("day")
  day(
    @CurrentUser() user: AuthUser,
    @Query() query: DayStatisticsQueryDto,
  ): Promise<DayStatistics> {
    return this.statistics.day(
      user.id,
      new Date(query.from),
      new Date(query.to),
    );
  }

  @Get("summary")
  summary(@CurrentUser() user: AuthUser): Promise<DayStatistics> {
    return this.statistics.summary(user.id);
  }
}
```

**Biblioteki / API:** NestJS 12 — `@Get('summary')` na kontrolerze z `@UseGuards(AuthGuard)` (Context7 `/websites/nestjs`: chroniony GET bez query). Izolacja = `user.id` z `@CurrentUser()`.

**Testy:** dopisać do `statistics.service.spec.ts`:

```typescript
describe("StatisticsService.summary", () => {
  it("sums all closed intervals for user without date window", async () => {
    const findMany = jest.fn(async () => [
      {
        type: "work" as const,
        startedAt: new Date("2026-01-01T10:00:00.000Z"),
        endedAt: new Date("2026-01-01T11:00:00.000Z"),
        tracking: {
          projectId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          project: { name: "Alpha" },
        },
      },
      {
        type: "pause" as const,
        startedAt: new Date("2026-02-01T11:00:00.000Z"),
        endedAt: new Date("2026-02-01T11:30:00.000Z"),
        tracking: {
          projectId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          project: { name: "Alpha" },
        },
      },
    ]);
    const service = new StatisticsService({
      trackingInterval: { findMany },
    } as never);

    const result = await service.summary(userId);

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          endedAt: { not: null },
          tracking: { userId },
        },
      }),
    );
    expect(result.workDurationMs).toBe(3_600_000);
    expect(result.pauseDurationMs).toBe(1_800_000);
    expect(result.projects).toEqual([
      {
        projectId: asProjectId("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"),
        projectName: "Alpha",
        workDurationMs: 3_600_000,
      },
    ]);
  });

  it("returns zeros when user has no closed intervals", async () => {
    const findMany = jest.fn(async () => []);
    const service = new StatisticsService({
      trackingInterval: { findMany },
    } as never);
    await expect(service.summary(userId)).resolves.toEqual({
      workDurationMs: 0,
      pauseDurationMs: 0,
      projects: [],
    });
  });
});
```

Istniejące testy `day` zostają — po wyciągnięciu `aggregateClosed` muszą nadal przechodzić.

**DoD kroku:**

- `GET /statistics/summary` chroniony (cookie/Bearer); izolacja per `userId`; zakres = cała historia zamkniętych interwałów; kształt jak day; bez nowych tabel; `day` bez regresji (unit).

---

### KROK 2 — BFF: cienkie proxy odczytu summary

**Status:** `WYKONANY`

**Cel:** Lustrzana ścieżka BFF → Nest bez reguł domenowych — major 22.2, wzorzec Kroku 20.5.2.

**Artefakty:**

- Nowy: `apps/frontend/src/app/api/statistics/summary/route.ts`

**Implementacja**

#### Nowy plik — `apps/frontend/src/app/api/statistics/summary/route.ts`

```typescript
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export async function GET(): Promise<Response> {
  const jar = await cookies();
  const result = await proxyToApi("/statistics/summary", {
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}
```

**Biblioteki / API:** Next.js 16 App Router Route Handler + `cookies()` / `proxyToApi` — jak istniejący `/api/statistics/day`, bez Zod (brak query).

**Testy:** brak osobnego suite BFF w v1 — smoke przez UI.

**DoD kroku:**

- UI może odczytać agregat przez `/api/statistics/summary`; BFF nie sumuje ani nie filtruje.

---

### KROK 3 — UI `/summary`: zwijany blok „Statystyki”

**Status:** `WYKONANY`

**Cel:** Blok pod filtrami, dane z BFF, hide empty, niezależność od filtrów — major 22.3, `SPEC-FRONTEND` F-4; wzorzec Fazy 20.5 bez przepisywania `/home`.

**Artefakty:**

- Nowy: `apps/frontend/src/features/summary/load-summary-statistics.ts`
- Nowy: `apps/frontend/src/features/summary/summary-stats-block.tsx`
- Zmiana: `apps/frontend/src/features/summary/summary-panel.tsx` (wstawka po filtrach)

**Implementacja**

#### Nowy plik — `apps/frontend/src/features/summary/load-summary-statistics.ts`

```typescript
import { parseDayStatistics } from "@/features/day-stats/parse-day-statistics";
import { apiFetch } from "@/lib/api-fetch";
import type { DayStatistics } from "@time-tracking/shared";

export async function loadSummaryStatistics(): Promise<DayStatistics> {
  const res = await apiFetch("/api/statistics/summary");
  if (!res.ok) {
    throw new Error(`statistics/summary ${res.status}`);
  }
  const body: unknown = await res.json();
  const parsed = parseDayStatistics(body);
  if (parsed == null) {
    throw new Error("statistics/summary invalid body");
  }
  return parsed;
}
```

#### Nowy plik — `apps/frontend/src/features/summary/summary-stats-block.tsx`

```typescript
"use client";

import { Icon } from "@iconify/react";
import { useEffect, useState, type ReactElement } from "react";
import { Collapse } from "@/components/ui/collapse";
import { loadSummaryStatistics } from "@/features/summary/load-summary-statistics";
import { cn } from "@/lib/utils";
import type { DayStatistics } from "@time-tracking/shared";

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

function isEmptyAggregate(stats: DayStatistics): boolean {
  return (
    stats.workDurationMs === 0 &&
    stats.pauseDurationMs === 0 &&
    stats.projects.length === 0
  );
}

export function SummaryStatsBlock(): ReactElement | null {
  const [open, setOpen] = useState(false);
  const [stats, setStats] = useState<DayStatistics | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const next = await loadSummaryStatistics();
        if (!cancelled) setStats(next);
      } catch {
        // hide block on first-load failure (no last-good yet)
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready || stats == null || isEmptyAggregate(stats)) return null;

  return (
    <section
      data-testid="summary-stats"
      className="mt-5 text-left"
      aria-label="Statystyki"
    >
      <button
        type="button"
        data-testid="summary-stats-toggle"
        className="flex w-full items-center justify-between gap-2 text-left"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="font-(family-name:--font-display) text-lg font-semibold tracking-tight">
          Statystyki
        </span>
        <Icon
          icon="lucide:chevron-down"
          className={cn(
            "size-5 shrink-0 text-muted-foreground transition-transform duration-200 ease-out",
            open && "rotate-180",
          )}
          aria-hidden
        />
      </button>

      <Collapse open={open}>
        <div data-testid="summary-stats-body" className="mt-3 space-y-2 text-sm">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-[calc(var(--radius)+2px)] border border-border bg-muted/50 px-3 py-3">
              <div className="text-xs tracking-[0.06em] text-muted-foreground uppercase">
                Czas pracy
              </div>
              <div className="mt-1 font-(family-name:--font-display) text-lg tabular-nums text-foreground">
                {formatDuration(stats.workDurationMs)}
              </div>
            </div>
            <div className="rounded-[calc(var(--radius)+2px)] border border-border bg-muted/50 px-3 py-3">
              <div className="text-xs tracking-[0.06em] text-muted-foreground uppercase">
                Przerwy
              </div>
              <div className="mt-1 font-(family-name:--font-display) text-lg tabular-nums text-foreground">
                {formatDuration(stats.pauseDurationMs)}
              </div>
            </div>
          </div>
          {stats.projects.length > 0 ? (
            <div className="mt-2 rounded-[calc(var(--radius)+2px)] border border-border bg-muted/50 px-3 py-3">
              <div className="text-xs tracking-[0.06em] text-muted-foreground uppercase">
                Projekty
              </div>
              <ul className="mt-2 divide-y divide-border">
                {stats.projects.map((p) => (
                  <li
                    key={p.projectId}
                    data-testid="summary-stats-project"
                    className="flex justify-between gap-3 py-2 first:pt-0 last:pb-0"
                  >
                    <span className="min-w-0 truncate text-foreground">
                      {p.projectName}
                    </span>
                    <span className="shrink-0 font-(family-name:--font-display) tabular-nums text-foreground">
                      {formatDuration(p.workDurationMs)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </Collapse>
    </section>
  );
}
```

#### Refaktor — `apps/frontend/src/features/summary/summary-panel.tsx`

1. Import na górze (przy pozostałych `@/features/...`):

`teraz` (fragment importów katalogu / typów):

```typescript
import type {
  CatalogEmployer,
  CatalogProject,
} from "@/features/catalog/catalog.types";
import type { IntervalsListResult } from "@/features/summary/summary.types";
```

`zamień na`:

```typescript
import type {
  CatalogEmployer,
  CatalogProject,
} from "@/features/catalog/catalog.types";
import { SummaryStatsBlock } from "@/features/summary/summary-stats-block";
import type { IntervalsListResult } from "@/features/summary/summary.types";
```

2. Po zamknięciu siatki filtrów (`</div>` kończące `mt-4 grid …`), **przed** listą mobilną (`<ul className="mt-4 flex …">`):

`teraz`:

```tsx
      </div>

      <ul className="mt-4 flex flex-col gap-2 md:hidden">
```

`zamień na`:

```tsx
      </div>

      <SummaryStatsBlock />

      <ul className="mt-4 flex flex-col gap-2 md:hidden">
```

**Uwagi implementacyjne (KROK 3):**

- Fetch bloku **nie** zależy od `filters` / `page` / `load()` listy — osobny `useEffect([])`.
- Hide empty = odpowiedź z samymi zerami / pustymi projektami (cała historia zamkniętych = pusta).
- Refetch po mutacjach Tracking na `/summary` **poza** tym wycinkiem (major / SPEC nie wymagają w F22).
- `formatDuration` zduplikowany lokalnie jak w `DailyStatsBlock` — bez wspólnego helpera „na później”.

**Biblioteki / API:** React 19 `useState` / `useEffect`; istniejący `Collapse` + Iconify — jak `DailyStatsBlock`.

**Testy:** brak unitów komponentów (`SPEC-TESTY` F-4). Smoke: zalogowany użytkownik z historią → blok pod filtrami; pusty user → brak bloku; zmiana filtrów listy nie zmienia wartości w bloku.

**DoD kroku:**

- Blok widoczny przy niepustym agregacie historii; domyślnie zwinięty; etykiety „Czas pracy” / „Przerwy” / „Projekty”; dane z BFF; bez sumowania tabeli; bez zależności od filtrów; brak trasy `/stats`; brak regresji „Statystyk dziennych” na `/home`.

---

#### Propozycja commit message

```text
feat(summary): add whole-history statistics block on /summary

Expose GET /statistics/summary through BFF so /summary can show work/pause
aggregates without summing the filtered table.
```

---

## Weryfikacja wycinka

| Kryterium | Jak sprawdzić |
|-----------|----------------|
| `GET /statistics/summary` | Unit `StatisticsService.summary`; ręcznie 401 bez sesji |
| Kształt jak day | Te same pola `DayStatistics`; parser `parseDayStatistics` |
| BFF proxy | `GET /api/statistics/summary` → Nest |
| UI layout | filtry → „Statystyki” → tabela; collapse domyślnie zamknięty |
| Hide empty | User bez zamkniętych interwałów → brak `data-testid="summary-stats"` |
| Niezależność filtrów | Zmiana projektu/dat/pageSize nie zmienia bloku |
| Bez regresji day / `/home` | Istniejące testy `day` + wizualnie „Statystyki dzienne” |
| Zgodność docs/SPEC | F-15 / F-4; §6a″; bez `/stats` |

---

## Ślad do major (po implementacji — poza tą sesją)

Po realnej implementacji (ręcznie / `/feature-implementation`) do oznaczenia w `time-tracking-app_major_plan.md`:

- Faza 22 → `WYKONANY`
- Kroki 22.1, 22.2, 22.3 → `WYKONANY`

Ten skill **nie** zmienia major. Faza 21 pozostaje jak jest (świadomie pominięta); Faza 9 nadal `ODŁOŻONA`.
