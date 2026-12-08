# Time Tracking App — feature plan: Faza 20.5 statystyki dzienne na `/home`

**Kotwica major:** Faza 20.5 — Statystyki dzienne na `/home` (kroki 20.5.1–20.5.3)  
**Źródła:** `docs/dokumentacja_koncepcyjna.md`, `docs/frontend_ux.md`, `docs/dokumentacja_komunikacji.md`, `docs/data_flow.md`, `docs/dictionary.md`, `docs/architektura.md`; `spec/SPEC-KOMUNIKACJA.md` (F-1, F-14), `SPEC-FRONTEND.md` (F-1, F-10), `SPEC-TESTY.md`; major `time-tracking-app_major_plan.md`  
**Plik:** `feature-plans/time-tracking-app_feature_plan_faza-20-5-home-daily-stats.md`  
**Statusy kroków:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

**Uwaga wejścia:** Faza 9 major ma status `ODŁOŻONA` — świadome odłożenie potwierdzone w sesji feature planu; ten wycinek **nie** implementuje mutacji Tracking / update-delete wiersza Sheets.

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Cała Faza 20.5 major: moduł API `statistics` + `GET /statistics/day`, BFF proxy, zwijany blok na `/home` |
| Poza zakresem | Trasa `/stats`, dalsze `/statistics/*`, migracje DB, Faza 9, Task / select Task (Faza 21), zmiana kontraktu SSE feedu |
| Pass rozwojowy | Shared kontrakt → API → BFF → UI (hoist `useDayFeed` + blok + refetch). **Brak przesunięć** względem major 20.5.1→20.5.2→20.5.3 |
| Biblioteki | NestJS 12 `@Controller` / `@Get` / `@Query` / `@UseGuards` + `class-validator` (Context7 `/websites/nestjs`); Prisma 6 `findMany` jak `IntervalsService`; Zod 4 w BFF; Next 16 App Router Route Handler |

---

## Założenia

- Normy: `SPEC-KOMUNIKACJA` F-1 / F-14; `SPEC-FRONTEND` F-1 / F-10; `docs/data_flow.md` §6a′; `docs/frontend_ux.md` (`/home`).
- **Doba lokalna:** UI liczy granice tym samym `localDayBounds()` co feed; API dostaje wymagane query `from` + `to` (ISO-8601). Bez osobnego magazynu strefy czasowej użytkownika.
- **Overlap:** interwał wchodzi do agregatu, gdy `startedAt <= to` oraz `endedAt >= from` (jak `isInLocalDay` w feedzie) — **nie** filtr sam po `startedAt` jak listowanie `/intervals`.
- **Tylko zamknięte** interwały (`endedAt != null`) — spójnie z SSE feedu (publish po domknięciu).
- **Czas:** pełne `durationMs = endedAt - startedAt` (bez przycinania do granic doby).
- **Odpowiedź:** `workDurationMs`, `pauseDurationMs`, `projects[]` (`projectId`, `projectName`, `workDurationMs`); **bez** liczby interwałów.
- **UI:** timer → select Projekt → blok „Statystyki dzienne” → feed; domyślnie zwinięty; ukryty gdy feed ma 0 elementów doby; metryki wyłącznie z BFF/`GET /statistics/day`; po zdarzeniu SSE / odświeżeniu snapshota — ponowny odczyt agregatu.
- **Typy:** brandowane `ProjectId` w shared; bez `any`. Frontend: bez unitów komponentów (`SPEC-TESTY` F-4) — unit serwisu API.

---

## FAZA 1 — Statystyki dzienne na `/home`

Mapowanie: major 20.5.1–20.5.3.

### KROK 1 — API: moduł `statistics` + `GET /statistics/day`

**Status:** `WYKONANY`

**Cel:** Moduł Nest `statistics` z chronionym agregatem bieżącej doby lokalnej (okno z query) z istniejących interwałów — `SPEC-KOMUNIKACJA` F-14, major 20.5.1.

**Artefakty:**

- Nowy: `packages/shared/src/statistics/index.ts`
- Zmiana: `packages/shared/src/index.ts` (re-export)
- Nowy: `apps/api/src/statistics/dto/day-statistics-query.dto.ts`
- Nowy: `apps/api/src/statistics/statistics.service.ts`
- Nowy: `apps/api/src/statistics/statistics.controller.ts`
- Nowy: `apps/api/src/statistics/statistics.module.ts`
- Nowy: `apps/api/src/statistics/statistics.service.spec.ts`
- Zmiana: `apps/api/src/app.module.ts` (import `StatisticsModule`)

**Implementacja**

#### Nowy plik — `packages/shared/src/statistics/index.ts`

```typescript
import type { ProjectId } from "../ids";

export type DayStatisticsProject = {
  projectId: ProjectId;
  projectName: string;
  workDurationMs: number;
};

/** Agregat bieżącej doby lokalnej (`GET /statistics/day`). */
export type DayStatistics = {
  workDurationMs: number;
  pauseDurationMs: number;
  projects: DayStatisticsProject[];
};
```

#### Refaktor — `packages/shared/src/index.ts`

`teraz` (fragment eksportów day-feed):

```typescript
export type { DayFeedEvent, DayFeedInterval } from "./day-feed";
```

`zamień na`:

```typescript
export type { DayFeedEvent, DayFeedInterval } from "./day-feed";

export type {
  DayStatistics,
  DayStatisticsProject,
} from "./statistics";
```

#### Nowy plik — `apps/api/src/statistics/dto/day-statistics-query.dto.ts`

```typescript
import { IsISO8601 } from "class-validator";

export class DayStatisticsQueryDto {
  @IsISO8601()
  from!: string;

  @IsISO8601()
  to!: string;
}
```

#### Nowy plik — `apps/api/src/statistics/statistics.service.ts`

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

#### Nowy plik — `apps/api/src/statistics/statistics.controller.ts`

```typescript
import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import type { DayStatistics } from "@time-tracking/shared";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { AuthUser } from "../auth/auth-user";
import { DayStatisticsQueryDto } from "./dto/day-statistics-query.dto";
import { StatisticsService } from "./statistics.service";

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

#### Nowy plik — `apps/api/src/statistics/statistics.module.ts`

```typescript
import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { StatisticsController } from "./statistics.controller";
import { StatisticsService } from "./statistics.service";

@Module({
  imports: [AuthModule],
  controllers: [StatisticsController],
  providers: [StatisticsService],
})
export class StatisticsModule {}
```

#### Refaktor — `apps/api/src/app.module.ts`

`teraz` (fragment importów modułów):

```typescript
import { DayFeedModule } from "./day-feed/day-feed.module";
import { ExportModule } from "./export/export.module";
import { TrackingModule } from "./tracking/tracking.module";
```

`zamień na`:

```typescript
import { DayFeedModule } from "./day-feed/day-feed.module";
import { ExportModule } from "./export/export.module";
import { StatisticsModule } from "./statistics/statistics.module";
import { TrackingModule } from "./tracking/tracking.module";
```

W tablicy `imports` modułu (obok `ExportModule`):

`teraz`:

```typescript
    ExportModule,
    SheetsModule,
```

`zamień na`:

```typescript
    ExportModule,
    StatisticsModule,
    SheetsModule,
```

#### Nowy plik — `apps/api/src/statistics/statistics.service.spec.ts`

```typescript
import { jest } from "@jest/globals";
import { BadRequestException } from "@nestjs/common";
import { asProjectId, asUserId } from "@time-tracking/shared";
import { StatisticsService } from "./statistics.service";

const userId = asUserId("11111111-1111-4111-8111-111111111111");
const from = new Date("2026-03-08T00:00:00.000Z");
const to = new Date("2026-03-08T23:59:59.999Z");

describe("StatisticsService.day", () => {
  it("sums work/pause and per-project work for closed intervals in window", async () => {
    const findMany = jest.fn(async () => [
      {
        type: "work" as const,
        startedAt: new Date("2026-03-08T10:00:00.000Z"),
        endedAt: new Date("2026-03-08T11:00:00.000Z"),
        tracking: {
          projectId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          project: { name: "Alpha" },
        },
      },
      {
        type: "pause" as const,
        startedAt: new Date("2026-03-08T11:00:00.000Z"),
        endedAt: new Date("2026-03-08T11:15:00.000Z"),
        tracking: {
          projectId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          project: { name: "Alpha" },
        },
      },
      {
        type: "work" as const,
        startedAt: new Date("2026-03-08T12:00:00.000Z"),
        endedAt: new Date("2026-03-08T12:30:00.000Z"),
        tracking: {
          projectId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
          project: { name: "Beta" },
        },
      },
    ]);
    const service = new StatisticsService({
      trackingInterval: { findMany },
    } as never);

    const result = await service.day(userId, from, to);

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: expect.any(Array),
        }),
      }),
    );
    expect(result.workDurationMs).toBe(3_600_000 + 1_800_000);
    expect(result.pauseDurationMs).toBe(900_000);
    expect(result.projects).toEqual([
      {
        projectId: asProjectId("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"),
        projectName: "Alpha",
        workDurationMs: 3_600_000,
      },
      {
        projectId: asProjectId("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"),
        projectName: "Beta",
        workDurationMs: 1_800_000,
      },
    ]);
  });

  it("rejects from > to", async () => {
    const service = new StatisticsService({
      trackingInterval: { findMany: jest.fn() },
    } as never);
    await expect(service.day(userId, to, from)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
```

**Biblioteki / API:** NestJS `@Controller('statistics')` + `@Get('day')` + `@Query()` + `@UseGuards(AuthGuard)` (Context7 `/websites/nestjs`); walidacja query jak `ListIntervalsQueryDto` (`IsISO8601`); Prisma `findMany` + agregacja w pamięci (bez nowych tabel).

**Testy:** unit `statistics.service.spec.ts` jak wyżej.

**DoD kroku:**

- `GET /statistics/day?from=&to=` z cookie/Bearer zwraca sumy `work`/`pause` + listę per projekt dla `work`.
- Izolacja `userId`; brak sesji → 401; `from`/`to` wymagane i walidowane; brak migracji / nowych tabel.
- Unit serwisu przechodzi w `pnpm test` (api).

---

### KROK 2 — BFF: cienkie proxy odczytu dziennego

**Status:** `WYKONANY`

**Cel:** Lustrzana ścieżka BFF → Nest bez reguł domenowych — major 20.5.2, `SPEC-KOMUNIKACJA` F-14 (BFF proxy).

**Artefakty:**

- Nowy: `apps/frontend/src/app/api/statistics/day/route.ts`

**Implementacja**

#### Nowy plik — `apps/frontend/src/app/api/statistics/day/route.ts`

```typescript
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

const DayStatisticsQuery = z.object({
  from: z.iso.datetime({ offset: true }),
  to: z.iso.datetime({ offset: true }),
});

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const raw = Object.fromEntries(url.searchParams.entries());
  const parsed = DayStatisticsQuery.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid statistics/day query", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const qs = new URLSearchParams({
    from: parsed.data.from,
    to: parsed.data.to,
  });
  const jar = await cookies();
  const result = await proxyToApi(`/statistics/day?${qs.toString()}`, {
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}
```

**Biblioteki / API:** Zod 4 `z.iso.datetime({ offset: true })` jak `/api/intervals`; `proxyToApi` bez sumowania.

**Testy:** brak osobnego suite BFF w v1 — pokrycie przez użycie z UI / ręczny smoke.

**DoD kroku:**

- UI może wołać `/api/statistics/day?from&to`; BFF waliduje query i proxy do Nest; bez filtrów domenowych.

---

### KROK 3 — UI `/home`: zwijany blok + ukrycie pustej doby + refetch po SSE

**Status:** `WYKONANY`

**Cel:** Blok „Statystyki dzienne” między selectem a feedem; dane z BFF; refetch po feedzie — major 20.5.3, `SPEC-FRONTEND` F-10.

**Artefakty:**

- Nowy: `apps/frontend/src/features/day-stats/parse-day-statistics.ts`
- Nowy: `apps/frontend/src/features/day-stats/load-day-statistics.ts`
- Nowy: `apps/frontend/src/features/day-stats/daily-stats-block.tsx`
- Zmiana: `apps/frontend/src/features/day-feed/use-day-feed.ts` (`revision`)
- Zmiana: `apps/frontend/src/features/day-feed/day-feed-list.tsx` (props zamiast własnego hooka)
- Zmiana: `apps/frontend/src/features/tracking/tracking-panel.tsx` (hoist hooka + wstawka bloku)

**Implementacja**

#### Nowy plik — `apps/frontend/src/features/day-stats/parse-day-statistics.ts`

```typescript
import { asProjectId, type DayStatistics } from "@time-tracking/shared";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function parseDayStatistics(raw: unknown): DayStatistics | null {
  if (!isRecord(raw)) return null;
  if (
    typeof raw.workDurationMs !== "number" ||
    typeof raw.pauseDurationMs !== "number" ||
    !Array.isArray(raw.projects)
  ) {
    return null;
  }
  const projects = [];
  for (const item of raw.projects) {
    if (!isRecord(item)) return null;
    if (
      typeof item.projectId !== "string" ||
      typeof item.projectName !== "string" ||
      typeof item.workDurationMs !== "number"
    ) {
      return null;
    }
    projects.push({
      projectId: asProjectId(item.projectId),
      projectName: item.projectName,
      workDurationMs: item.workDurationMs,
    });
  }
  return {
    workDurationMs: raw.workDurationMs,
    pauseDurationMs: raw.pauseDurationMs,
    projects,
  };
}
```

#### Nowy plik — `apps/frontend/src/features/day-stats/load-day-statistics.ts`

```typescript
import { localDayBounds } from "@/features/day-feed/day-bounds";
import { parseDayStatistics } from "@/features/day-stats/parse-day-statistics";
import { apiFetch } from "@/lib/api-fetch";
import type { DayStatistics } from "@time-tracking/shared";

export async function loadDayStatistics(
  now: Date = new Date(),
): Promise<DayStatistics> {
  const bounds = localDayBounds(now);
  const qs = new URLSearchParams({
    from: bounds.from,
    to: bounds.to,
  });
  const res = await apiFetch(`/api/statistics/day?${qs.toString()}`);
  if (!res.ok) {
    throw new Error(`statistics/day ${res.status}`);
  }
  const body: unknown = await res.json();
  const parsed = parseDayStatistics(body);
  if (parsed == null) {
    throw new Error("statistics/day invalid body");
  }
  return parsed;
}
```

#### Nowy plik — `apps/frontend/src/features/day-stats/daily-stats-block.tsx`

```typescript
"use client";

import { Icon } from "@iconify/react";
import { useEffect, useState, type ReactElement } from "react";
import { loadDayStatistics } from "@/features/day-stats/load-day-statistics";
import type { DayStatistics } from "@time-tracking/shared";

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

export function DailyStatsBlock({
  visible,
  revision,
  dayKey,
}: {
  visible: boolean;
  revision: number;
  dayKey: string;
}): ReactElement | null {
  const [open, setOpen] = useState(false);
  const [stats, setStats] = useState<DayStatistics | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible) {
      setStats(null);
      setOpen(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        const next = await loadDayStatistics();
        if (!cancelled) setStats(next);
      } catch {
        if (!cancelled) setStats(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [visible, revision, dayKey]);

  if (!visible) return null;

  return (
    <section
      data-testid="daily-stats"
      className="mt-5 text-left"
      aria-label="Statystyki dzienne"
    >
      <button
        type="button"
        data-testid="daily-stats-toggle"
        className="flex w-full items-center justify-between gap-2 text-left"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <h2 className="font-(family-name:--font-display) text-lg font-semibold tracking-tight">
          Statystyki dzienne
        </h2>
        <Icon
          icon={open ? "lucide:chevron-up" : "lucide:chevron-down"}
          className="size-5 shrink-0 text-muted-foreground"
          aria-hidden
        />
      </button>

      {open ? (
        <div data-testid="daily-stats-body" className="mt-3 space-y-2 text-sm">
          {loading && stats == null ? (
            <p className="text-muted-foreground">Ładowanie…</p>
          ) : stats == null ? (
            <p className="text-muted-foreground">Nie udało się wczytać</p>
          ) : (
            <>
              <p>
                Praca:{" "}
                <span className="font-(family-name:--font-display) tabular-nums">
                  {formatDuration(stats.workDurationMs)}
                </span>
              </p>
              <p>
                Pauza:{" "}
                <span className="font-(family-name:--font-display) tabular-nums">
                  {formatDuration(stats.pauseDurationMs)}
                </span>
              </p>
              {stats.projects.length > 0 ? (
                <ul className="mt-2 divide-y divide-border border-t border-border">
                  {stats.projects.map((p) => (
                    <li
                      key={p.projectId}
                      data-testid="daily-stats-project"
                      className="flex justify-between gap-3 py-2"
                    >
                      <span>{p.projectName}</span>
                      <span className="font-(family-name:--font-display) tabular-nums text-foreground">
                        {formatDuration(p.workDurationMs)} pracy
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </section>
  );
}
```

#### Refaktor — `apps/frontend/src/features/day-feed/use-day-feed.ts`

Dodaj `revision` (licznik snapshota + upsert), żeby blok stats refetchował bez drugiej sesji EventSource.

`teraz` (sygnatura zwrotna):

```typescript
export function useDayFeed(): {
  items: DayFeedListItem[];
  error: string | null;
  loading: boolean;
  dayKey: string;
} {
  const [items, setItems] = useState<DayFeedListItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [dayKey, setDayKey] = useState(() => localDayBounds().dayKey);
```

`zamień na`:

```typescript
export function useDayFeed(): {
  items: DayFeedListItem[];
  error: string | null;
  loading: boolean;
  dayKey: string;
  revision: number;
} {
  const [items, setItems] = useState<DayFeedListItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [dayKey, setDayKey] = useState(() => localDayBounds().dayKey);
  const [revision, setRevision] = useState(0);
```

W `applySnapshot` po udanym `setItems`:

`teraz`:

```typescript
        setDayKey(snap.dayKey);
        setItems(snap.items);
        return true;
```

`zamień na`:

```typescript
        setDayKey(snap.dayKey);
        setItems(snap.items);
        setRevision((n) => n + 1);
        return true;
```

W handlerze `day-feed` po udanym parse (na końcu gałęzi upsert, po `setItems`):

`teraz`:

```typescript
        setItems((prev) => {
          const kept = prev.filter((x) => isInLocalDay(x, bounds));
          if (!inDay) return kept;
          return mergeUpsert(kept, parsed.interval);
        });
```

`zamień na`:

```typescript
        setItems((prev) => {
          const kept = prev.filter((x) => isInLocalDay(x, bounds));
          if (!inDay) return kept;
          return mergeUpsert(kept, parsed.interval);
        });
        setRevision((n) => n + 1);
```

Na końcu hooka:

`teraz`:

```typescript
  return { items, error, loading, dayKey };
}
```

`zamień na`:

```typescript
  return { items, error, loading, dayKey, revision };
}
```

Przy rollover doby (`setItems([])`) także:

`zamień` fragment:

```typescript
          setDayKey(bounds.dayKey);
          setItems([]);
          scheduleRollover();
```

na:

```typescript
          setDayKey(bounds.dayKey);
          setItems([]);
          setRevision((n) => n + 1);
          scheduleRollover();
```

#### Refaktor — `apps/frontend/src/features/day-feed/day-feed-list.tsx`

`teraz`:

```typescript
"use client";

import type { ReactElement } from "react";
import { useDayFeed } from "@/features/day-feed/use-day-feed";
```

oraz

```typescript
export function DayFeedList(): ReactElement {
  const { items, loading } = useDayFeed();
```

`zamień na`:

```typescript
"use client";

import type { ReactElement } from "react";
import type { DayFeedListItem } from "@/features/day-feed/day-feed.types";
```

oraz

```typescript
export function DayFeedList({
  items,
  loading,
}: {
  items: DayFeedListItem[];
  loading: boolean;
}): ReactElement {
```

(reszta renderu bez zmian — używa `items` / `loading` z propsów).

#### Refaktor — `apps/frontend/src/features/tracking/tracking-panel.tsx`

Dodaj importy:

```typescript
import { DailyStatsBlock } from "@/features/day-stats/daily-stats-block";
import { DayFeedList } from "@/features/day-feed/day-feed-list";
import { useDayFeed } from "@/features/day-feed/use-day-feed";
```

(jeśli `DayFeedList` już jest importowany — zostaw jeden import; dodaj pozostałe).

W ciele `TrackingPanel`, przed `return`:

```typescript
  const dayFeed = useDayFeed();
```

`teraz` (koniec JSX — select, potem feed):

```typescript
      </div>

      <DayFeedList />
    </div>
  );
}
```

`zamień na`:

```typescript
      </div>

      <DailyStatsBlock
        visible={!dayFeed.loading && dayFeed.items.length > 0}
        revision={dayFeed.revision}
        dayKey={dayFeed.dayKey}
      />

      <DayFeedList items={dayFeed.items} loading={dayFeed.loading} />
    </div>
  );
}
```

**Biblioteki / API:** istniejący `apiFetch` + `localDayBounds`; Iconify już w frontendzie; bez nowego pakietu Collapsible.

**Testy:** brak unitów UI (`SPEC-TESTY` F-4); smoke: po pauzie/stopie blok się odświeża, przy pustej dobie znika.

**DoD kroku:**

- Układ: timer → select Projekt → „Statystyki dzienne” → feed.
- Blok ukryty przy 0 interwałach doby; domyślnie zwinięty; po rozwinięciu widać sumy + wiersze per projekt (`… pracy`).
- Metryki z `/api/statistics/day`; refetch przy `revision` / zmianie `dayKey`; brak lokalnego sumowania feedu; brak trasy `/stats`.

---

#### Propozycja commit message

```text
feat(statistics): add daily aggregate on home with collapse UI

Expose GET /statistics/day from closed intervals for the client local-day
window and refresh the home block after day-feed SSE updates.
```

---

## Weryfikacja wycinka

| Kryterium | Jak sprawdzić |
|-----------|----------------|
| `GET /statistics/day` auth + izolacja | Cookie/Bearer; cudzy `userId` nie widać; unit serwisu |
| Metryki | work + pause + per projekt tylko work; bez count interwałów |
| Bez migracji | brak zmian `schema.prisma` |
| BFF cienki | Zod + `proxyToApi` tylko |
| UI układ / collapse / hide | `/home` wg `SPEC-FRONTEND` F-10 |
| Refetch po SSE | `revision` rośnie na upsert/snapshot → reload agregatu |
| Zgodność docs/SPEC | F-14 komunikacja; F-10 frontend; §6a′ data_flow |
| Poza zakresem | brak `/stats`, brak Task, brak Fazy 9 |

---

## Ślad do major (po implementacji — poza tą sesją)

| Pozycja major | Po implementacji |
|---------------|------------------|
| Faza 20.5 | `WYKONANY` |
| Krok 20.5.1 | `WYKONANY` |
| Krok 20.5.2 | `WYKONANY` |
| Krok 20.5.3 | `WYKONANY` |

Ten skill **nie** zmienia major. Implementacja kodu = opcjonalnie ręczne `/feature-implementation`.
