---
wersja: 1
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-11-29
---

# SPEC — Frontend / UX

## Cel / zakres względem dokumentacji

Norma implementacji UI wg `docs/frontend_ux.md`. Kontrakt BFF/API: `dokumentacja_komunikacji.md`, `SPEC-KOMUNIKACJA.md`. Bez reguł Sheets w UI (`SPEC-SHEETS.md`).

## Wymagania

F-1. Trasy App Router: `/` (login), `/home` (tracking), `/employers`, `/projects`, `/summary`.

F-2. BFF wyłącznie w `app/api`: Zod + proxy; **zero** reguł domenowych trackingu / syncu.

F-3. Licznik na `/home` jest **segmentowy** (reset przy pause/resume); suma sesji nie jest głównym timerem.

F-4. `/summary` korzysta z `GET /intervals` z filtrami oraz `page` / `pageSize` (wybór rozmiaru strony w UI).

F-5. Dark mode z **toggle** w shellu (light/dark); tokeny CSS spójne dla obu motywów.

F-6. Design system v1: Sora (display) + Source Sans 3 (body); neutralny tool; gęstość comfortable; shadcn + Tailwind + iconify.

F-7. Docelowo kod UI obszarowy w `features/<obszar>/` zgodnie z `architektura_katalogi_pliki.md`.

## Norma implementacji

### Wzorce i decyzje

- Hooki do stanu i wywołań BFF; typy w `*.types.ts`.
- Shell z nav do czterech widoków aplikacji + toggle motywu.
- Komunikat błędu aktywnej sesji mapowany z envelope API (403).

### Wolno

- Persystować preferencję dark mode w `localStorage` (lub równoważne).
- Używać wspólnych komponentów shadcn w `components/ui`.
- Stopniowo przenosić panele ze stanu wyjściowego do `features/*`.

### Nie wolno

- Wołać Nest, Prisma, workera ani Google bezpośrednio z klienta przeglądarki z pominięciem BFF.
- Implementować przejść sesji trackingu wyłącznie w React jako SSOT.
- Pomijać paginacji na `/summary` albo hardcodować nieskończoną listę bez `page`/`pageSize`.
- Wprowadzać drugiego zestawu fontów/kolorów poza tokenami DS bez aktualizacji `frontend_ux.md`.
- Wymagać unit testów komponentów jako bramki v1 (`docs/testy.md`).

### Zatwierdzony stack (obszar)

- Next.js (App Router), React, Tailwind, shadcn/ui, iconify/react, Zod.
- Fonty: Sora, Source Sans 3 via `next/font`.

## Kryteria akceptacji

- [ ] Zalogowany user nawiguje `/home` ↔ `/employers` ↔ `/projects` ↔ `/summary`.
- [ ] Pause/resume resetuje widoczny licznik segmentu.
- [ ] `/summary` zmienia stronę i `pageSize` z widocznym efektem na liście (API paginuje).
- [ ] Toggle dark mode przełącza tokeny na `html` / root.
- [ ] BFF nie zawiera logiki max-1-sesji ani enqueue Sheets.

## Poza zakresem

- i18n, Google login UI, osobny brand book.
- Visual regression / Storybook jako wymóg v1.
