# Graph Report - time-tracking-app  (2026-11-30)

## Corpus Check
- 178 files · ~45,985 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 17 file(s) not represented in the graph (top: (none) 12, .example 2, .css 1)

## Summary
- 1389 nodes · 1933 edges · 99 communities (87 shown, 11 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 35 edges (avg confidence: 0.81)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4937021e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Design system (v1)
- TrackingService
- worker/package.json
- scripts
- shared/src/index.ts
- api/package.json
- db/package.json
- worker/src/app.module.ts
- cookieHeaderFrom
- components.json
- compilerOptions
- 1. HTTP API (Nest)
- dependencies
- .login
- frontend/package.json
- compilerOptions
- dependencies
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
- devDependencies
- db/src/index.ts
- api/nest-cli.json
- react
- worker/nest-cli.json
- scripts
- layout.tsx
- api/tsconfig.build.json
- worker/tsconfig.build.json
- next.config.ts
- postcss.config.mjs
- MetricsService
- terminus.stub.ts
- EmployersService
- ProjectsController
- QueueService
- SPEC — Bezpieczeństwo i auth
- api/src/app.module.ts
- AuthUser
- KROK 1 — OAuth Sheets (oddzielony od auth UI)
- intervals.service.ts
- api.integration.spec.ts
- SPEC — Frontend / UX
- CreateProjectDto
- SPEC — Integracja Sheets
- pretest-integration-db.sh
- sheets-oauth.service.ts
- posttest-integration-db.sh
- Integracja Google Sheets — Time Tracking App
- auth.service.ts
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
- PinoLogger
- MetricsService
- CurrentUser
- FAZA 1 — Rdzeń API produktu (auth, tracking, CRUD, odczyty)
- http-exception.filter.ts
- UpdateProjectDto
- ApiEnv
- PinoLogger
- MockSheetsAdapter
- devDependencies
- CreateEmployerDto
- DeleteSpreadsheetHandler
- scripts
- WorkerEnv
- PrismaModule
- CreateSpreadsheetHandler
- worker/src/config/root-env-paths.ts
- .constructor

## God Nodes (most connected - your core abstractions)
1. `AuthUser` - 33 edges
2. `cookieHeaderFrom()` - 27 edges
3. `proxyToApi()` - 26 edges
4. `CurrentUser` - 23 edges
5. `QueueService` - 20 edges
6. `AuthService` - 18 edges
7. `PrismaService` - 18 edges
8. `TrackingService` - 18 edges
9. `KROK 1 — OAuth Sheets (oddzielony od auth UI)` - 18 edges
10. `compilerOptions` - 17 edges

## Surprising Connections (you probably didn't know these)
- `TrackingPanel()` --calls--> `currentSegmentDurationMs()`  [EXTRACTED]
  apps/frontend/src/components/tracking-panel.tsx → packages/shared/src/session/index.ts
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

## Communities (99 total, 11 thin omitted)

### Community 0 - "Design system (v1)"
Cohesion: 0.17
Nodes (11): Design system (v1), Frontend / UX — Time Tracking App, Kolor i motywy, Komponenty, Poza v1, Spacing i layout, Stack UI, Stany (+3 more)

### Community 1 - "TrackingService"
Cohesion: 0.22
Nodes (7): createHarness(), IntervalRow, projectId, TrackingRow, userId, TrackingService, Injectable

### Community 2 - "worker/package.json"
Cohesion: 0.07
Nodes (29): class-transformer, class-validator, google-auth-library, jest, @nestjs/authentication, @nestjs/cli, @nestjs/common, @nestjs/config (+21 more)

### Community 3 - "scripts"
Cohesion: 0.05
Nodes (41): description, devDependencies, eslint, @eslint/js, globals, @types/node, typescript, typescript-eslint (+33 more)

### Community 4 - "shared/src/index.ts"
Cohesion: 0.08
Nodes (40): formatDuration(), Project, sessionWithDateIntervals(), TrackingPanel(), asEmployerId(), asProjectId(), asSheetId(), asTrackingId() (+32 more)

### Community 5 - "api/package.json"
Cohesion: 0.06
Nodes (31): class-transformer, class-validator, google-auth-library, jest, @nestjs/authentication, @nestjs/cli, @nestjs/common, @nestjs/config (+23 more)

### Community 6 - "db/package.json"
Cohesion: 0.06
Nodes (31): dependencies, @nestjs/authentication, @prisma/client, devDependencies, prisma, tsx, @types/node, typescript (+23 more)

### Community 7 - "worker/src/app.module.ts"
Cohesion: 0.37
Nodes (5): SHEETS_PORT, SyncRowHandler, Injectable, SyncSweeper, Injectable

### Community 8 - "cookieHeaderFrom"
Cohesion: 0.09
Nodes (40): LoginBody, POST(), POST(), POST(), DELETE(), PATCH(), RouteContext, UpdateEmployerBody (+32 more)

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

### Community 13 - ".login"
Cohesion: 0.16
Nodes (12): AuthController, Body, Controller, HttpCode, Post, Req, Res, UseGuards (+4 more)

### Community 14 - "frontend/package.json"
Cohesion: 0.11
Nodes (17): @time-tracking/shared, @types/node, typescript, name, private, version, @base-ui/react, class-variance-authority (+9 more)

### Community 15 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, declaration, declarationMap, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, lib, module (+8 more)

### Community 16 - "dependencies"
Cohesion: 0.11
Nodes (19): dependencies, class-transformer, class-validator, google-auth-library, googleapis, @nestjs/authentication, @nestjs/common, @nestjs/config (+11 more)

### Community 17 - "dependencies"
Cohesion: 0.15
Nodes (13): dependencies, @base-ui/react, class-variance-authority, cn, @iconify/react, lucide-react, next, react (+5 more)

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
Nodes (8): Dev bez compose (osobne procesy), Jakość, MCP / Jenkins, Prisma Studio, Stack lokalny (`docker-compose.dev.yml` + seed), Time Tracking App (PoC), Wymagania, Ścieżka demo

### Community 26 - "scripts"
Cohesion: 0.20
Nodes (10): scripts, build, dev, posttest:integration, pretest:integration, start, test, test:cov (+2 more)

### Community 27 - "devDependencies"
Cohesion: 0.29
Nodes (7): devDependencies, tailwindcss, @tailwindcss/postcss, @types/node, @types/react, @types/react-dom, typescript

### Community 28 - "db/src/index.ts"
Cohesion: 0.33
Nodes (3): globalForPrisma, prisma, SEED

### Community 29 - "api/nest-cli.json"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 31 - "worker/nest-cli.json"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 32 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, start

### Community 34 - "api/tsconfig.build.json"
Cohesion: 0.50
Nodes (3): exclude, extends, ./tsconfig.json

### Community 35 - "worker/tsconfig.build.json"
Cohesion: 0.50
Nodes (3): exclude, extends, ./tsconfig.json

### Community 39 - "MetricsService"
Cohesion: 0.13
Nodes (10): HttpMetricsInterceptor, Injectable, MetricsController, Controller, Get, Header, MetricsModule, Module (+2 more)

### Community 40 - "terminus.stub.ts"
Cohesion: 0.20
Nodes (7): Get, HealthCheck(), HealthCheckService, PrismaHealthIndicator, TerminusModule, Injectable, Module

### Community 41 - "EmployersService"
Cohesion: 0.09
Nodes (21): IsNotEmpty, IsString, MaxLength, MinLength, UpdateEmployerDto, EmployersController, Body, Controller (+13 more)

### Community 42 - "ProjectsController"
Cohesion: 0.17
Nodes (11): ProjectsController, Body, Controller, Delete, Get, HttpCode, Param, Patch (+3 more)

### Community 43 - "QueueService"
Cohesion: 0.06
Nodes (22): HealthController, Controller, HealthModule, Module, PrismaModule, Global, Module, PrismaService (+14 more)

### Community 44 - "SPEC — Bezpieczeństwo i auth"
Cohesion: 0.18
Nodes (10): Cel / zakres względem dokumentacji, Kryteria akceptacji, Nie wolno, Norma implementacji, Poza zakresem, SPEC — Bezpieczeństwo i auth, Wolno, Wymagania (+2 more)

### Community 45 - "api/src/app.module.ts"
Cohesion: 0.18
Nodes (13): AuthModule, Module, validateApiEnv(), EmployersModule, Module, SheetsOauthModule, Module, IntervalsModule (+5 more)

### Community 46 - "AuthUser"
Cohesion: 0.31
Nodes (6): AuthedRequest, AuthGuard, bearerTokenFrom(), demoUser, Injectable, AuthUser

### Community 47 - "KROK 1 — OAuth Sheets (oddzielony od auth UI)"
Cohesion: 0.05
Nodes (41): `apps/api/package.json`, `apps/api/src/config/root-env-paths.ts` (nowy, kompletny), `apps/frontend/src/app/api/integrations/sheets/callback/route.ts` (nowy, kompletny), `apps/frontend/src/app/api/integrations/sheets/start/route.ts` (nowy, kompletny), `apps/frontend/src/lib/api.ts` — dopisz helper (obok `proxyToApi`), Asercja stopu (api) — jeśli jeszcze nie ma, BFF — proxy OAuth (cienkie; bez UI), `.env.example` — dopisz (bez refresh tokena) (+33 more)

### Community 48 - "intervals.service.ts"
Cohesion: 0.08
Nodes (21): INTERVAL_PAGE_SIZES, IntervalPageSize, ListIntervalsQueryDto, IsIn, IsOptional, IsUUID, IntervalsController, Controller (+13 more)

### Community 49 - "api.integration.spec.ts"
Cohesion: 0.22
Nodes (8): AppModule, Module, cookieJarFromResponse(), hasCookie(), IntervalItemBody, IntervalsBody, login(), SessionBody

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

### Community 57 - "auth.service.ts"
Cohesion: 0.15
Nodes (9): ACCESS_COOKIE, AUTH_COOKIE_PATH, JWT_ACCESS_TTL, JWT_REFRESH_TTL, REFRESH_COOKIE, apiAccessKeyMatches(), AuthService, jwtSecret() (+1 more)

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
Cohesion: 0.18
Nodes (10): 1. Login UI, 2. Tracking: start → pause → resume → stop, 3. Stop → sync Sheets, 4. Sweeper, 5. Projekt → arkusz, 6. Podsumowanie (odczyt), 7. OAuth Sheets (skrót), Mapa procesów (skrót) (+2 more)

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
Cohesion: 0.06
Nodes (35): Faza 1 — Fundament monorepo i kontraktów, Faza 2 — Rdzeń API produktu (auth, tracking, CRUD, odczyty), Faza 3 — Prawdziwe Google Sheets end-to-end, Faza 4 — Frontend / UX pierwszej kompletnej wersji, Faza 5 — Jakość i domknięcie pierwszej kompletnej wersji, Krok 1.1 — Układ katalogów i pakietów pod docelowy kształt, Krok 1.2 — Brandowane ID encji, Krok 1.3 — Reguły sesji / przejść w shared + gotowość pod API (+27 more)

### Community 81 - "PinoLogger"
Cohesion: 0.21
Nodes (5): HttpEnvelopeFilter, PinoLogger, bootstrap(), Catch, cookie-parser

### Community 82 - "MetricsService"
Cohesion: 0.17
Nodes (8): MetricsController, Controller, Get, Header, MetricsModule, Module, MetricsService, Injectable

### Community 83 - "CurrentUser"
Cohesion: 0.16
Nodes (12): CurrentUser, StartTrackingDto, IsNotEmpty, IsUUID, TrackingController, Body, Controller, Get (+4 more)

### Community 84 - "FAZA 1 — Rdzeń API produktu (auth, tracking, CRUD, odczyty)"
Cohesion: 0.15
Nodes (12): FAZA 1 — Rdzeń API produktu (auth, tracking, CRUD, odczyty), KROK 1 — Auth UI: login / refresh / logout, KROK 2 — Dual auth: cookie UI + Bearer API key, KROK 3 — Tracking: lifecycle i 403 drugiej sesji, KROK 4 — GET /intervals: filtry + paginacja, KROK 5 — CRUD employers / projects + enqueue arkusza, Meta, Propozycja commit message (+4 more)

### Community 85 - "http-exception.filter.ts"
Cohesion: 0.48
Nodes (4): ErrorEnvelope, isErrorEnvelope(), normalizeMessage(), toEnvelope()

### Community 86 - "UpdateProjectDto"
Cohesion: 0.22
Nodes (8): IsNotEmpty, IsOptional, IsString, IsUrl, IsUUID, MaxLength, MinLength, UpdateProjectDto

### Community 87 - "ApiEnv"
Cohesion: 0.40
Nodes (5): ApiEnv, IsNotEmpty, IsOptional, IsString, IsBooleanString

### Community 88 - "PinoLogger"
Cohesion: 0.22
Nodes (4): AppModule, Module, PinoLogger, bootstrap()

### Community 89 - "MockSheetsAdapter"
Cohesion: 0.29
Nodes (4): MockSheetsAdapter, Injectable, createSheetsAdapter(), logger

### Community 90 - "devDependencies"
Cohesion: 0.20
Nodes (10): devDependencies, jest, @nestjs/cli, @nestjs/schematics, @nestjs/testing, prisma, ts-jest, @types/jest (+2 more)

### Community 91 - "CreateEmployerDto"
Cohesion: 0.33
Nodes (5): CreateEmployerDto, IsNotEmpty, IsString, MaxLength, MinLength

### Community 92 - "DeleteSpreadsheetHandler"
Cohesion: 0.40
Nodes (3): DeleteSpreadsheetHandler, Inject, Injectable

### Community 93 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, start, test, test:cov, test:watch

### Community 94 - "WorkerEnv"
Cohesion: 0.29
Nodes (6): IsIn, IsNotEmpty, IsOptional, IsString, validateWorkerEnv(), WorkerEnv

### Community 97 - "PrismaModule"
Cohesion: 0.40
Nodes (4): PRISMA, PrismaModule, Global, Module

### Community 98 - "CreateSpreadsheetHandler"
Cohesion: 0.40
Nodes (3): CreateSpreadsheetHandler, Inject, Injectable

## Knowledge Gaps
- **661 isolated node(s):** `$schema`, `collection`, `sourceRoot`, `deleteOutDir`, `name` (+656 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 867 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cookie-parser` connect `PinoLogger` to `api.integration.spec.ts`, `api/package.json`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Why does `AuthUser` connect `AuthUser` to `EmployersService`, `ProjectsController`, `.login`, `intervals.service.ts`, `CurrentUser`, `auth.service.ts`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Why does `PrismaService` connect `QueueService` to `intervals.service.ts`, `auth.service.ts`, `api.integration.spec.ts`, `EmployersService`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **What connects `$schema`, `collection`, `sourceRoot` to the rest of the system?**
  _661 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `worker/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._
- **Should `scripts` be split into smaller, more focused modules?**
  _Cohesion score 0.048726467331118496 - nodes in this community are weakly interconnected._
- **Should `shared/src/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07767722473604827 - nodes in this community are weakly interconnected._