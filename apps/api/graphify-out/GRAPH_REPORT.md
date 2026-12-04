# Graph Report - api  (2026-12-04)

## Corpus Check
- 81 files · ~15,389 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 2, .dev 1)

## Summary
- 555 nodes · 1081 edges · 27 communities (23 shown, 3 thin omitted)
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
- terminus.stub.ts
- EmployersService
- devDependencies
- compilerOptions
- scripts
- http-exception.filter.ts
- main.ts
- MetricsService
- nest-cli.json
- tsconfig.build.json
- setup-env.cjs
- pretest-integration-db.sh
- posttest-integration-db.sh
- DayFeedHub

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 52 edges
2. `AuthUser` - 40 edges
3. `CurrentUser` - 28 edges
4. `QueueService` - 22 edges
5. `PrismaService` - 21 edges
6. `TrackingService` - 20 edges
7. `AuthService` - 19 edges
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

## Communities (27 total, 3 thin omitted)

### Community 0 - "AuthUser"
Cohesion: 0.08
Nodes (30): AuthedRequest, AuthGuard, bearerTokenFrom(), demoUser, Injectable, apiAccessKeyMatches(), AuthUser, CurrentUser (+22 more)

### Community 1 - "@nestjs/common"
Cohesion: 0.07
Nodes (32): @nestjs/common, @nestjs/terminus, AuthModule, Module, BusItem, DayFeedModule, Module, EmployersModule (+24 more)

### Community 2 - "api.integration.spec.ts"
Cohesion: 0.12
Nodes (16): @nestjs/authentication, @nestjs/testing, @prisma/client, AppModule, Module, ACCESS_COOKIE, AUTH_COOKIE_PATH, JWT_ACCESS_TTL (+8 more)

### Community 3 - "QueueService"
Cohesion: 0.07
Nodes (19): pg-boss, MemoryJob, QueueService, Injectable, SheetsController, Controller, Delete, Get (+11 more)

### Community 4 - "AuthService"
Cohesion: 0.13
Nodes (11): AuthController, Body, Controller, HttpCode, Post, Req, Res, UseGuards (+3 more)

### Community 5 - "sheets-oauth.service.ts"
Cohesion: 0.10
Nodes (23): google-auth-library, rootEnvFilePaths(), findMonorepoRoot(), ENV_GOOGLE_CLIENT_ID, ENV_GOOGLE_CLIENT_SECRET, ENV_GOOGLE_REDIRECT_URI, ENV_GOOGLE_REFRESH_TOKEN, GOOGLE_ENV_FILENAME (+15 more)

### Community 6 - "TrackingService"
Cohesion: 0.22
Nodes (7): createHarness(), IntervalRow, projectId, TrackingRow, userId, TrackingService, Injectable

### Community 7 - "class-validator"
Cohesion: 0.05
Nodes (35): IsEmail, class-validator, LoginDto, IsNotEmpty, IsString, MinLength, RegisterDto, IsString (+27 more)

### Community 8 - "ProjectsService"
Cohesion: 0.26
Nodes (6): ProjectsService, createHarness(), ProjectRow, SheetRow, toView(), Injectable

### Community 9 - "intervals.service.ts"
Cohesion: 0.06
Nodes (28): IsBooleanString, IsIn, IsInt, IsISO8601, Min, class-transformer, ApiEnv, IsNotEmpty (+20 more)

### Community 10 - "package.json"
Cohesion: 0.10
Nodes (19): files, name, private, version, jest, @nestjs/cli, @nestjs/config, @nestjs/platform-express (+11 more)

### Community 11 - "dependencies"
Cohesion: 0.10
Nodes (20): dependencies, class-transformer, class-validator, cookie-parser, google-auth-library, @nestjs/authentication, @nestjs/common, @nestjs/config (+12 more)

### Community 12 - "terminus.stub.ts"
Cohesion: 0.20
Nodes (7): Get, HealthCheck(), HealthCheckService, PrismaHealthIndicator, TerminusModule, Injectable, Module

### Community 13 - "EmployersService"
Cohesion: 0.12
Nodes (16): EmployersController, Body, Controller, Delete, Get, HttpCode, Param, Patch (+8 more)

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
Cohesion: 0.26
Nodes (7): Catch, ErrorEnvelope, isErrorEnvelope(), HttpEnvelopeFilter, normalizeMessage(), toEnvelope(), bootstrap()

### Community 18 - "main.ts"
Cohesion: 0.18
Nodes (5): cookie-parser, @nestjs/core, pino, reflect-metadata, PinoLogger

### Community 19 - "MetricsService"
Cohesion: 0.12
Nodes (12): Header, prom-client, rxjs, HttpMetricsInterceptor, Injectable, MetricsController, Controller, Get (+4 more)

### Community 20 - "nest-cli.json"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 21 - "tsconfig.build.json"
Cohesion: 0.50
Nodes (3): ./tsconfig.json, exclude, extends

### Community 26 - "DayFeedHub"
Cohesion: 0.14
Nodes (8): DayFeedController, Controller, UseGuards, DayFeedHub, userA, userB, Injectable, Sse

## Knowledge Gaps
- **103 isolated node(s):** `$schema`, `collection`, `sourceRoot`, `deleteOutDir`, `name` (+98 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 252 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `@nestjs/common` to `AuthUser`, `api.integration.spec.ts`, `QueueService`, `sheets-oauth.service.ts`, `TrackingService`, `ProjectsService`, `intervals.service.ts`, `package.json`, `terminus.stub.ts`, `EmployersService`, `http-exception.filter.ts`, `main.ts`, `MetricsService`?**
  _High betweenness centrality (0.408) - this node is a cross-community bridge._
- **Why does `AuthUser` connect `AuthUser` to `api.integration.spec.ts`, `QueueService`, `AuthService`, `intervals.service.ts`, `EmployersService`, `DayFeedHub`?**
  _High betweenness centrality (0.124) - this node is a cross-community bridge._
- **Why does `dependencies` connect `dependencies` to `package.json`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._
- **What connects `$schema`, `collection`, `sourceRoot` to the rest of the system?**
  _103 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AuthUser` be split into smaller, more focused modules?**
  _Cohesion score 0.0822746521476104 - nodes in this community are weakly interconnected._
- **Should `@nestjs/common` be split into smaller, more focused modules?**
  _Cohesion score 0.07474747474747474 - nodes in this community are weakly interconnected._
- **Should `api.integration.spec.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11576354679802955 - nodes in this community are weakly interconnected._