# Time Tracking App — feature plan: Faza 1 fundament

**Kotwica major:** Faza 1 — Fundament monorepo i kontraktów (kroki 1.1–1.6)  
**Źródła:** `docs/architektura_katalogi_pliki.md`, `docs/brand_types.md`, `docs/data_flow.md`, `docs/dokumentacja_komunikacji.md`, `docs/observability.md`, `docs/architektura.md`; `spec/SPEC-GRANICE.md`, `SPEC-PERSISTENCE.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-SHEETS.md`, `SPEC-TESTY.md`; major `time-tracking-app_major_plan.md`  
**Plik:** `feature-plans/time-tracking-app_feature_plan_faza-1-fundament.md`  
**Statusy kroków:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Cała Faza 1 major (układ katalogów → brand ID → sesja → persistence → envelope/Sheets → DX) |
| Poza zakresem | Faza 2+ (pełne API produktowe, OAuth Google, UI layout v1); pełne przeniesienie paneli React do `features/` (Faza 4); Grafana / Sentry |
| Decyzje HOW (wywiad) | Worker: `NestFactory.create` + HTTP pod `/metrics`; frontend `features/`: tylko szkielet katalogów |
| Pass rozwojowy | `IntervalType` w shared przed migracją DB; `common/`/`logging/`/`config/` w layoutcie przed envelope i DX; brak innych przesunięć vs major 1.1→1.6 |
| Biblioteki | NestJS 12 (`@nestjs/config`, ExceptionFilter — Context7 `/nestjs/docs.nestjs.com`); Prisma 6.x enum + migracja SQL; pino / prom-client już w workspace; walidacja env przez **class-validator** (bez Zod w api — SPEC shared/BFF) |

---

## Założenia

- Stack i granice: `SPEC-GRANICE.md` (F-6…F-9), persistence: `SPEC-PERSISTENCE.md` (F-4, F-6), I/O: `SPEC-KOMUNIKACJA.md` (F-2, F-5, F-6).
- Stan wyjściowy już ma: brand types (płaskie pliki), `assertSessionTransition` + użycie w tracking, partial unique aktywnej sesji, `isSynced`, SheetsPort + trzy kolejki + mock, pino + `/metrics` w **api**.
- Brandowane ID w sygnaturach domenowych; cast `as*` tylko na granicy (DTO / Prisma → domena).
- Typy w planie: bez `any`; `IntervalType = "work" | "pause"`.

---

## FAZA 1 — Fundament monorepo i kontraktów

### KROK 1 — Układ katalogów i pakietów

**Status:** `WYKONANY`

**Cel:** Docelowe obszary z `docs/architektura_katalogi_pliki.md` / `SPEC-GRANICE` F-6 widoczne bez równoległego drzewa (major 1.1).

**Artefakty:**

- Przeniesienie: `packages/shared/src/ids.ts` → `packages/shared/src/ids/index.ts` (treść bez zmian)
- Przeniesienie: `packages/shared/src/session.ts` (+ `session.spec.ts`) → `packages/shared/src/session/`
- Przeniesienie: `packages/shared/src/sheets-port.ts` → `packages/shared/src/sheets/index.ts`
- Aktualizacja: `packages/shared/src/index.ts` (re-eksporty ze ścieżek katalogowych)
- Nowe katalogi (puste / `.gitkeep`): `apps/api/src/logging/`, `apps/api/src/config/`, `apps/api/src/common/`
- Nowe: `apps/frontend/src/features/tracking/.gitkeep`, `catalog/.gitkeep`, `summary/.gitkeep`
- Nowe katalogi workera (puste na razie): `apps/worker/src/logging/`, `apps/worker/src/metrics/`, `apps/worker/src/config/`
- Usunięcie starych płaskich plików shared po przeniesieniu

**Implementacja — shared barrel**

`packages/shared/src/index.ts` (kompletny po przeniesieniu):

```typescript
export {
  asEmployerId,
  asProjectId,
  asSheetId,
  asTrackingId,
  asTrackingIntervalId,
  asUserId,
} from "./ids";
export type {
  EmployerId,
  ProjectId,
  SheetId,
  TrackingId,
  TrackingIntervalId,
  UserId,
} from "./ids";

export {
  assertSessionTransition,
  currentSegmentDurationMs,
  sessionWorkDurationMs,
} from "./session";
export type {
  SessionStatus,
  SessionTransition,
  TrackingIntervalView,
  TrackingSession,
} from "./session";

export {
  SHEETS_CREATE_QUEUE,
  SHEETS_DELETE_QUEUE,
  SHEETS_JOB_RETRY,
  SHEETS_SYNC_QUEUE,
} from "./sheets";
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

W `ids/index.ts`, `session/index.ts`, `sheets/index.ts`: przenieś istniejącą treść 1:1 (sesja dostaje zmiany w KROK 3). Import w `session` z `../ids`. Spec sesji: `session/session.spec.ts`, importy względne `./index` lub `./`.

Frontend: **tylko** trzy katalogi z `.gitkeep` — bez przenoszenia `components/*` (Faza 4).

Api: utwórz puste `logging/`, `config/`, `common/` (pliki w kolejnych krokach). **Nie** przenoś jeszcze `pino-logger.ts` w tym kroku (KROK 6), żeby nie łamać bootstrapu w połowie diffu layoutu — katalogi istnieją; przenosiny pliku w DX.

**Biblioteki:** brak nowych.

**Testy:** `pnpm --filter @time-tracking/shared test` — eksporty nadal resolvują (`shared_package_exports_resolvable.spec.ts`).

**DoD kroku:**

- Istnieją `packages/shared/src/{ids,session,sheets}/` i barrel bez zmiany publicznego API pakietu.
- Istnieją `apps/api/src/{logging,config,common}/`, `apps/worker/src/{logging,metrics,config}/`, `apps/frontend/src/features/{tracking,catalog,summary}/`.
- Brak równoległych duplikatów starych płaskich plików shared.

---

### KROK 2 — Brandowane ID w sygnaturach domenowych

**Status:** `WYKONANY`

**Cel:** Brandy v1 w serwisach tracking / employers / projects zgodnie z `docs/brand_types.md`, `SPEC-GRANICE` F-7 (major 1.2). Cast na granicy controller → serwis.

**Artefakty:**

- Zmiana: `apps/api/src/tracking/tracking.service.ts`, `tracking.controller.ts`
- Zmiana: `apps/api/src/employers/employers.service.ts`, `employers.controller.ts`
- Zmiana: `apps/api/src/projects/projects.service.ts`, `projects.controller.ts`
- Dopasowanie: `tracking.service.spec.ts` (sygnatury)

**Refaktor — tracking.service**

**Teraz:**

```typescript
async start(userId: string, projectId: string): Promise<TrackingSession> {
```

**Zamień na:**

```typescript
async start(userId: UserId, projectId: ProjectId): Promise<TrackingSession> {
```

Analogicznie `pause` / `resume` / `stop` / `getActive` / `requireActive` / `findActiveRaw`: parametr `userId: UserId`.

**Refaktor — tracking.controller `start`**

**Teraz:**

```typescript
return this.tracking.start(user.id, body.projectId);
```

**Zamień na:**

```typescript
return this.tracking.start(user.id, asProjectId(body.projectId));
```

(`user.id` już jest `UserId` z `AuthUser`.)

**Refaktor — employers.service**

**Teraz:**

```typescript
export type EmployerView = {
  id: string;
  name: string;
};

async list(userId: string): Promise<EmployerView[]> { ... }
async get(userId: string, id: string): Promise<EmployerView> { ... }
async create(userId: string, name: string): Promise<EmployerView> { ... }
async update(userId: string, id: string, name: string): Promise<EmployerView> { ... }
async remove(userId: string, id: string): Promise<void> { ... }
```

**Zamień na:**

```typescript
import {
  asEmployerId,
  type EmployerId,
  type UserId,
} from "@time-tracking/shared";

export type EmployerView = {
  id: EmployerId;
  name: string;
};

async list(userId: UserId): Promise<EmployerView[]> { ... }
async get(userId: UserId, id: EmployerId): Promise<EmployerView> { ... }
async create(userId: UserId, name: string): Promise<EmployerView> { ... }
async update(userId: UserId, id: EmployerId, name: string): Promise<EmployerView> { ... }
async remove(userId: UserId, id: EmployerId): Promise<void> { ... }

function toView(row: Employer): EmployerView {
  return { id: asEmployerId(row.id), name: row.name };
}
```

Controller: po `ParseUUIDPipe` — `asEmployerId(id)` przed wywołaniem serwisu.

**Refaktor — projects.service** (ten sam wzorzec)

- `ProjectView.id: ProjectId`, `employerId: EmployerId`
- Metody: `userId: UserId`, `id: ProjectId`, `input.employerId: EmployerId`
- `toView`: `asProjectId` / `asEmployerId` na granicy wiersza Prisma
- Controller: `asProjectId` / `asEmployerId` po walidacji DTO / UUID

**Nie** branduj pól View wystawianych jako JSON poza ID z listy v1. Nie ruszaj worker handlers poza istniejącymi castami.

**Biblioteki:** brak.

**Testy:** unit `tracking.service.spec.ts` — wywołania z `asUserId` / `asProjectId` w harneście.

**DoD kroku:**

- Serwisy employers / projects / tracking przyjmują brandowane ID w sygnaturach publicznych.
- `as*` tylko w controllerach / `toView` / istniejących granicach auth — nie „dla kompilacji” w środku serwisu.
- `pnpm --filter @time-tracking/api test` zielone dla unitów tracking.

---

### KROK 3 — Reguły sesji + `IntervalType` w shared

**Status:** `WYKONANY`

**Cel:** SSOT przejść sesji gotowy pod typed intervale (`docs/data_flow.md`, major 1.3); `sessionWorkDurationMs` liczy wyłącznie `work`.

**Artefakty:**

- Zmiana: `packages/shared/src/session/index.ts` (+ spec)

**Refaktor — typy intervali i duration**

**Teraz:**

```typescript
export type TrackingIntervalView = {
  startedAt: Date;
  endedAt: Date | null;
};

/** Work duration in ms: sum of (endedAt ?? now) - startedAt over intervals. */
export function sessionWorkDurationMs(
  intervals: readonly TrackingIntervalView[],
  now: Date = new Date(),
): number {
  return intervals.reduce((sum, interval) => {
    const end = interval.endedAt ?? now;
    return sum + Math.max(0, end.getTime() - interval.startedAt.getTime());
  }, 0);
}
```

**Zamień na:**

```typescript
export type IntervalType = "work" | "pause";

export type TrackingIntervalView = {
  type: IntervalType;
  startedAt: Date;
  endedAt: Date | null;
};

/** Work duration in ms: sum only intervals with type "work". */
export function sessionWorkDurationMs(
  intervals: readonly TrackingIntervalView[],
  now: Date = new Date(),
): number {
  return intervals.reduce((sum, interval) => {
    if (interval.type !== "work") {
      return sum;
    }
    const end = interval.endedAt ?? now;
    return sum + Math.max(0, end.getTime() - interval.startedAt.getTime());
  }, 0);
}
```

`currentSegmentDurationMs`:

- `running` — ostatni otwarty interval z `type === "work"`;
- `paused` — ostatni otwarty `type === "pause"`; jeśli brak (stan legacy), fallback: ostatni `endedAt` jak dziś.

Eksport `IntervalType` z barrel `packages/shared/src/index.ts`.

`assertSessionTransition` — bez zmiany zbioru przejść (już spełnia DoD major 1.3).

**Testy — uzupełnij** `session/session.spec.ts`:

- duration z mieszanką `work` + `pause` liczy tylko `work`;
- istniejące case’y: dodaj `type: "work"` (i pauzy tam, gdzie scenariusz pause) do fixture’ów.

**DoD kroku:**

- `IntervalType` wyeksportowany; view wymaga `type`.
- Niedozwolone przejście nadal rzuca; test shared zielony.
- Gotowość pod KROK 4 bez reguł w BFF/UI.

---

### KROK 4 — Persistence: `work` | `pause`, jedna aktywna sesja, sync

**Status:** `WYKONANY`

**Cel:** Log intervali z typem w DB; pause/resume zapisują segmenty; partial unique + `isSynced` pozostają (`SPEC-PERSISTENCE` F-4/F-6, major 1.4).

**Artefakty:**

- Zmiana: `packages/db/prisma/schema.prisma`
- Nowa migracja SQL w `packages/db/prisma/migrations/<timestamp>_interval_type/`
- Zmiana: `apps/api/src/tracking/tracking.service.ts` (+ spec)

**Schema — dopisz enum i pole**

```prisma
enum IntervalType {
  work
  pause
}

model TrackingInterval {
  id         String       @id @default(uuid()) @db.Uuid
  trackingId String       @db.Uuid
  tracking   Tracking     @relation(fields: [trackingId], references: [id], onDelete: Cascade)
  type       IntervalType
  startedAt  DateTime
  endedAt    DateTime?
  createdAt  DateTime     @default(now())
  updatedAt  DateTime     @updatedAt

  @@index([trackingId])
}
```

**Migracja SQL (kompletna treść pliku `migration.sql`):**

```sql
-- CreateEnum
CREATE TYPE "IntervalType" AS ENUM ('work', 'pause');

-- AlterTable
ALTER TABLE "TrackingInterval" ADD COLUMN "type" "IntervalType";

-- Backfill: dotychczasowe wiersze = segmenty pracy
UPDATE "TrackingInterval" SET "type" = 'work' WHERE "type" IS NULL;

ALTER TABLE "TrackingInterval" ALTER COLUMN "type" SET NOT NULL;
```

Partial unique jednej aktywnej sesji — **bez zmian** (już w `20261128120000_tracking_one_active_per_user`).

**Refaktor — tracking.service (lifecycle)**

`start` — create interval z `type: "work"`:

```typescript
intervals: { create: [{ startedAt: now, type: "work" }] },
```

`pause` — domknij otwarty `work`, otwórz `pause`:

```typescript
const open = active.intervals.find((i) => i.endedAt === null && i.type === "work");
// ...
await this.prisma.$transaction(async (tx) => {
  await tx.trackingInterval.update({
    where: { id: open.id },
    data: { endedAt: now },
  });
  await tx.trackingInterval.create({
    data: { trackingId: active.id, startedAt: now, type: "pause" },
  });
});
```

`resume` — domknij otwarty `pause`, otwórz `work`:

```typescript
const openPause = active.intervals.find(
  (i) => i.endedAt === null && i.type === "pause",
);
// ...
await this.prisma.$transaction(async (tx) => {
  await tx.trackingInterval.update({
    where: { id: openPause.id },
    data: { endedAt: now },
  });
  await tx.trackingInterval.create({
    data: { trackingId: active.id, startedAt: now, type: "work" },
  });
});
```

`stop` — domknij dowolny otwarty interval; `stoppedAt` + `isSynced: false`; potem enqueue (bez zmiany kolejności).

`statusOf`:

```typescript
private statusOf(tracking: TrackingWithIntervals): SessionStatus {
  if (tracking.stoppedAt) {
    return "stopped";
  }
  const open = tracking.intervals.find((i) => i.endedAt === null);
  if (open?.type === "pause") {
    return "paused";
  }
  if (open?.type === "work") {
    return "running";
  }
  return "paused";
}
```

`toSession` — mapuj `type` do `TrackingIntervalView`.

**Testy:**

- Unit: pause tworzy zamknięty `work` + otwarty `pause`; resume odwrotnie; `sessionWorkDurationMs` z mapped intervals nie liczy pauzy.
- Istniejący test integracyjny drugiej aktywnej sesji — bez regresji (constraint już jest).

**DoD kroku:**

- Migracja deployowalna; nowe intervale mają `type`.
- Pause/resume zgodne z `docs/data_flow.md` / komunikacją.
- Jedna aktywna sesja nadal gwarantowana w DB; stop ustawia `isSynced=false` przed enqueue.

---

### KROK 5 — Envelope błędów + kontrakt Sheets (mock OK)

**Status:** `WYKONANY`

**Cel:** Jeden kształt błędu HTTP `{ statusCode, message, code? }` (`SPEC-KOMUNIKACJA` F-2, major 1.5); potwierdzenie nazw jobów / portu (już w shared — bez zmiany kontraktu).

**Artefakty:**

- Nowy: `apps/api/src/common/error-envelope.ts`
- Nowy: `apps/api/src/common/http-exception.filter.ts`
- Zmiana: `apps/api/src/main.ts` (global filter)
- Zmiana: `apps/api/src/tracking/tracking.service.ts` (kod `ACTIVE_SESSION_EXISTS`)
- Opcjonalnie: asercja kształtu w teście integracyjnym api

**Nowy plik — `error-envelope.ts`:**

```typescript
export type ErrorEnvelope = {
  statusCode: number;
  message: string;
  code?: string;
};

export function isErrorEnvelope(value: unknown): value is ErrorEnvelope {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.statusCode === "number" &&
    typeof record.message === "string"
  );
}
```

**Nowy plik — `http-exception.filter.ts`:**

```typescript
import {
  Catch,
  type ArgumentsHost,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import type { Response } from "express";
import { isErrorEnvelope, type ErrorEnvelope } from "./error-envelope";

@Catch()
export class HttpEnvelopeFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const envelope = toEnvelope(status, body);
      res.status(status).json(envelope);
      return;
    }

    const fallback: ErrorEnvelope = {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: "Internal server error",
    };
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(fallback);
  }
}

function toEnvelope(status: number, body: string | object): ErrorEnvelope {
  if (typeof body === "string") {
    return { statusCode: status, message: body };
  }
  if (isErrorEnvelope(body)) {
    return {
      statusCode: body.statusCode,
      message: body.message,
      ...(body.code !== undefined ? { code: body.code } : {}),
    };
  }
  const record = body as Record<string, unknown>;
  const message = normalizeMessage(record.message) ?? "Error";
  const code = typeof record.code === "string" ? record.code : undefined;
  return {
    statusCode: status,
    message,
    ...(code !== undefined ? { code } : {}),
  };
}

function normalizeMessage(message: unknown): string | undefined {
  if (typeof message === "string") {
    return message;
  }
  if (Array.isArray(message) && message.every((m) => typeof m === "string")) {
    return message.join("; ");
  }
  return undefined;
}
```

Źródło API: Nest Exception filters + HttpException body (Context7). Envelope **bez** `timestamp`/`path` — zgodne z docs komunikacji (tylko `statusCode`, `message`, `code?`).

**Refaktor — drugi start**

**Teraz:**

```typescript
throw new ForbiddenException("Active tracking session already exists");
```

**Zamień na** (oba miejsca: pre-check i P2002):

```typescript
throw new ForbiddenException({
  statusCode: 403,
  message: "Active tracking session already exists",
  code: "ACTIVE_SESSION_EXISTS",
});
```

**Refaktor — `main.ts`**

Po utworzeniu app:

```typescript
app.useGlobalFilters(new HttpEnvelopeFilter());
```

**Sheets:** bez zmian kodu portu/kolejek — DoD to weryfikacja: nazwy `sheets.sync-row` / `sheets.create-spreadsheet` / `sheets.delete-spreadsheet`, mock w workerze. W teście / review: grep stałych z `@time-tracking/shared`.

**Testy:**

- Unit filtra (opcjonalnie lekki) albo integracja: `POST /tracking/start` przy aktywnej sesji → body z `statusCode`, `message`, `code: "ACTIVE_SESSION_EXISTS"`.
- ValidationPipe: odpowiedź 400 ma `statusCode` + `message` (string), **bez** wymogu pola Nest `error`.

**DoD kroku:**

- Błędy HTTP api w kształcie envelope.
- `ACTIVE_SESSION_EXISTS` przy konflikcie aktywnej sesji.
- Kontrakt trzech jobów + `SheetsPort` bez zmiany nazw; mock wystarcza.

---

### KROK 6 — Fundament DX: config, logging, metryki workera

**Status:** `WYKONANY`

**Cel:** Config + pino w katalogach modułowych; `/metrics` na api **i** workerze (`docs/observability.md`, `SPEC-GRANICE` F-8/F-9, major 1.6).

**Artefakty:**

- Zależności: `@nestjs/config` w `apps/api` i `apps/worker`; `@nestjs/platform-express` w **worker** (HTTP listen)
- Przeniesienie: `apps/api/src/pino-logger.ts` → `apps/api/src/logging/pino-logger.ts`
- Nowy: `apps/api/src/config/env.validation.ts`
- Nowy: `apps/worker/src/logging/pino-logger.ts` (kopia / współdzielony minimalny ten sam kształt)
- Nowy: `apps/worker/src/metrics/metrics.service.ts`, `metrics.controller.ts`, `metrics.module.ts`
- Nowy: `apps/worker/src/config/env.validation.ts`
- Zmiana: `apps/api/src/main.ts`, `app.module.ts`; `apps/worker/src/main.ts`, `app.module.ts`
- Zmiana: `.env.example`, `docker-compose.dev.yml`, `docker-compose.yml` (port workera)

**Nowy — api `config/env.validation.ts`:**

```typescript
import { plainToInstance } from "class-transformer";
import {
  IsBooleanString,
  IsNotEmpty,
  IsOptional,
  IsString,
  validateSync,
} from "class-validator";

class ApiEnv {
  @IsString()
  @IsNotEmpty()
  DATABASE_URL!: string;

  @IsString()
  @IsNotEmpty()
  JWT_SECRET!: string;

  @IsOptional()
  @IsString()
  PORT?: string;

  @IsOptional()
  @IsBooleanString()
  COOKIE_SECURE?: string;

  @IsOptional()
  @IsString()
  LOG_LEVEL?: string;
}

export function validateApiEnv(config: Record<string, unknown>): ApiEnv {
  const parsed = plainToInstance(ApiEnv, config, {
    enableImplicitConversion: false,
  });
  const errors = validateSync(parsed, { skipMissingProperties: false });
  if (errors.length > 0) {
    throw new Error(
      `Invalid API env: ${errors.map((e) => Object.values(e.constraints ?? {}).join(", ")).join("; ")}`,
    );
  }
  return parsed;
}
```

**Api `app.module.ts` — dodaj:**

```typescript
import { ConfigModule } from "@nestjs/config";
import { validateApiEnv } from "./config/env.validation";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateApiEnv,
    }),
    // ... istniejące
  ],
})
export class AppModule {}
```

**Api `main.ts`:** import `PinoLogger` z `./logging/pino-logger`; filtr z KROK 5; port z `process.env.PORT` (ConfigModule ładuje env przy starcie modułu).

**Worker — metrics (minimalne, bez HTTP interceptor api):**

`metrics.service.ts`:

```typescript
import { Injectable, OnModuleInit } from "@nestjs/common";
import { collectDefaultMetrics, register } from "prom-client";

@Injectable()
export class MetricsService implements OnModuleInit {
  onModuleInit(): void {
    collectDefaultMetrics({ register });
  }

  async exposition(): Promise<string> {
    return register.metrics();
  }
}
```

`metrics.controller.ts` — jak w api (`GET /metrics`, content-type Prometheus).

`metrics.module.ts` — controller + service; **bez** `APP_INTERCEPTOR` HTTP (worker nie instrumentuje requestów domenowych).

**Worker `env.validation.ts`:** `DATABASE_URL` required; opcjonalne `PORT` (domyślnie `3002` w main), `LOG_LEVEL`, `SYNC_SWEEPER_INTERVAL_MS`.

**Worker `main.ts` (kompletny):**

```typescript
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { PinoLogger } from "./logging/pino-logger";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    logger: new PinoLogger(),
  });
  const port = Number(process.env.PORT ?? 3002);
  await app.listen(port);
}

void bootstrap();
```

Boss / sweeper startują przez providerów `onModuleInit` jak dziś — bez ApplicationContext.

**Compose + `.env.example`:**

- Worker: `PORT: "3002"`, ports `"3002:3002"` w obu compose.
- `.env.example`: `WORKER_PORT` nie jest wymagany jeśli compose ustawia `PORT` w serwisie worker; dopisz komentarz / `PORT` dla lokalnego `pnpm dev:worker` → `3002`.

**Biblioteki:** `@nestjs/config` (Context7: `ConfigModule.forRoot` + `validate`); `@nestjs/platform-express` w workerze pod `NestFactory.create`.

**Testy:**

- Unit `MetricsService` workera (exposition zwraca tekst z `#` / metryką default).
- Smoke: po starcie workera `GET http://127.0.0.1:3002/metrics` bez auth (manual / lekki test e2e procesu poza CI jeśli zbyt ciężki — minimum: moduł kompiluje się i controller jest zarejestrowany).
- Api: import loggera ze ścieżki `logging/` nie łamie istniejących testów.

**DoD kroku:**

- Api: pino w `logging/`, ConfigModule z walidacją, `/metrics` bez auth.
- Worker: pino, ConfigModule, `NestFactory.create` + `GET /metrics` na porcie 3002.
- Brak luźnego `pino-logger.ts` w root `apps/api/src/`.

#### Propozycja commit message

```text
feat(foundation): align monorepo layout, typed intervals, and ops contracts

Introduce branded domain IDs, work/pause interval persistence, HTTP error
envelope, and worker Prometheus metrics so later API and Sheets phases build
on a stable foundation.
```

---

## Weryfikacja wycinka

| Kryterium | Jak sprawdzić |
|-----------|----------------|
| Major 1.1 | Katalogi shared/api/worker/frontend features wg docs |
| Major 1.2 | Sygnatury serwisów z brandami; cast na granicach |
| Major 1.3 | Shared transitions + `IntervalType`; UI nie jest SSOT |
| Major 1.4 | Migracja `type`; pause/resume tworzą typed wiersze; partial unique + `isSynced` |
| Major 1.5 | Envelope JSON; job names + mock Sheets |
| Major 1.6 | Config + pino katalogi; `/metrics` api i worker |
| SPEC / docs | Brak Zod w shared; Google tylko w workerze (nietknięte); bez Grafany |
| Testy | `pnpm --filter @time-tracking/shared test`; api unit (+ integracja envelope jeśli dodana); worker unit metrics |

---

## Ślad do major (po implementacji — poza tym skillem)

| Pozycja major | Po domknięciu DoD |
|---------------|-------------------|
| Faza 1 | `WYKONANY` |
| Kroki 1.1–1.6 | `WYKONANY` |
| MILESTONE A | `OSIĄGNIĘTY` (po akceptacji prowadzącego) |

Ten plik **nie** edytuje major. Implementacja kodu = osobna sesja (`/feature-implementation` ręcznie, jeśli użytkownik wywoła).
