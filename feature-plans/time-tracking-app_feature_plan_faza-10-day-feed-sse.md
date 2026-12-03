# Time Tracking App — feature plan: Faza 10 feed dnia + SSE na `/home`

**Kotwica major:** Faza 10 — Feed dnia + SSE na `/home` (kroki 10.1–10.2)  
**Źródła:** `docs/frontend_ux.md`, `docs/data_flow.md`, `docs/dokumentacja_komunikacji.md`, `docs/dictionary.md`, `docs/testy.md`; `spec/SPEC-FRONTEND.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-TESTY.md`; major `time-tracking-app_major_plan.md`  
**Plik:** `feature-plans/time-tracking-app_feature_plan_faza-10-day-feed-sse.md`  
**Statusy kroków:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

**Uwaga wejścia:** Faza 9 major ma status `ODŁOŻONA` — świadoma decyzja zleceniodawcy; ten wycinek **nie** implementuje mutacji Tracking / `remove` w SSE. Emisja w zakresie Fazy 10 = `stop` / `pause` / `resume` (domknięcie interwału).

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Cała Faza 10 major: `GET /events/day-feed` (SSE) + lista newest-first pod selectem Projekt na `/home` |
| Poza zakresem | Mutacje Tracking / `sheets.update-row` / `sheets.delete-row` / UI edit-delete `/summary` (Faza 9), `/export` (Faza 11), multi-user F12, `User.googleRefreshToken` (Faza 13), polling / WebSocket, bezpośredni EventSource na port Nest (CORS) |
| Pass rozwojowy | Hub + typ zdarzenia → `@Sse` → emit z `TrackingService` → BFF stream → UI. Emisji z PATCH/DELETE **brak** (F9 odłożona) |
| Biblioteki | NestJS 12 `@Sse` + `Observable<MessageEvent>` (Context7 `/websites/nestjs`); RxJS 7 już w `apps/api`; Next.js 16 App Router — `Response` ze streamem; istniejący `GET /intervals` + BFF |

---

## Założenia

- Normy: `SPEC-KOMUNIKACJA` F-1 (fragment SSE), F-12; `SPEC-FRONTEND` F-10; `docs/data_flow.md` §6a; `docs/frontend_ux.md` (feed pod selectem).
- **Doba lokalna na kliencie:** granice dnia liczy UI; snapshot = `GET /intervals?from&to&pageSize=100` (BFF już jest); SSE niesie `upsert` zamkniętego interwału; UI filtruje do bieżącej doby i czyści przy zmianie `dayKey`.
- **Transport:** EventSource → same-origin BFF `/api/events/day-feed` → Nest `/events/day-feed` (cookie forward). Bez `NEXT_PUBLIC_API_URL` / CORS credentials.
- **Payload:** wyłącznie `{ op: "upsert", interval: DayFeedInterval }` (`remove` = Faza 9).
- **Emisja teraz:** po udanym `stop`, `pause`, `resume` — publish zamkniętego interwału (tego z ustawionym `endedAt` w tej akcji).
- Select Projekt **nie** filtruje feedu (tylko start trackingu) — bez zmian semantyki selecta.
- Typy: brandowane ID w payloadzie shared; bez `any`. Frontend v1: bez unitów komponentów (`SPEC-TESTY` F-4) — unit hub + emit w api.

---

## FAZA 1 — Kontrakt SSE feedu dnia

Mapowanie: major 10.1.

### KROK 1 — Typ zdarzenia w shared + DayFeed hub

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Wspólny kontrakt zdarzenia SSE i in-process pub/sub per `userId` — baza pod `@Sse` i emit z trackingu (`SPEC-KOMUNIKACJA` F-12, `docs/data_flow.md` §6a).

**Artefakty:**

- Nowy: `packages/shared/src/day-feed/index.ts`
- Zmiana: `packages/shared/src/index.ts` (re-export)
- Nowy: `apps/api/src/day-feed/day-feed.hub.ts`
- Nowy: `apps/api/src/day-feed/day-feed.module.ts`

**Implementacja**

#### Nowy plik — `packages/shared/src/day-feed/index.ts`

```typescript
import type {
  EmployerId,
  ProjectId,
  TrackingId,
  TrackingIntervalId,
} from "../ids";
import type { IntervalType } from "../session";

/** Zamknięty interwał w evencie feedu dnia (SSE). */
export type DayFeedInterval = {
  id: TrackingIntervalId;
  trackingId: TrackingId;
  projectId: ProjectId;
  projectName: string;
  employerId: EmployerId;
  employerName: string;
  type: IntervalType;
  startedAt: string;
  endedAt: string;
  durationMs: number;
};

/** Faza 10: tylko upsert. `remove` dojdzie z mutacjami Tracking (Faza 9). */
export type DayFeedEvent = {
  op: "upsert";
  interval: DayFeedInterval;
};
```

#### Refaktor — `packages/shared/src/index.ts`

**teraz** (koniec pliku — eksporty sheets):

```typescript
export type {
  AppendSessionRowInput,
  CreateSpreadsheetInput,
  CreateSpreadsheetResult,
  DeleteSpreadsheetInput,
  SheetsCreateJobPayload,
  SheetsDeleteJobPayload,
  SheetsPort,
  SheetsSyncJobPayload,
} from "./sheets";
```

**zamień na:**

```typescript
export type {
  AppendSessionRowInput,
  CreateSpreadsheetInput,
  CreateSpreadsheetResult,
  DeleteSpreadsheetInput,
  SheetsCreateJobPayload,
  SheetsDeleteJobPayload,
  SheetsPort,
  SheetsSyncJobPayload,
} from "./sheets";

export type { DayFeedEvent, DayFeedInterval } from "./day-feed";
```

#### Nowy plik — `apps/api/src/day-feed/day-feed.hub.ts`

```typescript
import { Injectable } from "@nestjs/common";
import { filter, map, type Observable, Subject } from "rxjs";
import type { DayFeedEvent, UserId } from "@time-tracking/shared";
import type { MessageEvent } from "@nestjs/common";

type BusItem = {
  userId: UserId;
  event: DayFeedEvent;
};

@Injectable()
export class DayFeedHub {
  private readonly bus = new Subject<BusItem>();

  publish(userId: UserId, event: DayFeedEvent): void {
    this.bus.next({ userId, event });
  }

  stream(userId: UserId): Observable<MessageEvent> {
    return this.bus.pipe(
      filter((item) => item.userId === userId),
      map((item) => ({
        type: "day-feed",
        data: item.event,
      })),
    );
  }
}
```

#### Nowy plik — `apps/api/src/day-feed/day-feed.module.ts`

```typescript
import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { DayFeedHub } from "./day-feed.hub";

@Module({
  imports: [AuthModule],
  providers: [DayFeedHub],
  exports: [DayFeedHub],
})
export class DayFeedModule {}
```

**DoD kroku:**

- `@time-tracking/shared` eksportuje `DayFeedEvent` / `DayFeedInterval`.
- `DayFeedHub.publish` + `stream` filtruje po `userId`.
- Moduł eksportuje hub pod import w `TrackingModule`.

---

### KROK 2 — `GET /events/day-feed` (`@Sse`) + AuthGuard

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Chroniony endpoint SSE zgodny z `docs/dokumentacja_komunikacji.md` i Nest 12 `@Sse` (Context7).

**Artefakty:**

- Nowy: `apps/api/src/day-feed/day-feed.controller.ts`
- Zmiana: `apps/api/src/day-feed/day-feed.module.ts` (controllers)
- Zmiana: `apps/api/src/app.module.ts`

**Implementacja**

#### Nowy plik — `apps/api/src/day-feed/day-feed.controller.ts`

```typescript
import { Controller, Sse, UseGuards } from "@nestjs/common";
import type { MessageEvent } from "@nestjs/common";
import type { Observable } from "rxjs";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { AuthUser } from "../auth/auth-user";
import { DayFeedHub } from "./day-feed.hub";

@Controller("events")
@UseGuards(AuthGuard)
export class DayFeedController {
  constructor(private readonly hub: DayFeedHub) {}

  @Sse("day-feed")
  dayFeed(@CurrentUser() user: AuthUser): Observable<MessageEvent> {
    return this.hub.stream(user.id);
  }
}
```

#### Refaktor — `apps/api/src/day-feed/day-feed.module.ts`

**teraz:**

```typescript
@Module({
  imports: [AuthModule],
  providers: [DayFeedHub],
  exports: [DayFeedHub],
})
export class DayFeedModule {}
```

**zamień na:**

```typescript
import { DayFeedController } from "./day-feed.controller";
import { DayFeedHub } from "./day-feed.hub";

@Module({
  imports: [AuthModule],
  controllers: [DayFeedController],
  providers: [DayFeedHub],
  exports: [DayFeedHub],
})
export class DayFeedModule {}
```

#### Refaktor — `apps/api/src/app.module.ts`

**teraz:**

```typescript
import { TrackingModule } from "./tracking/tracking.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: rootEnvFilePaths(),
      validate: validateApiEnv,
    }),
    PrismaModule,
    QueueModule,
    AuthModule,
    TrackingModule,
    ProjectsModule,
    EmployersModule,
    IntervalsModule,
    SheetsModule,
    SheetsOauthModule,
    HealthModule,
    MetricsModule,
  ],
})
export class AppModule {}
```

**zamień na:**

```typescript
import { DayFeedModule } from "./day-feed/day-feed.module";
import { TrackingModule } from "./tracking/tracking.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: rootEnvFilePaths(),
      validate: validateApiEnv,
    }),
    PrismaModule,
    QueueModule,
    AuthModule,
    DayFeedModule,
    TrackingModule,
    ProjectsModule,
    EmployersModule,
    IntervalsModule,
    SheetsModule,
    SheetsOauthModule,
    HealthModule,
    MetricsModule,
  ],
})
export class AppModule {}
```

**Biblioteki / API:** NestJS `@Sse('day-feed')` → `Observable<MessageEvent>`; `data` obiektowe serializowane do JSON; `type: "day-feed"` → pole SSE `event` (Context7 `/websites/nestjs`).

**DoD kroku:**

- Zalogowany klient z cookie / Bearer dostaje strumień `text/event-stream` na `GET /events/day-feed`.
- Bez auth → 401 (jak pozostałe chronione zasoby).

---

### KROK 3 — Emisja po stop / pause / resume

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Po domknięciu interwału API publikuje `upsert` do hubu (`docs/data_flow.md` §6a — „po domknięciu interwału / stopie”). Bez mutacji Fazy 9.

**Artefakty:**

- Zmiana: `apps/api/src/tracking/tracking.module.ts`
- Zmiana: `apps/api/src/tracking/tracking.service.ts`
- Zmiana: `apps/api/src/tracking/tracking.service.spec.ts` (harness + asercja emit)

**Implementacja**

#### Refaktor — `apps/api/src/tracking/tracking.module.ts`

**teraz:**

```typescript
import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { TrackingController } from "./tracking.controller";
import { TrackingService } from "./tracking.service";

@Module({
  imports: [AuthModule],
  controllers: [TrackingController],
  providers: [TrackingService],
  exports: [TrackingService],
})
export class TrackingModule {}
```

**zamień na:**

```typescript
import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { DayFeedModule } from "../day-feed/day-feed.module";
import { TrackingController } from "./tracking.controller";
import { TrackingService } from "./tracking.service";

@Module({
  imports: [AuthModule, DayFeedModule],
  controllers: [TrackingController],
  providers: [TrackingService],
  exports: [TrackingService],
})
export class TrackingModule {}
```

#### Refaktor — `apps/api/src/tracking/tracking.service.ts`

**teraz** (konstruktor + importy kluczowe):

```typescript
import {
  assertSessionTransition,
  asProjectId,
  asTrackingId,
  type ProjectId,
  type SessionStatus,
  type TrackingSession,
  type UserId,
} from "@time-tracking/shared";
// ...
@Injectable()
export class TrackingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queue: QueueService,
  ) {}
```

**zamień na:**

```typescript
import {
  assertSessionTransition,
  asEmployerId,
  asProjectId,
  asTrackingId,
  asTrackingIntervalId,
  type DayFeedInterval,
  type ProjectId,
  type SessionStatus,
  type TrackingSession,
  type UserId,
} from "@time-tracking/shared";
import { DayFeedHub } from "../day-feed/day-feed.hub";
// ...
@Injectable()
export class TrackingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queue: QueueService,
    private readonly dayFeed: DayFeedHub,
  ) {}
```

Po udanej transakcji w `pause` / `resume` / `stop` — wywołaj publish dla **zamkniętego** interwału (id znanego sprzed transakcji: `open.id` / `openPause.id` / `open.id`):

**teraz** (`pause` — koniec metody):

```typescript
    const updated = await this.getById(active.id);
    return this.toSession(updated);
  }
```

**zamień na:**

```typescript
    await this.publishClosedInterval(userId, open.id);
    const updated = await this.getById(active.id);
    return this.toSession(updated);
  }
```

Analogicznie w `resume` po transakcji: `await this.publishClosedInterval(userId, openPause.id);`  
W `stop` po transakcji i **przed** `enqueueSheetsSync` (kolejność: DB → feed → queue OK; feed nie zależy od Sheets):

```typescript
    if (open) {
      await this.publishClosedInterval(userId, open.id);
    }
    await this.queue.enqueueSheetsSync(active.id);
```

Dodaj prywatną metodę na końcu klasy:

```typescript
  private async publishClosedInterval(
    userId: UserId,
    intervalId: string,
  ): Promise<void> {
    const row = await this.prisma.trackingInterval.findUnique({
      where: { id: intervalId },
      include: {
        tracking: {
          include: { project: { include: { employer: true } } },
        },
      },
    });
    if (!row?.endedAt) {
      return;
    }
    if (row.tracking.userId !== userId) {
      return;
    }
    const endedAt = row.endedAt;
    const interval: DayFeedInterval = {
      id: asTrackingIntervalId(row.id),
      trackingId: asTrackingId(row.trackingId),
      projectId: asProjectId(row.tracking.projectId),
      projectName: row.tracking.project.name,
      employerId: asEmployerId(row.tracking.project.employerId),
      employerName: row.tracking.project.employer.name,
      type: row.type,
      startedAt: row.startedAt.toISOString(),
      endedAt: endedAt.toISOString(),
      durationMs: Math.max(0, endedAt.getTime() - row.startedAt.getTime()),
    };
    this.dayFeed.publish(userId, { op: "upsert", interval });
  }
```

#### Refaktor — `tracking.service.spec.ts` (harness)

**teraz:**

```typescript
  const service = new TrackingService(prisma as never, queue as never);
  return { service, prisma, trackings, enqueued };
}
```

**zamień na:**

```typescript
  const published: Array<{ userId: string; event: unknown }> = [];
  const dayFeed = {
    publish: jest.fn((uid: string, event: unknown) => {
      published.push({ userId: uid, event });
    }),
  };

  // findUnique na trackingInterval — potrzebne do publishClosedInterval
  prisma.trackingInterval.findUnique = jest.fn(
    async ({
      where,
    }: {
      where: { id: string };
    }) => {
      for (const t of trackings) {
        const interval = t.intervals.find((i) => i.id === where.id);
        if (!interval) continue;
        return {
          ...interval,
          tracking: {
            userId: t.userId,
            projectId: t.projectId,
            project: {
              name: "Demo",
              employerId: "emp-1",
              employer: { name: "Acme" },
            },
          },
        };
      }
      return null;
    },
  );

  const service = new TrackingService(
    prisma as never,
    queue as never,
    dayFeed as never,
  );
  return { service, prisma, trackings, enqueued, published, dayFeed };
}
```

Dodaj test:

```typescript
describe("tracking_stop_publishes_day_feed_upsert", () => {
  it("publishes closed interval upsert after stop", async () => {
    const { service, published, trackings } = createHarness();
    await service.start(userId, projectId);
    await service.stop(userId);
    expect(published).toHaveLength(1);
    expect(published[0]?.userId).toBe(userId);
    const event = published[0]?.event as {
      op: string;
      interval: { id: string; endedAt: string };
    };
    expect(event.op).toBe("upsert");
    expect(event.interval.id).toBe(trackings[0]?.intervals[0]?.id);
    expect(event.interval.endedAt).toBeTruthy();
  });
});
```

**DoD kroku:**

- Po `stop` / `pause` / `resume` hub dostaje `upsert` z zamkniętym interwałem (projekt + pracodawca).
- Istniejące testy trackingu zielone po aktualizacji harnessu; nowy test emit przechodzi.
- Błąd Google / kolejka **nie** jest powiązany z feedem (emit przed/obok enqueue, bez cofania DB).

---

### KROK 4 — Unit DayFeedHub

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Izolacja strumienia per `userId` (`SPEC-TESTY` F-1).

**Artefakty:**

- Nowy: `apps/api/src/day-feed/day-feed.hub.spec.ts`

**Implementacja**

#### Nowy plik — `apps/api/src/day-feed/day-feed.hub.spec.ts`

```typescript
import { firstValueFrom, take } from "rxjs";
import {
  asEmployerId,
  asProjectId,
  asTrackingId,
  asTrackingIntervalId,
  asUserId,
  type DayFeedEvent,
} from "@time-tracking/shared";
import { DayFeedHub } from "./day-feed.hub";

const userA = asUserId("00000000-0000-4000-8000-0000000000a1");
const userB = asUserId("00000000-0000-4000-8000-0000000000b2");

function sampleEvent(): DayFeedEvent {
  return {
    op: "upsert",
    interval: {
      id: asTrackingIntervalId("00000000-0000-4000-8000-0000000000i1"),
      trackingId: asTrackingId("00000000-0000-4000-8000-0000000000t1"),
      projectId: asProjectId("00000000-0000-4000-8000-0000000000p1"),
      projectName: "P",
      employerId: asEmployerId("00000000-0000-4000-8000-0000000000e1"),
      employerName: "E",
      type: "work",
      startedAt: "2026-12-03T10:00:00.000Z",
      endedAt: "2026-12-03T11:00:00.000Z",
      durationMs: 3_600_000,
    },
  };
}

describe("day_feed_hub_filters_by_user", () => {
  it("delivers event only to matching user stream", async () => {
    const hub = new DayFeedHub();
    const nextA = firstValueFrom(hub.stream(userA).pipe(take(1)));
    hub.publish(userB, sampleEvent());
    hub.publish(userA, sampleEvent());
    const msg = await nextA;
    expect(msg.type).toBe("day-feed");
    expect(msg.data).toEqual(sampleEvent());
  });
});
```

**DoD kroku:**

- `pnpm --filter api test` (lub równoważna komenda monorepo) — hub + tracking emit zielone.

---

#### Propozycja commit message

```text
feat(day-feed): add SSE day-feed hub and emit on interval close

Expose GET /events/day-feed for the home live list and publish upserts after stop/pause/resume without waiting for Sheets sync.
```

---

## FAZA 2 — UI lista newest-first na `/home`

Mapowanie: major 10.2.

### KROK 1 — Snapshot lokalnej doby przez `GET /intervals`

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Początkowa lista feedu bez pollingu — opcjonalny snapshot z `docs/data_flow.md` §6a przez istniejący BFF `/api/intervals`.

**Artefakty:**

- Nowy: `apps/frontend/src/features/day-feed/day-bounds.ts`
- Nowy: `apps/frontend/src/features/day-feed/day-feed.types.ts`
- Nowy: `apps/frontend/src/features/day-feed/load-day-snapshot.ts`

**Implementacja**

#### Nowy plik — `apps/frontend/src/features/day-feed/day-feed.types.ts`

```typescript
export type DayFeedListItem = {
  id: string;
  trackingId: string;
  projectId: string;
  projectName: string;
  employerId: string;
  employerName: string;
  type: "work" | "pause";
  startedAt: string;
  endedAt: string;
  durationMs: number;
};

export type DayFeedUpsertEvent = {
  op: "upsert";
  interval: DayFeedListItem;
};
```

> UI trzyma prymitywy string jak `/summary` (`summary.types.ts`) — brandowanie zostaje po stronie Nest/shared.

#### Nowy plik — `apps/frontend/src/features/day-feed/day-bounds.ts`

```typescript
/** Lokalna doba kalendarzowa przeglądarki → ISO bounds pod GET /intervals. */
export function localDayBounds(now: Date = new Date()): {
  from: string;
  to: string;
  dayKey: string;
} {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  end.setMilliseconds(end.getMilliseconds() - 1);
  const y = start.getFullYear();
  const m = String(start.getMonth() + 1).padStart(2, "0");
  const d = String(start.getDate()).padStart(2, "0");
  return {
    from: start.toISOString(),
    to: end.toISOString(),
    dayKey: `${y}-${m}-${d}`,
  };
}

export function isInLocalDay(
  item: { startedAt: string; endedAt: string },
  bounds: { from: string; to: string },
): boolean {
  const startMs = Date.parse(item.startedAt);
  const endMs = Date.parse(item.endedAt);
  const fromMs = Date.parse(bounds.from);
  const toMs = Date.parse(bounds.to);
  if (
    Number.isNaN(startMs) ||
    Number.isNaN(endMs) ||
    Number.isNaN(fromMs) ||
    Number.isNaN(toMs)
  ) {
    return false;
  }
  // overlap z lokalną dobą
  return startMs <= toMs && endMs >= fromMs;
}
```

#### Nowy plik — `apps/frontend/src/features/day-feed/load-day-snapshot.ts`

```typescript
import { localDayBounds } from "@/features/day-feed/day-bounds";
import type { DayFeedListItem } from "@/features/day-feed/day-feed.types";

type IntervalsResponse = {
  items: Array<{
    id: string;
    trackingId: string;
    projectId: string;
    projectName: string;
    employerId: string;
    employerName: string;
    type: "work" | "pause";
    startedAt: string;
    endedAt: string | null;
    durationMs: number;
  }>;
};

function toClosedItem(
  row: IntervalsResponse["items"][number],
): DayFeedListItem | null {
  if (row.endedAt == null) return null;
  return {
    id: row.id,
    trackingId: row.trackingId,
    projectId: row.projectId,
    projectName: row.projectName,
    employerId: row.employerId,
    employerName: row.employerName,
    type: row.type,
    startedAt: row.startedAt,
    endedAt: row.endedAt,
    durationMs: row.durationMs,
  };
}

export async function loadDaySnapshot(
  now: Date = new Date(),
): Promise<{ dayKey: string; items: DayFeedListItem[] }> {
  const bounds = localDayBounds(now);
  const qs = new URLSearchParams({
    from: bounds.from,
    to: bounds.to,
    page: "1",
    pageSize: "100",
  });
  // shortcut: >100 interwałów / dobę — podnieść pageSize albo dołożyć kolejną stronę
  const res = await fetch(`/api/intervals?${qs.toString()}`);
  if (!res.ok) {
    throw new Error(`snapshot ${res.status}`);
  }
  const body = (await res.json()) as IntervalsResponse;
  const items = body.items
    .map(toClosedItem)
    .filter((x): x is DayFeedListItem => x != null)
    .sort((a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt));
  return { dayKey: bounds.dayKey, items };
}
```

**DoD kroku:**

- Helper zwraca zamknięte interwały overlapujące lokalną dobę, posortowane newest-first.
- Brak nowego endpointu Nest na snapshot.

---

### KROK 2 — BFF stream SSE + komponent DayFeed

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Same-origin EventSource + lista UI (`SPEC-FRONTEND` F-10; transport bez pollingu).

**Artefakty:**

- Nowy: `apps/frontend/src/app/api/events/day-feed/route.ts`
- Nowy: `apps/frontend/src/features/day-feed/day-feed-list.tsx`
- Nowy: `apps/frontend/src/features/day-feed/use-day-feed.ts`

**Implementacja**

#### Nowy plik — `apps/frontend/src/app/api/events/day-feed/route.ts`

```typescript
import { cookies } from "next/headers";
import { apiBaseUrl } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(): Promise<Response> {
  const jar = await cookies();
  const cookieHeader = cookieHeaderFrom(jar);
  const upstream = await fetch(`${apiBaseUrl()}/events/day-feed`, {
    method: "GET",
    headers: {
      accept: "text/event-stream",
      ...(cookieHeader ? { cookie: cookieHeader } : {}),
    },
    cache: "no-store",
  });

  if (!upstream.ok || upstream.body == null) {
    const text = await upstream.text().catch(() => "");
    return new Response(text || "Unauthorized", {
      status: upstream.status === 401 ? 401 : upstream.status || 502,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  return new Response(upstream.body, {
    status: 200,
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    },
  });
}
```

#### Nowy plik — `apps/frontend/src/features/day-feed/use-day-feed.ts`

```typescript
"use client";

import { useEffect, useState } from "react";
import {
  isInLocalDay,
  localDayBounds,
} from "@/features/day-feed/day-bounds";
import type {
  DayFeedListItem,
  DayFeedUpsertEvent,
} from "@/features/day-feed/day-feed.types";
import { loadDaySnapshot } from "@/features/day-feed/load-day-snapshot";

function mergeUpsert(
  prev: DayFeedListItem[],
  item: DayFeedListItem,
): DayFeedListItem[] {
  const without = prev.filter((x) => x.id !== item.id);
  return [...without, item].sort(
    (a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt),
  );
}

function parseEvent(data: string): DayFeedUpsertEvent | null {
  try {
    const raw: unknown = JSON.parse(data);
    if (
      typeof raw !== "object" ||
      raw === null ||
      !("op" in raw) ||
      (raw as { op: unknown }).op !== "upsert" ||
      !("interval" in raw)
    ) {
      return null;
    }
    const interval = (raw as { interval: DayFeedListItem }).interval;
    if (
      typeof interval?.id !== "string" ||
      typeof interval.endedAt !== "string"
    ) {
      return null;
    }
    return { op: "upsert", interval };
  } catch {
    return null;
  }
}

export function useDayFeed(): {
  items: DayFeedListItem[];
  error: string | null;
  dayKey: string;
} {
  const [items, setItems] = useState<DayFeedListItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [dayKey, setDayKey] = useState(() => localDayBounds().dayKey);

  useEffect(() => {
    let cancelled = false;
    let source: EventSource | null = null;
    let rolloverTimer: number | undefined;

    async function boot(): Promise<void> {
      setError(null);
      try {
        const snap = await loadDaySnapshot();
        if (cancelled) return;
        setDayKey(snap.dayKey);
        setItems(snap.items);
      } catch {
        if (!cancelled) setError("Nie udało się wczytać feedu dnia");
      }

      source = new EventSource("/api/events/day-feed");
      source.addEventListener("day-feed", (ev: MessageEvent<string>) => {
        const parsed = parseEvent(ev.data);
        if (parsed == null) return;
        const bounds = localDayBounds();
        setDayKey((prev) => {
          if (prev !== bounds.dayKey) {
            setItems([]);
            return bounds.dayKey;
          }
          return prev;
        });
        if (!isInLocalDay(parsed.interval, bounds)) return;
        setItems((prev) => mergeUpsert(prev, parsed.interval));
      });
      source.onerror = () => {
        // EventSource reconnects alone; surface soft error once
        setError((e) => e ?? "Połączenie feedu chwilowo niedostępne");
      };
    }

    void boot();

    const scheduleRollover = (): void => {
      const now = new Date();
      const next = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
        0,
        0,
        0,
        0,
      );
      rolloverTimer = window.setTimeout(() => {
        const bounds = localDayBounds();
        setDayKey(bounds.dayKey);
        setItems([]);
        scheduleRollover();
      }, Math.max(1000, next.getTime() - now.getTime()));
    };
    scheduleRollover();

    return () => {
      cancelled = true;
      source?.close();
      if (rolloverTimer !== undefined) window.clearTimeout(rolloverTimer);
    };
  }, []);

  return { items, error, dayKey };
}
```

#### Nowy plik — `apps/frontend/src/features/day-feed/day-feed-list.tsx`

```typescript
"use client";

import type { ReactElement } from "react";
import { useDayFeed } from "@/features/day-feed/use-day-feed";

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

function formatClock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function DayFeedList(): ReactElement {
  const { items, error } = useDayFeed();

  return (
    <section
      data-testid="day-feed"
      className="mt-6 text-left"
      aria-label="Feed dnia"
    >
      <h2 className="font-(family-name:--font-display) text-lg font-semibold tracking-tight">
        Dzisiaj
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Interwały bieżącej doby · wszystkie projekty
      </p>

      {error ? (
        <p
          data-testid="day-feed-error"
          className="mt-3 text-[0.9rem] text-destructive"
        >
          {error}
        </p>
      ) : null}

      {items.length === 0 ? (
        <p
          data-testid="day-feed-empty"
          className="mt-4 text-sm text-muted-foreground"
        >
          Brak zakończonych interwałów w tej dobie
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border border-t border-border">
          {items.map((item) => (
            <li
              key={item.id}
              data-testid="day-feed-item"
              className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-baseline sm:justify-between"
            >
              <div>
                <div className="text-[0.95rem] text-foreground">
                  {item.projectName}
                  <span className="text-muted-foreground">
                    {" "}
                    · {item.employerName}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">
                  {item.type === "work" ? "praca" : "pauza"} ·{" "}
                  {formatClock(item.startedAt)}–{formatClock(item.endedAt)}
                </div>
              </div>
              <div className="font-(family-name:--font-display) text-sm tabular-nums text-foreground">
                {formatDuration(item.durationMs)}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
```

**DoD kroku:**

- EventSource łączy się z `/api/events/day-feed` (nie z portem Nest).
- Lista newest-first; empty / error jawne.
- Brak `setInterval` pollingu listy.

---

### KROK 3 — Wpięcie pod select Projekt w `TrackingPanel`

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Feed pod selectem Projekt na `/home` (`docs/frontend_ux.md`, major 10.2). Select nadal tylko do startu — nie filtruje feedu.

**Artefakty:**

- Zmiana: `apps/frontend/src/features/tracking/tracking-panel.tsx`

**Implementacja**

#### Refaktor — `tracking-panel.tsx`

**teraz** (importy):

```typescript
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { sessionFromBody } from "@/features/tracking/tracking-parse";
```

**zamień na:**

```typescript
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { DayFeedList } from "@/features/day-feed/day-feed-list";
import { sessionFromBody } from "@/features/tracking/tracking-parse";
```

**teraz** (po bloku selecta / error — koniec `return`):

```typescript
      {error ? (
        <p
          data-testid="tracking-error"
          className="mt-3 text-[0.9rem] text-destructive"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
```

**zamień na:**

```typescript
      {error ? (
        <p
          data-testid="tracking-error"
          className="mt-3 text-[0.9rem] text-destructive"
        >
          {error}
        </p>
      ) : null}

      <DayFeedList />
    </div>
  );
}
```

**DoD kroku:**

- Na `/home` pod selectem Projekt widać sekcję feedu.
- Po stopie (SSE) wpis pojawia się bez przeładowania strony.
- Po lokalnej północy lista startuje pusta (timer rollover).
- Zmiana selecta projektu **nie** filtruje listy.

---

#### Propozycja commit message

```text
feat(home): show local-day interval feed over SSE

Load today's closed intervals once, then merge upserts from a same-origin EventSource under the project select without polling.
```

---

## Weryfikacja wycinka

| Kryterium | Jak sprawdzić |
|-----------|----------------|
| `GET /events/day-feed` SSE + auth | Cookie / Bearer; 401 bez sesji |
| Emisja po stop / pause / resume | Unit tracking + ręcznie: EventSource widzi `event: day-feed` |
| Brak pollingu jako kanonu | Brak `setInterval` ładującego listę; tylko EventSource + jednorazowy snapshot |
| Newest-first, wszystkie projekty | Sort po `endedAt`; brak filtra `projectId` w snapshot/SSE UI |
| Nowa doba lokalna = pusta lista | Rollover timer / zmiana `dayKey` |
| Select ≠ filtr feedu | Zmiana projektu nie przeładowuje feedu filtrem |
| Faza 9 odłożona | Brak `op: "remove"` / emit z PATCH/DELETE |
| Docs / SPEC | Zgodność z `SPEC-KOMUNIKACJA` F-12, `SPEC-FRONTEND` F-10, `data_flow` §6a |
| Testy | Hub + emit stop; istniejące tracking specs zielone |

---

## Ślad do major (informacyjnie — poza tym skillem)

Po implementacji i akceptacji DoD (ręcznie / w `/feature-implementation`):

| Pozycja major | Oczekiwany status |
|---------------|-------------------|
| Faza 10 | `WYKONANY` |
| Krok 10.1 | `WYKONANY` |
| Krok 10.2 | `WYKONANY` |

Faza 9 pozostaje `ODŁOŻONA` do osobnej decyzji. Ten skill **nie** edytuje major.
