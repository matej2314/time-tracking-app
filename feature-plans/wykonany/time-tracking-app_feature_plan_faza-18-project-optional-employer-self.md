# Time Tracking App — feature plan: Faza 18 opcjonalny pracodawca + `self`

**Kotwica major:** Faza 18 — Create projektu: opcjonalny pracodawca + projekt własny (`self`) (kroki 18.1–18.4)  
**Źródła:** `docs/dictionary.md`, `docs/dokumentacja_koncepcyjna.md`, `docs/dokumentacja_komunikacji.md`, `docs/frontend_ux.md`, `docs/sheets_integracja.md`, `docs/testy.md`; `spec/SPEC-PERSISTENCE.md` (F-3b/F-3c), `SPEC-KOMUNIKACJA.md` (F-1/F-4), `SPEC-FRONTEND.md` (F-8), `SPEC-SHEETS.md` (F-4), `SPEC-TESTY.md`; `time-tracking-app_major_plan.md`  
**Świadome odłożenie:** Faza 9 major = `ODŁOŻONA` — potwierdzone przez użytkownika przed tym planem.

**Statusy kroków feature:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Pełna Faza 18 major |
| Plik | `feature-plans/time-tracking-app_feature_plan_faza-18-project-optional-employer-self.md` |
| Poza zakresem | UI/semantyka `PATCH` projektu (`self` / null); migracja/rename historycznych employerów o nazwie „self”; Taski; Faza 9 |
| Pass rozwojowy | Major **18.1 → KROK 1**. Helper etykiety + filtr CRUD employers **w KROK 2** (przed UI/Sheets). **18.2 → KROK 2**. **18.3 → KROK 3**. **18.4 → KROK 4**. Kolejność `KROK` ≈ major; drobne przesunięcia poniżej. |

**Decyzje HOW (wywiad):**

1. Marker systemowego `self`: `Employer.isSystem Boolean @default(false)` + partial unique SQL „jeden systemowy per `userId`”. Historyczni nietknięci (`isSystem = false` nawet przy `name = "self"`). Lazy create przy pierwszym `POST /projects` z `self: true`.
2. Przy `self: true` API i BFF **ignorują** `employerId` (nie 400). UI: switch **przed** selectem; przy `true` select **disabled**.

---

## Założenia (stack — odwołania, nie przepisywanie SPEC)

- Prisma **6.19** (`packages/db`): opcjonalna relacja = `employerId String?` + `employer Employer?` (Context7 / Prisma: obie strony optional muszą się zgadzać). Partial unique **nie** w PSL Prisma 6 — SQL w migracji + komentarz w `schema.prisma` (wzorzec jak `Tracking_one_active_per_user`).
- Nest + `class-validator`: `@IsOptional()` + `@IsUUID()` dla `employerId`; `@IsOptional()` + `@IsBoolean()` dla `self`.
- Zod **4.1** (BFF): `employerId: z.string().uuid().optional()`, `self: z.boolean().optional()` (brak klucza / `false` = zwykły create). Context7: `.optional()` dopuszcza brak pola.
- Frontend: shadcn **base-nova** Switch (`@base-ui/react/switch`) — brak `switch.tsx` w repo; dodać jak pozostałe UI.
- Etykieta prezentacyjna **„projekt własny”** / puste przy `null` — jedna funkcja w `@time-tracking/shared`; API i worker jej używają; UI pokazuje `employerName` albo „—” gdy pusty string.
- `PATCH /projects`: bez flagi `self` i bez czyszczenia employerа w tej fazie; przy podanym `employerId` nadal tylko zwykły (nie-systemowy) employer użytkownika.
- Frontend v1: bez unit component — regresja E2E smoke + unit API/worker wg `docs/testy.md` / `SPEC-TESTY.md`.

---

## FAZA 1 — Create projektu: opcjonalny pracodawca + systemowy `self`

### KROK 1 — Persistence: nullable `employerId` + `isSystem`

**Status:** `WYKONANY`

**Cel:** Schemat pozwala na `Project.employerId = null` i jeden systemowy Employer per użytkownik; migracja nie rusza istniejących FK ani nazw (major 18.1; `SPEC-PERSISTENCE` F-3b/F-3c; `docs/dictionary.md`).

**Artefakty:**

- Zmiana: `packages/db/prisma/schema.prisma`
- Nowy: `packages/db/prisma/migrations/20261207140000_project_employer_nullable_employer_issystem/migration.sql`

#### Refaktor — schema

Plik: `packages/db/prisma/schema.prisma`

**teraz (Employer):**

```prisma
model Employer {
  id        String    @id @default(uuid()) @db.Uuid
  name      String
  userId    String    @db.Uuid
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
  projects  Project[]

  @@index([userId])
}
```

**zamień na:**

```prisma
model Employer {
  id        String    @id @default(uuid()) @db.Uuid
  name      String
  isSystem  Boolean   @default(false)
  userId    String    @db.Uuid
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
  projects  Project[]

  // UNIQUE "Employer_one_system_self_per_user" (userId WHERE isSystem = true) — SQL migration only; not expressible in Prisma 6 DSL.
  @@index([userId])
}
```

**teraz (Project — fragment relacji):**

```prisma
  employerId String     @db.Uuid
  employer   Employer   @relation(fields: [employerId], references: [id], onDelete: Restrict)
```

**zamień na:**

```prisma
  employerId String?    @db.Uuid
  employer   Employer?  @relation(fields: [employerId], references: [id], onDelete: Restrict)
```

#### Nowy plik — migracja

`packages/db/prisma/migrations/20261207140000_project_employer_nullable_employer_issystem/migration.sql`:

```sql
-- AlterTable
ALTER TABLE "Employer" ADD COLUMN "isSystem" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Project" ALTER COLUMN "employerId" DROP NOT NULL;

-- Partial unique: at most one system Employer per user
CREATE UNIQUE INDEX "Employer_one_system_self_per_user"
ON "Employer" ("userId")
WHERE "isSystem" = true;
```

**Bez** `UPDATE` istniejących wierszy (historyczni `isSystem = false` z defaultu).

**Testy:** brak osobnego testu migracji; po `migrate` schema generate przechodzi w standardowym DX pakietu db.

**DoD kroku:**

- `Project.employerId` nullable w Prisma Client.
- `Employer.isSystem` istnieje; partial unique w DB.
- Istniejące projekty / employerzy bez zmiany wartości FK / nazw.

---

### KROK 2 — Shared etykieta + API/BFF create + CRUD employers bez systemowego `self`

**Status:** `WYKONANY`

**Cel:** `POST /projects` obsługuje trzy stany; BFF lustrzy body; listy/widoki API zwracają etykietę prezentacyjną; `/employers` nie eksponuje systemowego `self` (major 18.2 + F-3c; `SPEC-KOMUNIKACJA` F-1/F-4; `docs/dokumentacja_komunikacji.md`).

**Artefakty:**

- Nowy: `packages/shared/src/employer/index.ts` (+ export w `packages/shared/src/index.ts`)
- Zmiana: `apps/api/src/projects/dto/create-project.dto.ts`
- Zmiana: `apps/api/src/projects/projects.controller.ts`
- Zmiana: `apps/api/src/projects/projects.service.ts`
- Zmiana: `apps/api/src/employers/employers.service.ts`
- Zmiana: `apps/frontend/src/app/api/projects/route.ts`
- Zmiana (nullable + etykieta): `apps/api/src/intervals/intervals.service.ts`, `apps/api/src/tracking/tracking.service.ts`, `apps/api/src/export/export.service.ts`, `packages/shared/src/day-feed/index.ts`
- Testy: `apps/api/src/projects/projects.service.spec.ts` (+ ewentualnie employers list)

#### Nowy plik — shared

`packages/shared/src/employer/index.ts`:

```ts
/** Wewnętrzna nazwa rekordu systemowego w DB (nie etykieta UI). */
export const SYSTEM_SELF_EMPLOYER_NAME = "self" as const;

/** Stała etykieta prezentacyjna systemowego `self` (UI / Sheets). */
export const SELF_EMPLOYER_PRESENTATION_LABEL = "projekt własny" as const;

export type EmployerForPresentation = {
  isSystem: boolean;
  name: string;
};

/**
 * `null` / brak employerа → `""` (UI: „—”; Sheets: puste).
 * `isSystem` → „projekt własny”.
 * inaczej → `name` z DB.
 */
export function employerPresentationLabel(
  employer: EmployerForPresentation | null | undefined,
): string {
  if (!employer) {
    return "";
  }
  if (employer.isSystem) {
    return SELF_EMPLOYER_PRESENTATION_LABEL;
  }
  return employer.name;
}
```

W `packages/shared/src/index.ts` — dodać re-export wartości i typów z `./employer` (grupa value + type jak pozostałe moduły).

#### Refaktor — DTO create

Plik: `apps/api/src/projects/dto/create-project.dto.ts`

**teraz:**

```ts
  @IsUUID()
  @IsNotEmpty()
  employerId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  stack?: string;
```

**zamień na:**

```ts
  @IsOptional()
  @IsUUID()
  employerId?: string;

  @IsOptional()
  @IsBoolean()
  self?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  stack?: string;
```

(dodać import `IsBoolean`; `IsNotEmpty` zostaje tylko przy `name`.)

#### Refaktor — controller create

Plik: `apps/api/src/projects/projects.controller.ts` — metoda `create`:

**teraz:**

```ts
    return this.projects.create(user.id, {
      name: body.name,
      employerId: asEmployerId(body.employerId),
      ...(body.stack !== undefined ? { stack: body.stack } : {}),
      ...(body.githubUrl !== undefined ? { githubUrl: body.githubUrl } : {}),
    });
```

**zamień na:**

```ts
    return this.projects.create(user.id, {
      name: body.name,
      self: body.self === true,
      ...(body.employerId !== undefined
        ? { employerId: asEmployerId(body.employerId) }
        : {}),
      ...(body.stack !== undefined ? { stack: body.stack } : {}),
      ...(body.githubUrl !== undefined ? { githubUrl: body.githubUrl } : {}),
    });
```

`PATCH` **bez** pola `self` (poza zakresem).

#### Refaktor — `ProjectsService` (rdzeń)

Plik: `apps/api/src/projects/projects.service.ts`

**Typ widoku — teraz:**

```ts
export type ProjectView = {
  id: ProjectId;
  name: string;
  stack: string | null;
  githubUrl: string | null;
  employerId: EmployerId;
  employerName: string;
};
```

**zamień na:**

```ts
export type ProjectView = {
  id: ProjectId;
  name: string;
  stack: string | null;
  githubUrl: string | null;
  employerId: EmployerId | null;
  employerName: string;
};
```

**`toView` — teraz:**

```ts
function toView(row: Project, employerName: string): ProjectView {
  return {
    id: asProjectId(row.id),
    name: row.name,
    stack: row.stack,
    githubUrl: row.githubUrl,
    employerId: asEmployerId(row.employerId),
    employerName,
  };
}
```

**zamień na:**

```ts
function toView(
  row: Project,
  employer: { isSystem: boolean; name: string } | null,
): ProjectView {
  return {
    id: asProjectId(row.id),
    name: row.name,
    stack: row.stack,
    githubUrl: row.githubUrl,
    employerId: row.employerId ? asEmployerId(row.employerId) : null,
    employerName: employerPresentationLabel(employer),
  };
}
```

(`list` / `get` / `create` / `update`: `toView(project, project.employer)` — przy `include: { employer: true }` Prisma zwraca `employer: null` gdy FK null.)

**`create` — sygnatura i logika (zamień ciało metody):**

```ts
  async create(
    userId: UserId,
    input: {
      name: string;
      employerId?: EmployerId;
      self?: boolean;
      stack?: string;
      githubUrl?: string;
    },
  ): Promise<ProjectView> {
    let employerId: string | null = null;
    let employer: { isSystem: boolean; name: string };

    if (input.self === true) {
      // self: true → ignoruj employerId (nawet gdy podany)
      const selfEmployer = await this.ensureSystemSelf(userId);
      employerId = selfEmployer.id;
      employer = selfEmployer;
    } else if (input.employerId !== undefined) {
      const row = await this.prisma.employer.findFirst({
        where: { id: input.employerId, userId, isSystem: false },
      });
      if (!row) {
        throw new NotFoundException("Employer not found");
      }
      employerId = row.id;
      employer = row;
    } else {
      employer = { isSystem: false, name: "" };
      // employerId stays null — presentation label ""
    }

    const project = await this.prisma.project.create({
      data: {
        userId,
        employerId,
        name: input.name,
        stack: input.stack ?? null,
        githubUrl: input.githubUrl ?? null,
      },
      include: { employer: true },
    });

    const jobId = await this.queue.enqueueSheetsCreate(project.id);
    this.logger.log(
      `Project created id=${project.id} name=${project.name} — sheets create jobId=${jobId ?? "null"}`,
    );
    return toView(project, project.employer);
  }
```

**Dodaj private `ensureSystemSelf`:**

```ts
  private async ensureSystemSelf(
    userId: UserId,
  ): Promise<{ id: string; isSystem: boolean; name: string }> {
    const existing = await this.prisma.employer.findFirst({
      where: { userId, isSystem: true },
    });
    if (existing) {
      return existing;
    }
    try {
      return await this.prisma.employer.create({
        data: {
          userId,
          name: SYSTEM_SELF_EMPLOYER_NAME,
          isSystem: true,
        },
      });
    } catch {
      // race na partial unique — drugi create wygrał
      const again = await this.prisma.employer.findFirst({
        where: { userId, isSystem: true },
      });
      if (!again) {
        throw new ConflictException("System self employer unavailable");
      }
      return again;
    }
  }
```

Importy: `employerPresentationLabel`, `SYSTEM_SELF_EMPLOYER_NAME` z `@time-tracking/shared`; `ConflictException` już używany w pliku.

**`update`:** przy `input.employerId` — `findFirst` z `isSystem: false` (jak create bez `self`). **Bez** flagi `self` / ustawiania `null` w tej fazie. `toView` jak wyżej.

#### Refaktor — `EmployersService`

Plik: `apps/api/src/employers/employers.service.ts`

- `list`: `where: { userId, isSystem: false }`.
- `findOwned` / `get` / `update` / `remove`: `where` z `isSystem: false` (systemowy → 404 jak brak).
- `create`: jawne `isSystem: false` w `data` (default i tak false).

#### Refaktor — BFF create

Plik: `apps/frontend/src/app/api/projects/route.ts`

**teraz:**

```ts
const CreateProjectBody = z.object({
  name: z.string().min(1).max(120),
  employerId: z.string().uuid(),
  stack: z.string().max(200).optional(),
  githubUrl: z.string().url().max(500).optional(),
});
```

**zamień na:**

```ts
const CreateProjectBody = z.object({
  name: z.string().min(1).max(120),
  employerId: z.string().uuid().optional(),
  self: z.boolean().optional(),
  stack: z.string().max(200).optional(),
  githubUrl: z.string().url().max(500).optional(),
});
```

Proxy: przekazać `parsed.data` jak dziś. Przy `self: true` **nie** trzeba stripować `employerId` w BFF — API ignoruje; opcjonalnie (ponytail OK) nie wysyłać `employerId` z UI w ogóle.

#### Refaktor — odczyty z employer (nullable + etykieta)

Wspólny wzorzec w `intervals.service.ts`, `tracking.service.ts` (`publishClosedInterval`), `export.service.ts`:

**teraz (przykład intervals):**

```ts
        employerId: asEmployerId(row.tracking.project.employerId),
        employerName: row.tracking.project.employer.name,
```

**zamień na:**

```ts
        employerId: row.tracking.project.employerId
          ? asEmployerId(row.tracking.project.employerId)
          : null,
        employerName: employerPresentationLabel(row.tracking.project.employer),
```

Typy list item / `DayFeedInterval`: `employerId: EmployerId | null`; `employerName: string` (może być `""`).

`packages/shared/src/day-feed/index.ts` — zaktualizować `DayFeedInterval` analogicznie.

#### Testy

Rozszerz `apps/api/src/projects/projects.service.spec.ts` (harness: `employerId` nullable; employers z `isSystem`; `employer.create` dla lazy self):

1. create ze zwykłym `employerId` → FK ustawione; `employerName` = nazwa CRUD.
2. create bez `employerId` / bez `self` → `employerId: null`, `employerName: ""`.
3. create z `self: true` (+ zbędny `employerId`) → FK do `isSystem: true`; `employerName: "projekt własny"`; podany `employerId` zignorowany.
4. drugie create z `self: true` → ten sam systemowy rekord (bez duplikatu).
5. create z `employerId` systemowego UUID przy `self: false` → 404.

**DoD kroku:**

- Trzy stany create działają w API.
- BFF przyjmuje opcjonalne `employerId` / `self`.
- `GET /employers` bez systemowego `self`.
- Widoki intervals / feed / export nie padają na `employer === null`.

---

### KROK 3 — UI create: switch, „bez pracodawcy”, etykiety

**Status:** `WYKONANY`

**Cel:** Modal `/projects` wg F-8: switch przed selectem; select opcjonalny + sentinel „bez pracodawcy”; etykieta „projekt własny” / „—” w widokach (major 18.3; `SPEC-FRONTEND` F-8; `docs/frontend_ux.md`).

**Artefakty:**

- Nowy: `apps/frontend/src/components/ui/switch.tsx` (shadcn base-nova)
- Zmiana: `apps/frontend/src/features/catalog/catalog.types.ts`
- Zmiana: `apps/frontend/src/features/catalog/projects-panel.tsx`
- Zmiana (nullable parse / display): `apps/frontend/src/features/day-feed/day-feed.types.ts`, `parse-day-feed-item.ts`, `day-feed-list.tsx`; `summary.types.ts` / `summary-panel.tsx`; `tracking.types.ts` / `tracking-panel.tsx` — tam gdzie render `employerName` / `employerId`
- Testy: `apps/frontend/e2e/project-crud-smoke.spec.ts`

#### Nowy plik — Switch

Komenda: `npx shadcn@latest add switch` w `apps/frontend` **albo** wklejenie rejestru base-nova:

`apps/frontend/src/components/ui/switch.tsx`:

```tsx
"use client"

import { Switch as SwitchPrimitive } from "@base-ui/react/switch"
import { cn } from "cn"

function Switch({
  className,
  size = "default",
  ...props
}: SwitchPrimitive.Root.Props & {
  size?: "sm" | "default"
}) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        "peer group/switch relative inline-flex shrink-0 items-center rounded-full border border-transparent transition-all outline-none group-has-[:focus-visible]/field-label:border-transparent group-has-[:focus-visible]/field-label:ring-0 after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[size=default]:h-[18.4px] data-[size=default]:w-[32px] data-[size=sm]:h-[14px] data-[size=sm]:w-[24px] dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:bg-primary data-unchecked:bg-input dark:data-unchecked:bg-input/80 data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block rounded-full bg-background ring-0 transition-transform group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 group-data-[size=default]/switch:data-checked:translate-x-[calc(100%-2px)] group-data-[size=sm]/switch:data-checked:translate-x-[calc(100%-2px)] dark:data-checked:bg-primary-foreground group-data-[size=default]/switch:data-unchecked:translate-x-0 group-data-[size=sm]/switch:data-unchecked:translate-x-0 dark:data-unchecked:bg-foreground"
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
```

#### Refaktor — typy katalogu

Plik: `apps/frontend/src/features/catalog/catalog.types.ts`

**teraz:**

```ts
  employerId: string;
  employerName: string;
```

**zamień na:**

```ts
  employerId: string | null;
  employerName: string;
```

#### Refaktor — `ProjectsPanel` (istotne fragmenty)

Stała sentinela (nie UUID):

```ts
const EMPLOYER_NONE = "__none__";

function displayEmployerName(name: string): string {
  return name === "" ? "—" : name;
}
```

Stan:

```ts
  const [isSelfProject, setIsSelfProject] = useState(false);
  const [employerId, setEmployerId] = useState(EMPLOYER_NONE);
```

`resetForm`: `setIsSelfProject(false); setEmployerId(EMPLOYER_NONE);` (+ name/stack/github jak dziś).

Body create:

```ts
        body: JSON.stringify({
          name,
          ...(isSelfProject
            ? { self: true }
            : employerId !== EMPLOYER_NONE
              ? { employerId }
              : {}),
          ...(stack ? { stack } : {}),
          ...(githubUrl ? { githubUrl } : {}),
        }),
```

Kolejność pól w modalu: **1) nazwa → 2) switch „projekt własny” → 3) select pracodawcy → 4) stack → 5) githubUrl**.

Switch (przed selectem):

```tsx
            <div className="flex items-center justify-between gap-3 text-[0.95rem]">
              <Label htmlFor="project-self">Projekt własny</Label>
              <Switch
                id="project-self"
                data-testid="project-self"
                checked={isSelfProject}
                onCheckedChange={(checked) => {
                  setIsSelfProject(checked);
                }}
                disabled={submitting}
              />
            </div>
```

(Base UI Switch: props `checked` / `onCheckedChange` — jak w API `@base-ui/react/switch`; jeśli lokalny typ Root używa innych nazw, dopasuj 1:1 do `SwitchPrimitive.Root.Props` bez wrapperów.)

Select: `disabled={isSelfProject || submitting}`; wartość `employerId`; items = employers + **na końcu** `{ value: EMPLOYER_NONE, label: "bez pracodawcy" }`; `SelectItem` dla sentinela na końcu listy. Placeholder np. „Wybierz pracodawcę”.

Submit: `disabled={submitting || !name.trim()}` — **bez** wymogu `employerId`.

Lista projektów:

```tsx
              <span className="text-muted-foreground">
                ({displayEmployerName(project.employerName)})
              </span>
```

#### Etykiety w innych widokach

Gdzie renderowane jest `employerName` (tracking select, summary, day-feed): użyć tej samej reguły pusty → „—” (mały helper lokalny albo inline). `parseDayFeedItem`: `employerId` dopuszcza `string | null`; `employerName` nadal `string`.

#### Testy E2E

W `apps/frontend/e2e/project-crud-smoke.spec.ts`:

- Istniejące create (bez switcha) — regresja (domyślnie „bez pracodawcy” albo wybrany employer — assert obecności na liście).
- Nowy: create z `project-self` włączonym → lista zawiera nazwę i „projekt własny”.
- Nowy: create bez employerа (sentinel / default none) → lista z „—” przy nazwie (lub bez mylącego „projekt własny”).

**DoD kroku:**

- Trzy stany create widoczne w UI.
- Switch przed selectem; select disabled przy `true`.
- Etykiety spójne w katalogu / tracking / summary / feed.
- Smoke E2E zielony dla nowych scenariuszy + regresja F-8.

---

### KROK 4 — Sheets: prezentacja nazwy pracodawcy

**Status:** `WYKONANY`

**Cel:** Przy `appendSessionRow` kolumna pracodawcy: systemowy `self` → „projekt własny”; `null` → puste (major 18.4; `SPEC-SHEETS` F-4; `docs/sheets_integracja.md`).

**Artefakty:**

- Zmiana: `apps/worker/src/sync/sync-row.handler.ts`
- Testy: `apps/worker/src/sync/sync-row.handler.spec.ts`

#### Refaktor — sync-row

Plik: `apps/worker/src/sync/sync-row.handler.ts`

**teraz:**

```ts
        employerName: tracking.project.employer.name,
```

**zamień na:**

```ts
        employerName: employerPresentationLabel(tracking.project.employer),
```

Import `employerPresentationLabel` z `@time-tracking/shared`. `AppendSessionRowInput.employerName: string` — `""` dla braku employerа jest OK (Sheets: puste).

#### Testy

W `sync-row.handler.spec.ts`:

- employer CRUD → `employerName` = nazwa z DB (jak dziś „Acme”).
- employer `{ isSystem: true, name: "self" }` → `"projekt własny"`.
- `employer: null` → `""`.

**DoD kroku:**

- Wiersz Sheets nie myli `null` z „projekt własny”.
- Systemowy `self` ma stałą etykietę.

---

#### Propozycja commit message

```text
feat(projects): allow optional employer and system self on create

Add nullable Project.employerId and Employer.isSystem so create can bind a catalog employer, none, or a per-user system self without rewriting existing rows.
```

---

## Weryfikacja wycinka

| Kryterium | Jak sprawdzić |
|-----------|----------------|
| Migracja nullable + `isSystem` bez backfill | SQL migracji; istniejące FK nietknięte |
| Create: employer / null / `self: true` | Unit `projects.service.spec` + ręczne API |
| `self: true` ignoruje `employerId` | Unit + UI (select disabled) |
| BFF bez resolve ID `self` | Body tylko `self: true` |
| `/employers` bez systemowego | List po create z `self` |
| UI switch + „bez pracodawcy” na końcu | Modal `/projects` |
| Etykiety „projekt własny” / „—” | Katalog, tracking, summary, feed |
| Sheets | Unit sync-row |
| PATCH bez semantyki `self`/null | Diff bez zmian DTO update pod `self` |
| Regresja create stack/githubUrl | E2E smoke |

Zgodność: docs wymienione w Meta; `SPEC-PERSISTENCE` F-3b/F-3c; `SPEC-KOMUNIKACJA` F-1/F-4; `SPEC-FRONTEND` F-8; `SPEC-SHEETS` F-4.

---

## Ślad do major (po implementacji — informacyjnie)

Po realnej implementacji (poza tą sesją) kandydaci do oznaczenia w `time-tracking-app_major_plan.md`:

- Faza 18 → `WYKONANY`
- Krok 18.1, 18.2, 18.3, 18.4 → `WYKONANY`

Ten skill **nie** zmienia major.

---

## Checklist jakości (sesja create-feature)

- [x] Pokrycie kotwicy 18.1–18.4
- [x] Nagłówki wyłącznie `FAZA` / `KROK`
- [x] Pass rozwojowy: etykieta + filtr employers w KROK 2 przed UI/Sheets
- [x] Refaktory jako `teraz` → `zamień na`; nowe pliki kompletne (najmniejszy design)
- [x] Propozycja commit message (EN, Conventional Commits) na końcu fazy
- [x] Statusy z trójki; start `NIE_ROZPOCZĘTY`
- [x] Major / docs / SPEC nietknięte w tej sesji
- [x] Brak odwołań do planów pomocniczych w rootcie
- [x] Świadome odłożenie Fazy 9 zanotowane
- [x] Context7: Prisma optional FK; Zod `.optional()` (projekt Prisma 6 → partial unique SQL jak istniejący wzorzec)
