# Time Tracking App — feature plan: Faza 17 Create projektu `githubUrl`

**Kotwica major:** Faza 17 — Create projektu: opcjonalne `githubUrl` (kroki 17.1–17.3)  
**Źródła:** `docs/dictionary.md`, `docs/frontend_ux.md`, `docs/dokumentacja_komunikacji.md`, `docs/testy.md`; `spec/SPEC-PERSISTENCE.md` (F-3a), `SPEC-FRONTEND.md` (F-8), `SPEC-KOMUNIKACJA.md` (F-1/F-4), `SPEC-TESTY.md`; `time-tracking-app_major_plan.md`  
**Świadome odłożenie:** Faza 9 major = `ODŁOŻONA` — potwierdzone przez użytkownika przed tym planem.

**Statusy kroków feature:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Pełna Faza 17 major |
| Plik | `feature-plans/time-tracking-app_feature_plan_faza-17-project-github-url.md` |
| Poza zakresem | Migracja DB; UI edycji projektu; wyświetlanie linku na liście `/projects`; Faza 9; nowe endpointy |
| Pass rozwojowy | Major **17.2 → KROK 1** (typy / BFF przed UI). **17.1 → KROK 2**. **17.3 → KROK 3**. Kolejność `KROK` ≠ numeracja major. |

---

## Założenia (stack — odwołania, nie przepisywanie SPEC)

- Kolumna `Project.githubUrl` i Nest DTO / `ProjectView` / serwis **już** istnieją — **bez** migracji i **bez** zmian API w tej fazie (`SPEC-PERSISTENCE` F-3a; major DoD).
- BFF create: `z.string().url().max(500).optional()` w `apps/frontend/src/app/api/projects/route.ts` **już** lustrzy API (bez limitu hostname `github.com`). Update route analogicznie — poza UI create, bez wymogu zmian.
- Create UI: rytm F-8 (Dodaj / Dialog / Zapisz / toast / pauza / close / reset) bez zmian — tylko nowe opcjonalne pole obok `stack`.
- Puste `githubUrl` / `stack`: **nie** wysyłać klucza w body (`...(value ? { key: value } : {})`), jak dziś dla `stack`.
- Frontend v1: bez unit component — regresja przez istniejący E2E smoke + rozszerzenie o URL (`docs/testy.md`, `SPEC-TESTY.md`).
- Context7 (Zod): `z.string().url()` / `z.url()` waliduje URL WHATWG; **bez** wymuszania hostname — zgodne z docs/SPEC. W planie zostaje istniejący schemat BFF (nie migrujemy na `z.url()` „dla nowości”).

---

## FAZA 1 — Create projektu: opcjonalne `githubUrl`

### KROK 1 — Typy `CatalogProject` + lustrzanie BFF Zod względem API

**Status:** `WYKONANY`

**Cel:** Typ listy katalogu i walidacja BFF create są lustrzane względem Nest / `ProjectView` dla opcjonalnego `githubUrl` (major 17.2; `docs/dokumentacja_komunikacji.md`, `docs/dictionary.md`; `SPEC-KOMUNIKACJA` F-1/F-4; `SPEC-PERSISTENCE` F-3a).

**Artefakty:**

- Zmiana: `apps/frontend/src/features/catalog/catalog.types.ts`
- Weryfikacja (bez zmiany, jeśli zgodne): `apps/frontend/src/app/api/projects/route.ts`
- Poza tym krokiem (już OK, nie ruszać „dla porządku”): Nest DTO, Prisma, `ProjectView`

#### Implementacja — typy

Plik: `apps/frontend/src/features/catalog/catalog.types.ts`

**teraz:**

```ts
export type CatalogProject = {
  id: string;
  name: string;
  stack: string | null;
  employerId: string;
  employerName: string;
};
```

**zamień na:**

```ts
export type CatalogProject = {
  id: string;
  name: string;
  stack: string | null;
  githubUrl: string | null;
  employerId: string;
  employerName: string;
};
```

Lista `/projects` **nie** musi renderować `githubUrl` (major / F-8) — pole w typie tylko lustrzy odpowiedź API.

#### BFF — weryfikacja (oczekiwany stan)

W `apps/frontend/src/app/api/projects/route.ts` schemat create **już** ma:

```ts
githubUrl: z.string().url().max(500).optional(),
```

- Brak klucza / brak pola → OK (opcjonalne).
- Niepoprawny URL → `400` + issues Zod.
- **Bez** `hostname` / limitu `github.com`.
- Jeśli w repo nadal tak jest w momencie implementacji → **zero diffu** w tym pliku.
- Jeśli ktoś usunął pole → przywróć dokładnie ten kształt (jak Nest `@IsUrl` + `@MaxLength(500)`).

**Biblioteki / API:** Zod (Context7 `/colinhacks/zod`) — `url` + `max` + `optional`; wersja projektu `zod` ^4.x w `apps/frontend/package.json`. Reuse istniejącego schematu.

**Testy:** brak nowego unit; asercja lustra w DoD + E2E w KROK 3.

**DoD kroku:**

- `CatalogProject` ma `githubUrl: string | null`.
- BFF create przyjmuje opcjonalny poprawny URL; odrzuca niepoprawny; bez limitu domeny.
- Typecheck frontu przechodzi po dopisaniu pola do typu.

---

### KROK 2 — UI modal: pole `githubUrl` + submit gdy niepuste

**Status:** `WYKONANY`

**Cel:** Dialog create `/projects` ma opcjonalne pole URL repozytorium; puste nie blokuje create; niepuste idzie w `POST` (major 17.1; `docs/frontend_ux.md`; `SPEC-FRONTEND` F-8).

**Artefakty:**

- Zmiana: `apps/frontend/src/features/catalog/projects-panel.tsx`

#### Implementacja — stan + reset + body

Plik: `apps/frontend/src/features/catalog/projects-panel.tsx`

1) Obok `const [stack, setStack] = useState("");` dodaj:

```tsx
  const [githubUrl, setGithubUrl] = useState("");
```

2) W `resetForm` — **teraz:**

```tsx
  function resetForm(): void {
    setName("");
    setStack("");
    setEmployerId(employers[0]?.id ?? "");
  }
```

**zamień na:**

```tsx
  function resetForm(): void {
    setName("");
    setStack("");
    setGithubUrl("");
    setEmployerId(employers[0]?.id ?? "");
  }
```

3) W `createProject` body — **teraz:**

```tsx
        body: JSON.stringify({
          name,
          employerId,
          ...(stack ? { stack } : {}),
        }),
```

**zamień na:**

```tsx
        body: JSON.stringify({
          name,
          employerId,
          ...(stack ? { stack } : {}),
          ...(githubUrl ? { githubUrl } : {}),
        }),
```

#### Implementacja — pole w formularzu

Bezpośrednio **po** bloku Stack (opcjonalnie), **przed** `DialogFooter` — wstaw:

```tsx
            <div className="flex flex-col gap-1.5 text-[0.95rem]">
              <Label htmlFor="project-github-url">
                URL repozytorium (opcjonalnie)
              </Label>
              <Input
                id="project-github-url"
                data-testid="project-github-url"
                type="url"
                placeholder="https://…"
                value={githubUrl}
                onChange={(ev) => setGithubUrl(ev.target.value)}
                disabled={submitting}
              />
            </div>
```

- Bez `required` — puste nie blokuje submitu.
- Rytm toast / pauza / close / refresh **bez zmian**.
- Lista nadal pokazuje tylko `name` + `employerName` (bez linku).

**Biblioteki / API:** reuse `Input` / `Label` / Dialog shadcn jak dla `stack`; bez nowych zależności.

**Testy:** KROK 3 (E2E).

**DoD kroku:**

- Pole widoczne w modalu create.
- Puste → create bez klucza `githubUrl` w body; sukces jak dotychczas.
- Niepuste → klucz w `POST /api/projects`; BFF/API zapisują URL.
- Reset przy zamknięciu czyści też `githubUrl`.

---

### KROK 3 — Brak regresji create (bez URL / sam `stack` / z URL)

**Status:** `WYKONANY`

**Cel:** Create działa jak wcześniej bez URL i z samym `stack`; dodatkowo ścieżka z `githubUrl` (major 17.3; F-8; `docs/testy.md`).

**Artefakty:**

- Zmiana: `apps/frontend/e2e/project-crud-smoke.spec.ts`

#### Implementacja — E2E

Rozszerz istniejący smoke: zachowaj create bez URL; dodaj create z `githubUrl` (i opcjonalnie `stack` w tym samym teście albo osobnym). Preferuj **jeden** dodatkowy test w tym samym describe — bez rozdymania suite.

**teraz** (cały plik — referencja):

```ts
import { expect, test } from "@playwright/test";
import { loginAsDemo } from "./helpers";

test.describe("project CRUD smoke", () => {
  test("create project appears on list", async ({ page }) => {
    await loginAsDemo(page);
    await page.getByTestId("nav-projects").click();
    await expect(page).toHaveURL(/\/projects/);

    const name = `e2e-proj-${Date.now()}`;
    try {
      // Formularz create jest w Dialogu (faza 6 catalog modal) — otwórz, potem submit.
      await page.getByTestId("project-add").click();
      await page.getByTestId("project-name").fill(name);
      // seed employer już wybrany jako first option
      await page.getByTestId("project-submit").click();

      await expect(page.getByTestId("project-list")).toContainText(name);
    } finally {
      const row = page
        .locator('[data-testid^="project-item-"]')
        .filter({ hasText: name });
      if ((await row.count()) > 0) {
        page.once("dialog", (dialog) => {
          void dialog.accept();
        });
        await row.getByRole("button", { name: "Usuń" }).click();
        await expect(page.getByTestId("project-list")).not.toContainText(name);
      }
    }
  });
});
```

**zamień na** (dopisz drugi test; pierwszy bez zmian merytorycznych):

```ts
import { expect, test } from "@playwright/test";
import { loginAsDemo } from "./helpers";

async function deleteProjectRow(
  page: import("@playwright/test").Page,
  name: string,
): Promise<void> {
  const row = page
    .locator('[data-testid^="project-item-"]')
    .filter({ hasText: name });
  if ((await row.count()) === 0) {
    return;
  }
  // Delete UI = toast confirm (Sonner), nie native dialog — klik „Usuń” w toastcie.
  await row.getByRole("button", { name: "Usuń" }).click();
  await page.getByRole("button", { name: "Usuń" }).last().click();
  await expect(page.getByTestId("project-list")).not.toContainText(name);
}

test.describe("project CRUD smoke", () => {
  test("create project appears on list", async ({ page }) => {
    await loginAsDemo(page);
    await page.getByTestId("nav-projects").click();
    await expect(page).toHaveURL(/\/projects/);

    const name = `e2e-proj-${Date.now()}`;
    try {
      await page.getByTestId("project-add").click();
      await page.getByTestId("project-name").fill(name);
      await page.getByTestId("project-submit").click();

      await expect(page.getByTestId("project-list")).toContainText(name);
    } finally {
      await deleteProjectRow(page, name);
    }
  });

  test("create project with stack and githubUrl", async ({ page }) => {
    await loginAsDemo(page);
    await page.getByTestId("nav-projects").click();
    await expect(page).toHaveURL(/\/projects/);

    const name = `e2e-proj-url-${Date.now()}`;
    const url = `https://example.com/${name}`;
    try {
      await page.getByTestId("project-add").click();
      await page.getByTestId("project-name").fill(name);
      await page.locator("#project-stack").fill("Nest / Next");
      await page.getByTestId("project-github-url").fill(url);
      await page.getByTestId("project-submit").click();

      await expect(page.getByTestId("project-list")).toContainText(name);
      // Lista nie musi pokazywać URL — regresja = create + obecność na liście.
    } finally {
      await deleteProjectRow(page, name);
    }
  });
});
```

**Uwaga implementacyjna:** istniejący smoke używa `page.once("dialog", …)` — delete katalogu idzie przez toast Sonner (`CONFIRM_TOASTER_ID`), nie native `window.confirm`. Helper `deleteProjectRow` dopasuj do **aktualnego** UX delete w momencie implementacji (jeśli stary `dialog.accept` nadal „działa” przypadkiem — nie polegaj na tym; kliknij akcję „Usuń” w toastcie jak w `projects-panel`).

Jeśli w praktyce E2E delete toast jest już ogarnięty inaczej w helperach — **reuse** istniejącego helpera zamiast nowego `deleteProjectRow`.

**DoD kroku:**

- Create bez `githubUrl` (istniejący test) przechodzi.
- Create z `stack` + `githubUrl` przechodzi (projekt na liście).
- Rytm F-8 bez regresji (toast sukcesu, close, lista).

---

#### Propozycja commit message

```text
feat(projects): allow optional githubUrl on project create modal

Mirror catalog types to ProjectView and keep empty URL out of the create body so stack-only create stays unchanged.
```

---

## Weryfikacja wycinka

| Kryterium | Jak sprawdzić |
|-----------|----------------|
| Modal ma opcjonalne `githubUrl` obok `stack` | UI `/projects` + `data-testid="project-github-url"` |
| Puste nie blokuje; niepuste w `POST` | Network / E2E; body bez klucza gdy puste |
| Typy + BFF lustrzane API | `CatalogProject.githubUrl`; Zod optional URL bez limitu domeny |
| Brak migracji / brak edit UI / brak linku na liście | Diff bez Prisma migrate; lista bez `<a href>` |
| Regresja create | `pnpm --filter @time-tracking/frontend test:e2e` (lub lokalny smoke project) |

Zgodność: `docs/frontend_ux.md`, `docs/dokumentacja_komunikacji.md`, `docs/dictionary.md`; `SPEC-FRONTEND` F-8; `SPEC-KOMUNIKACJA` F-1/F-4; `SPEC-PERSISTENCE` F-3a.

---

## Ślad do major (po implementacji — informacyjnie)

Po realnej implementacji (poza tą sesją) kandydaci do oznaczenia w `time-tracking-app_major_plan.md`:

- Faza 17 → `WYKONANY`
- Krok 17.1, 17.2, 17.3 → `WYKONANY`

Ten skill **nie** zmienia major.

---

## Checklist jakości (sesja create-feature)

- [x] Pokrycie kotwicy 17.1–17.3
- [x] Nagłówki wyłącznie `FAZA` / `KROK`
- [x] Pass rozwojowy: 17.2 przed 17.1 w kolejności `KROK`
- [x] Refaktory jako `teraz` → `zamień na`; bez overbuildu
- [x] Propozycja commit message (EN, Conventional Commits) na końcu fazy
- [x] Statusy z trójki; start `NIE_ROZPOCZĘTY`
- [x] Major / docs / SPEC nietknięte w tej sesji
- [x] Brak odwołań do planów pomocniczych w rootcie
- [x] Świadome odłożenie Fazy 9 zanotowane
