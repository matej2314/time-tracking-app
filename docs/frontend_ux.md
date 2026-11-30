---
wersja: 2
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-11-30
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
- **Auth w produkcie v1:** login (seed). Zakładka rejestracji — tylko wizualnie (disabled submit / hint „poza v1”), bez endpointu.

## Stack UI

Next.js App Router, **shadcn/ui**, **Tailwind**, **iconify/react**, Zod w BFF/formularzach.

## Źródło prawdy układu (mockupy)

Po akceptacji layoutu obowiązuje **wariant c**:

| Obszar | Ścieżka |
|--------|---------|
| Auth (`/`) | `docs/mockups/main/c/` |
| Shell + widoki aplikacji | `docs/mockups/pages/c/` (`home`, `employers`, `projects`, `summary` + wspólny `style.css`) |

Implementacja UI **odtwarza** te pliki (układ, hierarchia, tokeny). Nie inventuje równoległego design systemu.

Zmiana względem: wcześniejszy zapis bez SoT mockupów i z zakazem cream+terracotta jako domyślnego looku. Powód: zaakceptowany mockup c.

## Design system (v1)

Kierunek: **ciepły tool** — ciepłe szarości / off-white + **jeden accent terracotta**; bez marketingowego hero. Gęstość: **comfortable** (tabele i formy z luźniejszym rytmem niż compact).

Układ z mockupu c: **slim top bar** (brand + nav + theme/logout); na `/home` **timer-first** (duży licznik segmentu nad akcjami i wyborem projektu).

### Typografia

| Rola | Font | Użycie |
|------|------|--------|
| Display | **Sora** (`next/font`) | nagłówki stron, mocne tytuły sekcji, cyfry timera |
| Body | **Source Sans 3** (`next/font`) | UI, tabele, formularze, nav |

Bez domyślnego stacku systemowego jako jedynej typografii produktu.

### Kolor i motywy

- Tokeny CSS variables (shadcn-compatible): tło, foreground, muted, border, **primary** (jedyny accent), destructive, ring.
- **Light** i **dark** — te same role tokenów; dark = domyślnie dostępny, przełączany toggle w shellu (persystencja `localStorage` klucz np. `tt-theme` / class `dark` na `html`).
- Accent i tło v1 z mockupu c (mapować na tokeny shadcn przy wdrożeniu):

| Token (rola) | Light | Dark |
|--------------|-------|------|
| tło (`--bg`) | `#f7f7f5` | `#141413` |
| foreground | `#1a1a1a` | `#f2f2ef` |
| muted | `#6a6a6a` | `#a3a39c` |
| border | `#e2e2de` | `#2c2c29` |
| surface | `#ffffff` | `#1c1c1a` |
| primary (terracotta) | `#c45c26` | `#e07a45` |
| primary-foreground | `#fff8f3` | `#1a0d06` |
| destructive | `#b42318` | `#f97066` |

- Unikać „fioletowego gradientu AI” i drugiego, konkurencyjnego accentu. Terracotta jest **jedynym** accentem v1.
- Promień / kontener z mockupu: `--radius: 12px`, treść w kontenerze ok. `--shell-max: 960px`; primary button może być pill (`border-radius: 999px`) jak w mockupie.

### Spacing i layout

- Skala Tailwind / tokenów spacing spójna z comfortable (więcej oddechu w tabeli `/summary` i formularzach CRUD).
- Shell: slim top bar z linkami tras + toggle motywu; treść w jednym głównym kontenerze szerokości czytelnej dla tabel (~960px).

### Komponenty

- Preferuj **shadcn** (Button, Input, Table, Select, Dialog, …) ostylowane tokenami DS — nie równoległy zestaw „gołych” kontrolek.
- Karty tylko gdy niosą interakcję / grupę form; unikaj zbędnego card-wrap na całej stronie. Blok timera na `/home` to dopuszczalny surface (jak w mockupie), nie zbędny card-wrap całej strony.
- Ikony: iconify; jeden styl grubości w shellu.

### Stany

- Loading / empty / error na listach i trackingu — jawne, nie cichy blank.
- Focus widoczny (ring z tokenów); kontrast WCAG w zakresie rozsądnym dla app tool (szczególnie dark).

## Poza v1

Osobny brand book PDF, i18n, unit testy komponentów, Google login UI, działająca rejestracja.
