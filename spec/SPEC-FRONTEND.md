---
wersja: 4
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-02
---

# SPEC — Frontend / UX

## Cel / zakres względem dokumentacji

Norma implementacji UI wg `docs/frontend_ux.md` (design system + zachowania UX). Pliki w `docs/mockups/` to wzór startowy / podpowiedź historyczna — nie bramka akceptacji układu. Kontrakt BFF/API: `dokumentacja_komunikacji.md`, `SPEC-KOMUNIKACJA.md`. Bez reguł Sheets w UI (`SPEC-SHEETS.md`).

## Wymagania

F-1. Trasy App Router: `/` (login), `/home` (tracking), `/employers`, `/projects`, `/summary`.

F-2. BFF wyłącznie w `app/api`: Zod + proxy; **zero** reguł domenowych trackingu / syncu.

F-3. Licznik na `/home` jest **segmentowy** (reset przy pause/resume); suma sesji nie jest głównym timerem; układ **timer-first** jak w DS v1 (`docs/frontend_ux.md`).

F-4. `/summary` korzysta z `GET /intervals` z filtrami oraz `page` / `pageSize` (wybór rozmiaru strony w UI).

F-5. Dark mode z **toggle** w shellu (light/dark); tokeny CSS spójne dla obu motywów; persystencja np. `localStorage` (`tt-theme`) + class `dark` na `html`.

F-6. Design system v1: Sora (display) + Source Sans 3 (body); **ciepły tool** z accentem terracotta i tokenami z `docs/frontend_ux.md`; gęstość comfortable; slim top bar; shadcn + Tailwind + iconify.

Zmiana względem: wcześniejsze F-6 „neutralny tool” / zakaz cream+terracotta, potem bramka „układ = mockup c jako SoT”. Obowiązuje DS i zachowania z `docs/frontend_ux.md`; mockupy nie są bramką akceptacji układu.

F-7. Docelowo kod UI obszarowy w `features/<obszar>/` zgodnie z `architektura_katalogi_pliki.md`.

F-8. Create na `/employers` i `/projects`: nad listą button **Dodaj** (toggle modala); formularz create wyłącznie w Dialog (shadcn); submit **Zapisz**. Sukces: message pod inputem → pauza 0,5–0,7 s → zamknięcie modala → refresh stanu widoku. Błąd: message pod inputem, modal otwarty. Zamknięcie bez create: **×** oraz klik w overlay; reset formularza przy zamknięciu.

F-9. Formularz rejestracji (e-mail, hasło, powtórzone hasło) **aktywny w production**; po sukcesie UI na `/` bez sesji (wymóg osobnego logowania). W non-production rejestracja nieaktywna / niedostępna.

Zmiana względem: wcześniejsze „Wolno: zakładka rejestracji wyłącznie wizualnie…” oraz „Poza zakresem: … działająca rejestracja”. Obowiązuje aktywny flow register w production wg `docs/frontend_ux.md`.

## Norma implementacji

### Wzorce i decyzje

- Hooki do stanu i wywołań BFF; typy w `*.types.ts`.
- Shell: slim top bar z nav do czterech widoków aplikacji + toggle motywu (DS v1).
- Komunikat błędu aktywnej sesji mapowany z envelope API (403).
- Układ i tokeny kolorów **zgodne** z DS w `docs/frontend_ux.md` — nie równoległy zestaw barw „na oko”.
- Create katalogu: Dialog z `components/ui`; bez inline create na stronie.

### Wolno

- Persystować preferencję dark mode w `localStorage` (lub równoważne).
- Używać wspólnych komponentów shadcn w `components/ui` (w tym Dialog do create katalogu).
- Stopniowo przenosić panele ze stanu wyjściowego do `features/*`.
- Traktować `docs/mockups/` jako podpowiedź historyczną przy implementacji DS — bez wymogu 1:1 z plikami mockupów.
- Pozostawić UI rejestracji nieaktywne w non-production (spójnie z F-9 / decyzją production-only).

### Nie wolno

- Wołać Nest, Prisma, workera ani Google bezpośrednio z klienta przeglądarki z pominięciem BFF.
- Implementować przejść sesji trackingu wyłącznie w React jako SSOT.
- Pomijać paginacji na `/summary` albo hardcodować nieskończoną listę bez `page`/`pageSize`.
- Wprowadzać drugiego zestawu fontów/kolorów poza tokenami DS bez aktualizacji `frontend_ux.md`.
- Wymagać zgodności układu z plikami w `docs/mockups/` jako SoT / bramki akceptacji.
- Wymagać unit testów komponentów jako bramki v1 (`docs/testy.md`).
- Wdrażać fioletowego gradientu AI ani drugiego accentu konkurującego z terracotta v1.
- Trzymać formularz create employers/projects jako inline na stronie zamiast w modalu (F-8).
- Traktować disabled submit rejestracji jako kanon produktu w production (F-9).
- Ustawiać sesję / cookies po samym sukcesie rejestracji — wymagane osobne logowanie.

### Zatwierdzony stack (obszar)

- Next.js (App Router), React, Tailwind, shadcn/ui, iconify/react, Zod.
- Fonty: Sora, Source Sans 3 via `next/font`.
- Palette / layout: tabela tokenów i DS w `docs/frontend_ux.md` (mockupy = wzór startowy, nie SoT).

## Kryteria akceptacji

- [ ] Zalogowany user nawiguje `/home` ↔ `/employers` ↔ `/projects` ↔ `/summary`.
- [ ] Pause/resume resetuje widoczny licznik segmentu; `/home` ma dominantę timera wg DS v1.
- [ ] `/summary` zmienia stronę i `pageSize` z widocznym efektem na liście (API paginuje).
- [ ] Toggle dark mode przełącza tokeny na `html` / root (w tym primary terracotta light/dark).
- [ ] BFF nie zawiera logiki max-1-sesji ani enqueue Sheets.
- [ ] Tokeny primary / tła są zgodne z tabelą w `docs/frontend_ux.md`, nie z domyślnym szablonem shadcn „purple”.
- [ ] Na `/employers` i `/projects`: **Dodaj** otwiera/zamyka modal; create tylko w Dialog; **Zapisz**; sukces z message + pauzą 0,5–0,7 s + close + refresh; błąd bez close; ×/overlay zamyka bez create i resetuje formularz.
- [ ] W production formularz rejestracji (e-mail, hasło, powtórzone hasło) jest aktywny; po sukcesie UI na `/` bez sesji.
- [ ] W non-production rejestracja nieaktywna / niedostępna.

## Poza zakresem

- i18n, Google login UI, osobny brand book, multi-user / rejestracja kolejnych kont poza limitem 1.
- Visual regression / Storybook jako wymóg v1.
- Edycja plików w `docs/mockups/` jako warunek zmiany układu.
