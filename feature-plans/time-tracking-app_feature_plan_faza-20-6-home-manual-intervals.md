# Time Tracking App — feature plan: Faza 20.6 ręczne interwały dnia na `/home`

**Kotwica major:** Faza 20.6 — Ręczne dodawanie / usuwanie interwałów dnia na `/home` (kroki 20.6.1–20.6.6)  
**Źródła:** `docs/dokumentacja_koncepcyjna.md`, `docs/frontend_ux.md`, `docs/dokumentacja_komunikacji.md`, `docs/data_flow.md`, `docs/dictionary.md`, `docs/sheets_integracja.md`; `spec/SPEC-KOMUNIKACJA.md` (F-1, F-5, F-7), `SPEC-FRONTEND.md` (F-10, F-15), `SPEC-PERSISTENCE.md` (F-6a), `SPEC-SHEETS.md` (F-3, F-4 bez kolumny Task — Task = Faza 21), `SPEC-TESTY.md`; major `time-tracking-app_major_plan.md`  
**Plik:** `feature-plans/time-tracking-app_feature_plan_faza-20-6-home-manual-intervals.md`  
**Statusy kroków:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

**Uwaga wejścia:** Faza 9 major ma status `ODŁOŻONA` — świadome odłożenie potwierdzone w sesji. Wariant **A**: w tym wycinku wdrażamy joby/port `sheets.update-row` / `sheets.delete-row` + ukryte `Tracking.id` (bez UI edit/delete Tracking na `/summary`).

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Cała Faza 20.6 major + zależne joby/port wiersza Sheets (z odłożonej Fazy 9.2, bez UI `/summary`) |
| Poza zakresem | UI `PATCH`/`DELETE /tracking/:trackingId` na `/summary` (reszta Fazy 9); Task / `taskId` / kolumna Task w Sheets (Faza 21); migracja starych Spreadsheet; trasa `/stats` |
| Pass rozwojowy | Sheets update/delete-row + ukryte id **przed** API delete; create manual po sync-row (już jest); BFF przed UI; `op: "remove"` w day-feed przed Usuń w UI |
| Biblioteki | NestJS 12 `@Post` / `@Delete` / `@Param` / `ParseUUIDPipe` / `class-validator` `IsISO8601` / `IsUUID` (Context7 `/websites/nestjs`); Zod 4 w BFF; Next 16 Route Handlers; googleapis Sheets `values.get` / `values.update` / `batchUpdate` (hide column + `deleteDimension`) |

---

## Założenia

- Normy: `SPEC-KOMUNIKACJA` F-1 / F-5 / F-7; `SPEC-PERSISTENCE` F-6a; `SPEC-SHEETS` F-3 (+ F-4 w zakresie ukrytego `Tracking.id` — **bez** kolumny Task); `SPEC-FRONTEND` F-10 / F-15; `docs/data_flow.md` §3b / §3c.
- **Doba lokalna (HOW):** ten sam mechanizm co feed i stats — UI liczy `localDayBounds()`; body `POST /tracking/manual` niesie `from` + `to` (ISO z bounds) obok `projectId` / `startedAt` / `stoppedAt`. API egzekwuje: `from < to`, oba czasy ∈ `[from, to]` oraz `startedAt < stoppedAt`. Bez stałej strefy serwera.
- **Day-feed:** po create → `op: "upsert"`; po delete → `op: "remove"` + `intervalId` (rozszerzenie shared; komentarz w day-feed zapowiadał `remove` przy mutacjach). Stats: istniejący refetch po `revision` z `useDayFeed`.
- **Sheets:** create → `sheets.sync-row` (jak stop). Delete ostatniego Interval → `sheets.delete-row`. Delete nieostatniego → `sheets.update-row`. Fail-soft: błąd Google nie cofa DB. Brak Sheet na projekcie → brak enqueue update/delete-row.
- **Delete Interval:** wyłącznie zamknięty (`endedAt` ustawione); otwarty → 400 (chroni aktywną sesję / otwarty odcinek).
- **Bez** `taskId` w create; **bez** add/delete na `/summary`.
- Typy: brandowane ID w shared; bez `any`. Frontend: bez unitów komponentów (`SPEC-TESTY` F-4) — unit/integracja API + handlery workera.

---

## FAZA 1 — Sheets: update-row / delete-row + ukryte Tracking.id

Mapowanie: zależność major 20.6.2 (enqueue) + wariant A względem Fazy 9.2; szablon pod lookup wiersza.

### KROK 1 — Shared: typy portu + kolejki/payloady + day-feed `remove`

**Status:** `WYKONANY`

**Cel:** Kontrakt jobów/portu update/delete wiersza oraz event `remove` w feedzie — `SPEC-SHEETS` F-3/F-4 (id), `SPEC-KOMUNIKACJA` F-5.

**Artefakty:**

- Zmiana: `packages/shared/src/sheets/index.ts`
- Zmiana: `packages/shared/src/day-feed/index.ts`
- Zmiana: `packages/shared/src/index.ts`

**Implementacja**

#### Refaktor — `packages/shared/src/sheets/index.ts`

`teraz` (fragment portu + kolejek):

```typescript
export interface SheetsPort {
  appendSessionRow(
    input: AppendSessionRowInput,
    auth?: SheetsGoogleAuth,
  ): Promise<void>;
  createSpreadsheet(
    input: CreateSpreadsheetInput,
    auth?: SheetsGoogleAuth,
  ): Promise<CreateSpreadsheetResult>;
  deleteSpreadsheet(
    input: DeleteSpreadsheetInput,
    auth?: SheetsGoogleAuth,
  ): Promise<void>;
}

export const SHEETS_SYNC_QUEUE = "sheets.sync-row" as const;
export const SHEETS_CREATE_QUEUE = "sheets.create-spreadsheet" as const;
export const SHEETS_DELETE_QUEUE = "sheets.delete-spreadsheet" as const;
```

`zamień na`:

```typescript
/** Same row shape as append — lookup by hidden Tracking.id. */
export type UpdateSessionRowInput = AppendSessionRowInput;

export type DeleteSessionRowInput = {
  trackingId: TrackingId;
  spreadsheetId: string;
};

export interface SheetsPort {
  appendSessionRow(
    input: AppendSessionRowInput,
    auth?: SheetsGoogleAuth,
  ): Promise<void>;
  updateSessionRow(
    input: UpdateSessionRowInput,
    auth?: SheetsGoogleAuth,
  ): Promise<void>;
  deleteSessionRow(
    input: DeleteSessionRowInput,
    auth?: SheetsGoogleAuth,
  ): Promise<void>;
  createSpreadsheet(
    input: CreateSpreadsheetInput,
    auth?: SheetsGoogleAuth,
  ): Promise<CreateSpreadsheetResult>;
  deleteSpreadsheet(
    input: DeleteSpreadsheetInput,
    auth?: SheetsGoogleAuth,
  ): Promise<void>;
}

export const SHEETS_SYNC_QUEUE = "sheets.sync-row" as const;
export const SHEETS_CREATE_QUEUE = "sheets.create-spreadsheet" as const;
export const SHEETS_DELETE_QUEUE = "sheets.delete-spreadsheet" as const;
export const SHEETS_UPDATE_QUEUE = "sheets.update-row" as const;
export const SHEETS_DELETE_ROW_QUEUE = "sheets.delete-row" as const;

export type SheetsUpdateRowJobPayload = {
  trackingId: string;
};

export type SheetsDeleteRowJobPayload = {
  trackingId: string;
  spreadsheetId: string;
};
```

(`AppendSessionRowInput`, create/delete spreadsheet, `SHEETS_JOB_RETRY`, sync/create/delete spreadsheet payloads — **bez zmian**.)

#### Refaktor — `packages/shared/src/day-feed/index.ts`

`teraz`:

```typescript
/** Faza 10: tylko upsert. `remove` dojdzie z mutacjami Tracking (Faza 9). */
export type DayFeedEvent = {
  op: "upsert";
  interval: DayFeedInterval;
};
```

`zamień na`:

```typescript
/** Upsert zamkniętego interwału; remove po `DELETE /intervals/:intervalId`. */
export type DayFeedEvent =
  | { op: "upsert"; interval: DayFeedInterval }
  | { op: "remove"; intervalId: TrackingIntervalId };
```

#### Refaktor — `packages/shared/src/index.ts`

Dopisz eksporty: `SHEETS_UPDATE_QUEUE`, `SHEETS_DELETE_ROW_QUEUE`, typy `UpdateSessionRowInput`, `DeleteSessionRowInput`, `SheetsUpdateRowJobPayload`, `SheetsDeleteRowJobPayload`.

**DoD kroku:**

- Port kompiluje się z `updateSessionRow` / `deleteSessionRow`; kolejki wyeksportowane; `DayFeedEvent` ma `remove`.

---

### KROK 2 — Adaptery mock/Google: szablon + update/delete wiersza

**Status:** `WYKONANY`

**Cel:** Ukryte `Tracking.id` w kolumnie A; lookup update/delete — `SPEC-SHEETS` F-4 (bez Task). Kolumna Task = Faza 21.

**Artefakty:**

- Zmiana: `apps/worker/src/sheets/sheet-display.ts`
- Zmiana: `apps/worker/src/sheets/mock-sheets.adapter.ts`
- Zmiana: `apps/worker/src/sheets/google-sheets.adapter.ts`
- Zmiana: `apps/worker/src/sheets/google-sheets.adapter.spec.ts`
- Wszystkie testy budujące stub `SheetsPort` — dopisz brakujące metody

**Implementacja**

#### Refaktor — `apps/worker/src/sheets/sheet-display.ts` (kompletny plik)

```typescript
export const SHEETS_DISPLAY_TZ = "Europe/Warsaw" as const;

/** Kolumna A = Tracking.id (ukryta w Google); B–F prezentacja. Task = Faza 21. */
export const SHEET_HEADER_ROW = [
  "Tracking.id",
  "Nazwa projektu",
  "Nazwa pracodawcy",
  "Start",
  "Stop",
  "Czas pracy",
] as const;

export function formatSheetsDateTime(iso: string): string {
  return new Intl.DateTimeFormat("pl-PL", {
    timeZone: SHEETS_DISPLAY_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

export function formatWorkDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function sessionRowValues(input: {
  trackingId: string;
  projectName: string;
  employerName: string;
  startedAt: string;
  stoppedAt: string;
  workDurationMs: number;
}): string[] {
  return [
    input.trackingId,
    input.projectName,
    input.employerName,
    formatSheetsDateTime(input.startedAt),
    formatSheetsDateTime(input.stoppedAt),
    formatWorkDuration(input.workDurationMs),
  ];
}
```

#### Refaktor — `MockSheetsAdapter`

Dopisz pola i metody (zachowaj `auth?`):

```typescript
readonly updated: UpdateSessionRowInput[] = [];
readonly deletedRows: DeleteSessionRowInput[] = [];

async updateSessionRow(
  input: UpdateSessionRowInput,
  _auth?: SheetsGoogleAuth,
): Promise<void> {
  const idx = this.appended.findIndex(
    (r) =>
      r.trackingId === input.trackingId &&
      r.spreadsheetId === input.spreadsheetId,
  );
  if (idx >= 0) {
    this.appended[idx] = input;
  } else {
    this.appended.push(input);
  }
  this.updated.push(input);
  this.logger.log(
    `MockSheets update tracking=${input.trackingId} sheet=${input.spreadsheetId}`,
  );
}

async deleteSessionRow(
  input: DeleteSessionRowInput,
  _auth?: SheetsGoogleAuth,
): Promise<void> {
  const next = this.appended.filter(
    (r) =>
      !(
        r.trackingId === input.trackingId &&
        r.spreadsheetId === input.spreadsheetId
      ),
  );
  this.appended.length = 0;
  this.appended.push(...next);
  this.deletedRows.push(input);
  this.logger.log(
    `MockSheets delete-row tracking=${input.trackingId} sheet=${input.spreadsheetId}`,
  );
}
```

#### Refaktor — `GoogleSheetsAdapter`

1. `appendSessionRow`: range `A:F`, `sessionRowValues({ ...input, trackingId: input.trackingId })`.
2. `createSpreadsheet`: header `A1:F1`; potem `spreadsheets.batchUpdate` z `updateDimensionProperties` — kolumna A `hiddenByUser: true`, `fields: "hiddenByUser"`; `sheetId` z `created.data.sheets?.[0]?.properties?.sheetId ?? 0`.
3. `updateSessionRow`: `findRowIndexByTrackingId`; brak → `appendSessionRow`; jest → `values.update` `A{n}:F{n}`.
4. `deleteSessionRow`: find; brak → return; jest → `batchUpdate` `deleteDimension` ROWS (`startIndex` / `endIndex` = index 0-based wiersza).

Helper prywatny:

```typescript
private async findRowIndexByTrackingId(
  sheets: ReturnType<GoogleSheetsAdapter["sheetsClient"]>,
  spreadsheetId: string,
  trackingId: string,
): Promise<number | null> {
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: "A:A",
  });
  const rows = res.data.values ?? [];
  for (let i = 1; i < rows.length; i += 1) {
    if (rows[i]?.[0] === trackingId) return i;
  }
  return null;
}
```

**Testy** (`google-sheets.adapter.spec.ts`): mock `values.get` + `spreadsheets.batchUpdate`; expect `A1:F1`, wiersz długości 6 z `trackingId` w `[0]`; case update + delete-row; create woła hide column.

**DoD kroku:**

- Nowy arkusz: 6 kolumn, A ukryta; append niesie id; mock update/delete bez sieci; testy adaptera zielone.

---

### KROK 3 — Handlery workera + QueueService enqueue

**Status:** `WYKONANY`

**Cel:** Worker obsługuje `sheets.update-row` / `sheets.delete-row`; API może enqueue’ować.

**Artefakty:**

- Nowy: `apps/worker/src/sheets/update-row.handler.ts`
- Nowy: `apps/worker/src/sheets/update-row.handler.spec.ts`
- Nowy: `apps/worker/src/sheets/delete-row.handler.ts`
- Nowy: `apps/worker/src/sheets/delete-row.handler.spec.ts`
- Zmiana: `apps/worker/src/app.module.ts`
- Zmiana: `apps/worker/src/boss/boss.service.ts`
- Zmiana: `apps/api/src/queue/queue.service.ts`

#### Nowy plik — `apps/worker/src/sheets/update-row.handler.ts`

```typescript
import { Inject, Injectable, Logger } from "@nestjs/common";
import {
  asProjectId,
  asTrackingId,
  employerPresentationLabel,
  sessionWorkDurationMs,
  type SheetsPort,
  type SheetsUpdateRowJobPayload,
} from "@time-tracking/shared";
import { PrismaClient } from "@time-tracking/db";
import { resolveOwnerSheetsAuth } from "./resolve-owner-refresh-token";
import { SHEETS_PORT } from "./sheets.tokens";

@Injectable()
export class UpdateRowHandler {
  private readonly logger = new Logger(UpdateRowHandler.name);

  constructor(
    private readonly prisma: PrismaClient,
    @Inject(SHEETS_PORT) private readonly sheets: SheetsPort,
  ) {}

  async handle(payload: SheetsUpdateRowJobPayload): Promise<void> {
    this.logger.log(`Handling update-row trackingId=${payload.trackingId}`);
    const tracking = await this.prisma.tracking.findUnique({
      where: { id: payload.trackingId },
      include: {
        intervals: true,
        project: { include: { sheet: true, employer: true } },
      },
    });

    if (!tracking) {
      this.logger.warn(`Tracking ${payload.trackingId} missing — drop job`);
      return;
    }
    if (!tracking.stoppedAt) {
      throw new Error(`Tracking ${tracking.id} is not stopped`);
    }

    const sheet = tracking.project.sheet;
    if (!sheet) {
      throw new Error(`Project ${tracking.projectId} has no sheet`);
    }

    const auth = await resolveOwnerSheetsAuth(this.prisma, tracking.userId);

    await this.sheets.updateSessionRow(
      {
        trackingId: asTrackingId(tracking.id),
        projectId: asProjectId(tracking.projectId),
        spreadsheetId: sheet.spreadsheetId,
        projectName: tracking.project.name,
        employerName: employerPresentationLabel(tracking.project.employer),
        startedAt: tracking.startedAt.toISOString(),
        stoppedAt: tracking.stoppedAt.toISOString(),
        workDurationMs: sessionWorkDurationMs(
          tracking.intervals.map((i) => ({
            type: i.type,
            startedAt: i.startedAt,
            endedAt: i.endedAt,
          })),
          tracking.stoppedAt,
        ),
      },
      auth,
    );

    await this.prisma.sheet.update({
      where: { id: sheet.id },
      data: { syncedAt: new Date() },
    });
    this.logger.log(`Updated row for tracking ${tracking.id}`);
  }
}
```

#### Nowy plik — `apps/worker/src/sheets/delete-row.handler.ts`

```typescript
import { Inject, Injectable, Logger } from "@nestjs/common";
import {
  asTrackingId,
  type SheetsDeleteRowJobPayload,
  type SheetsPort,
} from "@time-tracking/shared";
import { PrismaClient } from "@time-tracking/db";
import { resolveOwnerSheetsAuth } from "./resolve-owner-refresh-token";
import { SHEETS_PORT } from "./sheets.tokens";

@Injectable()
export class DeleteRowHandler {
  private readonly logger = new Logger(DeleteRowHandler.name);

  constructor(
    private readonly prisma: PrismaClient,
    @Inject(SHEETS_PORT) private readonly sheets: SheetsPort,
  ) {}

  async handle(payload: SheetsDeleteRowJobPayload): Promise<void> {
    this.logger.log(
      `Handling delete-row trackingId=${payload.trackingId} spreadsheetId=${payload.spreadsheetId}`,
    );
    // Tracking może już nie istnieć — auth po userId z Sheet (spreadsheetId).
    const sheet = await this.prisma.sheet.findFirst({
      where: { spreadsheetId: payload.spreadsheetId },
    });
    if (!sheet) {
      this.logger.warn(
        `Sheet for spreadsheetId=${payload.spreadsheetId} missing — drop job`,
      );
      return;
    }
    const auth = await resolveOwnerSheetsAuth(this.prisma, sheet.userId);
    await this.sheets.deleteSessionRow(
      {
        trackingId: asTrackingId(payload.trackingId),
        spreadsheetId: payload.spreadsheetId,
      },
      auth,
    );
    this.logger.log(`Deleted row for tracking ${payload.trackingId}`);
  }
}
```

**Boss:** `createQueue` + `work` dla `SHEETS_UPDATE_QUEUE` / `SHEETS_DELETE_ROW_QUEUE` (wzór sync); inject handlerów.  
**AppModule:** providers `UpdateRowHandler`, `DeleteRowHandler`.

#### Refaktor — `apps/api/src/queue/queue.service.ts`

Rozszerz unię `MemoryJob` + `send` o update/delete-row; dopisz:

```typescript
async enqueueSheetsUpdateRow(trackingId: string): Promise<string | null> {
  const payload: SheetsUpdateRowJobPayload = { trackingId };
  const jobId = await this.send(SHEETS_UPDATE_QUEUE, payload);
  this.logger.log(
    `Enqueued ${SHEETS_UPDATE_QUEUE} jobId=${jobId ?? "null"} trackingId=${trackingId}`,
  );
  return jobId;
}

async enqueueSheetsDeleteRow(
  trackingId: string,
  spreadsheetId: string,
): Promise<string | null> {
  const payload: SheetsDeleteRowJobPayload = { trackingId, spreadsheetId };
  const jobId = await this.send(SHEETS_DELETE_ROW_QUEUE, payload);
  this.logger.log(
    `Enqueued ${SHEETS_DELETE_ROW_QUEUE} jobId=${jobId ?? "null"} trackingId=${trackingId}`,
  );
  return jobId;
}
```

Test helpers (opcjonalnie): `drainMemoryUpdateRowJobs` / `drainMemoryDeleteRowJobs` — wzór sync/create.

**Testy handlerów:** update — happy path + missing tracking → drop; delete — `deleteSessionRow` + missing sheet → drop.

**DoD kroku:**

- Worker aktualizuje/usuwa wiersz po jobie; API ma enqueue; testy zielone.

#### Propozycja commit message

```text
feat(sheets): add update-row and delete-row with hidden Tracking.id

Row lookup uses a hidden Tracking.id column so interval deletes can sync
Sheets without depending on summary Tracking mutations.
```

---

## FAZA 2 — API + BFF: manual create + delete Interval

Mapowanie: major 20.6.1–20.6.3.

### KROK 1 — API: `POST /tracking/manual`

**Status:** `WYKONANY`

**Cel:** Zamknięta sesja pracy + guardy + `sync-row` + day-feed upsert — major 20.6.1, `SPEC-PERSISTENCE` F-6a, `docs/data_flow.md` §3b.

**Artefakty:**

- Nowy: `apps/api/src/tracking/dto/manual-tracking.dto.ts`
- Zmiana: `apps/api/src/tracking/tracking.service.ts`
- Zmiana: `apps/api/src/tracking/tracking.controller.ts`
- Zmiana: `apps/api/src/tracking/tracking.service.spec.ts`

**Implementacja**

#### Nowy plik — `apps/api/src/tracking/dto/manual-tracking.dto.ts`

```typescript
import { IsISO8601, IsNotEmpty, IsUUID } from "class-validator";

export class ManualTrackingDto {
  @IsUUID()
  @IsNotEmpty()
  projectId!: string;

  @IsISO8601()
  startedAt!: string;

  @IsISO8601()
  stoppedAt!: string;

  /** Granice bieżącej doby lokalnej klienta — jak `localDayBounds()` / stats. */
  @IsISO8601()
  from!: string;

  @IsISO8601()
  to!: string;
}
```

#### Refaktor — `TrackingService` — nowa metoda `manual`

```typescript
async manual(
  userId: UserId,
  input: {
    projectId: ProjectId;
    startedAt: Date;
    stoppedAt: Date;
    dayFrom: Date;
    dayTo: Date;
  },
): Promise<TrackingSession> {
  const project = await this.prisma.project.findFirst({
    where: { id: input.projectId, userId },
  });
  if (!project) {
    throw new NotFoundException("Project not found");
  }

  const active = await this.findActiveRaw(userId);
  if (active) {
    throw new ForbiddenException({
      statusCode: 403,
      message: "Active tracking session already exists",
      code: "ACTIVE_SESSION_EXISTS",
    });
  }

  if (!(input.startedAt.getTime() < input.stoppedAt.getTime())) {
    throw new BadRequestException("startedAt must be before stoppedAt");
  }
  const fromMs = input.dayFrom.getTime();
  const toMs = input.dayTo.getTime();
  const startMs = input.startedAt.getTime();
  const stopMs = input.stoppedAt.getTime();
  if (
    Number.isNaN(fromMs) ||
    Number.isNaN(toMs) ||
    startMs < fromMs ||
    stopMs > toMs ||
    startMs > toMs ||
    stopMs < fromMs
  ) {
    throw new BadRequestException(
      "startedAt/stoppedAt must fall within the local day window",
    );
  }

  const overlap = await this.prisma.trackingInterval.findFirst({
    where: {
      tracking: { userId },
      startedAt: { lt: input.stoppedAt },
      OR: [{ endedAt: null }, { endedAt: { gt: input.startedAt } }],
    },
  });
  if (overlap) {
    throw new BadRequestException("Interval overlaps an existing interval");
  }

  const tracking = await this.prisma.tracking.create({
    data: {
      userId,
      projectId: input.projectId,
      startedAt: input.startedAt,
      stoppedAt: input.stoppedAt,
      isSynced: false,
      intervals: {
        create: [
          {
            type: "work",
            startedAt: input.startedAt,
            endedAt: input.stoppedAt,
          },
        ],
      },
    },
    include: { intervals: true },
  });

  const work = tracking.intervals[0];
  if (work) {
    await this.publishClosedIntervalBestEffort(userId, work.id);
  }
  await this.queue.enqueueSheetsSync(tracking.id);
  return this.toSession(tracking);
}
```

#### Refaktor — `TrackingController`

```typescript
@Post("manual")
@HttpCode(201)
manual(
  @CurrentUser() user: AuthUser,
  @Body() body: ManualTrackingDto,
): Promise<TrackingSession> {
  return this.tracking.manual(user.id, {
    projectId: asProjectId(body.projectId),
    startedAt: new Date(body.startedAt),
    stoppedAt: new Date(body.stoppedAt),
    dayFrom: new Date(body.from),
    dayTo: new Date(body.to),
  });
}
```

**Testy** (rozszerz harness): create OK → stopped + 1 work + enqueue sync; 403 przy active; overlap → 400; poza `from`/`to` → 400; `start >= end` → 400; obcy project → 404.

**DoD kroku:**

- Create OK zapisuje zamkniętą sesję; guardy jak major; po sukcesie sync + upsert feedu.

**Dopisek (implementacja):** API odrzuca też odwrócone okno doby (`from` nie wcześniej niż `to` → 400, komunikat `from must be before to`) — unit `tracking_manual_rejects_inverted_day_window`. Integracja HTTP pokrywa create / 403 active / overlap.

---

### KROK 2 — API: `DELETE /intervals/:intervalId`

**Status:** `WYKONANY`

**Cel:** Delete Interval + reguła ostatni / przeliczenie + Sheets + day-feed remove — major 20.6.2, `docs/data_flow.md` §3c.

**Artefakty:**

- Zmiana: `apps/api/src/intervals/intervals.service.ts`
- Zmiana: `apps/api/src/intervals/intervals.controller.ts`
- Zmiana: `apps/api/src/intervals/intervals.module.ts` (import Queue + DayFeed jeśli brak)
- Nowy: `apps/api/src/intervals/intervals.service.spec.ts` (lub rozszerz istniejący)

**Implementacja**

#### Refaktor — `IntervalsService.remove`

Wstrzyknij `QueueService` + `DayFeedHub` (jak TrackingService).

```typescript
async remove(userId: UserId, intervalId: TrackingIntervalId): Promise<void> {
  const row = await this.prisma.trackingInterval.findUnique({
    where: { id: intervalId },
    include: {
      tracking: {
        include: {
          intervals: true,
          project: { include: { sheet: true } },
        },
      },
    },
  });
  if (!row || row.tracking.userId !== userId) {
    throw new NotFoundException("Interval not found");
  }

  const trackingId = row.trackingId;
  const spreadsheetId = row.tracking.project.sheet?.spreadsheetId;
  const remaining = row.tracking.intervals.filter((i) => i.id !== row.id);
  const isLast = remaining.length === 0;

  await this.prisma.$transaction(async (tx) => {
    if (isLast) {
      await tx.tracking.delete({ where: { id: trackingId } });
      return;
    }
    await tx.trackingInterval.delete({ where: { id: row.id } });
    const startedAt = remaining.reduce(
      (min, i) => (i.startedAt < min ? i.startedAt : min),
      remaining[0]!.startedAt,
    );
    const closedEnds = remaining
      .map((i) => i.endedAt)
      .filter((d): d is Date => d != null);
    const stoppedAt =
      row.tracking.stoppedAt == null
        ? null
        : closedEnds.reduce(
            (max, d) => (d > max ? d : max),
            closedEnds[0] ?? row.tracking.stoppedAt,
          );
    await tx.tracking.update({
      where: { id: trackingId },
      data: {
        startedAt,
        stoppedAt,
        ...(row.tracking.stoppedAt != null ? { isSynced: false } : {}),
      },
    });
  });

  try {
    this.dayFeed.publish(userId, {
      op: "remove",
      intervalId: asTrackingIntervalId(row.id),
    });
  } catch {
    // feed nie cofa commit
  }

  if (isLast) {
    if (spreadsheetId) {
      await this.queue.enqueueSheetsDeleteRow(trackingId, spreadsheetId);
    }
    return;
  }
  if (row.tracking.stoppedAt != null && spreadsheetId) {
    await this.queue.enqueueSheetsUpdateRow(trackingId);
  }
}
```

#### Refaktor — `IntervalsController`

```typescript
@Delete(":intervalId")
@HttpCode(204)
remove(
  @CurrentUser() user: AuthUser,
  @Param("intervalId", ParseUUIDPipe) intervalId: string,
): Promise<void> {
  return this.intervals.remove(user.id, asTrackingIntervalId(intervalId));
}
```

**Testy:** ostatni → tracking usunięty + delete-row; nieostatni zatrzymany → przeliczenie + update-row; cudzy → 404; brak sheet → DB OK, bez joba.

**DoD kroku:**

- Reguła ostatni / nieostatni + ownership + enqueue + `remove` w feedzie.

**Dopisek (implementacja):** przed mutacją — jeśli `endedAt == null`, `BadRequestException("Cannot delete an open interval")` (bez DB / enqueue / feed). Unit + integracja: `intervals_remove_open_interval_returns_400` / `integration_intervals_delete_open_returns_400`. `QueueModule` jest `@Global()` — wystarczy import `DayFeedModule` w `IntervalsModule`.

---

### KROK 3 — BFF: Zod + cienkie proxy

**Status:** `WYKONANY`

**Cel:** Lustrzane ścieżki BFF — major 20.6.3.

**Artefakty:**

- Zmiana: `apps/frontend/src/app/api/tracking/[action]/route.ts` **albo** nowy `apps/frontend/src/app/api/tracking/manual/route.ts`
- Nowy: `apps/frontend/src/app/api/intervals/[intervalId]/route.ts`

**Preferencja (ponytail):** osobny `manual/route.ts` — bez rozdymania `[action]` o body day bounds.

#### Nowy plik — `apps/frontend/src/app/api/tracking/manual/route.ts`

```typescript
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

const ManualBody = z.object({
  projectId: z.string().uuid(),
  startedAt: z.iso.datetime({ offset: true }),
  stoppedAt: z.iso.datetime({ offset: true }),
  from: z.iso.datetime({ offset: true }),
  to: z.iso.datetime({ offset: true }),
});

export async function POST(request: Request): Promise<Response> {
  const parsed = ManualBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid manual tracking payload", issues: parsed.error.issues },
      { status: 400 },
    );
  }
  const jar = await cookies();
  const result = await proxyToApi("/tracking/manual", {
    method: "POST",
    body: parsed.data,
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}
```

#### Nowy plik — `apps/frontend/src/app/api/intervals/[intervalId]/route.ts`

```typescript
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

const IntervalId = z.string().uuid();

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ intervalId: string }> },
): Promise<Response> {
  const { intervalId } = await context.params;
  const parsed = IntervalId.safeParse(intervalId);
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid intervalId" }, { status: 400 });
  }
  const jar = await cookies();
  const result = await proxyToApi(`/intervals/${parsed.data}`, {
    method: "DELETE",
    cookieHeader: cookieHeaderFrom(jar),
  });
  if (result.status === 204) {
    return new NextResponse(null, { status: 204 });
  }
  return NextResponse.json(result.body, { status: result.status });
}
```

**DoD kroku:**

- UI woła create/delete przez BFF; BFF nie enqueue’uje Sheets i nie egzekwuje overlap poza Zod.

**Dopisek (implementacja):** osobne `apps/frontend/src/app/api/tracking/manual/route.ts` oraz `apps/frontend/src/app/api/intervals/[intervalId]/route.ts` (Zod + `proxyToApi`; 204 bez body przy delete).

#### Propozycja commit message

```text
feat(tracking): allow manual closed sessions and interval delete on home

Clients send the same local-day window as the day feed so forgotten work
can be recorded and removed with Sheets sync staying fail-soft.
```

---

## FAZA 3 — UI `/home`: Dodaj + Usuń + spójność stats/SSE

Mapowanie: major 20.6.4–20.6.6.

### KROK 1 — Modal Dodaj + obsługa `remove` w feedzie

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Dialog Dodaj wg `docs/frontend_ux.md`; feed rozumie `remove` — major 20.6.4.

**Artefakty:**

- Nowy: `apps/frontend/src/features/day-feed/add-interval-dialog.tsx`
- Zmiana: `apps/frontend/src/features/day-feed/day-feed-list.tsx`
- Zmiana: `apps/frontend/src/features/day-feed/day-feed.types.ts`
- Zmiana: `apps/frontend/src/features/day-feed/use-day-feed.ts`
- Zmiana: `apps/frontend/src/features/tracking/tracking-panel.tsx` (przekaż `projects` do listy / dialogu)

**Implementacja**

#### Refaktor — typy + `useDayFeed`

`day-feed.types.ts`:

```typescript
export type DayFeedRemoveEvent = {
  op: "remove";
  intervalId: string;
};

export type DayFeedClientEvent = DayFeedUpsertEvent | DayFeedRemoveEvent;
```

W `parseEvent`: obsłuż `op === "remove"` z `intervalId` (string niepusty).  
W listenerze: przy remove → `setItems(prev => prev.filter(x => x.id !== parsed.intervalId))` + `setRevision`.

#### Nowy plik — `add-interval-dialog.tsx` (szkielet kompletny)

```tsx
"use client";

import { useMemo, useState, type ReactElement } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { localDayBounds } from "@/features/day-feed/day-bounds";
import { apiFetch } from "@/lib/api-fetch";
import type { TrackingProjectOption } from "@/features/tracking/tracking.types";

const SUCCESS_CLOSE_MS = 600;

function errorMessage(body: unknown, status: number): string {
  if (
    typeof body === "object" &&
    body !== null &&
    "message" in body &&
    typeof (body as { message: unknown }).message === "string"
  ) {
    return (body as { message: string }).message;
  }
  return `Błąd ${status}`;
}

function combineLocalDayTime(dayKey: string, hhmm: string): Date | null {
  if (!/^\d{2}:\d{2}$/.test(hhmm)) return null;
  const [yh, mh, dh] = dayKey.split("-").map(Number);
  const [h, m] = hhmm.split(":").map(Number);
  if ([yh, mh, dh, h, m].some((n) => Number.isNaN(n))) return null;
  return new Date(yh!, mh! - 1, dh!, h!, m!, 0, 0);
}

export function AddIntervalDialog({
  open,
  onOpenChange,
  projects,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: TrackingProjectOption[];
}): ReactElement {
  const bounds = useMemo(() => localDayBounds(), [open]);
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const startedAt = combineLocalDayTime(bounds.dayKey, startTime);
  const stoppedAt = combineLocalDayTime(bounds.dayKey, endTime);
  const previewMs =
    startedAt && stoppedAt && startedAt.getTime() < stoppedAt.getTime()
      ? stoppedAt.getTime() - startedAt.getTime()
      : null;
  const canSubmit =
    Boolean(projectId) &&
    startedAt != null &&
    stoppedAt != null &&
    previewMs != null &&
    !submitting;

  async function onSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (!canSubmit || !startedAt || !stoppedAt) return;
    setSubmitting(true);
    try {
      const res = await apiFetch("/api/tracking/manual", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          projectId,
          startedAt: startedAt.toISOString(),
          stoppedAt: stoppedAt.toISOString(),
          from: bounds.from,
          to: bounds.to,
        }),
      });
      if (!res.ok) {
        toast.error(errorMessage(await res.json().catch(() => null), res.status));
        return;
      }
      toast.success("Dodano wpis dnia.");
      await new Promise<void>((r) => window.setTimeout(r, SUCCESS_CLOSE_MS));
      onOpenChange(false);
      setStartTime("");
      setEndTime("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="add-interval-dialog">
        <form onSubmit={(e) => void onSubmit(e)}>
          <DialogHeader>
            <DialogTitle>Dodaj czas pracy</DialogTitle>
          </DialogHeader>
          <div className="mt-4 flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="manual-project">Projekt</Label>
              <select
                id="manual-project"
                data-testid="manual-project"
                className="h-11 w-full rounded-(--radius) border border-border bg-card px-3.5"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                required
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-sm text-muted-foreground" data-testid="manual-day">
              Dzień: {bounds.dayKey}
            </p>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="manual-start">Start</Label>
              <input
                id="manual-start"
                data-testid="manual-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="h-11 rounded-(--radius) border border-border bg-card px-3.5"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="manual-end">Koniec</Label>
              <input
                id="manual-end"
                data-testid="manual-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                className="h-11 rounded-(--radius) border border-border bg-card px-3.5"
              />
            </div>
            <p className="text-sm tabular-nums text-muted-foreground" data-testid="manual-preview">
              Czas:{" "}
              {previewMs == null
                ? "—"
                : new Date(previewMs).toISOString().substring(11, 19)}
            </p>
          </div>
          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Anuluj
            </Button>
            <Button type="submit" disabled={!canSubmit} data-testid="manual-submit">
              Zapisz
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

shortcut: podgląd czasu przez `toISOString().substring` pokazuje UTC HH:MM:SS dla duration &lt; 24h — OK dla v1; przy potrzebie UX upgrade → ten sam `formatDuration` co lista.

#### Refaktor — `DayFeedList`

Nagłówek sekcji: obok tytułu button **Dodaj** (nie toggle’uje collapse). Props: `projects: TrackingProjectOption[]`. Stan `addOpen`; montuj `AddIntervalDialog`.

**DoD kroku:**

- Modal blokuje puste / `start >= end`; sukces → toast → close; błąd → toast, modal zostaje; brak Task; feed obsługuje `remove`.

---

### KROK 2 — Usuń na wierszu + confirm

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Confirm jak `/sheets` — major 20.6.5, `SPEC-FRONTEND` F-10 / F-15. Button tylko dla **zamkniętego** interwału (`endedAt != null`); API i tak odrzuca otwarty (FAZA 2).

**Artefakty:**

- Zmiana: `apps/frontend/src/features/day-feed/day-feed-list.tsx`

**Implementacja** — na wierszu zamkniętego interwału button Usuń:

```typescript
function confirmDelete(item: DayFeedListItem): void {
  toast(`Czy na pewno chcesz usunąć ten interwał?`, {
    id: `confirm-delete-interval-${item.id}`,
    toasterId: CONFIRM_TOASTER_ID,
    duration: Infinity,
    action: {
      label: "Usuń",
      onClick: () => {
        void (async () => {
          const res = await apiFetch(`/api/intervals/${item.id}`, {
            method: "DELETE",
          });
          if (!res.ok && res.status !== 204) {
            toast.error(
              errorMessage(await res.json().catch(() => null), res.status),
            );
            return;
          }
          toast.success("Usunięto interwał.");
          // lista / stats: SSE remove + revision → DailyStatsBlock
        })();
      },
    },
    cancel: { label: "Anuluj", onClick: () => undefined },
  });
}
```

Nie usuwaj wiersza lokalnie przed SSE — po sukcesie HTTP i tak przyjdzie `remove` (ew. snapshot przy reconnect). Opcjonalnie optimistic filter po 204 — nie wymagane.

**DoD kroku:**

- Usuń tylko na zamkniętym wierszu; usunięcie wymaga potwierdzenia; po sukcesie toast; lista/stats przez SSE + revision.

---

### KROK 3 — Spójność stats / SSE / brak regresji timer i `/summary`

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** major 20.6.6 — bez nowego kanału stats.

**Artefakty:** brak nowych plików; weryfikacja wiring.

**Checklist:**

1. `DailyStatsBlock` już refetchuje na `revision` z `useDayFeed` — create (upsert) i delete (remove) bumpują `revision`.
2. Timer start/pause/resume/stop nietknięty w `TrackingPanel.call`.
3. `/summary` bez nowych akcji delete Interval / manual.
4. Ręczny smoke: create przy pustej dobie → feed + stats pojawiają się; delete ostatniego → pusta doba → stats ukryte (`visible={items.length > 0}`).

**DoD kroku:**

- Stats i feed spójne po ręcznych mutacjach; timer i `/summary` jak przed fazą.

#### Propozycja commit message

```text
feat(home): add manual day interval create and delete on the day feed

Users can backfill forgotten work for the browser-local day and remove
feed rows with the same confirm and toast rhythm as sheets.
```

---

## Weryfikacja wycinka

| Kryterium | Jak sprawdzić |
|-----------|----------------|
| Kotwica 20.6.1–20.6.6 | API manual + delete Interval + BFF + UI Dodaj/Usuń + stats via SSE revision |
| Wariant A (Sheets) | Port + joby update/delete-row + ukryte id; **bez** UI `/summary` |
| Doba lokalna | Body `from`/`to` = `localDayBounds()`; ten sam mechanizm co feed/stats |
| Docs/SPEC | Bez Task; fail-soft Sheets; envelope 403 active; overlap walidacja |
| Testy | Unit/serwis API + handlery worker; bez unitów React |
| Nagłówki | wyłącznie `FAZA` / `KROK`; commit EN na końcu każdej fazy |

---

## Ślad do major (po implementacji — poza tą sesją)

| Pozycja major | Po implementacji |
|---------------|------------------|
| Faza 20.6 + kroki 20.6.1–20.6.6 | `WYKONANY` |
| Faza 9 | nadal `ODŁOŻONA` (UI `/summary` + `PATCH`/`DELETE /tracking` nietknięte; joby wiersza zaspokojone wariantem A w 20.6) |

---

## Podsumowanie sesji (meta)

- Świadome odłożenie Fazy 9: **tak**.
- Wariant Sheets: **A** (joby/port w 20.6).
- HOW doby: **`from`/`to` z `localDayBounds()`** — spójnie z day-feed i statistics.
