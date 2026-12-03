# Time Tracking App — feature plan: Faza 8 lifecycle Sheet + `/sheets`

**Kotwica major:** Faza 8 — Lifecycle Sheet: archive + `/sheets` (kroki 8.1–8.3)  
**Źródła:** `docs/sheets_integracja.md`, `docs/data_flow.md`, `docs/dokumentacja_komunikacji.md`, `docs/frontend_ux.md`, `docs/dictionary.md`, `docs/testy.md`; `spec/SPEC-SHEETS.md`, `SPEC-PERSISTENCE.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-FRONTEND.md`, `SPEC-TESTY.md`; major `time-tracking-app_major_plan.md`  
**Plik:** `feature-plans/time-tracking-app_feature_plan_faza-8-sheets-lifecycle.md`  
**Statusy kroków:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Cała Faza 8 major: archive przy delete projektu, `GET/DELETE /sheets`, UI `/sheets` + nav |
| Poza zakresem | Mutacje Tracking / update-delete-row (Faza 9), `/summary` edycja, `/export` (Faza 11), multi-user F12, `User.googleRefreshToken` (Faza 13), link nav `/export` |
| Pass rozwojowy | **Przesunięcie:** create-handler ustawia `status=active` + `userId` w FAZA 1 (wraz z migracją). Reszta: archive → lista → delete |
| Biblioteki | Prisma 6.19 (`onDelete: SetNull`, enum, nullable FK — Context7 `/prisma/web`); NestJS 12 (wzorce z `employers`/`projects`); Next.js 16 App Router + istniejący BFF `proxyToApi` |

---

## Założenia

- Normy: `SPEC-PERSISTENCE` F-3, F-7, F-8; `SPEC-SHEETS` F-8; `SPEC-KOMUNIKACJA` F-1 (fragment `/sheets`); `SPEC-FRONTEND` F-12 (nav: tylko `/sheets` w tym wycinku).
- Stan wyjściowy: `DELETE /projects/:id` enqueue’uje `sheets.delete-spreadsheet` i kasuje projekt (cascade kasuje `Sheet`); brak modułu HTTP `/sheets`; payload delete = `{ projectId, spreadsheetId }`.
- **`userId` na Sheet** — denormalizacja właściciela (lista archived bez żywego projektu; F-3).
- Delete projektu: transakcja archive (`status=archived`, `projectId=null`) → `project.delete` (trackingi/intervale jak dotąd — cascade z Project). **Bez** enqueue delete spreadsheet.
- Delete z `/sheets` (`docs/data_flow.md` §5a): najpierw commit DB (metadane Sheet znika; przy `active` to zarazem odpięcie), potem enqueue; worker **tylko** kasuje Spreadsheet w Google (bez ponownego delete w DB).
- Payload joba: `{ sheetId, spreadsheetId }` (+ opcjonalnie `projectId` gdy był `active`, tylko diagnostyka).
- Port `DeleteSpreadsheetInput`: wystarczy `spreadsheetId` (opcjonalne `projectId` wyłącznie pod log).
- Typy: `SheetId` / `UserId` brandowane; `SheetStatus = "active" | "archived"`; bez `any`.

---

## FAZA 1 — Model Sheet + archive przy delete projektu

Mapowanie: major 8.1 (+ wymuszony update create-handlera).

### KROK 1 — Prisma: status, userId, nullable projectId + migracja

**Status:** `WYKONANY`

**Cel:** Model Sheet zgodny z `SPEC-PERSISTENCE` F-7 (status, orphan) i F-3 (scope `userId`). Context7: `onDelete: SetNull` wymaga opcjonalnego FK.

**Artefakty:**

- Zmiana: `packages/db/prisma/schema.prisma`
- Nowy: `packages/db/prisma/migrations/20261203140000_sheet_status_archive/migration.sql`
- Zmiana: `packages/db/prisma/seed.ts`

**Implementacja**

W `schema.prisma` — dopisz enum i zaktualizuj `User` / `Sheet`:

```prisma
enum SheetStatus {
  active
  archived
}

model User {
  id           String     @id @default(uuid()) @db.Uuid
  login        String     @unique
  passwordHash String
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt
  employers    Employer[]
  projects     Project[]
  trackings    Tracking[]
  sheets       Sheet[]
}

model Sheet {
  id             String      @id @default(uuid()) @db.Uuid
  status         SheetStatus @default(active)
  userId         String      @db.Uuid
  user           User        @relation(fields: [userId], references: [id], onDelete: Cascade)
  projectId      String?     @unique @db.Uuid
  project        Project?    @relation(fields: [projectId], references: [id], onDelete: SetNull)
  spreadsheetId  String
  spreadsheetUrl String
  syncedAt       DateTime?
  createdAt      DateTime    @default(now())
  updatedAt      DateTime    @updatedAt

  @@index([userId])
  @@index([status])
}
```

Migracja SQL (kompletna — backfill z Project):

```sql
-- CreateEnum
CREATE TYPE "SheetStatus" AS ENUM ('active', 'archived');

-- AlterTable
ALTER TABLE "Sheet" ADD COLUMN "status" "SheetStatus",
ADD COLUMN "userId" UUID;

UPDATE "Sheet" AS s
SET
  "status" = 'active',
  "userId" = p."userId"
FROM "Project" p
WHERE s."projectId" = p."id";

ALTER TABLE "Sheet" ALTER COLUMN "status" SET NOT NULL,
ALTER COLUMN "status" SET DEFAULT 'active',
ALTER COLUMN "userId" SET NOT NULL;

ALTER TABLE "Sheet" ALTER COLUMN "projectId" DROP NOT NULL;

ALTER TABLE "Sheet" DROP CONSTRAINT "Sheet_projectId_fkey";

ALTER TABLE "Sheet" ADD CONSTRAINT "Sheet_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Sheet" ADD CONSTRAINT "Sheet_projectId_fkey"
  FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "Sheet_userId_idx" ON "Sheet"("userId");
CREATE INDEX "Sheet_status_idx" ON "Sheet"("status");
```

Seed — `teraz` → `zamień na` w `sheet.upsert` create/update:

```typescript
// teraz
create: {
  id: SEED.sheetId,
  projectId: SEED.projectId,
  spreadsheetId: "mock-spreadsheet-demo",
  spreadsheetUrl: "https://example.invalid/sheets/mock-spreadsheet-demo",
},

// zamień na
create: {
  id: SEED.sheetId,
  status: "active",
  userId: SEED.userId,
  projectId: SEED.projectId,
  spreadsheetId: "mock-spreadsheet-demo",
  spreadsheetUrl: "https://example.invalid/sheets/mock-spreadsheet-demo",
},
update: {
  status: "active",
  userId: SEED.userId,
  spreadsheetId: "mock-spreadsheet-demo",
  spreadsheetUrl: "https://example.invalid/sheets/mock-spreadsheet-demo",
},
```

Po zmianie: `pnpm --filter @time-tracking/db exec prisma generate` (i migrate wg workflow pakietu).

**Testy:** brak osobnego — weryfikacja przez generate + seed w DoD.

**DoD kroku:**

- Schemat kompiluje się; istniejące wiersze Sheet mają `status=active` i `userId` właściciela projektu.
- `projectId` jest nullable; delete Project nie kasuje już wiersza Sheet przez Cascade.

---

### KROK 2 — Create-spreadsheet handler: `status=active` + `userId`

**Status:** `WYKONANY`

**Cel:** Po migracji create arkusza zapisuje pola wymagane przez schemat (`SPEC-SHEETS` / data_flow: Sheet `active`).

**Artefakty:**

- Zmiana: `apps/worker/src/sheets/create-spreadsheet.handler.ts`
- Zmiana: `apps/worker/src/sheets/create-spreadsheet.handler.spec.ts` (jeśli asercje create data)

**Implementacja**

W `upsert` create/update:

```typescript
// teraz
await this.prisma.sheet.upsert({
  where: { projectId: project.id },
  create: {
    projectId: project.id,
    spreadsheetId: created.spreadsheetId,
    spreadsheetUrl: created.spreadsheetUrl,
  },
  update: {
    spreadsheetId: created.spreadsheetId,
    spreadsheetUrl: created.spreadsheetUrl,
  },
});

// zamień na
await this.prisma.sheet.upsert({
  where: { projectId: project.id },
  create: {
    status: "active",
    userId: project.userId,
    projectId: project.id,
    spreadsheetId: created.spreadsheetId,
    spreadsheetUrl: created.spreadsheetUrl,
  },
  update: {
    status: "active",
    userId: project.userId,
    spreadsheetId: created.spreadsheetId,
    spreadsheetUrl: created.spreadsheetUrl,
  },
});
```

`project` z `findUnique` już ma `userId` na modelu Project — bez dodatkowego include.

**DoD kroku:**

- Create job zapisuje Sheet z `status=active` i `userId` = właściciel projektu.
- Istniejące testy create-handler przechodzą (z ewentualną aktualizacją mocka create data).

---

### KROK 3 — `ProjectsService.remove`: archive zamiast enqueue delete

**Status:** `WYKONANY`

**Cel:** Po `DELETE /projects/:id` Spreadsheet Google zostaje; metadane Sheet → `archived` (`SPEC-SHEETS` F-8; major 8.1).

**Artefakty:**

- Zmiana: `apps/api/src/projects/projects.service.ts`
- Zmiana: `apps/api/src/projects/projects.service.spec.ts`

**Implementacja**

```typescript
// teraz (fragment remove — po guardzie active tracking)
if (project.sheet) {
  const jobId = await this.queue.enqueueSheetsDelete(
    project.id,
    project.sheet.spreadsheetId,
  );
  this.logger.log(
    `Project remove id=${project.id} — sheets delete jobId=${jobId ?? "null"} spreadsheetId=${project.sheet.spreadsheetId}`,
  );
}

await this.prisma.project.delete({ where: { id } });

// zamień na
await this.prisma.$transaction(async (tx) => {
  if (project.sheet) {
    await tx.sheet.update({
      where: { id: project.sheet.id },
      data: { status: "archived", projectId: null },
    });
    this.logger.log(
      `Project remove id=${project.id} — sheet archived id=${project.sheet.id} spreadsheetId=${project.sheet.spreadsheetId}`,
    );
  }
  await tx.project.delete({ where: { id } });
});
```

Uwaga: `findFirst` z `include: { sheet: true }` musi zwracać `sheet.id` (harness testów też).

**Testy** — zamień describe `project_delete_enqueues_sheets_delete_job` na archive:

```typescript
describe("project_delete_archives_sheet_without_delete_job", () => {
  it("archives sheet and does not enqueue delete", async () => {
    const { service, projects, deleteJobs, sheets } = createHarness();
    // harness: osobna tablica sheets; project.sheet wskazuje wiersz
    // po remove: projects puste; sheet.status === "archived"; sheet.projectId === null; deleteJobs === []
  });
});
```

Rozszerz harness o `prisma.sheet.update` + `$transaction` (albo synchroniczna implementacja `tx` = `prisma` w teście). Asercja: `queue.enqueueSheetsDelete` **nie** wywołane. Test 409 przy active tracking — bez zmian semantyki.

**DoD kroku:**

- Po delete projektu: Sheet w DB ze `status=archived`, `projectId=null`; brak joba `sheets.delete-spreadsheet`.
- Test archive przechodzi; test 409 nadal blokuje delete przy aktywnej sesji.

#### Propozycja commit message

```text
feat(sheets): archive sheet metadata when a project is deleted

Keep the Google spreadsheet as an orphan archive instead of enqueueing
delete-spreadsheet on project removal.
```

---

## FAZA 2 — Powierzchnia listy `/sheets`

Mapowanie: major 8.2.

### KROK 1 — API `GET /sheets`

**Status:** `WYKONANY`

**Cel:** Zalogowany user dostaje listę metadanych Sheet ze statusem (`SPEC-KOMUNIKACJA` F-1; `docs/dokumentacja_komunikacji.md`).

**Artefakty:**

- Nowe: `apps/api/src/sheets/sheets.module.ts`
- Nowe: `apps/api/src/sheets/sheets.controller.ts`
- Nowe: `apps/api/src/sheets/sheets.service.ts`
- Nowe: `apps/api/src/sheets/sheets.service.spec.ts`
- Zmiana: `apps/api/src/app.module.ts` — import `SheetsModule`

**Implementacja**

Nowy `sheets.service.ts` (kompletny na ten krok — `remove` w FAZA 3):

```typescript
import { Injectable, NotFoundException } from "@nestjs/common";
import {
  asSheetId,
  type SheetId,
  type UserId,
} from "@time-tracking/shared";
import type { Sheet, SheetStatus } from "@time-tracking/db";
import { PrismaService } from "../prisma/prisma.service";
import { QueueService } from "../queue/queue.service";

export type SheetView = {
  id: SheetId;
  status: SheetStatus;
  spreadsheetId: string;
  spreadsheetUrl: string;
  projectId: string | null;
  syncedAt: string | null;
  createdAt: string;
};

@Injectable()
export class SheetsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queue: QueueService,
  ) {}

  async list(userId: UserId): Promise<SheetView[]> {
    const rows = await this.prisma.sheet.findMany({
      where: { userId },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    });
    return rows.map(toView);
  }

  // remove — FAZA 3 / KROK 2
}

function toView(row: Sheet): SheetView {
  return {
    id: asSheetId(row.id),
    status: row.status,
    spreadsheetId: row.spreadsheetId,
    spreadsheetUrl: row.spreadsheetUrl,
    projectId: row.projectId,
    syncedAt: row.syncedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}
```

Jeśli `@time-tracking/db` nie re-eksportuje `SheetStatus`, użyj `"active" | "archived"` w `SheetView` albo wyeksportuj enum z pakietu db (minimalny re-export, bez nowej warstwy).

`sheets.controller.ts` (kompletny na GET; DELETE w FAZA 3):

```typescript
import { Controller, Get, UseGuards } from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { AuthUser } from "../auth/auth-user";
import { SheetsService, type SheetView } from "./sheets.service";

@Controller("sheets")
@UseGuards(AuthGuard)
export class SheetsController {
  constructor(private readonly sheets: SheetsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser): Promise<SheetView[]> {
    return this.sheets.list(user.id);
  }
}
```

`sheets.module.ts`:

```typescript
import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { SheetsController } from "./sheets.controller";
import { SheetsService } from "./sheets.service";

@Module({
  imports: [AuthModule],
  controllers: [SheetsController],
  providers: [SheetsService],
})
export class SheetsModule {}
```

W `app.module.ts` — dodaj `SheetsModule` do `imports` (obok `ProjectsModule`).

**Testy** (`sheets.service.spec.ts` — szkic):

```typescript
describe("sheets_list_returns_active_and_archived_for_owner", () => {
  it("lists only rows for userId with status field", async () => {
    // harness: dwa sheety user-1 (active + archived), jeden user-2 → list(user-1).length === 2
  });
});
```

**DoD kroku:**

- `GET /sheets` z cookie/Bearer zwraca tablicę z `status`; cudze wiersze nie wracają.
- Moduł zarejestrowany w `AppModule`.

---

### KROK 2 — BFF + UI lista + nav `/sheets`

**Status:** `WYKONANY`

**Cel:** Widok `/sheets` ze statusami; nav w shellu; BFF bez reguł domenowych (`SPEC-FRONTEND` F-12; `docs/frontend_ux.md`).

**Artefakty:**

- Nowe: `apps/frontend/src/app/api/sheets/route.ts`
- Nowe: `apps/frontend/src/features/sheets/sheets.types.ts`
- Nowe: `apps/frontend/src/features/sheets/sheets-panel.tsx`
- Nowe: `apps/frontend/src/app/(app)/sheets/page.tsx`
- Zmiana: `apps/frontend/src/components/app-shell.tsx`

**Implementacja**

BFF `app/api/sheets/route.ts` (kompletny GET; DELETE w FAZA 3 osobny plik `[sheetId]`):

```typescript
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export async function GET(): Promise<Response> {
  const jar = await cookies();
  const result = await proxyToApi("/sheets", {
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}
```

`sheets.types.ts`:

```typescript
export type SheetStatus = "active" | "archived";

export type CatalogSheet = {
  id: string;
  status: SheetStatus;
  spreadsheetId: string;
  spreadsheetUrl: string;
  projectId: string | null;
  syncedAt: string | null;
  createdAt: string;
};
```

`sheets-panel.tsx` — lista jak katalog projects (bez modala create). Na ten krok: render statusu + link do `spreadsheetUrl`; przycisk Usuń podpięty w FAZA 3 (można zostawić disabled/`data-testid` albo dodać handler od razu wołający DELETE — wtedy zablokuj merge UI delete do FAZA 3 KROK 3). **Preferencja:** w tym kroku tylko lista + status; delete UI w FAZA 3.

```tsx
"use client";

import { useEffect, useState, type ReactElement } from "react";
import type { CatalogSheet } from "@/features/sheets/sheets.types";

export function SheetsPanel({
  initialSheets,
}: {
  initialSheets: CatalogSheet[];
}): ReactElement {
  const [sheets, setSheets] = useState(initialSheets);

  useEffect(() => {
    setSheets(initialSheets);
  }, [initialSheets]);

  return (
    <div>
      <h1 className="font-(family-name:--font-display) text-2xl font-bold tracking-tight">
        Arkusze
      </h1>
      <ul className="mt-4">
        {sheets.map((sheet) => (
          <li
            key={sheet.id}
            className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-3"
            data-testid={`sheet-row-${sheet.id}`}
          >
            <div className="min-w-0">
              <a
                href={sheet.spreadsheetUrl}
                className="text-[0.95rem] underline-offset-2 hover:underline"
                target="_blank"
                rel="noreferrer"
              >
                {sheet.spreadsheetId}
              </a>
              <p className="text-[0.85rem] text-muted-foreground">
                status:{" "}
                <span data-testid={`sheet-status-${sheet.id}`}>
                  {sheet.status}
                </span>
              </p>
            </div>
          </li>
        ))}
        {sheets.length === 0 ? (
          <li className="border-b border-border py-3 text-muted-foreground">
            Brak arkuszy
          </li>
        ) : null}
      </ul>
    </div>
  );
}
```

`(app)/sheets/page.tsx` — wzorzec `projects/page.tsx`:

```tsx
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactElement } from "react";
import { SheetsPanel } from "@/features/sheets/sheets-panel";
import type { CatalogSheet } from "@/features/sheets/sheets.types";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export default async function SheetsPage(): Promise<ReactElement> {
  const jar = await cookies();
  const result = await proxyToApi("/sheets", {
    cookieHeader: cookieHeaderFrom(jar),
  });
  if (result.status === 401 || result.status >= 400) {
    redirect("/");
  }
  return <SheetsPanel initialSheets={result.body as CatalogSheet[]} />;
}
```

Nav w `app-shell.tsx`:

```typescript
// teraz
const NAV = [
  { href: "/home", label: "Home" },
  { href: "/employers", label: "Employers" },
  { href: "/projects", label: "Projects" },
  { href: "/summary", label: "Summary" },
] as const;

// zamień na
const NAV = [
  { href: "/home", label: "Home" },
  { href: "/employers", label: "Employers" },
  { href: "/projects", label: "Projects" },
  { href: "/sheets", label: "Sheets" },
  { href: "/summary", label: "Summary" },
] as const;
```

**DoD kroku:**

- Zalogowany user widzi `/sheets` z `active`/`archived`; nav ma Sheets; BFF tylko proxy.

#### Propozycja commit message

```text
feat(sheets): add GET /sheets API and list UI with status

Expose archived and active sheet metadata so users can manage
spreadsheets outside project delete.
```

---

## FAZA 3 — Delete z `/sheets` (active vs archived)

Mapowanie: major 8.3.

### KROK 1 — Shared payload `sheetId` + QueueService + worker handler

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Kontrakt joba zgodny z `docs/sheets_integracja.md`; worker kasuje tylko Spreadsheet (metadane już usunięte w API).

**Artefakty:**

- Zmiana: `packages/shared/src/sheets/index.ts`
- Zmiana: `apps/api/src/queue/queue.service.ts`
- Zmiana: `apps/api/src/queue/queue.service.spec.ts`
- Zmiana: `apps/worker/src/sheets/delete-spreadsheet.handler.ts`
- Zmiana: `apps/worker/src/sheets/delete-spreadsheet.handler.spec.ts`
- Zmiana: `apps/worker/src/sheets/mock-sheets.adapter.ts` (log)
- Zmiana: `apps/worker/src/sheets/google-sheets.adapter.ts` (log; Drive delete bez wymogu projectId)

**Implementacja**

Shared:

```typescript
// teraz
export type DeleteSpreadsheetInput = {
  projectId: ProjectId;
  spreadsheetId: string;
};

export type SheetsDeleteJobPayload = {
  projectId: string;
  spreadsheetId: string;
};

// zamień na
export type DeleteSpreadsheetInput = {
  spreadsheetId: string;
  /** Optional — diagnostics only when sheet was active. */
  projectId?: ProjectId;
};

export type SheetsDeleteJobPayload = {
  sheetId: string;
  spreadsheetId: string;
  projectId?: string;
};
```

`QueueService.enqueueSheetsDelete`:

```typescript
async enqueueSheetsDelete(input: {
  sheetId: string;
  spreadsheetId: string;
  projectId?: string;
}): Promise<string | null> {
  const payload: SheetsDeleteJobPayload = {
    sheetId: input.sheetId,
    spreadsheetId: input.spreadsheetId,
    ...(input.projectId !== undefined ? { projectId: input.projectId } : {}),
  };
  const jobId = await this.send(SHEETS_DELETE_QUEUE, payload);
  this.logger.log(
    `Enqueued ${SHEETS_DELETE_QUEUE} jobId=${jobId ?? "null"} sheetId=${input.sheetId} spreadsheetId=${input.spreadsheetId}`,
  );
  return jobId;
}
```

Zaktualizuj `queue.service.spec.ts` pod nowy kształt payloadu.

Handler — tylko Google, bez DB:

```typescript
async handle(payload: SheetsDeleteJobPayload): Promise<void> {
  this.logger.log(
    `Handling delete-spreadsheet sheetId=${payload.sheetId} spreadsheetId=${payload.spreadsheetId}`,
  );
  await this.sheets.deleteSpreadsheet({
    spreadsheetId: payload.spreadsheetId,
    ...(payload.projectId !== undefined
      ? { projectId: asProjectId(payload.projectId) }
      : {}),
  });
  this.logger.log(
    `Delete spreadsheet job done sheetId=${payload.sheetId} spreadsheet=${payload.spreadsheetId}`,
  );
}
```

Testy handlera: asercja wywołania adaptera; **brak** `prisma.sheet.delete` (usuń stare przypadki lookup po `projectId`). Idempotencja: drugi job z tym samym `spreadsheetId` nie rzuca z mocka.

Adapter Google/Mock: log bez wymogu `projectId`; Drive nadal `files.delete({ fileId: spreadsheetId })`.

**DoD kroku:**

- Payload i enqueue używają `sheetId`.
- Worker nie kasuje wiersza Sheet w DB.
- Testy queue + handler przechodzą.

---

### KROK 2 — API `DELETE /sheets/:sheetId`

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Gałęzie `active` / `archived` wg `docs/data_flow.md` §5a; enqueue wyłącznie stąd.

**Artefakty:**

- Zmiana: `apps/api/src/sheets/sheets.service.ts`
- Zmiana: `apps/api/src/sheets/sheets.controller.ts`
- Zmiana: `apps/api/src/sheets/sheets.service.spec.ts`

**Implementacja**

Dopisz do `SheetsService`:

```typescript
async remove(userId: UserId, sheetId: SheetId): Promise<void> {
  const sheet = await this.prisma.sheet.findFirst({
    where: { id: sheetId, userId },
  });
  if (!sheet) {
    throw new NotFoundException("Sheet not found");
  }

  const projectId =
    sheet.status === "active" ? (sheet.projectId ?? undefined) : undefined;

  // active: usunięcie wiersza = odpięcie od projektu; archived: bez lookupu projektu
  await this.prisma.sheet.delete({ where: { id: sheet.id } });

  await this.queue.enqueueSheetsDelete({
    sheetId: sheet.id,
    spreadsheetId: sheet.spreadsheetId,
    ...(projectId !== undefined ? { projectId } : {}),
  });
}
```

Controller:

```typescript
@Delete(":sheetId")
@HttpCode(204)
async remove(
  @CurrentUser() user: AuthUser,
  @Param("sheetId", ParseUUIDPipe) sheetId: string,
): Promise<void> {
  await this.sheets.remove(user.id, asSheetId(sheetId));
}
```

Importy: `Delete`, `HttpCode`, `Param`, `ParseUUIDPipe`, `asSheetId`.

**Testy:**

```typescript
describe("sheets_delete_active_detaches_and_enqueues", () => {
  // status active → sheet znika; project zostaje; enqueue { sheetId, spreadsheetId, projectId }
});

describe("sheets_delete_archived_skips_project_lookup", () => {
  // status archived, projectId null → enqueue bez projectId; brak prisma.project.find*
});
```

**DoD kroku:**

- Obie gałęzie: 204, metadane znikają, job enqueue; przy `active` projekt/trackingi w DB zostają.
- Cudzy `sheetId` → 404.

---

### KROK 3 — BFF + UI delete

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Delete z listy `/sheets` przez BFF proxy (`SPEC-FRONTEND` F-12).

**Artefakty:**

- Nowe: `apps/frontend/src/app/api/sheets/[sheetId]/route.ts`
- Zmiana: `apps/frontend/src/features/sheets/sheets-panel.tsx`

**Implementacja**

BFF:

```typescript
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

type RouteContext = { params: Promise<{ sheetId: string }> };

export async function DELETE(
  _request: Request,
  context: RouteContext,
): Promise<Response> {
  const { sheetId } = await context.params;
  const jar = await cookies();
  const result = await proxyToApi(`/sheets/${sheetId}`, {
    method: "DELETE",
    cookieHeader: cookieHeaderFrom(jar),
  });
  if (result.status === 204) {
    return new NextResponse(null, { status: 204 });
  }
  return NextResponse.json(result.body, { status: result.status });
}
```

W `SheetsPanel` — dopisz przycisk Usuń (wzorzec `projects-panel` `deleteProject`): `confirm` → `DELETE /api/sheets/${id}` → `router.refresh()` / lokalne odfiltrowanie; błąd listy w `listError`.

```tsx
// fragment wiersza — dopisz obok statusu
<Button
  type="button"
  variant="outline"
  size="sm"
  className="h-11 shrink-0 md:h-7"
  data-testid={`sheet-delete-${sheet.id}`}
  onClick={() => void deleteSheet(sheet.id, sheet.spreadsheetId)}
>
  Usuń
</Button>
```

`deleteSheet`: bez rozróżniania `active`/`archived` w UI — reguły tylko w API.

**DoD kroku:**

- Z UI obie gałęzie usuwają wiersz z listy; projekt przy delete `active` nadal na `/projects`.

#### Propozycja commit message

```text
feat(sheets): delete spreadsheets only from /sheets by status

Detach active sheets from projects and remove Google files via the
sheets.delete-spreadsheet job after metadata commit.
```

---

## Weryfikacja wycinka

| Kryterium | Dowód |
|-----------|--------|
| Delete projektu → archive, bez enqueue delete | Test `project_delete_archives_sheet_without_delete_job` + ręcznie: Spreadsheet Google/mock nadal „żywy” |
| `GET /sheets` + UI + nav | HTTP 200 + widok `/sheets` + `data-testid=nav-sheets` |
| `DELETE /sheets/:id` active / archived | Testy serwisu + UI; projekt/trackingi przy active zostają |
| Job delete tylko ze ścieżki `/sheets` | Brak wywołania enqueue w `ProjectsService.remove` |
| Zgodność docs/SPEC | `SPEC-SHEETS` F-8, `SPEC-PERSISTENCE` F-7/F-8, `SPEC-FRONTEND` F-12 |
| Kolejność FAZA ≠ numeracja major? | Kolejność zgodna z major 8.1→8.2→8.3; wewnątrz 8.1 dodany create-handler (pass rozwojowy) |

---

## Ślad do major (po implementacji — informacyjnie)

Po wdrożeniu tego wycinka (poza tą sesją) kandydaci do oznaczenia w `time-tracking-app_major_plan.md`:

- Faza 8 → `WYKONANY`
- Krok 8.1, 8.2, 8.3 → `WYKONANY`

Ten feature plan **nie** zmienia pliku major.)
