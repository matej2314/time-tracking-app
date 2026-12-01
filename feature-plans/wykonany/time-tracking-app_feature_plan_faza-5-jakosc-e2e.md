# Time Tracking App — feature plan: Faza 5 Jakość / E2E

**Kotwica major:** Faza 5 — Jakość i domknięcie pierwszej kompletnej wersji (kroki 5.1, 5.2, 5.4; 5.3 poza HOW)  
**Źródła:** `docs/testy.md`, `docs/dokumentacja_koncepcyjna.md` (§ kryteria sukcesu), `docs/deployment.md`; `spec/SPEC-TESTY.md`, `SPEC-FRONTEND.md` F-4; major `time-tracking-app_major_plan.md`  
**Plik:** `feature-plans/time-tracking-app_feature_plan_faza-5-jakosc-e2e.md`  
**Statusy kroków:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Cała Faza 5 major poza krokiem 5.3 (compose już `WYKONANY`) |
| Poza zakresem | Zmiany `docker-compose*.yml`; żywy OAuth Google w CI E2E; visual regression; unit/component frontu; MCP; Jenkins/VPS; próg % coverage |
| Decyzje HOW (wywiad) | (1) E2E w `apps/frontend/e2e/` + config przy frontendzie. (2) Stack pod E2E = istniejący `pnpm dev:stack:up` (bez `webServer` Playwright). (3) Playwright: ścieżka krytyczna z docs **oraz** smoke CRUD projektu. |
| Pass rozwojowy | (1) `data-testid` przed scenariuszami. (2) Scaffold Playwright przed spece. (3) Audit unit/integracji przed macierzą kryteriów. Brak przesunięć między fazami major. |
| Biblioteki | Playwright Test — `@playwright/test` (Context7 `/microsoft/playwright`: `defineConfig`, `baseURL`, `getByTestId`, projekt chromium). Jest pozostaje bez zmian narzędziowych. |

---

## Założenia

- Normy: `SPEC-TESTY` F-1…F-7; `docs/testy.md` (istniejące testy zostają; E2E = dodatek; CI E2E bez żywego Google).
- Seed UI: `demo` / `demo1234` (`SEED` w `@time-tracking/db`) — literały w E2E muszą się z tym zgadzać.
- Compose dev: frontend `:3000`, api `:3001`, `SHEETS_ADAPTER` domyślnie `mock` na api — E2E **nie** asercjonuje arkusza Google.
- Frontend v1 bez suite unit komponentów (`SPEC-TESTY` F-4 / `SPEC-FRONTEND`).
- Typy: `strict` w `apps/frontend/tsconfig.json`; nowe pliki E2E bez `any`.
- Major 5.3 (compose split) — **zero zmian** w tej sesji implementacyjnej.

---

## FAZA 1 — Unit + integracja (major 5.1)

**Mapowanie major:** Krok 5.1 — Utrzymanie / rozszerzenie unit + integracji.  
**Status fazy (informacyjnie):** `WYKONANY`

### KROK 1 — Audit pokrycia SPEC-TESTY + uzupełnienie wyłącznie realnych luk

**Status:** `WYKONANY`

**Nota (po akceptacji):** Macierz SPEC-TESTY zielona bez luk obowiązkowych; dodatkowo wdrożono zatwierdzone przypadki poza minimum audytu (envelope, auth cookie, tracking/CRUD edge, worker sync/create/delete).

**Cel:** Potwierdzić, że unit + integracja pokrywają minimum z `SPEC-TESTY` (auth cookies, tracking + 403, envelope błędu) i że zielone testy nie zostały usunięte. Dokładać przypadki **tylko** gdy audit wykaże lukę — bez przepisywania suite. Źródła: major 5.1, `SPEC-TESTY` F-1/F-2/F-6, `docs/testy.md`.

**Artefakty:**

- Bez nowych plików, jeśli macierz poniżej jest zielona po uruchomieniu.
- Opcjonalnie: jeden minimalny `*.spec.ts` / dopisek w `apps/api/test/integration/api.integration.spec.ts` — **wyłącznie** gdy wiersz macierzy jest czerwony.

**Macierz audit (stan wyjściowy repo — do potwierdzenia komendami):**

| Wymaganie | Dowód (istniejący) | Oczekiwany wynik audytu |
|-----------|--------------------|-------------------------|
| Auth cookies (login / refresh / logout) | `integration_login_sets_auth_cookies`, `integration_auth_refresh_renews_cookies`, `integration_auth_logout_clears_cookies` | OK |
| Tracking lifecycle | `integration_tracking_start_pause_resume_stop` + unit `tracking.service.spec.ts` / `session.spec.ts` | OK |
| 403 drugiej sesji + envelope | `integration_second_start_while_active_returns_403` (`statusCode`, `message`, `code`) | OK |
| Envelope 401 bez credentials | `integration_tracking_without_auth_returns_401`, bearer wrong key | OK |
| Worker bez żywego Google | `*.spec.ts` workera z mock `SheetsPort` | OK |
| Brak coverage threshold jako gate | brak `coverageThreshold` w jest configach | OK |

**Implementacja**

1. Uruchom:
   - `pnpm test`
   - `pnpm test:integration`
2. Odznacz macierz powyżej względem faktycznego wyniku (nie kasuj zielonych testów).
3. Jeśli wszystkie wiersze OK → **koniec kroku, zero diffu kodu**.
4. Jeśli luka → dopisz **jeden** najmniejszy przypadek w tej samej konwencji Jest co sąsiedzi (nazwa `integration_…` / unit `…`), bez przenoszenia asercji domenowych do E2E.

**Biblioteki / API:** Jest + ts-jest (stan wyjściowy) — bez nowych zależności w tej fazie.

**Testy:** Ten krok **jest** utrzymaniem testów; nie dodaje Playwright.

**DoD kroku:**

- `pnpm test` oraz `pnpm test:integration` przechodzą.
- Macierz SPEC-TESTY (auth cookies, tracking+403, envelope) ma dowód w unit/integracji.
- Żaden zielony test nie został usunięty „pod Playwright”.

#### Propozycja commit message

```text
test(api): close unit and integration gaps for auth and tracking

Keep Jest coverage of cookies, second-session 403, and error envelope before adding Playwright.
```

*(Jeśli audit nie wymaga diffu — **pomiń commit** tej fazy; nie twórz pustego commita.)*

---

## FAZA 2 — E2E Playwright (major 5.2)

**Mapowanie major:** Krok 5.2 — E2E Playwright: login → tracking → summary (+ smoke CRUD projektu z wywiadu).  
**Status fazy (informacyjnie):** `WYKONANY`

**Nota (po akceptacji):** Haki `data-testid`, scaffold Playwright i spece (critical path + smoke create w Dialogu) — `pnpm test:e2e` zielone przy `dev:stack:up`; poprawki F-01/F-02 przyjęte.

### KROK 1 — Stabilne haki UI (`data-testid`)

**Status:** `WYKONANY`

**Cel:** Dodać `data-testid` na ścieżce login / tracking / summary / projects / nav, żeby scenariusze Playwright nie zależały od kruchego tekstu CSS. Przed spece (pass rozwojowy). Źródła: major 5.2, `docs/testy.md`, `SPEC-TESTY` F-3.

**Artefakty (zmieniane):**

- `apps/frontend/src/components/login-form.tsx`
- `apps/frontend/src/features/tracking/tracking-panel.tsx`
- `apps/frontend/src/features/summary/summary-panel.tsx`
- `apps/frontend/src/features/catalog/projects-panel.tsx`
- `apps/frontend/src/components/app-shell.tsx`

**Implementacja — refaktory `teraz` → `zamień na`**

#### `login-form.tsx` — pola logowania + submit

```tsx
// teraz (fragment formularza login)
<Input
  id="login"
  className="h-10 rounded-xl px-3"
  value={login}
  onChange={(e) => setLogin(e.target.value)}
  autoComplete="username"
  required
/>
// …
<Input
  id="password"
  type="password"
  className="h-10 rounded-xl px-3"
  value={password}
  onChange={(e) => setPassword(e.target.value)}
  autoComplete="current-password"
  required
/>
// …
<Button
  type="submit"
  disabled={pending}
  className="mt-1 h-10 rounded-full px-4"
>
  {pending ? "Logowanie…" : "Zaloguj"}
</Button>

// zamień na
<Input
  id="login"
  data-testid="login-input"
  className="h-10 rounded-xl px-3"
  value={login}
  onChange={(e) => setLogin(e.target.value)}
  autoComplete="username"
  required
/>
// …
<Input
  id="password"
  data-testid="login-password"
  type="password"
  className="h-10 rounded-xl px-3"
  value={password}
  onChange={(e) => setPassword(e.target.value)}
  autoComplete="current-password"
  required
/>
// …
<Button
  type="submit"
  data-testid="login-submit"
  disabled={pending}
  className="mt-1 h-10 rounded-full px-4"
>
  {pending ? "Logowanie…" : "Zaloguj"}
</Button>
```

#### `tracking-panel.tsx` — timer, segment, akcje, select projektu

```tsx
// teraz
<div className="text-xs tracking-[0.08em] text-muted-foreground uppercase">
  {segmentLabel(session)}
</div>
<div className="my-2 font-[family-name:var(--font-display)] text-5xl tabular-nums sm:text-6xl md:text-[4rem]">
  {formatDuration(displayMs)}
</div>
// …
<Button type="button" className="rounded-full" disabled={!canStart} onClick={() => void call("start")}>
  Start
</Button>
// (analogicznie Pause / Resume / Stop bez testid)
<select id="tracking-project" …>

// zamień na
<div
  data-testid="tracking-segment-label"
  className="text-xs tracking-[0.08em] text-muted-foreground uppercase"
>
  {segmentLabel(session)}
</div>
<div
  data-testid="tracking-timer"
  className="my-2 font-[family-name:var(--font-display)] text-5xl tabular-nums sm:text-6xl md:text-[4rem]"
>
  {formatDuration(displayMs)}
</div>
// …
<Button type="button" data-testid="tracking-start" className="rounded-full" disabled={!canStart} onClick={() => void call("start")}>
  Start
</Button>
<Button type="button" data-testid="tracking-pause" className="rounded-full" disabled={!canPause} onClick={() => void call("pause")}>
  Pause
</Button>
<Button type="button" data-testid="tracking-resume" className="rounded-full" disabled={!canResume} onClick={() => void call("resume")}>
  Resume
</Button>
<Button type="button" data-testid="tracking-stop" variant="outline" disabled={!canStop} onClick={() => void call("stop")}>
  Stop
</Button>
<select id="tracking-project" data-testid="tracking-project" …>
```

Opcjonalnie: `data-testid="tracking-error"` na `<p>` błędu (gdy `error`).

#### `summary-panel.tsx` — filtry + tabela

```tsx
// teraz
<select id="summary-project" …>
<select id="summary-employer" …>
<select id="summary-type" …>
<Table className="mt-2">

// zamień na — te same atrybuty + data-testid
<select id="summary-project" data-testid="summary-project" …>
<select id="summary-employer" data-testid="summary-employer" …>
<select id="summary-type" data-testid="summary-type" …>
<select id="summary-page-size" data-testid="summary-page-size" …>
<Table className="mt-2" data-testid="summary-table">
```

(`Input` date: `data-testid="summary-from"` / `summary-to` na istniejących `id`.)

#### `projects-panel.tsx` — create form + lista

```tsx
// teraz
<ul className="mt-4">
  {projects.map((project) => (
    <li key={project.id} className="flex items-center justify-between gap-3 border-b border-border py-3">
// …
<Input id="project-name" … />
<select id="project-employer" …>
<Button type="submit" className="self-start rounded-full" disabled={!employerId}>
  Dodaj projekt
</Button>

// zamień na
<ul className="mt-4" data-testid="project-list">
  {projects.map((project) => (
    <li
      key={project.id}
      data-testid={`project-item-${project.id}`}
      className="flex items-center justify-between gap-3 border-b border-border py-3"
    >
// …
<Input id="project-name" data-testid="project-name" … />
<select id="project-employer" data-testid="project-employer" …>
<Button
  type="submit"
  data-testid="project-submit"
  className="self-start rounded-full"
  disabled={!employerId}
>
  Dodaj projekt
</Button>
```

#### `app-shell.tsx` — nawigacja

```tsx
// teraz
<Link key={item.href} href={item.href} className={cn(…)}>
  {item.label}
</Link>

// zamień na
<Link
  key={item.href}
  href={item.href}
  data-testid={`nav-${item.href.slice(1)}`}
  className={cn(…)}
>
  {item.label}
</Link>
```

(`nav-home`, `nav-employers`, `nav-projects`, `nav-summary`.)

**Biblioteki:** brak nowych — natywny `data-testid` (Playwright default `testIdAttribute`).

**Testy:** brak w tym kroku (haki pod FAZA 2 KROK 3).

**DoD kroku:**

- Wymienione `data-testid` są w DOM ścieżki krytycznej i CRUD projektu.
- UI nadal buduje się (`pnpm --filter @time-tracking/frontend build` lub stack).

---

### KROK 2 — Scaffold Playwright (deps, config, skrypty)

**Status:** `WYKONANY`

**Cel:** Dodać `@playwright/test` przy frontendzie, config z `baseURL` na działający stack (bez `webServer`), skrypty root/frontend, wykluczenie E2E z kompilacji Next. Źródła: major 5.2, `SPEC-TESTY` F-3/F-7, `docs/testy.md`.

**Artefakty (nowe / zmieniane):**

- `apps/frontend/playwright.config.ts` (nowy)
- `apps/frontend/e2e/README.md` (nowy — jak odpalić względem `dev:stack:up`)
- `apps/frontend/package.json` (devDependency + script)
- `package.json` (root script `test:e2e`)
- `apps/frontend/tsconfig.json` (exclude `e2e` + `playwright.config.ts`)

**Implementacja**

1. Zależność (z roota monorepo):

```bash
pnpm --filter @time-tracking/frontend add -D @playwright/test
pnpm --filter @time-tracking/frontend exec playwright install chromium
```

2. Skrypty:

`apps/frontend/package.json` — dodaj:

```json
"test:e2e": "playwright test"
```

Root `package.json` — dodaj:

```json
"test:e2e": "pnpm --filter @time-tracking/frontend test:e2e"
```

3. Kompletny plik `apps/frontend/playwright.config.ts`:

```ts
import { defineConfig, devices } from "@playwright/test";

/**
 * Wymaga działającego stacku: `pnpm dev:stack:up`
 * (frontend :3000). Bez webServer — decyzja HOW sesji feature.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
```

4. Kompletny plik `apps/frontend/e2e/README.md`:

```markdown
# E2E (Playwright)

## Wymagania

1. Stack deweloperski: z roota `pnpm dev:stack:up` (seed demo w migrate).
2. `SHEETS_ADAPTER=mock` (domyślne na api w `docker-compose.dev.yml`) — E2E nie asercjonuje Google Sheets.
3. Jednorazowo przeglądarka: `pnpm --filter @time-tracking/frontend exec playwright install chromium`.

## Uruchomienie

```bash
pnpm test:e2e
```

Opcjonalnie: `E2E_BASE_URL=http://localhost:3000 pnpm test:e2e`.

## Zakres v1

- Ścieżka krytyczna: login → start/pause/resume/stop → summary.
- Smoke: create projektu.
- Poza zakresem: żywy OAuth Sheets, visual regression.
```

5. `apps/frontend/tsconfig.json` — w `exclude` dodaj `"e2e"`, `"playwright.config.ts"` (obok `node_modules`).

**Biblioteki / API:** Context7 `/microsoft/playwright` — `defineConfig`, `devices['Desktop Chrome']`, `use.baseURL` bez obowiązkowego `webServer`.

**Testy:** sam scaffold; spece w KROK 3.

**DoD kroku:**

- `@playwright/test` w `apps/frontend` devDependencies.
- `pnpm test:e2e` istnieje (może failować na braku spece do czasu KROK 3 — albo pusty katalog tymczasowo OK, spece od razu w następnym kroku tej samej fazy).
- README opisuje zależność od `dev:stack:up`.
- Brak wywołań Google w konfiguracji E2E.

---

### KROK 3 — Spec ścieżki krytycznej + smoke CRUD projektu

**Status:** `WYKONANY`

**Cel:** Dwa pliki Playwright: (1) login → start/pause/resume/stop → `/summary` z widocznymi intervalami; (2) smoke utworzenia projektu. Bez asercji arkusza. Źródła: major 5.2, `docs/testy.md`, `SPEC-TESTY` F-3/F-7.

**Artefakty (nowe):**

- `apps/frontend/e2e/helpers.ts`
- `apps/frontend/e2e/critical-path.spec.ts`
- `apps/frontend/e2e/project-crud-smoke.spec.ts`

**Implementacja — kompletne pliki**

#### `apps/frontend/e2e/helpers.ts`

```ts
import { expect, type Page } from "@playwright/test";

/** Musi być zgodne z SEED w @time-tracking/db (compose.dev seed). */
export const E2E_USER = {
  login: "demo",
  password: "demo1234",
} as const;

export async function loginAsDemo(page: Page): Promise<void> {
  await page.goto("/");
  await page.getByTestId("login-input").fill(E2E_USER.login);
  await page.getByTestId("login-password").fill(E2E_USER.password);
  await page.getByTestId("login-submit").click();
  await expect(page).toHaveURL(/\/home/);
  await expect(page.getByTestId("tracking-timer")).toBeVisible();
}
```

#### `apps/frontend/e2e/critical-path.spec.ts`

```ts
import { expect, test } from "@playwright/test";
import { loginAsDemo } from "./helpers";

test.describe("critical path", () => {
  test("login → start/pause/resume/stop → summary shows intervals", async ({
    page,
  }) => {
    await loginAsDemo(page);

    // Jeśli sesja została z poprzedniego runu — stop (ignore gdy disabled)
    const stop = page.getByTestId("tracking-stop");
    if (await stop.isEnabled()) {
      await stop.click();
      await expect(page.getByTestId("tracking-segment-label")).toContainText(
        "idle",
      );
    }

    await page.getByTestId("tracking-start").click();
    await expect(page.getByTestId("tracking-segment-label")).toContainText(
      "praca",
    );

    await page.getByTestId("tracking-pause").click();
    await expect(page.getByTestId("tracking-segment-label")).toContainText(
      "pauza",
    );

    await page.getByTestId("tracking-resume").click();
    await expect(page.getByTestId("tracking-segment-label")).toContainText(
      "praca",
    );

    await page.getByTestId("tracking-stop").click();
    await expect(page.getByTestId("tracking-segment-label")).toContainText(
      "idle",
    );

    await page.getByTestId("nav-summary").click();
    await expect(page).toHaveURL(/\/summary/);
    await expect(page.getByTestId("summary-table")).toBeVisible();

    await page.getByTestId("summary-type").selectOption("work");
    await expect(
      page.getByTestId("summary-table").locator("tbody tr").first(),
    ).toBeVisible();
    await expect(page.getByText("Brak intervali")).toHaveCount(0);
  });
});
```

#### `apps/frontend/e2e/project-crud-smoke.spec.ts`

```ts
import { expect, test } from "@playwright/test";
import { loginAsDemo } from "./helpers";

test.describe("project CRUD smoke", () => {
  test("create project appears on list", async ({ page }) => {
    await loginAsDemo(page);
    await page.getByTestId("nav-projects").click();
    await expect(page).toHaveURL(/\/projects/);

    const name = `e2e-proj-${Date.now()}`;
    await page.getByTestId("project-name").fill(name);
    // seed employer już wybrany jako first option
    await page.getByTestId("project-submit").click();

    await expect(page.getByTestId("project-list")).toContainText(name);
  });
});
```

**Kolejność w fazie:** po KROK 1–2; uruchomienie wymaga `pnpm dev:stack:up`.

**Biblioteki / API:** `getByTestId`, `expect(page).toHaveURL`, `toBeVisible`, `toContainText`, `selectOption` (Context7 `/microsoft/playwright`).

**DoD kroku:**

- Przy działającym `dev:stack:up` i mock Sheets: `pnpm test:e2e` przechodzi oba spece.
- Scenariusze nie wołają Google API i nie asercjonują arkusza.
- Krytyczna ścieżka z docs + smoke create projektu są pokryte.

#### Propozycja commit message

```text
test(frontend): add Playwright critical path and project create smoke

Cover login → tracking lifecycle → summary against the running compose stack without live Google Sheets.
```

---

## FAZA 3 — Weryfikacja kryteriów sukcesu v1 (major 5.4)

**Mapowanie major:** Krok 5.4 — Weryfikacja kryteriów sukcesu pierwszej kompletnej wersji.  
**Status fazy (informacyjnie):** `WYKONANY`

**Nota (po akceptacji):** Macierz `apps/frontend/e2e/SUCCESS_CRITERIA.md` z wynikami bramki + ręcznym smoke Sheets (#2); F-01 (precyzja dowodu filtrów) przyjęte.

### KROK 1 — Macierz kryteriów → dowód

**Status:** `WYKONANY`

**Cel:** Jawnie przejść listę z `docs/dokumentacja_koncepcyjna.md` § „Kryteria sukcesu pierwszej kompletnej wersji” i przypisać obserwowalny dowód (test / produkt / ręczny smoke Sheets). Źródła: major 5.4, docs koncepcyjne, `docs/testy.md` (Sheets poza obowiązkowym CI E2E).

**Artefakty:**

- Nowy: `apps/frontend/e2e/SUCCESS_CRITERIA.md` — macierz z wynikami sesji weryfikacji (nie w `docs/` — lokalnie przy E2E jako ślad implementacyjny).

**Implementacja — kompletny plik `apps/frontend/e2e/SUCCESS_CRITERIA.md`**

```markdown
# Kryteria sukcesu v1 — dowody

Źródło listy: `docs/dokumentacja_koncepcyjna.md` § Kryteria sukcesu pierwszej kompletnej wersji.  
Wypełnij kolumnę „Wynik” przy domknięciu Fazy 5 (`OK` / `OK (ręczny smoke)` / fail + nota).

| # | Kryterium (skrót) | Dowód | Wynik |
|---|-------------------|-------|-------|
| 1 | start → pause → resume → stop; intervale work/pause; licznik segmentowy | E2E `critical-path.spec.ts` + unit `session.spec.ts` / tracking; UI `tracking-segment-label` | |
| 2 | Po stop wiersz w prawdziwym arkuszu Google (OAuth E2E) | **Ręczny smoke** poza CI: `SHEETS_ADAPTER=google` + powiązane OAuth; sprawdź wiersz w arkuszu projektu. Nie w `pnpm test:e2e`. | |
| 3 | Summary filtruje po projekcie, pracodawcy, typie, dacie | E2E filtr `summary-type=work` + integracja `integration_intervals_list_after_stop` / filtry API | |
| 4 | API tracking + CRUD pod MCP (Bearer API key) | Integracja `integration_bearer_api_key_allows_protected_resource` + CRUD projects | |
| 5 | Zamknięcie przeglądarki nie kończy sesji; drugi start → 403 | Integracja 403; produkt: sesja w DB po zamknięciu karty (smoke ręczny opcjonalny) + E2E lifecycle | |
| 6 | Suite: typy, lint, unit, integracja, E2E krytyczna ścieżka | `pnpm exec tsc` / build pakietów; `pnpm lint`; `pnpm test`; `pnpm test:integration`; `pnpm test:e2e` | |

## Poza zakresem (świadomie — nie rozszerzać)

- Dashboard Grafana; login Google w UI; Jenkins na VPS; serwer MCP w tym repo; multi-user; Sheets jako SSOT.

## Komendy bramki jakości (lokalnie / CI bez Google)

```bash
pnpm lint
pnpm test
pnpm test:integration
pnpm dev:stack:up   # jeśli jeszcze nie
pnpm test:e2e
```

Ręczny smoke Sheets (#2): osobno, z credentials OAuth — wynik wpisz w tabeli.
```

**Procedura kroku**

1. Upewnij się, że FAZA 1–2 DoD spełnione.
2. Uruchom komendy bramki; uzupełnij wiersze 1, 3–6.
3. Wiersz 2: wykonaj ręczny smoke Sheets **albo** jawnie zanotuj odroczenie z powodem (credentials) — major dopuszcza dowód ręczny poza CI; nie udawaj OK bez sprawdzenia.
4. Żadne świadome „poza zakresem” z docs nie wchodzi do macierzy jako fail.

**Biblioteki:** brak.

**DoD kroku:**

- `SUCCESS_CRITERIA.md` istnieje; każdy punkt kryteriów ma wpisany wynik lub jasny status smoke #2.
- Bramka: lint + unit + integracja + E2E przechodzą (przy stacku up).
- Poza zakresem z docs nie zostało cicho dopisane do planu produktu.

#### Propozycja commit message

```text
test: record v1 success-criteria evidence matrix for phase 5 closeout

Map each product success criterion to an automated or manual proof without expanding v1 scope.
```

---

## Weryfikacja wycinka

| Sprawdzenie | Kryterium |
|-------------|-----------|
| Kotwica | Major 5.1 + 5.2 + 5.4; 5.3 nietknięty |
| SPEC | F-1…F-7 `SPEC-TESTY`; brak unit frontu (F-4); brak coverage gate (F-5); mock Sheets w E2E (F-7) |
| Docs | Ścieżka E2E = login → tracking → summary; ewolucja bez kasowania Jest |
| Kod w planie | Nowe pliki E2E/config/README/macierz kompletne; UI = fragmenty `teraz`→`zamień na` |
| Pass rozwojowy | testid → scaffold → spece → macierz kryteriów |
| Nagłówki | wyłącznie `FAZA` / `KROK` |
| Commit messages | EN Conventional Commits na końcu każdej FAZY |
| Major | nietknięty w tej sesji |

---

## Ślad do major (po implementacji — informacyjnie)

Po realnej implementacji (poza tą sesją), gdy DoD spełnione:

| Pozycja major | Oczekiwany status |
|---------------|-------------------|
| Krok 5.1 | `WYKONANY` |
| Krok 5.2 | `WYKONANY` |
| Krok 5.3 | bez zmian (`WYKONANY`) |
| Krok 5.4 | `WYKONANY` |
| Faza 5 | `WYKONANY` |

Milestone po Fazie 5 w major **nie** jest zdefiniowany — nie inventować `OSIĄGNIĘTY` poza istniejącymi A–D.
)
