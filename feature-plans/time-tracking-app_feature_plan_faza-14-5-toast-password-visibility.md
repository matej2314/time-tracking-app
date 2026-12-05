# Time Tracking App — feature plan: Faza 14.5 toast + widoczność hasła

**Kotwica major:** Faza 14.5 — Toast UI + widoczność hasła (frontend) (kroki 14.5.1–14.5.3)  
**Źródła:** `docs/frontend_ux.md`, `docs/auth_security.md`, `docs/testy.md`; `spec/SPEC-FRONTEND.md` F-8, F-9, F-15, F-16; major `time-tracking-app_major_plan.md`  
**Plik:** `feature-plans/time-tracking-app_feature_plan_faza-14-5-toast-password-visibility.md`  
**Statusy kroków:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

**Uwaga wejścia:** Faza 9 major ma status `ODŁOŻONA` — świadoma decyzja zleceniodawcy; ten wycinek **nie** zależy od mutacji Tracking / sync wierszy Sheets.

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Cała Faza 14.5 major: Sonner/`Toaster` + migracja ephemeralnego feedbacku → rytm create katalogu → toggle widoczności hasła na `/` |
| Poza zakresem | API / BFF / persistence; Faza 9; Faza 15 (Google login); `next-themes`; Alert Dialog / drugi system powiadomień; Input Group (nieobecny w `components/ui`) |
| Pass rozwojowy | `Toaster` przed migracją paneli; create (F-8) po kanonie toast; toggle hasła po toastach auth. **Brak przesunięć** między fazami major |
| Biblioteki | `sonner` (Context7 `/emilkowalski/sonner`: `Toaster` + `toast.success` / `toast.error`; `theme: 'light' \| 'dark'`); shadcn `@shadcn/sonner` (MCP) — **bez** `next-themes` (projekt: cookie + klasa `dark` na `html`) |

---

## Założenia

- Normy: `SPEC-FRONTEND` F-8, F-9, F-15, F-16; `docs/frontend_ux.md` (toast Sonner, create + pauza, show/hide hasła).
- Wyłącznie frontend. Hint polityki hasła **zostaje inline**; loading / empty **lokalnie**.
- Motyw: istniejący `THEME_COOKIE` + `html.dark` (`theme-toggle.tsx`) — wrapper `Toaster` synchronizuje `theme` z DOM (MutationObserver), bez nowego ThemeProvider.
- Instalacja: z `apps/frontend` — `npx shadcn@latest add sonner` **albo** `pnpm add sonner` + ręczny plik jak w KROK 1; wygenerowany kod zależny od `next-themes` **zamień** na wersję poniżej.
- Kanon wywołań: `toast.success(text)` / `toast.error(text)`; bez drugiego kanału pod inputem dla ephemeralnego sukcesu/błędu.
- Create: `SUCCESS_CLOSE_MS = 600` (w zakresie 0,5–0,7 s) zostaje.
- Typy: bez `any`; jawne typy na eksportach / propsach; `import type` gdzie tylko typy.
- Testy: unit komponentów **nie** jest bramką (`SPEC-FRONTEND` / `docs/testy.md`); e2e login (`login-password`) bez regresji; po migracji brak asercji e2e na stały `tracking-error` / `day-feed-error` w DOM (obecne e2e ich nie wymagają).

---

## FAZA 1 — Sonner / Toaster + kanon toastów

Mapowanie: major 14.5.1.

### KROK 1 — Dependencja `sonner` + `ui/sonner` + montaż w root layout

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Host toastów dostępny na `/` i w shellu aplikacji (`SPEC-FRONTEND` F-15, major 14.5.1).

**Artefakty:**

- Nowy: `apps/frontend/src/components/ui/sonner.tsx`
- Zmiana: `apps/frontend/package.json` (+ lockfile) — zależność `sonner`
- Zmiana: `apps/frontend/src/app/layout.tsx` — montaż `<Toaster />`

**Implementacja:**

1. Z katalogu `apps/frontend` dodać komponent Sonner (CLI shadcn **lub** `pnpm add sonner` + plik poniżej).
2. **Nie** dodawać `next-themes`. Jeśli CLI wstawi `useTheme` z `next-themes` — zastąp plik kompletnym kodem:

```tsx
"use client";

import { useEffect, useState, type CSSProperties, type ReactElement } from "react";
import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

function readDomTheme(): NonNullable<ToasterProps["theme"]> {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function Toaster(props: ToasterProps): ReactElement {
  const [theme, setTheme] = useState<ToasterProps["theme"]>("dark");

  useEffect(() => {
    const sync = (): void => {
      setTheme(readDomTheme());
    };
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => {
      mo.disconnect();
    };
  }, []);

  return (
    <Sonner
      theme={theme}
      className="toaster group"
      richColors
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as CSSProperties
      }
      {...props}
    />
  );
}
```

3. Root layout — montaż obok `children` (login poza `AppShell`):

**teraz** (`apps/frontend/src/app/layout.tsx`):

```tsx
      <body>{children}</body>
```

**zamień na:**

```tsx
      <body>
        {children}
        <Toaster />
      </body>
```

Import: `import { Toaster } from "@/components/ui/sonner";`

**Biblioteki / API:** Context7 Sonner — jeden `<Toaster />` w drzewie; `theme` z props. shadcn MCP: `npx shadcn@latest add @shadcn/sonner` (adaptacja bez `next-themes`).

**Testy:** brak osobnego unit; smoke: build/dev ładuje layout bez błędu hydracji.

**DoD kroku:**

- Pakiet `sonner` w zależnościach frontendu.
- `Toaster` zamontowany w root layout; zmiana light/dark aktualizuje motyw toastów.
- Brak zależności od `next-themes`.

---

### KROK 2 — Migracja ephemeralnego feedbacku paneli i auth

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Sukces/błąd ephemeralny → `toast.*`; usunąć stały tekst pod inputem / w panelu jako kanon (`SPEC-FRONTEND` F-15). **Bez** zmiany rytmu create katalogu (to FAZA 2) — w tym kroku: delete listy katalogu, auth, tracking, summary, export, sheets, day-feed error.

**Artefakty (zmiana):**

- `apps/frontend/src/components/login-form.tsx`
- `apps/frontend/src/features/tracking/tracking-panel.tsx`
- `apps/frontend/src/features/summary/summary-panel.tsx`
- `apps/frontend/src/features/export/export-panel.tsx`
- `apps/frontend/src/features/sheets/sheets-panel.tsx`
- `apps/frontend/src/features/catalog/employers-panel.tsx` (tylko `listError` / delete)
- `apps/frontend/src/features/catalog/projects-panel.tsx` (tylko `listError` / delete)
- `apps/frontend/src/features/day-feed/use-day-feed.ts`
- `apps/frontend/src/features/day-feed/day-feed-list.tsx`

**Implementacja (kolejność):**

#### Auth — `login-form.tsx`

- `import { toast } from "sonner";`
- Usuń stan `error` / `setError` oraz bloki `<p className="… text-destructive">{error}</p>`.
- Przy błędzie login/register API: `toast.error(data?.message ?? "…")`.
- Mismatch / polityka hasła: `toast.error(…)` (te same teksty co dziś).
- Sukces register: `toast.success("Konto utworzone. Zaloguj się.")` przed przełączeniem na tab login.
- Czyść `setError(null)` przy zmianie taba — usuń (brak stanu).

**teraz** (fragment błędu login):

```tsx
        setError(data?.message ?? "Logowanie nieudane");
```

**zamień na:**

```tsx
        toast.error(data?.message ?? "Logowanie nieudane");
```

Analogicznie register / mismatch / polityka → `toast.error(…)`. Usuń render `{error ? <p>…` w obu formularzach.

#### Tracking — `tracking-panel.tsx`

- `import { toast } from "sonner";`
- Zamiast `setError(…)`: `toast.error(…)`.
- Usuń stan `error` i blok `data-testid="tracking-error"` (e2e go nie asertuje).

**teraz:**

```tsx
      setError(data?.message ?? `Błąd ${res.status}`);
```

**zamień na:**

```tsx
      toast.error(data?.message ?? `Błąd ${res.status}`);
```

#### Summary / export / sheets

Ten sam wzorzec:

- Przy błędzie fetch: `toast.error(errorMessage(…) | stały komunikat)`.
- Usuń lokalny `<p className="… text-destructive">` / `role="alert"` dla tych ephemeralnych błędów.
- Loading / empty **bez zmian**.

Przykład export — **teraz:**

```tsx
        setError(errorMessage(body, res.status));
```

**zamień na:**

```tsx
        toast.error(errorMessage(body, res.status));
```

Usuń stan `error` i JSX alertu, jeśli nie służy niczemu innemu.

#### Katalog — tylko delete / `listError`

W `employers-panel.tsx` / `projects-panel.tsx`:

**teraz:**

```tsx
      setListError(errorMessage(await res.json().catch(() => null), res.status));
```

**zamień na:**

```tsx
      toast.error(errorMessage(await res.json().catch(() => null), res.status));
```

Usuń `listError` state + `<p>…{listError}</p>`. **Nie** ruszaj `feedback` / message pod inputem w Dialog create w tym kroku.

#### Day feed

W `use-day-feed.ts` przy ustawianiu komunikatu błędu wywołaj też toast:

**teraz:**

```tsx
        if (!cancelled) setError("Nie udało się wczytać feedu dnia");
```

**zamień na:**

```tsx
        if (!cancelled) {
          const msg = "Nie udało się wczytać feedu dnia";
          setError(msg);
          toast.error(msg);
        }
```

Analogicznie soft SSE (`Połączenie feedu chwilowo niedostępne`) — toast tylko gdy faktycznie ustawiasz nowy błąd (zachowaj `e ??`, toast w gałęzi gdy `e` było `null`).

W `day-feed-list.tsx` usuń lokalny blok `data-testid="day-feed-error"`; loading / empty zostają. Empty: warunek bez `!error` (błąd nie blokuje empty list):

**teraz:**

```tsx
      ) : !error && items.length === 0 ? (
```

**zamień na:**

```tsx
      ) : items.length === 0 ? (
```

**Biblioteki:** `toast` z `sonner` (Context7).

**Testy:** ręczny smoke / istniejące e2e critical-path + login; bez nowych unitów.

**DoD kroku:**

- Auth, tracking, summary, export, sheets, delete katalogu, błędy day-feed idą przez toast.
- Brak stałego tekstu destructive jako kanonu tych komunikatów.
- Loading / empty / hint polityki nietknięte semantycznie.
- Create katalogu nadal ze starym `feedback` pod inputem (do FAZA 2).

---

#### Propozycja commit message

```text
feat(frontend): route ephemeral panel feedback through Sonner toasts

Mount a cookie/DOM-theme Toaster and replace inline success/error copy
with toast.success/error so auth and panels share one feedback channel.
```

---

## FAZA 2 — Create katalogu: toast + pauza

Mapowanie: major 14.5.2 / `SPEC-FRONTEND` F-8.

### KROK 1 — Dialog create employers/projects bez message pod inputem

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Sukces: toast → pauza 600 ms → close → refresh; błąd: toast, modal otwarty; ×/overlay bez zmian.

**Artefakty (zmiana):**

- `apps/frontend/src/features/catalog/employers-panel.tsx`
- `apps/frontend/src/features/catalog/projects-panel.tsx`

**Implementacja:**

W obu panelach:

1. `import { toast } from "sonner";` (jeśli jeszcze nie z FAZA 1).
2. Usuń typ `FormFeedback`, stan `feedback` / `setFeedback`, JSX `{feedback ? <p>…`.
3. `resetForm`: tylko czyszczenie pól (name / stack / employerId jak dziś); bez feedback.
4. Przy błędzie create:

**teraz:**

```tsx
        setFeedback({
          kind: "error",
          text: errorMessage(await res.json().catch(() => null), res.status),
        });
```

**zamień na:**

```tsx
        toast.error(
          errorMessage(await res.json().catch(() => null), res.status),
        );
```

5. Przy sukcesie:

**teraz:**

```tsx
      setFeedback({ kind: "success", text: "Dodano pracodawcę." });
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, SUCCESS_CLOSE_MS);
      });
```

**zamień na:**

```tsx
      toast.success("Dodano pracodawcę.");
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, SUCCESS_CLOSE_MS);
      });
```

(Projects: `"Dodano projekt."`.)

6. Reszta flow (`closeGenerationRef`, `handleOpenChange`, `SUCCESS_CLOSE_MS = 600`) **bez zmian**.

**DoD kroku:**

- Sukces create: toast + pauza 0,5–0,7 s + close + refresh.
- Błąd: toast, modal otwarty, brak message pod inputem.
- × / overlay zamyka i resetuje formularz jak dziś.

---

#### Propozycja commit message

```text
feat(catalog): show create dialog feedback via toast with close delay

Keep the 0.5–0.7s pause before closing the modal on success; errors stay
in an open dialog without inline messages under the inputs.
```

---

## FAZA 3 — Widoczność hasła

Mapowanie: major 14.5.3 / `SPEC-FRONTEND` F-16.

### KROK 1 — Toggle show/hide na trzech polach hasła

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Pola hasło (login), hasło (register), powtórz hasło — `password` ↔ `text`; domyślnie ukryte; Input + Button + ikony lucide (DS); bez zmian API/BFF; hint polityki inline; naruszenia już toast (FAZA 1).

**Artefakty (zmiana):**

- `apps/frontend/src/components/login-form.tsx`

**Implementacja:**

W tym samym pliku (bez nowego pakietu / Input Group):

```tsx
import { EyeIcon, EyeOffIcon } from "lucide-react";
```

Stany (lub trzy boole / jeden rekord):

```tsx
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegPasswordConfirm, setShowRegPasswordConfirm] = useState(false);
```

Wzorzec pola (login — analogicznie register ×2):

**teraz:**

```tsx
            <Input
              id="password"
              data-testid="login-password"
              type="password"
              className="h-11 rounded-xl px-3 md:h-10"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
```

**zamień na:**

```tsx
            <div className="relative">
              <Input
                id="password"
                data-testid="login-password"
                type={showLoginPassword ? "text" : "password"}
                className="h-11 rounded-xl px-3 pr-11 md:h-10"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="absolute top-1/2 right-1.5 h-8 w-8 -translate-y-1/2"
                aria-label={
                  showLoginPassword ? "Ukryj hasło" : "Pokaż hasło"
                }
                aria-pressed={showLoginPassword}
                onClick={() => setShowLoginPassword((v) => !v)}
              >
                {showLoginPassword ? (
                  <EyeOffIcon className="size-4" />
                ) : (
                  <EyeIcon className="size-4" />
                )}
              </Button>
            </div>
```

Register / powtórz hasło: te same `data-testid` (`register-password`, `register-password-confirm`); `disabled={!registrationEnabled}` na Input **i** Button toggle gdy rejestracja nieaktywna.

**DoD kroku:**

- Trzy pola z działającym show/hide; start = ukryte.
- Hint polityki inline bez regresji; flow register/login bez regresji treści.
- Brak zmian kontraktu API/BFF.

---

#### Propozycja commit message

```text
feat(auth): add show/hide toggles on login and register password fields

Keep passwords masked by default and leave the register policy hint
inline while ephemeral auth errors stay on Sonner toasts.
```

---

## Weryfikacja wycinka

| Kryterium | Dowód |
|-----------|--------|
| F-15 / major 14.5.1 | `Toaster` w root layout; typowe sukcesy/błędy → `toast.*` |
| F-8 / major 14.5.2 | Create: toast + 600 ms + close + refresh; błąd bez close / bez message pod inputem |
| F-16 / major 14.5.3 | Trzy toggle’e hasła na `/` |
| F-9 | Hint polityki inline; naruszenia → toast |
| Loading / empty | Lokalnie (tracking nie dotyczy; day-feed / listy) |
| Bez API/BFF | Diff tylko `apps/frontend` (+ lockfile) |
| Motyw | Brak `next-themes`; sync z `html.dark` |
| Docs/SPEC | Zgodność z `docs/frontend_ux.md`, `SPEC-FRONTEND` F-8/F-15/F-16 |

Checklist ręczny po implementacji:

- [ ] Login błąd → toast; sukces → `/home`
- [ ] Register: polityka / mismatch / API → toast; sukces → toast + tab login; hint widoczny
- [ ] Tracking 403 → toast (bez stałego bloku pod timerem)
- [ ] Create employer/project: toast + pauza + close; błąd: toast, modal otwarty
- [ ] Delete katalogu / sheets / export / summary → toast przy błędzie
- [ ] Trzy show/hide; dark/light nie psuje toastów

---

## Ślad do major (po implementacji — poza tą sesją)

Po wdrożeniu kodu (osobna sesja / ręczne `/feature-implementation`):

| Pozycja major | Oczekiwany status |
|---------------|-------------------|
| Faza 14.5 | `WYKONANY` |
| Krok 14.5.1 | `WYKONANY` |
| Krok 14.5.2 | `WYKONANY` |
| Krok 14.5.3 | `WYKONANY` |

Ten skill **nie** zmienia majora.

---

## Checklist jakości planu

- [x] Kotwica = Faza 14.5; bramka ścieżki wstecz OK; Faza 9 `ODŁOŻONA` potwierdzona świadomie
- [x] Nagłówki wyłącznie `FAZA` / `KROK`
- [x] Commit message EN (Conventional Commits) na końcu każdej fazy
- [x] Nowy plik `sonner.tsx` = kompletny kod; refaktory = `teraz` → `zamień na`
- [x] Pass rozwojowy: Toaster → panele → create → toggle
- [x] Bez odwołań do planów pomocniczych w rootcie
- [x] Major / docs / SPEC nietknięte w tej sesji
