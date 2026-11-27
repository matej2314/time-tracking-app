# Graph Report - time-tracking-app  (2026-11-27)

## Corpus Check
- 106 files · ~14,198 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 6, .example 1, .css 1)

## Summary
- 872 nodes · 1270 edges · 57 communities (52 shown, 4 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 28 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6d73868c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- AuthService
- QueueService
- worker/package.json
- package.json
- shared/src/index.ts
- api/package.json
- db/package.json
- worker/src/app.module.ts
- proxyToApi
- components.json
- compilerOptions
- my_notes.md
- dependencies
- TrackingService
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
- PinoLogger
- EmployersController
- ProjectsController
- ProjectsService
- CurrentUser
- api/src/app.module.ts
- AuthUser
- PrismaService
- EmployersService
- auth.service.ts
- health.controller.ts
- CreateProjectDto
- UpdateProjectDto
- CatalogPanel
- CreateEmployerDto
- UpdateEmployerDto
- StartTrackingDto

## God Nodes (most connected - your core abstractions)
1. `AuthUser` - 29 edges
2. `proxyToApi()` - 26 edges
3. `cookieHeaderFrom()` - 23 edges
4. `CurrentUser` - 21 edges
5. `QueueService` - 18 edges
6. `TrackingService` - 18 edges
7. `compilerOptions` - 17 edges
8. `AuthService` - 16 edges
9. `compilerOptions` - 16 edges
10. `PrismaService` - 15 edges

## Surprising Connections (you probably didn't know these)
- `TrackingPanel()` --calls--> `sessionWorkDurationMs()`  [EXTRACTED]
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

## Communities (57 total, 4 thin omitted)

### Community 0 - "AuthService"
Cohesion: 0.11
Nodes (14): AuthController, Body, Controller, HttpCode, Post, Res, UseGuards, AuthService (+6 more)

### Community 1 - "QueueService"
Cohesion: 0.12
Nodes (6): QueueModule, Global, Module, MemoryJob, QueueService, Injectable

### Community 2 - "worker/package.json"
Cohesion: 0.04
Nodes (45): devDependencies, jest, @nestjs/cli, @nestjs/schematics, @nestjs/testing, prisma, ts-jest, @types/jest (+37 more)

### Community 3 - "package.json"
Cohesion: 0.05
Nodes (39): description, devDependencies, eslint, @eslint/js, globals, @types/node, typescript, typescript-eslint (+31 more)

### Community 4 - "shared/src/index.ts"
Cohesion: 0.08
Nodes (36): formatDuration(), pauseDurationMs(), Project, TrackingPanel(), asEmployerId(), asProjectId(), asSheetId(), asTrackingId() (+28 more)

### Community 5 - "api/package.json"
Cohesion: 0.06
Nodes (31): class-transformer, class-validator, google-auth-library, googleapis, jest, @nestjs/authentication, @nestjs/cli, @nestjs/common (+23 more)

### Community 6 - "db/package.json"
Cohesion: 0.06
Nodes (31): dependencies, @nestjs/authentication, @prisma/client, devDependencies, prisma, tsx, @types/node, typescript (+23 more)

### Community 7 - "worker/src/app.module.ts"
Cohesion: 0.08
Nodes (20): AppModule, Module, BossService, Injectable, PRISMA, PrismaModule, Global, Module (+12 more)

### Community 8 - "proxyToApi"
Cohesion: 0.13
Nodes (28): LoginBody, POST(), POST(), POST(), DELETE(), PATCH(), RouteContext, UpdateEmployerBody (+20 more)

### Community 9 - "components.json"
Cohesion: 0.09
Nodes (21): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+13 more)

### Community 10 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, baseUrl, esModuleInterop, incremental, isolatedModules, jsx, lib (+12 more)

### Community 11 - "my_notes.md"
Cohesion: 0.10
Nodes (20): API #, Architektura #, AUTH #, Deployment #, Development #, Employer ##, Encje i relacje#, Frontend # (+12 more)

### Community 12 - "dependencies"
Cohesion: 0.10
Nodes (20): dependencies, class-transformer, class-validator, cookie-parser, google-auth-library, googleapis, @nestjs/authentication, @nestjs/common (+12 more)

### Community 13 - "TrackingService"
Cohesion: 0.26
Nodes (5): createHarness(), IntervalRow, TrackingRow, TrackingService, Injectable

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
Nodes (8): Dev bez compose (osobne procesy), Jakość, MCP / Jenkins, Prisma Studio, Stack lokalny (compose + seed), Time Tracking App (PoC), Wymagania, Ścieżka demo

### Community 26 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, start, test, test:cov, test:watch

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

### Community 40 - "PinoLogger"
Cohesion: 0.20
Nodes (5): AppModule, Module, bootstrap(), PinoLogger, cookie-parser

### Community 41 - "EmployersController"
Cohesion: 0.16
Nodes (11): EmployersController, Body, Controller, Delete, Get, HttpCode, Param, Patch (+3 more)

### Community 42 - "ProjectsController"
Cohesion: 0.18
Nodes (11): ProjectsController, Body, Controller, Delete, Get, HttpCode, Param, Patch (+3 more)

### Community 43 - "ProjectsService"
Cohesion: 0.22
Nodes (5): ProjectsService, createHarness(), ProjectRow, toView(), Injectable

### Community 44 - "CurrentUser"
Cohesion: 0.22
Nodes (9): CurrentUser, TrackingController, Body, Controller, Get, HttpCode, Post, Res (+1 more)

### Community 45 - "api/src/app.module.ts"
Cohesion: 0.28
Nodes (8): AuthModule, Module, EmployersModule, Module, ProjectsModule, Module, TrackingModule, Module

### Community 46 - "AuthUser"
Cohesion: 0.42
Nodes (4): AuthedRequest, AuthGuard, Injectable, AuthUser

### Community 47 - "PrismaService"
Cohesion: 0.18
Nodes (6): PrismaModule, Global, Module, PrismaService, Injectable, TrackingWithIntervals

### Community 48 - "EmployersService"
Cohesion: 0.32
Nodes (5): EmployersService, createHarness(), EmployerRow, toView(), Injectable

### Community 49 - "auth.service.ts"
Cohesion: 0.33
Nodes (6): ACCESS_COOKIE, AUTH_COOKIE_PATH, JWT_ACCESS_TTL, JWT_REFRESH_TTL, REFRESH_COOKIE, jwtSecret()

### Community 50 - "health.controller.ts"
Cohesion: 0.22
Nodes (7): HealthController, Controller, Get, HealthModule, Module, HealthCheck, @nestjs/terminus

### Community 51 - "CreateProjectDto"
Cohesion: 0.22
Nodes (8): CreateProjectDto, IsNotEmpty, IsOptional, IsString, IsUrl, IsUUID, MaxLength, MinLength

### Community 52 - "UpdateProjectDto"
Cohesion: 0.22
Nodes (8): IsNotEmpty, IsOptional, IsString, IsUrl, IsUUID, MaxLength, MinLength, UpdateProjectDto

### Community 53 - "CatalogPanel"
Cohesion: 0.36
Nodes (8): CatalogPanel(), createEmployer(), createProject(), deleteEmployer(), deleteProject(), refresh(), Employer, Project

### Community 54 - "CreateEmployerDto"
Cohesion: 0.33
Nodes (5): CreateEmployerDto, IsNotEmpty, IsString, MaxLength, MinLength

### Community 55 - "UpdateEmployerDto"
Cohesion: 0.33
Nodes (5): IsNotEmpty, IsString, MaxLength, MinLength, UpdateEmployerDto

### Community 56 - "StartTrackingDto"
Cohesion: 0.50
Nodes (3): StartTrackingDto, IsNotEmpty, IsUUID

## Knowledge Gaps
- **403 isolated node(s):** `$schema`, `collection`, `sourceRoot`, `deleteOutDir`, `name` (+398 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 528 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/terminus` connect `health.controller.ts` to `api/package.json`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Why does `AuthUser` connect `AuthUser` to `AuthService`, `EmployersController`, `ProjectsController`, `CurrentUser`, `auth.service.ts`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **Why does `PrismaService` connect `PrismaService` to `EmployersService`, `auth.service.ts`, `health.controller.ts`, `ProjectsService`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **What connects `$schema`, `collection`, `sourceRoot` to the rest of the system?**
  _403 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AuthService` be split into smaller, more focused modules?**
  _Cohesion score 0.11384615384615385 - nodes in this community are weakly interconnected._
- **Should `QueueService` be split into smaller, more focused modules?**
  _Cohesion score 0.11695906432748537 - nodes in this community are weakly interconnected._
- **Should `worker/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.043478260869565216 - nodes in this community are weakly interconnected._