---
wersja: 29
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-11
---

# Frontend / UX — Time Tracking App

Warstwa UI i doświadczenie użytkownika. Granice BFF: `dokumentacja_komunikacji.md`. Katalogi: `architektura_katalogi_pliki.md`. Norma: `spec/SPEC-FRONTEND.md`.

## Trasy (App Router)

| Ścieżka | Widok |
|---------|--------|
| `/` | Uwierzytelnianie (login) |
| `/home` | Tracking — start/pause/resume/stop, licznik segmentowy; select Projekt/(Task); zwijane „Statystyki dzienne”; zwijane „Interwały dobowe” (SSE) |
| `/employers` | Katalog + CRUD pracodawców |
| `/projects` | Katalog + CRUD projektów (create + **Edytuj** w tym samym Dialogu dla metadanych; osobny Dialog **„Zadania”** do zarządzania zadaniami) |
| `/summary` | Podsumowanie: filtry → zwijane „Statystyki” (cała historia) → tabela / paginacja; **Usuń** zamkniętego Interval; edycja/delete Tracking — Faza 9 |
| `/export` | Ręczne generowanie eksportu `.xlsx` (filtry łączone) |
| `/sheets` | Lista arkuszy ze statusem `active`/`archived`; select `pageSize` + nawigacja stron; delete |

**Zmiana względem:** wcześniejszy zestaw czterech tras po zalogowaniu bez `/export` i `/sheets`. Obowiązuje: shell z nawigacją między `/home`, `/employers`, `/projects`, `/summary`, `/export`, `/sheets` + **menu użytkownika** (logo / dropdown — w tym switch motywu; patrz Design system).

### Bramki sesji UI (`/` i `(app)`)

Definicja sesji ważnej / martwej oraz clear cookies: `auth_security.md`. Ta sama polityka obowiązuje na `/` i w layoutcie `(app)`.

| Stan | Gate `/` | Gate `(app)` |
|------|----------|--------------|
| Brak cookies sesji | Formularz logowania (bez redirect) | Redirect na `/` |
| Żywy access (`GET /auth/me` OK) | Redirect na `/home` (bez zbędnego refresh) | Wejście do shellu |
| Sam `tt_refresh` (lub access nieważny + jest refresh) | BFF odnawia sesję (`/api/auth/refresh-redirect`); **dopiero po sukcesie** redirect `/home` | Ta sama ścieżka odnowienia; po sukcesie kontynuacja w appce |
| Fail odnowienia / martwa sesja | Clear `tt_access`, `tt_refresh`, `tt_refresh_bounce` → formularz logowania na `/` | Clear → redirect na `/` |

- **Cele redirect (v1 proste):** sesja ważna → zawsze `/home`; sesja nieważna → zawsze `/`. **Bez** zapamiętywania ścieżki powrotu (`/projects` itd.).
- **Zakaz pętli:** `/` ↔ `(app)` ↔ `refresh-redirect` nie może cyklić na samym „jest cookie”. Obecność `tt_refresh` **nie** wystarcza do natychmiastowego `/home`.

**Zmiana względem:** wejście do apki / redirect na `/home` na podstawie samego `has(tt_access|tt_refresh)`. Obowiązuje walidacja / odnowienie przed uznaniem sesji za ważną oraz clear przy fail.

### Document title (`metadata.title`)

Tytuł zakładki przeglądarki dla tras po zalogowaniu (`(app)`). **Bez** zmiany widocznych `<h1>` w panelach ani etykiet nawigacji w shellu.

Szablon: `{Widok} = Tracking App`. Wyjątek: `/home` → stały `Tracking - Tracking App` (nie `Home`, nie szablon z `=`). Trasa `/` (login/register) **poza** tą normą.

| Ścieżka | Tytuł zakładki |
|---------|----------------|
| `/home` | `Tracking - Tracking App` |
| `/employers` | `Pracodawcy = Tracking App` |
| `/projects` | `Projekty = Tracking App` |
| `/summary` | `Podsumowanie = Tracking App` |
| `/export` | `Eksport = Tracking App` |
| `/sheets` | `Arkusze = Tracking App` |

**Zmiana względem:** brak normy tytułów zakładek w docs. Obowiązuje kanon powyżej.

## Zachowania UX

- **Licznik segmentowy:** przy pause/resume reset od ~0 (bieżący segment); nie pokazuje sumy sesji jako głównego timera. Ta sama semantyka na `/home` i w **pływającym boxie interwału**.
- **Pływający box interwału** (trasy `(app)` **poza** `/home`): powierzchnia UI w prawym dolnym rogu viewportu (`position: fixed`) — informacja o segmencie + sterowanie trackingiem. **Brak** boxa na `/` oraz na `/home` (także w idle; Start z innych widoków poza `/home`). Panel timer-first na `/home` zostaje bez zmian.
  - **Stany UI:** **otwarty** / **zminimalizowany**. Toggle minimize/expand = osobna kontrolka boxa — **nie** mylić z pause/resume trackingu.
  - **Otwarty:** treść informacyjna = projekt; task (opcjonalnie, gdy wybrany); typ interwału; czas **bieżącego segmentu** (jak licznik na `/home`). Sterowanie jak `/home`: select Projekt/(Task) + Start / Pause / Resume / Stop; selecty Projekt i Task **mogą** stać **obok siebie** (kompaktowość).
  - **Zminimalizowany:** widoczne: nazwa projektu, typ interwału, czas segmentu; **wszystkie** buttony sterowania widoczne; `disabled` żonglowany wg sesji **1:1** z `/home`.
  - **Pamięć expand/collapse:** `sessionStorage`; przy braku zapisu / pierwszym wejściu: **desktop = otwarty**, **mobile = zminimalizowany**. Breakpoint mobile/desktop = ten sam co shell / DS v1 (Tailwind `md` w shellu).
  - **API / domena:** te same komendy co `/home` (BFF → API); **bez** nowych endpointów i bez zmiany lifecycle.
  - **Zmiana względem:** domyślne założenie „tracking UI tylko na `/home`”. Obowiązuje dodatkowa powierzchnia boxa na pozostałych trasach `(app)`.
- **Linia kontekstu pod licznikiem (`/home`):** w tym samym boxie timera, pod cyframi segmentu. Separator ` · `. Status: prefix `status` + stan sesji (`idle` / `running` / `paused` / `stopped`) — bez zmiany brzmienia. Bez wybranego taska: `nazwa projektu · status {status}`; gdy brak projektu: samo `status {status}`. Z wybranym aktywnym taskiem projektu (`taskId` w selectcie / stanie panelu): `nazwa projektu · nazwa taska · status {status}`. Źródło bloku taska = wybrany `taskId` w stanie panelu (także gdy select jest ukryty podczas running/paused — wybór sprzed startu). **Bez** wymogu odczytu nazwy taska z payloadu sesji / intervali. Etykieta segmentu nad licznikiem (`segmentLabel`) bez zmian w tym kontrakcie.
  - **Zmiana względem:** linia pod licznikiem = projekt · status (albo samo status), bez opcjonalnego bloku taska. Obowiązuje wariant z opcjonalną nazwą taska między projektem a statusem.
- **Ephemeralny feedback (sukces/błąd):** kanon to **toast Sonner** (shadcn) — auth (login/register), tracking (w tym 403 drugiej sesji), CRUD katalogu, summary, export, sheets. Nie trzymać tych komunikatów jako stałego tekstu pod inputem / w panelu. Loading, empty list i etykiety pól zostają lokalnie w widoku.
- **Druga aktywna sesja:** API 403 → toast z envelope / `code` (nie stały blok pod timerem jako kanon).
- **`/home` — tracking + statystyki dzienne + interwały dobowe:** układ: timer → select Projekt/(Task) → blok „Statystyki dzienne” → blok „Interwały dobowe”. Select Projekt steruje startem; przy starcie — **opcjonalny** select aktywnych (nie soft-deleted) tasków wybranego projektu (brak wyboru nie blokuje startu). Resume **bez** UI wyboru taska (dziedziczenie po stronie API). **Statystyki dzienne:** domyślnie **zwinięte** (nagłówek + strzałka; treść po rozwinięciu); etykiety UI: **„Czas pracy”** (suma `work`), **„Przerwy”** (suma `pause`), sekcja **„Projekty”** — wiersze per projekt tylko dla `work` (czytelny czas); dane z `GET /statistics/day` przez BFF — UI **nie** sumuje listy feedu; po zdarzeniu SSE feedu dnia → ponowny odczyt agregatu. Cały blok **ukryty**, gdy w bieżącej dobie lokalnej nie ma żadnego interwału (≥1 interwał ⇒ blok dostępny). **Interwały dobowe:** domyślnie **zwinięte** (ten sam wzorzec nagłówek + strzałka co statystyki); po rozwinięciu — lista interwałów **całej** bieżącej doby lokalnej (**wszystkie** projekty); kolejność **najnowszy zakończony na górze**; aktualizacja przez **SSE** (bez pollingu jako kanonu); nowa doba lokalna = pusta lista. Select Projekt / Task nie filtrują listy. Bez obowiązkowej kolumny / filtra Task. Blok statystyk nie jest trasą `/stats` (poza tym etapem).
  - **Dodaj (ręczne uzupełnienie czasu):** w bloku „Interwały dobowe” button **Dodaj** → Dialog; pola: select **projekt** (must-have); **data dnia lokalnego** — tylko informacja, **nieedytowalna**; timepicker **start** i **end** (oba obowiązkowe); czytelny podgląd wyliczonego czasu; submit blokowany przy pustych godzinach albo `start >= end`. **Bez** pola Task w tym formularzu (Task = później, Faza 21). Rytm: toast → pauza 0,5–0,7 s → zamknięcie modala (jak katalog); błąd (w tym aktywna sesja / overlap) → toast z envelope, modal zostaje.
  - **Usuń (interwał z listy):** button **Usuń** tylko na wierszu **zamkniętego** interwału → modal potwierdzenia (wzorzec jak delete na `/sheets`); otwarty odcinek (aktywna sesja) **bez** Usuń / API i tak odrzuca delete; sukces → toast; lista i stats przez SSE + refetch agregatu — **bez** lokalnego sumowania feedu.
  - **Zmiana względem:** feed dnia zawsze rozwinięty pod tytułem „Dzisiaj”. Obowiązuje zwijany blok „Interwały dobowe” + etykiety „Czas pracy” / „Przerwy” / „Projekty” w statystykach.
  - **Zmiana względem:** feed / lista dnia tylko do odczytu, bez mutacji z `/home`. Obowiązuje Dodaj + Usuń przy „Interwały dobowe” wg powyżej.
- **Podsumowanie (`/summary`):** układ: filtry → zwijany blok **„Statystyki”** → tabela / paginacja. Dane listy z `GET /intervals` (BFF → API); filtry (projekt, pracodawca, typ, zakres dat) + `page` / `pageSize` z wyborem rozmiaru strony w UI. Bez obowiązkowego pola / filtra Task w UI `/summary`. **Statystyki** (agregat całej historii): domyślnie **zwinięte** (nagłówek + strzałka; ten sam wzorzec co „Statystyki dzienne”); etykiety: **„Czas pracy”** / **„Przerwy”** / **„Projekty”** (per projekt tylko `work`); źródło: BFF → `GET /statistics/summary` — UI **nie** sumuje wierszy tabeli ani stron paginacji; agregat obejmuje **wszystkie** projekty użytkownika i jest **niezależny** od filtrów / paginacji listy. Cały blok **ukryty**, gdy użytkownik nie ma żadnego interwału w historii (≥1 ⇒ blok dostępny). **Nie** mylić ze „Statystykami dziennymi” na `/home`; **bez** wymogu trasy `/stats` (poza tym etapem). Feed `/home` i blok statystyk dziennych **nie** zastępują tabeli historii ani bloku „Statystyki” na `/summary`.
  - **Usuń (Interval z tabeli):** button **Usuń** tylko na wierszu **zamkniętego** Interval → modal potwierdzenia (wzorzec jak `/home` / `/sheets`); otwarty wiersz **bez** Usuń (API i tak odrzuca); ten sam `DELETE /intervals/:intervalId` co przy „Interwały dobowe”, inna powierzchnia UI. Sukces → toast → **refresh listy** `GET /intervals` + **refetch** bloku „Statystyki” (`GET /statistics/summary`) — **bez** lokalnego sumowania tabeli. Błąd → toast; lista bez cichego blanku.
  - **Zmiana względem:** na `/summary` jedyna mutacja = edycja + delete sesji Tracking. Obowiązuje w tym etapie: Usuń **Interval**; edit/delete Tracking **poza** tym etapem (Faza 9).
  - **Zmiana względem:** `/summary` = tylko filtry + tabela / paginacja bez bloku agregatu. Obowiązuje zwijane „Statystyki” pod filtrami wg powyżej.
- **`/export`:** wybór filtrów (`projectId` / `employerId` / zakres dat) + ręczne wygenerowanie pliku **`.xlsx`** on-demand.
- **`/sheets`:** lista arkuszy ze statusem z **paginacją**. UI zawsze woła BFF → `GET /sheets` z query `page` + `pageSize` (tryb paginacji; nie pobiera pełnej listy bez query). Select rozmiaru strony: `10` / `25` / `50` / `100`, **domyślnie 25**. Przy `totalPages > 1` — wybór konkretnej strony (select numeru; prev/next jak na `/summary` dozwolone). Delete bez zmian semantyki: `active` = odpięcie + usunięcie Spreadsheet + metadane (projekt/trackingi zostają); `archived` = tylko Spreadsheet + metadane, bez weryfikacji projektu. Po Usuń: refresh bieżącej strony z tymi samymi `page`/`pageSize`; jeśli strona pusta a `page > 1` → zejście o 1 stronę i ponowny odczyt.
  - **Zmiana względem:** `/sheets` = pełna lista + delete bez kontrolek paginacji. Obowiązuje select `pageSize` + nawigacja stron i zawsze query z UI.
- **Create / edit katalogu (`/employers`, `/projects`):** nad listą button **Dodaj** (toggle otwórz/zamknij modal). Formularz create wyłącznie w modalu (Dialog shadcn); submit **Zapisz**. Sukces (create / Edytuj / usuwanie projektu): **toast** → pauza 0,5–0,7 s → auto-zamknięcie modala → refresh listy/stanu widoku. Błąd: toast, modal zostaje otwarty. Zamknięcie bez zapisu: **Anuluj** / **×** / klik w overlay; przy zamknięciu reset stanu formularza.
  - **`/projects` — Edytuj:** na liście button **Edytuj** → **ten sam** Dialog co create, **wypełniony** danymi projektu (metadane); **Zapisz** → `PATCH` **bez** pola `tasks`; Anuluj / × / overlay → **bez** zapisu; rytm toast jak create. Bez osobnego ekranu edit poza modalem. **Bez** sekcji zadań w tym modalu.
  - **`/projects` — pola create/edit (metadane):** nazwa (wymagana); switch **„projekt własny”**; select pracodawcy (**opcjonalny**) z listą zwykłych employerów oraz pozycją systemową UI **„bez pracodawcy”** zawsze na końcu listy (sentinel — nie encja DB); **stack (opcjonalnie)**; **`githubUrl` (opcjonalnie)** — URL repozytorium; puste pole nie blokuje submit i nie wymusza wysyłki URL. Brak wymogu wyświetlania `githubUrl` na wierszu listy poza modalem.
  - **`/projects` — create: sekcja zadań startowych:** zostaje w modalu nowego projektu (nested `tasks[]` w `POST /projects`). Lista zadań we **własnym obszarze przewijania**; stopka modala (**Zapisz** / **Anuluj**) zawsze widoczna. Sekcja zadań otwarta: **Enter** w polu tej sekcji dodaje kolejny wiersz i ustawia na nim fokus. Sekcja zwinięta oraz Enter poza sekcją zadań: zapis formularza jak dotąd. Pusty wiersz zadania przy zapisie projektu: **odrzucany po cichu** (nie blokuje zapisu komunikatem o brakującej nazwie).
  - **`/projects` — modal „Zadania”:** osobny Dialog (nie osobna trasa ani ekran), otwierany z wiersza listy przyciskiem z **licznikiem aktywnych zadań** projektu (dane z istniejącej odpowiedzi listy). Zarządzanie zadaniami istniejącego projektu wyłącznie tu — nie w modalu Edytuj. Zapis **natychmiastowy per wiersz**: `PATCH /projects/:id` z samym `tasks[]` (pełna docelowa lista). Po zapisie modal **zostaje otwarty** (jawny wyjątek od rytmu toast → pauza → auto-zamknięcie). Prezentacja: **newest-first** (odwrócenie po stronie UI; kolejność z API bez zmian). Nowy wiersz dodawany **na górze**; „Usuń” na niezapisanym wierszu odrzuca go lokalnie, bez API. Przyciski wiersza: „Usuń” stale w tej samej pozycji; „Zapisz” widoczny wyłącznie przy niezapisanych zmianach wiersza. Zapisane zadanie: nazwa i opis edytowalne w tym samym wierszu. Usunięcie zapisanego: potwierdzenie toastem (wzorzec usuwania projektu), potem soft delete; bez licznika powiązanych wpisów czasu i bez cofania. Historia interwałów zostaje. Wspólny komponent Dialogu nietknięty — różnice układu przez klasy przekazane z zewnątrz.
  - Przy switch = true: select pracodawcy **ukryty lub wyłączony**; submit → BFF z `self: true` (API wiąże systemowy `self`). Przy switch = false i wyborze „bez pracodawcy” / braku wyboru → bez `employerId` (`null`).
  - **Prezentacja etykiety pracodawcy:** systemowy `self` → stała etykieta **„projekt własny”** we wszystkich widokach produktu (katalog `/projects`, summary, feed `/home`, sheets UI itd.); `null` → puste / „—” (nie mylić z „projekt własny”).
  - **Zmiana względem:** „pracodawca (wymagany)”, create-only / „bez ekranu edit w tej iteracji” oraz rytm „message pod inputem”. Obowiązuje: pracodawca nieobowiązkowy + switch „projekt własny”; Edytuj w tym samym modalu; toast Sonner + pauza przed close dla create/Edytuj/usuń.
  - **Zmiana względem:** „**sekcja tasków** — dodawanie w create i edit”. Obowiązuje: zadania startowe tylko w create; zarządzanie zadaniami istniejącego projektu w modalu **„Zadania”**; modal Edytuj bez sekcji zadań i bez `tasks` w `PATCH`.
  - **Zmiana względem:** rytm „toast → pauza → auto-zamknięcie modala” jako reguła bez wyjątków. Obowiązuje: ten rytm dla create / Edytuj / usuwania projektu; **wyjątek** — modal „Zadania” zostaje otwarty po zapisie wiersza.
- **BFF:** Zod + proxy; bez reguł domenowych trackingu / syncu Sheets.
- Docelowa organizacja kodu: `features/<obszar>/` (komponenty, hooki, `*.types.ts`); `components/` na UI wspólne.
- **Auth w produkcie v1:** login e-mail+hasło (seed w non-production). **Production:** na `/` CTA **„Zaloguj z Google”** (pierwszorzędna opcja) **obok** formularza login e-mail+hasło oraz rejestracji — Google **nie** jest jedynym sposobem logowania. **Rejestracja w production:** formularz e-mail + hasło + powtórzone hasło; **bez limitu** jednego konta; BFF odrzuca mismatch przed API; po sukcesie powrót na `/` i wymóg osobnego logowania (bez sesji po register; login hasłem albo Google). **Non-production:** bez Google login UI; UI rejestracji nieaktywne / niedostępne (dev: seed / login hasłem jak dziś).
- **Hasło przy register (production):** UI komunikuje i egzekwuje wymagania z `auth_security.md` — długość **12–32**, ≥1 cyfra `0-9`, ≥1 wielka litera `A-Z`, ≥1 znak z listy ``!@#$%^&*()_+-=[]{}|;:,.<>?`` (bez wymogu małej litery). Hint polityki hasła przy register zostaje **statyczny inline**. Naruszenie polityki / mismatch / błąd API → toast (nie zastępuje hintu). Submit nie udaje sukcesu przy niezgodności. Login UI (hasło): **bez** nowych reguł złożoności (tylko weryfikacja jak dziś).
- **Widoczność hasła (login / register):** pola **hasło (login)**, **hasło (register)** i **powtórz hasło** mają przełącznik show/hide (`password` ↔ `text`) — kontrolka w polu (Input + Button lub Input Group shadcn; ikony iconify / lucide spójne z DS). Domyślnie ukryte. Bez zmian API/BFF.

## Źródło prawdy układu

Kanon układu i zachowań: ten dokument (design system + zachowania UX) oraz `spec/SPEC-FRONTEND.md`.

Pliki w `docs/mockups/` (wariant c: `main/c/`, `pages/c/`) to **startowy wzór / podpowiedź historyczna** — nie trwałe SoT i nie bramka akceptacji układu. Tokeny i rytm v1 poniżej pochodzą z tego wzoru; dalsze zmiany układu robi się w tym dokumencie i w SPEC, bez wymogu edycji mockupów.

Zmiana względem: wcześniejszy zapis „po akceptacji layoutu obowiązuje wariant c jako SoT; implementacja odtwarza te pliki”. Powód: mockupy były kotwicą startową; kanon przechodzi na DS i zachowania w docs/SPEC.

## Design system (v1)

Kierunek: **ciepły tool** — ciepłe szarości / off-white + **jeden accent terracotta**; bez marketingowego hero. Gęstość: **comfortable** (tabele i formy z luźniejszym rytmem niż compact).

Układ v1: **slim top bar** (brand/logo + nav + **menu użytkownika**); na `/home` **timer-first** (duży licznik segmentu z linią kontekstu pod cyframi — projekt · opcjonalnie task · status — nad akcjami i wyborem projektu; potem zwijane „Statystyki dzienne”; pod nimi zwijane „Interwały dobowe”). Na pozostałych trasach `(app)` — **pływający box interwału** (prawy dolny róg; otwarty/zminimalizowany); **bez** boxa na `/home` i `/`.

**Zmiana względem:** wcześniejszy zapis „brand + nav + theme/logout” z osobnymi buttonami Wyloguj / Połącz z Sheets w top barze oraz toggle motywu poza menu. Obowiązuje: logo + menu użytkownika (dropdown); motyw wyłącznie przez switch w tym menu — **bez** osobnego toggle w top barze.

### Typografia

| Rola | Font | Użycie |
|------|------|--------|
| Display | **Sora** (`next/font`) | nagłówki stron, mocne tytuły sekcji, cyfry timera |
| Body | **Source Sans 3** (`next/font`) | UI, tabele, formularze, nav |

Bez domyślnego stacku systemowego jako jedynej typografii produktu.

### Kolor i motywy

- Tokeny CSS variables (shadcn-compatible): tło, foreground, muted, border, **primary** (jedyny accent), destructive, ring.
- **Light** i **dark** — te same role tokenów; dark = domyślnie; przełączanie wyłącznie **switchem w dropdownie menu użytkownika** (nie osobnym toggle w top barze). Persystencja bez zmian: `localStorage` klucz `tt-theme` + class `dark` na `html`.
- Accent i tło v1 (mapować na tokeny shadcn przy wdrożeniu):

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
- Promień / kontener: `--radius: 12px`, treść w kontenerze ok. `--shell-max: 960px`; primary button może być pill (`border-radius: 999px`).

### Spacing i layout

- Skala Tailwind / tokenów spacing spójna z comfortable (więcej oddechu w tabeli `/summary` i formularzach CRUD).
- Shell: slim top bar z linkami tras (sześć widoków po zalogowaniu) + menu użytkownika; treść w jednym głównym kontenerze szerokości czytelnej dla tabel (~960px). **Bez** osobnego toggle motywu w top barze.
- **Logo (brand):** widoczne na widokach app po zalogowaniu. Poza `/home` → nawigacja do `/home`. Na `/home` logo widoczne, **bez** nawigacji (nie link do innej trasy).
- **Menu użytkownika:** trigger = ikona użytkownika (iconify) + login/e-mail zalogowanego (z **`GET /auth/me`** przez BFF) + animowana strzałka (stan otwarty/zamknięty). Dropdown, kolejność pozycji: **switch motywu** → **Klucze API** → **Połącz z Sheets** → **Wyloguj**. Pozycje (w tym blok motywu) wyrównane do **prawej** krawędzi panelu dropdown.
  - **Motyw:** Switch (shadcn); **off** = `dark`, **on** = `light`; pod switchem drobny tekst wartości (`dark` / `light`); **bez** osobnego labela „Motyw”.
  - **Klucze API:** pozycja **aktywna** — otwiera modal zarządzania kluczami API. Dane przez BFF → `GET`/`POST`/`DELETE /api-keys` (tylko cookie). Stany modala:
    1. **Lista (start):** własne klucze (`keyName`, data `createdAt`) + **Usuń** per wiersz **albo** tekst **„Brak kluczy API”**; nad listą button **„Dodaj”** (wyrównany do prawej, ten sam styl outline/sm co **Usuń**); stopka **„Zamknij”** (zamyka modal). Przy limicie **3** kluczy: bez **Dodaj**, stały komunikat o limicie.
    2. **Tworzenie (po „Dodaj”):** pojawia się pusty input nazwy (`keyName`); stopka zamiast **Zamknij** → **„Wygeneruj klucz”** (disabled przy pustej nazwie).
    3. **Po udanym create:** lista (jak wyżej) + box z **jednorazowym** plaintextem + **„Kopiuj do schowka”**; **bez** inputu nazwy i bez **Wygeneruj** / **Dodaj**; stopka **„Zapisz”** zamyka modal.
  - **Połącz z Sheets** / **Wyloguj:** semantyka bez zmian względem obecnego produktu — tylko lokalizacja i wyrównanie w dropdown.
  - **Zmiana względem:** toggle motywu poza menu (w top barze). Obowiązuje: motyw wyłącznie w dropdownie menu użytkownika (switch + etykieta wartości).
  - **Zmiana względem:** pozycja „Klucze API” disabled / bez modala. Obowiązuje aktywny modal z limitem 3.
  - **Zmiana względem:** formularz nazwy + „Wygeneruj klucz” widoczne od razu przy otwarciu; po create nadal input. Obowiązuje trzy stany: lista (**Dodaj** / **Zamknij**) → create (input + **Wygeneruj klucz**) → reveal (plaintext + **Kopiuj** + **Zapisz** bez formularza).

### Komponenty

- Preferuj **shadcn** (Button, Input, Table, Select, Dialog, **Sonner** / `Toaster` w shellu lub root layout, …) ostylowane tokenami DS — nie równoległy zestaw „gołych” kontrolek. Ephemeralne success/error/info → toast Sonner (`success` / `error`, ew. `info`).
- Karty tylko gdy niosą interakcję / grupę form; unikaj zbędnego card-wrap na całej stronie. Blok timera na `/home` to dopuszczalny surface, nie zbędny card-wrap całej strony.
- Ikony: iconify; jeden styl grubości w shellu.

### Stany

- Loading / empty na listach i trackingu — lokalnie w widoku, jawne, nie cichy blank. Ephemeralny sukces/błąd akcji → toast (patrz Zachowania UX), nie stały tekst pod inputem jako kanon.
- Focus widoczny (ring z tokenów); kontrast WCAG w zakresie rozsądnym dla app tool (szczególnie dark).

## Poza v1

Osobny brand book PDF, i18n, unit testy komponentów, RBAC; formaty eksportu inne niż `.xlsx`; polling / WebSocket jako kanon feedu `/home`.
