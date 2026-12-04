# Graph Report - frontend  (2026-12-04)

## Corpus Check
- 68 files · ~12,549 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: .ttf 3, (none) 2, .dev 1)

## Summary
- 343 nodes · 655 edges · 18 communities (15 shown, 2 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f08aa1e6`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- cookieHeaderFrom
- react
- package.json
- summary-panel.tsx
- components.json
- compilerOptions
- use-day-feed.ts
- dropdown-menu.tsx
- tracking-panel.tsx
- dependencies
- app/layout.tsx
- sheets/page.tsx
- EmployersPanel
- ProjectsPanel
- E2E (Playwright)
- Kryteria sukcesu v1 — dowody
- postcss.config.mjs

## God Nodes (most connected - your core abstractions)
1. `cookieHeaderFrom()` - 45 edges
2. `proxyToApi()` - 44 edges
3. `react` - 25 edges
4. `compilerOptions` - 17 edges
5. `Button()` - 11 edges
6. `cn` - 10 edges
7. `zod` - 9 edges
8. `CatalogEmployer` - 7 edges
9. `EmployersPanel()` - 7 edges
10. `ProjectsPanel()` - 7 edges

## Surprising Connections (you probably didn't know these)
- `HomePage()` --calls--> `proxyToApi()`  [EXTRACTED]
  src/app/(app)/home/page.tsx → src/lib/api.ts
- `HomePage()` --calls--> `cookieHeaderFrom()`  [EXTRACTED]
  src/app/(app)/home/page.tsx → src/lib/cookies.ts
- `SummaryPage()` --calls--> `proxyToApi()`  [EXTRACTED]
  src/app/(app)/summary/page.tsx → src/lib/api.ts
- `SummaryPage()` --calls--> `cookieHeaderFrom()`  [EXTRACTED]
  src/app/(app)/summary/page.tsx → src/lib/cookies.ts
- `POST()` --calls--> `proxyToApi()`  [EXTRACTED]
  src/app/api/auth/login/route.ts → src/lib/api.ts

## Import Cycles
- None detected.

## Communities (18 total, 2 thin omitted)

### Community 0 - "cookieHeaderFrom"
Cohesion: 0.08
Nodes (46): zod, LoginBody, POST(), POST(), POST(), POST(), RegisterBody, DELETE() (+38 more)

### Community 1 - "react"
Cohesion: 0.07
Nodes (26): cn, react, AppShell(), NAV, AuthTab, LoginForm(), LoginFormProps, readTheme() (+18 more)

### Community 2 - "package.json"
Cohesion: 0.06
Nodes (33): E2E_USER, loginAsDemo(), devDependencies, @playwright/test, tailwindcss, @tailwindcss/postcss, @types/node, @types/react (+25 more)

### Community 3 - "summary-panel.tsx"
Cohesion: 0.12
Nodes (21): asIntervals(), EMPTY_INTERVALS, SummaryPage(), Table(), TableBody(), TableCell(), TableHead(), TableHeader() (+13 more)

### Community 4 - "components.json"
Cohesion: 0.09
Nodes (21): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+13 more)

### Community 5 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, baseUrl, esModuleInterop, incremental, isolatedModules, jsx, lib (+12 more)

### Community 6 - "use-day-feed.ts"
Cohesion: 0.27
Nodes (14): isInLocalDay(), localDayBounds(), DayFeedList(), formatClock(), formatDuration(), DayFeedListItem, DayFeedUpsertEvent, loadDaySnapshot() (+6 more)

### Community 8 - "tracking-panel.tsx"
Cohesion: 0.30
Nodes (11): HomePage(), formatDuration(), segmentLabel(), sessionWithDateIntervals(), TrackingPanel(), call(), projectsFromBody(), sessionFromActive() (+3 more)

### Community 9 - "dependencies"
Cohesion: 0.15
Nodes (13): dependencies, @base-ui/react, class-variance-authority, cn, @iconify/react, lucide-react, next, react (+5 more)

### Community 10 - "app/layout.tsx"
Cohesion: 0.22
Nodes (6): nextConfig, next, sora, sourceSans, viewport, ThemeScript()

### Community 11 - "sheets/page.tsx"
Cohesion: 0.43
Nodes (5): errorMessage(), SheetsPanel(), deleteSheet(), CatalogSheet, SheetStatus

### Community 12 - "EmployersPanel"
Cohesion: 0.57
Nodes (7): EmployersPanel(), createEmployer(), deleteEmployer(), handleOpenChange(), refresh(), resetForm(), errorMessage()

### Community 13 - "ProjectsPanel"
Cohesion: 0.57
Nodes (7): errorMessage(), ProjectsPanel(), createProject(), deleteProject(), handleOpenChange(), refresh(), resetForm()

### Community 14 - "E2E (Playwright)"
Cohesion: 0.40
Nodes (4): E2E (Playwright), Uruchomienie, Wymagania, Zakres v1

### Community 15 - "Kryteria sukcesu v1 — dowody"
Cohesion: 0.50
Nodes (3): Komendy bramki jakości (lokalnie / CI bez Google), Kryteria sukcesu v1 — dowody, Poza zakresem (świadomie — nie rozszerzać)

## Knowledge Gaps
- **116 isolated node(s):** `$schema`, `style`, `rsc`, `tsx`, `config` (+111 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 158 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `cookieHeaderFrom`, `package.json`, `summary-panel.tsx`, `use-day-feed.ts`, `dropdown-menu.tsx`, `tracking-panel.tsx`, `app/layout.tsx`, `sheets/page.tsx`?**
  _High betweenness centrality (0.344) - this node is a cross-community bridge._
- **Why does `cookieHeaderFrom()` connect `cookieHeaderFrom` to `tracking-panel.tsx`, `sheets/page.tsx`, `summary-panel.tsx`?**
  _High betweenness centrality (0.073) - this node is a cross-community bridge._
- **Why does `proxyToApi()` connect `cookieHeaderFrom` to `tracking-panel.tsx`, `sheets/page.tsx`, `summary-panel.tsx`?**
  _High betweenness centrality (0.069) - this node is a cross-community bridge._
- **What connects `$schema`, `style`, `rsc` to the rest of the system?**
  _116 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `cookieHeaderFrom` be split into smaller, more focused modules?**
  _Cohesion score 0.07785547785547786 - nodes in this community are weakly interconnected._
- **Should `react` be split into smaller, more focused modules?**
  _Cohesion score 0.07407407407407407 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.05668016194331984 - nodes in this community are weakly interconnected._