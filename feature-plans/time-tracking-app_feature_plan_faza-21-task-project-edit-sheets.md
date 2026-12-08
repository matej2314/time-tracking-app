# Time Tracking App — feature plan: Faza 21 Task + edycja projektu + kolumna Sheets

**Kotwica major:** Faza 21 — Task + edycja projektu + kolumna Task w Sheets (kroki 21.1–21.6)  
**Źródła:** `docs/dictionary.md`, `docs/dokumentacja_koncepcyjna.md`, `docs/architektura.md`, `docs/data_flow.md`, `docs/dokumentacja_komunikacji.md`, `docs/frontend_ux.md`, `docs/sheets_integracja.md`, `docs/brand_types.md`, `docs/testy.md`; `spec/SPEC-PERSISTENCE.md` (F-3/F-3d/F-7), `SPEC-GRANICE.md` (`TaskId`), `SPEC-KOMUNIKACJA.md`, `SPEC-SHEETS.md` (F-4/F-5/F-5a), `SPEC-FRONTEND.md` (F-8/F-10), `SPEC-TESTY.md`; `time-tracking-app_major_plan.md`  
**Świadome odłożenie:** (1) Faza 9 major = `ODŁOŻONA` — `updateSessionRow` / mutacje `/summary` poza wycinkiem. (2) Rewrite kolumny nazwy projektu w już zapisanych wierszach Spreadsheet po rename — **odłożone** w tej iteracji (norma docs/SPEC: tylko tytuł arkusza).

**Statusy kroków feature:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Pełna Faza 21 major, rozbita na fazy feature 1 → 1.5 → 2 |
| Plik | `feature-plans/time-tracking-app_feature_plan_faza-21-task-project-edit-sheets.md` |
| Poza zakresem | Faza 9 (`updateSessionRow`, edit/delete Tracking w UI `/summary`); rewrite kolumny nazwy projektu w istniejących wierszach po rename; osobne CRUD HTTP Task; filtr/kolumna Task w feed / summary / export; migracja istniejących Spreadsheet; nowe zależności npm |
| Pass rozwojowy | **Edycja (FAZA 1) → tytuł Sheets (FAZA 1.5) → Task (FAZA 2)**. FAZA 1.5 = major **21.6**. W FAZIE 2: 21.1→21.2→reszta 21.3→21.4→21.5 bez dalszych przesunięć. Kolejność `KROK` ≠ numeracja major. |

**Decyzje HOW:**

1. **FAZA 1** = Edytuj projekt na **obecnych** polach (`name`, `self` / employer, `stack`, `githubUrl`) — **bez** `tasks[]`. PATCH z pełną semantyką create dla tych pól (Faza 18 zostawiła PATCH bez `self` — tu domykamy).
2. **Resolve employer w update** = ta sama funkcja co w create (`self: true` → systemowy; inaczej opcjonalny zwykły employer / `null`). UI przy Zapisz w trybie edit wysyła pełny stan formularza (jak create).
3. **FAZA 1.5** = wyłącznie **tytuł** Spreadsheet po zmianie `name` (Sheet `active`): port `updateSpreadsheetTitle` + job `sheets.update-spreadsheet-title` + enqueue z api. **Bez** rewrite wierszy; **bez** Fazy 9.
4. **FAZA 2 — soft delete Project:** zamiast hard `project.delete` → `deletedAt` na Project + soft-delete Taski + archive Sheet (jak dziś). List/get/start filtrują `deletedAt: null`. Spełnia SPEC F-3d („intervale zostają”) bez SetNull na `Tracking.projectId` i bez Cascade kasującego historię. Hard delete Project = poza tym planem.
5. **PATCH `tasks[]`** = pełny zbiór aktywnych: element z `taskId` → keep/update; bez id → create; aktywne w DB nieobecne w body → `deletedAt = now`. Soft-deleted nie wracają przez PATCH.
6. **Sheets (FAZA 2 KROK 5):** rozszerzyć `append` + szablon o ukryte `Tracking.id` + kolumnę Task (`taskName`); **bez** `updateSessionRow` (Faza 9). Brak migracji starych arkuszy.
7. **Nazwa taska w sync:** z DB po `taskId` pierwszego zamkniętego/otwartego `work` sesji (dziedziczenie ⇒ jedna nazwa); brak → pusta komórka; soft-deleted Task → nadal `taskName`.

---

## Założenia (stack — odwołania)

- Prisma **6.19** (`packages/db`): opcjonalna relacja = `String?` + `Model?` (Context7 `/prisma/orm` 6.19 — zgodność stron optional). Soft delete = `deletedAt DateTime?` (filtr w zapytaniach; bez middleware Prisma).
- Nest **12** + `class-validator` / `class-transformer`: `@IsOptional`, `@IsBoolean`, `@IsUUID`, `@ValidateNested`, `@Type(() => …)` (wzorzec `@Type(() => Number)` już w `list-intervals-query.dto.ts`).
- Zod w BFF (jak `CreateProjectBody` / `UpdateProjectBody`).
- Frontend: Next **16**, Dialog/Switch/Select jak create; Playwright smoke w `apps/frontend/e2e/project-crud-smoke.spec.ts`.
- Brand `TaskId` w `packages/shared` wg `docs/brand_types.md` / `SPEC-GRANICE`.
- Testy: unit api (+ worker sheet-display); integracja HTTP; E2E Playwright; frontend bez unit component (`SPEC-TESTY` F-4).
- Typy: jawne na granicach DTO/view/port; brand tylko `asTaskId` na granicy zaufania; zakaz `any`.

---

## FAZA 1 — Edycja projektu (stan bieżący) + testy + weryfikacja ręczna

### KROK 1 — API/BFF: PATCH pełna parzystość z create (bez Task)

**Status:** `WYKONANY`

**Cel:** `PATCH /projects/:id` przyjmuje `self` / employer jak create; BFF waliduje i proxy. Major 21.2 (część bez Task); Faza 18 / Krok 18.2 (`WYKONANY`) — rozszerzenie PATCH, nie nadpisanie create. `SPEC-KOMUNIKACJA.md`; `docs/dokumentacja_komunikacji.md`.

**Artefakty:**

- Zmiana: `apps/api/src/projects/dto/update-project.dto.ts`
- Zmiana: `apps/api/src/projects/projects.service.ts` (`update` + wspólny resolve employer)
- Zmiana: `apps/api/src/projects/projects.controller.ts`
- Zmiana: `apps/frontend/src/app/api/projects/[id]/route.ts`

#### Refaktor — `UpdateProjectDto`

Plik: `apps/api/src/projects/dto/update-project.dto.ts`

**teraz:** brak `self`; `employerId` tylko `@IsUUID()`.

**zamień na (pełny plik):**

```ts
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MaxLength,
  MinLength,
} from "class-validator";

export class UpdateProjectDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsUUID()
  employerId?: string;

  @IsOptional()
  @IsBoolean()
  self?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  stack?: string | null;

  @IsOptional()
  @IsUrl({ require_tld: false })
  @MaxLength(500)
  githubUrl?: string | null;
}
```

#### Refaktor — `ProjectsService.update` (employer jak create)

Plik: `apps/api/src/projects/projects.service.ts`

Wydziel prywatne `resolveEmployerId(userId, input: { self?: boolean; employerId?: EmployerId }): Promise<string | null>` z logiki `create` (self → `ensureSystemSelf`; else employerId → find non-system; else `null`).

**teraz (`update` — binding employer):**

```ts
    if (input.employerId !== undefined) {
      const employer = await this.prisma.employer.findFirst({
        where: { id: input.employerId, userId, isSystem: false },
      });
      if (!employer) {
        throw new NotFoundException("Employer not found");
      }
    }

    const project = await this.prisma.project.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.employerId !== undefined
          ? { employerId: input.employerId }
          : {}),
        ...(input.stack !== undefined ? { stack: input.stack } : {}),
        ...(input.githubUrl !== undefined
          ? { githubUrl: input.githubUrl }
          : {}),
      },
      include: { employer: true },
    });
```

**zamień na:**

```ts
    const employerTouched =
      input.self === true || input.employerId !== undefined || input.self === false;

    let employerIdPatch: string | null | undefined;
    if (employerTouched) {
      employerIdPatch = await this.resolveEmployerId(userId, {
        self: input.self === true,
        ...(input.employerId !== undefined
          ? { employerId: input.employerId }
          : {}),
      });
    }

    const project = await this.prisma.project.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(employerTouched ? { employerId: employerIdPatch ?? null } : {}),
        ...(input.stack !== undefined ? { stack: input.stack } : {}),
        ...(input.githubUrl !== undefined
          ? { githubUrl: input.githubUrl }
          : {}),
      },
      include: { employer: true },
    });
```

Uwaga: przy `self: false` bez `employerId` → `null` (jak create bez employerа). UI edit zawsze wysyła `self` boolean.

`create` przerobić na wywołanie `resolveEmployerId` (zero duplikacji reguły).

#### Refaktor — controller

Plik: `apps/api/src/projects/projects.controller.ts` — w `update` przekazać `self: body.self === true` oraz gdy `body.self === false` ustawić flagę (np. zawsze przekazywać `self: body.self` gdy `!== undefined`).

```ts
    return this.projects.update(user.id, asProjectId(id), {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.self !== undefined ? { self: body.self } : {}),
      ...(body.employerId !== undefined
        ? { employerId: asEmployerId(body.employerId) }
        : {}),
      ...(body.stack !== undefined ? { stack: body.stack } : {}),
      ...(body.githubUrl !== undefined ? { githubUrl: body.githubUrl } : {}),
    });
```

#### Refaktor — BFF PATCH

Plik: `apps/frontend/src/app/api/projects/[id]/route.ts`

**teraz:**

```ts
const UpdateProjectBody = z.object({
  name: z.string().min(1).max(120).optional(),
  employerId: z.string().uuid().optional(),
  stack: z.string().max(200).nullable().optional(),
  githubUrl: z.string().url().max(500).nullable().optional(),
});
```

**zamień na:**

```ts
const UpdateProjectBody = z.object({
  name: z.string().min(1).max(120).optional(),
  employerId: z.string().uuid().optional(),
  self: z.boolean().optional(),
  stack: z.string().max(200).nullable().optional(),
  githubUrl: z.string().url().max(500).nullable().optional(),
});
```

**Biblioteki / API:** Zod (jak create); class-validator `@IsBoolean` — wzorzec z `CreateProjectDto`. Context7 Prisma nie dotyczy tego kroku.

**Testy:** w KROK 3.

**DoD kroku:**

- PATCH z `self: true` wiąże systemowego employera; z `self: false` bez `employerId` → `employerId = null`; zwykły `employerId` jak create.
- BFF odrzuca niepoprawne body 400; poprawne proxy do API.
- Brak `tasks` w kontrakcie FAZY 1.

---

### KROK 2 — UI `/projects`: Edytuj w tym samym Dialogu (bez tasków)

**Status:** `WYKONANY`

**Cel:** Button **Edytuj** → ten sam Dialog co create, prefill; Zapisz → PATCH; Anuluj/×/overlay bez zapisu; toast jak create. Major 21.3 (część bez tasków); Faza 6 / 18 (`WYKONANY`). `SPEC-FRONTEND` F-8; `docs/frontend_ux.md`.

**Artefakty:**

- Zmiana: `apps/frontend/src/features/catalog/projects-panel.tsx`

#### Refaktor — stan trybu + Edytuj + submit

Plik: `apps/frontend/src/features/catalog/projects-panel.tsx`

Dodać:

```ts
type DialogMode = { kind: "create" } | { kind: "edit"; projectId: string };

const [mode, setMode] = useState<DialogMode>({ kind: "create" });
```

- **Dodaj** → `setMode({ kind: "create" }); resetForm(); setOpen(true)`.
- **Edytuj** (przy każdym wierszu, obok Usuń) → prefill z `CatalogProject` (`name`, `stack`, `githubUrl`; `isSelfProject` gdy `employerName === "projekt własny"`; inaczej `employerId` lub `EMPLOYER_NONE`); `setMode({ kind: "edit", projectId }); setOpen(true)`.
- Tytuł Dialog: create → „Nowy projekt”; edit → „Edytuj projekt”.
- `data-testid="project-edit"` na buttonie Edytuj (wiersz: opcjonalnie `project-edit-${id}`).
- Submit: jeśli `mode.kind === "create"` → dotychczasowy POST; jeśli `edit` → `PATCH /api/projects/${mode.projectId}` z body:

```ts
{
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
```

- Toast sukcesu: create „Dodano projekt.”; edit „Zaktualizowano projekt.”; rytm `SUCCESS_CLOSE_MS` + zamknięcie + `refresh` jak create.
- `resetForm` + `handleOpenChange(false)` czyści też `mode` → `{ kind: "create" }`.

**Biblioteki / API:** istniejący Dialog/Switch/Select — bez nowych komponentów.

**Testy:** KROK 3.

**DoD kroku:**

- Edycja pól create działa w modalu; Anuluj/×/overlay nie zapisuje; sukces = toast → pauza → close → lista odświeżona.
- Brak sekcji tasków w FAZIE 1.

---

### KROK 3 — Testy unit + integracyjne + E2E + checklista ręczna

**Status:** `WYKONANY`

**Cel:** Domknięcie FAZY 1 dowodem testowym i checklistą manualną. `docs/testy.md`; `SPEC-TESTY` F-1/F-2/F-3/F-6.

**Artefakty:**

- Zmiana: `apps/api/src/projects/projects.service.spec.ts`
- Zmiana: `apps/api/test/integration/api.integration.spec.ts` (dopisek scenariusza PATCH)
- Zmiana: `apps/frontend/e2e/project-crud-smoke.spec.ts`

#### Unit — szkice (dopisać do `projects.service.spec.ts`)

```ts
describe("project_update_self_true", () => {
  it("binds system employer on patch", async () => {
    const { service } = createHarness();
    const created = await service.create("user-1", { name: "A" });
    const updated = await service.update("user-1", created.id, {
      self: true,
    });
    expect(updated.employerId).toBe("emp-sys");
    expect(updated.employerName).toBe("projekt własny");
  });
});

describe("project_update_clears_employer", () => {
  it("sets employerId null when self false without employerId", async () => {
    const { service } = createHarness();
    const created = await service.create("user-1", {
      name: "A",
      employerId: "emp-1",
    });
    const updated = await service.update("user-1", created.id, {
      self: false,
    });
    expect(updated.employerId).toBeNull();
    expect(updated.employerName).toBe("");
  });
});

describe("project_update_name", () => {
  it("renames owned project", async () => {
    const { service } = createHarness();
    const created = await service.create("user-1", { name: "Old" });
    const updated = await service.update("user-1", created.id, {
      name: "New",
    });
    expect(updated.name).toBe("New");
  });
});
```

Harness `project.update` mock musi obsługiwać partial `data` (w tym `employerId: null`) — dopisać jeśli brakuje.

#### Integracja — szkic

W `api.integration.spec.ts`: login → POST project → PATCH name + `self: true` → GET list/assert employer label → cleanup DELETE (lub soft-delete po FAZIE 2 — w FAZIE 1 nadal hard delete jak dziś).

#### E2E — dopisek do `project-crud-smoke.spec.ts`

```ts
  test("edit project renames on list", async ({ page }) => {
    await loginAsDemo(page);
    await page.getByTestId("nav-projects").click();

    const name = `e2e-proj-edit-${Date.now()}`;
    const renamed = `${name}-renamed`;
    try {
      await page.getByTestId("project-add").click();
      await page.getByTestId("project-name").fill(name);
      await page.getByTestId("project-submit").click();
      await expect(page.getByTestId("project-list")).toContainText(name);

      const row = page
        .locator('[data-testid^="project-item-"]')
        .filter({ hasText: name });
      await row.getByRole("button", { name: "Edytuj" }).click();
      await page.getByTestId("project-name").fill(renamed);
      await page.getByTestId("project-submit").click();
      await expect(page.getByTestId("project-list")).toContainText(renamed);
      await expect(page.getByTestId("project-list")).not.toContainText(name);
    } finally {
      await deleteProjectRow(page, renamed);
      await deleteProjectRow(page, name);
    }
  });
```

#### Checklista weryfikacji ręcznej (DoD FAZY 1)

- [ ] `/projects`: Dodaj → wypełnij → Zapisz → toast → lista.
- [ ] Edytuj → zmiana nazwy / switch własny / employer / stack / githubUrl → Zapisz → toast „Zaktualizowano…” → lista zgodna.
- [ ] Edytuj → Anuluj / × / overlay → brak zmian na liście.
- [ ] Błąd API (np. pusty name zablokowany clientem; ewentualnie wymusić 4xx) → toast błędu, modal otwarty.

**DoD kroku:**

- Unit + integracja + E2E zielone lokalnie (`pnpm` test api / e2e projects).
- Checklista ręczna odhaczona przed uznaniem FAZY 1 za domkniętą w implementacji.

---

#### Propozycja commit message

```text
feat(projects): allow editing projects with full create field parity

PATCH accepts self/employer like create; /projects reuses the create dialog for edit with toast UX.
```

---

## FAZA 1.5 — Tytuł Spreadsheet po zmianie nazwy projektu

### KROK 1 — Shared: port `updateSpreadsheetTitle` + kolejka

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Kontrakt joba i portu pod major **21.6**. `SPEC-SHEETS` F-5a; `SPEC-KOMUNIKACJA` F-5; `docs/sheets_integracja.md`.

**Artefakty:**

- Zmiana: `packages/shared/src/sheets/index.ts` (+ re-export jeśli potrzeba)

**HOW:**

- Dodać `UpdateSpreadsheetTitleInput`: `{ spreadsheetId: string; title: string }` (tytuł = nazwa projektu z DB; brand ProjectId **nie** musi być w input portu — jak `deleteSpreadsheet`).
- Dodać do `SheetsPort`: `updateSpreadsheetTitle(input, auth?): Promise<void>`.
- Stała `SHEETS_UPDATE_SPREADSHEET_TITLE_QUEUE = "sheets.update-spreadsheet-title"`.
- Payload: `SheetsUpdateSpreadsheetTitleJobPayload = { projectId: string }` (worker ładuje nazwę + Sheet `active` z DB).
- Retry: ten sam `SHEETS_JOB_RETRY`.

**DoD kroku:**

- Typy i nazwa kolejki w shared; kompilacja pakietu shared OK; zero zmian w UI.

---

### KROK 2 — API enqueue + worker (mock + Google)

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Po udanym `update` projektu: jeśli `name` faktycznie się zmieniło **i** istnieje Sheet `active` → enqueue. Worker ustawia tytuł. Fail-soft. Major 21.6.

**Artefakty:**

- Zmiana: `apps/api/src/queue/queue.service.ts` (`enqueueSheetsUpdateSpreadsheetTitle` lub równoważna nazwa w konwencji repo)
- Zmiana: `apps/api/src/projects/projects.service.ts` (`update`)
- Zmiana: rejestracja joba w workerze (`boss.service` / app module — jak create/delete)
- Nowy: handler np. `apps/worker/src/sheets/update-spreadsheet-title.handler.ts`
- Zmiana: `MockSheetsAdapter` + `GoogleSheetsAdapter` (`spreadsheets.batchUpdate` / `update` properties.title — wzorzec jak przy create tytułu)

**HOW — api:**

- Przed `prisma.project.update` zapamiętać poprzednie `name` (z `findOwned` / findFirst).
- Po update: `nameChanged = input.name !== undefined && input.name !== previousName`.
- Jeśli `nameChanged`: `findFirst` Sheet `{ projectId, status: "active" }`; gdy jest → enqueue `{ projectId }` (po commitcie, jak create).
- Brak zmiany nazwy / brak Sheet `active` → **bez** enqueue.
- Brak credentiala **nie** blokuje odpowiedzi HTTP PATCH (fail-soft w workerze).

**HOW — worker:**

- Załaduj projekt po `projectId`; Sheet `active` dla projektu; brak Sheet → no-op sukces.
- Resolve właściciel + refresh token (jak create); brak tokena → błąd joba (retry wg limitu), DB projektu nietknięta.
- Wywołaj `updateSpreadsheetTitle({ spreadsheetId, title: project.name })`.
- Mock: zapisz / zaktualizuj tytuł w pamięci adaptera (asercje w teście).

**DoD kroku:**

- Rename ze Sheet `active` → job w kolejce; tytuł w mock/Google = nowa nazwa; PATCH bez Sheet / bez zmiany nazwy → zero joba; błąd Google nie cofa PATCH.

---

### KROK 3 — Testy unit (+ opcjonalnie integracja)

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Dowód enqueue i handlera. `SPEC-TESTY`; bez E2E Google live.

**Artefakty:**

- Zmiana: `apps/api/src/projects/projects.service.spec.ts` (enqueue przy change+sheet; brak enqueue gdy nazwa ta sama / brak sheet)
- Nowy lub dopisek: unit handlera / mock adaptera w `apps/worker`
- Opcjonalnie: dopisek integracji HTTP jeśli harness kolejki memory już łapie create — ten sam wzorzec dla tytułu

**DoD kroku:**

- Unit api + worker zielone lokalnie; świadomie **bez** asercji rewrite wierszy.

---

#### Propozycja commit message

```text
feat(sheets): sync spreadsheet title when project name changes

Enqueue sheets.update-spreadsheet-title after PATCH rename when an active Sheet exists; fail-soft, no row rewrite.
```

---

## FAZA 2 — Task + tracking + Sheets (reszta Fazy 21 major)

### KROK 1 — Persistence: Task + soft delete + `taskId` na Interval + `TaskId` + soft-delete Project

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Model Task (F-3d), brand `TaskId`, opcjonalne `taskId` na Interval; soft delete Task; soft delete Project przy remove (historia intervali). Major 21.1; `SPEC-PERSISTENCE`; `SPEC-GRANICE`; `docs/dictionary.md`, `docs/brand_types.md`.

**Artefakty:**

- Zmiana: `packages/db/prisma/schema.prisma`
- Nowy: `packages/db/prisma/migrations/20261208120000_task_and_project_soft_delete/migration.sql`
- Zmiana: `packages/shared/src/ids/index.ts` (+ re-export jeśli potrzeba)
- Zmiana: `apps/api/src/projects/projects.service.ts` (`remove`, filtry list/get)
- Zmiana: miejsca filtrujące projekty (tracking start, home) — `deletedAt: null`

#### Schema — fragmenty

**dodać model Task + pola:**

```prisma
model Task {
  id              String             @id @default(uuid()) @db.Uuid
  taskName        String
  taskDescription String?
  projectId       String             @db.Uuid
  project         Project            @relation(fields: [projectId], references: [id], onDelete: Restrict)
  deletedAt       DateTime?
  createdAt       DateTime           @default(now())
  updatedAt       DateTime           @updatedAt
  intervals       TrackingInterval[]

  @@index([projectId])
  @@index([projectId, deletedAt])
}

model Project {
  // …istniejące pola…
  deletedAt DateTime?
  tasks     Task[]
  // …
}

model TrackingInterval {
  // …istniejące…
  taskId String? @db.Uuid
  task   Task?   @relation(fields: [taskId], references: [id], onDelete: Restrict)
  @@index([taskId])
}
```

`onDelete: Restrict` na Task←Interval i Project←Task: Project nie jest hard-delete’owany; soft-delete wystarczy.

#### Migracja SQL (kompletna)

Plik: `packages/db/prisma/migrations/20261208120000_task_and_project_soft_delete/migration.sql`

```sql
-- AlterTable
ALTER TABLE "Project" ADD COLUMN "deletedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "TrackingInterval" ADD COLUMN "taskId" UUID;

-- CreateTable
CREATE TABLE "Task" (
    "id" UUID NOT NULL,
    "taskName" TEXT NOT NULL,
    "taskDescription" TEXT,
    "projectId" UUID NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Task_projectId_idx" ON "Task"("projectId");
CREATE INDEX "Task_projectId_deletedAt_idx" ON "Task"("projectId", "deletedAt");
CREATE INDEX "TrackingInterval_taskId_idx" ON "TrackingInterval"("taskId");
CREATE INDEX "Project_deletedAt_idx" ON "Project"("deletedAt");

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_projectId_fkey"
  FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "TrackingInterval" ADD CONSTRAINT "TrackingInterval_taskId_fkey"
  FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
```

(Dostosuj nazwy constraintów do `prisma migrate` jeśli generator je przepisze — treść semantyczna stała.)

#### Brand `TaskId`

Plik: `packages/shared/src/ids/index.ts` — dodać typ + `asTaskId` obok pozostałych brandów.

#### `ProjectsService.remove`

**teraz:** `tx.project.delete`.

**zamień na (w transakcji, po archive sheet):**

```ts
      await tx.task.updateMany({
        where: { projectId: id, deletedAt: null },
        data: { deletedAt: now },
      });
      await tx.project.update({
        where: { id },
        data: { deletedAt: now },
      });
```

`list` / `get` / `findOwned`: `where: { userId, deletedAt: null }` (get 404 gdy soft-deleted).

**Biblioteki / API:** Prisma 6.19 optional FK (Context7); migrate dev/deploy jak w `packages/db` scripts.

**Testy:** unit `project_delete_soft_deletes_tasks_keeps_project_row`; regresja archive sheet; tracking start odrzuca soft-deleted project.

**DoD kroku:**

- Schemat egzekwuje F-3d; soft delete Task nie nulluje `taskId` na intervalach.
- Remove projektu: `deletedAt` na Project + Task; Sheet archived; intervale w DB.

---

### KROK 2 — API/BFF: start + `taskId`, resume dziedziczy, nested `tasks[]`, ProjectView

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Kontrakt HTTP/BFF z major 21.2; `SPEC-KOMUNIKACJA`; `docs/data_flow.md`.

**Artefakty:**

- Zmiana: DTO create/update project (nested tasks)
- Zmiana: `projects.service.ts` / controller / `ProjectView`
- Zmiana: `StartTrackingDto`, `tracking.service.ts` / controller
- Zmiana: BFF `projects/route.ts`, `projects/[id]/route.ts`, `tracking/[action]/route.ts`
- Testy unit tracking + projects

#### Nested DTO (API)

```ts
export class ProjectTaskItemDto {
  @IsOptional()
  @IsUUID()
  taskId?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  taskName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  taskDescription?: string | null;
}
```

Na Create/Update: `@IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => ProjectTaskItemDto) tasks?: ProjectTaskItemDto[]`.

#### `ProjectView` — rozszerzenie

```ts
export type ProjectTaskView = {
  taskId: TaskId;
  taskName: string;
  taskDescription: string | null;
};

// ProjectView + 
tasks: ProjectTaskView[]; // tylko deletedAt == null
```

`toView` ładuje `tasks: { where: { deletedAt: null }, orderBy: { createdAt: "asc" } }`.

#### Create / update z `tasks[]`

- **create:** po `project.create`, jeśli `tasks?.length`, `createMany` / pętla create Task.
- **update:** w transakcji:
  - dla każdego item z `taskId` należącego do projektu i `deletedAt: null` → update name/description;
  - item bez `taskId` → create;
  - aktywne w DB nieobecne w liście → `deletedAt = now`;
  - obcy `taskId` → 404/400.

Bez `tasks` w PATCH → nie zmieniać tasków (partial). UI edit od FAZY 2 zawsze wysyła `tasks` (pełna lista aktywnych z formularza).

#### Tracking start / resume

`StartTrackingDto`: `@IsOptional() @IsUUID() taskId?: string`.

`start(userId, projectId, taskId?: TaskId)`:

- jeśli `taskId`: Task musi istnieć, `projectId` zgodny, `deletedAt: null`; inaczej 404/400;
- interval `work` create z `taskId` lub `null`.

`resume`: przy create nowego `work` skopiować `taskId` z ostatniego zamkniętego `work` tej sesji (`endedAt != null`, type work, newest `endedAt`).

BFF start:

```ts
const StartBody = z.object({
  projectId: z.string().uuid(),
  taskId: z.string().uuid().optional(),
});
```

**DoD kroku:**

- Start z/bez taska; resume dziedziczy; PATCH zarządza soft delete; brak osobnych endpointów Task.
- ProjectView/list zwraca aktywne taski.

---

### KROK 3 — UI `/projects`: sekcja tasków w create/edit

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Domknięcie major 21.3 (taski). `SPEC-FRONTEND` F-8.

**Artefakty:**

- Zmiana: `catalog.types.ts` (`tasks` na `CatalogProject`)
- Zmiana: `projects-panel.tsx`

#### Stan lokalny tasków w modalu

```ts
type DraftTask = {
  key: string; // stabilny klucz UI
  taskId?: string;
  taskName: string;
  taskDescription: string;
};

const [draftTasks, setDraftTasks] = useState<DraftTask[]>([]);
```

- Create: `draftTasks = []`; przycisk „Dodaj task” → pusty wiersz (name required przy submit jeśli wiersz istnieje).
- Edit prefill: aktywne `project.tasks` → draft.
- Usunięcie wiersza z UI = nie wysyłamy go w `tasks[]` (API soft-delete).
- Body POST/PATCH: `tasks: draftTasks.map(...)` (`taskId` tylko gdy znane; puste name → nie pozwalaj submit / odfiltruj z walidacją).
- Reset przy zamknięciu modala.
- Bez wymogu listy tasków na wierszu listy projektów.

**DoD kroku:**

- Create/edit z taskami; usunięcie z listy = soft delete po zapisie; bez osobnego ekranu.

---

### KROK 4 — UI `/home`: opcjonalny select taska przy starcie

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Major 21.4; `SPEC-FRONTEND` F-10; `docs/frontend_ux.md`.

**Artefakty:**

- Zmiana: `tracking.types.ts` — `tasks: { id: string; taskName: string }[]` na opcji projektu (mapowanie z ProjectView).
- Zmiana: `tracking-parse.ts` — parsowanie `tasks` z listy projektów.
- Zmiana: `tracking-panel.tsx`

#### UI

- Stan `taskId` (string, `""` = brak).
- Select Task widoczny gdy `canStart` i wybrany projekt ma `tasks.length > 0`.
- Przy zmianie projektu → reset `taskId` do `""`.
- `call("start")` body: `{ projectId, ...(taskId ? { taskId } : {}) }`.
- Gdy sesja running/paused: select taska ukryty/disabled (resume bez UI).
- `data-testid="tracking-task"`.
- Feed bez kolumny/filtra Task.

**DoD kroku:**

- Select przy starcie gdy są aktywne taski; start bez taska OK; resume bez wyboru.

---

### KROK 5 — Sheets: szablon + append z Task (+ ukryte Tracking.id)

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Major 21.5 bez `updateSessionRow`. `SPEC-SHEETS` F-4/F-5; `docs/sheets_integracja.md`.

**Artefakty:**

- Zmiana: `packages/shared/src/sheets/index.ts` — `AppendSessionRowInput.taskName: string` (puste `""` gdy brak)
- Zmiana: `apps/worker/src/sheets/sheet-display.ts` (+ spec)
- Zmiana: `google-sheets.adapter.ts` (zakresy A:G, hide col A)
- Zmiana: `sync-row.handler.ts` — resolve `taskName` z DB
- Mock adapter bez zmian zachowania poza polem inputu

#### `sheet-display.ts`

```ts
export const SHEET_HEADER_ROW = [
  "Tracking.id",
  "Nazwa projektu",
  "Nazwa pracodawcy",
  "Task",
  "Start",
  "Stop",
  "Czas pracy",
] as const;

export function sessionRowValues(input: {
  trackingId: string;
  projectName: string;
  employerName: string;
  taskName: string;
  startedAt: string;
  stoppedAt: string;
  workDurationMs: number;
}): string[] {
  return [
    input.trackingId,
    input.projectName,
    input.employerName,
    input.taskName,
    formatSheetsDateTime(input.startedAt),
    formatSheetsDateTime(input.stoppedAt),
    formatWorkDuration(input.workDurationMs),
  ];
}
```

#### Google adapter

- `append` range `A:G`; header `A1:G1`.
- Po zapisie nagłówka w `createSpreadsheet`: `spreadsheets.batchUpdate` z `updateDimensionProperties` — ukryj kolumnę indeks 0 (Tracking.id). Brak ukrycia = regresja względem docs; mock tego nie potrzebuje.
- **Bez** migracji istniejących arkuszy (stare A:E zostają; nowe dostają A:G).

#### Sync handler

Include intervals + `task` na intervalach (lub osobne `findFirst` Task po `taskId` z work). Ustaw `taskName: task?.taskName ?? ""` (soft-deleted też załadowany — **nie** filtruj `deletedAt` przy odczycie nazwy do sync).

**Testy:** zaktualizować `sheet-display.spec.ts` (7 kolumn; task puste/pełne); sync-row unit jeśli istnieje mock input.

**DoD kroku:**

- Nowy arkusz: nagłówek Task + ukryte id; append zapisuje `taskName`; brak backfillu starych; brak `updateSessionRow`.

---

#### Propozycja commit message

```text
feat(tasks): add project tasks, optional start taskId, and Sheets Task column

Soft-delete tasks and projects so interval history stays; resume inherits taskId; new spreadsheets get Task and hidden Tracking.id.
```

---

## Weryfikacja wycinka

| Kryterium | Jak sprawdzić |
|-----------|----------------|
| Edycja projektu (pola v1) | FAZA 1 KROK 1–3 + checklista ręczna |
| Tytuł Spreadsheet po rename | FAZA 1.5 KROK 1–3 (unit api/worker; smoke ręczny z Google opcjonalnie) |
| Task persistence + soft delete | FAZA 2 KROK 1 unit/migracja |
| start/`taskId` + resume | FAZA 2 KROK 2 unit (+ opcjonalnie integracja) |
| UI projects taski + home select | FAZA 2 KROK 3–4 smoke ręczny / lekki E2E opcjonalnie |
| Sheets Task + id | FAZA 2 KROK 5 unit sheet-display + sync mock |
| Zgodność docs/SPEC | Brak osobnych CRUD Task; brak updateSessionRow; brak migracji starych sheetów; brak rewrite wierszy po rename |
| Faza 9 | Nadal poza zakresem |

---

## Ślad do major (po implementacji — informacyjnie)

| Major | Po implementacji tego planu |
|-------|------------------------------|
| Faza 21 | `WYKONANY` (gdy FAZY feature 1 + 1.5 + 2 domknięte) |
| Krok 21.1 | `WYKONANY` ← FAZA 2 / KROK 1 |
| Krok 21.2 | `WYKONANY` ← FAZA 2 / KROK 2 (+ FAZA 1 PATCH `self`) |
| Krok 21.3 | `WYKONANY` ← FAZA 1 / KROK 2 + FAZA 2 / KROK 3 |
| Krok 21.4 | `WYKONANY` ← FAZA 2 / KROK 4 |
| Krok 21.5 | `WYKONANY` ← FAZA 2 / KROK 5 (append/szablon; update-row nadal Faza 9) |
| Krok 21.6 | `WYKONANY` ← FAZA 1.5 |
| Faza 9 | bez zmian (`ODŁOŻONA`) |
