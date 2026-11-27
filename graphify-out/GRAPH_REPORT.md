# Graph Report - time-tracking-app  (2026-11-27)

## Corpus Check
- 81 files · ~9,295 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 6, .example 1, .css 1)

## Summary
- 679 nodes · 904 edges · 41 communities (35 shown, 4 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 11 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `99c363b1`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- AuthUser
- api/src/app.module.ts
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
- api/src/main.ts

## God Nodes (most connected - your core abstractions)
1. `AuthUser` - 19 edges
2. `TrackingService` - 18 edges
3. `compilerOptions` - 17 edges
4. `AuthService` - 16 edges
5. `proxyToApi()` - 16 edges
6. `compilerOptions` - 16 edges
7. `scripts` - 14 edges
8. `PrismaService` - 13 edges
9. `cookieHeaderFrom()` - 13 edges
10. `CurrentUser` - 11 edges

## Surprising Connections (you probably didn't know these)
- `TrackingPanel()` --calls--> `sessionWorkDurationMs()`  [EXTRACTED]
  apps/frontend/src/components/tracking-panel.tsx → packages/shared/src/session.ts
- `createHarness()` --calls--> `TrackingService`  [EXTRACTED]
  apps/api/src/tracking/tracking.service.test.ts → apps/api/src/tracking/tracking.service.ts
- `POST()` --calls--> `proxyToApi()`  [EXTRACTED]
  apps/frontend/src/app/api/auth/login/route.ts → apps/frontend/src/lib/api.ts
- `POST()` --calls--> `proxyToApi()`  [EXTRACTED]
  apps/frontend/src/app/api/auth/logout/route.ts → apps/frontend/src/lib/api.ts
- `POST()` --calls--> `cookieHeaderFrom()`  [EXTRACTED]
  apps/frontend/src/app/api/auth/logout/route.ts → apps/frontend/src/lib/cookies.ts

## Import Cycles
- None detected.

## Communities (41 total, 4 thin omitted)

### Community 0 - "AuthUser"
Cohesion: 0.06
Nodes (37): ACCESS_COOKIE, AUTH_COOKIE_PATH, JWT_ACCESS_TTL, JWT_REFRESH_TTL, REFRESH_COOKIE, AuthController, Body, Controller (+29 more)

### Community 1 - "api/src/app.module.ts"
Cohesion: 0.06
Nodes (27): AuthModule, Module, HealthController, Controller, Get, HealthModule, Module, PrismaModule (+19 more)

### Community 2 - "worker/package.json"
Cohesion: 0.04
Nodes (44): devDependencies, jest, @nestjs/cli, @nestjs/schematics, @nestjs/testing, prisma, ts-jest, @types/jest (+36 more)

### Community 3 - "package.json"
Cohesion: 0.05
Nodes (39): description, devDependencies, eslint, @eslint/js, globals, @types/node, typescript, typescript-eslint (+31 more)

### Community 4 - "shared/src/index.ts"
Cohesion: 0.11
Nodes (28): formatDuration(), pauseDurationMs(), Project, TrackingPanel(), asEmployerId(), asProjectId(), asSheetId(), asTrackingId() (+20 more)

### Community 5 - "api/package.json"
Cohesion: 0.06
Nodes (30): class-transformer, class-validator, google-auth-library, googleapis, jest, @nestjs/authentication, @nestjs/cli, @nestjs/common (+22 more)

### Community 6 - "db/package.json"
Cohesion: 0.06
Nodes (31): dependencies, @nestjs/authentication, @prisma/client, devDependencies, prisma, tsx, @types/node, typescript (+23 more)

### Community 7 - "worker/src/app.module.ts"
Cohesion: 0.11
Nodes (14): AppModule, Module, BossService, Injectable, PRISMA, PrismaModule, Global, Module (+6 more)

### Community 8 - "proxyToApi"
Cohesion: 0.20
Nodes (15): LoginBody, POST(), POST(), POST(), GET(), ACTIONS, POST(), StartBody (+7 more)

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
Cohesion: 0.11
Nodes (19): dependencies, class-transformer, class-validator, cookie-parser, google-auth-library, googleapis, @nestjs/authentication, @nestjs/common (+11 more)

### Community 13 - "TrackingService"
Cohesion: 0.24
Nodes (6): createHarness(), IntervalRow, TrackingRow, TrackingService, Injectable, vitest

### Community 14 - "frontend/package.json"
Cohesion: 0.11
Nodes (17): @time-tracking/shared, @types/node, typescript, name, private, version, @base-ui/react, class-variance-authority (+9 more)

### Community 15 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, declaration, declarationMap, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, lib, module (+8 more)

### Community 16 - "dependencies"
Cohesion: 0.12
Nodes (16): dependencies, class-transformer, class-validator, google-auth-library, googleapis, @nestjs/authentication, @nestjs/common, @nestjs/core (+8 more)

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
Cohesion: 0.18
Nodes (10): exports, files, main, name, private, scripts, build, dev (+2 more)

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

### Community 40 - "api/src/main.ts"
Cohesion: 0.40
Nodes (3): AppModule, Module, cookie-parser

## Knowledge Gaps
- **377 isolated node(s):** `$schema`, `collection`, `sourceRoot`, `deleteOutDir`, `name` (+372 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 445 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `TrackingService` to `AuthUser`, `package.json`, `shared/src/index.ts`, `worker/src/app.module.ts`?**
  _High betweenness centrality (0.214) - this node is a cross-community bridge._
- **Why does `@nestjs/terminus` connect `api/src/app.module.ts` to `api/package.json`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **Why does `react` connect `react` to `proxyToApi`, `layout.tsx`, `shared/src/index.ts`, `frontend/package.json`?**
  _High betweenness centrality (0.082) - this node is a cross-community bridge._
- **What connects `$schema`, `collection`, `sourceRoot` to the rest of the system?**
  _377 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AuthUser` be split into smaller, more focused modules?**
  _Cohesion score 0.06223358908780904 - nodes in this community are weakly interconnected._
- **Should `api/src/app.module.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06037414965986394 - nodes in this community are weakly interconnected._
- **Should `worker/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.044444444444444446 - nodes in this community are weakly interconnected._