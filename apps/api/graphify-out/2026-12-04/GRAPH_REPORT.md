# Graph Report - api  (2026-12-04)

## Corpus Check
- 81 files · ~15,330 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 2, .dev 1)

## Summary
- 554 nodes · 1079 edges · 26 communities (21 shown, 4 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 36 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ec77a066`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- AuthUser
- @nestjs/common
- api.integration.spec.ts
- QueueService
- AuthService
- sheets-oauth.service.ts
- TrackingService
- class-validator
- ProjectsService
- intervals.service.ts
- package.json
- dependencies
- health.controller.ts
- EmployersService
- devDependencies
- compilerOptions
- scripts
- http-exception.filter.ts
- PinoLogger
- main.ts
- nest-cli.json
- tsconfig.build.json
- setup-env.cjs
- pretest-integration-db.sh
- posttest-integration-db.sh

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 52 edges
2. `AuthUser` - 40 edges
3. `CurrentUser` - 28 edges
4. `QueueService` - 22 edges
5. `PrismaService` - 21 edges
6. `AuthService` - 19 edges
7. `TrackingService` - 19 edges
8. `AuthGuard` - 14 edges
9. `EmployersService` - 14 edges
10. `ProjectsService` - 14 edges

## Surprising Connections (you probably didn't know these)
- `createHarness()` --calls--> `EmployersService`  [EXTRACTED]
  src/employers/employers.service.spec.ts → src/employers/employers.service.ts
- `bootstrap()` --calls--> `PinoLogger`  [EXTRACTED]
  src/main.ts → src/logging/pino-logger.ts
- `createHarness()` --calls--> `ProjectsService`  [EXTRACTED]
  src/projects/projects.service.spec.ts → src/projects/projects.service.ts
- `createHarness()` --calls--> `SheetsService`  [EXTRACTED]
  src/sheets/sheets.service.spec.ts → src/sheets/sheets.service.ts
- `createHarness()` --calls--> `TrackingService`  [EXTRACTED]
  src/tracking/tracking.service.spec.ts → src/tracking/tracking.service.ts

## Import Cycles
- None detected.

## Communities (26 total, 4 thin omitted)

### Community 0 - "AuthUser"
Cohesion: 0.08
Nodes (34): AuthedRequest, AuthGuard, demoUser, Injectable, AuthUser, CurrentUser, CreateEmployerDto, IsNotEmpty (+26 more)

### Community 1 - "@nestjs/common"
Cohesion: 0.07
Nodes (33): Header, @nestjs/common, prom-client, rxjs, AuthModule, Module, BusItem, DayFeedModule (+25 more)

### Community 2 - "api.integration.spec.ts"
Cohesion: 0.08
Nodes (23): @nestjs/authentication, @nestjs/testing, @prisma/client, AppModule, Module, ACCESS_COOKIE, AUTH_COOKIE_PATH, JWT_ACCESS_TTL (+15 more)

### Community 3 - "QueueService"
Cohesion: 0.07
Nodes (18): pg-boss, MemoryJob, QueueService, Injectable, SheetsController, Controller, Delete, HttpCode (+10 more)

### Community 4 - "AuthService"
Cohesion: 0.08
Nodes (20): IsEmail, AuthController, Body, Controller, HttpCode, Post, Req, Res (+12 more)

### Community 5 - "sheets-oauth.service.ts"
Cohesion: 0.10
Nodes (23): google-auth-library, rootEnvFilePaths(), findMonorepoRoot(), ENV_GOOGLE_CLIENT_ID, ENV_GOOGLE_CLIENT_SECRET, ENV_GOOGLE_REDIRECT_URI, ENV_GOOGLE_REFRESH_TOKEN, GOOGLE_ENV_FILENAME (+15 more)

### Community 6 - "TrackingService"
Cohesion: 0.10
Nodes (15): DayFeedController, Controller, UseGuards, DayFeedHub, userA, userB, Injectable, createHarness() (+7 more)

### Community 7 - "class-validator"
Cohesion: 0.06
Nodes (29): IsBooleanString, class-transformer, class-validator, ApiEnv, IsNotEmpty, IsOptional, IsString, validateApiEnv() (+21 more)

### Community 8 - "ProjectsService"
Cohesion: 0.11
Nodes (17): ProjectsController, Body, Controller, Delete, Get, HttpCode, Param, Patch (+9 more)

### Community 9 - "intervals.service.ts"
Cohesion: 0.08
Nodes (21): IsIn, IsInt, IsISO8601, Min, INTERVAL_PAGE_SIZES, IntervalPageSize, ListIntervalsQueryDto, IsOptional (+13 more)

### Community 10 - "package.json"
Cohesion: 0.10
Nodes (19): files, name, private, version, jest, @nestjs/cli, @nestjs/config, @nestjs/platform-express (+11 more)

### Community 11 - "dependencies"
Cohesion: 0.10
Nodes (20): dependencies, class-transformer, class-validator, cookie-parser, google-auth-library, @nestjs/authentication, @nestjs/common, @nestjs/config (+12 more)

### Community 12 - "health.controller.ts"
Cohesion: 0.12
Nodes (12): @nestjs/terminus, HealthController, Controller, Get, HealthModule, Module, HealthCheck(), HealthCheckService (+4 more)

### Community 13 - "EmployersService"
Cohesion: 0.28
Nodes (5): EmployersService, createHarness(), EmployerRow, toView(), Injectable

### Community 14 - "devDependencies"
Cohesion: 0.17
Nodes (12): devDependencies, jest, @nestjs/cli, @nestjs/schematics, @nestjs/testing, prisma, ts-jest, @types/cookie-parser (+4 more)

### Community 15 - "compilerOptions"
Cohesion: 0.17
Nodes (11): ../../tsconfig.base.json, compilerOptions, emitDecoratorMetadata, experimentalDecorators, incremental, outDir, rootDir, tsBuildInfoFile (+3 more)

### Community 16 - "scripts"
Cohesion: 0.20
Nodes (10): scripts, build, dev, posttest:integration, pretest:integration, start, test, test:cov (+2 more)

### Community 17 - "http-exception.filter.ts"
Cohesion: 0.33
Nodes (4): ErrorEnvelope, isErrorEnvelope(), normalizeMessage(), toEnvelope()

### Community 19 - "main.ts"
Cohesion: 0.33
Nodes (6): Catch, cookie-parser, @nestjs/core, reflect-metadata, HttpEnvelopeFilter, bootstrap()

### Community 20 - "nest-cli.json"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 21 - "tsconfig.build.json"
Cohesion: 0.50
Nodes (3): ./tsconfig.json, exclude, extends

## Knowledge Gaps
- **103 isolated node(s):** `$schema`, `collection`, `sourceRoot`, `deleteOutDir`, `name` (+98 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 252 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `@nestjs/common` to `AuthUser`, `api.integration.spec.ts`, `QueueService`, `sheets-oauth.service.ts`, `TrackingService`, `ProjectsService`, `intervals.service.ts`, `package.json`, `health.controller.ts`, `EmployersService`, `http-exception.filter.ts`, `PinoLogger`, `main.ts`?**
  _High betweenness centrality (0.408) - this node is a cross-community bridge._
- **Why does `AuthUser` connect `AuthUser` to `api.integration.spec.ts`, `QueueService`, `AuthService`, `TrackingService`, `ProjectsService`, `intervals.service.ts`?**
  _High betweenness centrality (0.125) - this node is a cross-community bridge._
- **Why does `dependencies` connect `dependencies` to `package.json`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._
- **What connects `$schema`, `collection`, `sourceRoot` to the rest of the system?**
  _103 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AuthUser` be split into smaller, more focused modules?**
  _Cohesion score 0.07595628415300547 - nodes in this community are weakly interconnected._
- **Should `@nestjs/common` be split into smaller, more focused modules?**
  _Cohesion score 0.06892230576441102 - nodes in this community are weakly interconnected._
- **Should `api.integration.spec.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08013937282229965 - nodes in this community are weakly interconnected._