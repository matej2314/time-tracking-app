# Graph Report - time-tracking-app  (2026-12-02)

## Corpus Check
- 214 files · ~72,318 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 17 file(s) not represented in the graph (top: (none) 9, .css 3, .example 2)

## Summary
- 1658 nodes · 2363 edges · 121 communities (109 shown, 9 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 37 edges (avg confidence: 0.81)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `372106cd`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Frontend / UX — Time Tracking App
- CurrentUser
- worker/package.json
- scripts
- shared/src/index.ts
- api/package.json
- db/package.json
- worker/src/app.module.ts
- proxyToApi
- components.json
- compilerOptions
- 1. HTTP API (Nest)
- dependencies
- AuthService
- frontend/package.json
- compilerOptions
- dependencies
- devDependencies
- compilerOptions
- compilerOptions
- shared/package.json
- tsconfig.json
- db/tsconfig.json
- shared/tsconfig.json
- Time Tracking App (PoC)
- scripts
- button.tsx
- db/src/index.ts
- api/nest-cli.json
- react
- worker/nest-cli.json
- api/src/app.module.ts
- http-exception.filter.ts
- api/tsconfig.build.json
- worker/tsconfig.build.json
- projects-panel.tsx
- postcss.config.mjs
- MetricsService
- Time Tracking App — feature plan: Faza 5 Jakość / E2E
- EmployersService
- QueueService
- KROK 2 — `docs/mockups/pages/`: widoki aplikacji × a/b/c
- SPEC — Bezpieczeństwo i auth
- CreateSpreadsheetHandler
- auth.service.ts
- KROK 1 — OAuth Sheets (oddzielony od auth UI)
- intervals.service.ts
- dependencies
- SPEC — Frontend / UX
- CreateProjectDto
- SPEC — Integracja Sheets
- pretest-integration-db.sh
- sheets-oauth.service.ts
- posttest-integration-db.sh
- Integracja Google Sheets — Time Tracking App
- Time Tracking App — feature plan: Faza 7 rejestracja użytkowników
- setup-env.cjs
- GoogleSheetsAdapter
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
- BossService
- Architektura katalogów i plików — Time Tracking App
- Brand types — Time Tracking App
- Deployment — Time Tracking App
- Słownik — Time Tracking App
- Anty-patterny — Time Tracking App
- Auth i bezpieczeństwo — Time Tracking App
- SPEC — spis
- Dokumentacja — Time Tracking App
- Time Tracking App — major plan implementacji
- DeleteSpreadsheetHandler
- MetricsService
- terminus.stub.ts
- FAZA 1 — Rdzeń API produktu (auth, tracking, CRUD, odczyty)
- ProjectsController
- TrackingService
- PinoLogger
- MockSheetsAdapter
- devDependencies
- AuthUser
- .constructor
- scripts
- WorkerEnv
- Time Tracking App — feature plan: Faza 4 Frontend / UX
- PrismaService
- PrismaModule
- KROK 2 — App shell + trasy produktowe (stuby) + redirect `/tracking`
- worker/src/config/root-env-paths.ts
- summary-panel.tsx
- UpdateProjectDto
- KROK 1 — `docs/mockups/main/`: auth × a/b/c
- app/layout.tsx
- EmployersPanel
- Time Tracking App — feature plan: Faza 6 Create katalogu w modalu
- FAZA 4 — BFF intervals + `/summary`
- FAZA 3 — `/employers` i `/projects`
- health.controller.ts
- ProjectsPanel
- devDependencies
- helpers.ts
- scripts
- E2E (Playwright)
- ProjectsService
- Kryteria sukcesu v1 — dowody
- api.integration.spec.ts
- tracking-panel.tsx
- ensure-env-google.sh
- UpdateEmployerDto
- ApiEnv

## God Nodes (most connected - your core abstractions)
1. `proxyToApi()` - 38 edges
2. `cookieHeaderFrom()` - 37 edges
3. `AuthUser` - 35 edges
4. `CurrentUser` - 23 edges
5. `react` - 21 edges
6. `QueueService` - 20 edges
7. `AuthService` - 19 edges
8. `PrismaService` - 18 edges
9. `TrackingService` - 18 edges
10. `scripts` - 18 edges

## Surprising Connections (you probably didn't know these)
- `TrackingPanel()` --calls--> `currentSegmentDurationMs()`  [EXTRACTED]
  apps/frontend/src/features/tracking/tracking-panel.tsx → packages/shared/src/session/index.ts
- `createHarness()` --calls--> `EmployersService`  [EXTRACTED]
  apps/api/src/employers/employers.service.spec.ts → apps/api/src/employers/employers.service.ts
- `createHarness()` --calls--> `ProjectsService`  [EXTRACTED]
  apps/api/src/projects/projects.service.spec.ts → apps/api/src/projects/projects.service.ts
- `createHarness()` --calls--> `TrackingService`  [EXTRACTED]
  apps/api/src/tracking/tracking.service.spec.ts → apps/api/src/tracking/tracking.service.ts
- `POST()` --calls--> `proxyToApi()`  [EXTRACTED]
  apps/frontend/src/app/api/auth/login/route.ts → apps/frontend/src/lib/api.ts

## Import Cycles
- None detected.

## Communities (121 total, 9 thin omitted)

### Community 0 - "Frontend / UX — Time Tracking App"
Cohesion: 0.15
Nodes (12): Design system (v1), Frontend / UX — Time Tracking App, Kolor i motywy, Komponenty, Poza v1, Spacing i layout, Stack UI, Stany (+4 more)

### Community 1 - "CurrentUser"
Cohesion: 0.16
Nodes (12): CurrentUser, StartTrackingDto, IsNotEmpty, IsUUID, TrackingController, Body, Controller, Get (+4 more)

### Community 2 - "worker/package.json"
Cohesion: 0.07
Nodes (29): class-transformer, class-validator, google-auth-library, jest, @nestjs/authentication, @nestjs/cli, @nestjs/common, @nestjs/config (+21 more)

### Community 3 - "scripts"
Cohesion: 0.05
Nodes (42): description, devDependencies, eslint, @eslint/js, globals, @types/node, typescript, typescript-eslint (+34 more)

### Community 4 - "shared/src/index.ts"
Cohesion: 0.09
Nodes (36): asEmployerId(), asProjectId(), asSheetId(), asTrackingId(), asTrackingIntervalId(), asUserId(), Brand, EmployerId (+28 more)

### Community 5 - "api/package.json"
Cohesion: 0.06
Nodes (31): class-transformer, class-validator, google-auth-library, jest, @nestjs/authentication, @nestjs/cli, @nestjs/common, @nestjs/config (+23 more)

### Community 6 - "db/package.json"
Cohesion: 0.06
Nodes (31): dependencies, @nestjs/authentication, @prisma/client, devDependencies, prisma, tsx, @types/node, typescript (+23 more)

### Community 7 - "worker/src/app.module.ts"
Cohesion: 0.37
Nodes (5): SHEETS_PORT, SyncRowHandler, Injectable, SyncSweeper, Injectable

### Community 8 - "proxyToApi"
Cohesion: 0.08
Nodes (47): LoginBody, POST(), POST(), POST(), POST(), RegisterBody, DELETE(), PATCH() (+39 more)

### Community 9 - "components.json"
Cohesion: 0.09
Nodes (21): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+13 more)

### Community 10 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, baseUrl, esModuleInterop, incremental, isolatedModules, jsx, lib (+12 more)

### Community 11 - "1. HTTP API (Nest)"
Cohesion: 0.12
Nodes (15): 1. HTTP API (Nest), 2. BFF (Next.js), 3. Kolejka pg-boss (wewnętrzna), 4. Google Sheets (adapter), Auth, Cel i powierzchnie, Dokumentacja komunikacji — Time Tracking App, Employers / projects (+7 more)

### Community 12 - "dependencies"
Cohesion: 0.10
Nodes (20): dependencies, class-transformer, class-validator, cookie-parser, google-auth-library, @nestjs/authentication, @nestjs/common, @nestjs/config (+12 more)

### Community 13 - "AuthService"
Cohesion: 0.13
Nodes (11): AuthController, Body, Controller, HttpCode, Post, Req, Res, UseGuards (+3 more)

### Community 14 - "frontend/package.json"
Cohesion: 0.12
Nodes (16): @time-tracking/shared, @types/node, typescript, name, private, version, @base-ui/react, class-variance-authority (+8 more)

### Community 15 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, declaration, declarationMap, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, lib, module (+8 more)

### Community 16 - "dependencies"
Cohesion: 0.11
Nodes (19): dependencies, class-transformer, class-validator, google-auth-library, googleapis, @nestjs/authentication, @nestjs/common, @nestjs/config (+11 more)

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
Cohesion: 0.09
Nodes (22): devDependencies, jest, ts-jest, @types/jest, typescript, exports, files, jest (+14 more)

### Community 22 - "tsconfig.json"
Cohesion: 0.18
Nodes (10): compilerOptions, emitDecoratorMetadata, experimentalDecorators, noEmit, paths, exclude, extends, include (+2 more)

### Community 23 - "db/tsconfig.json"
Cohesion: 0.22
Nodes (8): compilerOptions, composite, outDir, rootDir, exclude, extends, include, ../../tsconfig.base.json

### Community 24 - "shared/tsconfig.json"
Cohesion: 0.22
Nodes (8): compilerOptions, composite, outDir, rootDir, exclude, extends, include, ../../tsconfig.base.json

### Community 25 - "Time Tracking App (PoC)"
Cohesion: 0.22
Nodes (8): Dev bez compose (osobne procesy), Jakość, Licencja, Prisma Studio, Stack lokalny (`docker-compose.dev.yml` + seed), Time Tracking App (PoC), Wymagania, Ścieżka demo

### Community 26 - "scripts"
Cohesion: 0.20
Nodes (10): scripts, build, dev, posttest:integration, pretest:integration, start, test, test:cov (+2 more)

### Community 27 - "button.tsx"
Cohesion: 0.28
Nodes (8): AppShell(), NAV, readTheme(), Theme, ThemeToggle(), toggle(), Button(), buttonVariants

### Community 28 - "db/src/index.ts"
Cohesion: 0.33
Nodes (3): globalForPrisma, prisma, SEED

### Community 29 - "api/nest-cli.json"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 30 - "react"
Cohesion: 0.18
Nodes (8): AuthTab, LoginForm(), LoginFormProps, Input(), Label(), FormFeedback, cn, react

### Community 31 - "worker/nest-cli.json"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 32 - "api/src/app.module.ts"
Cohesion: 0.20
Nodes (12): AuthModule, Module, EmployersModule, Module, SheetsOauthModule, Module, IntervalsModule, Module (+4 more)

### Community 33 - "http-exception.filter.ts"
Cohesion: 0.14
Nodes (9): ErrorEnvelope, isErrorEnvelope(), HttpEnvelopeFilter, normalizeMessage(), toEnvelope(), PinoLogger, bootstrap(), Catch (+1 more)

### Community 34 - "api/tsconfig.build.json"
Cohesion: 0.50
Nodes (3): exclude, extends, ./tsconfig.json

### Community 35 - "worker/tsconfig.build.json"
Cohesion: 0.50
Nodes (3): exclude, extends, ./tsconfig.json

### Community 37 - "projects-panel.tsx"
Cohesion: 0.12
Nodes (11): Dialog(), DialogContent(), DialogFooter(), DialogHeader(), DialogTitle(), SelectContent(), SelectItem(), SelectTrigger() (+3 more)

### Community 39 - "MetricsService"
Cohesion: 0.13
Nodes (10): HttpMetricsInterceptor, Injectable, MetricsController, Controller, Get, Header, MetricsModule, Module (+2 more)

### Community 40 - "Time Tracking App — feature plan: Faza 5 Jakość / E2E"
Cohesion: 0.08
Nodes (24): `app-shell.tsx` — nawigacja, `apps/frontend/e2e/critical-path.spec.ts`, `apps/frontend/e2e/helpers.ts`, `apps/frontend/e2e/project-crud-smoke.spec.ts`, FAZA 1 — Unit + integracja (major 5.1), FAZA 2 — E2E Playwright (major 5.2), FAZA 3 — Weryfikacja kryteriów sukcesu v1 (major 5.4), KROK 1 — Audit pokrycia SPEC-TESTY + uzupełnienie wyłącznie realnych luk (+16 more)

### Community 41 - "EmployersService"
Cohesion: 0.09
Nodes (21): CreateEmployerDto, IsNotEmpty, IsString, MaxLength, MinLength, EmployersController, Body, Controller (+13 more)

### Community 42 - "QueueService"
Cohesion: 0.13
Nodes (6): QueueModule, Global, Module, MemoryJob, QueueService, Injectable

### Community 43 - "KROK 2 — `docs/mockups/pages/`: widoki aplikacji × a/b/c"
Cohesion: 0.12
Nodes (17): `docs/mockups/pages/a/employers.html`, `docs/mockups/pages/a/home.html`, `docs/mockups/pages/a/projects.html`, `docs/mockups/pages/a/style.css`, `docs/mockups/pages/a/summary.html`, `docs/mockups/pages/b/employers.html`, `docs/mockups/pages/b/home.html`, `docs/mockups/pages/b/projects.html` (+9 more)

### Community 44 - "SPEC — Bezpieczeństwo i auth"
Cohesion: 0.18
Nodes (10): Cel / zakres względem dokumentacji, Kryteria akceptacji, Nie wolno, Norma implementacji, Poza zakresem, SPEC — Bezpieczeństwo i auth, Wolno, Wymagania (+2 more)

### Community 45 - "CreateSpreadsheetHandler"
Cohesion: 0.40
Nodes (3): CreateSpreadsheetHandler, Inject, Injectable

### Community 46 - "auth.service.ts"
Cohesion: 0.15
Nodes (13): ACCESS_COOKIE, AUTH_COOKIE_PATH, JWT_ACCESS_TTL, JWT_REFRESH_TTL, REFRESH_COOKIE, LoginDto, IsNotEmpty, IsString (+5 more)

### Community 47 - "KROK 1 — OAuth Sheets (oddzielony od auth UI)"
Cohesion: 0.05
Nodes (41): `apps/api/package.json`, `apps/api/src/config/root-env-paths.ts` (nowy, kompletny), `apps/frontend/src/app/api/integrations/sheets/callback/route.ts` (nowy, kompletny), `apps/frontend/src/app/api/integrations/sheets/start/route.ts` (nowy, kompletny), `apps/frontend/src/lib/api.ts` — dopisz helper (obok `proxyToApi`), Asercja stopu (api) — jeśli jeszcze nie ma, BFF — proxy OAuth (cienkie; bez UI), `.env.example` — dopisz (bez refresh tokena) (+33 more)

### Community 48 - "intervals.service.ts"
Cohesion: 0.08
Nodes (21): INTERVAL_PAGE_SIZES, IntervalPageSize, ListIntervalsQueryDto, IsIn, IsOptional, IsUUID, IntervalsController, Controller (+13 more)

### Community 49 - "dependencies"
Cohesion: 0.15
Nodes (13): dependencies, @base-ui/react, class-variance-authority, cn, @iconify/react, lucide-react, next, react (+5 more)

### Community 50 - "SPEC — Frontend / UX"
Cohesion: 0.18
Nodes (10): Cel / zakres względem dokumentacji, Kryteria akceptacji, Nie wolno, Norma implementacji, Poza zakresem, SPEC — Frontend / UX, Wolno, Wymagania (+2 more)

### Community 51 - "CreateProjectDto"
Cohesion: 0.22
Nodes (8): CreateProjectDto, IsNotEmpty, IsOptional, IsString, IsUrl, IsUUID, MaxLength, MinLength

### Community 52 - "SPEC — Integracja Sheets"
Cohesion: 0.18
Nodes (10): Cel / zakres względem dokumentacji, Kryteria akceptacji, Nie wolno, Norma implementacji, Poza zakresem, SPEC — Integracja Sheets, Wolno, Wymagania (+2 more)

### Community 54 - "sheets-oauth.service.ts"
Cohesion: 0.10
Nodes (22): rootEnvFilePaths(), findMonorepoRoot(), ENV_GOOGLE_CLIENT_ID, ENV_GOOGLE_CLIENT_SECRET, ENV_GOOGLE_REDIRECT_URI, ENV_GOOGLE_REFRESH_TOKEN, GOOGLE_ENV_FILENAME, GOOGLE_SHEETS_SCOPES (+14 more)

### Community 56 - "Integracja Google Sheets — Time Tracking App"
Cohesion: 0.20
Nodes (9): Integracja Google Sheets — Time Tracking App, Joby, Niezawodność, OAuth, Port i adaptery, Poza v1, Rola, Szablon arkusza (v1) (+1 more)

### Community 57 - "Time Tracking App — feature plan: Faza 7 rejestracja użytkowników"
Cohesion: 0.10
Nodes (19): FAZA 1 — API: `POST /auth/register` (+ unit `AuthService`), FAZA 2 — BFF: Zod (hasło = powtórzone) + proxy, FAZA 3 — Frontend: aktywacja rejestracji w production, FAZA 4 — Testy integracyjne API + E2E Playwright, KROK 1 — Integracja Jest: gate, hash, 409, brak cookies, login po register, KROK 1 — `LoginForm` + flaga production z page, KROK 1 — `POST /api/auth/register`, KROK 1 — `RegisterDto` + `AuthService.register` + unity (+11 more)

### Community 59 - "GoogleSheetsAdapter"
Cohesion: 0.14
Nodes (13): GoogleSheetsAdapter, appendMock, createMock, deleteMock, FakeOAuth2, updateMock, Injectable, formatSheetsDateTime() (+5 more)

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
Cohesion: 0.17
Nodes (11): 1. Login UI, 1a. Rejestracja (tylko production), 2. Tracking: start → pause → resume → stop, 3. Stop → sync Sheets, 4. Sweeper, 5. Projekt → arkusz, 6. Podsumowanie (odczyt), 7. OAuth Sheets (skrót) (+3 more)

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
Cohesion: 0.20
Nodes (9): Architektura — Time Tracking App, Cel dokumentu, Integracja Sheets (niezawodność), Moduły (logiczne), Monorepo i pakiety, Persistence, Procesy i granice, Stack (zatwierdzony na poziomie architektury) (+1 more)

### Community 69 - "Observability — Time Tracking App"
Cohesion: 0.22
Nodes (8): Filary v1, Granice względem innych docs, Health, Instrumentacja, Logi, Metryki, Observability — Time Tracking App, Poza zakresem v1

### Community 70 - "Strategia testów — Time Tracking App"
Cohesion: 0.25
Nodes (7): Coverage i CI, Integracja i worker, Krytyczna ścieżka E2E (v1), Poza zakresem v1 (testy), Strategia testów — Time Tracking App, Warstwy, Zasada ewolucji

### Community 72 - "Architektura katalogów i plików — Time Tracking App"
Cohesion: 0.29
Nodes (6): Architektura katalogów i plików — Time Tracking App, Cel dokumentu, Docelowe drzewo, Mapowanie styl → katalogi, Uwagi do katalogów, Zasady rozmieszczenia

### Community 73 - "Brand types — Time Tracking App"
Cohesion: 0.29
Nodes (6): Anty-przykłady, Brand types — Time Tracking App, Cel, Gdzie żyją, Reguły castu, Zakres v1

### Community 74 - "Deployment — Time Tracking App"
Cohesion: 0.29
Nodes (6): Artefakty, Deployment — Time Tracking App, Dev (operacyjny v1), Poza zakresem tego repo / v1 docs, Prod / docelowy Compose, Sekrety i dane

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
Cohesion: 0.05
Nodes (42): Faza 1 — Fundament monorepo i kontraktów, Faza 2 — Rdzeń API produktu (auth, tracking, CRUD, odczyty), Faza 3 — Prawdziwe Google Sheets end-to-end, Faza 4 — Frontend / UX pierwszej kompletnej wersji, Faza 5 — Jakość i domknięcie pierwszej kompletnej wersji, Faza 6 — Create katalogu w modalu (`/employers`, `/projects`), Faza 7 — Rejestracja użytkowników (production), Krok 1.1 — Układ katalogów i pakietów pod docelowy kształt (+34 more)

### Community 81 - "DeleteSpreadsheetHandler"
Cohesion: 0.40
Nodes (3): DeleteSpreadsheetHandler, Inject, Injectable

### Community 82 - "MetricsService"
Cohesion: 0.17
Nodes (8): MetricsController, Controller, Get, Header, MetricsModule, Module, MetricsService, Injectable

### Community 83 - "terminus.stub.ts"
Cohesion: 0.20
Nodes (7): Get, HealthCheck(), HealthCheckService, PrismaHealthIndicator, TerminusModule, Injectable, Module

### Community 84 - "FAZA 1 — Rdzeń API produktu (auth, tracking, CRUD, odczyty)"
Cohesion: 0.15
Nodes (12): FAZA 1 — Rdzeń API produktu (auth, tracking, CRUD, odczyty), KROK 1 — Auth UI: login / refresh / logout, KROK 2 — Dual auth: cookie UI + Bearer API key, KROK 3 — Tracking: lifecycle i 403 drugiej sesji, KROK 4 — GET /intervals: filtry + paginacja, KROK 5 — CRUD employers / projects + enqueue arkusza, Meta, Propozycja commit message (+4 more)

### Community 85 - "ProjectsController"
Cohesion: 0.17
Nodes (11): ProjectsController, Body, Controller, Delete, Get, HttpCode, Param, Patch (+3 more)

### Community 86 - "TrackingService"
Cohesion: 0.22
Nodes (7): createHarness(), IntervalRow, projectId, TrackingRow, userId, TrackingService, Injectable

### Community 88 - "PinoLogger"
Cohesion: 0.22
Nodes (4): AppModule, Module, PinoLogger, bootstrap()

### Community 89 - "MockSheetsAdapter"
Cohesion: 0.29
Nodes (4): MockSheetsAdapter, Injectable, createSheetsAdapter(), logger

### Community 90 - "devDependencies"
Cohesion: 0.20
Nodes (10): devDependencies, jest, @nestjs/cli, @nestjs/schematics, @nestjs/testing, prisma, ts-jest, @types/jest (+2 more)

### Community 91 - "AuthUser"
Cohesion: 0.26
Nodes (7): AuthedRequest, AuthGuard, bearerTokenFrom(), demoUser, Injectable, apiAccessKeyMatches(), AuthUser

### Community 93 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, start, test, test:cov, test:watch

### Community 94 - "WorkerEnv"
Cohesion: 0.29
Nodes (6): IsIn, IsNotEmpty, IsOptional, IsString, validateWorkerEnv(), WorkerEnv

### Community 95 - "Time Tracking App — feature plan: Faza 4 Frontend / UX"
Cohesion: 0.17
Nodes (11): FAZA 2 — `/home`: licznik segmentowy + błędy sesji, FAZA 5 — Audit BFF + domknięcie `features/`, KROK 1 — `features/tracking`, KROK 1 — Sprzątanie i weryfikacja granic, Meta, Propozycja commit message, Propozycja commit message, Time Tracking App — feature plan: Faza 4 Frontend / UX (+3 more)

### Community 96 - "PrismaService"
Cohesion: 0.16
Nodes (6): PrismaModule, Global, Module, PrismaService, Injectable, TrackingWithIntervals

### Community 97 - "PrismaModule"
Cohesion: 0.40
Nodes (4): PRISMA, PrismaModule, Global, Module

### Community 98 - "KROK 2 — App shell + trasy produktowe (stuby) + redirect `/tracking`"
Cohesion: 0.20
Nodes (10): `app-shell.tsx` (nowy — szkielet; klasy dopasuj 1:1 do pozostałego mockupa), FAZA 1 — Shell, design system, dark mode, KROK 1 — Fonty, tokeny, theme, shadcn primitives, KROK 2 — App shell + trasy produktowe (stuby) + redirect `/tracking`, `layout.tsx` (fragment `teraz` → `zamień na`), Propozycja commit message, Stub `(app)/employers/page.tsx` (przykład), `theme-script.tsx` (nowy, kompletny) (+2 more)

### Community 100 - "summary-panel.tsx"
Cohesion: 0.16
Nodes (14): Table(), TableBody(), TableCell(), TableHead(), TableHeader(), TableRow(), buildQuery(), errorMessage() (+6 more)

### Community 101 - "UpdateProjectDto"
Cohesion: 0.22
Nodes (8): IsNotEmpty, IsOptional, IsString, IsUrl, IsUUID, MaxLength, MinLength, UpdateProjectDto

### Community 102 - "KROK 1 — `docs/mockups/main/`: auth × a/b/c"
Cohesion: 0.25
Nodes (8): `docs/mockups/main/a/index.html`, `docs/mockups/main/a/style.css`, `docs/mockups/main/b/index.html`, `docs/mockups/main/b/style.css`, `docs/mockups/main/c/index.html`, `docs/mockups/main/c/style.css`, FAZA 0 — Trzy propozycje layoutu (HTML/CSS), KROK 1 — `docs/mockups/main/`: auth × a/b/c

### Community 103 - "app/layout.tsx"
Cohesion: 0.22
Nodes (6): nextConfig, sora, sourceSans, viewport, ThemeScript(), next

### Community 104 - "EmployersPanel"
Cohesion: 0.57
Nodes (7): EmployersPanel(), createEmployer(), deleteEmployer(), handleOpenChange(), refresh(), resetForm(), errorMessage()

### Community 105 - "Time Tracking App — feature plan: Faza 6 Create katalogu w modalu"
Cohesion: 0.17
Nodes (11): FAZA 1 — Create katalogu w modalu, KROK 1 — Modal create na `/employers` i `/projects`, KROK 2 — Spójność z design systemem, Meta, Propozycja commit message, Refaktor — `employers-panel.tsx`, Refaktor — `projects-panel.tsx`, Time Tracking App — feature plan: Faza 6 Create katalogu w modalu (+3 more)

### Community 106 - "FAZA 4 — BFF intervals + `/summary`"
Cohesion: 0.50
Nodes (4): FAZA 4 — BFF intervals + `/summary`, KROK 1 — BFF `GET /api/intervals`, KROK 2 — `features/summary`, Propozycja commit message

### Community 107 - "FAZA 3 — `/employers` i `/projects`"
Cohesion: 0.67
Nodes (3): FAZA 3 — `/employers` i `/projects`, KROK 1 — `features/catalog`, Propozycja commit message

### Community 108 - "health.controller.ts"
Cohesion: 0.32
Nodes (5): HealthController, Controller, HealthModule, Module, @nestjs/terminus

### Community 109 - "ProjectsPanel"
Cohesion: 0.57
Nodes (7): errorMessage(), ProjectsPanel(), createProject(), deleteProject(), handleOpenChange(), refresh(), resetForm()

### Community 110 - "devDependencies"
Cohesion: 0.25
Nodes (8): devDependencies, @playwright/test, tailwindcss, @tailwindcss/postcss, @types/node, @types/react, @types/react-dom, typescript

### Community 111 - "helpers.ts"
Cohesion: 0.48
Nodes (3): E2E_USER, loginAsDemo(), @playwright/test

### Community 112 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, build, dev, lint, start, test:e2e

### Community 113 - "E2E (Playwright)"
Cohesion: 0.40
Nodes (4): E2E (Playwright), Uruchomienie, Wymagania, Zakres v1

### Community 114 - "ProjectsService"
Cohesion: 0.27
Nodes (5): ProjectsService, createHarness(), ProjectRow, toView(), Injectable

### Community 115 - "Kryteria sukcesu v1 — dowody"
Cohesion: 0.50
Nodes (3): Komendy bramki jakości (lokalnie / CI bez Google), Kryteria sukcesu v1 — dowody, Poza zakresem (świadomie — nie rozszerzać)

### Community 116 - "api.integration.spec.ts"
Cohesion: 0.22
Nodes (8): AppModule, Module, cookieJarFromResponse(), hasCookie(), IntervalItemBody, IntervalsBody, login(), SessionBody

### Community 117 - "tracking-panel.tsx"
Cohesion: 0.36
Nodes (6): formatDuration(), segmentLabel(), sessionWithDateIntervals(), TrackingPanel(), TrackingAction, TrackingProjectOption

### Community 119 - "UpdateEmployerDto"
Cohesion: 0.33
Nodes (5): IsNotEmpty, IsString, MaxLength, MinLength, UpdateEmployerDto

### Community 120 - "ApiEnv"
Cohesion: 0.29
Nodes (6): ApiEnv, IsNotEmpty, IsOptional, IsString, validateApiEnv(), IsBooleanString

## Knowledge Gaps
- **760 isolated node(s):** `$schema`, `collection`, `sourceRoot`, `deleteOutDir`, `name` (+755 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1011 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cookie-parser` connect `http-exception.filter.ts` to `api.integration.spec.ts`, `api/package.json`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Why does `react` connect `react` to `summary-panel.tsx`, `projects-panel.tsx`, `app/layout.tsx`, `proxyToApi`, `frontend/package.json`, `dropdown-menu.tsx`, `tracking-panel.tsx`, `button.tsx`?**
  _High betweenness centrality (0.014) - this node is a cross-community bridge._
- **Why does `AuthUser` connect `AuthUser` to `CurrentUser`, `EmployersService`, `AuthService`, `auth.service.ts`, `intervals.service.ts`, `ProjectsController`?**
  _High betweenness centrality (0.014) - this node is a cross-community bridge._
- **What connects `$schema`, `collection`, `sourceRoot` to the rest of the system?**
  _760 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `worker/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._
- **Should `scripts` be split into smaller, more focused modules?**
  _Cohesion score 0.04756871035940803 - nodes in this community are weakly interconnected._
- **Should `shared/src/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09191919191919191 - nodes in this community are weakly interconnected._