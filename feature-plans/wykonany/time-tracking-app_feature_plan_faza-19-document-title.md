# Time Tracking App — feature plan: Faza 19 document title `(app)`

**Kotwica major:** Faza 19 — Document title widoków `(app)` (kroki 19.1–19.2)  
**Źródła:** `docs/frontend_ux.md` (Document title); `spec/SPEC-FRONTEND.md` (F-19, kryteria); `docs/testy.md` / `SPEC-TESTY.md` (frontend bez unit component); `time-tracking-app_major_plan.md`  
**Świadome odłożenie:** Faza 9 major = `ODŁOŻONA` — potwierdzone przez użytkownika przed tym planem.

**Statusy kroków feature:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Pełna Faza 19 major |
| Plik | `feature-plans/time-tracking-app_feature_plan_faza-19-document-title.md` |
| Poza zakresem | Trasa `/` (login/register); zmiany widocznych `<h1>` paneli; etykiety nav w shellu; Faza 9 |
| Pass rozwojowy | Major **19.1 → KROK 1**, **19.2 → KROK 2**. Brak przesunięć — template w layout przed segmentami title w page. |

**Decyzje HOW:**

1. Szablon tylko w `(app)/layout.tsx` (`title.template` + wymagane przez Next `title.default`), żeby `/` pozostał poza normą F-19.
2. Pięć tras PL: `title` jako string segmentu → wynik `{Widok} = Tracking App`. `/home`: `title.absolute` (pomija template).
3. `title.default` w `(app)` = `"Tracking App"` (wymóg Next przy `template`; nie jest kanonem F-19 dla konkretnej trasy — wszystkie sześć page’y nadpisują).

---

## Założenia (stack — odwołania)

- Next.js **16.0.x** App Router (`apps/frontend`): statyczny `export const metadata: Metadata` (Context7 `/vercel/next.js` @ 16.0.3 — `generate-metadata`: `title.template` + `title.default` w layout; `title` string w page; `title.absolute` ignoruje template rodzica).
- Typy: `import type { Metadata } from "next"`; bez `any`, bez `generateMetadata` (brak danych dynamicznych).
- Frontend v1: bez unit/component testów jako bramki (`docs/testy.md`); DoD = obserwowalny `<title>` w przeglądarce / View Source.

---

## FAZA 1 — Document title widoków `(app)`

### KROK 1 — Title template w layout `(app)`

**Status:** `WYKONANY`

**Cel:** Segment `(app)` udostępnia szablon tytułów produktowych bez kolizji z shellem i bez wpływu na `/` (major 19.1; `SPEC-FRONTEND` F-19; `docs/frontend_ux.md`).

**Artefakty:**

- Zmiana: `apps/frontend/src/app/(app)/layout.tsx`

#### Refaktor — `(app)/layout.tsx`

Plik: `apps/frontend/src/app/(app)/layout.tsx`

**teraz (importy + brak metadata):**

```tsx
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactElement, ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";
```

**zamień na:**

```tsx
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import type { ReactElement, ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export const metadata: Metadata = {
  title: {
    template: "%s = Tracking App",
    default: "Tracking App",
  },
};
```

Reszta pliku (`loginFromMeBody`, `AppLayout`) **bez zmian**.

**Biblioteki / API:** Next Metadata — `title.template` działa na **dzieci** layoutu; w tym samym segmencie nie dokłada się do lokalnego `title`. `default` jest wymagane przy `template` (Context7 Next 16.0.3).

**Testy:** brak nowych plików testowych; po KROK 2 weryfikacja ręczna / View Source.

**DoD kroku:**

- `(app)/layout.tsx` eksportuje `metadata` z `title.template = "%s = Tracking App"` i `title.default`.
- Root layout / `app/page.tsx` (`/`) nietknięte.
- Shell (`AppShell`) bez zmian zachowania.

---

### KROK 2 — `metadata.title` per page (wyjątek `/home` + pięć tras PL)

**Status:** `WYKONANY`

**Cel:** Sześć tras ma tytuły zakładek 1:1 z kanonem F-19 (major 19.2; `docs/frontend_ux.md`).

**Artefakty:**

- Zmiana: `apps/frontend/src/app/(app)/home/page.tsx`
- Zmiana: `apps/frontend/src/app/(app)/employers/page.tsx`
- Zmiana: `apps/frontend/src/app/(app)/projects/page.tsx`
- Zmiana: `apps/frontend/src/app/(app)/summary/page.tsx`
- Zmiana: `apps/frontend/src/app/(app)/export/page.tsx`
- Zmiana: `apps/frontend/src/app/(app)/sheets/page.tsx`

#### Refaktor — `/home` (absolute)

Plik: `apps/frontend/src/app/(app)/home/page.tsx`

**teraz (początek pliku):**

```tsx
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactElement } from "react";
```

**zamień na:**

```tsx
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import type { ReactElement } from "react";

export const metadata: Metadata = {
  title: {
    absolute: "Tracking - Tracking App",
  },
};
```

Komponent `HomePage` i reszta pliku bez zmian.

#### Refaktor — pięć tras z segmentem tytułu

Dla każdego pliku poniżej: dodać `import type { Metadata } from "next"` (grupa type-only) oraz `export const metadata` **przed** `export default`. Treść page bez zmian.

| Plik | `metadata.title` (string) | Wynik w zakładce |
|------|---------------------------|------------------|
| `(app)/employers/page.tsx` | `"Pracodawcy"` | `Pracodawcy = Tracking App` |
| `(app)/projects/page.tsx` | `"Projekty"` | `Projekty = Tracking App` |
| `(app)/summary/page.tsx` | `"Podsumowanie"` | `Podsumowanie = Tracking App` |
| `(app)/export/page.tsx` | `"Eksport"` | `Eksport = Tracking App` |
| `(app)/sheets/page.tsx` | `"Arkusze"` | `Arkusze = Tracking App` |

Wzorzec (np. employers):

**teraz:**

```tsx
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactElement } from "react";
```

**zamień na:**

```tsx
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import type { ReactElement } from "react";

export const metadata: Metadata = {
  title: "Pracodawcy",
};
```

Analogicznie dla projects / summary / export / sheets — tylko wartość stringa wg tabeli.

**Biblioteki / API:** string `title` w page łączy się z `title.template` rodzica; `absolute` na `/home` pomija template (Context7 Next 16.0.3).

**Testy:** brak nowego suite; opcjonalnie smoke Playwright `page.title()` poza obowiązkowym E2E v1 (`docs/testy.md` — pełne UI wszystkich ekranów świadomie nie w E2E v1). DoD = ręczna obserwacja / View Source na sześciu URL.

**DoD kroku:**

| Trasa | Oczekiwany `<title>` |
|-------|----------------------|
| `/home` | `Tracking - Tracking App` |
| `/employers` | `Pracodawcy = Tracking App` |
| `/projects` | `Projekty = Tracking App` |
| `/summary` | `Podsumowanie = Tracking App` |
| `/export` | `Eksport = Tracking App` |
| `/sheets` | `Arkusze = Tracking App` |

- `/` bez wymogu zmiany w tej fazie.
- Brak zmian w `<h1>` paneli i etykietach nav.

---

#### Propozycja commit message

```text
feat(frontend): set product document titles for (app) routes

Apply Tracking App title template and absolute /home title so browser tabs match F-19 without touching visible headings or nav.
```

---

## Weryfikacja wycinka

- [ ] Kanon F-19 / `docs/frontend_ux.md` pokryty dla sześciu tras `(app)`.
- [ ] Template tylko w `(app)/layout` — `/` poza zakresem.
- [ ] Brak zmian shella / h1 / nav.
- [ ] Typy: `Metadata` z `next`; statusy kroków z trójki; major nietknięty.
- [ ] Nagłówki wyłącznie `FAZA` / `KROK`; commit message EN Conventional Commits.

## Ślad do major (po implementacji — informacyjnie)

| Pozycja major | Po implementacji |
|---------------|------------------|
| Krok 19.1 | `WYKONANY` |
| Krok 19.2 | `WYKONANY` |
| Faza 19 | `WYKONANY` |

Brak nowego `MILESTONE` bezpośrednio po Fazie 19 w majorze.
