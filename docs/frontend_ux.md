---
wersja: 1
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-11-29
---

# Frontend / UX — Time Tracking App

Warstwa UI i doświadczenie użytkownika. Granice BFF: `dokumentacja_komunikacji.md`. Katalogi: `architektura_katalogi_pliki.md`. Norma: `spec/SPEC-FRONTEND.md`.

## Trasy (App Router)

| Ścieżka | Widok |
|---------|--------|
| `/` | Uwierzytelnianie (login) |
| `/home` | Tracking — start/pause/resume/stop, licznik segmentowy |
| `/employers` | Katalog + CRUD pracodawców |
| `/projects` | Katalog + CRUD projektów |
| `/summary` | Podsumowanie sesji/intervali: tabela, filtry zaawansowane, paginacja |

Shell po zalogowaniu: nawigacja między `/home`, `/employers`, `/projects`, `/summary` + **toggle dark mode**.

## Zachowania UX

- **Licznik segmentowy:** przy pause/resume reset od ~0 (bieżący segment); nie pokazuje sumy sesji jako głównego timera.
- **Druga aktywna sesja:** API 403 → czytelny komunikat w UI (envelope / `code`).
- **Podsumowanie:** dane z `GET /intervals` (BFF → API); filtry (projekt, pracodawca, typ, zakres dat) + `page` / `pageSize` z wyborem rozmiaru strony w UI.
- **BFF:** Zod + proxy; bez reguł domenowych trackingu / syncu Sheets.
- Docelowa organizacja kodu: `features/<obszar>/` (komponenty, hooki, `*.types.ts`); `components/` na UI wspólne.

## Stack UI

Next.js App Router, **shadcn/ui**, **Tailwind**, **iconify/react**, Zod w BFF/formularzach.

## Design system (v1)

Kierunek: **neutralny tool** — szarości + jeden accent; bez marketingowego hero. Gęstość: **comfortable** (tabele i formy z luźniejszym rytmem niż compact).

### Typografia

| Rola | Font | Użycie |
|------|------|--------|
| Display | **Sora** (`next/font`) | nagłówki stron, mocne tytuły sekcji |
| Body | **Source Sans 3** (`next/font`) | UI, tabele, formularze, nav |

Bez domyślnego stacku systemowego jako jedynej typografii produktu.

### Kolor i motywy

- Tokeny CSS variables (shadcn-compatible): tło, foreground, muted, border, **primary** (jedyny accent), destructive, ring.
- **Light** i **dark** — te same role tokenów; dark = domyślnie dostępny, przełączany toggle w shellu (persystencja np. `localStorage` / class na `html`).
- Unikać „fioletowego gradientu AI” i ciepłego cream+terracotta jako domyślnego looku — accent stonowany, czytelny na szarościach.

### Spacing i layout

- Skala Tailwind / tokenów spacing spójna z comfortable (więcej oddechu w tabeli `/summary` i formularzach CRUD).
- Shell: top nav (lub równoważny) z linkami tras + toggle motywu; treść w jednym głównym kontenerze szerokości czytelnej dla tabel.

### Komponenty

- Preferuj **shadcn** (Button, Input, Table, Select, Dialog, …) ostylowane tokenami DS — nie równoległy zestaw „gołych” kontrolek.
- Karty tylko gdy niosą interakcję / grupę form; unikaj zbędnego card-wrap na całej stronie.
- Ikony: iconify; jeden styl grubości w shellu.

### Stany

- Loading / empty / error na listach i trackingu — jawne, nie cichy blank.
- Focus widoczny (ring z tokenów); kontrast WCAG w zakresie rozsądnym dla app tool (szczególnie dark).

## Poza v1

Osobny brand book PDF, i18n, unit testy komponentów, Google login UI.
