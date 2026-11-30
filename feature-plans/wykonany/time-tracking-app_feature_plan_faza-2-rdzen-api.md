# Time Tracking App — feature plan: Faza 2 rdzeń API

**Kotwica major:** Faza 2 — Rdzeń API produktu (kroki 2.1–2.5)  
**Źródła:** `docs/dokumentacja_komunikacji.md`, `docs/auth_security.md`, `docs/data_flow.md`, `docs/frontend_ux.md` (kontrakt podsumowania); `spec/SPEC-KOMUNIKACJA.md`, `SPEC-BEZPIECZENSTWO.md`, `SPEC-TESTY.md`, `SPEC-PERSISTENCE.md`; major `time-tracking-app_major_plan.md`  
**Plik:** `feature-plans/time-tracking-app_feature_plan_faza-2-rdzen-api.md`  
**Statusy kroków:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Cała Faza 2 major (auth UI → dual auth → tracking → `GET /intervals` → CRUD + enqueue) |
| Poza zakresem | Faza 3 (OAuth / prawdziwy Google); Faza 4 (BFF `/intervals`, UI `/summary`, layout); serwer MCP; Grafana |
| Decyzje HOW (wywiad) | Env klucza: `API_ACCESS_KEY` (wymagany w walidacji api). Bearer: wystarczy poprawny klucz; kontekst `AuthUser` = pierwszy użytkownik w DB (`findFirst` po `createdAt`). `pageSize` ∈ {10, 25, 50, 100}, domyślnie 25; niedozwolona → 400 + envelope |
| Pass rozwojowy | Brak przesunięć vs major 2.1→2.5; guarda dual auth przed testami Bearer i przed `GET /intervals` |
| Biblioteki | NestJS 12 (`CanActivate`, `ValidationPipe` + `transform` — Context7 `/nestjs/docs.nestjs.com`); class-validator / class-transformer już w api; `node:crypto.timingSafeEqual` dla porównania klucza |

---

## Założenia

- Stack i normy: `SPEC-KOMUNIKACJA` (F-1…F-3, F-9, F-11), `SPEC-BEZPIECZENSTWO` (F-1…F-3, F-5), `SPEC-TESTY` (F-1, F-2, F-6).
- Stan wyjściowy po Fazie 1: auth cookies login/refresh/logout; tracking start/pause/resume/stop/active + 403; CRUD employers/projects + enqueue create/delete/sync; envelope `HttpEnvelopeFilter`; health/metrics bez auth.
- Luki DoD Fazy 2: **dual auth Bearer**, **`GET /intervals`**, dopięcie testów refresh/logout oraz CRUD→joby; tracking/CRUD bez przepisania serwisów.
- Typy: branded ID na granicach (`as*`); bez `any`; odpowiedź intervals z jawnym kontraktem TypeScript.
- BFF `/intervals` i UI — poza tym wycinkiem (Faza 4).

---

## FAZA 1 — Rdzeń API produktu (auth, tracking, CRUD, odczyty)

Mapowanie: KROK *n* ↔ major 2.*n*.

### KROK 1 — Auth UI: login / refresh / logout

**Status:** `WYKONANY`

**Cel:** Potwierdzić i domknąć kontrakt sesji przeglądarki z `docs/auth_security.md` / major 2.1 (`SPEC-BEZPIECZENSTWO` F-1, F-2) — cookies `tt_access` / `tt_refresh`, refresh, logout.

**Artefakty:**

- Bez zmiany zachowania produkcyjnego, o ile kod już spełnia docs (obecne: `auth.service.ts`, `auth.controller.ts`, `auth.constants.ts`).
- Zmiana: `apps/api/test/integration/api.integration.spec.ts` — scenariusze refresh i logout.

**Implementacja**

Stan wyjściowy już ustawia cookies (TTL access 15m / refresh 7d, `httpOnly`, `sameSite: lax`, `path: /`, `secure` z `COOKIE_SECURE`). **Nie** przepisywać serwisu.

Dopisz do suite integracyjnej (po `integration_login_sets_auth_cookies`):

```typescript
it("integration_auth_refresh_renews_cookies", async () => {
  const cookie = await login();
  const res = await fetch(`${baseUrl}/auth/refresh`, {
    method: "POST",
    headers: { cookie },
  });
  expect(res.status).toBe(200);
  const jar = cookieJarFromResponse(res);
  expect(hasCookie(jar, ACCESS_COOKIE)).toBe(true);
  expect(hasCookie(jar, REFRESH_COOKIE)).toBe(true);
});

it("integration_auth_logout_clears_cookies", async () => {
  const cookie = await login();
  const res = await fetch(`${baseUrl}/auth/logout`, {
    method: "POST",
    headers: { cookie },
  });
  expect(res.status).toBe(204);
  const jar = cookieJarFromResponse(res);
  // Express clearCookie → Set-Cookie z Max-Age=0 / past Expires dla obu nazw
  expect(hasCookie(jar, ACCESS_COOKIE)).toBe(true);
  expect(hasCookie(jar, REFRESH_COOKIE)).toBe(true);
  const after = await fetch(`${baseUrl}/tracking/active`);
  expect(after.status).toBe(401);
});
```

Jeśli logout nie wysyła obu `Set-Cookie` — popraw `clearAuthCookies` (ten sam `path`), bez zmiany TTL login.

**Biblioteki:** brak nowych.

**Testy:** powyższe integracyjne; istniejące unity `auth.service.spec.ts` zostają.

**DoD kroku:**

- Login ustawia `tt_access` i `tt_refresh`; refresh odnawia; logout czyści (obserwowalne w integracji).
- Zachowanie spójne z `/auth/*` w `docs/dokumentacja_komunikacji.md`.

---

### KROK 2 — Dual auth: cookie UI + Bearer API key

**Status:** `WYKONANY`

**Cel:** Chronione zasoby przyjmują **albo** ważną sesję cookie, **albo** `Authorization: Bearer <API_ACCESS_KEY>` (`SPEC-BEZPIECZENSTWO` F-3; major 2.2). Sam poprawny klucz wystarcza do połączenia — bez cookies.

**Artefakty:**

- Zmiana: `apps/api/src/config/env.validation.ts` — wymagane `API_ACCESS_KEY`
- Zmiana: `apps/api/src/auth/auth.service.ts` — `userFromApiAccessKey`
- Zmiana: `apps/api/src/auth/auth.guard.ts` — cookie **lub** Bearer
- Zmiana: `.env.example` — wpis bez wartości sekretu produkcyjnego (placeholder lokalny OK)
- Zmiana: `docker-compose.dev.yml`, `docker-compose.yml` — `API_ACCESS_KEY` na serwisie `api`
- Zmiana: `apps/api/test/integration/setup-env.cjs` — default testowy
- Zmiana: `apps/api/test/integration/api.integration.spec.ts` — Bearer OK / zły klucz / health bez auth
- Opcjonalnie unit: `auth.service.spec.ts` / mały `auth.guard.spec.ts`

**Implementacja — env**

`apps/api/src/config/env.validation.ts` — dopisz do `ApiEnv`:

```typescript
  @IsString()
  @IsNotEmpty()
  API_ACCESS_KEY!: string;
```

`.env.example` (dopisek):

```text
API_ACCESS_KEY=dev-only-api-access-key-change-me
```

`docker-compose.dev.yml` (serwis `api`):

```yaml
      API_ACCESS_KEY: compose-dev-api-access-key
```

`docker-compose.yml` (serwis `api`):

```yaml
      API_ACCESS_KEY: ${API_ACCESS_KEY}
```

`setup-env.cjs`:

```javascript
process.env.API_ACCESS_KEY ??= "integration-test-api-access-key";
```

**Implementacja — AuthService**

Dodaj helper + metodę (nie loguj wartości klucza):

```typescript
import { timingSafeEqual } from "node:crypto";

function apiAccessKeyMatches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}

// w AuthService:
async userFromApiAccessKey(
  bearerToken: string | undefined,
): Promise<AuthUser | null> {
  const expected = process.env.API_ACCESS_KEY;
  if (!bearerToken || !expected) {
    return null;
  }
  if (!apiAccessKeyMatches(bearerToken, expected)) {
    return null;
  }
  // Single-tenant: poprawny klucz → kontekst pierwszego użytkownika w DB
  const user = await this.prisma.user.findFirst({
    orderBy: { createdAt: "asc" },
  });
  if (!user) {
    return null;
  }
  return { id: asUserId(user.id), login: user.login };
}
```

**Implementacja — AuthGuard** (`teraz` → `zamień na`)

`teraz` (skrót): tylko `req.cookies?.[ACCESS_COOKIE]` → `userFromAccessToken`.

`zamień na` — pełny plik:

```typescript
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";
import { AuthService } from "./auth.service";
import { ACCESS_COOKIE } from "./auth.constants";
import type { AuthUser } from "./auth-user";

export type AuthedRequest = Request & { user?: AuthUser };

function bearerTokenFrom(authorization: string | undefined): string | undefined {
  const match = /^Bearer\s+(\S+)$/i.exec(authorization ?? "");
  return match?.[1];
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const bearer = bearerTokenFrom(
      typeof req.headers.authorization === "string"
        ? req.headers.authorization
        : undefined,
    );

    if (bearer !== undefined) {
      const user = await this.auth.userFromApiAccessKey(bearer);
      if (!user) {
        throw new UnauthorizedException("Authentication required");
      }
      req.user = user;
      return true;
    }

    const token = req.cookies?.[ACCESS_COOKIE] as string | undefined;
    const user = await this.auth.userFromAccessToken(token);
    if (!user) {
      throw new UnauthorizedException("Authentication required");
    }
    req.user = user;
    return true;
  }
}
```

Zasada: nagłówek `Authorization: Bearer …` **nie** spada na cookie (zły klucz → 401 nawet przy ważnym cookie). Brak Bearer → ścieżka cookie jak dziś. Access JWT w Bearer **nie** jest mechanizmem MCP — porównanie wyłącznie z `API_ACCESS_KEY`.

Health / metrics: bez `AuthGuard` (bez zmian).

**Testy (integracja):**

```typescript
it("integration_bearer_api_key_allows_protected_resource", async () => {
  const res = await fetch(`${baseUrl}/tracking/active`, {
    headers: {
      authorization: `Bearer ${process.env.API_ACCESS_KEY}`,
    },
  });
  expect([200, 204]).toContain(res.status);
});

it("integration_bearer_wrong_key_returns_401", async () => {
  const res = await fetch(`${baseUrl}/tracking/active`, {
    headers: { authorization: "Bearer wrong-key" },
  });
  expect(res.status).toBe(401);
  await expect(res.json()).resolves.toMatchObject({
    statusCode: 401,
    message: expect.any(String),
  });
});

it("integration_health_and_metrics_without_auth", async () => {
  const health = await fetch(`${baseUrl}/health`);
  const metrics = await fetch(`${baseUrl}/metrics`);
  expect(health.status).toBeLessThan(500);
  expect(metrics.status).toBe(200);
});
```

**Biblioteki:** Nest guard (Context7); `timingSafeEqual` ze stdlib.

**DoD kroku:**

- Poprawny Bearer przechodzi na chroniony zasób bez cookies.
- Zły / brak credentials → 401 + envelope; `/health` i `/metrics` bez auth.
- `API_ACCESS_KEY` walidowany przy starcie api; brak w logach.

---

### KROK 3 — Tracking: lifecycle i 403 drugiej sesji

**Status:** `WYKONANY`

**Cel:** Potwierdzić DoD major 2.3 na istniejącym `TrackingService` (`docs/data_flow.md`, `SPEC-KOMUNIKACJA` F-7) — bez przepisywania lifecycle.

**Artefakty:**

- Odczyt: `tracking.service.ts`, `tracking.controller.ts`, istniejące `*.spec.ts` + integracja.
- Zmiana: dopisek asercji w `api.integration.spec.ts` (stop → `isSynced=false` w DB).

**Implementacja**

Kod ścieżki start → pause → resume → stop, 403 + `ACTIVE_SESSION_EXISTS`, partial unique i enqueue sync **już spełniają** DoD. **Nie** zmieniać serwisu, chyba że test ujawni regresję.

Dopisz do `integration_tracking_start_pause_resume_stop` (lub osobny it):

```typescript
const row = await prisma.tracking.findFirst({
  where: { userId: SEED.userId, stoppedAt: { not: null } },
  orderBy: { stoppedAt: "desc" },
});
expect(row).toBeTruthy();
expect(row?.isSynced).toBe(false);
```

Opcjonalnie: jeden smoke z Bearer (start z `Authorization: Bearer`) — potwierdza dual auth × tracking; nie wymaga osobnego mocka kolejki poza `QUEUE_DRIVER=memory`.

**Biblioteki:** brak.

**Testy:** istniejące unity zostają (`SPEC-TESTY` F-6); integracja jak wyżej.

**DoD kroku:**

- Pełna ścieżka lifecycle zapisuje intervale `work`/`pause`.
- Drugi start → 403 + envelope z `code`.
- Stop: `stoppedAt` + `isSynced=false` (+ enqueue już w unitach).

---

### KROK 4 — GET /intervals: filtry + paginacja

**Status:** `WYKONANY`

**Cel:** Odczyt historii intervali z DB pod kontrakt `GET /intervals` (`SPEC-KOMUNIKACJA` F-9, F-11; major 2.4). Źródło = PostgreSQL, nie Sheets.

**Artefakty:**

- Nowe: `apps/api/src/intervals/dto/list-intervals-query.dto.ts`
- Nowe: `apps/api/src/intervals/intervals.service.ts`
- Nowe: `apps/api/src/intervals/intervals.controller.ts`
- Nowe: `apps/api/src/intervals/intervals.module.ts`
- Nowe: `apps/api/src/intervals/intervals.service.spec.ts` (filtry / pageSize / meta)
- Zmiana: `apps/api/src/app.module.ts` — import `IntervalsModule`
- Zmiana: `apps/api/test/integration/api.integration.spec.ts` — smoke filtrów + zły `pageSize`

**Implementacja — DTO**

```typescript
import { Type } from "class-transformer";
import {
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsUUID,
  Min,
} from "class-validator";

export const INTERVAL_PAGE_SIZES = [10, 25, 50, 100] as const;
export type IntervalPageSize = (typeof INTERVAL_PAGE_SIZES)[number];

export class ListIntervalsQueryDto {
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @IsOptional()
  @IsUUID()
  employerId?: string;

  @IsOptional()
  @IsIn(["work", "pause"])
  type?: "work" | "pause";

  @IsOptional()
  @IsISO8601()
  from?: string;

  @IsOptional()
  @IsISO8601()
  to?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsIn(INTERVAL_PAGE_SIZES)
  pageSize?: number = 25;
}
```

ValidationPipe (`transform: true`, `forbidNonWhitelisted`) odrzuca niedozwolony `pageSize` → 400 + envelope przez istniejący filter.

**Implementacja — serwis (kompletny)**

```typescript
import { Injectable } from "@nestjs/common";
import {
  asEmployerId,
  asProjectId,
  asTrackingId,
  asTrackingIntervalId,
  type EmployerId,
  type ProjectId,
  type TrackingId,
  type TrackingIntervalId,
  type UserId,
} from "@time-tracking/shared";
import type { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { IntervalPageSize } from "./dto/list-intervals-query.dto";

export type IntervalListItem = {
  id: TrackingIntervalId;
  trackingId: TrackingId;
  projectId: ProjectId;
  projectName: string;
  employerId: EmployerId;
  employerName: string;
  type: "work" | "pause";
  startedAt: string;
  endedAt: string | null;
  durationMs: number;
};

export type IntervalsListResult = {
  items: IntervalListItem[];
  meta: {
    page: number;
    pageSize: IntervalPageSize;
    totalItems: number;
    totalPages: number;
  };
};

export type ListIntervalsInput = {
  projectId?: ProjectId;
  employerId?: EmployerId;
  type?: "work" | "pause";
  from?: Date;
  to?: Date;
  page: number;
  pageSize: IntervalPageSize;
};

@Injectable()
export class IntervalsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    userId: UserId,
    input: ListIntervalsInput,
  ): Promise<IntervalsListResult> {
    const where: Prisma.TrackingIntervalWhereInput = {
      tracking: {
        userId,
        ...(input.projectId !== undefined
          ? { projectId: input.projectId }
          : {}),
        ...(input.employerId !== undefined
          ? { project: { employerId: input.employerId } }
          : {}),
      },
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.from !== undefined || input.to !== undefined
        ? {
            startedAt: {
              ...(input.from !== undefined ? { gte: input.from } : {}),
              ...(input.to !== undefined ? { lte: input.to } : {}),
            },
          }
        : {}),
    };

    const page = input.page;
    const pageSize = input.pageSize;
    const [totalItems, rows] = await this.prisma.$transaction([
      this.prisma.trackingInterval.count({ where }),
      this.prisma.trackingInterval.findMany({
        where,
        include: {
          tracking: {
            include: {
              project: { include: { employer: true } },
            },
          },
        },
        orderBy: { startedAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    const now = Date.now();
    const items: IntervalListItem[] = rows.map((row) => {
      const endMs = row.endedAt?.getTime() ?? now;
      return {
        id: asTrackingIntervalId(row.id),
        trackingId: asTrackingId(row.trackingId),
        projectId: asProjectId(row.tracking.projectId),
        projectName: row.tracking.project.name,
        employerId: asEmployerId(row.tracking.project.employerId),
        employerName: row.tracking.project.employer.name,
        type: row.type,
        startedAt: row.startedAt.toISOString(),
        endedAt: row.endedAt ? row.endedAt.toISOString() : null,
        durationMs: Math.max(0, endMs - row.startedAt.getTime()),
      };
    });

    const totalPages =
      totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize);

    return {
      items,
      meta: { page, pageSize, totalItems, totalPages },
    };
  }
}
```

**Implementacja — controller + module**

```typescript
import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import {
  asEmployerId,
  asProjectId,
} from "@time-tracking/shared";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { AuthUser } from "../auth/auth-user";
import {
  ListIntervalsQueryDto,
  type IntervalPageSize,
} from "./dto/list-intervals-query.dto";
import {
  IntervalsService,
  type IntervalsListResult,
} from "./intervals.service";

@Controller("intervals")
@UseGuards(AuthGuard)
export class IntervalsController {
  constructor(private readonly intervals: IntervalsService) {}

  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: ListIntervalsQueryDto,
  ): Promise<IntervalsListResult> {
    const page = query.page ?? 1;
    const pageSize = (query.pageSize ?? 25) as IntervalPageSize;
    return this.intervals.list(user.id, {
      page,
      pageSize,
      ...(query.projectId !== undefined
        ? { projectId: asProjectId(query.projectId) }
        : {}),
      ...(query.employerId !== undefined
        ? { employerId: asEmployerId(query.employerId) }
        : {}),
      ...(query.type !== undefined ? { type: query.type } : {}),
      ...(query.from !== undefined ? { from: new Date(query.from) } : {}),
      ...(query.to !== undefined ? { to: new Date(query.to) } : {}),
    });
  }
}
```

```typescript
import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { IntervalsController } from "./intervals.controller";
import { IntervalsService } from "./intervals.service";

@Module({
  imports: [AuthModule],
  controllers: [IntervalsController],
  providers: [IntervalsService],
})
export class IntervalsModule {}
```

`app.module.ts` — dodaj `IntervalsModule` do `imports`.

**Testy**

Unit (mock Prisma): filtr `type=work`; `pageSize=99` nie dochodzi do serwisu (walidacja na HTTP); meta `totalPages` przy `totalItems=0` → 0.

Integracja:

- Po stop sesji: `GET /intervals?page=1&pageSize=10` z cookie → `items.length >= 1`, `meta.pageSize === 10`.
- `GET /intervals?pageSize=7` → 400 + envelope.
- Opcjonalnie Bearer zamiast cookie.

**Biblioteki:** ValidationPipe + class-validator (`IsIn`, `Type`) — Context7 Nest validation.

**DoD kroku:**

- Filtry: `projectId`, `employerId`, `type`, `from`/`to` (UTC) działają.
- Paginacja `page` / `pageSize` zwraca stronę + meta; niedozwolony `pageSize` → 400 + envelope.
- Element: nazwy projektu/pracodawcy, typ, czas trwania, daty ISO — bez Sheets.

---

### KROK 5 — CRUD employers / projects + enqueue arkusza

**Status:** `WYKONANY`

**Cel:** Potwierdzić CRUD i efekty uboczne create/delete projektu (`SPEC-KOMUNIKACJA` F-5; major 2.5) na istniejących serwisach — bez przepisywania.

**Artefakty:**

- Odczyt: `employers.service.ts`, `projects.service.ts`, `queue.service.ts`.
- Zmiana: `apps/api/test/integration/api.integration.spec.ts` — create → create job; delete z sheet → delete job (memory drain).
- Ewentualnie ekspozycja drainów: suite już ma `QUEUE_DRIVER=memory`; pobierz `QueueService` z app jak w unitach, albo asercja przez `app.get(QueueService)`.

**Implementacja**

`ProjectsService.create` / `remove` już wołają `enqueueSheetsCreate` / `enqueueSheetsDelete` (delete tylko gdy istnieje `sheet` — bez `spreadsheetId` nie ma sensu job delete; SSOT projektu i tak znika z DB). **Nie** zmieniać semantyki, chyba że brak enqueue przy istniejącym sheet.

Szkic integracji:

```typescript
it("integration_project_create_enqueues_sheets_create", async () => {
  const cookie = await login();
  const queue = app.get(QueueService);
  queue.drainMemoryCreateJobs(); // clear
  const res = await fetch(`${baseUrl}/projects`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie },
    body: JSON.stringify({
      name: `tmp-${Date.now()}`,
      employerId: SEED.employerId,
    }),
  });
  expect(res.status).toBeGreaterThanOrEqual(200);
  expect(res.status).toBeLessThan(300);
  const body = (await res.json()) as { id: string };
  const jobs = queue.drainMemoryCreateJobs();
  expect(jobs.some((j) => j.projectId === body.id)).toBe(true);
  // cleanup
  await fetch(`${baseUrl}/projects/${body.id}`, {
    method: "DELETE",
    headers: { cookie },
  });
});
```

Analogicznie dla delete z projektem mającym `sheet` (seed `SEED.projectId` ma sheet — **nie** usuwaj seed na stałe; utwórz projekt + ręcznie sheet w Prisma w teście, potem DELETE i `drainMemoryDeleteJobs`).

CRUD employers: smoke list/create już pokryty przez używalność API; wystarczy jeden it list `GET /employers` z auth → 200.

**Biblioteki:** brak.

**Testy:** jak wyżej; bez usuwania zielonych testów.

**DoD kroku:**

- CRUD employers i projects używalny przez API (cookie lub Bearer).
- Sukces create projektu → enqueue `sheets.create-spreadsheet`; delete z arkuszem → `sheets.delete-spreadsheet`; fail-soft względem DB.

---

#### Propozycja commit message

```text
feat(api): close product HTTP surface with dual auth and intervals

Enable Bearer API_ACCESS_KEY alongside UI cookies and expose filtered,
paginated GET /intervals so MCP-ready clients and summary can share one API.
```

---

## Weryfikacja wycinka

| Kryterium | Jak sprawdzić |
|-----------|----------------|
| Auth UI | Integracja login / refresh / logout |
| Dual auth | Bearer OK; zły klucz 401; health/metrics bez auth |
| Tracking | Integracja lifecycle + 403; `isSynced=false` po stop |
| Intervals | Filtry + meta; `pageSize` spoza zbioru → 400 |
| CRUD + joby | Create/delete projektu → memory jobs |
| Envelope | 401/403/400 z `statusCode` + `message` |
| Zgodność SPEC | Brak Google z api; brak reguł trackingu w BFF (BFF poza wycinkiem) |
| Komendy | `pnpm --filter @time-tracking/api test`; `pnpm --filter @time-tracking/api test:integration` |

---

## Ślad do major (po implementacji — poza tą sesją)

| Pozycja major | Oczekiwany status po wdrożeniu tego wycinka |
|---------------|-----------------------------------------------|
| Faza 2 | `WYKONANY` |
| Kroki 2.1–2.5 | `WYKONANY` |
| Milestone B | `OSIĄGNIĘTY` (po akceptacji prowadzącego) |

Ten plik **nie** zmienia major.
