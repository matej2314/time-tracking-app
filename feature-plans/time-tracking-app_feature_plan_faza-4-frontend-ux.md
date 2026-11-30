# Time Tracking App — feature plan: Faza 4 Frontend / UX

**Kotwica major:** Faza 4 — Frontend / UX pierwszej kompletnej wersji (kroki 4.1–4.5)  
**Wyjątek sesji:** FAZA 0 — trzy propozycje layoutu (HTML/CSS) w `docs/mockups/` przed pracami z major 4.1+  
**Źródła:** `docs/frontend_ux.md`, `docs/architektura_katalogi_pliki.md`, `docs/dokumentacja_komunikacji.md`, `docs/brand_types.md`; `spec/SPEC-FRONTEND.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-GRANICE.md`; major `time-tracking-app_major_plan.md`  
**Plik:** `feature-plans/time-tracking-app_feature_plan_faza-4-frontend-ux.md`  
**Statusy kroków:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | FAZA 0 (mockupy) + cała Faza 4 major (shell/DS → /home → katalog → /summary → BFF/features) |
| Poza zakresem | Faza 5 (E2E Playwright, unit expansion poza konieczne); Google login UI; i18n; rejestracja w produkcie; Storybook / visual regression; MCP |
| Decyzje HOW (wywiad) | (1) Hierarchia FAZA 0–5 jak uzgodniono. (2) Mockup `main`: login + zakładka rejestracji **tylko wizualnie** (submit disabled / hint „poza v1”). (3) DoD FAZA 0: w `docs/mockups/**` zostaje **jedna** propozycja na dany widok — niezatwierdzone usuwa prowadzący; pozostałe pliki = źródło prawdy układu/designu dla FAZA 1+. (4) Warianty nazwane `a` / `b` / `c`. |
| Pass rozwojowy | (1) BFF `GET /api/intervals` przed UI `/summary` (FAZA 4 KROK 1→2). (2) Nowy kod UI od razu w `features/*`; major 4.5 = audit + usunięcie starych paneli. (3) Szkielet tras + redirect `/tracking`→`/home` w FAZA 1. Brak przesunięć między fazami major. |
| Biblioteki | Next.js 16 `next/font/google`: `Sora` + `Source_Sans_3` (Context7 `/vercel/next.js` v16 — CSS variables na `<html>`). Dark mode: class `dark` na `html` + `localStorage` (bez nowej zależności; spójne z `@custom-variant dark` w `globals.css`). shadcn: `npx shadcn@latest add button input label select table dialog dropdown-menu separator` (MCP shadcn, styl `base-nova` z `components.json`). Zod w BFF. |

---

## Założenia

- Normy: `SPEC-FRONTEND` F-1…F-7; `SPEC-KOMUNIKACJA` F-11 (paginacja intervals); `SPEC-GRANICE` (BFF cienki, `features/`).
- Stan wyjściowy: login `/`, tracking+katalog na `/tracking`, BFF auth/employers/projects/tracking (+ Sheets OAuth proxy), API `GET /intervals` gotowe, brak BFF intervals, Geist zamiast Sora/Source Sans 3, brak shella/nav/dark toggle, `features/*` puste.
- FAZA 1+ **startuje dopiero gdy DoD FAZA 0 jest spełnione** (jedna propozycja na widok w mockups). Implementacja layoutu **odtwarza** pozostałe mockupy (nie inventuje równoległego DS).
- Rejestracja: wyłącznie w mockupach; produkt v1 = login (seed). Zakładka register w React — opcjonalny stub UI bez endpointu, albo sam login zgodny z wybranym mockupem (bez submitu rejestracji).
- Typy: bez `any`; envelope błędów `{ message, code? }` na UI; query intervals walidowane Zodem w BFF.
- Testy: bez wymogu unitów komponentów (`SPEC-FRONTEND`); BFF intervals — smoke / bezpieczny parse query wystarczy jeśli brak istniejącego wzorca testów BFF.

---

## FAZA 0 — Trzy propozycje layoutu (HTML/CSS)

**Mapowanie major:** brak (wyjątek przed 4.1).  
**Status fazy (informacyjnie):** `WYKONANY` — SoT layoutu: `docs/mockups/main/c/`, `docs/mockups/pages/c/`.

### KROK 1 — `docs/mockups/main/`: auth × a/b/c

**Status:** `WYKONANY`

**Cel:** Trzy samodzielne mockupy strony głównej (login + wizualna rejestracja) w czystym HTML/CSS, fonty Sora / Source Sans 3, toggle light/dark. Źródło: wyjątek sesji + `docs/frontend_ux.md` (trasa `/`, DS v1).

**Artefakty (nowe):**

- `docs/mockups/main/a/index.html`
- `docs/mockups/main/a/style.css`
- `docs/mockups/main/b/index.html`
- `docs/mockups/main/b/style.css`
- `docs/mockups/main/c/index.html`
- `docs/mockups/main/c/style.css`

**Implementacja — kompletne pliki**

#### `docs/mockups/main/a/style.css`

```css
/* Proposal a — top nav + wide content */
:root {
  --bg: #f4f5f7;
  --fg: #14161a;
  --muted: #5c6570;
  --border: #d8dde3;
  --surface: #ffffff;
  --primary: #1f6f5b;
  --primary-fg: #f4fffb;
  --danger: #b42318;
  --font-display: "Sora", system-ui, sans-serif;
  --font-body: "Source Sans 3", system-ui, sans-serif;
  --radius: 10px;
  --shell-max: 1100px;
}
html.dark {
  --bg: #121417;
  --fg: #eef1f4;
  --muted: #9aa3ad;
  --border: #2a3038;
  --surface: #1a1e24;
  --primary: #3d9b82;
  --primary-fg: #04150f;
  --danger: #f97066;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  min-height: 100vh;
  font-family: var(--font-body);
  color: var(--fg);
  background: var(--bg);
}
h1, h2, h3, .display { font-family: var(--font-display); font-weight: 600; }
a { color: inherit; text-decoration: none; }
.topnav {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  padding: 0.85rem 1.25rem;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
}
.topnav .brand { font-family: var(--font-display); font-weight: 700; margin-right: auto; }
.topnav a { color: var(--muted); font-size: 0.95rem; }
.topnav a.active { color: var(--fg); font-weight: 600; }
.topnav .actions { display: flex; gap: 0.5rem; align-items: center; }
.wrap { max-width: var(--shell-max); margin: 0 auto; padding: 1.5rem 1.25rem 3rem; }
.btn {
  border: 1px solid transparent;
  border-radius: var(--radius);
  padding: 0.55rem 0.9rem;
  font: inherit;
  cursor: pointer;
  background: var(--primary);
  color: var(--primary-fg);
}
.btn.ghost { background: transparent; border-color: var(--border); color: var(--fg); }
.btn:disabled { opacity: 0.45; cursor: not-allowed; }
.field { display: flex; flex-direction: column; gap: 0.35rem; margin-bottom: 0.85rem; font-size: 0.95rem; }
.field input, .field select, .field textarea {
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 0.6rem 0.75rem;
  background: var(--surface);
  color: var(--fg);
  font: inherit;
}
.auth {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 1.5rem;
}
.auth-panel {
  width: min(420px, 100%);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: calc(var(--radius) + 4px);
  padding: 1.5rem;
}
.tabs { display: flex; gap: 0.5rem; margin-bottom: 1.25rem; }
.tabs button {
  flex: 1;
  border: 1px solid var(--border);
  background: transparent;
  border-radius: var(--radius);
  padding: 0.5rem;
  font: inherit;
  cursor: pointer;
  color: var(--muted);
}
.tabs button.active { color: var(--fg); border-color: var(--fg); font-weight: 600; }
.panel[hidden] { display: none; }
.hint { color: var(--muted); font-size: 0.85rem; margin-top: 0.75rem; }
.timer {
  text-align: center;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 1.5rem;
  margin: 1rem 0;
}
.timer .digits {
  font-variant-numeric: tabular-nums;
  font-size: 3rem;
  letter-spacing: 0.04em;
  margin: 0.4rem 0;
}
.grid-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; }
.table { width: 100%; border-collapse: collapse; background: var(--surface); }
.table th, .table td { border-bottom: 1px solid var(--border); padding: 0.75rem 0.6rem; text-align: left; font-size: 0.95rem; }
.table th { color: var(--muted); font-weight: 600; }
.filters { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 0.75rem; margin-bottom: 1rem; }
.list li {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.65rem 0;
  border-bottom: 1px solid var(--border);
}
.muted { color: var(--muted); }
.error { color: var(--danger); font-size: 0.9rem; }
.pager { display: flex; gap: 0.5rem; align-items: center; margin-top: 1rem; flex-wrap: wrap; }
```
#### `docs/mockups/main/a/index.html`

```html
<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Auth — propozycja a</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700&family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <script>
    (function () {
      var stored = localStorage.getItem("tt-theme");
      if (stored === "dark" || (!stored && matchMedia("(prefers-color-scheme: dark)").matches)) {
        document.documentElement.classList.add("dark");
      }
    })();
    function toggleTheme() {
      var dark = document.documentElement.classList.toggle("dark");
      localStorage.setItem("tt-theme", dark ? "dark" : "light");
    }
    function showAuth(which) {
      document.getElementById("panel-login").hidden = which !== "login";
      document.getElementById("panel-register").hidden = which !== "register";
      document.getElementById("tab-login").classList.toggle("active", which === "login");
      document.getElementById("tab-register").classList.toggle("active", which === "register");
    }
  </script>
  <div class="auth"><div class="auth-panel">
    <h1 class="display">Time Tracking</h1>
    <p class="muted">Propozycja A: top nav, szeroki kontener, auth w panelu centralnym.</p>
    <div class="tabs" role="tablist">
      <button type="button" id="tab-login" class="active" onclick="showAuth('login')">Logowanie</button>
      <button type="button" id="tab-register" onclick="showAuth('register')">Rejestracja</button>
    </div>
    <div id="panel-login" class="panel">
      <form onsubmit="event.preventDefault()">
        <label class="field">Login<input name="login" value="demo" autocomplete="username" /></label>
        <label class="field">Hasło<input name="password" type="password" value="demo1234" autocomplete="current-password" /></label>
        <button class="btn" type="submit">Zaloguj</button>
      </form>
    </div>
    <div id="panel-register" class="panel" hidden>
      <form onsubmit="event.preventDefault()">
        <label class="field">Login<input name="login" autocomplete="username" /></label>
        <label class="field">Hasło<input name="password" type="password" autocomplete="new-password" /></label>
        <label class="field">Powtórz hasło<input name="password2" type="password" autocomplete="new-password" /></label>
        <button class="btn" type="submit" disabled>Utwórz konto</button>
        <p class="hint">Rejestracja tylko wizualnie w mockupie — poza v1 produktu.</p>
      </form>
    </div>
    <p class="hint"><button type="button" class="btn ghost" onclick="toggleTheme()">Toggle light/dark</button></p>
  </div></div>
</body>
</html>
```
#### `docs/mockups/main/b/style.css`

```css
/* Proposal b — sidebar shell */
:root {
  --bg: #eceff3;
  --fg: #111827;
  --muted: #6b7280;
  --border: #cfd6df;
  --surface: #ffffff;
  --primary: #0f4c81;
  --primary-fg: #f5faff;
  --danger: #b42318;
  --sidebar: #152033;
  --sidebar-fg: #d7dee8;
  --font-display: "Sora", system-ui, sans-serif;
  --font-body: "Source Sans 3", system-ui, sans-serif;
  --radius: 8px;
  --sidebar-w: 240px;
}
html.dark {
  --bg: #0e1116;
  --fg: #e5e7eb;
  --muted: #9ca3af;
  --border: #2b3340;
  --surface: #171b22;
  --primary: #5b9bd5;
  --primary-fg: #061018;
  --danger: #f97066;
  --sidebar: #0b1220;
  --sidebar-fg: #cbd5e1;
}
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; font-family: var(--font-body); color: var(--fg); background: var(--bg); }
h1, h2, h3, .display { font-family: var(--font-display); font-weight: 600; }
a { color: inherit; text-decoration: none; }
.app { display: grid; grid-template-columns: var(--sidebar-w) 1fr; min-height: 100vh; }
.sidebar {
  background: var(--sidebar);
  color: var(--sidebar-fg);
  padding: 1.25rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}
.sidebar .brand { font-family: var(--font-display); font-weight: 700; margin-bottom: 1rem; color: #fff; }
.sidebar a { padding: 0.55rem 0.7rem; border-radius: var(--radius); color: var(--sidebar-fg); opacity: 0.85; }
.sidebar a.active, .sidebar a:hover { background: rgba(255,255,255,0.08); opacity: 1; }
.sidebar .foot { margin-top: auto; display: flex; flex-direction: column; gap: 0.5rem; }
.main { padding: 1.5rem 1.75rem 3rem; }
.btn {
  border: 1px solid transparent; border-radius: var(--radius); padding: 0.55rem 0.9rem;
  font: inherit; cursor: pointer; background: var(--primary); color: var(--primary-fg);
}
.btn.ghost { background: transparent; border-color: var(--border); color: var(--fg); }
.btn:disabled { opacity: 0.45; cursor: not-allowed; }
.field { display: flex; flex-direction: column; gap: 0.35rem; margin-bottom: 0.85rem; font-size: 0.95rem; }
.field input, .field select {
  border: 1px solid var(--border); border-radius: var(--radius); padding: 0.6rem 0.75rem;
  background: var(--surface); color: var(--fg); font: inherit;
}
.auth { min-height: 100vh; display: grid; grid-template-columns: minmax(280px, 38%) 1fr; }
.auth-side { background: var(--sidebar); color: #fff; padding: 2.5rem 2rem; display: flex; flex-direction: column; justify-content: center; }
.auth-side p { opacity: 0.8; max-width: 28ch; }
.auth-main { display: grid; place-items: center; padding: 1.5rem; background: var(--bg); }
.auth-panel { width: min(400px, 100%); background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 1.5rem; }
.tabs { display: flex; gap: 0.5rem; margin-bottom: 1.25rem; }
.tabs button { flex: 1; border: 1px solid var(--border); background: transparent; border-radius: var(--radius); padding: 0.5rem; font: inherit; cursor: pointer; color: var(--muted); }
.tabs button.active { color: var(--fg); border-color: var(--fg); font-weight: 600; }
.panel[hidden] { display: none; }
.hint { color: var(--muted); font-size: 0.85rem; margin-top: 0.75rem; }
.timer { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 1.25rem; margin: 1rem 0; display: grid; grid-template-columns: 1fr auto; gap: 1rem; align-items: center; }
.timer .digits { font-variant-numeric: tabular-nums; font-size: 2.6rem; margin: 0; }
.grid-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; }
.table { width: 100%; border-collapse: collapse; background: var(--surface); }
.table th, .table td { border-bottom: 1px solid var(--border); padding: 0.7rem 0.55rem; text-align: left; font-size: 0.95rem; }
.table th { color: var(--muted); }
.filters { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 0.75rem; margin-bottom: 1rem; }
.list li { display: flex; justify-content: space-between; gap: 0.75rem; padding: 0.65rem 0; border-bottom: 1px solid var(--border); }
.muted { color: var(--muted); }
.error { color: var(--danger); font-size: 0.9rem; }
.pager { display: flex; gap: 0.5rem; align-items: center; margin-top: 1rem; flex-wrap: wrap; }
@media (max-width: 860px) {
  .app { grid-template-columns: 1fr; }
  .sidebar { flex-direction: row; flex-wrap: wrap; align-items: center; }
  .sidebar .foot { margin-top: 0; margin-left: auto; flex-direction: row; }
  .auth { grid-template-columns: 1fr; }
  .auth-side { display: none; }
}
```
#### `docs/mockups/main/b/index.html`

```html
<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Auth — propozycja b</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700&family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <script>
    (function () {
      var stored = localStorage.getItem("tt-theme");
      if (stored === "dark" || (!stored && matchMedia("(prefers-color-scheme: dark)").matches)) {
        document.documentElement.classList.add("dark");
      }
    })();
    function toggleTheme() {
      var dark = document.documentElement.classList.toggle("dark");
      localStorage.setItem("tt-theme", dark ? "dark" : "light");
    }
    function showAuth(which) {
      document.getElementById("panel-login").hidden = which !== "login";
      document.getElementById("panel-register").hidden = which !== "register";
      document.getElementById("tab-login").classList.toggle("active", which === "login");
      document.getElementById("tab-register").classList.toggle("active", which === "register");
    }
  </script>
  <div class="auth">
    <aside class="auth-side"><p class="display" style="font-size:1.6rem;margin:0 0 .75rem">Time Tracking</p><p>Neutralny tool do sesji pracy. Layout B: split auth + sidebar w aplikacji.</p></aside>
    <div class="auth-main">
    <h1 class="display">Time Tracking</h1>
    <p class="muted">Propozycja B: split auth + sidebar w aplikacji.</p>
    <div class="tabs" role="tablist">
      <button type="button" id="tab-login" class="active" onclick="showAuth('login')">Logowanie</button>
      <button type="button" id="tab-register" onclick="showAuth('register')">Rejestracja</button>
    </div>
    <div id="panel-login" class="panel">
      <form onsubmit="event.preventDefault()">
        <label class="field">Login<input name="login" value="demo" autocomplete="username" /></label>
        <label class="field">Hasło<input name="password" type="password" value="demo1234" autocomplete="current-password" /></label>
        <button class="btn" type="submit">Zaloguj</button>
      </form>
    </div>
    <div id="panel-register" class="panel" hidden>
      <form onsubmit="event.preventDefault()">
        <label class="field">Login<input name="login" autocomplete="username" /></label>
        <label class="field">Hasło<input name="password" type="password" autocomplete="new-password" /></label>
        <label class="field">Powtórz hasło<input name="password2" type="password" autocomplete="new-password" /></label>
        <button class="btn" type="submit" disabled>Utwórz konto</button>
        <p class="hint">Rejestracja tylko wizualnie w mockupie — poza v1 produktu.</p>
      </form>
    </div>
    <p class="hint"><button type="button" class="btn ghost" onclick="toggleTheme()">Toggle light/dark</button></p>
  </div>
  </div>
</body>
</html>
```
#### `docs/mockups/main/c/style.css`

```css
/* Proposal c — slim top bar, timer-first home */
:root {
  --bg: #f7f7f5;
  --fg: #1a1a1a;
  --muted: #6a6a6a;
  --border: #e2e2de;
  --surface: #ffffff;
  --primary: #c45c26;
  --primary-fg: #fff8f3;
  --danger: #b42318;
  --font-display: "Sora", system-ui, sans-serif;
  --font-body: "Source Sans 3", system-ui, sans-serif;
  --radius: 12px;
  --shell-max: 960px;
}
html.dark {
  --bg: #141413;
  --fg: #f2f2ef;
  --muted: #a3a39c;
  --border: #2c2c29;
  --surface: #1c1c1a;
  --primary: #e07a45;
  --primary-fg: #1a0d06;
  --danger: #f97066;
}
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; font-family: var(--font-body); color: var(--fg); background: var(--bg); }
h1, h2, h3, .display { font-family: var(--font-display); font-weight: 600; }
a { color: inherit; text-decoration: none; }
.topbar {
  display: flex; align-items: center; gap: 1rem;
  padding: 0.55rem 1rem; border-bottom: 1px solid var(--border); background: var(--surface);
}
.topbar .brand { font-family: var(--font-display); font-weight: 700; letter-spacing: -0.02em; }
.topbar nav { display: flex; gap: 0.85rem; margin-left: 1rem; }
.topbar a { font-size: 0.9rem; color: var(--muted); }
.topbar a.active { color: var(--fg); font-weight: 600; }
.topbar .actions { margin-left: auto; display: flex; gap: 0.45rem; }
.wrap { max-width: var(--shell-max); margin: 0 auto; padding: 1.25rem 1rem 3rem; }
.btn {
  border: 1px solid transparent; border-radius: 999px; padding: 0.55rem 1rem;
  font: inherit; cursor: pointer; background: var(--primary); color: var(--primary-fg);
}
.btn.ghost { background: transparent; border-color: var(--border); color: var(--fg); border-radius: var(--radius); }
.btn:disabled { opacity: 0.45; cursor: not-allowed; }
.field { display: flex; flex-direction: column; gap: 0.35rem; margin-bottom: 0.85rem; font-size: 0.95rem; }
.field input, .field select {
  border: 1px solid var(--border); border-radius: var(--radius); padding: 0.65rem 0.8rem;
  background: var(--surface); color: var(--fg); font: inherit;
}
.auth { min-height: 100vh; display: grid; place-items: center; padding: 1.5rem;
  background:
    radial-gradient(ellipse at top, color-mix(in oklab, var(--primary) 12%, transparent), transparent 55%),
    var(--bg);
}
.auth-panel { width: min(440px, 100%); padding: 0.5rem; }
.auth-panel h1 { font-size: 2rem; margin: 0 0 0.35rem; }
.tabs { display: inline-flex; gap: 0.25rem; margin: 1rem 0 1.25rem; background: var(--surface); border: 1px solid var(--border); border-radius: 999px; padding: 0.2rem; }
.tabs button { border: 0; background: transparent; border-radius: 999px; padding: 0.45rem 0.95rem; font: inherit; cursor: pointer; color: var(--muted); }
.tabs button.active { background: var(--fg); color: var(--bg); font-weight: 600; }
.panel[hidden] { display: none; }
.hint { color: var(--muted); font-size: 0.85rem; margin-top: 0.75rem; }
.timer {
  text-align: center; background: var(--surface); border: 1px solid var(--border);
  border-radius: calc(var(--radius) + 6px); padding: 2rem 1.25rem; margin: 0.5rem 0 1.25rem;
}
.timer .label { text-transform: uppercase; letter-spacing: 0.08em; font-size: 0.75rem; color: var(--muted); }
.timer .digits { font-variant-numeric: tabular-nums; font-size: 4rem; margin: 0.5rem 0; font-family: var(--font-display); }
.grid-actions { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.5rem; }
@media (max-width: 720px) { .grid-actions { grid-template-columns: 1fr 1fr; } }
.table { width: 100%; border-collapse: collapse; }
.table th, .table td { border-bottom: 1px solid var(--border); padding: 0.8rem 0.4rem; text-align: left; font-size: 0.95rem; }
.table th { color: var(--muted); font-weight: 600; }
.filters { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 0.75rem; margin-bottom: 1rem; }
.list li { display: flex; justify-content: space-between; gap: 0.75rem; padding: 0.75rem 0; border-bottom: 1px solid var(--border); }
.muted { color: var(--muted); }
.error { color: var(--danger); font-size: 0.9rem; }
.pager { display: flex; gap: 0.5rem; align-items: center; margin-top: 1rem; flex-wrap: wrap; }
```
#### `docs/mockups/main/c/index.html`

```html
<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Auth — propozycja c</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700&family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <script>
    (function () {
      var stored = localStorage.getItem("tt-theme");
      if (stored === "dark" || (!stored && matchMedia("(prefers-color-scheme: dark)").matches)) {
        document.documentElement.classList.add("dark");
      }
    })();
    function toggleTheme() {
      var dark = document.documentElement.classList.toggle("dark");
      localStorage.setItem("tt-theme", dark ? "dark" : "light");
    }
    function showAuth(which) {
      document.getElementById("panel-login").hidden = which !== "login";
      document.getElementById("panel-register").hidden = which !== "register";
      document.getElementById("tab-login").classList.toggle("active", which === "login");
      document.getElementById("tab-register").classList.toggle("active", which === "register");
    }
  </script>
  <div class="auth"><div class="auth-panel">
    <h1 class="display">Time Tracking</h1>
    <p class="muted">Propozycja C: slim top bar, timer-first na /home.</p>
    <div class="tabs" role="tablist">
      <button type="button" id="tab-login" class="active" onclick="showAuth('login')">Logowanie</button>
      <button type="button" id="tab-register" onclick="showAuth('register')">Rejestracja</button>
    </div>
    <div id="panel-login" class="panel">
      <form onsubmit="event.preventDefault()">
        <label class="field">Login<input name="login" value="demo" autocomplete="username" /></label>
        <label class="field">Hasło<input name="password" type="password" value="demo1234" autocomplete="current-password" /></label>
        <button class="btn" type="submit">Zaloguj</button>
      </form>
    </div>
    <div id="panel-register" class="panel" hidden>
      <form onsubmit="event.preventDefault()">
        <label class="field">Login<input name="login" autocomplete="username" /></label>
        <label class="field">Hasło<input name="password" type="password" autocomplete="new-password" /></label>
        <label class="field">Powtórz hasło<input name="password2" type="password" autocomplete="new-password" /></label>
        <button class="btn" type="submit" disabled>Utwórz konto</button>
        <p class="hint">Rejestracja tylko wizualnie w mockupie — poza v1 produktu.</p>
      </form>
    </div>
    <p class="hint"><button type="button" class="btn ghost" onclick="toggleTheme()">Toggle light/dark</button></p>
  </div></div>
</body>
</html>
```

**DoD kroku:**

- Istnieją trzy warianty `main/a|b|c` otwieralne w przeglądarce (file:// lub prosty static server).
- Każdy ma zakładki Logowanie / Rejestracja; rejestracja z disabled submit + hint poza v1.
- Toggle motywu przełącza class `dark` na `html`.

---

### KROK 2 — `docs/mockups/pages/`: widoki aplikacji × a/b/c

**Status:** `WYKONANY`

**Cel:** Dla każdego wariantu pełne mockupy znanych widoków: `home`, `employers`, `projects`, `summary` (+ shell zgodny z wariantem). Źródło: trasy z `docs/frontend_ux.md`.

**Artefakty (nowe):** per `a|b|c`: `style.css`, `home.html`, `employers.html`, `projects.html`, `summary.html` w `docs/mockups/pages/{letter}/`.

**Implementacja — kompletne pliki**

#### `docs/mockups/pages/a/style.css`

```css
/* Proposal a — top nav + wide content */
:root {
  --bg: #f4f5f7;
  --fg: #14161a;
  --muted: #5c6570;
  --border: #d8dde3;
  --surface: #ffffff;
  --primary: #1f6f5b;
  --primary-fg: #f4fffb;
  --danger: #b42318;
  --font-display: "Sora", system-ui, sans-serif;
  --font-body: "Source Sans 3", system-ui, sans-serif;
  --radius: 10px;
  --shell-max: 1100px;
}
html.dark {
  --bg: #121417;
  --fg: #eef1f4;
  --muted: #9aa3ad;
  --border: #2a3038;
  --surface: #1a1e24;
  --primary: #3d9b82;
  --primary-fg: #04150f;
  --danger: #f97066;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  min-height: 100vh;
  font-family: var(--font-body);
  color: var(--fg);
  background: var(--bg);
}
h1, h2, h3, .display { font-family: var(--font-display); font-weight: 600; }
a { color: inherit; text-decoration: none; }
.topnav {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  padding: 0.85rem 1.25rem;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
}
.topnav .brand { font-family: var(--font-display); font-weight: 700; margin-right: auto; }
.topnav a { color: var(--muted); font-size: 0.95rem; }
.topnav a.active { color: var(--fg); font-weight: 600; }
.topnav .actions { display: flex; gap: 0.5rem; align-items: center; }
.wrap { max-width: var(--shell-max); margin: 0 auto; padding: 1.5rem 1.25rem 3rem; }
.btn {
  border: 1px solid transparent;
  border-radius: var(--radius);
  padding: 0.55rem 0.9rem;
  font: inherit;
  cursor: pointer;
  background: var(--primary);
  color: var(--primary-fg);
}
.btn.ghost { background: transparent; border-color: var(--border); color: var(--fg); }
.btn:disabled { opacity: 0.45; cursor: not-allowed; }
.field { display: flex; flex-direction: column; gap: 0.35rem; margin-bottom: 0.85rem; font-size: 0.95rem; }
.field input, .field select, .field textarea {
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 0.6rem 0.75rem;
  background: var(--surface);
  color: var(--fg);
  font: inherit;
}
.auth {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 1.5rem;
}
.auth-panel {
  width: min(420px, 100%);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: calc(var(--radius) + 4px);
  padding: 1.5rem;
}
.tabs { display: flex; gap: 0.5rem; margin-bottom: 1.25rem; }
.tabs button {
  flex: 1;
  border: 1px solid var(--border);
  background: transparent;
  border-radius: var(--radius);
  padding: 0.5rem;
  font: inherit;
  cursor: pointer;
  color: var(--muted);
}
.tabs button.active { color: var(--fg); border-color: var(--fg); font-weight: 600; }
.panel[hidden] { display: none; }
.hint { color: var(--muted); font-size: 0.85rem; margin-top: 0.75rem; }
.timer {
  text-align: center;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 1.5rem;
  margin: 1rem 0;
}
.timer .digits {
  font-variant-numeric: tabular-nums;
  font-size: 3rem;
  letter-spacing: 0.04em;
  margin: 0.4rem 0;
}
.grid-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; }
.table { width: 100%; border-collapse: collapse; background: var(--surface); }
.table th, .table td { border-bottom: 1px solid var(--border); padding: 0.75rem 0.6rem; text-align: left; font-size: 0.95rem; }
.table th { color: var(--muted); font-weight: 600; }
.filters { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 0.75rem; margin-bottom: 1rem; }
.list li {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.65rem 0;
  border-bottom: 1px solid var(--border);
}
.muted { color: var(--muted); }
.error { color: var(--danger); font-size: 0.9rem; }
.pager { display: flex; gap: 0.5rem; align-items: center; margin-top: 1rem; flex-wrap: wrap; }
```
#### `docs/mockups/pages/a/home.html`

```html
<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Home — propozycja a</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700&family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <script>
    (function () {
      var stored = localStorage.getItem("tt-theme");
      if (stored === "dark" || (!stored && matchMedia("(prefers-color-scheme: dark)").matches)) {
        document.documentElement.classList.add("dark");
      }
    })();
    function toggleTheme() {
      var dark = document.documentElement.classList.toggle("dark");
      localStorage.setItem("tt-theme", dark ? "dark" : "light");
    }
    function showAuth(which) {
      document.getElementById("panel-login").hidden = which !== "login";
      document.getElementById("panel-register").hidden = which !== "register";
      document.getElementById("tab-login").classList.toggle("active", which === "login");
      document.getElementById("tab-register").classList.toggle("active", which === "register");
    }
  </script>
  <header class="topnav">
    <div class="brand">Time Tracking</div>
    <a href="home.html" class="active">Home</a>
    <a href="employers.html">Employers</a>
    <a href="projects.html">Projects</a>
    <a href="summary.html">Summary</a>
    <div class="actions">
      <button type="button" class="btn ghost" onclick="toggleTheme()">Theme</button>
      <button type="button" class="btn ghost">Wyloguj</button>
    </div>
  </header>
  <main class="wrap">
    <h1 class="display">Tracking</h1>
    <p class="muted">Licznik segmentowy — reset przy pause/resume.</p>
    <label class="field">Projekt
      <select><option>Deskly (self)</option><option>Integrations (Acme)</option></select>
    </label>
    <div class="timer">
      <div class="muted">praca · segment</div>
      <div class="digits">00:12:44</div>
      <div class="muted">status: running</div>
    </div>
    <div class="grid-actions">
      <button class="btn" disabled>Start</button>
      <button class="btn">Pause</button>
      <button class="btn" disabled>Resume</button>
      <button class="btn ghost">Stop</button>
    </div>
    <p class="error" style="margin-top:1rem">Przykład 403: Masz już aktywną sesję trackingu.</p>
  </main>
</body>
</html>
```
#### `docs/mockups/pages/a/employers.html`

```html
<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Employers — propozycja a</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700&family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <script>
    (function () {
      var stored = localStorage.getItem("tt-theme");
      if (stored === "dark" || (!stored && matchMedia("(prefers-color-scheme: dark)").matches)) {
        document.documentElement.classList.add("dark");
      }
    })();
    function toggleTheme() {
      var dark = document.documentElement.classList.toggle("dark");
      localStorage.setItem("tt-theme", dark ? "dark" : "light");
    }
    function showAuth(which) {
      document.getElementById("panel-login").hidden = which !== "login";
      document.getElementById("panel-register").hidden = which !== "register";
      document.getElementById("tab-login").classList.toggle("active", which === "login");
      document.getElementById("tab-register").classList.toggle("active", which === "register");
    }
  </script>
  <header class="topnav">
    <div class="brand">Time Tracking</div>
    <a href="home.html">Home</a>
    <a href="employers.html" class="active">Employers</a>
    <a href="projects.html">Projects</a>
    <a href="summary.html">Summary</a>
    <div class="actions">
      <button type="button" class="btn ghost" onclick="toggleTheme()">Theme</button>
      <button type="button" class="btn ghost">Wyloguj</button>
    </div>
  </header>
  <main class="wrap">
    <h1 class="display">Employers</h1>
    <p class="muted">CRUD pracodawców przez BFF.</p>
    <ul class="list">
      <li><span>self</span><button class="btn ghost" type="button">Usuń</button></li>
      <li><span>Acme</span><button class="btn ghost" type="button">Usuń</button></li>
    </ul>
    <form onsubmit="event.preventDefault()" style="margin-top:1rem;display:flex;gap:.5rem;flex-wrap:wrap">
      <label class="field" style="flex:1;margin:0"><span class="muted">Nazwa</span><input placeholder="np. self" /></label>
      <button class="btn" type="submit" style="align-self:end">Dodaj</button>
    </form>
  </main>
</body>
</html>
```
#### `docs/mockups/pages/a/projects.html`

```html
<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Projects — propozycja a</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700&family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <script>
    (function () {
      var stored = localStorage.getItem("tt-theme");
      if (stored === "dark" || (!stored && matchMedia("(prefers-color-scheme: dark)").matches)) {
        document.documentElement.classList.add("dark");
      }
    })();
    function toggleTheme() {
      var dark = document.documentElement.classList.toggle("dark");
      localStorage.setItem("tt-theme", dark ? "dark" : "light");
    }
    function showAuth(which) {
      document.getElementById("panel-login").hidden = which !== "login";
      document.getElementById("panel-register").hidden = which !== "register";
      document.getElementById("tab-login").classList.toggle("active", which === "login");
      document.getElementById("tab-register").classList.toggle("active", which === "register");
    }
  </script>
  <header class="topnav">
    <div class="brand">Time Tracking</div>
    <a href="home.html">Home</a>
    <a href="employers.html">Employers</a>
    <a href="projects.html" class="active">Projects</a>
    <a href="summary.html">Summary</a>
    <div class="actions">
      <button type="button" class="btn ghost" onclick="toggleTheme()">Theme</button>
      <button type="button" class="btn ghost">Wyloguj</button>
    </div>
  </header>
  <main class="wrap">
    <h1 class="display">Projects</h1>
    <p class="muted">CRUD projektów przez BFF.</p>
    <ul class="list">
      <li><span>Deskly <span class="muted">(self)</span></span><button class="btn ghost" type="button">Usuń</button></li>
      <li><span>Integrations <span class="muted">(Acme)</span></span><button class="btn ghost" type="button">Usuń</button></li>
    </ul>
    <form onsubmit="event.preventDefault()" style="margin-top:1rem">
      <label class="field">Nazwa projektu<input placeholder="Nazwa" /></label>
      <label class="field">Pracodawca<select><option>self</option><option>Acme</option></select></label>
      <label class="field">Stack (opcjonalnie)<input placeholder="Nest / Next" /></label>
      <button class="btn" type="submit">Dodaj projekt</button>
    </form>
  </main>
</body>
</html>
```
#### `docs/mockups/pages/a/summary.html`

```html
<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Summary — propozycja a</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700&family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <script>
    (function () {
      var stored = localStorage.getItem("tt-theme");
      if (stored === "dark" || (!stored && matchMedia("(prefers-color-scheme: dark)").matches)) {
        document.documentElement.classList.add("dark");
      }
    })();
    function toggleTheme() {
      var dark = document.documentElement.classList.toggle("dark");
      localStorage.setItem("tt-theme", dark ? "dark" : "light");
    }
    function showAuth(which) {
      document.getElementById("panel-login").hidden = which !== "login";
      document.getElementById("panel-register").hidden = which !== "register";
      document.getElementById("tab-login").classList.toggle("active", which === "login");
      document.getElementById("tab-register").classList.toggle("active", which === "register");
    }
  </script>
  <header class="topnav">
    <div class="brand">Time Tracking</div>
    <a href="home.html">Home</a>
    <a href="employers.html">Employers</a>
    <a href="projects.html">Projects</a>
    <a href="summary.html" class="active">Summary</a>
    <div class="actions">
      <button type="button" class="btn ghost" onclick="toggleTheme()">Theme</button>
      <button type="button" class="btn ghost">Wyloguj</button>
    </div>
  </header>
  <main class="wrap">
    <h1 class="display">Summary</h1>
    <p class="muted">GET /intervals — filtry + paginacja (nie Sheets).</p>
    <div class="filters">
      <label class="field">Projekt<select><option>Wszystkie</option><option>Deskly</option></select></label>
      <label class="field">Pracodawca<select><option>Wszystkie</option><option>self</option></select></label>
      <label class="field">Typ<select><option>wszystkie</option><option>work</option><option>pause</option></select></label>
      <label class="field">Od<input type="date" /></label>
      <label class="field">Do<input type="date" /></label>
      <label class="field">pageSize<select><option>10</option><option selected>25</option><option>50</option></select></label>
    </div>
    <table class="table">
      <thead><tr><th>Projekt</th><th>Pracodawca</th><th>Typ</th><th>Czas</th><th>Start</th></tr></thead>
      <tbody>
        <tr><td>Deskly</td><td>self</td><td>work</td><td>00:45:12</td><td>2026-11-30</td></tr>
        <tr><td>Deskly</td><td>self</td><td>pause</td><td>00:05:00</td><td>2026-11-30</td></tr>
        <tr><td>Integrations</td><td>Acme</td><td>work</td><td>01:12:03</td><td>2026-11-29</td></tr>
      </tbody>
    </table>
    <div class="pager">
      <button class="btn ghost" type="button">Poprzednia</button>
      <span class="muted">Strona 1 / 4</span>
      <button class="btn ghost" type="button">Następna</button>
    </div>
  </main>
</body>
</html>
```
#### `docs/mockups/pages/b/style.css`

```css
/* Proposal b — sidebar shell */
:root {
  --bg: #eceff3;
  --fg: #111827;
  --muted: #6b7280;
  --border: #cfd6df;
  --surface: #ffffff;
  --primary: #0f4c81;
  --primary-fg: #f5faff;
  --danger: #b42318;
  --sidebar: #152033;
  --sidebar-fg: #d7dee8;
  --font-display: "Sora", system-ui, sans-serif;
  --font-body: "Source Sans 3", system-ui, sans-serif;
  --radius: 8px;
  --sidebar-w: 240px;
}
html.dark {
  --bg: #0e1116;
  --fg: #e5e7eb;
  --muted: #9ca3af;
  --border: #2b3340;
  --surface: #171b22;
  --primary: #5b9bd5;
  --primary-fg: #061018;
  --danger: #f97066;
  --sidebar: #0b1220;
  --sidebar-fg: #cbd5e1;
}
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; font-family: var(--font-body); color: var(--fg); background: var(--bg); }
h1, h2, h3, .display { font-family: var(--font-display); font-weight: 600; }
a { color: inherit; text-decoration: none; }
.app { display: grid; grid-template-columns: var(--sidebar-w) 1fr; min-height: 100vh; }
.sidebar {
  background: var(--sidebar);
  color: var(--sidebar-fg);
  padding: 1.25rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}
.sidebar .brand { font-family: var(--font-display); font-weight: 700; margin-bottom: 1rem; color: #fff; }
.sidebar a { padding: 0.55rem 0.7rem; border-radius: var(--radius); color: var(--sidebar-fg); opacity: 0.85; }
.sidebar a.active, .sidebar a:hover { background: rgba(255,255,255,0.08); opacity: 1; }
.sidebar .foot { margin-top: auto; display: flex; flex-direction: column; gap: 0.5rem; }
.main { padding: 1.5rem 1.75rem 3rem; }
.btn {
  border: 1px solid transparent; border-radius: var(--radius); padding: 0.55rem 0.9rem;
  font: inherit; cursor: pointer; background: var(--primary); color: var(--primary-fg);
}
.btn.ghost { background: transparent; border-color: var(--border); color: var(--fg); }
.btn:disabled { opacity: 0.45; cursor: not-allowed; }
.field { display: flex; flex-direction: column; gap: 0.35rem; margin-bottom: 0.85rem; font-size: 0.95rem; }
.field input, .field select {
  border: 1px solid var(--border); border-radius: var(--radius); padding: 0.6rem 0.75rem;
  background: var(--surface); color: var(--fg); font: inherit;
}
.auth { min-height: 100vh; display: grid; grid-template-columns: minmax(280px, 38%) 1fr; }
.auth-side { background: var(--sidebar); color: #fff; padding: 2.5rem 2rem; display: flex; flex-direction: column; justify-content: center; }
.auth-side p { opacity: 0.8; max-width: 28ch; }
.auth-main { display: grid; place-items: center; padding: 1.5rem; background: var(--bg); }
.auth-panel { width: min(400px, 100%); background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 1.5rem; }
.tabs { display: flex; gap: 0.5rem; margin-bottom: 1.25rem; }
.tabs button { flex: 1; border: 1px solid var(--border); background: transparent; border-radius: var(--radius); padding: 0.5rem; font: inherit; cursor: pointer; color: var(--muted); }
.tabs button.active { color: var(--fg); border-color: var(--fg); font-weight: 600; }
.panel[hidden] { display: none; }
.hint { color: var(--muted); font-size: 0.85rem; margin-top: 0.75rem; }
.timer { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 1.25rem; margin: 1rem 0; display: grid; grid-template-columns: 1fr auto; gap: 1rem; align-items: center; }
.timer .digits { font-variant-numeric: tabular-nums; font-size: 2.6rem; margin: 0; }
.grid-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; }
.table { width: 100%; border-collapse: collapse; background: var(--surface); }
.table th, .table td { border-bottom: 1px solid var(--border); padding: 0.7rem 0.55rem; text-align: left; font-size: 0.95rem; }
.table th { color: var(--muted); }
.filters { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 0.75rem; margin-bottom: 1rem; }
.list li { display: flex; justify-content: space-between; gap: 0.75rem; padding: 0.65rem 0; border-bottom: 1px solid var(--border); }
.muted { color: var(--muted); }
.error { color: var(--danger); font-size: 0.9rem; }
.pager { display: flex; gap: 0.5rem; align-items: center; margin-top: 1rem; flex-wrap: wrap; }
@media (max-width: 860px) {
  .app { grid-template-columns: 1fr; }
  .sidebar { flex-direction: row; flex-wrap: wrap; align-items: center; }
  .sidebar .foot { margin-top: 0; margin-left: auto; flex-direction: row; }
  .auth { grid-template-columns: 1fr; }
  .auth-side { display: none; }
}
```
#### `docs/mockups/pages/b/home.html`

```html
<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Home — propozycja b</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700&family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <script>
    (function () {
      var stored = localStorage.getItem("tt-theme");
      if (stored === "dark" || (!stored && matchMedia("(prefers-color-scheme: dark)").matches)) {
        document.documentElement.classList.add("dark");
      }
    })();
    function toggleTheme() {
      var dark = document.documentElement.classList.toggle("dark");
      localStorage.setItem("tt-theme", dark ? "dark" : "light");
    }
    function showAuth(which) {
      document.getElementById("panel-login").hidden = which !== "login";
      document.getElementById("panel-register").hidden = which !== "register";
      document.getElementById("tab-login").classList.toggle("active", which === "login");
      document.getElementById("tab-register").classList.toggle("active", which === "register");
    }
  </script>
  <div class="app">
    <aside class="sidebar">
      <div class="brand">Time Tracking</div>
      <a href="home.html" class="active">Home</a>
      <a href="employers.html">Employers</a>
      <a href="projects.html">Projects</a>
      <a href="summary.html">Summary</a>
      <div class="foot">
        <button type="button" class="btn ghost" onclick="toggleTheme()">Theme</button>
        <button type="button" class="btn ghost">Wyloguj</button>
      </div>
    </aside>
    <div class="main">
      <h1 class="display">Tracking</h1>
      <p class="muted">Layout B — timer w układzie dwukolumnowym.</p>
      <div class="timer">
        <div>
          <div class="muted">praca · segment</div>
          <p class="digits">00:12:44</p>
          <div class="muted">status: running</div>
        </div>
        <div class="grid-actions" style="width:220px">
          <button class="btn" disabled>Start</button>
          <button class="btn">Pause</button>
          <button class="btn" disabled>Resume</button>
          <button class="btn ghost">Stop</button>
        </div>
      </div>
      <label class="field">Projekt
        <select><option>Deskly (self)</option></select>
      </label>
    </div>
  </div>
</body>
</html>
```
#### `docs/mockups/pages/b/employers.html`

```html
<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Employers — propozycja b</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700&family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <script>
    (function () {
      var stored = localStorage.getItem("tt-theme");
      if (stored === "dark" || (!stored && matchMedia("(prefers-color-scheme: dark)").matches)) {
        document.documentElement.classList.add("dark");
      }
    })();
    function toggleTheme() {
      var dark = document.documentElement.classList.toggle("dark");
      localStorage.setItem("tt-theme", dark ? "dark" : "light");
    }
    function showAuth(which) {
      document.getElementById("panel-login").hidden = which !== "login";
      document.getElementById("panel-register").hidden = which !== "register";
      document.getElementById("tab-login").classList.toggle("active", which === "login");
      document.getElementById("tab-register").classList.toggle("active", which === "register");
    }
  </script>
  <div class="app">
    <aside class="sidebar">
      <div class="brand">Time Tracking</div>
      <a href="home.html">Home</a>
      <a href="employers.html" class="active">Employers</a>
      <a href="projects.html">Projects</a>
      <a href="summary.html">Summary</a>
      <div class="foot">
        <button type="button" class="btn ghost" onclick="toggleTheme()">Theme</button>
        <button type="button" class="btn ghost">Wyloguj</button>
      </div>
    </aside>
    <div class="main">

    <h1 class="display">Employers</h1>
    <p class="muted">CRUD pracodawców przez BFF.</p>
    <ul class="list">
      <li><span>self</span><button class="btn ghost" type="button">Usuń</button></li>
      <li><span>Acme</span><button class="btn ghost" type="button">Usuń</button></li>
    </ul>
    <form onsubmit="event.preventDefault()" style="margin-top:1rem;display:flex;gap:.5rem;flex-wrap:wrap">
      <label class="field" style="flex:1;margin:0"><span class="muted">Nazwa</span><input placeholder="np. self" /></label>
      <button class="btn" type="submit" style="align-self:end">Dodaj</button>
    </form>
    </div>
  </div>
</body>
</html>
```
#### `docs/mockups/pages/b/projects.html`

```html
<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Projects — propozycja b</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700&family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <script>
    (function () {
      var stored = localStorage.getItem("tt-theme");
      if (stored === "dark" || (!stored && matchMedia("(prefers-color-scheme: dark)").matches)) {
        document.documentElement.classList.add("dark");
      }
    })();
    function toggleTheme() {
      var dark = document.documentElement.classList.toggle("dark");
      localStorage.setItem("tt-theme", dark ? "dark" : "light");
    }
    function showAuth(which) {
      document.getElementById("panel-login").hidden = which !== "login";
      document.getElementById("panel-register").hidden = which !== "register";
      document.getElementById("tab-login").classList.toggle("active", which === "login");
      document.getElementById("tab-register").classList.toggle("active", which === "register");
    }
  </script>
  <div class="app">
    <aside class="sidebar">
      <div class="brand">Time Tracking</div>
      <a href="home.html">Home</a>
      <a href="employers.html">Employers</a>
      <a href="projects.html" class="active">Projects</a>
      <a href="summary.html">Summary</a>
      <div class="foot">
        <button type="button" class="btn ghost" onclick="toggleTheme()">Theme</button>
        <button type="button" class="btn ghost">Wyloguj</button>
      </div>
    </aside>
    <div class="main">

    <h1 class="display">Projects</h1>
    <p class="muted">CRUD projektów przez BFF.</p>
    <ul class="list">
      <li><span>Deskly <span class="muted">(self)</span></span><button class="btn ghost" type="button">Usuń</button></li>
      <li><span>Integrations <span class="muted">(Acme)</span></span><button class="btn ghost" type="button">Usuń</button></li>
    </ul>
    <form onsubmit="event.preventDefault()" style="margin-top:1rem">
      <label class="field">Nazwa projektu<input placeholder="Nazwa" /></label>
      <label class="field">Pracodawca<select><option>self</option><option>Acme</option></select></label>
      <label class="field">Stack (opcjonalnie)<input placeholder="Nest / Next" /></label>
      <button class="btn" type="submit">Dodaj projekt</button>
    </form>
    </div>
  </div>
</body>
</html>
```
#### `docs/mockups/pages/b/summary.html`

```html
<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Summary — propozycja b</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700&family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <script>
    (function () {
      var stored = localStorage.getItem("tt-theme");
      if (stored === "dark" || (!stored && matchMedia("(prefers-color-scheme: dark)").matches)) {
        document.documentElement.classList.add("dark");
      }
    })();
    function toggleTheme() {
      var dark = document.documentElement.classList.toggle("dark");
      localStorage.setItem("tt-theme", dark ? "dark" : "light");
    }
    function showAuth(which) {
      document.getElementById("panel-login").hidden = which !== "login";
      document.getElementById("panel-register").hidden = which !== "register";
      document.getElementById("tab-login").classList.toggle("active", which === "login");
      document.getElementById("tab-register").classList.toggle("active", which === "register");
    }
  </script>
  <div class="app">
    <aside class="sidebar">
      <div class="brand">Time Tracking</div>
      <a href="home.html">Home</a>
      <a href="employers.html">Employers</a>
      <a href="projects.html">Projects</a>
      <a href="summary.html" class="active">Summary</a>
      <div class="foot">
        <button type="button" class="btn ghost" onclick="toggleTheme()">Theme</button>
        <button type="button" class="btn ghost">Wyloguj</button>
      </div>
    </aside>
    <div class="main">

    <h1 class="display">Summary</h1>
    <p class="muted">GET /intervals — filtry + paginacja (nie Sheets).</p>
    <div class="filters">
      <label class="field">Projekt<select><option>Wszystkie</option><option>Deskly</option></select></label>
      <label class="field">Pracodawca<select><option>Wszystkie</option><option>self</option></select></label>
      <label class="field">Typ<select><option>wszystkie</option><option>work</option><option>pause</option></select></label>
      <label class="field">Od<input type="date" /></label>
      <label class="field">Do<input type="date" /></label>
      <label class="field">pageSize<select><option>10</option><option selected>25</option><option>50</option></select></label>
    </div>
    <table class="table">
      <thead><tr><th>Projekt</th><th>Pracodawca</th><th>Typ</th><th>Czas</th><th>Start</th></tr></thead>
      <tbody>
        <tr><td>Deskly</td><td>self</td><td>work</td><td>00:45:12</td><td>2026-11-30</td></tr>
        <tr><td>Deskly</td><td>self</td><td>pause</td><td>00:05:00</td><td>2026-11-30</td></tr>
        <tr><td>Integrations</td><td>Acme</td><td>work</td><td>01:12:03</td><td>2026-11-29</td></tr>
      </tbody>
    </table>
    <div class="pager">
      <button class="btn ghost" type="button">Poprzednia</button>
      <span class="muted">Strona 1 / 4</span>
      <button class="btn ghost" type="button">Następna</button>
    </div>
    </div>
  </div>
</body>
</html>
```
#### `docs/mockups/pages/c/style.css`

```css
/* Proposal c — slim top bar, timer-first home */
:root {
  --bg: #f7f7f5;
  --fg: #1a1a1a;
  --muted: #6a6a6a;
  --border: #e2e2de;
  --surface: #ffffff;
  --primary: #c45c26;
  --primary-fg: #fff8f3;
  --danger: #b42318;
  --font-display: "Sora", system-ui, sans-serif;
  --font-body: "Source Sans 3", system-ui, sans-serif;
  --radius: 12px;
  --shell-max: 960px;
}
html.dark {
  --bg: #141413;
  --fg: #f2f2ef;
  --muted: #a3a39c;
  --border: #2c2c29;
  --surface: #1c1c1a;
  --primary: #e07a45;
  --primary-fg: #1a0d06;
  --danger: #f97066;
}
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; font-family: var(--font-body); color: var(--fg); background: var(--bg); }
h1, h2, h3, .display { font-family: var(--font-display); font-weight: 600; }
a { color: inherit; text-decoration: none; }
.topbar {
  display: flex; align-items: center; gap: 1rem;
  padding: 0.55rem 1rem; border-bottom: 1px solid var(--border); background: var(--surface);
}
.topbar .brand { font-family: var(--font-display); font-weight: 700; letter-spacing: -0.02em; }
.topbar nav { display: flex; gap: 0.85rem; margin-left: 1rem; }
.topbar a { font-size: 0.9rem; color: var(--muted); }
.topbar a.active { color: var(--fg); font-weight: 600; }
.topbar .actions { margin-left: auto; display: flex; gap: 0.45rem; }
.wrap { max-width: var(--shell-max); margin: 0 auto; padding: 1.25rem 1rem 3rem; }
.btn {
  border: 1px solid transparent; border-radius: 999px; padding: 0.55rem 1rem;
  font: inherit; cursor: pointer; background: var(--primary); color: var(--primary-fg);
}
.btn.ghost { background: transparent; border-color: var(--border); color: var(--fg); border-radius: var(--radius); }
.btn:disabled { opacity: 0.45; cursor: not-allowed; }
.field { display: flex; flex-direction: column; gap: 0.35rem; margin-bottom: 0.85rem; font-size: 0.95rem; }
.field input, .field select {
  border: 1px solid var(--border); border-radius: var(--radius); padding: 0.65rem 0.8rem;
  background: var(--surface); color: var(--fg); font: inherit;
}
.auth { min-height: 100vh; display: grid; place-items: center; padding: 1.5rem;
  background:
    radial-gradient(ellipse at top, color-mix(in oklab, var(--primary) 12%, transparent), transparent 55%),
    var(--bg);
}
.auth-panel { width: min(440px, 100%); padding: 0.5rem; }
.auth-panel h1 { font-size: 2rem; margin: 0 0 0.35rem; }
.tabs { display: inline-flex; gap: 0.25rem; margin: 1rem 0 1.25rem; background: var(--surface); border: 1px solid var(--border); border-radius: 999px; padding: 0.2rem; }
.tabs button { border: 0; background: transparent; border-radius: 999px; padding: 0.45rem 0.95rem; font: inherit; cursor: pointer; color: var(--muted); }
.tabs button.active { background: var(--fg); color: var(--bg); font-weight: 600; }
.panel[hidden] { display: none; }
.hint { color: var(--muted); font-size: 0.85rem; margin-top: 0.75rem; }
.timer {
  text-align: center; background: var(--surface); border: 1px solid var(--border);
  border-radius: calc(var(--radius) + 6px); padding: 2rem 1.25rem; margin: 0.5rem 0 1.25rem;
}
.timer .label { text-transform: uppercase; letter-spacing: 0.08em; font-size: 0.75rem; color: var(--muted); }
.timer .digits { font-variant-numeric: tabular-nums; font-size: 4rem; margin: 0.5rem 0; font-family: var(--font-display); }
.grid-actions { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.5rem; }
@media (max-width: 720px) { .grid-actions { grid-template-columns: 1fr 1fr; } }
.table { width: 100%; border-collapse: collapse; }
.table th, .table td { border-bottom: 1px solid var(--border); padding: 0.8rem 0.4rem; text-align: left; font-size: 0.95rem; }
.table th { color: var(--muted); font-weight: 600; }
.filters { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 0.75rem; margin-bottom: 1rem; }
.list li { display: flex; justify-content: space-between; gap: 0.75rem; padding: 0.75rem 0; border-bottom: 1px solid var(--border); }
.muted { color: var(--muted); }
.error { color: var(--danger); font-size: 0.9rem; }
.pager { display: flex; gap: 0.5rem; align-items: center; margin-top: 1rem; flex-wrap: wrap; }
```
#### `docs/mockups/pages/c/home.html`

```html
<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Home — propozycja c</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700&family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <script>
    (function () {
      var stored = localStorage.getItem("tt-theme");
      if (stored === "dark" || (!stored && matchMedia("(prefers-color-scheme: dark)").matches)) {
        document.documentElement.classList.add("dark");
      }
    })();
    function toggleTheme() {
      var dark = document.documentElement.classList.toggle("dark");
      localStorage.setItem("tt-theme", dark ? "dark" : "light");
    }
    function showAuth(which) {
      document.getElementById("panel-login").hidden = which !== "login";
      document.getElementById("panel-register").hidden = which !== "register";
      document.getElementById("tab-login").classList.toggle("active", which === "login");
      document.getElementById("tab-register").classList.toggle("active", which === "register");
    }
  </script>
  <header class="topbar">
    <div class="brand">TT</div>
    <nav>
      <a href="home.html" class="active">Home</a>
      <a href="employers.html">Employers</a>
      <a href="projects.html">Projects</a>
      <a href="summary.html">Summary</a>
    </nav>
    <div class="actions">
      <button type="button" class="btn ghost" onclick="toggleTheme()">Theme</button>
      <button type="button" class="btn ghost">Wyloguj</button>
    </div>
  </header>
  <main class="wrap">
    <div class="timer">
      <div class="label">segment · praca</div>
      <div class="digits">00:12:44</div>
      <div class="muted">Deskly · status running</div>
    </div>
    <div class="grid-actions">
      <button class="btn" disabled>Start</button>
      <button class="btn">Pause</button>
      <button class="btn" disabled>Resume</button>
      <button class="btn ghost">Stop</button>
    </div>
    <label class="field" style="margin-top:1.25rem">Projekt
      <select><option>Deskly (self)</option></select>
    </label>
    <p class="error">403: Masz już aktywną sesję trackingu.</p>
  </main>
</body>
</html>
```
#### `docs/mockups/pages/c/employers.html`

```html
<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Employers — propozycja c</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700&family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <script>
    (function () {
      var stored = localStorage.getItem("tt-theme");
      if (stored === "dark" || (!stored && matchMedia("(prefers-color-scheme: dark)").matches)) {
        document.documentElement.classList.add("dark");
      }
    })();
    function toggleTheme() {
      var dark = document.documentElement.classList.toggle("dark");
      localStorage.setItem("tt-theme", dark ? "dark" : "light");
    }
    function showAuth(which) {
      document.getElementById("panel-login").hidden = which !== "login";
      document.getElementById("panel-register").hidden = which !== "register";
      document.getElementById("tab-login").classList.toggle("active", which === "login");
      document.getElementById("tab-register").classList.toggle("active", which === "register");
    }
  </script>
  <header class="topbar">
    <div class="brand">TT</div>
    <nav>
      <a href="home.html">Home</a>
      <a href="employers.html" class="active">Employers</a>
      <a href="projects.html">Projects</a>
      <a href="summary.html">Summary</a>
    </nav>
    <div class="actions">
      <button type="button" class="btn ghost" onclick="toggleTheme()">Theme</button>
      <button type="button" class="btn ghost">Wyloguj</button>
    </div>
  </header>
  <main class="wrap">
    <h1 class="display">Employers</h1>
    <p class="muted">CRUD pracodawców przez BFF.</p>
    <ul class="list">
      <li><span>self</span><button class="btn ghost" type="button">Usuń</button></li>
      <li><span>Acme</span><button class="btn ghost" type="button">Usuń</button></li>
    </ul>
    <form onsubmit="event.preventDefault()" style="margin-top:1rem;display:flex;gap:.5rem;flex-wrap:wrap">
      <label class="field" style="flex:1;margin:0"><span class="muted">Nazwa</span><input placeholder="np. self" /></label>
      <button class="btn" type="submit" style="align-self:end">Dodaj</button>
    </form>
  </main>
</body>
</html>
```
#### `docs/mockups/pages/c/projects.html`

```html
<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Projects — propozycja c</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700&family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <script>
    (function () {
      var stored = localStorage.getItem("tt-theme");
      if (stored === "dark" || (!stored && matchMedia("(prefers-color-scheme: dark)").matches)) {
        document.documentElement.classList.add("dark");
      }
    })();
    function toggleTheme() {
      var dark = document.documentElement.classList.toggle("dark");
      localStorage.setItem("tt-theme", dark ? "dark" : "light");
    }
    function showAuth(which) {
      document.getElementById("panel-login").hidden = which !== "login";
      document.getElementById("panel-register").hidden = which !== "register";
      document.getElementById("tab-login").classList.toggle("active", which === "login");
      document.getElementById("tab-register").classList.toggle("active", which === "register");
    }
  </script>
  <header class="topbar">
    <div class="brand">TT</div>
    <nav>
      <a href="home.html">Home</a>
      <a href="employers.html">Employers</a>
      <a href="projects.html" class="active">Projects</a>
      <a href="summary.html">Summary</a>
    </nav>
    <div class="actions">
      <button type="button" class="btn ghost" onclick="toggleTheme()">Theme</button>
      <button type="button" class="btn ghost">Wyloguj</button>
    </div>
  </header>
  <main class="wrap">
    <h1 class="display">Projects</h1>
    <p class="muted">CRUD projektów przez BFF.</p>
    <ul class="list">
      <li><span>Deskly <span class="muted">(self)</span></span><button class="btn ghost" type="button">Usuń</button></li>
      <li><span>Integrations <span class="muted">(Acme)</span></span><button class="btn ghost" type="button">Usuń</button></li>
    </ul>
    <form onsubmit="event.preventDefault()" style="margin-top:1rem">
      <label class="field">Nazwa projektu<input placeholder="Nazwa" /></label>
      <label class="field">Pracodawca<select><option>self</option><option>Acme</option></select></label>
      <label class="field">Stack (opcjonalnie)<input placeholder="Nest / Next" /></label>
      <button class="btn" type="submit">Dodaj projekt</button>
    </form>
  </main>
</body>
</html>
```
#### `docs/mockups/pages/c/summary.html`

```html
<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Summary — propozycja c</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700&family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <script>
    (function () {
      var stored = localStorage.getItem("tt-theme");
      if (stored === "dark" || (!stored && matchMedia("(prefers-color-scheme: dark)").matches)) {
        document.documentElement.classList.add("dark");
      }
    })();
    function toggleTheme() {
      var dark = document.documentElement.classList.toggle("dark");
      localStorage.setItem("tt-theme", dark ? "dark" : "light");
    }
    function showAuth(which) {
      document.getElementById("panel-login").hidden = which !== "login";
      document.getElementById("panel-register").hidden = which !== "register";
      document.getElementById("tab-login").classList.toggle("active", which === "login");
      document.getElementById("tab-register").classList.toggle("active", which === "register");
    }
  </script>
  <header class="topbar">
    <div class="brand">TT</div>
    <nav>
      <a href="home.html">Home</a>
      <a href="employers.html">Employers</a>
      <a href="projects.html">Projects</a>
      <a href="summary.html" class="active">Summary</a>
    </nav>
    <div class="actions">
      <button type="button" class="btn ghost" onclick="toggleTheme()">Theme</button>
      <button type="button" class="btn ghost">Wyloguj</button>
    </div>
  </header>
  <main class="wrap">
    <h1 class="display">Summary</h1>
    <p class="muted">GET /intervals — filtry + paginacja (nie Sheets).</p>
    <div class="filters">
      <label class="field">Projekt<select><option>Wszystkie</option><option>Deskly</option></select></label>
      <label class="field">Pracodawca<select><option>Wszystkie</option><option>self</option></select></label>
      <label class="field">Typ<select><option>wszystkie</option><option>work</option><option>pause</option></select></label>
      <label class="field">Od<input type="date" /></label>
      <label class="field">Do<input type="date" /></label>
      <label class="field">pageSize<select><option>10</option><option selected>25</option><option>50</option></select></label>
    </div>
    <table class="table">
      <thead><tr><th>Projekt</th><th>Pracodawca</th><th>Typ</th><th>Czas</th><th>Start</th></tr></thead>
      <tbody>
        <tr><td>Deskly</td><td>self</td><td>work</td><td>00:45:12</td><td>2026-11-30</td></tr>
        <tr><td>Deskly</td><td>self</td><td>pause</td><td>00:05:00</td><td>2026-11-30</td></tr>
        <tr><td>Integrations</td><td>Acme</td><td>work</td><td>01:12:03</td><td>2026-11-29</td></tr>
      </tbody>
    </table>
    <div class="pager">
      <button class="btn ghost" type="button">Poprzednia</button>
      <span class="muted">Strona 1 / 4</span>
      <button class="btn ghost" type="button">Następna</button>
    </div>
  </main>
</body>
</html>
```

**DoD kroku (i DoD całej FAZA 0):**

- Na starcie implementacji FAZA 0 powstały po 3 propozycje na każdy widok (`main` + 4 pages).
- **Akceptacja layoutu:** prowadzący usuwa niezatwierdzone propozycje. DoD spełnione, gdy w `docs/mockups/main/` oraz dla każdego widoku w `docs/mockups/pages/` pozostaje **wyłącznie jedna** propozycja (jeden katalog `a` albo `b` albo `c`, albo równoważnie jeden zestaw plików na widok).
- Pozostawione pliki stają się **źródłem prawdy układu/designu** dla FAZA 1+.
- FAZA 1 **nie startuje**, dopóki ten DoD nie jest spełniony.

#### Propozycja commit message

```text
docs(mockups): add three HTML/CSS layout proposals for auth and app views

Give the product owner comparable a/b/c shells so one remaining set becomes the layout source of truth before UI implementation.
```

---

## FAZA 1 — Shell, design system, dark mode

**Mapowanie major:** 4.1 (+ szkielet tras pod 4.2–4.4).

### KROK 1 — Fonty, tokeny, theme, shadcn primitives

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** DS v1 z `docs/frontend_ux.md` / `SPEC-FRONTEND` F-5, F-6: Sora + Source Sans 3, tokeny light/dark, toggle z persystencją; bazowe komponenty shadcn pod shell i formy. Układ wizualny **zgodny z pozostałym mockupem** po FAZA 0.

**Artefakty:**

- Zmiana: `apps/frontend/src/app/layout.tsx` — `Sora`, `Source_Sans_3` zamiast Geist; class variables na `<html>`
- Zmiana: `apps/frontend/src/app/globals.css` — mapowanie `--font-sans` / heading na Source Sans 3 / Sora; ewentualna korekta primary pod wybrany mockup (nadal neutralny tool)
- Nowe: `apps/frontend/src/components/theme-toggle.tsx` — client; `localStorage` klucz np. `tt-theme`; class `dark` na `document.documentElement`
- Nowe: `apps/frontend/src/components/theme-script.tsx` lub inline script w layout — anty-FOUC (odczyt localStorage przed paintem)
- Nowe: `apps/frontend/src/components/ui/*` — wynik `npx shadcn@latest add button input label select table dialog dropdown-menu separator` (w katalogu `apps/frontend`)

**Implementacja**

#### `layout.tsx` (fragment `teraz` → `zamień na`)

**teraz:**

```tsx
import { Geist } from "next/font/google";
// ...
const geist = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
});
// ...
<html lang="pl" className={cn("font-sans", geist.variable)}>
```

**zamień na:**

```tsx
import { Sora, Source_Sans_3 } from "next/font/google";
import { ThemeScript } from "@/components/theme-script";

const sora = Sora({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-display",
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

// w return:
<html
  lang="pl"
  className={cn("font-sans", sora.variable, sourceSans.variable)}
  suppressHydrationWarning
>
  <head>
    <ThemeScript />
  </head>
  <body>{children}</body>
</html>
```

Źródło API fontów: Context7 Next.js 16 (`next/font/google`, CSS variables na `<html>`).  
`Source Sans 3` → identyfikator `Source_Sans_3`.

#### `theme-script.tsx` (nowy, kompletny)

```tsx
/** Inline before paint — avoids light flash when stored theme is dark. */
export function ThemeScript(): React.JSX.Element {
  const code = `(function(){try{var t=localStorage.getItem("tt-theme");if(t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark");}catch(e){}})();`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
```

#### `theme-toggle.tsx` (nowy, kompletny)

```tsx
"use client";

import { useEffect, useState, type ReactElement } from "react";
import { Button } from "@/components/ui/button";

type Theme = "light" | "dark";

function readTheme(): Theme {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function ThemeToggle(): ReactElement {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    setTheme(readTheme());
  }, []);

  function toggle(): void {
    const next: Theme = readTheme() === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("dark", next === "dark");
    localStorage.setItem("tt-theme", next);
    setTheme(next);
  }

  return (
    <Button type="button" variant="outline" size="sm" onClick={toggle}>
      {theme === "dark" ? "Light" : "Dark"}
    </Button>
  );
}
```

**DoD kroku:**

- Build frontendu przechodzi z Sora + Source Sans 3.
- Toggle zmienia tokeny (class `dark`); po odświeżeniu preferencja zostaje.
- Komponenty shadcn z listy są w `components/ui`.

---

### KROK 2 — App shell + trasy produktowe (stuby) + redirect `/tracking`

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Shell z nav `/home` ↔ `/employers` ↔ `/projects` ↔ `/summary` + toggle (`SPEC-FRONTEND` F-1, F-5). Redirect ze starego `/tracking`. Wizualnie jak pozostały mockup (top-nav **a**, sidebar **b**, slim top **c**).

**Artefakty:**

- Nowe: `apps/frontend/src/components/app-shell.tsx` — nav + ThemeToggle + logout (POST `/api/auth/logout`)
- Nowe: `apps/frontend/src/app/(app)/layout.tsx` — auth gate (cookie / probe) + `<AppShell>`
- Nowe: `apps/frontend/src/app/(app)/home/page.tsx` — stub lub temporary re-export trackingu (pełna logika w FAZA 2)
- Nowe: `apps/frontend/src/app/(app)/employers/page.tsx` — stub
- Nowe: `apps/frontend/src/app/(app)/projects/page.tsx` — stub
- Nowe: `apps/frontend/src/app/(app)/summary/page.tsx` — stub
- Nowe: `apps/frontend/src/app/tracking/page.tsx` — zamiana na `redirect("/home")` (albo usuń i dodaj `next.config` redirect; preferuj plik `redirect` w App Router)
- Zmiana: `apps/frontend/src/components/login-form.tsx` — `router.push("/home")`; opcjonalnie UI zakładek jak w mockupie (register disabled)
- Zmiana: `apps/frontend/src/app/page.tsx` — layout auth zgodny z pozostałym mockupem `main`

**Implementacja**

#### `app-shell.tsx` (nowy — szkielet; klasy dopasuj 1:1 do pozostałego mockupa)

```tsx
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactElement, ReactNode } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/home", label: "Home" },
  { href: "/employers", label: "Employers" },
  { href: "/projects", label: "Projects" },
  { href: "/summary", label: "Summary" },
] as const;

export function AppShell({ children }: { children: ReactNode }): ReactElement {
  const pathname = usePathname();
  const router = useRouter();

  async function logout(): Promise<void> {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  // shortcut: markup below follows proposal a; if remaining mockup is b/c, replace structure to match docs/mockups, upgrade when mockup chosen
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="flex items-center gap-4 border-b border-border bg-card px-4 py-3">
        <div className="font-[family-name:var(--font-display)] font-bold mr-auto">
          Time Tracking
        </div>
        <nav className="flex gap-3 text-sm">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "text-muted-foreground",
                pathname === item.href && "font-semibold text-foreground",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <ThemeToggle />
        <Button type="button" variant="outline" size="sm" onClick={() => void logout()}>
          Wyloguj
        </Button>
      </header>
      <div className="mx-auto max-w-[1100px] px-4 py-6">{children}</div>
    </div>
  );
}
```

Uwaga w planie: przy implementacji **zastąp** szkielet a strukturą z pozostałego mockupu (sidebar / slim bar) — bez równoległego trzeciego layoutu.

#### `tracking/page.tsx` → redirect

**zamień całą treść na:**

```tsx
import { redirect } from "next/navigation";

export default function TrackingRedirectPage(): never {
  redirect("/home");
}
```

#### Stub `(app)/employers/page.tsx` (przykład)

```tsx
import type { ReactElement } from "react";

export default function EmployersPage(): ReactElement {
  return <p className="text-muted-foreground">Employers — FAZA 3</p>;
}
```

Analogicznie projects/summary; `home` może tymczasowo renderować dotychczasowy panel do czasu FAZA 2 **albo** krótki stub — preferuj przeniesienie logiki w FAZA 2, a tu stub + shell.

**DoD kroku:**

- Zalogowany user widzi shell i przechodzi między czterema trasami.
- `/tracking` → `/home`.
- Login po sukcesie ląduje na `/home`.
- Look shella = pozostały mockup (nie stan demo Geist/max-w-lg).

#### Propozycja commit message

```text
feat(frontend): adopt DS fonts, theme toggle, and app shell routes

Replace the demo single-column UI with the chosen mockup shell and product paths so later views land in a stable layout.
```

---

## FAZA 2 — `/home`: licznik segmentowy + błędy sesji

**Mapowanie major:** 4.2.

### KROK 1 — `features/tracking`

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Tracking UI na `/home` z licznikiem segmentowym (`currentSegmentDurationMs`) i czytelnym 403 (`SPEC-FRONTEND` F-3). Layout sekcji jak mockup `pages/*/home.html`.

**Artefakty:**

- Nowe: `apps/frontend/src/features/tracking/tracking-panel.tsx` (przeniesienie + restyle z `components/tracking-panel.tsx`)
- Nowe: `apps/frontend/src/features/tracking/tracking.types.ts` — typy view modelu (Project option itd.)
- Nowe: `apps/frontend/src/features/tracking/use-tracking-session.ts` — opcjonalny hook (stan sesji + `call`); wolno zostawić logikę w panelu jeśli hook nie upraszcza
- Zmiana: `apps/frontend/src/app/(app)/home/page.tsx` — RSC: fetch projects + active jak dawniej `tracking/page.tsx`, render `TrackingPanel`
- Usunięcie użycia: `components/tracking-panel.tsx` (plik usuń w FAZA 5 albo tu, jeśli nic nie importuje)

**Implementacja — kluczowe zachowania (zachowaj z obecnego panelu):**

- Timer: `currentSegmentDurationMs(sessionWithDates, now)` + interval 1s.
- `call(action)` → `POST /api/tracking/{action}`; przy `!res.ok` pokaż `message` z envelope (403 drugiej sesji).
- Przyciski disabled wg statusu sesji (jak dziś).
- **teraz → zamień na** (nawigacja po loginie już w FAZA 1): w panelu usuń lokalny nagłówek „Wyloguj” jeśli jest w shellu — jeden logout w shellu.

Fragment mapowania błędu (bez zmiany semantyki):

```tsx
if (!res.ok) {
  const data = (await res.json().catch(() => null)) as {
    message?: string;
    code?: string;
  } | null;
  setError(data?.message ?? `Błąd ${res.status}`);
  return;
}
```

Restyle: klasy / struktura DOM **z pozostałego mockupu home** (timer, grid akcji, select projektu).

**DoD kroku:**

- Pause/resume resetuje widoczny licznik segmentu.
- Symulowany / realny 403 pokazuje komunikat z API.
- Brak sumy sesji jako głównego timera.

#### Propozycja commit message

```text
feat(tracking): move home timer UI into features with segment reset

Keep session rules on the API while the /home view matches the accepted mockup and surfaces 403 conflicts clearly.
```

---

## FAZA 3 — `/employers` i `/projects`

**Mapowanie major:** 4.3.

### KROK 1 — `features/catalog`

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Osobne widoki CRUD pracodawców i projektów przez istniejący BFF (`SPEC-FRONTEND` F-1, F-2).

**Artefakty:**

- Nowe: `apps/frontend/src/features/catalog/employers-panel.tsx`
- Nowe: `apps/frontend/src/features/catalog/projects-panel.tsx`
- Nowe: `apps/frontend/src/features/catalog/catalog.types.ts`
- Zmiana: `(app)/employers/page.tsx`, `(app)/projects/page.tsx` — RSC load + panele
- Przestań renderować katalog na `/home` (obecne połączenie tracking+catalog na jednej stronie znika)

**Implementacja:** przenieś logikę z `catalog-panel.tsx` (create/delete/refresh via `/api/employers|projects`) do dwóch paneli; restyle jak mockupy `employers.html` / `projects.html`. Update pracodawcy/projektu (PATCH) — tylko jeśli mockup i UX v1 tego wymagają; minimum = lista + create + delete jak dziś.

**DoD kroku:**

- User zarządza employers i projects na osobnych trasach.
- Ruch tylko BFF → API.

#### Propozycja commit message

```text
feat(catalog): split employers and projects into dedicated app routes

Drop the demo single-page catalog so CRUD matches the product IA and accepted mockups.
```

---

## FAZA 4 — BFF intervals + `/summary`

**Mapowanie major:** 4.4 (+ fragment 4.5: nowy BFF bez domeny).

### KROK 1 — BFF `GET /api/intervals`

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Cienkie proxy + Zod query (`dokumentacja_komunikacji.md`, `SPEC-FRONTEND` F-2, F-4). Zero reguł sync/max-sesji.

**Artefakty:**

- Nowe: `apps/frontend/src/app/api/intervals/route.ts`

**Implementacja (kompletna):**

```typescript
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

const INTERVAL_PAGE_SIZES = [10, 25, 50, 100] as const;

const IntervalsQuery = z.object({
  projectId: z.string().uuid().optional(),
  employerId: z.string().uuid().optional(),
  type: z.enum(["work", "pause"]).optional(),
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce
    .number()
    .int()
    .refine((n): n is (typeof INTERVAL_PAGE_SIZES)[number] =>
      (INTERVAL_PAGE_SIZES as readonly number[]).includes(n),
    )
    .optional(),
});

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const raw = Object.fromEntries(url.searchParams.entries());
  const parsed = IntervalsQuery.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid intervals query", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(parsed.data)) {
    if (value !== undefined) qs.set(key, String(value));
  }
  const path = qs.size > 0 ? `/intervals?${qs.toString()}` : "/intervals";

  const jar = await cookies();
  const result = await proxyToApi(path, {
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}
```

Uwaga Zod 4: jeśli `.datetime({ offset: true })` okaże się zbyt ostre względem tego, co UI wyśle (date-only), dopuszczalne `z.string().min(1)` dla `from`/`to` — API i tak waliduje ISO; **nie** dodawaj logiki domenowej.

**DoD kroku:**

- `GET /api/intervals?page=1&pageSize=25` proxuje do Nest z cookie.
- Złe `pageSize` → 400 z BFF.

---

### KROK 2 — `features/summary`

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Tabela + filtry + `page`/`pageSize` (`SPEC-FRONTEND` F-4). Dane wyłącznie z BFF intervals.

**Artefakty:**

- Nowe: `apps/frontend/src/features/summary/summary-panel.tsx`
- Nowe: `apps/frontend/src/features/summary/summary.types.ts`
- Zmiana: `(app)/summary/page.tsx` — może być client-only panel albo RSC z initial fetch; minimum: panel client z filtrami

**Typ odpowiedzi (zgodny z API):**

```typescript
export type IntervalListItem = {
  id: string;
  trackingId: string;
  projectId: string;
  projectName: string;
  employerId: string;
  employerName: string;
  type: "work" | "pause";
  startedAt: string;
  endedAt: string | null;
  durationMs: number;
};

export type IntervalsListResult = {
  items: IntervalListItem[];
  meta: {
    page: number;
    pageSize: 10 | 25 | 50 | 100;
    totalItems: number;
    totalPages: number;
  };
};
```

UI: selecty projektu/pracodawcy (lista z `/api/projects`, `/api/employers`), typ, zakres dat, pageSize 10/25/50/100, prev/next. Layout jak mockup `summary.html`.

**DoD kroku:**

- Zmiana filtrów / strony / pageSize widać na liście.
- Brak odczytu z Google Sheets.

#### Propozycja commit message

```text
feat(summary): proxy intervals through BFF and paginate history in UI

Expose filtered session intervals from the API so summary stays DB-backed and the BFF stays validation-only.
```

---

## FAZA 5 — Audit BFF + domknięcie `features/`

**Mapowanie major:** 4.5.

### KROK 1 — Sprzątanie i weryfikacja granic

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Kod UI obszarowy w `features/*`; BFF bez max-1-sesji / enqueue Sheets (`SPEC-FRONTEND` F-2, F-7; `SPEC-GRANICE`).

**Artefakty:**

- Usuń: `apps/frontend/src/components/tracking-panel.tsx`, `catalog-panel.tsx` jeśli nieużywane
- Przenieś / zostaw: `login-form.tsx` w `components/` lub `features/auth/` — dopuszczalne w `components/` jako UI wspólne auth
- Przejrzyj: `app/api/**` — tylko Zod + `proxyToApi` / OAuth helper
- Opcjonalnie: przycisk „Połącz Sheets” w shellu/settings → `GET /api/integrations/sheets/start` (docs: przycisk UI w Fazie 4; cienkie route’y już są). Jeśli mockup go nie ma — **pomiń** (nie blokuje DoD major 4.5); major DoD fazy 4 nie wymaga OAuth button jako osobnego puntku, ale docs Fazy 3 wspominały UI w F4 — dodaj minimalny link/button w shellu **tylko** gdy nie psuje layoutu z mockupu.

**DoD kroku:**

- Brak martwych paneli w `components/` z domeną tracking/catalog.
- `features/{tracking,catalog,summary}` zawierają widoki produktowe.
- Grep BFF: brak słów kluczowych reguł sesji / `enqueue` / Sheets sync w `app/api` poza proxy OAuth.

#### Propozycja commit message

```text
refactor(frontend): finish features layout and keep BFF validation-only

Remove leftover demo panels so UI ownership matches the catalog boundaries and Sheets rules stay off the BFF.
```

---

## Weryfikacja wycinka

| Kryterium | Jak sprawdzić |
|-----------|----------------|
| DoD FAZA 0 | Spełnione (`WYKONANY`): jedna propozycja — `mockups/**/c/` |
| Nav 4 tras + DS + dark | Ręcznie w przeglądarce po loginie |
| Licznik segmentowy | Pause/resume → timer ~00:00:00 |
| 403 | Druga sesja / wymuszenie API → komunikat |
| Summary | Filtry + pageSize zmieniają listę z `/api/intervals` |
| BFF cienki | Code review `app/api/**` |
| Zgodność mockup | Side-by-side pozostały HTML vs React shell/widoki |
| Build | `pnpm --filter @time-tracking/frontend build` |

---

## Ślad do major (po implementacji — poza tą sesją)

| Major | Oczekiwany status po wdrożeniu + akceptacji |
|-------|-----------------------------------------------|
| Faza 4 (4.1–4.5) | `WYKONANY` |
| MILESTONE D | `OSIĄGNIĘTY` (gdy DoD milestone spełnione i prowadzący akceptuje start Fazy 5) |

Ten plik **nie** zmienia major.
