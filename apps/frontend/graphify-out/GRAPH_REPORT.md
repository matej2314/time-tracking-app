# Graph Report - frontend  (2026-12-01)

## Corpus Check
- 48 files · ~8,002 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 2, .css 1)

## Summary
- 278 nodes · 493 edges · 14 communities (11 shown, 2 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `744667dd`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- cookieHeaderFrom
- package.json
- dropdown-menu.tsx
- react
- summary-panel.tsx
- dialog.tsx
- components.json
- compilerOptions
- dependencies
- refresh
- tracking-panel.tsx
- app/layout.tsx
- postcss.config.mjs

## God Nodes (most connected - your core abstractions)
1. `cookieHeaderFrom()` - 37 edges
2. `proxyToApi()` - 36 edges
3. `react` - 22 edges
4. `compilerOptions` - 17 edges
5. `cn` - 10 edges
6. `Button()` - 10 edges
7. `zod` - 8 edges
8. `refresh()` - 7 edges
9. `CatalogEmployer` - 7 edges
10. `SummaryPanel()` - 7 edges

## Surprising Connections (you probably didn't know these)
- `SummaryPage()` --calls--> `proxyToApi()`  [EXTRACTED]
  src/app/(app)/summary/page.tsx → src/lib/api.ts
- `SummaryPage()` --calls--> `cookieHeaderFrom()`  [EXTRACTED]
  src/app/(app)/summary/page.tsx → src/lib/cookies.ts
- `POST()` --calls--> `proxyToApi()`  [EXTRACTED]
  src/app/api/auth/login/route.ts → src/lib/api.ts
- `EmployersPage()` --calls--> `proxyToApi()`  [EXTRACTED]
  src/app/(app)/employers/page.tsx → src/lib/api.ts
- `EmployersPage()` --calls--> `cookieHeaderFrom()`  [EXTRACTED]
  src/app/(app)/employers/page.tsx → src/lib/cookies.ts

## Import Cycles
- None detected.

## Communities (14 total, 2 thin omitted)

### Community 0 - "cookieHeaderFrom"
Cohesion: 0.10
Nodes (38): zod, LoginBody, POST(), POST(), POST(), DELETE(), PATCH(), RouteContext (+30 more)

### Community 1 - "package.json"
Cohesion: 0.06
Nodes (29): nextConfig, devDependencies, tailwindcss, @tailwindcss/postcss, @types/node, @types/react, @types/react-dom, typescript (+21 more)

### Community 3 - "react"
Cohesion: 0.17
Nodes (17): react, AuthTab, LoginForm(), Input(), Label(), CatalogEmployer, CatalogProject, EmployersPanel() (+9 more)

### Community 4 - "summary-panel.tsx"
Cohesion: 0.12
Nodes (19): asIntervals(), EMPTY_INTERVALS, SummaryPage(), Table(), TableBody(), TableCell(), TableHead(), TableHeader() (+11 more)

### Community 5 - "dialog.tsx"
Cohesion: 0.12
Nodes (9): class-variance-authority, AppShell(), NAV, readTheme(), Theme, ThemeToggle(), toggle(), Button() (+1 more)

### Community 6 - "components.json"
Cohesion: 0.09
Nodes (21): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+13 more)

### Community 7 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, baseUrl, esModuleInterop, incremental, isolatedModules, jsx, lib (+12 more)

### Community 8 - "dependencies"
Cohesion: 0.15
Nodes (13): dependencies, @base-ui/react, class-variance-authority, cn, @iconify/react, lucide-react, next, react (+5 more)

### Community 9 - "refresh"
Cohesion: 0.36
Nodes (8): CatalogPanel(), createEmployer(), createProject(), deleteEmployer(), deleteProject(), refresh(), Employer, Project

### Community 10 - "tracking-panel.tsx"
Cohesion: 0.36
Nodes (6): formatDuration(), segmentLabel(), sessionWithDateIntervals(), TrackingPanel(), TrackingAction, TrackingProjectOption

### Community 11 - "app/layout.tsx"
Cohesion: 0.33
Nodes (3): sora, sourceSans, ThemeScript()

## Knowledge Gaps
- **101 isolated node(s):** `$schema`, `style`, `rsc`, `tsx`, `config` (+96 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 147 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `cookieHeaderFrom`, `package.json`, `dropdown-menu.tsx`, `summary-panel.tsx`, `dialog.tsx`, `refresh`, `tracking-panel.tsx`, `app/layout.tsx`?**
  _High betweenness centrality (0.346) - this node is a cross-community bridge._
- **Why does `dependencies` connect `dependencies` to `package.json`?**
  _High betweenness centrality (0.070) - this node is a cross-community bridge._
- **Why does `cookieHeaderFrom()` connect `cookieHeaderFrom` to `react`, `summary-panel.tsx`?**
  _High betweenness centrality (0.067) - this node is a cross-community bridge._
- **What connects `$schema`, `style`, `rsc` to the rest of the system?**
  _101 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `cookieHeaderFrom` be split into smaller, more focused modules?**
  _Cohesion score 0.0957372466806429 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.06451612903225806 - nodes in this community are weakly interconnected._
- **Should `dropdown-menu.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06896551724137931 - nodes in this community are weakly interconnected._