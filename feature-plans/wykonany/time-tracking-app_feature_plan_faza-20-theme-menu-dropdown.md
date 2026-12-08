# Time Tracking App — feature plan: Faza 20 motyw w menu + wyrównanie dropdown

**Kotwica major:** Faza 20 — Motyw w menu użytkownika + wyrównanie dropdown (kroki 20.1–20.4)  
**Źródła:** `docs/frontend_ux.md` (Design system / shell / menu użytkownika); `spec/SPEC-FRONTEND.md` (F-5, F-13, F-18); `docs/testy.md` / `SPEC-TESTY.md` (frontend bez unit component); `time-tracking-app_major_plan.md`  
**Świadome odłożenie:** Faza 9 major = `ODŁOŻONA` — potwierdzone przez użytkownika przed tym planem.

**Statusy kroków feature:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Pełna Faza 20 major |
| Plik | `feature-plans/time-tracking-app_feature_plan_faza-20-theme-menu-dropdown.md` |
| Poza zakresem | Faza 9; zmiana mechanizmu persystencji motywu; aktywacja Klucze API / modal; nowe zależności npm; rozbudowa krytycznej ścieżki E2E o pełny OAuth Sheets |
| Pass rozwojowy | Major **20.1+20.2+20.3 → KROK 1** (jeden refaktor shella: switch w menu przed usunięciem toggle z top bara; alignment razem z blokiem motywu). **20.4 → KROK 2**. Kolejność `KROK` ≠ numeracja major (scalenie 20.1–20.3). Brak innych przesunięć. |

**Decyzje HOW:**

1. Reuse istniejącego `Switch` (`@/components/ui/switch`, Base UI `@base-ui/react/switch` — jak w create projektu); semantyka `checked === true` → `light`, `false` → `dark`.
2. Logika odczytu/zapisu motywu z `theme-toggle.tsx` przeniesiona do `ThemeMenuSwitch` (ten sam `THEME_COOKIE` / `writeThemeCookie` / migracja LS → cookie); plik `theme-toggle.tsx` usunięty po wpięciu.
3. Blok motywu = zwykły kontener w `DropdownMenuContent` (nie `DropdownMenuItem`), żeby klik switcha nie zamykał menu jak pozycja akcji (Context7 Base UI Menu: `closeOnClick` dotyczy Item; treść poza Item nie jest pozycją menu).
4. Wyrównanie prawe: `items-end` na bloku motywu + `justify-end` na `DropdownMenuItem` (Klucze API / Sheets / Wyloguj).

---

## Założenia (stack — odwołania)

- Frontend Next **16** App Router; shell client: `apps/frontend/src/components/app-shell.tsx`.
- Motyw: cookie `tt-theme` + class `dark` na `html` (`apps/frontend/src/lib/theme.ts`) — bez zmiany kontraktu (`SPEC-FRONTEND` F-5; major: persystencja bez zmian). Docs wspominają też LS; obecny kod już migruje LS → cookie przy pierwszym odczycie — zachować.
- UI: shadcn / Base UI **1.9.x** — `Switch` (`checked` / `onCheckedChange`), `DropdownMenu*` już w shellu (Faza 16).
- Typy: `Theme = "light" | "dark"` z `theme.ts`; propsy z jawnymi typami; bez `any`.
- Testy: frontend v1 bez unit/component (`docs/testy.md`, `SPEC-TESTY` F-4); DoD = smoke ręczny / opcjonalny lekki Playwright tylko jeśli tani.

---

## FAZA 1 — Motyw w menu użytkownika + wyrównanie dropdown

### KROK 1 — Switch motywu w dropdown + usunięcie ThemeToggle z top bara + alignment prawej

**Status:** `WYKONANY`

**Cel:** Jedyna ścieżka zmiany motywu = switch w menu użytkownika (off = `dark`, on = `light`, etykieta wartości pod switchem, bez labela „Motyw”); brak osobnego toggle w top barze; pozycje dropdown (w tym blok motywu) wyrównane do prawej. Major 20.1–20.3; `docs/frontend_ux.md`; `SPEC-FRONTEND` F-5, F-13, F-18. Odniesienie: Faza 4 / Krok 4.1 oraz Faza 16 (`WYKONANY`) — lokalizacja kontroli i layout menu, nie rewrite persystencji ani semantyki Sheets/logout.

**Artefakty:**

- Nowe: `apps/frontend/src/components/theme-menu-switch.tsx`
- Usunięcie: `apps/frontend/src/components/theme-toggle.tsx` (po braku calleri)
- Zmiana: `apps/frontend/src/components/app-shell.tsx`

**Biblioteki / API:** Context7 `/websites/base-ui_react` (Switch Root: `checked`, `onCheckedChange`; Menu: treść poza Item nie wymaga `closeOnClick`). Reuse lokalnego `Switch` jak w `projects-panel.tsx`.

#### Nowy plik — `theme-menu-switch.tsx` (kompletny)

```tsx
"use client";

import { useLayoutEffect, useState, type ReactElement } from "react";
import { Switch } from "@/components/ui/switch";
import {
  THEME_COOKIE,
  themeFromCookie,
  writeThemeCookie,
  type Theme,
} from "@/lib/theme";

function readDomTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function readCookieRaw(): string | undefined {
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${THEME_COOKIE}=([^;]*)`),
  );
  return match?.[1] === undefined
    ? undefined
    : decodeURIComponent(match[1]);
}

export function ThemeMenuSwitch(): ReactElement {
  const [theme, setTheme] = useState<Theme>("dark");

  useLayoutEffect(() => {
    const cookieRaw = readCookieRaw();
    if (cookieRaw === "light" || cookieRaw === "dark") {
      setTheme(themeFromCookie(cookieRaw));
      return;
    }

    const fromLs = localStorage.getItem(THEME_COOKIE);
    if (fromLs === "light" || fromLs === "dark") {
      document.documentElement.classList.toggle("dark", fromLs === "dark");
      writeThemeCookie(fromLs);
      localStorage.removeItem(THEME_COOKIE);
      setTheme(fromLs);
      return;
    }

    setTheme(readDomTheme());
  }, []);

  function applyTheme(next: Theme): void {
    document.documentElement.classList.toggle("dark", next === "dark");
    writeThemeCookie(next);
    localStorage.removeItem(THEME_COOKIE);
    setTheme(next);
  }

  return (
    <div
      data-testid="user-menu-theme"
      className="flex flex-col items-end gap-1 px-1.5 py-1"
    >
      <Switch
        data-testid="user-menu-theme-switch"
        checked={theme === "light"}
        onCheckedChange={(checked) => {
          applyTheme(checked ? "light" : "dark");
        }}
        aria-label={theme}
      />
      <span
        data-testid="user-menu-theme-label"
        className="text-xs text-muted-foreground"
      >
        {theme}
      </span>
    </div>
  );
}
```

#### Refaktor — `app-shell.tsx`

Plik: `apps/frontend/src/components/app-shell.tsx`

**teraz (import ThemeToggle):**

```tsx
import { ThemeToggle } from "@/components/theme-toggle";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
```

**zamień na:**

```tsx
import { ThemeMenuSwitch } from "@/components/theme-menu-switch";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
```

**teraz (`DropdownMenuContent` + pozycje):**

```tsx
        <DropdownMenuContent align="end" className="min-w-48">
          <DropdownMenuItem disabled data-testid="user-menu-api-keys">
            Klucze API
          </DropdownMenuItem>
          <DropdownMenuItem
            data-testid="user-menu-sheets"
            render={<a href="/api/integrations/sheets/start" />}
          >
            Połącz z Sheets
          </DropdownMenuItem>
          <DropdownMenuItem
            data-testid="user-menu-logout"
            variant="destructive"
            onClick={() => void logout()}
          >
            Wyloguj
          </DropdownMenuItem>
        </DropdownMenuContent>
```

**zamień na:**

```tsx
        <DropdownMenuContent align="end" className="min-w-48">
          <ThemeMenuSwitch />
          <DropdownMenuItem
            disabled
            data-testid="user-menu-api-keys"
            className="justify-end"
          >
            Klucze API
          </DropdownMenuItem>
          <DropdownMenuItem
            data-testid="user-menu-sheets"
            className="justify-end"
            render={<a href="/api/integrations/sheets/start" />}
          >
            Połącz z Sheets
          </DropdownMenuItem>
          <DropdownMenuItem
            data-testid="user-menu-logout"
            className="justify-end"
            variant="destructive"
            onClick={() => void logout()}
          >
            Wyloguj
          </DropdownMenuItem>
        </DropdownMenuContent>
```

**teraz (mobile top bar — ThemeToggle + UserMenu):**

```tsx
          <div className="ml-auto flex items-center gap-2 md:hidden">
            <ThemeToggle className="h-11 px-3" />
            <UserMenu />
```

**zamień na:**

```tsx
          <div className="ml-auto flex items-center gap-2 md:hidden">
            <UserMenu />
```

**teraz (desktop — ThemeToggle + UserMenu):**

```tsx
          <div className="hidden md:ml-auto md:flex md:items-center md:gap-[0.45rem]">
            <ThemeToggle />
            <UserMenu />
          </div>
```

**zamień na:**

```tsx
          <div className="hidden md:ml-auto md:flex md:items-center md:gap-[0.45rem]">
            <UserMenu />
          </div>
```

**Kolejność w kroku:** (1) dodać `theme-menu-switch.tsx`, (2) wpiąć w `app-shell` + usunąć `ThemeToggle` z top bara + alignment, (3) usunąć `theme-toggle.tsx` (grep: zero importów).

**Testy:** brak nowego unit/component. Opcjonalnie: ręczny smoke (poniżej DoD). Nie rozbudowuj krytycznej ścieżki E2E o pełny dropdown Sheets.

**DoD kroku:**

- Dropdown: kolejność switch → Klucze API → Połącz z Sheets → Wyloguj.
- Switch: off → `dark`, on → `light`; pod spodem tekst `dark`/`light`; brak labela „Motyw”.
- Top bar (mobile i desktop) bez osobnego toggle / buttona motywu.
- Zawartość dropdown wyrównana do prawej (blok motywu + pozycje).
- `html` dostaje / traci class `dark`; cookie `tt-theme` jak dotychczas.
- Plik `theme-toggle.tsx` nie istnieje; brak dangling importów.

---

### KROK 2 — Brak regresji: Klucze API / Sheets / Wyloguj + persystencja

**Status:** `WYKONANY`

**Cel:** Po przeniesieniu motywu semantyka pozostałych pozycji menu i persystencja motywu bez regresji. Major 20.4; `SPEC-FRONTEND` F-18; Faza 16 (`WYKONANY`) — bez zmiany kontraktu Sheets/logout/Klucze API.

**Artefakty:**

- Bez nowych plików produkcyjnych (weryfikacja po KROK 1).
- Opcjonalnie, tylko jeśli tani: dopisek asercji w istniejącym E2E po `loginAsDemo` (np. `user-menu-trigger` → open → `user-menu-api-keys` disabled + `user-menu-theme-switch` visible) — **nie** obowiązkowe.

**Implementacja (checklist weryfikacji, nie nowy kod):**

1. Otwórz menu → **Klucze API** widoczne, nieaktywne (brak nawigacji / modala).
2. **Połącz z Sheets** → nadal `href="/api/integrations/sheets/start"` (bez zmiany flow OAuth w tej fazie).
3. **Wyloguj** → `POST /api/auth/logout`, redirect `/` jak wcześniej.
4. Przełącz switch light ↔ dark → class `dark` + cookie `tt-theme`; po reload ten sam motyw.
5. Brak drugiego controla motywu w top barze (viewport mobile i desktop).

**DoD kroku:**

- Klucze API disabled; Sheets i logout semantycznie jak przed Fazą 20.
- Motyw po przełączeniu persystuje (reload zachowuje wybór).
- Brak regresji triggera menu / otwierania / Escape / zamknięcia przy zmianie trasy (zachowanie Fazy 16).

---

#### Propozycja commit message

```text
feat(shell): move theme switch into the user menu dropdown

Remove the separate top-bar theme toggle and right-align menu rows while keeping existing tt-theme persistence.
```

---

## Weryfikacja wycinka

| Kryterium | Źródło | Jak sprawdzić |
|-----------|--------|----------------|
| Motyw tylko w menu (switch) | major DoD; F-5 / F-18; `frontend_ux.md` | Brak ThemeToggle w top barze; switch w dropdown |
| Semantyka off/on + etykieta | major 20.1; F-18 | off=`dark`, on=`light`; tekst pod switchem |
| Kolejność pozycji | major; F-18 | switch → Klucze API → Sheets → Wyloguj |
| Alignment prawej | major 20.3; F-18 | `items-end` / `justify-end` |
| Persystencja bez zmiany kontraktu | major 20.4; F-5 | cookie `tt-theme` + class `dark` |
| Brak regresji menu | major 20.4; Faza 16 | Klucze disabled; Sheets href; logout |
| Zgodność SPEC / docs | F-5, F-13, F-18 | bez osobnego toggle w top barze |

---

## Ślad do major (po implementacji — informacyjnie)

Ten skill **nie** zmienia major. Po ręcznej implementacji (`/feature-implementation` opcjonalnie) użytkownik może oznaczyć:

| Pozycja major | Oczekiwany status po implementacji |
|---------------|-------------------------------------|
| Faza 20 | `WYKONANY` |
| Krok 20.1 | `WYKONANY` |
| Krok 20.2 | `WYKONANY` |
| Krok 20.3 | `WYKONANY` |
| Krok 20.4 | `WYKONANY` |

Brak nowego `MILESTONE` po Fazie 20 w major.
