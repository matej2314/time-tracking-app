---
wersja: 44
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-19
---

# Frontend / UX — Time Tracking App

Warstwa UI i doświadczenie użytkownika. Granice BFF: `dokumentacja_komunikacji.md`. Katalogi: `architektura_katalogi_pliki.md`. Norma: `spec/SPEC-FRONTEND.md`.

## Trasy (App Router)

| Ścieżka | Widok |
|---------|--------|
| `/` | Uwierzytelnianie (login) |
| `/home` | Tracking — PageHead + licznik + connected controls; Ribbon (oś doby); zwijane „Statystyki dzienne” (Łącznie + paski projektów work/pause); zwijane „Interwały dobowe” (spine + SSE + paginacja UI) |
| `/employers` | Katalog + CRUD pracodawców (opcjonalna `note` na liście i w dialogu) |
| `/projects` | Katalog + CRUD projektów (create + **Edytuj** w tym samym Dialogu dla metadanych; osobny Dialog **„Zadania”**; na liście `stack` / GitHub jak w mockupie 1) |
| `/summary` | Podsumowanie: PageHead; filtry z **„Wyczyść filtry”** → zwijane „Statystyki” (agregat w zakresie filtrów treściowych) → tabela z wyróżnikami (separatory okresów + gradient projektu) / paginacja (**„Skocz do strony”**); **Usuń** zamkniętego Interval; edycja/delete Tracking — Faza 9 |
| `/stats` | Statystyki / Stats: układ analityczny pełnego rdzenia, **tylko odczyt** (pięć KPI, dziesięć bloków od „Podział czasu pracy” do „Gotowość rozliczenia”, filtry; bez tabel jako treści widoku) |
| `/export` | Ręczne generowanie eksportu `.xlsx` (filtry łączone) |
| `/sheets` | PageHead (Aktywne / Wszystkie); tabela Arkusz/Projekt/Status/Wiersze/Utworzony; empty states wg credentiala; select `pageSize` + nawigacja; delete |

**Zmiana względem:** wcześniejszy zestaw czterech tras po zalogowaniu bez `/export` i `/sheets`. Obowiązuje: shell z **railem** bocznym + nawigacją między `/home`, `/employers`, `/projects`, `/summary`, `/export`, `/sheets` + **menu użytkownika** (w railu — w tym switch motywu i języka; patrz Design system oraz **Język UI (i18n)**).

**Zmiana względem:** rail bez trasy `/stats` oraz „sześć widoków”. Obowiązuje **siedem** widoków po zalogowaniu w kolejności: `/home`, `/employers`, `/projects`, `/sheets`, `/stats`, `/summary`, `/export`.

Ścieżki w tabeli to kanon dla locale **`pl`** (bez prefixu URL). Wariant **`en`** używa prefixu `/en` (np. `/en/home`) — patrz **Język UI (i18n)**.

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

Tytuł zakładki przeglądarki dla tras po zalogowaniu (`(app)`). **Bez** zmiany widocznych `<h1>` w panelach ani etykiet nawigacji w shellu. Wartości pochodzą z katalogu tłumaczeń wg aktywnego locale (patrz **Język UI (i18n)**).

Szablon (locale `pl`): `{Widok} = Tracking App`. Wyjątek: `/home` → stały `Tracking - Tracking App` (nie `Home`, nie szablon z `=`). Trasa `/` (login/register) **poza** tą normą tytułów — teksty loginu też z katalogu, ale bez wymogu szablonu `{Widok} = …`.

| Ścieżka (`pl`) | Tytuł zakładki (`pl`) |
|---------|----------------|
| `/home` | `Tracking - Tracking App` |
| `/employers` | `Pracodawcy = Tracking App` |
| `/projects` | `Projekty = Tracking App` |
| `/summary` | `Podsumowanie = Tracking App` |
| `/export` | `Eksport = Tracking App` |
| `/sheets` | `Arkusze = Tracking App` |
| `/stats` | `Statystyki = Tracking App` |

Dla `/en/...` te same klucze, tekst z `en.json`.

**Zmiana względem:** brak normy tytułów zakładek w docs. Obowiązuje kanon powyżej + locale.

## Ogólne warunki (responsywność i dostępność)

- **Responsywność:** interfejs produktowy (`/` oraz trasy `(app)`) musi być **w pełni responsywny** w przedziale viewportu **od 320px do 2560px+** (szerokość CSS). We wszystkich szerokościach w tym zakresie: shell, nawigacja, PageHead, panele, formularze, tabele / listy i pływający box pozostają **używalne** — bez wymuszania poziomego scrolla całej strony jako jedynego sposobu obsługi; treść i kontrolki dostosowują układ (zawijanie, stack, scroll kontenerów tabeli tam, gdzie potrzeba). Konkretne zachowania shella (rail + scrim na wąskim) i defaulty boxa (desktop otwarty / mobile zminimalizowany przy Tailwind `md`) pozostają w mocy — to **minimum**, nie zamiennik pełnej responsywności.
- **Dostępność:** UI zgodne z **WCAG 2.2 poziom AA** (kontrast tekstu i komponentów, widoczny fokus klawiatury, semantyka / etykiety kontrolek, cel dotykowy w rozsądnym zakresie dla app tool). Light i dark muszą spełniać te same wymagania kontrastu względem tokenów DS.

**Zmiana względem:** brak ogólnego wymogu pełnej responsywności w zakresie 320–2560px+ oraz „kontrast WCAG w zakresie rozsądnym” bez poziomu. Obowiązuje pełna responsywność + WCAG 2.2 AA powyżej.

## Zachowania UX

- **Licznik segmentowy:** przy pause/resume reset od ~0 (bieżący segment); nie pokazuje sumy sesji jako głównego timera. Ta sama semantyka na `/home` i w **pływającym boxie interwału**.
- **PageHead (wspólny wzorzec tras produktowych):** nagłówek widoku z **tytułem** (`h1`), opcjonalnym **leadem** i opcjonalnymi **readoutami** (para etykieta → wartość, np. „Czas pracy dziś”, „Aktywne”). Readouty wyłącznie z danych DB / istniejących lub lekko rozszerzonych endpointów — **bez** live Google. Semantyka per trasa poniżej; wspólny komponent / układ spójny z mockupem 1.
- **Pływający box interwału** (trasy `(app)` **poza** `/home`): powierzchnia UI w prawym dolnym rogu viewportu (`position: fixed`) — informacja o segmencie + sterowanie trackingiem. **Brak** boxa na `/` oraz na `/home` (także w idle; Start z innych widoków poza `/home`). Panel timer-first na `/home` zostaje; wizualnie dopasowany do DS mockupu 1 (connected controls jak na `/home`).
  - **Stany UI:** **otwarty** / **zminimalizowany**. Toggle minimize/expand = osobna kontrolka boxa — **nie** mylić z pause/resume trackingu.
  - **Otwarty:** treść informacyjna = projekt; task (opcjonalnie, gdy wybrany); typ interwału; czas **bieżącego segmentu** (jak licznik na `/home`). Sterowanie jak `/home`: select Projekt/(Task) + Start / Pause / Resume / Stop; selecty Projekt i Task **mogą** stać **obok siebie** (kompaktowość).
  - **Zminimalizowany:** widoczne: nazwa projektu, typ interwału, czas segmentu; **wszystkie** buttony sterowania widoczne; `disabled` żonglowany wg sesji **1:1** z `/home`.
  - **Pamięć expand/collapse:** `sessionStorage`; przy braku zapisu / pierwszym wejściu: **desktop = otwarty**, **mobile = zminimalizowany**. Breakpoint mobile/desktop = ten sam co shell / DS (Tailwind `md` w shellu).
  - **API / domena:** te same komendy co `/home` (BFF → API); **bez** nowych endpointów i bez zmiany lifecycle.
  - **Zmiana względem:** domyślne założenie „tracking UI tylko na `/home`”. Obowiązuje dodatkowa powierzchnia boxa na pozostałych trasach `(app)`.
- **Linia kontekstu pod licznikiem (`/home`):** w tym samym bloku timera, pod cyframi segmentu. Separator ` · `. Status: prefix `status` + stan sesji (`idle` / `running` / `paused` / `stopped`) — bez zmiany brzmienia. Bez wybranego taska: `nazwa projektu · status {status}`; gdy brak projektu: samo `status {status}`. Z wybranym aktywnym taskiem projektu (`taskId` w selectcie / stanie panelu): `nazwa projektu · nazwa taska · status {status}`. Źródło bloku taska = wybrany `taskId` w stanie panelu (także gdy select jest ukryty podczas running/paused — wybór sprzed startu). **Bez** wymogu odczytu nazwy taska z payloadu sesji / intervali. Etykieta segmentu nad licznikiem (`segmentLabel`) bez zmian w tym kontrakcie.
  - **Zmiana względem:** linia pod licznikiem = projekt · status (albo samo status), bez opcjonalnego bloku taska. Obowiązuje wariant z opcjonalną nazwą taska między projektem a statusem.
- **Ephemeralny feedback (sukces/błąd):** kanon to **toast Sonner** (shadcn) — auth (login/register), tracking (w tym 403 drugiej sesji), CRUD katalogu, summary, export, sheets (w tym toast po powrocie z OAuth Sheets — query `?sheets_oauth=`). Nie trzymać tych komunikatów jako stałego tekstu pod inputem / w panelu. Loading, empty list i etykiety pól zostają lokalnie w widoku.
- **Druga aktywna sesja:** API 403 → toast z envelope / `code` (nie stały blok pod timerem jako kanon).
- **`/home` — tracking + Ribbon + spine + stats:** układ: **PageHead** (tytuł „Tracking”; readouty **„Czas pracy dziś”** / **„Przerwy dziś”** z `GET /statistics/day`) → timer + **connected controls** (Start / Pause / Resume / Stop jako jedna zespolona listwa, nie osobne pastylki) → select Projekt/(Task) → sekcja **„Przebieg dnia”** z **Ribbon** (oś doby: odcinki `work`/`pause` na wspólnej skali godzinowej; odcinki **klikalne**; marker „teraz”; legenda z hintem **„Kliknij odcinek, żeby zobaczyć szczegóły.”**; bez live Google) → blok „Statystyki dzienne” → blok „Interwały dobowe”. Select Projekt steruje startem; przy starcie — **opcjonalny** select aktywnych (nie soft-deleted) tasków wybranego projektu (brak wyboru nie blokuje startu). Resume **bez** UI wyboru taska (dziedziczenie po stronie API). **Statystyki dzienne:** domyślnie **zwinięte** (nagłówek + strzałka; treść po rozwinięciu); metryki w kolejności **„Łącznie”** (`workDurationMs + pauseDurationMs` z agregatu doby — **bez** nowego pola API; UI **nie** sumuje feedu) → **„Czas pracy”** (suma `work`) → **„Przerwy”** (suma `pause`) → **„Udział przerw”**. Viewport **&lt; `md`**: te cztery metryki w siatce **2×2**; desktop — bez wymogu 2×2 (układ jak dziś / auto-fit). Sekcja **„Projekty”:** wiersz per projekt — pasek złożony z odcinków `work`/`pause` jak Ribbon (wysokość **13px**); **na końcu paska** wyłącznie czas **łącznie** (work+pause, doba+projekt); **pod nazwą pracodawcy** (pod etykietą projektu / pracodawcy) rozróżnienie **czas pracy** i **czas przerw** (doba+projekt). Dane z rozszerzonego `GET /statistics/day` (suma `pause` + uporządkowane segmenty typ+ms per projekt) przez BFF — UI **nie** buduje sum ani segmentów z feedu; po SSE → ponowny odczyt agregatu. Cały blok **ukryty**, gdy w bieżącej dobie lokalnej nie ma żadnego interwału (≥1 interwał ⇒ blok dostępny). **Duration (prezentacja):** metryki oraz etykiety czasu per projekt / „Łącznie” pokazują **`HH:MM:SS`** (`totalSec = Math.floor(ms / 1000)` — jak `formatDuration` / PageHead / timer / `/summary`); **bez** zaokrąglania do pełnych minut. Sumy API nadal w **ms** — bez zmiany kontraktu `GET /statistics/day`. **Interwały dobowe:** domyślnie **zwinięte**; po rozwinięciu — feed w układzie **spine** (oś czasu: godzina, projekt/task, typ, czas, Usuń) dla **całej** bieżącej doby lokalnej (**wszystkie** projekty); kolejność **najnowszy zakończony na górze**; aktualizacja przez **SSE** (bez pollingu jako kanonu); nowa doba lokalna = empty state (np. „Nowa doba, pusta taśma”). Czas trwania wiersza (otwarty i zamknięty) = **`HH:MM:SS`**; zakres zegarowy spine (`HH:MM–HH:MM` / `HH:MM–teraz`) **bez** obowiązku sekund. **Paginacja client-side** wyłącznie na `/home`: pełna lista feedu w pamięci UI, stałe `pageSize = 10`; pod listą — poprzednia · edytowalny numer strony / X · następna; po zmianie listy (SSE / mutacje) — **przyciąć** bieżącą stronę do `totalPages` (wzorzec jak `/sheets`), bez twardego resetu na 1 przy każdym evencie. **Bez** zmian API feedu / query paginacji. Select Projekt / Task nie filtrują listy. Bez obowiązkowej kolumny / filtra Task. Blok statystyk nie jest trasą `/stats`.
  - **Mobile (`&lt; md`) — listwa sterowania:** connected controls wyrównane do **lewej** krawędzi wspólnej z licznikiem; desktop bez zmian.
  - **Ribbon — szczegóły odcinka:** klik odcinka na taśmie otwiera Dialog (bez osobnego endpointu „details”): tytuł **„Odcinek pracy”** (`work`) albo **„Przerwa”** (`pause`); lead `HH:MM–HH:MM` (otwarty: `HH:MM–teraz`) · czas trwania **`HH:MM:SS`**; pola **Projekt**, **Pracodawca**, **Task**, **Stan** (`odcinek otwarty` / `zamknięty`); foot **„Zamknij”**. Dane z feedu / listy dnia oraz — dla otwartego odcinka — z panelu trackingu. **Task:** nazwa z feedu/`taskName` gdy znana; brak / `null` → UI **„—”**. Soft-deleted Task: preferuj historyczną nazwę z join DB, gdy rekord istnieje; inaczej **„—”**.
  - **Zmiana względem:** duration w Statystykach dziennych / Interwałach dobowych / Ribbon details jako human do pełnych minut (`formatHumanDuration*`, `Math.round` do minut). Obowiązuje **`HH:MM:SS`** (`floor` ms→s) na tych trzech powierzchniach; zakres zegarowy spine bez wymogu sekund; payload API / ms bez zmian.
  - **Dodaj (ręczne uzupełnienie czasu):** w bloku „Interwały dobowe” button **Dodaj** → Dialog; pola: select **projekt** (must-have); **opcjonalny** select **Task** (aktywne, nie soft-deleted taski wybranego projektu; brak wyboru dozwolony → `taskId` null); **data dnia lokalnego** — tylko informacja, **nieedytowalna**; timepicker **start** i **end** (oba obowiązkowe); czytelny podgląd wyliczonego czasu; submit blokowany przy pustych godzinach albo `start >= end`. Rytm: toast → pauza 0,5–0,7 s → zamknięcie modala (jak katalog); błąd (w tym aktywna sesja / overlap) → toast z envelope, modal zostaje.
  - **Usuń (interwał z listy):** button **Usuń** tylko na wierszu **zamkniętego** interwału → modal potwierdzenia (wzorzec jak delete na `/sheets`); otwarty odcinek (aktywna sesja) **bez** Usuń / API i tak odrzuca delete; sukces → toast; lista i stats przez SSE + refetch agregatu — **bez** lokalnego sumowania feedu.
  - **Zmiana względem:** feed dnia zawsze rozwinięty pod tytułem „Dzisiaj”. Obowiązuje zwijany blok „Interwały dobowe” + etykiety „Czas pracy” / „Przerwy” / „Projekty” w statystykach.
  - **Zmiana względem:** feed / lista dnia tylko do odczytu, bez mutacji z `/home`. Obowiązuje Dodaj + Usuń przy „Interwały dobowe” wg powyżej.
  - **Zmiana względem:** `/home` bez Ribbon / spine / connected controls / bar chart. Obowiązuje układ z mockupu 1 powyżej; pływający box (Faza 30) bez zmiany semantyki.
  - **Zmiana względem:** Ribbon tylko do odczytu (bez kliku odcinka). Obowiązuje klikalne odcinki → Dialog szczegółów + hint w legendzie wg powyżej.
  - **Zmiana względem:** Dialog „Dodaj” **bez** pola Task. Obowiązuje opcjonalny select Task (jak przy starcie) wg powyżej.
  - **Zmiana względem:** Statystyki dzienne bez „Łącznie”; Projekty = tylko `work` na końcu paska; Interwały dobowe bez paginacji UI. Obowiązuje „Łącznie” pierwsze w metrykach, paski work+pause (13px, łącznie na końcu, praca/przerwy pod pracodawcą), paginacja client-side 10/strona + clamp strony, metryki 2×2 i listwa do lewej na `&lt; md` — wg powyżej.
- **Podsumowanie (`/summary`):** układ: **PageHead** → filtry (z akcją **„Wyczyść filtry”** resetującą filtry do stanu wyjściowego) → zwijany blok **„Statystyki”** → tabela / paginacja z **„Skocz do strony”** (lub równoważny skok do numeru strony jak w mockupie 1). Dane listy z `GET /intervals` (BFF → API); filtry treściowe (projekt, pracodawca, typ, zakres dat = `projectId` / `employerId` / `type` / `from` / `to`) + `page` / `pageSize` z wyborem rozmiaru strony w UI. Bez obowiązkowego pola / filtra Task w UI `/summary`. **Statystyki:** domyślnie **zwinięte** (nagłówek + strzałka; ten sam wzorzec collapse co „Statystyki dzienne”); etykiety: **„Czas pracy”** / **„Przerwy”** / **„Projekty”** (per projekt **tylko `work`** na końcu paska — **stary** wzorzec; **bez** segmentów work/pause, **bez** „łącznie” na końcu i **bez** wiersza praca/przerwy pod pracodawcą jak na `/home` w tym etapie — **jawny drift**); źródło: BFF → `GET /statistics/summary` z **tymi samymi filtrami treściowymi** co lista — UI **nie** sumuje wierszy tabeli ani stron paginacji. **Bez** filtrów treściowych → agregat **całej** historii zamkniętych interwałów użytkownika; **z** filtrami → agregat **wszystkich** zamkniętych interwałów pasujących do filtrów (**nie** bieżąca strona tabeli). `page` / `pageSize` **nie** wchodzą do requestu summary i **nie** wpływają na wartości bloku. Refetch przy **zmianie filtrów treściowych** oraz po udanym Usuń Interval. Cały blok **ukryty**, gdy w danym zakresie filtrów (lub pełnej historii przy ich braku) agregat jest pusty (≥1 zamknięty interwał w zakresie ⇒ blok dostępny). **Nie** mylić ze „Statystykami dziennymi” na `/home` ani z widokiem `/stats`. Feed `/home` i blok statystyk dziennych **nie** zastępują tabeli historii ani bloku „Statystyki” na `/summary`. Blok „Statystyki” **nie** zastępuje `/stats`.
  - **Wyróżniki wierszy tabeli:** (1) **Separatory okresów** — między sąsiadującymi wierszami **bieżącej strony**, gdy `startedAt` przecina granicę **miesiąca** albo **tygodnia ISO (pn–nd)**; krótka **etykieta okresu**; dwa stałe tokeny koloru (miesiąc mocniejszy, tydzień delikatniejszy); przy zbiegu granica miesiąca **zastępuje** tygodniową. Linie czasowe: **zawsze ON** (nie zależą od filtrów). (2) **Gradient projektu** — lekkie tło wiersza L→P: kolor projektu → transparent (bez poświaty / pełnego fillu); kolor stabilny z `projectId` (hash → stała paleta). Gradient: **ON** przy braku filtrów oraz przy filtrach data / pracodawca / typ; **OFF** gdy aktywny filtr `projectId` (także w kombinacjach z innymi). `page` / `pageSize` **nie** wyłączają wyróżników. **Poza pakietem:** sticky nagłówki okresów; pickery kolorów w katalogu; równoległe wyróżnianie pracodawcy; parity pasków summary ↔ home; filtr/kolumna Task.
  - **Usuń (Interval z tabeli):** button **Usuń** tylko na wierszu **zamkniętego** Interval → modal potwierdzenia (wzorzec jak `/home` / `/sheets`); otwarty wiersz **bez** Usuń (API i tak odrzuca); ten sam `DELETE /intervals/:intervalId` co przy „Interwały dobowe”, inna powierzchnia UI. Sukces → toast → **refresh listy** `GET /intervals` + **refetch** bloku „Statystyki” (`GET /statistics/summary` z bieżącymi filtrami treściowymi) — **bez** lokalnego sumowania tabeli. Błąd → toast; lista bez cichego blanku. Viewport **&lt; `md`:** buttony **Usuń** w wierszach tabeli wyrównane do **prawej**; desktop bez zmian.
  - **Zmiana względem:** agregat „Statystyk” = zawsze cała historia / **niezależny** od filtrów listy. Obowiązuje filter-aware summary (te same filtry treściowe co lista; bez paginacji) wg powyżej.
  - **Zmiana względem:** tabela `/summary` bez separatorów okresów i bez gradientu per projekt. Obowiązuje macierz wyróżników wg powyżej.
  - **Zmiana względem:** na `/summary` jedyna mutacja = edycja + delete sesji Tracking. Obowiązuje w tym etapie: Usuń **Interval**; edit/delete Tracking **poza** tym etapem (Faza 9).
  - **Zmiana względem:** `/summary` = tylko filtry + tabela / paginacja bez bloku agregatu. Obowiązuje zwijane „Statystyki” pod filtrami wg powyżej.
  - **Zmiana względem:** brak jawnych akcji „Wyczyść filtry” / „Skocz do strony”. Obowiązuje UX z mockupu 1.
  - **Zmiana względem:** „bar chart jak na `/home`” bez zastrzeżenia. Obowiązuje jawny drift: summary zostaje przy starym wzorcu paska (tylko `work`); nowy układ wiersza/paska `/home` **nie** przenosi się tu w tym etapie.
- **`/stats` — Statystyki / Stats:** układ analityczny, **tylko odczyt**. **PageHead** (tytuł PL **„Statystyki”** / EN **„Stats”**). Filtry treściowe + zakresu dat obowiązują **cały** widok: `projectId`, `employerId`, `taskId`, `type` (`work` \| `pause`), `from`, `to`; kubełki bez FK (projekty bez pracodawcy, interwały bez taska) osobnymi flagami. Akcja **„Wyczyść filtry”** wraca do bieżącego miesiąca (`Europe/Warsaw`) bez filtrów treściowych. Domyślny zakres = **bieżący miesiąc** kalendarzowy w `Europe/Warsaw` (klient wysyła `from`/`to`). Użytkownik analizuje historię przez zmianę zakresu (presety + od–do), w tym całą historię zamkniętych interwałów. Selecty filtrów: projekty / taski z historii użytkownika w zakresie (w tym soft-deleted — nazwa z DB), nie tylko aktywny katalog. Strefa analityki: **`Europe/Warsaw`** (klient **nie** podaje `timeZone`). Interwał wchodzi do zakresu, gdy **nachodzi** na `[from, to]`; czas liczony po przycięciu do zakresu. Interwał przechodzący przez północ **dzieli się** na doby `Europe/Warsaw`. Dzień z pracą = doba z czasem `work` > 0 po tym cięciu. Kubełki `daily` / heatmapa / kalendarz / anatomia dnia używają tej samej reguły. Czas pracy = suma `work`; pauza jest osobną serią, nie czasem rozliczeniowym. Tylko sesje z `stoppedAt` oraz interwały z `endedAt`; otwarty odcinek aktywnej sesji **nie** wchodzi. Soft-deleted projekt i task zostają z nazwą z DB. `self` („projekt własny”) i `null` („bez pracodawcy”) to **dwa osobne kubełki**; zwykli pracodawcy = kubełek **„klienci”** w seriach zbiorczych. Treść nad wykresami: **pięć KPI** — **„Czas pracy”** okresu; **„Klienci / projekt własny / bez pracodawcy”** (trzy czasy `work` albo równoważny podział); **„Mediana odcinka pracy”**; **„Dni z pracą”**; **„Praca bez taska”** (czas i udział w `work` okresu). API liczy medianę i udziały. Z UI **znikają** boxy Fazy 40/41 spoza tej piątki: „Łącznie”, „Przerwy”, „Udział przerw”, „Sesje”, „Interwały praca / przerwa”, „Średnia praca / dzień”, „Średnia praca sesji”, „Najdłuższa sesja”. Etykiety **„Czas pracy”** / **„Przerwy”** mogą zostać przy seriach wykresów. Kolejność bloków: **„Podział czasu pracy”** / EN **„Work time split”** (stacked bar w czasie, trzy serie `work`: klienci, projekt własny, bez pracodawcy; ziarno lokalne `daily` / `weekly` / `monthly` / `all`, start **`daily`**; przy `weekly` etykieta kubełka: PL **„tydzień od DD.MM.RRRR do DD.MM.RRRR”**, EN **„week from DD.MM.RRRR to DD.MM.RRRR”**, przykład 2026-W51 → `tydzień od 14.12.2026 do 20.12.2026`; klucz API może zostać `YYYY-Www`) → **„Przepływ czasu”** / EN **„Time flow”** (treemap `work` pracodawca → projekt → task; pole kafelka = czas `work`; węzły bez FK: „projekt własny”, „bez pracodawcy”, „bez taska”; przy bloku udział top-1 i top-3 projektów w `work` okresu; ranking projektów jako osobne słupki poziome **nie** jest wymagany, jeśli treemap i udziały top są na widoku) → **„Kiedy pracuję”** / EN **„When I work”** (jedna sekcja: heatmapa dzień tygodnia ISO × godzina 0–23; czas `work` rozkłada się na **wszystkie godziny**, które odcinek obejmuje, nie tylko na godzinę startu; pod heatmapą kalendarz dni wybranego zakresu z etykietą **„Regularność”** / EN **„Consistency”**; kolor kalendarza = czas `work` dnia, nie liczba kliknięć; podpowiedź przy nagłówku wyjaśnia heatmapę i kalendarz) → **„Kształt dnia”** / EN **„Day shape”** (per doba stacked czas `work` / `pause` / luka między sesjami wewnątrz rozpiętości: pierwszy start → ostatnie domknięcie) → **„Skupienie”** / EN **„Focus”** (histogram długości odcinków `work`: kubełki &lt;15 min, 15–45, 45–90, ≥90; nagłówek pomocniczy PL **„Długość odcinków pracy”** / EN **„Work segment length”**; podpowiedź: słupek = liczba zamkniętych odcinków pracy w danym przedziale; dotychczasowy blok „Anatomia sesji” z kubełkami długości **sesji** nie jest kanonem — jego rolę przejmuje histogram „Skupienie”) → **„Porównanie okresów”** / EN **„Period comparison”** (dla zakresu z datami: okres bezpośrednio poprzedzający, ta sama liczba dni kalendarzowych w `Europe/Warsaw`; porównanie: czas `work`, trzy udziały kubełków pracodawcy, mediana odcinka `work`, dni z pracą; preset „cała historia” bez `from`/`to`: blok **ukryty**) → **„Gotowość rozliczenia”** / EN **„Settlement readiness”** (z DB, dla zamkniętych sesji w zakresie: zsynchronizowane `isSynced=true`, oczekujące, bez arkusza projektu; **zakaz** odczytu komórek Google i live Sheets; to nie jest stawka ani przychód). **Bez** tabeli sesji, tabeli okresów, bloków „Aktywność w czasie” / „Szereg czasu”, „Bieżący tydzień” / „Układ tygodnia”, „Trend”, rankingów kołowych i panelu kontekstu przy filtrze projektu/pracodawcy jako wymaganej treści. Filtr nadal zawęża cały widok; mix wycinka **nie** jest osobnym panelem. Historia sesji zostaje na `/summary`. Ziarno **„Podział czasu pracy”** przełącza się **lokalnie** z payloadu. Duration UI: **`HH:MM:SS`** (`floor` ms→s). Źródło: wyłącznie BFF → `GET /statistics/stats`. UI **nie** sumuje listy interwałów. Empty: brak zamkniętego `work` w zakresie — komunikat, **bez** wykresów sugerujących dane. Błąd odczytu: toast + widok bez cichego blanku danych. Pływający box: **tak** (trasa `(app)` poza `/home`). Bez Usuń Interval i bez edycji / delete Tracking. Chrome PL/EN z katalogu; nazwy projektów / tasków / pracodawców bez tłumaczenia. Przy małej historii treemap może być rzadki; empty musi być widoczny w UX.
  - **Zmiana względem:** brak trasy `/stats` w tym etapie. Obowiązuje widok `/stats` wg powyżej.
  - **Zmiana względem:** układ Fazy 41 (5 boxów, szereg, tydzień, trend, koła rankingów). Obowiązuje pięć KPI („Czas pracy”, „Klienci / projekt własny / bez pracodawcy”, „Mediana odcinka pracy”, „Dni z pracą”, „Praca bez taska”) oraz bloki „Podział czasu pracy” → „Gotowość rozliczenia”.
  - **Zmiana względem:** nagłówek bloku **„Dla kogo”** / **„For whom”**. Obowiązuje **„Podział czasu pracy”** / **„Work time split”**.
  - **Zmiana względem:** heatmapa liczona od godziny startu. Obowiązuje rozkład `work` na wszystkie godziny odcinka.
  - **Zmiana względem:** rankingi i panel kontekstu jako treść `/stats`. Obowiązuje treemap / udziały top oraz filtr zawężający cały widok, bez osobnego panelu mix.
  - **Zmiana względem:** blok „Przepływ czasu” jako Sankey. Obowiązuje treemap `work` pracodawca → projekt → task oraz udziały top-1 / top-3.
  - **Zmiana względem:** „Kiedy pracuję” i „Regularność” jako osobne bloki. Obowiązuje jedna sekcja **„Kiedy pracuję”**: heatmapa dzień tygodnia × godzina, pod nią kalendarz dni z etykietą **„Regularność”**, z podpowiedzią wyjaśniającą oba widoki.
  - **Zmiana względem:** blok **„Przełączanie projektów”** / **„Project switching”** na `/stats` oraz pole przełączania w `GET /statistics/stats`. Obowiązuje widok i payload **bez** tego bloku.
  - **Zmiana względem:** blok **„Skupienie”** ze stosunkiem pauza/`work` sesji i scatterem czasu sesji × `work` oraz blok **„Życie projektów”** / **„Project lifetime”**. Obowiązuje **„Skupienie”** jako histogram długości odcinków `work`; po nim **„Porównanie okresów”**. Payload bez rozkładu pauz sesji, scattera i życia projektów.
- **`/export`:** wybór filtrów (`projectId` / `employerId` / zakres dat) + ręczne wygenerowanie pliku **`.xlsx`** on-demand.
- **`/sheets`:** **PageHead** z readoutami **„Aktywne”** (= liczba Sheet `status=active` z DB, typowo `meta.totalActive`) oraz **„Wszystkie”** (= `meta.totalItems` z trybu paginacji). Lista arkuszy wyłącznie z **DB** (BFF → `GET /sheets` z query `page` + `pageSize`) — **zakaz** live Google przy renderze listy / readoutów / kolumny „Wiersze”. Select rozmiaru strony: `10` / `25` / `50` / `100`, **domyślnie 25**. Przy `totalPages > 1` — nawigacja stron (prev/next / skok jak na `/summary`). Tabela (gdy nie empty): kolumny **Arkusz** / **Projekt** / **Status** / **Wiersze** / **Utworzony** (+ akcja Usuń). **Projekt:** dla `active` — żywa nazwa projektu; dla `archived` — denormalizowane `Sheet.projectName` (orphan: `projectId = null`). **Wiersze:** dla `active` = liczba `Tracking` z `isSynced=true` powiązanych z `projectId` arkusza; dla `archived` = zawsze prezentacja **„—”** (nie null z Google). Delete bez zmian semantyki: `active` = odpięcie + usunięcie Spreadsheet + metadane (projekt/trackingi zostają); `archived` = tylko Spreadsheet + metadane, bez weryfikacji projektu. Po Usuń: refresh bieżącej strony z tymi samymi `page`/`pageSize`; jeśli strona pusta a `page > 1` → zejście o 1 stronę i ponowny odczyt.
  - **Empty `/sheets` (bez pustej tabeli):** (1) **Brak credentiala Sheets** (`hasSheetsCredential === false` z `GET /auth/me`): komunikat **„Brak arkuszy”** + tekst **„Aby móc zarządzać arkuszami - zsynchronizuj Google Sheets”** + button **„Połącz z Sheets”** (ta sama akcja OAuth co pozycja w menu użytkownika). (2) **Credential OK, lista pusta** (`totalItems === 0`): tylko **„Brak arkuszy”** — bez CTA OAuth. Po powrocie z OAuth: domknięcie toastów z query `?sheets_oauth=` (sukces/błąd).
  - **Zmiana względem:** `/sheets` = pełna lista + delete bez kontrolek paginacji. Obowiązuje select `pageSize` + nawigacja stron i zawsze query z UI.
  - **Zmiana względem:** brak PageHead / kolumny „Wiersze” / empty states zależnych od credentiala. Obowiązuje kontrakt powyżej (decyzja empty Google).
- **Create / edit katalogu (`/employers`, `/projects`):** nad listą button **Dodaj** (toggle otwórz/zamknij modal). Formularz create wyłącznie w modalu (Dialog shadcn); submit **Zapisz**. Sukces (create / Edytuj / usuwanie projektu): **toast** → pauza 0,5–0,7 s → auto-zamknięcie modala → refresh listy/stanu widoku. Błąd: toast, modal zostaje otwarty. Zamknięcie bez zapisu: **Anuluj** / **×** / klik w overlay; przy zamknięciu reset stanu formularza.
  - **`/employers` — pola i lista:** nazwa (wymagana); **`note` (opcjonalnie)** — krótka notatka (nullable); brak wartości **nie** jest błędem i nie blokuje Zapisz. Na liście: nazwa + opcjonalna notatka (gdy pusta — bez wymogu placeholdera „bez notatki” jako obowiązkowego tekstu w DB). Dialog create/edit: pole **„Notatka (opcjonalnie)”**.
  - **`/projects` — Edytuj:** na liście button **Edytuj** → **ten sam** Dialog co create, **wypełniony** danymi projektu (metadane); **Zapisz** → `PATCH` **bez** pola `tasks`; Anuluj / × / overlay → **bez** zapisu; rytm toast jak create. Bez osobnego ekranu edit poza modalem. **Bez** sekcji zadań w tym modalu.
  - **`/projects` — pola create/edit (metadane):** nazwa (wymagana); switch **„projekt własny”**; select pracodawcy (**opcjonalny**) z listą zwykłych employerów oraz pozycją systemową UI **„bez pracodawcy”** zawsze na końcu listy (sentinel — nie encja DB); **stack (opcjonalnie)**; **`githubUrl` (opcjonalnie)** — URL repozytorium; puste pole nie blokuje submit i nie wymusza wysyłki URL.
  - **`/projects` — prezentacja listy:** w meta wiersza: etykieta pracodawcy; gdy jest `stack` — widoczny tekst stacka; gdy jest `githubUrl` — link/ikona GitHub (nowe okno, `rel=noreferrer`); brak URL → bez ikony. **Zmiana względem:** brak wymogu wyświetlania `githubUrl` / `stack` na wierszu listy poza modalem. Obowiązuje prezentacja jak w mockupie 1.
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

**Referencja wizualna tej legalizacji:** `mockups/1/` (live `/1/`) — SoT tokenów, raila, PageHead, Ribbon, spine i empty `/sheets` **do czasu** wdrożenia w produkcie; po wdrożeniu kanon pozostaje w tym dokumencie i SPEC (mockup nie zastępuje docs).

Pliki w `docs/mockups/` (wariant c) oraz wcześniejszy DS terracotta / Sora / slim top bar to **historia** — nie obowiązujący accent ani shell.

**Zmiana względem:** „tokeny i rytm v1 z docs/mockups wariant c; slim top bar; terracotta”. Obowiązuje DS i shell z mockupu 1 poniżej.

## Design system (mockup 1)

Kierunek: **taśma czasu** — chłodne zielenie / szarości powierzchni + **jeden accent teal-zielony**; metafora doby jako ciągłej skali; bez marketingowego hero. Gęstość: **comfortable** z ostrzejszym rytmem kontrolek (niski / zerowy radius).

Układ: **rail boczny** (prawa szyna: brand, nav, sesja mini, menu użytkownika; otwarty / zwinięty); treść w `main` z **PageHead** + kontenerem miary; na `/home` **timer-first** (licznik + connected controls + Ribbon + spine feed); na pozostałych trasach `(app)` — **pływający box interwału** (prawy dolny; otwarty/zminimalizowany); **bez** boxa na `/home` i `/`.

**Zmiana względem:** Design system v1 (terracotta `#c45c26` / Sora + Source Sans 3 / `--radius: 12px` / slim top bar). Obowiązuje tokeny, typografia i shell z tabel poniżej (mockup 1).

### Typografia

| Rola | Font | Użycie |
|------|------|--------|
| Display | **Space Grotesk** (`next/font` lub równoważne) | nagłówki, PageHead, cyfry timera, brand w railu |
| Body | **Inter** (`next/font` lub równoważne) | UI, tabele, formularze, nav |

Bez domyślnego stacku systemowego jako jedynej typografii produktu. **Bez** Sora / Source Sans 3 jako obowiązujących fontów produktu po tej legalizacji.

### Kolor i motywy

- Tokeny CSS variables (mapowane na shadcn przy wdrożeniu): tło, surface, foreground, muted, line/border, **accent** (jedyny accent), danger, soft variants.
- **Light** i **dark** — te same role; przełączanie wyłącznie **switchem w dropdownie menu użytkownika**. Persystencja: `localStorage` (klucz motywu jak dziś / równoważny) + atrybut / class motywu na `html`.
- Accent i tło (z `mockups/1/styles.css`):

| Token (rola) | Light | Dark |
|--------------|-------|------|
| tło (`--bg`) | `#f1f4f3` | `#0d1312` |
| surface | `#ffffff` | `#141b1a` |
| surface-2 | `#e8ecea` | `#1b2422` |
| foreground (`--fg`) | `#0e1716` | `#e7edeb` |
| muted (`--fg-muted`) | `#586764` | `#93a19d` |
| line / border | `#d4dad8` | `#27322f` |
| accent (teal) | `#0f6f63` | `#51b5a4` |
| accent-foreground | `#ffffff` | `#06100e` |
| accent-soft | `#d9e9e5` | `#16302b` |
| accent-ink | `#0a4a42` | `#8fd6c8` |
| danger | `#9c2a1b` | `#e9857a` |

- Unikać „fioletowego gradientu AI”, terracotta jako accentu i drugiego konkurencyjnego accentu. Teal jest **jedynym** accentem po tej legalizacji.
- Promień / kontener: **niski / zerowy** `border-radius` na przyciskach i panelach (jak mockup — nie pill 999px jako kanon primary); miara treści ok. `--measure: 1140px`; szerokość raila ok. `--rail: 236px`.

### Spacing i layout

- Skala spacing spójna z comfortable; więcej oddechu w tabelach i formach.
- **Shell — rail:** stała szyna po prawej (desktop); stany **otwarty** / **zwinięty** (pamięć `localStorage`, klucz typu `tt-rail`); toggle na krawędzi raila; na mobile — overlay + scrim przy otwartym railu. Nav: **siedem** widoków po zalogowaniu (ikona + etykieta), kolejność: `/home`, `/employers`, `/projects`, `/sheets`, `/stats`, `/summary`, `/export`. **Bez** slim top bara jako kanonu nawigacji.
- **Brand w railu:** nazwa produktu; poza `/home` → link do `/home`; na `/home` brand widoczny **bez** nawigacji do innej trasy (lub bez sensownego self-linka).
- **Mini sesja w railu (opcjonalny readout):** skrót stanu trackingu (np. czas segmentu) — wyłącznie z danych sesji UI / API, bez Google.
- **Menu użytkownika:** w stopce raila; trigger = ikona użytkownika (iconify) + login/e-mail (z **`GET /auth/me`** przez BFF, w tym flaga `hasSheetsCredential` do empty `/sheets`) + animowana strzałka. Dropdown, kolejność: **switch motywu** → **język** → **Klucze API** → **Połącz z Sheets** → **Wyloguj**.
  - **Motyw:** Switch (shadcn); **off** = `dark`, **on** = `light`; pod switchem drobny tekst wartości (`dark` / `light`); **bez** osobnego labela „Motyw”.
  - **Język:** switcher locale `pl` / `en` (cookie next-intl); szczegóły w **Język UI (i18n)**.
  - **Klucze API:** pozycja **aktywna** — modal jak dotychczas (lista → create → reveal plaintext; limit **3**).
  - **Połącz z Sheets** / **Wyloguj:** semantyka bez zmian — lokalizacja w dropdownie raila; ta sama akcja OAuth co CTA empty `/sheets` bez credentiala.
  - **Zmiana względem:** slim top bar + logo w top barze; kolejność menu bez pozycji języka. Obowiązuje rail + menu z językiem po motywie.

## Język UI (i18n)

Dwujęzyczny chrome aplikacji: locale **`pl`** i **`en`**. Biblioteka produktowa: **`next-intl`** (bez HOW w docs).

| Temat | Kanon |
|-------|--------|
| Routing URL | `localePrefix: 'as-needed'` — `pl` bez prefixu (`/home`); `en` z prefixem (`/en/home`) |
| Preferencja początkowa | Język przeglądarki (`navigator.language` / równoważny sygnał); brak bezpośredniego wsparcia → **`en`** |
| Persystencja wyboru | Cookie next-intl; **bez** pola języka w profilu API |
| Zmiana po pierwszej wizycie | Switcher w dropdownie menu użytkownika (kolejność jak wyżej) |
| Pliki tłumaczeń | `apps/frontend/locale/pl.json`, `apps/frontend/locale/en.json` |

**Zakres tłumaczeń:** teksty aplikacji — chrome (nav, menu, PageHead, w tym etykiety nav / PageHead / chrome widoku `/stats`: KPI **„Czas pracy”**, **„Klienci / projekt własny / bez pracodawcy”**, **„Mediana odcinka pracy”**, **„Dni z pracą”**, **„Praca bez taska”**; bloki **„Podział czasu pracy”** / **„Work time split”**, **„Przepływ czasu”** / **„Time flow”**, **„Kiedy pracuję”** / **„When I work”** (w tym etykieta kalendarza **„Regularność”** / **„Consistency”**), **„Kształt dnia”** / **„Day shape”**, **„Skupienie”** / **„Focus”** (w tym **„Długość odcinków pracy”** / **„Work segment length”**), **„Porównanie okresów”** / **„Period comparison”**, **„Gotowość rozliczenia”** / **„Settlement readiness”**; etykieta kubełka tygodnia **„tydzień od DD.MM.RRRR do DD.MM.RRRR”** / **„week from DD.MM.RRRR to DD.MM.RRRR”**), etykiety (w tym **„Łącznie”** na `/home`, kontrolki paginacji Interwałów dobowych, etykiety praca·przerwy przy projekcie w „Statystykach dziennych”), toasty UI, tytuły zakładek (`metadata.title`), login `/`. Etykiety zdjętych boxów KPI **nie** są treścią `/stats`; **„Czas pracy”** / **„Przerwy”** mogą zostać przy seriach wykresów. Znane `code` z envelope API mapowane na klucze i18n po stronie UI; surowy tekst z API **nie** jest kanonem tłumaczenia. Nazwy projektów / tasków / pracodawców **bez** tłumaczenia.

**Poza zakresem i18n:** treść wprowadzona przez użytkownika (nazwy projektów, tasków, notatki, input) — **bez** tłumaczenia i bez wrzucania do katalogu message.

**Zmiana względem:** UI traktowany jako wyłącznie PL (trasy bez wariantu `/en`, brak switchera języka). Obowiązuje PL/EN jak wyżej.

### Komponenty

- Preferuj **shadcn** (Button, Input, Table, Select, Dialog, **Sonner** / `Toaster` w shellu lub root layout, …) ostylowane tokenami DS mockupu 1 — nie równoległy zestaw „gołych” kontrolek. Ephemeralne success/error/info → toast Sonner.
- **Connected controls:** grupa Start/Pause/Resume/Stop jako jedna listwa (wspólna ramka, bez osobnych pastylek).
- **PageHead / readout / Ribbon / spine / statrow (bar):** wzorce z mockupu 1; karty tylko gdy niosą interakcję / grupę form.
- Ikony: iconify; jeden styl grubości w shellu.

### Stany

- Loading / empty na listach i trackingu — lokalnie w widoku, jawne, nie cichy blank. Empty `/sheets` — patrz Zachowania UX (rozróżnienie credential vs pusta lista). Ephemeralny sukces/błąd akcji → toast, nie stały tekst pod inputem jako kanon.
- Focus widoczny (outline / ring z accent); kontrast i pozostałe kryteria **WCAG 2.2 AA** — patrz sekcja **Ogólne warunki** (light i dark).

## Poza v1

Osobny brand book PDF, unit testy komponentów, RBAC; dodatkowe locale poza `pl`/`en`; tłumaczenie treści użytkownika; formaty eksportu inne niż `.xlsx`; polling / WebSocket jako kanon feedu `/home`; live Google przy liście `/sheets`.
