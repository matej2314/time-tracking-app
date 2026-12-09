# Graph Report - frontend  (2026-12-09)

## Corpus Check
- 89 files · ~39,296 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: .ttf 3, (none) 2, .dev 1)

## Summary
- 445 nodes · 1002 edges · 18 communities (16 shown, 1 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4e26c6fc`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- cookieHeaderFrom
- projects-panel.tsx
- package.json
- react
- use-day-feed.ts
- dropdown-menu.tsx
- components.json
- summary-panel.tsx
- apiFetch
- compilerOptions
- app/layout.tsx
- day-feed-list.tsx
- helpers.ts
- sheets/callback/route.ts
- E2E (Playwright)
- Kryteria sukcesu v1 — dowody
- postcss.config.mjs

## God Nodes (most connected - your core abstractions)
1. `cookieHeaderFrom()` - 63 edges
2. `proxyToApi()` - 58 edges
3. `apiFetch()` - 36 edges
4. `react` - 32 edges
5. `compilerOptions` - 17 edges
6. `zod` - 13 edges
7. `Button()` - 13 edges
8. `sonner` - 12 edges
9. `cn` - 11 edges
10. `ProjectsPanel()` - 11 edges

## Surprising Connections (you probably didn't know these)
- `HomePage()` --calls--> `proxyToApi()`  [EXTRACTED]
  src/app/(app)/home/page.tsx → src/lib/api.ts
- `HomePage()` --calls--> `cookieHeaderFrom()`  [EXTRACTED]
  src/app/(app)/home/page.tsx → src/lib/cookies.ts
- `AppLayout()` --calls--> `proxyToApi()`  [EXTRACTED]
  src/app/(app)/layout.tsx → src/lib/api.ts
- `AppLayout()` --calls--> `cookieHeaderFrom()`  [EXTRACTED]
  src/app/(app)/layout.tsx → src/lib/cookies.ts
- `SummaryPage()` --calls--> `proxyToApi()`  [EXTRACTED]
  src/app/(app)/summary/page.tsx → src/lib/api.ts

## Import Cycles
- None detected.

## Communities (18 total, 1 thin omitted)

### Community 0 - "cookieHeaderFrom"
Cohesion: 0.05
Nodes (63): zod, GET(), redirectRelative(), GET(), LoginBody, POST(), POST(), GET() (+55 more)

### Community 1 - "projects-panel.tsx"
Cohesion: 0.08
Nodes (23): cn, lucide-react, sonner, GoogleSignInLink(), GoogleSignInLinkProps, AuthTab, LoginForm(), LoginFormProps (+15 more)

### Community 2 - "package.json"
Cohesion: 0.05
Nodes (43): dependencies, @base-ui/react, class-variance-authority, cn, @iconify/react, lucide-react, next, react (+35 more)

### Community 3 - "react"
Cohesion: 0.11
Nodes (24): nextConfig, next, react, metadata, metadata, metadata, metadata, asIntervals() (+16 more)

### Community 4 - "use-day-feed.ts"
Cohesion: 0.21
Nodes (19): isInLocalDay(), localDayBounds(), DayFeedClientEvent, DayFeedListItem, DayFeedRemoveEvent, DayFeedUpsertEvent, loadDaySnapshot(), isIntervalType() (+11 more)

### Community 5 - "dropdown-menu.tsx"
Cohesion: 0.10
Nodes (12): AppLayout(), loginFromMeBody(), metadata, AppShell(), logout(), UserMenu(), NAV, buttonVariants (+4 more)

### Community 6 - "components.json"
Cohesion: 0.09
Nodes (21): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+13 more)

### Community 7 - "summary-panel.tsx"
Cohesion: 0.14
Nodes (16): Table(), TableBody(), TableCell(), TableHead(), TableHeader(), TableRow(), buildQuery(), errorMessage() (+8 more)

### Community 8 - "apiFetch"
Cohesion: 0.18
Nodes (21): EmployersPanel(), createEmployer(), deleteEmployer(), handleOpenChange(), refresh(), resetForm(), errorMessage(), displayEmployerName() (+13 more)

### Community 9 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, baseUrl, esModuleInterop, incremental, isolatedModules, jsx, lib (+12 more)

### Community 10 - "app/layout.tsx"
Cohesion: 0.19
Nodes (15): RootLayout(), sora, sourceSans, viewport, readCookieRaw(), readDomTheme(), ThemeMenuSwitch(), applyTheme() (+7 more)

### Community 11 - "day-feed-list.tsx"
Cohesion: 0.13
Nodes (24): @iconify/react, HomePage(), metadata, Collapse(), confirmDelete(), DayFeedList(), errorMessage(), formatClock() (+16 more)

### Community 13 - "helpers.ts"
Cohesion: 0.24
Nodes (6): E2E_USER, expandDailyStats(), expandDayFeed(), loginAsDemo(), stopIfActive(), @playwright/test

### Community 14 - "sheets/callback/route.ts"
Cohesion: 0.36
Nodes (8): CookieJar, GET(), redirectHome(), redirectRelative(), NEST_TO_QUERY, SheetsOauthQueryCode, sheetsOauthQueryFromGoogleError(), sheetsOauthQueryFromNestBody()

### Community 15 - "E2E (Playwright)"
Cohesion: 0.40
Nodes (4): E2E (Playwright), Uruchomienie, Wymagania, Zakres v1

### Community 16 - "Kryteria sukcesu v1 — dowody"
Cohesion: 0.50
Nodes (3): Komendy bramki jakości (lokalnie / CI bez Google), Kryteria sukcesu v1 — dowody, Poza zakresem (świadomie — nie rozszerzać)

## Knowledge Gaps
- **133 isolated node(s):** `$schema`, `style`, `rsc`, `tsx`, `config` (+128 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 172 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `projects-panel.tsx`, `package.json`, `use-day-feed.ts`, `dropdown-menu.tsx`, `summary-panel.tsx`, `app/layout.tsx`, `day-feed-list.tsx`?**
  _High betweenness centrality (0.237) - this node is a cross-community bridge._
- **Why does `cookieHeaderFrom()` connect `cookieHeaderFrom` to `day-feed-list.tsx`, `react`, `dropdown-menu.tsx`, `sheets/callback/route.ts`?**
  _High betweenness centrality (0.100) - this node is a cross-community bridge._
- **Why does `proxyToApi()` connect `cookieHeaderFrom` to `day-feed-list.tsx`, `react`, `dropdown-menu.tsx`, `sheets/callback/route.ts`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._
- **What connects `$schema`, `style`, `rsc` to the rest of the system?**
  _133 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `cookieHeaderFrom` be split into smaller, more focused modules?**
  _Cohesion score 0.05399625768511093 - nodes in this community are weakly interconnected._
- **Should `projects-panel.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08235294117647059 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.045454545454545456 - nodes in this community are weakly interconnected._