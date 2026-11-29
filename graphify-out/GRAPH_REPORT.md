# Graph Report - time-tracking-app  (2026-11-29)

## Corpus Check
- 137 files · ~26,752 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 13 file(s) not represented in the graph (top: (none) 9, .example 1, .css 1)

## Summary
- 1109 nodes · 1513 edges · 80 communities (72 shown, 7 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 30 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `299b379a`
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
- proxyToApi
- components.json
- compilerOptions
- 1. HTTP API (Nest)
- dependencies
- AuthService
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
- EmployersController
- AuthUser
- QueueService
- SPEC — Bezpieczeństwo i auth
- api/src/app.module.ts
- tracking.controller.ts
- EmployersService
- ProjectsService
- PrismaService
- SPEC — Frontend / UX
- projects.controller.ts
- SPEC — Integracja Sheets
- pretest-integration-db.sh
- employers.controller.ts
- posttest-integration-db.sh
- Integracja Google Sheets — Time Tracking App
- auth.service.ts
- api.integration.spec.ts
- health.controller.ts
- with-root-env.mjs
- Norma implementacji
- Dokumentacja koncepcyjna — Time Tracking App
- Przepływy danych — Time Tracking App
- SPEC — Komunikacja / I/O
- SPEC — Persistence
- SPEC — Testy
- devDependencies
- Architektura — Time Tracking App
- Observability — Time Tracking App
- Strategia testów — Time Tracking App
- scripts
- Architektura katalogów i plików — Time Tracking App
- Brand types — Time Tracking App
- Deployment — Time Tracking App
- Słownik — Time Tracking App
- Anty-patterny — Time Tracking App
- Auth i bezpieczeństwo — Time Tracking App
- SPEC — spis
- Dokumentacja — Time Tracking App

## God Nodes (most connected - your core abstractions)
1. `AuthUser` - 29 edges
2. `proxyToApi()` - 26 edges
3. `cookieHeaderFrom()` - 23 edges
4. `CurrentUser` - 21 edges
5. `QueueService` - 18 edges
6. `TrackingService` - 18 edges
7. `compilerOptions` - 17 edges
8. `scripts` - 17 edges
9. `AuthService` - 16 edges
10. `PrismaService` - 16 edges

## Surprising Connections (you probably didn't know these)
- `TrackingPanel()` --calls--> `currentSegmentDurationMs()`  [EXTRACTED]
  apps/frontend/src/components/tracking-panel.tsx → packages/shared/src/session.ts
- `createHarness()` --calls--> `EmployersService`  [EXTRACTED]
  apps/api/src/employers/employers.service.spec.ts → apps/api/src/employers/employers.service.ts
- `bootstrap()` --calls--> `PinoLogger`  [EXTRACTED]
  apps/api/src/main.ts → apps/api/src/pino-logger.ts
- `createHarness()` --calls--> `ProjectsService`  [EXTRACTED]
  apps/api/src/projects/projects.service.spec.ts → apps/api/src/projects/projects.service.ts
- `createHarness()` --calls--> `TrackingService`  [EXTRACTED]
  apps/api/src/tracking/tracking.service.spec.ts → apps/api/src/tracking/tracking.service.ts

## Import Cycles
- None detected.

## Communities (80 total, 7 thin omitted)

### Community 0 - "Design system (v1)"
Cohesion: 0.17
Nodes (11): Design system (v1), Frontend / UX — Time Tracking App, Kolor i motywy, Komponenty, Poza v1, Spacing i layout, Stack UI, Stany (+3 more)

### Community 1 - "TrackingService"
Cohesion: 0.26
Nodes (5): createHarness(), IntervalRow, TrackingRow, TrackingService, Injectable

### Community 2 - "worker/package.json"
Cohesion: 0.07
Nodes (28): class-transformer, class-validator, google-auth-library, googleapis, jest, @nestjs/authentication, @nestjs/cli, @nestjs/common (+20 more)

### Community 3 - "scripts"
Cohesion: 0.05
Nodes (41): description, devDependencies, eslint, @eslint/js, globals, @types/node, typescript, typescript-eslint (+33 more)

### Community 4 - "shared/src/index.ts"
Cohesion: 0.08
Nodes (39): formatDuration(), Project, sessionWithDateIntervals(), TrackingPanel(), asEmployerId(), asProjectId(), asSheetId(), asTrackingId() (+31 more)

### Community 5 - "api/package.json"
Cohesion: 0.06
Nodes (31): class-transformer, class-validator, google-auth-library, googleapis, jest, @nestjs/authentication, @nestjs/cli, @nestjs/common (+23 more)

### Community 6 - "db/package.json"
Cohesion: 0.06
Nodes (31): dependencies, @nestjs/authentication, @prisma/client, devDependencies, prisma, tsx, @types/node, typescript (+23 more)

### Community 7 - "worker/src/app.module.ts"
Cohesion: 0.08
Nodes (22): AppModule, Module, BossService, Injectable, PRISMA, PrismaModule, Global, Module (+14 more)

### Community 8 - "proxyToApi"
Cohesion: 0.10
Nodes (36): LoginBody, POST(), POST(), POST(), DELETE(), PATCH(), RouteContext, UpdateEmployerBody (+28 more)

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
Nodes (20): dependencies, class-transformer, class-validator, cookie-parser, google-auth-library, googleapis, @nestjs/authentication, @nestjs/common (+12 more)

### Community 13 - "AuthService"
Cohesion: 0.14
Nodes (11): AuthController, Body, Controller, HttpCode, Post, Res, UseGuards, AuthService (+3 more)

### Community 14 - "frontend/package.json"
Cohesion: 0.11
Nodes (17): @time-tracking/shared, @types/node, typescript, name, private, version, @base-ui/react, class-variance-authority (+9 more)

### Community 15 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, declaration, declarationMap, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, lib, module (+8 more)

### Community 16 - "dependencies"
Cohesion: 0.12
Nodes (17): dependencies, class-transformer, class-validator, google-auth-library, googleapis, @nestjs/authentication, @nestjs/common, @nestjs/core (+9 more)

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
Nodes (10): HttpMetricsInterceptor, Injectable, MetricsController, Controller, Get, MetricsModule, Module, MetricsService (+2 more)

### Community 40 - "terminus.stub.ts"
Cohesion: 0.20
Nodes (7): Get, HealthCheck(), HealthCheckService, PrismaHealthIndicator, TerminusModule, Injectable, Module

### Community 41 - "EmployersController"
Cohesion: 0.15
Nodes (11): EmployersController, Body, Controller, Delete, Get, HttpCode, Param, Patch (+3 more)

### Community 42 - "AuthUser"
Cohesion: 0.11
Nodes (21): AuthUser, CurrentUser, ProjectsController, Body, Controller, Delete, Get, HttpCode (+13 more)

### Community 43 - "QueueService"
Cohesion: 0.12
Nodes (6): QueueModule, Global, Module, MemoryJob, QueueService, Injectable

### Community 44 - "SPEC — Bezpieczeństwo i auth"
Cohesion: 0.18
Nodes (10): Cel / zakres względem dokumentacji, Kryteria akceptacji, Nie wolno, Norma implementacji, Poza zakresem, SPEC — Bezpieczeństwo i auth, Wolno, Wymagania (+2 more)

### Community 45 - "api/src/app.module.ts"
Cohesion: 0.28
Nodes (8): AuthModule, Module, EmployersModule, Module, ProjectsModule, Module, TrackingModule, Module

### Community 46 - "tracking.controller.ts"
Cohesion: 0.22
Nodes (5): AuthGuard, Injectable, StartTrackingDto, IsNotEmpty, IsUUID

### Community 47 - "EmployersService"
Cohesion: 0.32
Nodes (5): EmployersService, createHarness(), EmployerRow, toView(), Injectable

### Community 48 - "ProjectsService"
Cohesion: 0.27
Nodes (5): ProjectsService, createHarness(), ProjectRow, toView(), Injectable

### Community 49 - "PrismaService"
Cohesion: 0.16
Nodes (6): PrismaModule, Global, Module, PrismaService, Injectable, TrackingWithIntervals

### Community 50 - "SPEC — Frontend / UX"
Cohesion: 0.18
Nodes (10): Cel / zakres względem dokumentacji, Kryteria akceptacji, Nie wolno, Norma implementacji, Poza zakresem, SPEC — Frontend / UX, Wolno, Wymagania (+2 more)

### Community 51 - "projects.controller.ts"
Cohesion: 0.12
Nodes (16): CreateProjectDto, IsNotEmpty, IsOptional, IsString, IsUrl, IsUUID, MaxLength, MinLength (+8 more)

### Community 52 - "SPEC — Integracja Sheets"
Cohesion: 0.18
Nodes (10): Cel / zakres względem dokumentacji, Kryteria akceptacji, Nie wolno, Norma implementacji, Poza zakresem, SPEC — Integracja Sheets, Wolno, Wymagania (+2 more)

### Community 54 - "employers.controller.ts"
Cohesion: 0.18
Nodes (10): CreateEmployerDto, IsNotEmpty, IsString, MaxLength, MinLength, IsNotEmpty, IsString, MaxLength (+2 more)

### Community 56 - "Integracja Google Sheets — Time Tracking App"
Cohesion: 0.20
Nodes (9): Integracja Google Sheets — Time Tracking App, Joby, Niezawodność, OAuth, Port i adaptery, Poza v1, Rola, Szablon arkusza (v1) (+1 more)

### Community 57 - "auth.service.ts"
Cohesion: 0.22
Nodes (10): ACCESS_COOKIE, AUTH_COOKIE_PATH, JWT_ACCESS_TTL, JWT_REFRESH_TTL, REFRESH_COOKIE, AuthedRequest, LoginDto, IsNotEmpty (+2 more)

### Community 58 - "api.integration.spec.ts"
Cohesion: 0.12
Nodes (10): AppModule, Module, bootstrap(), PinoLogger, cookieJarFromResponse(), hasCookie(), login(), SessionBody (+2 more)

### Community 59 - "health.controller.ts"
Cohesion: 0.32
Nodes (5): HealthController, Controller, HealthModule, Module, @nestjs/terminus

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

### Community 67 - "devDependencies"
Cohesion: 0.20
Nodes (10): devDependencies, jest, @nestjs/cli, @nestjs/schematics, @nestjs/testing, prisma, ts-jest, @types/jest (+2 more)

### Community 68 - "Architektura — Time Tracking App"
Cohesion: 0.20
Nodes (9): Architektura — Time Tracking App, Cel dokumentu, Integracja Sheets (niezawodność), Moduły (logiczne), Monorepo i pakiety, Persistence, Procesy i granice, Stack (zatwierdzony na poziomie architektury) (+1 more)

### Community 69 - "Observability — Time Tracking App"
Cohesion: 0.22
Nodes (8): Filary v1, Granice względem innych docs, Health, Instrumentacja, Logi, Metryki, Observability — Time Tracking App, Poza zakresem v1

### Community 70 - "Strategia testów — Time Tracking App"
Cohesion: 0.25
Nodes (7): Coverage i CI, Integracja i worker, Krytyczna ścieżka E2E (v1), Poza zakresem v1 (testy), Strategia testów — Time Tracking App, Warstwy, Zasada ewolucji

### Community 71 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, start, test, test:cov, test:watch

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

## Knowledge Gaps
- **558 isolated node(s):** `$schema`, `collection`, `sourceRoot`, `deleteOutDir`, `name` (+553 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 714 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cookie-parser` connect `api.integration.spec.ts` to `api/package.json`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **Why does `AuthUser` connect `AuthUser` to `EmployersController`, `AuthService`, `tracking.controller.ts`, `projects.controller.ts`, `employers.controller.ts`, `auth.service.ts`?**
  _High betweenness centrality (0.017) - this node is a cross-community bridge._
- **Why does `PrismaService` connect `PrismaService` to `AuthService`, `EmployersService`, `ProjectsService`, `auth.service.ts`, `api.integration.spec.ts`, `health.controller.ts`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **What connects `$schema`, `collection`, `sourceRoot` to the rest of the system?**
  _558 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `worker/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.06896551724137931 - nodes in this community are weakly interconnected._
- **Should `scripts` be split into smaller, more focused modules?**
  _Cohesion score 0.048726467331118496 - nodes in this community are weakly interconnected._
- **Should `shared/src/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0792156862745098 - nodes in this community are weakly interconnected._