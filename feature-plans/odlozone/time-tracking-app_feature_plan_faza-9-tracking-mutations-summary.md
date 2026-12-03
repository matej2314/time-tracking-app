# Time Tracking App — feature plan: Faza 9 mutacje Tracking + sync wierszy + `/summary`

**Status planu:** `ODŁOŻONY`

**Kotwica major:** Faza 9 — Mutacje Tracking + sync wierszy Sheets + `/summary` (kroki 9.1–9.3)  
**Źródła:** `docs/dokumentacja_komunikacji.md`, `docs/sheets_integracja.md`, `docs/data_flow.md`, `docs/frontend_ux.md`, `docs/dictionary.md`, `docs/testy.md`; `spec/SPEC-KOMUNIKACJA.md`, `SPEC-SHEETS.md`, `SPEC-FRONTEND.md`, `SPEC-PERSISTENCE.md`, `SPEC-TESTY.md`; major `time-tracking-app_major_plan.md`  
**Plik:** `feature-plans/time-tracking-app_feature_plan_faza-9-tracking-mutations-summary.md`  
**Statusy kroków:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY` | `ODŁOŻONA` / `ODŁOŻONY`

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Cała Faza 9 major: `PATCH`/`DELETE /tracking/:trackingId`, joby `update-row`/`delete-row`, port + szablon z ukrytym `Tracking.id`, UI edit/delete na `/summary` |
| Poza zakresem | SSE / feed `/home` (Faza 10), `/export` (Faza 11), multi-user F12, `User.googleRefreshToken` (Faza 13), edycja pojedynczych intervali, zmiana projektu sesji, migracja starych arkuszy bez kolumny id |
| Pass rozwojowy | **Przesunięcie:** major 9.2 (port/joby/szablon) **przed** 9.1 (API), bo enqueue i handlery muszą istnieć zanim API je woła. Potem UI (9.3) |
| Biblioteki | Google Sheets API v4 (`googleapis` ^166): `values.get` / `values.update` / `batchUpdate` (`deleteDimension`, `updateDimensionProperties.hiddenByUser`) — Context7 `/websites/developers_google_workspace_sheets_api`; NestJS 12 (`Patch`/`Delete`/`ParseUUIDPipe` jak employers); Next.js App Router BFF `proxyToApi` |

---

## Założenia

- Normy: `SPEC-KOMUNIKACJA` F-1, F-5, F-7; `SPEC-SHEETS` F-3, F-4, F-5; `SPEC-FRONTEND` F-4; fail-soft jak stop.
- **Edycja = okno całej sesji Tracking** (`startedAt` / `stoppedAt`), nie segmentów. Tylko sesje ze `stoppedAt != null`.
- Po `PATCH`: w transakcji ustaw granice Tracking, **usuń wszystkie intervale**, wstaw **jeden** `work` `[startedAt, stoppedAt]`. Czas pracy = `stoppedAt - startedAt` (zgodne z `sessionWorkDurationMs`). Historia pauz w logu **znika** — świadoma reguła (korekta okna rozliczeniowego).
- `DELETE`: cascade intervali (Prisma), potem enqueue `sheets.delete-row`.
- **Świeża instancja:** szablon od razu z kolumną A = `Tracking.id` (ukryta); brak backfillu starych arkuszy.
- Kolumny wiersza: `A` id (ukryte), `B` projekt, `C` pracodawca, `D` start, `E` stop, `F` czas pracy (było A–E bez id).
- Payload jobów: update → `{ trackingId }`; delete → `{ trackingId, spreadsheetId }` (`spreadsheetId` z enqueue w momencie mutacji — po commit delete Tracking wiersz w DB może już nie istnieć).
- Update bez wiersza w arkuszu → **append** (odzysk). Delete bez wiersza → no-op (idempotentnie).
- BFF: `PATCH`/`DELETE` w istniejącym `tracking/[action]/route.ts` (param = UUID) — bez drugiego dynamicznego segmentu obok `[action]`.
- `GET /intervals`: dopisek `trackingStartedAt` / `trackingStoppedAt` pod formularz edycji w UI.
- Typy: `TrackingId` brandowane; bez `any`. SSE poza wycinkiem.

---

## FAZA 1 — Port, szablon z ukrytym Tracking.id, joby update/delete-row

Mapowanie: major 9.2 (wcześniej niż 9.1 — pass rozwojowy).

### KROK 1 — Shared: typy portu + kolejki/payloady

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Kontrakt jobów i portu pod update/delete wiersza (`SPEC-SHEETS` F-3/F-4, `SPEC-KOMUNIKACJA` F-5).

**Artefakty:**

- Zmiana: `packages/shared/src/sheets/index.ts`
- Zmiana: `packages/shared/src/index.ts`

**Implementacja** — `packages/shared/src/sheets/index.ts` (kompletny plik):

```ts
import type { ProjectId, TrackingId } from "../ids";

export type AppendSessionRowInput = {
  trackingId: TrackingId;
  projectId: ProjectId;
  spreadsheetId: string;
  projectName: string;
  employerName: string;
  startedAt: string;
  stoppedAt: string;
  workDurationMs: number;
};

/** Same row shape as append — lookup by hidden Tracking.id. */
export type UpdateSessionRowInput = AppendSessionRowInput;

export type DeleteSessionRowInput = {
  trackingId: TrackingId;
  spreadsheetId: string;
};

export type CreateSpreadsheetInput = {
  projectId: ProjectId;
  projectName: string;
};

export type CreateSpreadsheetResult = {
  spreadsheetId: string;
  spreadsheetUrl: string;
};

export type DeleteSpreadsheetInput = {
  spreadsheetId: string;
  /** Optional — diagnostics only when sheet was active. */
  projectId?: ProjectId;
};

/** Port for Sheets adapters. */
export interface SheetsPort {
  appendSessionRow(input: AppendSessionRowInput): Promise<void>;
  updateSessionRow(input: UpdateSessionRowInput): Promise<void>;
  deleteSessionRow(input: DeleteSessionRowInput): Promise<void>;
  createSpreadsheet(
    input: CreateSpreadsheetInput,
  ): Promise<CreateSpreadsheetResult>;
  deleteSpreadsheet(input: DeleteSpreadsheetInput): Promise<void>;
}

export const SHEETS_SYNC_QUEUE = "sheets.sync-row" as const;
export const SHEETS_CREATE_QUEUE = "sheets.create-spreadsheet" as const;
export const SHEETS_DELETE_QUEUE = "sheets.delete-spreadsheet" as const;
export const SHEETS_UPDATE_QUEUE = "sheets.update-row" as const;
export const SHEETS_DELETE_ROW_QUEUE = "sheets.delete-row" as const;

export const SHEETS_JOB_RETRY = {
  retryLimit: 3,
  retryDelay: 2,
  retryBackoff: true,
} as const;

export type SheetsSyncJobPayload = {
  trackingId: string;
};

export type SheetsCreateJobPayload = {
  projectId: string;
};

export type SheetsDeleteJobPayload = {
  sheetId: string;
  spreadsheetId: string;
  projectId?: string;
};

export type SheetsUpdateRowJobPayload = {
  trackingId: string;
};

export type SheetsDeleteRowJobPayload = {
  trackingId: string;
  spreadsheetId: string;
};
```

`packages/shared/src/index.ts` — rozszerz eksporty o `SHEETS_UPDATE_QUEUE`, `SHEETS_DELETE_ROW_QUEUE`, typy `UpdateSessionRowInput`, `DeleteSessionRowInput`, `SheetsUpdateRowJobPayload`, `SheetsDeleteRowJobPayload`.

**DoD kroku:**

- Port kompiluje się z `updateSessionRow` / `deleteSessionRow`; stałe `sheets.update-row` / `sheets.delete-row` wyeksportowane ze shared.

---

### KROK 2 — Adaptery mock/Google: szablon + update/delete wiersza

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Ukryte `Tracking.id` w szablonie; lookup update/delete po id (`SPEC-SHEETS` F-4/F-5). Context7: `deleteDimension` (ROWS), `updateDimensionProperties` + `hiddenByUser`.

**Artefakty:**

- Zmiana: `apps/worker/src/sheets/sheet-display.ts`
- Zmiana: `apps/worker/src/sheets/mock-sheets.adapter.ts`
- Zmiana: `apps/worker/src/sheets/google-sheets.adapter.ts`
- Zmiana: `apps/worker/src/sheets/google-sheets.adapter.spec.ts`
- Wszystkie testy budujące obiekt `SheetsPort` — dopisz brakujące metody

**Implementacja**

`sheet-display.ts` — zamień na:

```ts
export const SHEETS_DISPLAY_TZ = "Europe/Warsaw" as const;

/** Kolumna A = Tracking.id (ukryta w Google); B–F prezentacja. */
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

**Mock** — dopisz:

```ts
readonly updated: UpdateSessionRowInput[] = [];
readonly deletedRows: DeleteSessionRowInput[] = [];

async updateSessionRow(input: UpdateSessionRowInput): Promise<void> {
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

async deleteSessionRow(input: DeleteSessionRowInput): Promise<void> {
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

**Google adapter** — zmiany:

1. `appendSessionRow`: range `A:F`, `sessionRowValues` z `trackingId`.
2. `createSpreadsheet`: header `A1:F1`; potem `batchUpdate` ukrycia kolumny A (`hiddenByUser: true`, `fields: "hiddenByUser"`). `sheetId` z `created.data.sheets?.[0]?.properties?.sheetId ?? 0`.
3. `updateSessionRow`: `values.get` `A:A`; wiersz z `values[i][0] === trackingId` (i≥1); brak → `appendSessionRow`; jest → `values.update` `A{n}:F{n}` (n 1-based = i+1).
4. `deleteSessionRow`: get `A:A`; brak → return; jest → `batchUpdate` `deleteDimension` ROWS `startIndex`/`endIndex` (0-based index wiersza).

Helper:

```ts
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

Testy: `A1:E1` → `A1:F1`, długość wiersza 6, komórka[0] = trackingId; case update + delete-row; create woła hide column. Mocki `googleapis`: dopisz `values.get`, `spreadsheets.batchUpdate`.

**DoD kroku:**

- Nowy arkusz: 6 kolumn, A ukryta; append niesie id; mock update/delete bez sieci; testy adaptera zielone.

---

### KROK 3 — Handlery workera + rejestracja w boss (+ testy)

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Worker obsługuje `sheets.update-row` / `sheets.delete-row` (major 9.2).

**Artefakty:**

- Nowy: `apps/worker/src/sheets/update-row.handler.ts`
- Nowy: `apps/worker/src/sheets/update-row.handler.spec.ts`
- Nowy: `apps/worker/src/sheets/delete-row.handler.ts`
- Nowy: `apps/worker/src/sheets/delete-row.handler.spec.ts`
- Zmiana: `apps/worker/src/app.module.ts`
- Zmiana: `apps/worker/src/boss/boss.service.ts`

**Implementacja** — `update-row.handler.ts` (kompletny):

```ts
import { Inject, Injectable, Logger } from "@nestjs/common";
import {
  asProjectId,
  asTrackingId,
  sessionWorkDurationMs,
  type SheetsPort,
  type SheetsUpdateRowJobPayload,
} from "@time-tracking/shared";
import { PrismaClient } from "@time-tracking/db";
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

    await this.sheets.updateSessionRow({
      trackingId: asTrackingId(tracking.id),
      projectId: asProjectId(tracking.projectId),
      spreadsheetId: sheet.spreadsheetId,
      projectName: tracking.project.name,
      employerName: tracking.project.employer.name,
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
    });

    await this.prisma.sheet.update({
      where: { id: sheet.id },
      data: { syncedAt: new Date() },
    });
    this.logger.log(`Updated row for tracking ${tracking.id}`);
  }
}
```

`delete-row.handler.ts` (kompletny) — bez lookupu Tracking w DB:

```ts
import { Inject, Injectable, Logger } from "@nestjs/common";
import {
  asTrackingId,
  type SheetsDeleteRowJobPayload,
  type SheetsPort,
} from "@time-tracking/shared";
import { SHEETS_PORT } from "./sheets.tokens";

@Injectable()
export class DeleteRowHandler {
  private readonly logger = new Logger(DeleteRowHandler.name);

  constructor(@Inject(SHEETS_PORT) private readonly sheets: SheetsPort) {}

  async handle(payload: SheetsDeleteRowJobPayload): Promise<void> {
    this.logger.log(
      `Handling delete-row trackingId=${payload.trackingId} spreadsheetId=${payload.spreadsheetId}`,
    );
    await this.sheets.deleteSessionRow({
      trackingId: asTrackingId(payload.trackingId),
      spreadsheetId: payload.spreadsheetId,
    });
    this.logger.log(`Deleted row for tracking ${payload.trackingId}`);
  }
}
```

**Boss:** `createQueue` + `work` dla `SHEETS_UPDATE_QUEUE` i `SHEETS_DELETE_ROW_QUEUE` (wzór sync); inject handlerów.

**AppModule:** providers `UpdateRowHandler`, `DeleteRowHandler`.

**Testy:** update — happy path `updateSessionRow` + `sheet.update`; missing tracking → drop; delete — `deleteSessionRow` z payloadu.

**DoD kroku:**

- Worker po `trackingId` aktualizuje/usuwa wiersz; mock bez Google; testy handlerów zielone.

#### Propozycja commit message

```text
feat(sheets): add update-row and delete-row jobs with hidden Tracking.id

Session row mutations look up the spreadsheet row by a hidden id column so
summary edits can sync without rewriting the whole sheet.
```

---

## FAZA 2 — API mutacji Tracking (+ BFF)

Mapowanie: major 9.1.

### KROK 1 — Serwis: PATCH/DELETE + reguły domenowe

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Mutacja DB przed enqueue; tylko zatrzymane sesje; collapse intervali (`docs/data_flow.md` §3a).

**Artefakty:**

- Zmiana: `apps/api/src/tracking/tracking.service.ts`
- Zmiana: `apps/api/src/queue/queue.service.ts`

**Implementacja**

`QueueService` — rozszerz unię `MemoryJob`, `createQueue`, `send`, drain helpery oraz:

```ts
async enqueueSheetsUpdateRow(trackingId: string): Promise<string | null> {
  const payload: SheetsUpdateRowJobPayload = { trackingId };
  const jobId = await this.send(SHEETS_UPDATE_QUEUE, payload);
  this.logger.log(
    `Enqueued ${SHEETS_UPDATE_QUEUE} jobId=${jobId ?? "null"} trackingId=${trackingId}`,
  );
  return jobId;
}

async enqueueSheetsDeleteRow(input: {
  trackingId: string;
  spreadsheetId: string;
}): Promise<string | null> {
  const payload: SheetsDeleteRowJobPayload = {
    trackingId: input.trackingId,
    spreadsheetId: input.spreadsheetId,
  };
  const jobId = await this.send(SHEETS_DELETE_ROW_QUEUE, payload);
  this.logger.log(
    `Enqueued ${SHEETS_DELETE_ROW_QUEUE} jobId=${jobId ?? "null"} trackingId=${input.trackingId}`,
  );
  return jobId;
}
```

`TrackingService` — dopisz metody (fragment):

```ts
async updateSession(
  userId: UserId,
  trackingId: TrackingId,
  input: { startedAt: Date; stoppedAt: Date },
): Promise<TrackingSession> {
  if (input.startedAt.getTime() >= input.stoppedAt.getTime()) {
    throw new BadRequestException("startedAt must be before stoppedAt");
  }
  const tracking = await this.prisma.tracking.findFirst({
    where: { id: trackingId, userId },
    include: { intervals: true, project: { include: { sheet: true } } },
  });
  if (!tracking) {
    throw new NotFoundException("Tracking not found");
  }
  if (tracking.stoppedAt == null) {
    throw new BadRequestException("Only stopped sessions can be edited");
  }

  await this.prisma.$transaction(async (tx) => {
    await tx.trackingInterval.deleteMany({ where: { trackingId: tracking.id } });
    await tx.tracking.update({
      where: { id: tracking.id },
      data: {
        startedAt: input.startedAt,
        stoppedAt: input.stoppedAt,
      },
    });
    await tx.trackingInterval.create({
      data: {
        trackingId: tracking.id,
        type: "work",
        startedAt: input.startedAt,
        endedAt: input.stoppedAt,
      },
    });
  });

  await this.queue.enqueueSheetsUpdateRow(tracking.id);
  return this.toSession(await this.getById(tracking.id));
}

async removeSession(
  userId: UserId,
  trackingId: TrackingId,
): Promise<void> {
  const tracking = await this.prisma.tracking.findFirst({
    where: { id: trackingId, userId },
    include: { project: { include: { sheet: true } } },
  });
  if (!tracking) {
    throw new NotFoundException("Tracking not found");
  }
  if (tracking.stoppedAt == null) {
    throw new BadRequestException("Only stopped sessions can be deleted");
  }

  const spreadsheetId = tracking.project.sheet?.spreadsheetId ?? null;

  await this.prisma.tracking.delete({ where: { id: tracking.id } });

  if (spreadsheetId) {
    await this.queue.enqueueSheetsDeleteRow({
      trackingId: tracking.id,
      spreadsheetId,
    });
  }
}
```

**DoD kroku:**

- Po PATCH w DB: jedno `work`, nowe granice; job update enqueue’owany; błąd Google nie dotyczy tego kroku (fail-soft na workerze).

---

### KROK 2 — Controller, DTO, intervals meta, BFF mirror

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Publiczne `PATCH`/`DELETE /tracking/:trackingId` + BFF; pola sesji na liście intervali pod UI.

**Artefakty:**

- Nowy: `apps/api/src/tracking/dto/update-tracking.dto.ts`
- Zmiana: `apps/api/src/tracking/tracking.controller.ts`
- Zmiana: `apps/api/src/intervals/intervals.service.ts`
- Zmiana: `apps/frontend/src/app/api/tracking/[action]/route.ts`
- Zmiana: `apps/frontend/src/features/summary/summary.types.ts` (typy — albo w FAZA 3; tu API)

**Implementacja**

`update-tracking.dto.ts` (kompletny):

```ts
import { IsISO8601 } from "class-validator";

export class UpdateTrackingDto {
  @IsISO8601()
  startedAt!: string;

  @IsISO8601()
  stoppedAt!: string;
}
```

Controller — dopisz (obok istniejących akcji; `:trackingId` z `ParseUUIDPipe`):

```ts
@Patch(":trackingId")
update(
  @CurrentUser() user: AuthUser,
  @Param("trackingId", ParseUUIDPipe) trackingId: string,
  @Body() body: UpdateTrackingDto,
): Promise<TrackingSession> {
  return this.tracking.updateSession(user.id, asTrackingId(trackingId), {
    startedAt: new Date(body.startedAt),
    stoppedAt: new Date(body.stoppedAt),
  });
}

@Delete(":trackingId")
@HttpCode(204)
remove(
  @CurrentUser() user: AuthUser,
  @Param("trackingId", ParseUUIDPipe) trackingId: string,
): Promise<void> {
  return this.tracking.removeSession(user.id, asTrackingId(trackingId));
}
```

Importy: `Delete`, `Param`, `ParseUUIDPipe`, `Patch`, `HttpCode`, DTO, `asTrackingId`.

`IntervalsService` / `IntervalListItem` — dopisz:

```ts
trackingStartedAt: string;
trackingStoppedAt: string | null;
```

mapowanie z `row.tracking.startedAt.toISOString()` i `row.tracking.stoppedAt?.toISOString() ?? null`.

BFF — w `tracking/[action]/route.ts` dopisz `PATCH` i `DELETE`:

```ts
const TrackingIdParam = z.string().uuid();

const UpdateTrackingBody = z.object({
  startedAt: z.string().datetime({ offset: true }),
  stoppedAt: z.string().datetime({ offset: true }),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ action: string }> },
): Promise<Response> {
  const { action: trackingId } = await context.params;
  if (!TrackingIdParam.safeParse(trackingId).success) {
    return NextResponse.json({ message: "Invalid tracking id" }, { status: 400 });
  }
  const parsed = UpdateTrackingBody.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid tracking payload", issues: parsed.error.issues },
      { status: 400 },
    );
  }
  const jar = await cookies();
  const result = await proxyToApi(`/tracking/${trackingId}`, {
    method: "PATCH",
    body: parsed.data,
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ action: string }> },
): Promise<Response> {
  const { action: trackingId } = await context.params;
  if (!TrackingIdParam.safeParse(trackingId).success) {
    return NextResponse.json({ message: "Invalid tracking id" }, { status: 400 });
  }
  const jar = await cookies();
  const result = await proxyToApi(`/tracking/${trackingId}`, {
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

- Mutacja widoczna przez HTTP; BFF mirror bez reguł domenowych; lista intervali niesie granice sesji.

---

### KROK 3 — Testy serwisu

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Regresja domeny mutacji (`SPEC-TESTY`).

**Artefakty:**

- Zmiana: `apps/api/src/tracking/tracking.service.spec.ts`

**Implementacja** — rozszerz harness o `delete` / `deleteMany` na intervalach oraz `drainMemoryUpdateJobs` / `drainMemoryDeleteRowJobs` w queue mocku. Case’y:

1. `updateSession` — collapse do jednego `work`, enqueue update-row.
2. `updateSession` na aktywnej → `BadRequestException`.
3. `updateSession` ze `startedAt >= stoppedAt` → 400.
4. `updateSession` cudzy/brak → `NotFoundException`.
5. `removeSession` — delete + enqueue delete-row ze `spreadsheetId`.
6. `removeSession` aktywna → 400.
7. `removeSession` bez sheet — delete DB, **bez** joba delete-row.

**DoD kroku:**

- Testy zielone; błąd Google nie jest asercjonowany w API (fail-soft na workerze).

#### Propozycja commit message

```text
feat(tracking): allow patch and delete of stopped sessions

Commit session bound edits and removals before enqueueing Sheets row jobs so
Google failures stay fail-soft like stop sync.
```

---

## FAZA 3 — UI edit/delete na `/summary`

Mapowanie: major 9.3.

### KROK 1 — Edycja startedAt/stoppedAt + delete sesji + odświeżenie listy

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Użytkownik edytuje czasy sesji / usuwa sesję z `/summary`; lista odświeża się po sukcesie (`SPEC-FRONTEND` F-4).

**Artefakty:**

- Zmiana: `apps/frontend/src/features/summary/summary.types.ts`
- Zmiana: `apps/frontend/src/features/summary/summary-panel.tsx`

**Implementacja**

`summary.types.ts` — dopisz do `IntervalListItem`:

```ts
trackingStartedAt: string;
trackingStoppedAt: string | null;
```

`summary-panel.tsx` — minimalny UX (wzorzec `confirm` + fetch jak sheets/projects):

1. Kolumna / przyciski **Edytuj** / **Usuń** na wierszu (desktop + mobile), `data-testid={`summary-edit-${item.trackingId}`}` / `summary-delete-…`.
2. Delete: `confirm` → `DELETE /api/tracking/${trackingId}` → `load(filters, page)`.
3. Edit: prosty stan lokalny (modal lub inline): pola `datetime-local` (lub ISO text) zainicjowane z `trackingStartedAt` / `trackingStoppedAt`; submit → `PATCH /api/tracking/${id}` z body ISO; sukces → `load`.
4. Przy wielu intervalach tej samej sesji (przed pierwszą edycją collapse): przyciski na każdym wierszu i tak mutują **całą** sesję — OK; po edycji zostaje jeden `work`.
5. Gdy `trackingStoppedAt == null` (aktywna w filtrze): ukryj / disable mutacje.
6. Błędy → istniejący `error` / osobny `actionError`.

Szkic handlerów:

```ts
async function deleteTracking(trackingId: string): Promise<void> {
  if (!window.confirm("Usunąć całą sesję Tracking?")) return;
  setError(null);
  const res = await fetch(`/api/tracking/${trackingId}`, { method: "DELETE" });
  if (!res.ok && res.status !== 204) {
    setError(errorMessage(await res.json().catch(() => null), res.status));
    return;
  }
  await load(filters, page);
}

async function saveTrackingEdit(
  trackingId: string,
  startedAt: string,
  stoppedAt: string,
): Promise<void> {
  setError(null);
  const res = await fetch(`/api/tracking/${trackingId}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ startedAt, stoppedAt }),
  });
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    setError(errorMessage(body, res.status));
    return;
  }
  setEditingId(null);
  await load(filters, page);
}
```

Bez nowego design systemu / bez Radix Dialog „na zapas” — wystarczy lokalny panel edycji w komponencie (jak prosty blok warunkowy), spójny z istniejącymi inputami.

**DoD kroku:**

- Z UI: edycja czasów i delete sesji; po sukcesie lista `/summary` pokazuje nowy stan; brak zmiany projektu z UI.

#### Propozycja commit message

```text
feat(summary): edit and delete stopped tracking sessions from the list

Wire summary actions to tracking PATCH/DELETE so session bound corrections
refresh the intervals table after a successful mutation.
```

---

## Weryfikacja wycinka

- [ ] Kotwica major 9.1–9.3 pokryta (API, joby/port/szablon, UI).
- [ ] Zgodność z docs/SPEC: fail-soft, ukryte id, bez zmiany projektu, tylko stopped.
- [ ] Nowe pliki z kompletnym kodem; refaktory jako fragmenty.
- [ ] Pass rozwojowy: 9.2 przed 9.1 odnotowany.
- [ ] Nagłówki wyłącznie `FAZA` / `KROK`; commit message EN na końcu każdej fazy.
- [ ] Brak odwołań do planów pomocniczych w rootcie; major/docs/SPEC nietknięte tą sesją.
- [ ] SSE / export / multi-user poza zakresem.

## Ślad do major (po implementacji — informacyjnie)

- Faza 9 → `WYKONANY`
- Krok 9.1, 9.2, 9.3 → `WYKONANY`
- Milestone’ów między 8 a 9 brak — nic do `OSIĄGNIĘTY` przy tej fazie
