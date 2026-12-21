# Graph Report - time-tracking-app  (2026-12-21)

## Corpus Check
- 407 files · ~290,164 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 23 file(s) not represented in the graph (top: (none) 10, .dev 3, .ttf 3)

## Summary
- 3926 nodes · 6466 edges · 255 communities (232 shown, 21 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 127 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `58ecefdf`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Frontend / UX — Time Tracking App
- StatisticsController
- worker/package.json
- scripts
- stats-charts.tsx
- api/package.json
- db/package.json
- worker/src/app.module.ts
- stats-panel.tsx
- components.json
- compilerOptions
- 1. HTTP API (Nest)
- dependencies
- Time Tracking App — feature plan: Faza 25 paginacja listy `/sheets`
- PgBoss
- compilerOptions
- dependencies
- Time Tracking App — feature plan: Faza 14 polityka hasła
- devDependencies
- compilerOptions
- compilerOptions
- shared/package.json
- tsconfig.json
- db/tsconfig.json
- shared/tsconfig.json
- English
- scripts
- Time Tracking App — feature plan: Faza 13 credentials Sheets
- db/src/index.ts
- api/nest-cli.json
- projects-panel.tsx
- worker/nest-cli.json
- summary-panel.tsx
- KROK 2 — Shared etykieta + API/BFF create + CRUD employers bez systemowego `self`
- api/tsconfig.build.json
- worker/tsconfig.build.json
- ProjectsService
- postcss.config.mjs
- MetricsService
- Time Tracking App — feature plan: Faza 5 Jakość / E2E
- Time Tracking App — feature plan: Faza 22 statystyki na `/summary`
- Time Tracking App — feature plan: Faza 17 Create projektu `githubUrl`
- KROK 2 — `docs/mockups/pages/`: widoki aplikacji × a/b/c
- SPEC — Bezpieczeństwo i auth
- Time Tracking App — feature plan: Faza 10 feed dnia + SSE na `/home`
- KROK 1 — Nest: moduł `export` (DTO, service DB→xlsx, controller)
- KROK 1 — OAuth Sheets (oddzielony od auth UI)
- google-login.service.ts
- dependencies
- SPEC — Frontend / UX
- PrismaService
- SPEC — Integracja Sheets
- pretest-integration-db.sh
- EmployersService
- posttest-integration-db.sh
- Integracja Google Sheets — Time Tracking App
- Time Tracking App — feature plan: Faza 7 rejestracja użytkowników
- setup-env.cjs
- google-sheets.adapter.spec.ts
- with-root-env.mjs
- Norma implementacji
- Dokumentacja koncepcyjna — Time Tracking App
- Przepływy danych — Time Tracking App
- SPEC — Komunikacja / I/O
- SPEC — Persistence
- SPEC — Testy
- FAZA 1 — Fundament monorepo i kontraktów
- Architektura — Time Tracking App
- Observability — Time Tracking App
- Strategia testów — Time Tracking App
- api/src/app.module.ts
- Architektura katalogów i plików — Time Tracking App
- Brand types — Time Tracking App
- Deployment — Time Tracking App
- Słownik — Time Tracking App
- Anty-patterny — Time Tracking App
- Auth i bezpieczeństwo — Time Tracking App
- SPEC — spis
- Dokumentacja — Time Tracking App
- Time Tracking App — major plan implementacji
- Time Tracking App — feature plan: Faza 8 lifecycle Sheet + `/sheets`
- MetricsService
- cookieHeaderFrom
- FAZA 1 — Rdzeń API produktu (auth, tracking, CRUD, odczyty)
- sheets/callback/route.ts
- Time Tracking App — feature plan: Faza 20.7 Usuń Interval z `/summary`
- QueueService
- AuthUser
- Time Tracking App — feature plan: Faza 9 mutacje Tracking + sync wierszy + `/summary`
- devDependencies
- Time Tracking App — feature plan: Faza 12 multi-user
- Time Tracking App — feature plan: Faza 14.5 toast + widoczność hasła
- scripts
- Time Tracking App — feature plan: Faza 20.6 ręczne interwały dnia na `/home`
- Time Tracking App — feature plan: Faza 4 Frontend / UX
- worker/src/config/root-env-paths.ts
- Faza 1 — Fundament monorepo i kontraktów
- KROK 2 — App shell + trasy produktowe (stuby) + redirect `/tracking`
- Faza 2 — Rdzeń API produktu (auth, tracking, CRUD, odczyty)
- Faza 4 — Frontend / UX pierwszej kompletnej wersji
- KROK 2 — Env + endpointy `/auth/google*` + cookies `tt_*`
- KROK 1 — `docs/mockups/main/`: auth × a/b/c
- [locale]/layout.tsx
- Time Tracking App — feature plan: Faza 19 document title `(app)`
- Time Tracking App — feature plan: Faza 6 Create katalogu w modalu
- FAZA 4 — BFF intervals + `/summary`
- FAZA 3 — `/employers` i `/projects`
- plans.js
- .onModuleInit
- aggregate-stats.ts
- helpers.ts
- Faza 3 — Prawdziwe Google Sheets end-to-end
- E2E (Playwright)
- Faza 5 — Jakość i domknięcie pierwszej kompletnej wersji
- Kryteria sukcesu v1 — dowody
- Faza 12 — Multi-user: rejestracja bez limitu + izolacja per `userId`
- Faza 13 — Credentials Sheets: `User.googleRefreshToken` zamiast `.env.google`
- KROK 1 — API + BFF: `GET /auth/me` → login w layoutcie
- Faza 7 — Rejestracja użytkowników (production)
- Faza 8 — Lifecycle Sheet: archive + `/sheets`
- Faza 9 — Mutacje Tracking + sync wierszy Sheets + `/summary`
- PinoLogger
- Time Tracking App — feature plan: Faza 21 Task + edycja projektu + kolumna Sheets
- intervals.service.ts
- MockSheetsAdapter
- terminus.stub.ts
- delay
- google-refresh-token.ts
- api-fetch.ts
- WorkerEnv
- sheets.service.ts
- FAZA 1 — Modal „Zadania” + create UX (major Faza 24)
- KROK 1 — API: moduł `statistics` + `GET /statistics/day`
- DeleteSpreadsheetHandler
- shared/src/index.ts
- Faza 14 — Polityka hasła przy rejestracji
- frontend/package.json
- Faza 16 — Shell: klikalne logo + menu użytkownika
- api.ts
- parse-day-statistics.ts
- tracking-panel.tsx
- api-keys.service.ts
- Faza 14.5 — Toast UI + widoczność hasła (frontend)
- Faza 15 — Google login UI + sesja + conditional Sheets
- Faza 20 — Motyw w menu użytkownika + wyrównanie dropdown
- types.d.ts
- KROK 3 — HTTP + BFF `/api-keys` (cookie-only)
- cookies.ts
- Faza 17 — Create projektu: opcjonalne `githubUrl`
- stats-slice.ts
- CurrentUser
- Faza 25 — Paginacja listy arkuszy (`/sheets`)
- Faza 18 — Create projektu: opcjonalny pracodawca + projekt własny (`self`)
- Time Tracking App — feature plan: Faza 20 motyw w menu + wyrównanie dropdown
- Faza 20.7 — Usuń Interval z tabeli `/summary`
- Faza 21 — Task + edycja projektu + kolumna Task w Sheets
- Faza 20.6 — Ręczne dodawanie / usuwanie interwałów dnia na `/home`
- PrismaModule
- SyncRowHandler
- Time Tracking App — feature plan: Faza 29 (bramki sesji UI / anty-pętla)
- KROK 3 — ConfigService w serwisach / kontrolerach api (major 28.2)
- Faza 20.8 — Zapis nowego wiersza Sheets przez update (ukryta kolumna A)
- AuthService
- attorney.js
- UpdateRowHandler
- devDependencies
- Time Tracking App — feature plan: Faza 20.8 Zapis nowego wiersza Sheets przez update
- Faza 38 — `/summary`: filter-aware Statystyki + wyróżniki wierszy
- throttler.stub.ts
- .constructor
- CreateProjectDto
- FAZA 1 — Linia kontekstu z opcjonalnym taskiem (major Faza 23)
- Faza 41 — Przebudowa `/stats` na pełny rdzeń analityczny
- scripts
- zod
- DeleteRowHandler
- index.js
- Manager
- Faza 22 — Statystyki na `/summary`
- apiFetch
- sheets-oauth.service.ts
- Faza 31 — Design system + shell (rail, PageHead, menu) pod mockup 1
- Time Tracking App — feature plan: Faza 27 (`keyHash` compact)
- auth.service.ts
- react
- Faza 30 — Pływający box interwału (poza `/home`)
- Faza 24 — Modal „Zadania” na `/projects` (rozdzielenie od Edytuj)
- projects.service.ts
- pg-boss/package.json
- app-shell.tsx
- Faza 32 — `/home`: Ribbon, spine, connected controls, stats chart
- Boss
- Faza 34 — `/summary` UX + `/sheets` tabela, meta DB, empty Google
- Faza 20.5 — Statystyki dzienne na `/home`
- Contractor
- Faza 33 — Katalog: `Employer.note` + prezentacja stack/GitHub (+ API/BFF)
- SheetsPage
- create
- day-ribbon.tsx
- Faza 26 — Klucze API per użytkownik
- createQueueFunction
- next-env.d.ts
- Db
- Faza 28 — ConfigService zamiast ad-hoc `process.env` (api / worker)
- Faza 29 — Bramki sesji UI / anty-pętla redirectów (BFF)
- .constructor
- date-picker.tsx
- Faza 36 — i18n frontendu (PL / EN, next-intl)
- migrationStore.js
- scripts
- tracking.service.spec.ts
- http-exception.filter.ts
- devDependencies
- mocha
- pg-boss/README.md
- nyc
- dependencies
- PostgresInterval
- TrackingService
- Faza 40 — Widok `/stats` i `GET /statistics/stats`
- DayFeedHub
- Db
- api.integration.spec.ts
- parse-stats-statistics.ts
- CreateEmployerDto
- export-panel.tsx
- SheetsOauthService
- GoogleLoginService
- Faza 6 — Create katalogu w modalu (`/employers`, `/projects`)
- queue.service.ts
- meetsRegisterPasswordPolicy
- SheetsPort
- Faza 43 — Sekcja „Statystyki ogólne” na `/stats`
- DayFeedController
- Faza 42 — Zwijane sekcje wykresów na `/stats`
- repository
- bugs
- projects/[id]/route.ts
- manager.js
- RegisterDto
- standard
- ApiEnv
- ExportService
- auth-register.integration.spec.ts
- Faza 44 — Drill-down dnia na „Kiedy pracuję” (`/stats`)
- IntervalsController
- intervals/route.ts
- [intervalId]/route.ts
- Faza 11 — Eksport `.xlsx` (`/export`)
- Faza 19 — Document title widoków `(app)`
- Faza 27 — `ApiKeys.keyHash` bez polityki scrypt w DB
- Faza 45 — Kontrast kolorów etykiet i serii wykresów `/stats`
- Faza 37 — `/home` UX: Łącznie, paski work/pause, paginacja; mobile Usuń na `/summary`

## God Nodes (most connected - your core abstractions)
1. `cookieHeaderFrom()` - 72 edges
2. `proxyToApi()` - 67 edges
3. `Time Tracking App — major plan implementacji` - 67 edges
4. `AuthUser` - 55 edges
5. `apiFetch()` - 50 edges
6. `react` - 46 edges
7. `PgBoss` - 46 edges
8. `Manager` - 44 edges
9. `CurrentUser` - 41 edges
10. `envelopeToastMessage()` - 41 edges

## Surprising Connections (you probably didn't know these)
- `LoginForm()` --calls--> `meetsRegisterPasswordPolicy()`  [EXTRACTED]
  apps/frontend/src/components/login-form.tsx → packages/shared/src/password/register-password-policy.ts
- `onRegisterSubmit()` --calls--> `meetsRegisterPasswordPolicy()`  [EXTRACTED]
  apps/frontend/src/components/login-form.tsx → packages/shared/src/password/register-password-policy.ts
- `parseFilterOptions()` --calls--> `asProjectId()`  [EXTRACTED]
  apps/frontend/src/features/stats/parse-stats-statistics.ts → packages/shared/src/ids/index.ts
- `isoToYmdDots()` --calls--> `warsawYmdKey()`  [EXTRACTED]
  apps/frontend/src/features/stats/stats-chart-data.ts → packages/shared/src/statistics/warsaw-calendar.ts
- `useTrackingSession()` --calls--> `currentSegmentDurationMs()`  [EXTRACTED]
  apps/frontend/src/features/tracking/use-tracking-session.ts → packages/shared/src/session/index.ts

## Import Cycles
- None detected.

## Communities (255 total, 21 thin omitted)

### Community 0 - "Frontend / UX — Time Tracking App"
Cohesion: 0.12
Nodes (15): Bramki sesji UI (`/` i `(app)`), Design system (mockup 1), Document title (`metadata.title`), Frontend / UX — Time Tracking App, Język UI (i18n), Kolor i motywy, Komponenty, Ogólne warunki (responsywność i dostępność) (+7 more)

### Community 1 - "StatisticsController"
Cohesion: 0.12
Nodes (15): StatsStatisticsQueryDto, IsIn, IsISO8601, IsOptional, IsUUID, SummaryStatisticsQueryDto, IsIn, IsISO8601 (+7 more)

### Community 2 - "worker/package.json"
Cohesion: 0.06
Nodes (30): files, class-transformer, class-validator, google-auth-library, jest, @nestjs/authentication, @nestjs/cli, @nestjs/common (+22 more)

### Community 3 - "scripts"
Cohesion: 0.04
Nodes (47): description, devDependencies, eslint, @eslint/js, globals, @types/node, typescript, typescript-eslint (+39 more)

### Community 4 - "stats-charts.tsx"
Cohesion: 0.07
Nodes (41): ComparisonBarRow, comparisonDurationRows(), comparisonShareRows(), GeneralLineRow, generalLineRows(), sharePercent(), sheetsChartRow, sheetsTotal() (+33 more)

### Community 5 - "api/package.json"
Cohesion: 0.06
Nodes (33): files, class-transformer, class-validator, google-auth-library, jest, @nestjs/authentication, @nestjs/cli, @nestjs/common (+25 more)

### Community 6 - "db/package.json"
Cohesion: 0.06
Nodes (31): dependencies, @nestjs/authentication, @prisma/client, devDependencies, prisma, tsx, @types/node, typescript (+23 more)

### Community 7 - "worker/src/app.module.ts"
Cohesion: 0.45
Nodes (4): resolveOwnerRefreshToken(), resolveOwnerSheetsAuth(), KEY, SHEETS_PORT

### Community 8 - "stats-panel.tsx"
Cohesion: 0.09
Nodes (30): buildStatsQuery(), loadStatsStatistics(), StatsQueryFilters, isoToYmdDots(), ymdDots(), StatsCumulativeHoursChart(), StatsForWhomChart(), calendarDaysForRange() (+22 more)

### Community 9 - "components.json"
Cohesion: 0.09
Nodes (21): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+13 more)

### Community 10 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, baseUrl, esModuleInterop, incremental, isolatedModules, jsx, lib (+12 more)

### Community 11 - "1. HTTP API (Nest)"
Cohesion: 0.10
Nodes (20): 1. HTTP API (Nest), 2. BFF (Next.js), 3. Kolejka pg-boss (wewnętrzna), 4. Google Sheets (adapter), Auth, Cel i powierzchnie, Dokumentacja komunikacji — Time Tracking App, Eksport (+12 more)

### Community 12 - "dependencies"
Cohesion: 0.09
Nodes (23): dependencies, class-transformer, class-validator, cookie-parser, exceljs, google-auth-library, helmet, @nestjs/authentication (+15 more)

### Community 13 - "Time Tracking App — feature plan: Faza 25 paginacja listy `/sheets`"
Cohesion: 0.11
Nodes (18): FAZA 1 — Paginacja listy arkuszy (`/sheets`), KROK 1 — API: `GET /sheets` dual-mode, KROK 2 — BFF: forwarding query `page`/`pageSize`, KROK 3 — UI `/sheets`: select `pageSize` + strony, KROK 4 — Regresja: tryb bez query + semantyka delete, Meta, Nowy plik — `apps/api/src/sheets/dto/list-sheets-query.dto.ts`, Propozycja commit message (+10 more)

### Community 15 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, declaration, declarationMap, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, lib, module (+8 more)

### Community 16 - "dependencies"
Cohesion: 0.11
Nodes (19): dependencies, class-transformer, class-validator, google-auth-library, googleapis, @nestjs/authentication, @nestjs/common, @nestjs/config (+11 more)

### Community 17 - "Time Tracking App — feature plan: Faza 14 polityka hasła"
Cohesion: 0.07
Nodes (28): Checklist jakości planu, FAZA 1 — API: SoT walidacji hasła, FAZA 2 — BFF/UI: lustrzana walidacja + komunikaty, FAZA 3 — Login bez złożoności + regresja, KROK 1 — Potwierdzenie LoginDto / BFF login + regresja słabego hasła, KROK 1 — Pure helper w shared + `RegisterDto`, KROK 1 — Zod BFF + hint / feedback w formularzu register, KROK 2 — Testy shared + API (unit / integration) + fixture’y (+20 more)

### Community 18 - "devDependencies"
Cohesion: 0.17
Nodes (12): devDependencies, jest, @nestjs/cli, @nestjs/schematics, @nestjs/testing, prisma, ts-jest, @types/cookie-parser (+4 more)

### Community 19 - "compilerOptions"
Cohesion: 0.17
Nodes (11): compilerOptions, emitDecoratorMetadata, experimentalDecorators, incremental, outDir, rootDir, tsBuildInfoFile, exclude (+3 more)

### Community 20 - "compilerOptions"
Cohesion: 0.17
Nodes (11): compilerOptions, emitDecoratorMetadata, experimentalDecorators, incremental, outDir, rootDir, tsBuildInfoFile, exclude (+3 more)

### Community 21 - "shared/package.json"
Cohesion: 0.07
Nodes (28): default, types, devDependencies, jest, ts-jest, @types/jest, @types/node, typescript (+20 more)

### Community 22 - "tsconfig.json"
Cohesion: 0.18
Nodes (10): compilerOptions, emitDecoratorMetadata, experimentalDecorators, noEmit, paths, exclude, extends, include (+2 more)

### Community 23 - "db/tsconfig.json"
Cohesion: 0.22
Nodes (8): compilerOptions, composite, outDir, rootDir, exclude, extends, include, ../../tsconfig.base.json

### Community 24 - "shared/tsconfig.json"
Cohesion: 0.22
Nodes (8): compilerOptions, composite, outDir, rootDir, exclude, extends, include, ../../tsconfig.base.json

### Community 25 - "English"
Cohesion: 0.25
Nodes (7): Architektura projektu, English, Key Data Flows, Kluczowe przepływy danych, Polski, Project Architecture, Time Tracking App

### Community 26 - "scripts"
Cohesion: 0.20
Nodes (10): scripts, build, dev, posttest:integration, pretest:integration, start, test, test:cov (+2 more)

### Community 27 - "Time Tracking App — feature plan: Faza 13 credentials Sheets"
Cohesion: 0.05
Nodes (43): `boss.service.ts` — `logGoogleCredentialPresence`, Compose, Dockerfiles — usuń COPY/chmod/ENTRYPOINT `ensure-env-google.sh`; domyślny CMD bez wrappera (jak po usunięciu ENTRYPOINT)., `.env.example`, `env.validation.ts` (api) — dodaj opcjonalne pole, `env.validation.ts` (worker), FAZA 1 — Persistence + szyfrowanie, FAZA 2 — OAuth callback → zapis na User (+35 more)

### Community 28 - "db/src/index.ts"
Cohesion: 0.33
Nodes (3): globalForPrisma, prisma, SEED

### Community 29 - "api/nest-cli.json"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 30 - "projects-panel.tsx"
Cohesion: 0.12
Nodes (25): AuthTab, LoginFormProps, Button(), Dialog(), DialogClose(), DialogContent(), DialogFooter(), DialogHeader() (+17 more)

### Community 31 - "worker/nest-cli.json"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 32 - "summary-panel.tsx"
Cohesion: 0.07
Nodes (39): Table(), TableBody(), TableCell(), TableHead(), TableHeader(), TableRow(), PAGE_SIZES, PageSize (+31 more)

### Community 33 - "KROK 2 — Shared etykieta + API/BFF create + CRUD employers bez systemowego `self`"
Cohesion: 0.07
Nodes (29): Checklist jakości (sesja create-feature), Etykiety w innych widokach, FAZA 1 — Create projektu: opcjonalny pracodawca + systemowy `self`, KROK 1 — Persistence: nullable `employerId` + `isSystem`, KROK 2 — Shared etykieta + API/BFF create + CRUD employers bez systemowego `self`, KROK 3 — UI create: switch, „bez pracodawcy”, etykiety, KROK 4 — Sheets: prezentacja nazwy pracodawcy, Meta (+21 more)

### Community 34 - "api/tsconfig.build.json"
Cohesion: 0.50
Nodes (3): exclude, extends, ./tsconfig.json

### Community 35 - "worker/tsconfig.build.json"
Cohesion: 0.50
Nodes (3): exclude, extends, ./tsconfig.json

### Community 37 - "ProjectsService"
Cohesion: 0.29
Nodes (3): ProjectsService, toView(), Injectable

### Community 39 - "MetricsService"
Cohesion: 0.13
Nodes (10): HttpMetricsInterceptor, Injectable, MetricsController, Controller, Get, Header, MetricsModule, Module (+2 more)

### Community 40 - "Time Tracking App — feature plan: Faza 5 Jakość / E2E"
Cohesion: 0.08
Nodes (24): `app-shell.tsx` — nawigacja, `apps/frontend/e2e/critical-path.spec.ts`, `apps/frontend/e2e/helpers.ts`, `apps/frontend/e2e/project-crud-smoke.spec.ts`, FAZA 1 — Unit + integracja (major 5.1), FAZA 2 — E2E Playwright (major 5.2), FAZA 3 — Weryfikacja kryteriów sukcesu v1 (major 5.4), KROK 1 — Audit pokrycia SPEC-TESTY + uzupełnienie wyłącznie realnych luk (+16 more)

### Community 41 - "Time Tracking App — feature plan: Faza 22 statystyki na `/summary`"
Cohesion: 0.12
Nodes (16): FAZA 1 — Statystyki na `/summary`, KROK 1 — API: `GET /statistics/summary`, KROK 2 — BFF: cienkie proxy odczytu summary, KROK 3 — UI `/summary`: zwijany blok „Statystyki”, Meta, Nowy plik — `apps/frontend/src/app/api/statistics/summary/route.ts`, Nowy plik — `apps/frontend/src/features/summary/load-summary-statistics.ts`, Nowy plik — `apps/frontend/src/features/summary/summary-stats-block.tsx` (+8 more)

### Community 42 - "Time Tracking App — feature plan: Faza 17 Create projektu `githubUrl`"
Cohesion: 0.12
Nodes (16): BFF — weryfikacja (oczekiwany stan), Checklist jakości (sesja create-feature), FAZA 1 — Create projektu: opcjonalne `githubUrl`, Implementacja — E2E, Implementacja — pole w formularzu, Implementacja — stan + reset + body, Implementacja — typy, KROK 1 — Typy `CatalogProject` + lustrzanie BFF Zod względem API (+8 more)

### Community 43 - "KROK 2 — `docs/mockups/pages/`: widoki aplikacji × a/b/c"
Cohesion: 0.12
Nodes (17): `docs/mockups/pages/a/employers.html`, `docs/mockups/pages/a/home.html`, `docs/mockups/pages/a/projects.html`, `docs/mockups/pages/a/style.css`, `docs/mockups/pages/a/summary.html`, `docs/mockups/pages/b/employers.html`, `docs/mockups/pages/b/home.html`, `docs/mockups/pages/b/projects.html` (+9 more)

### Community 44 - "SPEC — Bezpieczeństwo i auth"
Cohesion: 0.18
Nodes (10): Cel / zakres względem dokumentacji, Kryteria akceptacji, Nie wolno, Norma implementacji, Poza zakresem, SPEC — Bezpieczeństwo i auth, Wolno, Wymagania (+2 more)

### Community 45 - "Time Tracking App — feature plan: Faza 10 feed dnia + SSE na `/home`"
Cohesion: 0.06
Nodes (34): FAZA 1 — Kontrakt SSE feedu dnia, FAZA 2 — UI lista newest-first na `/home`, KROK 1 — Snapshot lokalnej doby przez `GET /intervals`, KROK 1 — Typ zdarzenia w shared + DayFeed hub, KROK 2 — BFF stream SSE + komponent DayFeed, KROK 2 — `GET /events/day-feed` (`@Sse`) + AuthGuard, KROK 3 — Emisja po stop / pause / resume, KROK 3 — Wpięcie pod select Projekt w `TrackingPanel` (+26 more)

### Community 46 - "KROK 1 — Nest: moduł `export` (DTO, service DB→xlsx, controller)"
Cohesion: 0.08
Nodes (25): FAZA 1 — Endpoint eksportu `.xlsx`, FAZA 2 — UI `/export`, Integracja — dopisek w `apps/api/test/integration/api.integration.spec.ts`, KROK 1 — Feature panel + page + link w nav, KROK 1 — Nest: moduł `export` (DTO, service DB→xlsx, controller), KROK 2 — BFF: Zod + proxy binarne `/api/export`, Meta, Nowy plik — `apps/api/src/export/dto/export-query.dto.ts` (+17 more)

### Community 47 - "KROK 1 — OAuth Sheets (oddzielony od auth UI)"
Cohesion: 0.05
Nodes (41): `apps/api/package.json`, `apps/api/src/config/root-env-paths.ts` (nowy, kompletny), `apps/frontend/src/app/api/integrations/sheets/callback/route.ts` (nowy, kompletny), `apps/frontend/src/app/api/integrations/sheets/start/route.ts` (nowy, kompletny), `apps/frontend/src/lib/api.ts` — dopisz helper (obok `proxyToApi`), Asercja stopu (api) — jeśli jeszcze nie ma, BFF — proxy OAuth (cienkie; bez UI), `.env.example` — dopisz (bez refresh tokena) (+33 more)

### Community 48 - "google-login.service.ts"
Cohesion: 0.13
Nodes (14): ENV_GOOGLE_LOGIN_REDIRECT_URI, GOOGLE_LOGIN_CODE, GOOGLE_LOGIN_OAUTH_STATE_COOKIE, GOOGLE_LOGIN_SCOPES, GoogleLoginCode, GOOGLE_LOGIN_OAUTH_STATE_MAX_AGE_MS, GoogleLoginOAuthStatePayload, requireJwtSecret() (+6 more)

### Community 49 - "dependencies"
Cohesion: 0.12
Nodes (16): dependencies, @base-ui/react, class-variance-authority, cn, @iconify/react, lucide-react, next, next-intl (+8 more)

### Community 50 - "SPEC — Frontend / UX"
Cohesion: 0.18
Nodes (10): Cel / zakres względem dokumentacji, Kryteria akceptacji, Nie wolno, Norma implementacji, Poza zakresem, SPEC — Frontend / UX, Wolno, Wymagania (+2 more)

### Community 51 - "PrismaService"
Cohesion: 0.12
Nodes (12): ExportFilters, HealthController, Controller, HealthModule, Module, PrismaModule, Global, Module (+4 more)

### Community 52 - "SPEC — Integracja Sheets"
Cohesion: 0.18
Nodes (10): Cel / zakres względem dokumentacji, Kryteria akceptacji, Nie wolno, Norma implementacji, Poza zakresem, SPEC — Integracja Sheets, Wolno, Wymagania (+2 more)

### Community 54 - "EmployersService"
Cohesion: 0.08
Nodes (24): IsNotEmpty, IsOptional, IsString, MaxLength, MinLength, ValidateIf, UpdateEmployerDto, EmployersController (+16 more)

### Community 56 - "Integracja Google Sheets — Time Tracking App"
Cohesion: 0.15
Nodes (12): Integracja Google Sheets — Time Tracking App, Joby, Lista UI `/sheets` = wyłącznie DB, Niezawodność, OAuth i credentials, Port i adaptery, Poza v1, Rola (+4 more)

### Community 57 - "Time Tracking App — feature plan: Faza 7 rejestracja użytkowników"
Cohesion: 0.10
Nodes (19): FAZA 1 — API: `POST /auth/register` (+ unit `AuthService`), FAZA 2 — BFF: Zod (hasło = powtórzone) + proxy, FAZA 3 — Frontend: aktywacja rejestracji w production, FAZA 4 — Testy integracyjne API + E2E Playwright, KROK 1 — Integracja Jest: gate, hash, 409, brak cookies, login po register, KROK 1 — `LoginForm` + flaga production z page, KROK 1 — `POST /api/auth/register`, KROK 1 — `RegisterDto` + `AuthService.register` + unity (+11 more)

### Community 59 - "google-sheets.adapter.spec.ts"
Cohesion: 0.09
Nodes (21): GoogleSheetsAdapter, isGoogleNotFoundError(), appendMock, batchUpdateMock, createMock, deleteMock, FakeOAuth2, getSpreadsheetMock (+13 more)

### Community 60 - "with-root-env.mjs"
Cohesion: 0.40
Nodes (4): [cmd, ...args], inDocker, result, rootEnv

### Community 61 - "Norma implementacji"
Cohesion: 0.15
Nodes (12): Brand types (ID), Cel / zakres względem dokumentacji, Kryteria akceptacji, Lokalizacje (katalogi), Nie wolno, Norma implementacji, Poza zakresem, SPEC — Granice i monorepo (+4 more)

### Community 62 - "Dokumentacja koncepcyjna — Time Tracking App"
Cohesion: 0.17
Nodes (11): Cel produktu, Dla kogo jest system, Dokumentacja koncepcyjna — Time Tracking App, Główne założenia, Integracje i jakość w zakresie, Kryteria sukcesu pierwszej kompletnej wersji, Poza zakresem (świadomie później lub poza tym repo), Rdzeń domenowy (+3 more)

### Community 63 - "Przepływy danych — Time Tracking App"
Cohesion: 0.09
Nodes (22): 1. Login UI (e-mail + hasło), 1a. Rejestracja (tylko production), 1b. Google login UI (tylko production), 1c. Klucze API — zarządzanie (cookie) i Bearer lookup, 2. Tracking: start → pause → resume → stop, 3. Stop → sync Sheets, 3a. Edycja / usunięcie Tracking → wiersz Sheets, 3b. Ręczne dodanie zamkniętej sesji (`POST /tracking/manual`) (+14 more)

### Community 64 - "SPEC — Komunikacja / I/O"
Cohesion: 0.18
Nodes (10): Cel / zakres względem dokumentacji, Kryteria akceptacji, Nie wolno, Norma implementacji, Poza zakresem, SPEC — Komunikacja / I/O, Wolno, Wymagania (+2 more)

### Community 65 - "SPEC — Persistence"
Cohesion: 0.18
Nodes (10): Cel / zakres względem dokumentacji, Kryteria akceptacji, Nie wolno, Norma implementacji, Poza zakresem, SPEC — Persistence, Wolno, Wymagania (+2 more)

### Community 66 - "SPEC — Testy"
Cohesion: 0.18
Nodes (10): Cel / zakres względem dokumentacji, Kryteria akceptacji, Nie wolno, Norma implementacji, Poza zakresem, SPEC — Testy, Wolno, Wymagania (+2 more)

### Community 67 - "FAZA 1 — Fundament monorepo i kontraktów"
Cohesion: 0.14
Nodes (13): FAZA 1 — Fundament monorepo i kontraktów, KROK 1 — Układ katalogów i pakietów, KROK 2 — Brandowane ID w sygnaturach domenowych, KROK 3 — Reguły sesji + `IntervalType` w shared, KROK 4 — Persistence: `work` | `pause`, jedna aktywna sesja, sync, KROK 5 — Envelope błędów + kontrakt Sheets (mock OK), KROK 6 — Fundament DX: config, logging, metryki workera, Meta (+5 more)

### Community 68 - "Architektura — Time Tracking App"
Cohesion: 0.18
Nodes (10): Architektura — Time Tracking App, Cel dokumentu, Integracja Sheets (niezawodność), Konfiguracja procesów Nest (api / worker), Moduły (logiczne), Monorepo i pakiety, Persistence, Procesy i granice (+2 more)

### Community 69 - "Observability — Time Tracking App"
Cohesion: 0.22
Nodes (8): Filary v1, Granice względem innych docs, Health, Instrumentacja, Logi, Metryki, Observability — Time Tracking App, Poza zakresem v1

### Community 70 - "Strategia testów — Time Tracking App"
Cohesion: 0.22
Nodes (8): Coverage i CI, Integracja i worker, Krytyczna ścieżka E2E (v1), Poza zakresem v1 (testy), Sesja UI — anty-pętla redirectów, Strategia testów — Time Tracking App, Warstwy, Zasada ewolucji

### Community 71 - "api/src/app.module.ts"
Cohesion: 0.10
Nodes (25): ApiKeysModule, Module, AuthModule, Module, validateApiEnv(), rootEnvFilePaths(), DayFeedModule, Module (+17 more)

### Community 72 - "Architektura katalogów i plików — Time Tracking App"
Cohesion: 0.29
Nodes (6): Architektura katalogów i plików — Time Tracking App, Cel dokumentu, Docelowe drzewo, Mapowanie styl → katalogi, Uwagi do katalogów, Zasady rozmieszczenia

### Community 73 - "Brand types — Time Tracking App"
Cohesion: 0.29
Nodes (6): Anty-przykłady, Brand types — Time Tracking App, Cel, Gdzie żyją, Reguły castu, Zakres v1

### Community 74 - "Deployment — Time Tracking App"
Cohesion: 0.22
Nodes (8): Artefakty, Deployment — Time Tracking App, Dev (operacyjny v1), Obrazy produkcyjne (slim), Parametry procesu api (env), Poza zakresem tego repo / v1 docs, Prod / docelowy Compose, Sekrety i dane

### Community 75 - "Słownik — Time Tracking App"
Cohesion: 0.40
Nodes (4): Anty-synonimy (łatwo pomylić), Domenowe, Słownik — Time Tracking App, Techniczne / integracje

### Community 77 - "Auth i bezpieczeństwo — Time Tracking App"
Cohesion: 0.25
Nodes (7): Auth i bezpieczeństwo — Time Tracking App, Auth UI, Bearer (MCP / API), OAuth Sheets, Poza v1, Publiczne i sekrety, Trzy osobne mechanizmy

### Community 78 - "SPEC — spis"
Cohesion: 0.33
Nodes (5): Docs bez osobnego SPEC, Jak czytać, Następny krok (ręcznie), SPEC — spis, Spis obszarów

### Community 79 - "Dokumentacja — Time Tracking App"
Cohesion: 0.40
Nodes (4): Docs vs SPEC, Dokumentacja — Time Tracking App, Mapa temat → plik, Od czego zacząć

### Community 80 - "Time Tracking App — major plan implementacji"
Cohesion: 0.07
Nodes (27): Faza 10 — Feed dnia + SSE na `/home`, Faza 23 — Linia kontekstu pod licznikiem: opcjonalna nazwa taska, Faza 35 — Ribbon: szczegóły odcinka + Task w feedzie / manual, Faza 39 — `/home`: duration `HH:MM:SS` w daily stats / interwałach / Ribbon details, Krok 10.1 — Kontrakt SSE feedu dnia, Krok 10.2 — UI lista newest-first na `/home`, Krok 23.1 — UI `/home`: opcjonalny blok taska w linii pod licznikiem, Krok 35.1 — Shared + API: Task w day-feed / intervals / manual (+19 more)

### Community 81 - "Time Tracking App — feature plan: Faza 8 lifecycle Sheet + `/sheets`"
Cohesion: 0.10
Nodes (19): FAZA 1 — Model Sheet + archive przy delete projektu, FAZA 2 — Powierzchnia listy `/sheets`, FAZA 3 — Delete z `/sheets` (active vs archived), KROK 1 — API `GET /sheets`, KROK 1 — Prisma: status, userId, nullable projectId + migracja, KROK 1 — Shared payload `sheetId` + QueueService + worker handler, KROK 2 — API `DELETE /sheets/:sheetId`, KROK 2 — BFF + UI lista + nav `/sheets` (+11 more)

### Community 82 - "MetricsService"
Cohesion: 0.17
Nodes (8): MetricsController, Controller, Get, Header, MetricsModule, Module, MetricsService, Injectable

### Community 83 - "cookieHeaderFrom"
Cohesion: 0.10
Nodes (31): DELETE(), RouteContext, CreateApiKeyBody, GET(), POST(), POST(), GET(), POST() (+23 more)

### Community 84 - "FAZA 1 — Rdzeń API produktu (auth, tracking, CRUD, odczyty)"
Cohesion: 0.15
Nodes (12): FAZA 1 — Rdzeń API produktu (auth, tracking, CRUD, odczyty), KROK 1 — Auth UI: login / refresh / logout, KROK 2 — Dual auth: cookie UI + Bearer API key, KROK 3 — Tracking: lifecycle i 403 drugiej sesji, KROK 4 — GET /intervals: filtry + paginacja, KROK 5 — CRUD employers / projects + enqueue arkusza, Meta, Propozycja commit message (+4 more)

### Community 85 - "sheets/callback/route.ts"
Cohesion: 0.36
Nodes (8): CookieJar, GET(), redirectHome(), redirectRelative(), NEST_TO_QUERY, SheetsOauthQueryCode, sheetsOauthQueryFromGoogleError(), sheetsOauthQueryFromNestBody()

### Community 86 - "Time Tracking App — feature plan: Faza 20.7 Usuń Interval z `/summary`"
Cohesion: 0.13
Nodes (14): FAZA 1 — Usuń Interval z tabeli `/summary`, KROK 1 — SummaryStatsBlock: refetch na żądanie rodzica, KROK 2 — SummaryPanel: Usuń + confirm → DELETE, KROK 3 — Po sukcesie: refresh listy + refetch Statystyk, KROK 4 — Smoke: brak regresji `/home` / timer / agregatów, Meta, Propozycja commit message, Refaktor — `apps/frontend/src/features/summary/summary-panel.tsx` (+6 more)

### Community 88 - "AuthUser"
Cohesion: 0.22
Nodes (9): AuthedRequest, AuthGuard, bearerTokenFrom(), demoUser, Injectable, AuthMeUser, AuthUser, DayStatisticsQueryDto (+1 more)

### Community 89 - "Time Tracking App — feature plan: Faza 9 mutacje Tracking + sync wierszy + `/summary`"
Cohesion: 0.11
Nodes (18): FAZA 1 — Port, szablon z ukrytym Tracking.id, joby update/delete-row, FAZA 2 — API mutacji Tracking (+ BFF), FAZA 3 — UI edit/delete na `/summary`, KROK 1 — Edycja startedAt/stoppedAt + delete sesji + odświeżenie listy, KROK 1 — Serwis: PATCH/DELETE + reguły domenowe, KROK 1 — Shared: typy portu + kolejki/payloady, KROK 2 — Adaptery mock/Google: szablon + update/delete wiersza, KROK 2 — Controller, DTO, intervals meta, BFF mirror (+10 more)

### Community 90 - "devDependencies"
Cohesion: 0.20
Nodes (10): devDependencies, jest, @nestjs/cli, @nestjs/schematics, @nestjs/testing, prisma, ts-jest, @types/jest (+2 more)

### Community 91 - "Time Tracking App — feature plan: Faza 12 multi-user"
Cohesion: 0.10
Nodes (20): `auth.service.spec.ts` — describe `auth_register`, `auth.service.ts` — `register`, FAZA 1 — API register bez limitu 1, FAZA 2 — Izolacja list i mutacji per `userId`, FAZA 3 — UI bez „tylko pierwsze konto”, Integracja — nowy plik `apps/api/test/integration/user-isolation.integration.spec.ts`, KROK 1 — Audyt ścieżek + łatanie luk, KROK 1 — `AuthService.register`: drop limitu + unity (+12 more)

### Community 92 - "Time Tracking App — feature plan: Faza 14.5 toast + widoczność hasła"
Cohesion: 0.09
Nodes (21): Auth — `login-form.tsx`, Checklist jakości planu, Day feed, FAZA 1 — Sonner / Toaster + kanon toastów, FAZA 2 — Create katalogu: toast + pauza, FAZA 3 — Widoczność hasła, Katalog — tylko delete / `listError`, KROK 1 — Dependencja `sonner` + `ui/sonner` + montaż w root layout (+13 more)

### Community 93 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, start, test, test:cov, test:watch

### Community 94 - "Time Tracking App — feature plan: Faza 20.6 ręczne interwały dnia na `/home`"
Cohesion: 0.05
Nodes (40): FAZA 1 — Sheets: update-row / delete-row + ukryte Tracking.id, FAZA 2 — API + BFF: manual create + delete Interval, FAZA 3 — UI `/home`: Dodaj + Usuń + spójność stats/SSE, KROK 1 — API: `POST /tracking/manual`, KROK 1 — Modal Dodaj + obsługa `remove` w feedzie, KROK 1 — Shared: typy portu + kolejki/payloady + day-feed `remove`, KROK 2 — Adaptery mock/Google: szablon + update/delete wiersza, KROK 2 — API: `DELETE /intervals/:intervalId` (+32 more)

### Community 95 - "Time Tracking App — feature plan: Faza 4 Frontend / UX"
Cohesion: 0.17
Nodes (11): FAZA 2 — `/home`: licznik segmentowy + błędy sesji, FAZA 5 — Audit BFF + domknięcie `features/`, KROK 1 — `features/tracking`, KROK 1 — Sprzątanie i weryfikacja granic, Meta, Propozycja commit message, Propozycja commit message, Time Tracking App — feature plan: Faza 4 Frontend / UX (+3 more)

### Community 97 - "Faza 1 — Fundament monorepo i kontraktów"
Cohesion: 0.29
Nodes (7): Faza 1 — Fundament monorepo i kontraktów, Krok 1.1 — Układ katalogów i pakietów pod docelowy kształt, Krok 1.2 — Brandowane ID encji, Krok 1.3 — Reguły sesji / przejść w shared + gotowość pod API, Krok 1.4 — Persistence: intervale, jedna aktywna sesja, flagi sync, Krok 1.5 — Kontrakt I/O: envelope, joby Sheets, port (mock OK), Krok 1.6 — Fundament DX: config, logowanie, metryki

### Community 98 - "KROK 2 — App shell + trasy produktowe (stuby) + redirect `/tracking`"
Cohesion: 0.20
Nodes (10): `app-shell.tsx` (nowy — szkielet; klasy dopasuj 1:1 do pozostałego mockupa), FAZA 1 — Shell, design system, dark mode, KROK 1 — Fonty, tokeny, theme, shadcn primitives, KROK 2 — App shell + trasy produktowe (stuby) + redirect `/tracking`, `layout.tsx` (fragment `teraz` → `zamień na`), Propozycja commit message, Stub `(app)/employers/page.tsx` (przykład), `theme-script.tsx` (nowy, kompletny) (+2 more)

### Community 99 - "Faza 2 — Rdzeń API produktu (auth, tracking, CRUD, odczyty)"
Cohesion: 0.33
Nodes (6): Faza 2 — Rdzeń API produktu (auth, tracking, CRUD, odczyty), Krok 2.1 — Auth UI: login / refresh / logout, Krok 2.2 — Dual auth: cookie UI + Bearer API key, Krok 2.3 — Tracking: lifecycle i 403 drugiej sesji, Krok 2.4 — GET /intervals: filtry + paginacja, Krok 2.5 — CRUD employers / projects + enqueue arkusza

### Community 100 - "Faza 4 — Frontend / UX pierwszej kompletnej wersji"
Cohesion: 0.33
Nodes (6): Faza 4 — Frontend / UX pierwszej kompletnej wersji, Krok 4.1 — Shell, layout, design system, dark mode, Krok 4.2 — /home: licznik segmentowy + błędy sesji, Krok 4.3 — /employers i /projects, Krok 4.4 — /summary: filtry + paginacja, Krok 4.5 — BFF cienki; kod w features/

### Community 101 - "KROK 2 — Env + endpointy `/auth/google*` + cookies `tt_*`"
Cohesion: 0.05
Nodes (39): Biblioteki, Biblioteki / API, DoD (krok), DoD (krok), DoD (krok), DoD (krok), DoD (krok), FAZA 1 — Google login UI + sesja + conditional Sheets (+31 more)

### Community 102 - "KROK 1 — `docs/mockups/main/`: auth × a/b/c"
Cohesion: 0.25
Nodes (8): `docs/mockups/main/a/index.html`, `docs/mockups/main/a/style.css`, `docs/mockups/main/b/index.html`, `docs/mockups/main/b/style.css`, `docs/mockups/main/c/index.html`, `docs/mockups/main/c/style.css`, FAZA 0 — Trzy propozycje layoutu (HTML/CSS), KROK 1 — `docs/mockups/main/`: auth × a/b/c

### Community 103 - "[locale]/layout.tsx"
Cohesion: 0.23
Nodes (12): inter, LocaleLayout(), spaceGrotesk, viewport, readCookieRaw(), readDomTheme(), ThemeMenuSwitch(), applyTheme() (+4 more)

### Community 104 - "Time Tracking App — feature plan: Faza 19 document title `(app)`"
Cohesion: 0.15
Nodes (12): FAZA 1 — Document title widoków `(app)`, KROK 1 — Title template w layout `(app)`, KROK 2 — `metadata.title` per page (wyjątek `/home` + pięć tras PL), Meta, Propozycja commit message, Refaktor — `(app)/layout.tsx`, Refaktor — `/home` (absolute), Refaktor — pięć tras z segmentem tytułu (+4 more)

### Community 105 - "Time Tracking App — feature plan: Faza 6 Create katalogu w modalu"
Cohesion: 0.17
Nodes (11): FAZA 1 — Create katalogu w modalu, KROK 1 — Modal create na `/employers` i `/projects`, KROK 2 — Spójność z design systemem, Meta, Propozycja commit message, Refaktor — `employers-panel.tsx`, Refaktor — `projects-panel.tsx`, Time Tracking App — feature plan: Faza 6 Create katalogu w modalu (+3 more)

### Community 106 - "FAZA 4 — BFF intervals + `/summary`"
Cohesion: 0.50
Nodes (4): FAZA 4 — BFF intervals + `/summary`, KROK 1 — BFF `GET /api/intervals`, KROK 2 — `features/summary`, Propozycja commit message

### Community 107 - "FAZA 3 — `/employers` i `/projects`"
Cohesion: 0.67
Nodes (3): FAZA 3 — `/employers` i `/projects`, KROK 1 — `features/catalog`, Propozycja commit message

### Community 108 - "plans.js"
Cohesion: 0.05
Nodes (16): assert, failJobs(), failJobsById(), failJobsByTimeout(), getArchivedJobById(), getJobById(), getJobByTableQueueId(), getQueueByName() (+8 more)

### Community 110 - "aggregate-stats.ts"
Cohesion: 0.07
Nodes (41): aggregateStats(), calendarFrom(), clipRows(), comparisonFrom(), dayHoursFrom(), dayShapeFrom(), durationMs(), employerBucket() (+33 more)

### Community 111 - "helpers.ts"
Cohesion: 0.19
Nodes (7): E2E_USER, expandDailyStats(), expandDayFeed(), loginAsDemo(), stopIfActive(), COOKIE_BASE, @playwright/test

### Community 112 - "Faza 3 — Prawdziwe Google Sheets end-to-end"
Cohesion: 0.40
Nodes (5): Faza 3 — Prawdziwe Google Sheets end-to-end, Krok 3.1 — OAuth Sheets (oddzielony od auth UI), Krok 3.2 — Adapter Google za SheetsPort; mock|google, Krok 3.3 — Sync wiersza, create/delete arkusza ze szablonem, Krok 3.4 — Retry + sweeper; fail-soft względem stopu

### Community 113 - "E2E (Playwright)"
Cohesion: 0.40
Nodes (4): E2E (Playwright), Uruchomienie, Wymagania, Zakres v1

### Community 114 - "Faza 5 — Jakość i domknięcie pierwszej kompletnej wersji"
Cohesion: 0.40
Nodes (5): Faza 5 — Jakość i domknięcie pierwszej kompletnej wersji, Krok 5.1 — Utrzymanie / rozszerzenie unit + integracji, Krok 5.2 — E2E Playwright: login → tracking → summary, Krok 5.3 — Compose: docker-compose.dev.yml vs docker-compose.yml, Krok 5.4 — Weryfikacja kryteriów sukcesu pierwszej kompletnej wersji

### Community 115 - "Kryteria sukcesu v1 — dowody"
Cohesion: 0.50
Nodes (3): Komendy bramki jakości (lokalnie / CI bez Google), Kryteria sukcesu v1 — dowody, Poza zakresem (świadomie — nie rozszerzać)

### Community 116 - "Faza 12 — Multi-user: rejestracja bez limitu + izolacja per `userId`"
Cohesion: 0.50
Nodes (4): Faza 12 — Multi-user: rejestracja bez limitu + izolacja per `userId`, Krok 12.1 — API register bez limitu 1, Krok 12.2 — Izolacja list i mutacji per `userId`, Krok 12.3 — UI bez „tylko pierwsze konto”

### Community 117 - "Faza 13 — Credentials Sheets: `User.googleRefreshToken` zamiast `.env.google`"
Cohesion: 0.50
Nodes (4): Faza 13 — Credentials Sheets: `User.googleRefreshToken` zamiast `.env.google`, Krok 13.1 — Persistence: kolumna `googleRefreshToken`, Krok 13.2 — OAuth callback → zapis na User, Krok 13.3 — Worker: resolve właściciela + odczyt tokena

### Community 118 - "KROK 1 — API + BFF: `GET /auth/me` → login w layoutcie"
Cohesion: 0.08
Nodes (25): Biblioteki, Biblioteki, Biblioteki / API, Checklist jakości (sesja create-feature), DoD kroku, DoD kroku, DoD kroku, FAZA 1 — Shell: logo + menu użytkownika (+ `/auth/me`) (+17 more)

### Community 119 - "Faza 7 — Rejestracja użytkowników (production)"
Cohesion: 0.50
Nodes (4): Faza 7 — Rejestracja użytkowników (production), Krok 7.1 — API: `POST /auth/register`, Krok 7.2 — BFF: walidacja powtórzonego hasła + proxy, Krok 7.3 — Frontend: aktywacja formularza w production

### Community 120 - "Faza 8 — Lifecycle Sheet: archive + `/sheets`"
Cohesion: 0.50
Nodes (4): Faza 8 — Lifecycle Sheet: archive + `/sheets`, Krok 8.1 — Archive przy delete projektu, Krok 8.2 — Powierzchnia listy i statusów `/sheets`, Krok 8.3 — Delete z `/sheets` (active vs archived)

### Community 121 - "Faza 9 — Mutacje Tracking + sync wierszy Sheets + `/summary`"
Cohesion: 0.50
Nodes (4): Faza 9 — Mutacje Tracking + sync wierszy Sheets + `/summary`, Krok 9.1 — API mutacji Tracking, Krok 9.2 — Joby i port: update + delete wiersza, Krok 9.3 — UI edit/delete na `/summary`

### Community 122 - "PinoLogger"
Cohesion: 0.22
Nodes (4): AppModule, Module, PinoLogger, bootstrap()

### Community 123 - "Time Tracking App — feature plan: Faza 21 Task + edycja projektu + kolumna Sheets"
Cohesion: 0.04
Nodes (44): Brand `TaskId`, Checklista weryfikacji ręcznej (DoD FAZY 1), Create / update z `tasks[]`, E2E — dopisek do `project-crud-smoke.spec.ts`, FAZA 1.5 — Tytuł Spreadsheet po zmianie nazwy projektu, FAZA 1 — Edycja projektu (stan bieżący) + testy + weryfikacja ręczna, FAZA 2 — Task + tracking + Sheets (reszta Fazy 21 major), Google adapter (+36 more)

### Community 124 - "intervals.service.ts"
Cohesion: 0.08
Nodes (22): INTERVAL_PAGE_SIZES, IntervalPageSize, ListIntervalsQueryDto, IsIn, IsInt, IsISO8601, IsOptional, IsUUID (+14 more)

### Community 125 - "MockSheetsAdapter"
Cohesion: 0.12
Nodes (8): MockSheetsAdapter, Injectable, createSheetsAdapter(), logger, ENC_KEY, OWNER_CIPHER, ENC_KEY, OWNER_CIPHER

### Community 126 - "terminus.stub.ts"
Cohesion: 0.20
Nodes (7): Get, HealthCheck(), HealthCheckService, PrismaHealthIndicator, TerminusModule, Injectable, Module

### Community 127 - "delay"
Cohesion: 0.15
Nodes (9): { delay }, EventEmitter, events, plans, resolveWithinSeconds(), delay(), { delay }, Worker (+1 more)

### Community 128 - "google-refresh-token.ts"
Cohesion: 0.42
Nodes (6): ALGORITHM, decryptGoogleRefreshToken(), encryptGoogleRefreshToken(), ENV_GOOGLE_TOKEN_ENCRYPTION_KEY, resolveEncryptionKey(), KEY

### Community 129 - "api-fetch.ts"
Cohesion: 0.20
Nodes (20): isInLocalDay(), localDayBounds(), DayFeedClientEvent, DayFeedListItem, DayFeedRemoveEvent, DayFeedUpsertEvent, loadDaySnapshot(), isIntervalType() (+12 more)

### Community 130 - "WorkerEnv"
Cohesion: 0.29
Nodes (6): IsIn, IsNotEmpty, IsOptional, IsString, validateWorkerEnv(), WorkerEnv

### Community 131 - "sheets.service.ts"
Cohesion: 0.06
Nodes (28): ListSheetsQueryDto, SHEET_PAGE_SIZES, SheetPageSize, IsIn, IsInt, IsOptional, Min, Type (+20 more)

### Community 132 - "FAZA 1 — Modal „Zadania” + create UX (major Faza 24)"
Cohesion: 0.11
Nodes (17): 1) `openEdit` — bez ładowania tasków do formularza metadanych, 2) `submitProject` — create: ciche odrzucenie pustych; edit: bez `tasks`, 3) Sekcja zadań — tylko create; scroll; Enter; bez `required` HTML, FAZA 1 — Modal „Zadania” + create UX (major Faza 24), KROK 1 — Create `/projects`: przewijanie, Enter, pusty wiersz, KROK 2 — Dialog „Zadania” + trigger z licznikiem (major 24.2 + 24.3), KROK 3 — Regresja E2E Playwright (major 24.4), Meta (+9 more)

### Community 133 - "KROK 1 — API: moduł `statistics` + `GET /statistics/day`"
Cohesion: 0.08
Nodes (25): FAZA 1 — Statystyki dzienne na `/home`, KROK 1 — API: moduł `statistics` + `GET /statistics/day`, KROK 2 — BFF: cienkie proxy odczytu dziennego, KROK 3 — UI `/home`: zwijany blok + ukrycie pustej doby + refetch po SSE, Meta, Nowy plik — `apps/api/src/statistics/dto/day-statistics-query.dto.ts`, Nowy plik — `apps/api/src/statistics/statistics.controller.ts`, Nowy plik — `apps/api/src/statistics/statistics.module.ts` (+17 more)

### Community 134 - "DeleteSpreadsheetHandler"
Cohesion: 0.20
Nodes (5): DeleteSpreadsheetHandler, ENC_KEY, OWNER_CIPHER, Inject, Injectable

### Community 135 - "shared/src/index.ts"
Cohesion: 0.06
Nodes (65): DayFeedEvent, DayFeedInterval, EmployerForPresentation, employerPresentationLabel(), SELF_EMPLOYER_PRESENTATION_LABEL, SYSTEM_SELF_EMPLOYER_NAME, ApiKeyId, asApiKeyId() (+57 more)

### Community 136 - "Faza 14 — Polityka hasła przy rejestracji"
Cohesion: 0.50
Nodes (4): Faza 14 — Polityka hasła przy rejestracji, Krok 14.1 — API: walidacja hasła na `POST /auth/register`, Krok 14.2 — BFF/UI: lustrzana walidacja / komunikaty na formularzu register, Krok 14.3 — Login: brak walidacji złożoności + regresja

### Community 137 - "frontend/package.json"
Cohesion: 0.12
Nodes (16): @time-tracking/shared, @types/node, typescript, name, private, version, @base-ui/react, class-variance-authority (+8 more)

### Community 138 - "Faza 16 — Shell: klikalne logo + menu użytkownika"
Cohesion: 0.40
Nodes (5): Faza 16 — Shell: klikalne logo + menu użytkownika, Krok 16.1 — API + BFF: `GET /auth/me`, Krok 16.2 — Logo na widokach app (reguła `/home`), Krok 16.3 — Trigger + dropdown menu użytkownika, Krok 16.4 — Przeniesienie Sheets / Wyloguj; Klucze API disabled

### Community 139 - "api.ts"
Cohesion: 0.13
Nodes (17): GET(), redirectRelative(), GET(), dynamic, GET(), runtime, ExportQuery, GET() (+9 more)

### Community 140 - "parse-day-statistics.ts"
Cohesion: 0.24
Nodes (10): isIntervalType(), isRecord(), parseDayStatistics(), isRecord(), parseSummaryStatistics(), asProjectId(), IntervalType, DayStatisticsProject (+2 more)

### Community 141 - "tracking-panel.tsx"
Cohesion: 0.08
Nodes (41): HomePage(), Collapse(), ClosedSpineItem(), formatClock(), OpenSpineItem(), SpineEntry, subtitleParts(), DayFeedOpenSegment (+33 more)

### Community 142 - "api-keys.service.ts"
Cohesion: 0.07
Nodes (31): API_KEY_HASHER_LOG_N, API_KEY_HASHER_P, API_KEY_HASHER_R, apiKeyHasherPolicy, createApiKeyHasher(), toCompactKeyHash(), toEncodedKeyHash(), generateApiKeyPlaintext() (+23 more)

### Community 143 - "Faza 14.5 — Toast UI + widoczność hasła (frontend)"
Cohesion: 0.50
Nodes (4): Faza 14.5 — Toast UI + widoczność hasła (frontend), Krok 14.5.1 — Sonner / `Toaster` + kanon wywołań toast, Krok 14.5.2 — Create katalogu: toast + rytm pauzy (F-8), Krok 14.5.3 — Auth: przełącznik widoczności hasła

### Community 144 - "Faza 15 — Google login UI + sesja + conditional Sheets"
Cohesion: 0.33
Nodes (6): Faza 15 — Google login UI + sesja + conditional Sheets, Krok 15.1 — Endpointy `/auth/google*` (production-only) + cookies, Krok 15.2 — Persistence: `passwordHash` nullable + upsert/find po e-mailu, Krok 15.3 — Conditional Sheets: consent przy Google login vs Connect Sheets, Krok 15.4 — UI `/` production: CTA Google + fallback formularz, Krok 15.5 — Non-production: brak regresji seed / login hasłem

### Community 145 - "Faza 20 — Motyw w menu użytkownika + wyrównanie dropdown"
Cohesion: 0.40
Nodes (5): Faza 20 — Motyw w menu użytkownika + wyrównanie dropdown, Krok 20.1 — Switch motywu w dropdownie (semantyka off/on + etykieta), Krok 20.2 — Usunięcie osobnego toggle motywu z top bara, Krok 20.3 — Wyrównanie pozycji menu do prawej krawędzi panelu, Krok 20.4 — Brak regresji Klucze API / Sheets / Wyloguj

### Community 146 - "types.d.ts"
Cohesion: 0.06
Nodes (34): ConnectionOptions, ConstructorOptions, DatabaseOptions, ExpirationOptions, FetchOptions, InsertOptions, Job, JobFetchOptions (+26 more)

### Community 147 - "KROK 3 — HTTP + BFF `/api-keys` (cookie-only)"
Cohesion: 0.05
Nodes (38): 6a — nginx (szablon w repo), 6b — kolekcja Postman (root + gitignore), FAZA 1 — Klucze API per użytkownik (major Faza 26), Integracja — Bearer per-user, Integracja — dopiski F-2a (po KROK 4 Bearer też), KROK 1 — Brand `ApiKeyId` + model / migracja `ApiKeys`, KROK 2 — `PasswordHasher`: osobna polityka parametrów dla kluczy, KROK 3 — HTTP + BFF `/api-keys` (cookie-only) (+30 more)

### Community 148 - "cookies.ts"
Cohesion: 0.18
Nodes (16): GET(), redirectRelative(), GET(), redirectHomeAfterClear(), redirectRelative(), safeNextPath(), AppLayout(), Page() (+8 more)

### Community 149 - "Faza 17 — Create projektu: opcjonalne `githubUrl`"
Cohesion: 0.50
Nodes (4): Faza 17 — Create projektu: opcjonalne `githubUrl`, Krok 17.1 — UI modal: pole `githubUrl` + submit gdy niepuste, Krok 17.2 — Typy katalogu / BFF Zod lustrzane względem API, Krok 17.3 — Brak regresji create bez URL / z samym `stack`

### Community 150 - "stats-slice.ts"
Cohesion: 0.18
Nodes (25): rangeFromPreset(), rangeFromYmd(), ClippedSpan, clipSpan(), nextWarsawDayStart(), nextWarsawHourStart(), overlapsRange(), previousWarsawPeriodBounds() (+17 more)

### Community 151 - "CurrentUser"
Cohesion: 0.07
Nodes (30): CurrentUser, mapTaskItems(), ProjectsController, Body, Controller, Delete, Get, HttpCode (+22 more)

### Community 152 - "Faza 25 — Paginacja listy arkuszy (`/sheets`)"
Cohesion: 0.40
Nodes (5): Faza 25 — Paginacja listy arkuszy (`/sheets`), Krok 25.1 — API `GET /sheets` dual-mode, Krok 25.2 — BFF forwarding query sheets, Krok 25.3 — UI `/sheets`: select `pageSize` + strony, Krok 25.4 — Regresja lista/delete sheets

### Community 153 - "Faza 18 — Create projektu: opcjonalny pracodawca + projekt własny (`self`)"
Cohesion: 0.40
Nodes (5): Faza 18 — Create projektu: opcjonalny pracodawca + projekt własny (`self`), Krok 18.1 — Persistence: nullable `employerId` + systemowy `self`, Krok 18.2 — API / BFF create: opcjonalny employer + flaga `self`, Krok 18.3 — UI create: switch, „bez pracodawcy”, etykieta „projekt własny”, Krok 18.4 — Sheets: prezentacja nazwy pracodawcy

### Community 154 - "Time Tracking App — feature plan: Faza 20 motyw w menu + wyrównanie dropdown"
Cohesion: 0.17
Nodes (11): FAZA 1 — Motyw w menu użytkownika + wyrównanie dropdown, KROK 1 — Switch motywu w dropdown + usunięcie ThemeToggle z top bara + alignment prawej, KROK 2 — Brak regresji: Klucze API / Sheets / Wyloguj + persystencja, Meta, Nowy plik — `theme-menu-switch.tsx` (kompletny), Propozycja commit message, Refaktor — `app-shell.tsx`, Time Tracking App — feature plan: Faza 20 motyw w menu + wyrównanie dropdown (+3 more)

### Community 155 - "Faza 20.7 — Usuń Interval z tabeli `/summary`"
Cohesion: 0.50
Nodes (4): Faza 20.7 — Usuń Interval z tabeli `/summary`, Krok 20.7.1 — UI `/summary`: Usuń + modal (tylko zamknięte), Krok 20.7.2 — Po sukcesie: refresh listy + refetch Statystyk, Krok 20.7.3 — Brak regresji `/home` / timer / Statystyki

### Community 156 - "Faza 21 — Task + edycja projektu + kolumna Task w Sheets"
Cohesion: 0.29
Nodes (7): Faza 21 — Task + edycja projektu + kolumna Task w Sheets, Krok 21.1 — Persistence: Task + soft delete + `taskId` na Interval, Krok 21.2 — API / BFF: start z `taskId`, resume z dziedziczeniem, nested taski, PATCH pełny, Krok 21.3 — UI `/projects`: Edytuj + taski w modalu, Krok 21.4 — UI `/home`: opcjonalny select aktywnych tasków przy starcie, Krok 21.5 — Sheets: szablon + append/update z kolumną Task (nazwa), Krok 21.6 — Sheets: tytuł Spreadsheet przy zmianie nazwy projektu

### Community 157 - "Faza 20.6 — Ręczne dodawanie / usuwanie interwałów dnia na `/home`"
Cohesion: 0.29
Nodes (7): Faza 20.6 — Ręczne dodawanie / usuwanie interwałów dnia na `/home`, Krok 20.6.1 — API: create zamkniętej sesji pracy + guardy + sync + day-feed, Krok 20.6.2 — API: delete Interval + reguła ostatni / przeliczenie + day-feed, Krok 20.6.3 — BFF: cienkie proxy + Zod, Krok 20.6.4 — UI `/home`: modal Dodaj, Krok 20.6.5 — UI `/home`: Usuń na wierszu + confirm, Krok 20.6.6 — Spójność stats / SSE / brak regresji timer i `/summary`

### Community 158 - "PrismaModule"
Cohesion: 0.40
Nodes (4): PRISMA, PrismaModule, Global, Module

### Community 159 - "SyncRowHandler"
Cohesion: 0.31
Nodes (5): SyncRowHandler, Inject, Injectable, SyncSweeper, Injectable

### Community 160 - "Time Tracking App — feature plan: Faza 29 (bramki sesji UI / anty-pętla)"
Cohesion: 0.11
Nodes (17): FAZA 1 — Bramki sesji UI / anty-pętla (major Faza 29), KROK 1 — Clear cookies + `refresh-redirect` przy fail (major 29.1), KROK 2 — Gate `/` i `(app)` wg tabeli docs/SPEC (major 29.2), KROK 3 — Regresja anty-pętli (major 29.3), Meta, Nowy plik — `clear-session/route.ts` (kompletny), Nowy plik — `session-gates.spec.ts` (kompletny), Nowy plik — `ui-session.ts` (kompletny) (+9 more)

### Community 161 - "KROK 3 — ConfigService w serwisach / kontrolerach api (major 28.2)"
Cohesion: 0.07
Nodes (27): FAZA 1 — ConfigService zamiast ad-hoc `process.env` (major Faza 28), Integracja Google login, KROK 1 — `ApiEnv` + `.env.example`: `QUEUE_DRIVER`, KROK 2 — OAuth state helpers: parametr `jwtSecret` (major 28.3), KROK 3 — ConfigService w serwisach / kontrolerach api (major 28.2), KROK 4 — Worker: `sheets-adapter.factory` + `useFactory` / `inject` (major 28.4), KROK 5 — Wyjątki zakresu / review (major 28.5), Meta (+19 more)

### Community 162 - "Faza 20.8 — Zapis nowego wiersza Sheets przez update (ukryta kolumna A)"
Cohesion: 0.50
Nodes (4): Faza 20.8 — Zapis nowego wiersza Sheets przez update (ukryta kolumna A), Krok 20.8.1 — Adapter Google: zapis nowego wiersza przez update na wyliczony indeks, Krok 20.8.2 — Testy unit adaptera (update + brak append; regresja shifta), Krok 20.8.3 — Spójność z `updateSessionRow` / `deleteSessionRow`

### Community 163 - "AuthService"
Cohesion: 0.09
Nodes (18): AuthController, Body, Controller, Get, HttpCode, Post, Query, Req (+10 more)

### Community 164 - "attorney.js"
Cohesion: 0.10
Nodes (31): cron-parser, applyArchiveConfig(), applyArchiveFailedConfig(), applyDeleteConfig(), applyExpirationConfig(), applyMaintenanceConfig(), applyMonitoringConfig(), applyPollingInterval() (+23 more)

### Community 165 - "UpdateRowHandler"
Cohesion: 0.33
Nodes (3): Inject, Injectable, UpdateRowHandler

### Community 166 - "devDependencies"
Cohesion: 0.25
Nodes (8): devDependencies, @playwright/test, tailwindcss, @tailwindcss/postcss, @types/node, @types/react, @types/react-dom, typescript

### Community 167 - "Time Tracking App — feature plan: Faza 20.8 Zapis nowego wiersza Sheets przez update"
Cohesion: 0.15
Nodes (12): FAZA 1 — Adapter Google: nowy wiersz przez values.update, KROK 1 — Refaktor `appendSessionRow`: odczyt końca A → `values.update`, KROK 2 — Spójność `updateSessionRow` / `deleteSessionRow` (brak szkodliwego append), KROK 3 — Testy unit adaptera (update + brak append; regresja shifta), Meta, Propozycja commit message, Refaktor — `GoogleSheetsAdapter.appendSessionRow`, Refaktor testów — `appendSessionRow` / fallback `updateSessionRow` (+4 more)

### Community 168 - "Faza 38 — `/summary`: filter-aware Statystyki + wyróżniki wierszy"
Cohesion: 0.50
Nodes (4): Faza 38 — `/summary`: filter-aware Statystyki + wyróżniki wierszy, Krok 38.1 — API / BFF: query filtrów na `GET /statistics/summary`, Krok 38.2 — UI `/summary`: Stats pod filtrami treściowymi, Krok 38.3 — UI `/summary`: separatory okresów + gradient projektu

### Community 169 - "throttler.stub.ts"
Cohesion: 0.29
Nodes (3): ThrottlerGuard, ThrottlerModule, Module

### Community 170 - ".constructor"
Cohesion: 0.13
Nodes (8): CreateSpreadsheetHandler, ENC_KEY, OWNER_CIPHER, Inject, Injectable, Inject, Injectable, UpdateSpreadsheetTitleHandler

### Community 171 - "CreateProjectDto"
Cohesion: 0.07
Nodes (30): CreateProjectDto, IsArray, IsBoolean, IsNotEmpty, IsOptional, IsString, IsUrl, IsUUID (+22 more)

### Community 172 - "FAZA 1 — Linia kontekstu z opcjonalnym taskiem (major Faza 23)"
Cohesion: 0.15
Nodes (12): Biblioteki / API, DoD (krok), FAZA 1 — Linia kontekstu z opcjonalnym taskiem (major Faza 23), KROK 1 — Rozszerzenie linii pod licznikiem w TrackingPanel, Meta, Propozycja commit message, Refaktor — `teraz` → `zamień na`, Testy (+4 more)

### Community 173 - "Faza 41 — Przebudowa `/stats` na pełny rdzeń analityczny"
Cohesion: 0.40
Nodes (5): Faza 41 — Przebudowa `/stats` na pełny rdzeń analityczny, Krok 41.1 — Kontrakt shared/API nowego payloadu i reguł cięcia, Krok 41.2 — BFF lustro `/api/statistics/stats` bez zmiany ścieżki, Krok 41.3 — UI `/stats`: pięć KPI i dziesięć bloków, brak starego układu, Krok 41.4 — Testy kontraktu, cięcia doby, `isSynced` i brak regresji `day` / `summary`

### Community 174 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, build, dev, lint, start, test:e2e

### Community 175 - "zod"
Cohesion: 0.10
Nodes (15): LoginBody, POST(), POST(), RegisterBody, GET(), SHEET_PAGE_SIZES, SheetsQuery, DayStatisticsQuery (+7 more)

### Community 176 - "DeleteRowHandler"
Cohesion: 0.40
Nodes (3): DeleteRowHandler, Inject, Injectable

### Community 177 - "index.js"
Cohesion: 0.14
Nodes (11): Attorney, Boss, Contractor, Db, { delay }, EventEmitter, events, Manager (+3 more)

### Community 179 - "Faza 22 — Statystyki na `/summary`"
Cohesion: 0.50
Nodes (4): Faza 22 — Statystyki na `/summary`, Krok 22.1 — API: `GET /statistics/summary`, Krok 22.2 — BFF: cienkie proxy odczytu summary, Krok 22.3 — UI `/summary`: zwijany blok „Statystyki”

### Community 180 - "apiFetch"
Cohesion: 0.08
Nodes (50): LoginForm(), onRegisterSubmit(), onSubmit(), ApiKeysDialog(), confirmDelete(), createKey(), deleteKey(), formatCreatedAt() (+42 more)

### Community 181 - "sheets-oauth.service.ts"
Cohesion: 0.16
Nodes (15): OAuthStatePayload, requireJwtSecret(), SHEETS_OAUTH_STATE_MAX_AGE_MS, signSheetsOAuthState(), verifySheetsOAuthState(), ENV_GOOGLE_CLIENT_ID, ENV_GOOGLE_CLIENT_SECRET, ENV_GOOGLE_REDIRECT_URI (+7 more)

### Community 182 - "Faza 31 — Design system + shell (rail, PageHead, menu) pod mockup 1"
Cohesion: 0.40
Nodes (5): Faza 31 — Design system + shell (rail, PageHead, menu) pod mockup 1, Krok 31.1 — Tokeny / theme mockup 1, Krok 31.2 — App shell: rail + brand, Krok 31.3 — PageHead wspólny + menu w railu, Krok 31.4 — Regresja nawigacji / shell

### Community 183 - "Time Tracking App — feature plan: Faza 27 (`keyHash` compact)"
Cohesion: 0.12
Nodes (15): FAZA 1 — `ApiKeys.keyHash` compact (major Faza 27), KROK 1 — Compact encode + zapis `keyHash`, KROK 2 — Verify Bearer + regresja + F-2a, Meta, Propozycja commit message, Refaktor — `api-key-hasher.ts` (plik cały → zamień na), Refaktor — `api-keys.service.ts` (create), Refaktor — `api-keys.service.ts` (pola + verify) (+7 more)

### Community 184 - "auth.service.ts"
Cohesion: 0.16
Nodes (11): CookieAuthGuard, hasBearer(), Injectable, ACCESS_COOKIE, AUTH_COOKIE_PATH, JWT_ACCESS_TTL, JWT_REFRESH_TTL, REFRESH_COOKIE (+3 more)

### Community 185 - "react"
Cohesion: 0.11
Nodes (21): nextConfig, withNextIntl, EMPTY_SHEETS, EMPTY_INTERVALS, PageHead(), PageHeadReadout, CatalogEmployer, CatalogProject (+13 more)

### Community 186 - "Faza 30 — Pływający box interwału (poza `/home`)"
Cohesion: 0.40
Nodes (5): Faza 30 — Pływający box interwału (poza `/home`), Krok 30.1 — Shell / montaż boxa (widoczność tras), Krok 30.2 — UI: stany otwarty / zminimalizowany + `sessionStorage`, Krok 30.3 — Sterowanie 1:1 z `/home`, Krok 30.4 — DoD obserwowalne / regresja

### Community 187 - "Faza 24 — Modal „Zadania” na `/projects` (rozdzielenie od Edytuj)"
Cohesion: 0.40
Nodes (5): Faza 24 — Modal „Zadania” na `/projects` (rozdzielenie od Edytuj), Krok 24.1 — UI create `/projects`: przewijanie, Enter, pusty wiersz, Krok 24.2 — Modal „Zadania” + zapis natychmiastowy, Krok 24.3 — Przycisk z licznikiem na wierszu listy, Krok 24.4 — Regresja E2E modalu „Zadania”

### Community 188 - "projects.service.ts"
Cohesion: 0.18
Nodes (10): activeTasksInclude, ProjectTaskInput, ProjectTaskView, ProjectWithRelations, createHarness(), EmployerRow, employerView(), ProjectRow (+2 more)

### Community 189 - "pg-boss/package.json"
Cohesion: 0.12
Nodes (16): luxon, mocha, nyc, standard, author, description, engines, node (+8 more)

### Community 190 - "app-shell.tsx"
Cohesion: 0.08
Nodes (16): AppShell(), logout(), onPointerDown(), setOpen(), NAV, persistRailOpen(), readRailOpenInitial(), LocaleMenuSwitch() (+8 more)

### Community 191 - "Faza 32 — `/home`: Ribbon, spine, connected controls, stats chart"
Cohesion: 0.40
Nodes (5): Faza 32 — `/home`: Ribbon, spine, connected controls, stats chart, Krok 32.1 — Connected controls + PageHead `/home`, Krok 32.2 — Ribbon (oś doby), Krok 32.3 — Spine feed + bar chart stats, Krok 32.4 — Spójność z boxem (Faza 30)

### Community 193 - "Faza 34 — `/summary` UX + `/sheets` tabela, meta DB, empty Google"
Cohesion: 0.40
Nodes (5): Faza 34 — `/summary` UX + `/sheets` tabela, meta DB, empty Google, Krok 34.1 — `/summary`: Wyczyść filtry + Skocz do strony, Krok 34.2 — API: `totalActive`, synced count, `hasSheetsCredential`, Krok 34.3 — UI `/sheets`: tabela + empty states + toast OAuth, Krok 34.4 — Regresja sheets / auth-me

### Community 194 - "Faza 20.5 — Statystyki dzienne na `/home`"
Cohesion: 0.50
Nodes (4): Faza 20.5 — Statystyki dzienne na `/home`, Krok 20.5.1 — API: moduł `statistics` + `GET /statistics/day`, Krok 20.5.2 — BFF: cienkie proxy odczytu dziennego, Krok 20.5.3 — UI `/home`: zwijany blok + ukrycie pustej doby + refetch po SSE

### Community 195 - "Contractor"
Cohesion: 0.24
Nodes (4): assert, Contractor, migrationStore, plans

### Community 196 - "Faza 33 — Katalog: `Employer.note` + prezentacja stack/GitHub (+ API/BFF)"
Cohesion: 0.50
Nodes (4): Faza 33 — Katalog: `Employer.note` + prezentacja stack/GitHub (+ API/BFF), Krok 33.1 — Migracja + model `note`, Krok 33.2 — API / BFF employers `note`, Krok 33.3 — UI `/employers` + lista `/projects`

### Community 197 - "SheetsPage"
Cohesion: 0.67
Nodes (3): asSheetsList(), parseHasSheetsCredential(), SheetsPage()

### Community 198 - "create"
Cohesion: 0.12
Nodes (16): advisoryLock(), create(), createColumnArchiveArchivedOn(), createEnumJobState(), createIndexArchiveArchivedOn(), createPrimaryKeyArchive(), createSchema(), createTableArchive() (+8 more)

### Community 199 - "day-ribbon.tsx"
Cohesion: 0.30
Nodes (13): dash(), DayRibbon(), formatClock(), resolveDetails(), RibbonDetails, clampPos(), formatHm(), minutesOfDay() (+5 more)

### Community 200 - "Faza 26 — Klucze API per użytkownik"
Cohesion: 0.33
Nodes (6): Faza 26 — Klucze API per użytkownik, Krok 26.1 — Model / migracja `ApiKeys`, Krok 26.2 — HTTP + BFF `/api-keys`, Krok 26.3 — Guard Bearer: lookup hasha → `userId`; usunięcie env API key, Krok 26.4 — Hash kluczy: `PasswordHasher` z osobną polityką, Krok 26.5 — UI: aktywne „Klucze API” + modal

### Community 201 - "createQueueFunction"
Cohesion: 0.20
Nodes (10): createIndexJobFetch(), createIndexJobPolicyShort(), createIndexJobPolicySingleton(), createIndexJobPolicyStately(), createIndexJobThrottle(), createPrimaryKeyJob(), createQueueForeignKeyJob(), createQueueForeignKeyJobDeadLetter() (+2 more)

### Community 203 - "Db"
Cohesion: 0.25
Nodes (4): pg, Db, EventEmitter, pg

### Community 204 - "Faza 28 — ConfigService zamiast ad-hoc `process.env` (api / worker)"
Cohesion: 0.33
Nodes (6): Faza 28 — ConfigService zamiast ad-hoc `process.env` (api / worker), Krok 28.1 — `ApiEnv` + `.env.example`: `QUEUE_DRIVER`, Krok 28.2 — ConfigService w serwisach / kontrolerach api, Krok 28.3 — OAuth state helpers: wariant A (`jwtSecret`), Krok 28.4 — Worker: `sheets-adapter.factory` + `useFactory` / `inject`, Krok 28.5 — Wyjątki zakresu

### Community 205 - "Faza 29 — Bramki sesji UI / anty-pętla redirectów (BFF)"
Cohesion: 0.50
Nodes (4): Faza 29 — Bramki sesji UI / anty-pętla redirectów (BFF), Krok 29.1 — BFF: clear + `refresh-redirect` przy samym `tt_refresh`, Krok 29.2 — Gate `/` i `(app)` zgodnie z docs/SPEC, Krok 29.3 — Regresja testowa anty-pętli

### Community 207 - "date-picker.tsx"
Cohesion: 0.15
Nodes (20): buildMonthCells(), DatePicker(), selectDay(), formatDisplay(), monthLabel(), parseIsoDate(), sameDay(), toIsoDate() (+12 more)

### Community 208 - "Faza 36 — i18n frontendu (PL / EN, next-intl)"
Cohesion: 0.40
Nodes (5): Faza 36 — i18n frontendu (PL / EN, next-intl), Krok 36.1 — Katalog locale + wiring next-intl, Krok 36.2 — Migracja copy UI do katalogu, Krok 36.3 — Switcher języka w menu użytkownika, Krok 36.4 — Mapowanie envelope `code` → i18n

### Community 209 - "migrationStore.js"
Cohesion: 0.57
Nodes (7): assert, flatten(), getAll(), migrate(), next(), plans, rollback()

### Community 210 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, cover, db:construct, db:migrate, readme, test, tsc

### Community 211 - "tracking.service.spec.ts"
Cohesion: 0.20
Nodes (9): createHarness(), dayFrom, dayTo, IntervalRow, manualStarted, manualStopped, projectId, TrackingRow (+1 more)

### Community 212 - "http-exception.filter.ts"
Cohesion: 0.11
Nodes (12): AppModule, Module, ErrorEnvelope, isErrorEnvelope(), HttpEnvelopeFilter, normalizeMessage(), toEnvelope(), PinoLogger (+4 more)

### Community 213 - "devDependencies"
Cohesion: 0.33
Nodes (6): devDependencies, luxon, mocha, nyc, standard, @types/node

### Community 214 - "mocha"
Cohesion: 0.33
Nodes (6): mocha, bail, parallel, require, slow, timeout

### Community 215 - "pg-boss/README.md"
Cohesion: 0.33
Nodes (5): Contributing, Documentation, Installation, Requirements, Summary <!-- {docsify-ignore-all} -->

### Community 216 - "nyc"
Cohesion: 0.40
Nodes (5): nyc, include, instrument, reporter, sourceMap

### Community 217 - "dependencies"
Cohesion: 0.50
Nodes (4): dependencies, cron-parser, pg, serialize-error

### Community 220 - "Faza 40 — Widok `/stats` i `GET /statistics/stats`"
Cohesion: 0.40
Nodes (5): Faza 40 — Widok `/stats` i `GET /statistics/stats`, Krok 40.1 — Kontrakt shared + `GET /statistics/stats`, Krok 40.2 — BFF proxy `/api/statistics/stats`, Krok 40.3 — Trasa `/stats`, rail, i18n etykiet, read-only UI, Krok 40.4 — Testy integracyjne + smoke

### Community 221 - "DayFeedHub"
Cohesion: 0.22
Nodes (6): BusItem, DayFeedHub, userA, userB, Injectable, TrackingWithIntervals

### Community 223 - "api.integration.spec.ts"
Cohesion: 0.28
Nodes (6): cookieJarFromResponse(), hasCookie(), IntervalItemBody, IntervalsBody, login(), SessionBody

### Community 224 - "parse-stats-statistics.ts"
Cohesion: 0.22
Nodes (27): FOCUS_KEYS, isFocusKey(), isHour(), isNum(), isRecord(), isShare(), parseCalendar(), parseComparison() (+19 more)

### Community 225 - "CreateEmployerDto"
Cohesion: 0.25
Nodes (7): CreateEmployerDto, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength, ValidateIf

### Community 226 - "export-panel.tsx"
Cohesion: 0.16
Nodes (11): SelectContent(), SelectItem(), SelectTrigger(), SelectValue(), asFilterValue(), buildQuery(), downloadFileName(), ExportPanel() (+3 more)

### Community 227 - "SheetsOauthService"
Cohesion: 0.20
Nodes (9): SheetsOauthController, Controller, Get, Query, Req, Res, UseGuards, SheetsOauthService (+1 more)

### Community 229 - "Faza 6 — Create katalogu w modalu (`/employers`, `/projects`)"
Cohesion: 0.67
Nodes (3): Faza 6 — Create katalogu w modalu (`/employers`, `/projects`), Krok 6.1 — Modal create na `/employers` i `/projects`, Krok 6.2 — Spójność z design systemem

### Community 230 - "queue.service.ts"
Cohesion: 0.25
Nodes (4): QueueModule, Global, Module, MemoryJob

### Community 231 - "meetsRegisterPasswordPolicy"
Cohesion: 0.57
Nodes (4): meetsRegisterPasswordPolicy(), REGISTER_PASSWORD_MAX_LENGTH, REGISTER_PASSWORD_MIN_LENGTH, REGISTER_PASSWORD_SPECIALS

### Community 233 - "Faza 43 — Sekcja „Statystyki ogólne” na `/stats`"
Cohesion: 0.40
Nodes (5): Faza 43 — Sekcja „Statystyki ogólne” na `/stats`, Krok 43.1 — Kontrakt shared + rozszerzenie `GET /statistics/stats`, Krok 43.2 — BFF lustro `/api/statistics/stats` bez zmiany ścieżki, Krok 43.3 — UI `/stats`: cztery sekcje, wykresy ogólne, i18n etykiet, empty i accordion, Krok 43.4 — Integracja payloadu + brak regresji `day` / `summary`

### Community 234 - "DayFeedController"
Cohesion: 0.29
Nodes (4): DayFeedController, Controller, UseGuards, Sse

### Community 235 - "Faza 42 — Zwijane sekcje wykresów na `/stats`"
Cohesion: 0.40
Nodes (5): Faza 42 — Zwijane sekcje wykresów na `/stats`, Krok 42.1 — UI zwijanych sekcji `/stats`, Krok 42.2 — i18n etykiet sekcji, Krok 42.3 — Brak zmian kontraktu `GET /statistics/stats`, Krok 42.4 — Smoke i regresja bez nowego obowiązku E2E

### Community 236 - "repository"
Cohesion: 0.67
Nodes (3): repository, type, url

### Community 238 - "projects/[id]/route.ts"
Cohesion: 0.33
Nodes (5): DELETE(), PATCH(), ProjectTaskItem, RouteContext, UpdateProjectBody

### Community 239 - "manager.js"
Cohesion: 0.17
Nodes (11): serialize-error, Attorney, { delay }, EventEmitter, events, INTERNAL_QUEUES, plans, { QUEUES: TIMEKEEPER_QUEUES } (+3 more)

### Community 240 - "RegisterDto"
Cohesion: 0.50
Nodes (4): IsRegisterPassword(), RegisterDto, IsString, IsEmail

### Community 242 - "ApiEnv"
Cohesion: 0.40
Nodes (5): ApiEnv, IsNotEmpty, IsOptional, IsString, IsBooleanString

### Community 243 - "ExportService"
Cohesion: 0.12
Nodes (12): ExportQueryDto, IsISO8601, IsOptional, IsUUID, ExportController, Controller, Get, Query (+4 more)

### Community 244 - "auth-register.integration.spec.ts"
Cohesion: 0.38
Nodes (3): registerProduction(), wipeAndSeedOwner(), wipeUsersSubtree()

### Community 245 - "Faza 44 — Drill-down dnia na „Kiedy pracuję” (`/stats`)"
Cohesion: 0.40
Nodes (5): Faza 44 — Drill-down dnia na „Kiedy pracuję” (`/stats`), Krok 44.1 — Kontrakt shared + rozszerzenie `GET /statistics/stats` o godziny dni, Krok 44.2 — BFF lustro `/api/statistics/stats` bez zmiany ścieżki, Krok 44.3 — UI `/stats`: klik dni z pracą, dwa wiersze dnia, powrót, filtry, i18n, Krok 44.4 — Integracja payloadu + brak regresji `day` / `summary`

### Community 247 - "IntervalsController"
Cohesion: 0.25
Nodes (6): IntervalsController, Controller, Delete, HttpCode, Param, UseGuards

### Community 248 - "intervals/route.ts"
Cohesion: 0.50
Nodes (3): GET(), INTERVAL_PAGE_SIZES, IntervalsQuery

### Community 250 - "Faza 11 — Eksport `.xlsx` (`/export`)"
Cohesion: 0.67
Nodes (3): Faza 11 — Eksport `.xlsx` (`/export`), Krok 11.1 — Endpoint eksportu `.xlsx`, Krok 11.2 — UI `/export`

### Community 251 - "Faza 19 — Document title widoków `(app)`"
Cohesion: 0.67
Nodes (3): Faza 19 — Document title widoków `(app)`, Krok 19.1 — Baza / segment metadata pod tytuły produktowe, Krok 19.2 — Tytuły per page (wyjątek `/home` + pięć tras PL)

### Community 252 - "Faza 27 — `ApiKeys.keyHash` bez polityki scrypt w DB"
Cohesion: 0.67
Nodes (3): Faza 27 — `ApiKeys.keyHash` bez polityki scrypt w DB, Krok 27.1 — Persist: `keyHash` jako materiał compact, Krok 27.2 — Verify / regresja Bearer + F-2a

### Community 253 - "Faza 45 — Kontrast kolorów etykiet i serii wykresów `/stats`"
Cohesion: 0.67
Nodes (3): Faza 45 — Kontrast kolorów etykiet i serii wykresów `/stats`, Krok 45.1 — UI `/stats`: kolory znacznika, etykiety i serii, Krok 45.2 — Smoke / obserwacja `/stats`: serie rozróżnialne

### Community 326 - "Faza 37 — `/home` UX: Łącznie, paski work/pause, paginacja; mobile Usuń na `/summary`"
Cohesion: 0.50
Nodes (4): Faza 37 — `/home` UX: Łącznie, paski work/pause, paginacja; mobile Usuń na `/summary`, Krok 37.1 — API / shared: rozszerzenie `GET /statistics/day`, Krok 37.2 — UI `/home`: Łącznie, paski, paginacja, alignment mobile, Krok 37.3 — UI `/summary` mobile: Usuń do prawej

## Knowledge Gaps
- **1646 isolated node(s):** `$schema`, `collection`, `sourceRoot`, `deleteOutDir`, `name` (+1641 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 2162 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **21 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `summary-panel.tsx`, `api-fetch.ts`, `export-panel.tsx`, `stats-charts.tsx`, `[locale]/layout.tsx`, `day-ribbon.tsx`, `frontend/package.json`, `stats-panel.tsx`, `tracking-panel.tsx`, `date-picker.tsx`, `app-shell.tsx`, `projects-panel.tsx`?**
  _High betweenness centrality (0.010) - this node is a cross-community bridge._
- **Why does `AuthUser` connect `AuthUser` to `StatisticsController`, `AuthService`, `sheets.service.ts`, `DayFeedController`, `api-keys.service.ts`, `google-login.service.ts`, `ExportService`, `EmployersService`, `IntervalsController`, `auth.service.ts`, `CurrentUser`, `intervals.service.ts`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Why does `PrismaService` connect `PrismaService` to `AuthService`, `sheets.service.ts`, `ProjectsService`, `api-keys.service.ts`, `aggregate-stats.ts`, `google-login.service.ts`, `projects.service.ts`, `ExportService`, `auth-register.integration.spec.ts`, `sheets-oauth.service.ts`, `EmployersService`, `http-exception.filter.ts`, `auth.service.ts`, `intervals.service.ts`, `DayFeedHub`, `api.integration.spec.ts`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **What connects `$schema`, `collection`, `sourceRoot` to the rest of the system?**
  _1646 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Frontend / UX — Time Tracking App` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Should `StatisticsController` be split into smaller, more focused modules?**
  _Cohesion score 0.12105263157894737 - nodes in this community are weakly interconnected._
- **Should `worker/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.06451612903225806 - nodes in this community are weakly interconnected._