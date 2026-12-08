# Graph Report - frontend  (2026-12-08)

## Corpus Check
- 80 files · ~37,253 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: .ttf 3, (none) 2, .dev 1)

## Summary
- 413 nodes · 886 edges · 19 communities (17 shown, 1 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ffd35de9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- cookieHeaderFrom
- projects-panel.tsx
- package.json
- export-panel.tsx
- use-day-feed.ts
- dropdown-menu.tsx
- components.json
- summary-panel.tsx
- apiFetch
- compilerOptions
- app/layout.tsx
- tracking-panel.tsx
- dependencies
- @playwright/test
- sheets/callback/route.ts
- E2E (Playwright)
- Kryteria sukcesu v1 — dowody
- postcss.config.mjs

## God Nodes (most connected - your core abstractions)
1. `cookieHeaderFrom()` - 57 edges
2. `proxyToApi()` - 52 edges
3. `react` - 29 edges
4. `apiFetch()` - 29 edges
5. `compilerOptions` - 17 edges
6. `cn` - 11 edges
7. `Button()` - 11 edges
8. `ProjectsPanel()` - 11 edges
9. `useDayFeed()` - 11 edges
10. `bindSource()` - 11 edges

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

## Communities (19 total, 1 thin omitted)

### Community 0 - "cookieHeaderFrom"
Cohesion: 0.06
Nodes (58): zod, GET(), redirectRelative(), GET(), LoginBody, POST(), POST(), GET() (+50 more)

### Community 1 - "projects-panel.tsx"
Cohesion: 0.08
Nodes (27): cn, lucide-react, react, sonner, GoogleSignInLink(), GoogleSignInLinkProps, AuthTab, LoginForm() (+19 more)

### Community 2 - "package.json"
Cohesion: 0.07
Nodes (29): devDependencies, @playwright/test, tailwindcss, @tailwindcss/postcss, @types/node, @types/react, @types/react-dom, typescript (+21 more)

### Community 3 - "export-panel.tsx"
Cohesion: 0.12
Nodes (20): nextConfig, next, metadata, metadata, AppLayout(), loginFromMeBody(), metadata, metadata (+12 more)

### Community 4 - "use-day-feed.ts"
Cohesion: 0.19
Nodes (20): isInLocalDay(), localDayBounds(), DayFeedList(), formatClock(), formatDuration(), DayFeedListItem, DayFeedUpsertEvent, loadDaySnapshot() (+12 more)

### Community 5 - "dropdown-menu.tsx"
Cohesion: 0.11
Nodes (10): @iconify/react, AppShell(), logout(), UserMenu(), NAV, buttonVariants, DropdownMenu(), DropdownMenuContent() (+2 more)

### Community 6 - "components.json"
Cohesion: 0.09
Nodes (21): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+13 more)

### Community 7 - "summary-panel.tsx"
Cohesion: 0.14
Nodes (16): Table(), TableBody(), TableCell(), TableHead(), TableHeader(), TableRow(), buildQuery(), errorMessage() (+8 more)

### Community 8 - "apiFetch"
Cohesion: 0.19
Nodes (20): EmployersPanel(), createEmployer(), deleteEmployer(), handleOpenChange(), refresh(), resetForm(), errorMessage(), displayEmployerName() (+12 more)

### Community 9 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, baseUrl, esModuleInterop, incremental, isolatedModules, jsx, lib (+12 more)

### Community 10 - "app/layout.tsx"
Cohesion: 0.21
Nodes (14): RootLayout(), sora, sourceSans, viewport, readCookieRaw(), readDomTheme(), ThemeMenuSwitch(), applyTheme() (+6 more)

### Community 11 - "tracking-panel.tsx"
Cohesion: 0.27
Nodes (12): HomePage(), metadata, formatDuration(), segmentLabel(), sessionWithDateIntervals(), TrackingPanel(), call(), projectsFromBody() (+4 more)

### Community 12 - "dependencies"
Cohesion: 0.14
Nodes (14): dependencies, @base-ui/react, class-variance-authority, cn, @iconify/react, lucide-react, next, react (+6 more)

### Community 13 - "@playwright/test"
Cohesion: 0.29
Nodes (3): E2E_USER, loginAsDemo(), @playwright/test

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
- **128 isolated node(s):** `$schema`, `style`, `rsc`, `tsx`, `config` (+123 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 167 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `projects-panel.tsx` to `cookieHeaderFrom`, `package.json`, `export-panel.tsx`, `use-day-feed.ts`, `dropdown-menu.tsx`, `summary-panel.tsx`, `app/layout.tsx`, `tracking-panel.tsx`?**
  _High betweenness centrality (0.246) - this node is a cross-community bridge._
- **Why does `cookieHeaderFrom()` connect `cookieHeaderFrom` to `tracking-panel.tsx`, `export-panel.tsx`, `sheets/callback/route.ts`?**
  _High betweenness centrality (0.098) - this node is a cross-community bridge._
- **Why does `proxyToApi()` connect `cookieHeaderFrom` to `tracking-panel.tsx`, `export-panel.tsx`, `sheets/callback/route.ts`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **What connects `$schema`, `style`, `rsc` to the rest of the system?**
  _128 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `cookieHeaderFrom` be split into smaller, more focused modules?**
  _Cohesion score 0.06265432098765432 - nodes in this community are weakly interconnected._
- **Should `projects-panel.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07581453634085213 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._