---
wersja: 2
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-11-30
---

# SPEC — Frontend / UX

## Cel / zakres względem dokumentacji

Norma implementacji UI wg `docs/frontend_ux.md` (w tym SoT layoutu: `docs/mockups/main/c/`, `docs/mockups/pages/c/`). Kontrakt BFF/API: `dokumentacja_komunikacji.md`, `SPEC-KOMUNIKACJA.md`. Bez reguł Sheets w UI (`SPEC-SHEETS.md`).

## Wymagania

F-1. Trasy App Router: `/` (login), `/home` (tracking), `/employers`, `/projects`, `/summary`.

F-2. BFF wyłącznie w `app/api`: Zod + proxy; **zero** reguł domenowych trackingu / syncu.

F-3. Licznik na `/home` jest **segmentowy** (reset przy pause/resume); suma sesji nie jest głównym timerem; układ **timer-first** jak w mockupie c.

F-4. `/summary` korzysta z `GET /intervals` z filtrami oraz `page` / `pageSize` (wybór rozmiaru strony w UI).

F-5. Dark mode z **toggle** w shellu (light/dark); tokeny CSS spójne dla obu motywów; persystencja np. `localStorage` (`tt-theme`) + class `dark` na `html`.

F-6. Design system v1: Sora (display) + Source Sans 3 (body); **ciepły tool** z accentem terracotta i tokenami z `docs/frontend_ux.md` / mockupu c; gęstość comfortable; slim top bar; shadcn + Tailwind + iconify.

Zmiana względem: wcześniejsze F-6 „neutralny tool” oraz zakaz cream+terracotta w docs. Obowiązuje zaakceptowany mockup c.

F-7. Docelowo kod UI obszarowy w `features/<obszar>/` zgodnie z `architektura_katalogi_pliki.md`.

## Norma implementacji

### Wzorce i decyzje

- Hooki do stanu i wywołań BFF; typy w `*.types.ts`.
- Shell: slim top bar z nav do czterech widoków aplikacji + toggle motywu (jak `docs/mockups/pages/c/`).
- Komunikat błędu aktywnej sesji mapowany z envelope API (403).
- Układ i tokeny kolorów **zgodne** z pozostałym mockupem c — nie równoległy zestaw barw „na oko”.

### Wolno

- Persystować preferencję dark mode w `localStorage` (lub równoważne).
- Używać wspólnych komponentów shadcn w `components/ui`.
- Stopniowo przenosić panele ze stanu wyjściowego do `features/*`.
- Pokazać zakładkę rejestracji wyłącznie wizualnie (disabled / hint poza v1), bez endpointu.

### Nie wolno

- Wołać Nest, Prisma, workera ani Google bezpośrednio z klienta przeglądarki z pominięciem BFF.
- Implementować przejść sesji trackingu wyłącznie w React jako SSOT.
- Pomijać paginacji na `/summary` albo hardcodować nieskończoną listę bez `page`/`pageSize`.
- Wprowadzać drugiego zestawu fontów/kolorów poza tokenami DS bez aktualizacji `frontend_ux.md` (i bez aktualizacji SoT w `docs/mockups/` gdy zmienia się układ).
- Wymagać unit testów komponentów jako bramki v1 (`docs/testy.md`).
- Wdrażać fioletowego gradientu AI ani drugiego accentu konkurującego z terracotta v1.

### Zatwierdzony stack (obszar)

- Next.js (App Router), React, Tailwind, shadcn/ui, iconify/react, Zod.
- Fonty: Sora, Source Sans 3 via `next/font`.
- Palette / layout SoT: `docs/mockups/main/c/`, `docs/mockups/pages/c/` + tabela tokenów w `docs/frontend_ux.md`.

## Kryteria akceptacji

- [ ] Zalogowany user nawiguje `/home` ↔ `/employers` ↔ `/projects` ↔ `/summary`.
- [ ] Pause/resume resetuje widoczny licznik segmentu; `/home` ma dominantę timera jak w mockupie c.
- [ ] `/summary` zmienia stronę i `pageSize` z widocznym efektem na liście (API paginuje).
- [ ] Toggle dark mode przełącza tokeny na `html` / root (w tym primary terracotta light/dark).
- [ ] BFF nie zawiera logiki max-1-sesji ani enqueue Sheets.
- [ ] Tokeny primary / tła są zgodne z tabelą w `docs/frontend_ux.md` (mockup c), nie z domyślnym szablonem shadcn „purple”.

## Poza zakresem

- i18n, Google login UI, osobny brand book, działająca rejestracja.
- Visual regression / Storybook jako wymóg v1.
