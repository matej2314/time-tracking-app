# Graph Report - frontend  (2026-12-11)

## Corpus Check
- 103 files · ~45,654 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: .ttf 3, (none) 2, .dev 1)

## Summary
- 547 nodes · 1298 edges · 21 communities (19 shown, 1 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c5acb136`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- cookieHeaderFrom
- projects-panel.tsx
- package.json
- app-shell.tsx
- apiFetch
- summary-panel.tsx
- ui-session.ts
- day-feed-list.tsx
- components.json
- use-day-feed.ts
- compilerOptions
- helpers.ts
- home/page.tsx
- app/layout.tsx
- sheets/page.tsx
- ProjectTasksDialog
- sheets/callback/route.ts
- E2E (Playwright)
- Kryteria sukcesu v1 — dowody
- postcss.config.mjs

## God Nodes (most connected - your core abstractions)
1. `cookieHeaderFrom()` - 70 edges
2. `proxyToApi()` - 65 edges
3. `apiFetch()` - 47 edges
4. `react` - 37 edges
5. `compilerOptions` - 17 edges
6. `Button()` - 16 edges
7. `zod` - 15 edges
8. `sonner` - 14 edges
9. `cn` - 13 edges
10. `ProjectsPanel()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `HomePage()` --calls--> `proxyToApi()`  [EXTRACTED]
  src/app/(app)/home/page.tsx → src/lib/api.ts
- `HomePage()` --calls--> `cookieHeaderFrom()`  [EXTRACTED]
  src/app/(app)/home/page.tsx → src/lib/cookies.ts
- `AppLayout()` --calls--> `decideUiSession()`  [EXTRACTED]
  src/app/(app)/layout.tsx → src/lib/ui-session.ts
- `SheetsPage()` --calls--> `proxyToApi()`  [EXTRACTED]
  src/app/(app)/sheets/page.tsx → src/lib/api.ts
- `SheetsPage()` --calls--> `cookieHeaderFrom()`  [EXTRACTED]
  src/app/(app)/sheets/page.tsx → src/lib/cookies.ts

## Import Cycles
- None detected.

## Communities (21 total, 1 thin omitted)

### Community 0 - "cookieHeaderFrom"
Cohesion: 0.05
Nodes (69): zod, DELETE(), RouteContext, CreateApiKeyBody, GET(), POST(), GET(), redirectRelative() (+61 more)

### Community 1 - "projects-panel.tsx"
Cohesion: 0.08
Nodes (46): cn, lucide-react, react, sonner, metadata, metadata, GoogleSignInLink(), GoogleSignInLinkProps (+38 more)

### Community 2 - "package.json"
Cohesion: 0.05
Nodes (43): dependencies, @base-ui/react, class-variance-authority, cn, @iconify/react, lucide-react, next, react (+35 more)

### Community 3 - "app-shell.tsx"
Cohesion: 0.07
Nodes (27): AppShell(), logout(), UserMenu(), NAV, buildMonthCells(), DatePicker(), selectDay(), formatDisplay() (+19 more)

### Community 4 - "apiFetch"
Cohesion: 0.09
Nodes (37): ApiKeysDialog(), confirmDelete(), createKey(), deleteKey(), errorMessage(), formatCreatedAt(), EmployersPanel(), createEmployer() (+29 more)

### Community 5 - "summary-panel.tsx"
Cohesion: 0.11
Nodes (23): asIntervals(), EMPTY_INTERVALS, metadata, SummaryPage(), Table(), TableBody(), TableCell(), TableHead() (+15 more)

### Community 6 - "ui-session.ts"
Cohesion: 0.12
Nodes (18): GET(), redirectRelative(), GET(), redirectHomeAfterClear(), redirectRelative(), safeNextPath(), AppLayout(), metadata (+10 more)

### Community 7 - "day-feed-list.tsx"
Cohesion: 0.17
Nodes (16): @iconify/react, Collapse(), confirmDelete(), DayFeedList(), errorMessage(), formatClock(), formatDuration(), DailyStatsBlock() (+8 more)

### Community 8 - "components.json"
Cohesion: 0.09
Nodes (21): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+13 more)

### Community 9 - "use-day-feed.ts"
Cohesion: 0.24
Nodes (17): isInLocalDay(), localDayBounds(), DayFeedClientEvent, DayFeedListItem, DayFeedRemoveEvent, DayFeedUpsertEvent, loadDaySnapshot(), isIntervalType() (+9 more)

### Community 10 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, baseUrl, esModuleInterop, incremental, isolatedModules, jsx, lib (+12 more)

### Community 11 - "helpers.ts"
Cohesion: 0.19
Nodes (7): E2E_USER, expandDailyStats(), expandDayFeed(), loginAsDemo(), stopIfActive(), COOKIE_BASE, @playwright/test

### Community 12 - "home/page.tsx"
Cohesion: 0.18
Nodes (14): HomePage(), metadata, formatDuration(), segmentLabel(), sessionWithDateIntervals(), TrackingPanel(), call(), projectsFromBody() (+6 more)

### Community 13 - "app/layout.tsx"
Cohesion: 0.21
Nodes (14): RootLayout(), sora, sourceSans, viewport, readCookieRaw(), readDomTheme(), ThemeMenuSwitch(), applyTheme() (+6 more)

### Community 14 - "sheets/page.tsx"
Cohesion: 0.20
Nodes (9): nextConfig, next, asSheetsList(), EMPTY_SHEETS, metadata, SheetsPage(), CatalogSheet, SheetsListResult (+1 more)

### Community 15 - "ProjectTasksDialog"
Cohesion: 0.27
Nodes (11): errorMessage(), isDirty(), newDraftKey(), ProjectTasksDialog(), addRow(), confirmDeleteSaved(), patchTasks(), removeLocal() (+3 more)

### Community 16 - "sheets/callback/route.ts"
Cohesion: 0.36
Nodes (8): CookieJar, GET(), redirectHome(), redirectRelative(), NEST_TO_QUERY, SheetsOauthQueryCode, sheetsOauthQueryFromGoogleError(), sheetsOauthQueryFromNestBody()

### Community 17 - "E2E (Playwright)"
Cohesion: 0.40
Nodes (4): E2E (Playwright), Uruchomienie, Wymagania, Zakres v1

### Community 18 - "Kryteria sukcesu v1 — dowody"
Cohesion: 0.50
Nodes (3): Komendy bramki jakości (lokalnie / CI bez Google), Kryteria sukcesu v1 — dowody, Poza zakresem (świadomie — nie rozszerzać)

## Knowledge Gaps
- **151 isolated node(s):** `$schema`, `style`, `rsc`, `tsx`, `config` (+146 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 192 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `projects-panel.tsx` to `cookieHeaderFrom`, `package.json`, `app-shell.tsx`, `summary-panel.tsx`, `ui-session.ts`, `day-feed-list.tsx`, `use-day-feed.ts`, `home/page.tsx`, `app/layout.tsx`, `sheets/page.tsx`?**
  _High betweenness centrality (0.238) - this node is a cross-community bridge._
- **Why does `cookieHeaderFrom()` connect `cookieHeaderFrom` to `projects-panel.tsx`, `summary-panel.tsx`, `ui-session.ts`, `home/page.tsx`, `sheets/page.tsx`, `sheets/callback/route.ts`?**
  _High betweenness centrality (0.097) - this node is a cross-community bridge._
- **Why does `apiFetch()` connect `apiFetch` to `projects-panel.tsx`, `app-shell.tsx`, `summary-panel.tsx`, `day-feed-list.tsx`, `use-day-feed.ts`, `home/page.tsx`, `ProjectTasksDialog`?**
  _High betweenness centrality (0.091) - this node is a cross-community bridge._
- **What connects `$schema`, `style`, `rsc` to the rest of the system?**
  _151 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `cookieHeaderFrom` be split into smaller, more focused modules?**
  _Cohesion score 0.05326460481099656 - nodes in this community are weakly interconnected._
- **Should `projects-panel.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07721518987341772 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.045454545454545456 - nodes in this community are weakly interconnected._