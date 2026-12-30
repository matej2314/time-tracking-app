---
wersja: 52
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-30
---

# SPEC — Frontend / UX

## Cel / zakres względem dokumentacji

Norma implementacji UI wg `docs/frontend_ux.md` (design system mockup 1 + zachowania UX). Referencja wizualna tej legalizacji: `mockups/1/` — układ + tokeny do odtworzenia; po wdrożeniu kanon pozostaje w docs/SPEC (mockup nie zastępuje docs). Pliki w `docs/mockups/` (wariant c) = historia. Kontrakt BFF/API: `dokumentacja_komunikacji.md`, `SPEC-KOMUNIKACJA.md`. Bez reguł Sheets w UI (`SPEC-SHEETS.md`).

## Wymagania

F-1. Trasy App Router: `/` (login), `/home` (PageHead + tracking + Ribbon + zwijane „Statystyki dzienne” [Łącznie + paski work/pause; duration `HH:MM:SS`] + zwijane „Interwały dobowe” / spine + paginacja UI), `/employers` (opcjonalne `note`), `/projects` (lista ze `stack`/GitHub), `/sheets` (PageHead Aktywne/Wszystkie + tabela + empty states credential), `/stats` (układ analityczny, tylko odczyt, **cztery** zwijane sekcje wykresów — F-23), `/summary` (PageHead + „Wyczyść filtry” + zwijane „Statystyki” filter-aware + tabela z wyróżnikami / „Skocz do strony”), `/export`, `/admin` (tabela użytkowników, tylko odczyt — F-24; tylko gdy `isAdmin`). Ścieżki bez prefixu = locale **`pl`**; wariant **`en`** = prefix `/en` (F-22), w tym `/en/admin`. Kolejność raila po zalogowaniu: `/home`, `/employers`, `/projects`, `/sheets`, `/stats`, `/summary`, `/export`; gdy `isAdmin` — dodatkowo `/admin` na końcu.

Zmiana względem: wcześniejsze F-1 z zestawem `/`, `/home`, `/employers`, `/projects`, `/summary` bez `/export` i `/sheets` oraz bez feedu/mutacji na tych trasach.

**Zmiana względem:** F-1 z `/home` = tracking + feed bez bloku statystyk. Obowiązuje zwijane „Statystyki dzienne” na `/home` wg `docs/frontend_ux.md`.

**Zmiana względem:** F-1 bez `/stats` oraz „bez trasy `/stats` w tym etapie”. Obowiązuje trasa `/stats` (F-23) i kolejność raila wg `docs/frontend_ux.md`.

**Zmiana względem:** F-1 z `/summary` bez bloku agregatu. Obowiązuje zwijane „Statystyki” pod filtrami wg F-4 / `docs/frontend_ux.md`.

**Zmiana względem:** F-1 z `/summary` = mutacje Tracking jako wymóg bieżącego etapu dla delete. Obowiązuje Usuń Interval (F-4); edit/delete Tracking — Faza 9.

**Zmiana względem:** F-1 `/stats` = układ analityczny F-23 bez grupowania sekcji. Obowiązuje ten sam układ F-23 ze zwijanymi sekcjami wykresów wg `docs/frontend_ux.md`.

**Zmiana względem:** F-1 trzy zwijane sekcje na `/stats`. Obowiązuje **cztery** zwijane sekcje wykresów (F-23) wg `docs/frontend_ux.md`.

**Zmiana względem:** F-1 bez `/admin`. Obowiązuje trasa `/admin` (F-24) i warunkowa pozycja raila wg `docs/frontend_ux.md`.

F-2. BFF wyłącznie w `app/api`: Zod + proxy; **zero** reguł domenowych trackingu / syncu.

F-3. Licznik na `/home` jest **segmentowy** (reset przy pause/resume); suma sesji nie jest głównym timerem; układ **timer-first** jak w DS mockupu 1 (`docs/frontend_ux.md`) z **connected controls** (Start/Pause/Resume/Stop jako jedna listwa). W tym samym bloku timera, **pod** cyframi segmentu, linia kontekstu: separator ` · `; status = prefix `status` + stan sesji (`idle` / `running` / `paused` / `stopped`). Bez wybranego taska: `nazwa projektu · status {status}` albo samo `status {status}` (brak projektu). Z wybranym aktywnym taskiem (`taskId` w selectcie / stanie panelu): `nazwa projektu · nazwa taska · status {status}`. Źródło bloku taska = `taskId` w stanie panelu (także gdy select ukryty przy running/paused). **Bez** wymogu odczytu nazwy taska z payloadu sesji / intervali. Etykieta segmentu nad licznikiem bez zmian w tym wymaganiu.

**F-3a. PageHead:** wspólny nagłówek tras produktowych — tytuł (`h1`), opcjonalny lead, opcjonalne readouty (etykieta → wartość) wyłącznie z DB / istniejących endpointów (**bez** live Google). Obowiązkowe m.in. na `/home` (Czas pracy dziś / Przerwy dziś), `/sheets` (Aktywne / Wszystkie).

**Zmiana względem:** F-3 / linia pod licznikiem = projekt · status (albo samo status), bez opcjonalnego bloku taska. Obowiązuje wariant z opcjonalną nazwą taska między projektem a statusem wg `docs/frontend_ux.md`.

F-4. `/summary`: układ **PageHead → filtry (z „Wyczyść filtry”) → zwijany blok „Statystyki” → tabela / paginacja („Skocz do strony” lub równoważny skok)**. Lista z `GET /intervals` (filtry treściowe `projectId` / `employerId` / `type` / `from` / `to` + `page` / `pageSize` z wyborem rozmiaru strony w UI). **Usuń Interval:** button **Usuń** tylko na wierszu **zamkniętego** Interval → modal potwierdzenia (wzorzec `/home` / `/sheets`); otwarty wiersz **bez** Usuń; ten sam `DELETE /intervals/:intervalId` co F-10 (inna powierzchnia). Sukces → toast → refresh listy + refetch „Statystyk” (`GET /statistics/summary` z bieżącymi filtrami treściowymi); błąd → toast, lista bez cichego blanku. Viewport **&lt; `md`:** buttony **Usuń** w wierszach tabeli wyrównane do **prawej**; desktop bez zmian. **Edycja** i **delete** sesji Tracking (`PATCH`/`DELETE /tracking/:trackingId`) **nie** wchodzą do DoD tego etapu (Faza 9). **Statystyki:** domyślnie **zwinięte** (nagłówek + strzałka); etykiety **„Czas pracy”** / **„Przerwy”** / **„Projekty”** (per projekt **tylko `work`** na końcu paska — **stary** wzorzec; **bez** segmentów work/pause, **bez** „łącznie” na końcu i **bez** wiersza praca/przerwy pod pracodawcą jak F-10 w tym etapie — **jawny drift** względem nowego układu `/home`); dane z BFF → `GET /statistics/summary` z **tymi samymi filtrami treściowymi** co lista; UI **nie** sumuje wierszy listy ani stron; **bez** filtrów treściowych → pełna historia zamkniętych; **z** filtrami → wszystkie pasujące zamknięte (**nie** strona tabeli); `page` / `pageSize` **nie** wpływają na agregat; refetch przy **zmianie filtrów treściowych** oraz po Usuń; cały blok **ukryty** przy pustym agregacie w danym zakresie (≥1 zamknięty interwał w zakresie ⇒ blok dostępny). **Wyróżniki wierszy:** (1) separatory okresów między sąsiadami **bieżącej strony**, gdy `startedAt` przecina granicę **miesiąca** lub **tygodnia ISO (pn–nd)** — krótka etykieta; token miesiąca mocniejszy, tygodnia delikatniejszy; przy zbiegu miesiąc **zastępuje** tydzień; linie czasowe **zawsze ON**. (2) lekki gradient tła wiersza L→P (kolor projektu → transparent; kolor z `projectId`); gradient **ON** przy braku filtrów oraz przy filtrach data / pracodawca / typ; **OFF** gdy aktywny `projectId` (także w kombinacjach). `page` / `pageSize` **nie** wyłączają wyróżników. Mobile/desktop: ta sama macierz włączania. **Poza pakietem:** sticky nagłówki okresów; pickery kolorów; wyróżnianie pracodawcy; parity pasków z F-10; filtr/kolumna Task. **Nie** mylić z F-10 („Statystyki dzienne” na `/home`) ani z F-23 (widok `/stats`).

**Zmiana względem:** F-4 agregat „Statystyk” niezależny od filtrów listy / zawsze cała historia. Obowiązuje filter-aware summary (te same filtry treściowe; bez paginacji) wg `docs/frontend_ux.md`.

**Zmiana względem:** F-4 bez separatorów okresów i bez gradientu per projekt. Obowiązuje macierz wyróżników wg `docs/frontend_ux.md`.

**Zmiana względem:** F-4 z „edycja i delete sesji Tracking” jako wymóg bieżącego etapu dla delete na `/summary`. Obowiązuje Usuń Interval; edit/delete Tracking — Faza 9.

**Zmiana względem:** F-4 = tylko filtry + tabela / mutacje bez bloku agregatu; F-10 wyłącznie na `/home`. Obowiązuje zwijane „Statystyki” na `/summary` wg `docs/frontend_ux.md`.

**Zmiana względem:** F-4 bez „Wyczyść filtry” / „Skocz do strony”. Obowiązuje UX z mockupu 1 / `docs/frontend_ux.md`.

**Zmiana względem:** F-4 „bar chart jak F-10” bez zastrzeżenia. Obowiązuje jawny drift: summary zostaje przy starym wzorcu paska (tylko `work`); nowy układ wiersza/paska F-10 **nie** przenosi się tu w tym etapie — wg `docs/frontend_ux.md`.

F-5. Dark mode (light/dark) przez **switch w menu użytkownika** (F-18) — nie osobnym toggle poza menu; tokeny CSS spójne dla obu motywów; persystencja bez zmian: `localStorage` (`tt-theme`) + class / atrybut motywu na `html`.

**Zmiana względem:** F-5 z „toggle w shellu” poza menu. Obowiązuje switch w dropdownie menu użytkownika wg `docs/frontend_ux.md`.

F-6. Design system (mockup 1): **Space Grotesk** (display) + **Inter** (body); kierunek **taśma czasu** z accentem **teal** i tokenami z `docs/frontend_ux.md` / `mockups/1/`; gęstość comfortable; **niski / zerowy radius**; shell = **rail boczny**; shadcn + Tailwind + iconify.

**Zmiana względem:** F-6 Design system v1 (Sora + Source Sans 3; accent terracotta; `--radius ~12px`; slim top bar). Obowiązuje DS mockupu 1 powyżej; terracotta **nie** jest obowiązującym accentem.

**F-6a. Responsywność i dostępność (ogólne):** UI (`/` oraz `(app)`) jest **w pełni responsywne** w przedziale viewportu **320px–2560px+** (szerokość CSS): shell, nawigacja, PageHead, panele, formularze, tabele/listy i pływający box pozostają używalne — bez poziomego scrolla całej strony jako jedynego sposobu obsługi; układ dostosowuje się (zawijanie / stack / scroll kontenerów tam, gdzie trzeba). Rail + scrim na wąskim oraz defaulty boxa (desktop otwarty / mobile zminimalizowany przy Tailwind `md`) to **minimum** w tym zakresie, nie zamiennik pełnej responsywności. Viewport **&lt; `md`:** na `/home` — connected controls wyrównane do **lewej** z licznikiem; cztery metryki „Statystyk dziennych” w siatce **2×2**; na `/summary` — Usuń w wierszach do **prawej** (F-4). Desktop bez tych wymogów alignment / 2×2. **Dostępność:** zgodność z **WCAG 2.2 poziom AA** (kontrast, widoczny fokus klawiatury, etykiety / semantyka kontrolek) w light i dark — wg `docs/frontend_ux.md` (Ogólne warunki).

**Zmiana względem:** brak ogólnego wymogu pełnej responsywności 320–2560px+ oraz „kontrast WCAG w zakresie rozsądnym” bez poziomu. Obowiązuje F-6a (pełna responsywność + WCAG 2.2 AA).

**Zmiana względem:** F-6a bez konkretnych alignmentów `/home` / `/summary` i siatki metryk. Obowiązuje listwa do lewej, metryki 2×2 i Usuń do prawej na `&lt; md` — wg `docs/frontend_ux.md`.

F-7. Docelowo kod UI obszarowy w `features/<obszar>/` zgodnie z `architektura_katalogi_pliki.md`.

F-8. Create / **edit** na `/employers` i `/projects`: nad listą button **Dodaj** (toggle modala); formularz wyłącznie w Dialog (shadcn); submit **Zapisz**. Sukces (create / Edytuj / usuwanie projektu): **toast** (Sonner) → pauza 0,5–0,7 s → zamknięcie modala → refresh stanu widoku. Błąd: toast, modal otwarty. Zamknięcie bez zapisu: **Anuluj** / **×** / klik w overlay; reset formularza przy zamknięciu. **`/employers`:** pole **`note` (opcjonalnie)** w create/edit; brak wartości ≠ błąd; na liście nazwa + opcjonalna notatka. Na `/projects`: button **Edytuj** → **ten sam** Dialog co create, **wypełniony** (metadane); Zapisz → `PATCH` **bez** pola `tasks`; Anuluj/×/overlay → bez zapisu; rytm toast jak create. Modal create/edit **`/projects`** (metadane): nazwa (wymagana); switch **„projekt własny”**; select pracodawcy (**opcjonalny**) z pozycją systemową UI **„bez pracodawcy”** na końcu listy; **stack (opcjonalnie)**; **`githubUrl` (opcjonalnie)** — URL repozytorium; puste nie blokuje submit. **Lista `/projects`:** w meta wiersza — etykieta pracodawcy; gdy jest `stack` — widoczny tekst; gdy jest `githubUrl` — link/ikona GitHub (nowe okno). **Sekcja zadań startowych** — wyłącznie w modalu **create** (nested `tasks[]` w `POST`); lista we własnym obszarze przewijania; stopka modala zawsze widoczna. Enter w otwartej sekcji zadań: dodaje wiersz i ustawia fokus; sekcja zwinięta / Enter poza sekcją: zapis formularza. Pusty wiersz zadania przy zapisie create: odrzucany po cichu. Modal **Edytuj** **nie** zawiera sekcji zadań. Przy switch = true: select ukryty lub wyłączony; submit → BFF z `self: true`. Prezentacja: systemowy `self` → etykieta **„projekt własny”** we wszystkich widokach produktu z F-1 / powiązanych listach; `null` → puste / „—”. Bez osobnego ekranu edit poza modalem.

**Zmiana względem:** F-8 bez `note` na employers i bez wymogu prezentacji `stack`/`githubUrl` na liście. Obowiązuje note opcjonalne + prezentacja listy jak mockup 1.

**F-8a. Modal „Zadania” na `/projects`:** osobny Dialog z `components/ui` (nie osobna trasa ani ekran). Trigger: przycisk z **licznikiem aktywnych zadań** na wierszu listy (dane z istniejącej odpowiedzi listy). Zarządzanie zadaniami istniejącego projektu wyłącznie tu. Zapis natychmiastowy per wiersz: `PATCH /projects/:id` z samym `tasks[]` (pełna docelowa lista). Po zapisie modal **zostaje otwarty** (wyjątek od rytmu toast → pauza → auto-zamknięcie). Newest-first (odwrócenie w UI; kolejność API bez zmian). Nowy wiersz na górze; „Usuń” na niezapisanym = odrzut lokalny bez API. Przyciski wiersza: „Usuń” stale w tej samej pozycji; „Zapisz” tylko przy niezapisanych zmianach. Zapisane zadanie: nazwa i opis edytowalne w wierszu. Usunięcie zapisanego: potwierdzenie toastem (wzorzec usuwania projektu), potem soft delete; bez licznika powiązanych wpisów czasu i bez cofania. Wspólny komponent Dialogu **nietknięty** — różnice układu przez klasy z zewnątrz.

**Zmiana względem:** F-8 z „message pod inputem” przy sukcesie/błędzie create. Obowiązuje toast Sonner + ta sama pauza przed close dla create / Edytuj / usuń (wg `docs/frontend_ux.md`).

**Zmiana względem:** F-8 bez wymienionych pól katalogu create `/projects`. Obowiązuje create z możliwością podania opcjonalnego `githubUrl` (i `stack`) wg `docs/frontend_ux.md`.

**Zmiana względem:** pracodawca wymagany w modalu. Obowiązuje: pracodawca nieobowiązkowy + switch „projekt własny” + etykieta prezentacji wg `docs/frontend_ux.md`.

**Zmiana względem:** „bez ekranu edit w tej iteracji” / create-only. Obowiązuje Edytuj w tym samym modalu (metadane) wg `docs/frontend_ux.md`.

**Zmiana względem:** „sekcja tasków — dodawanie w create i edit”. Obowiązuje: zadania startowe tylko w create; zarządzanie zadaniami istniejącego projektu w modalu „Zadania” (F-8a); Edytuj bez sekcji zadań i bez `tasks` w `PATCH`.

**Zmiana względem:** rytm „toast → pauza → auto-zamknięcie” jako reguła bez wyjątków. Obowiązuje ten rytm dla create / Edytuj / usuwania projektu; wyjątek — modal „Zadania” zostaje otwarty po zapisie wiersza.

F-9. Formularz rejestracji (e-mail, hasło, powtórzone hasło) **aktywny w production**; po sukcesie UI na `/` bez sesji (wymóg osobnego logowania — hasłem lub Google). W non-production rejestracja nieaktywna / niedostępna. UI register **komunikuje i egzekwuje** politykę hasła z `docs/auth_security.md` / `SPEC-BEZPIECZENSTWO.md` F-8 (12–32, cyfra, `A-Z`, specjalny z listy); hint polityki zostaje **statyczny inline**; naruszenia / mismatch / błąd API → toast (F-15), nie zastępują hintu; submit niespełniający polityki nie udaje sukcesu. Formularz login: **bez** nowych reguł złożoności.

Zmiana względem: wcześniejsze „Wolno: zakładka rejestracji wyłącznie wizualnie…” oraz „Poza zakresem: … działająca rejestracja”. Obowiązuje aktywny flow register w production wg `docs/frontend_ux.md`.

Zmiana względem: F-9 bez reguł złożoności hasła w UI. Obowiązuje hint / walidacja polityki wyłącznie na register; login UX bez tej normy.

F-14. Na `/` w **production**: CTA **„Zaloguj z Google”** obok formularza login e-mail+hasło (i register). Google jest pierwszorzędną opcją, **nie** jedyną. W **non-production** UI **bez** Google login.

**Zmiana względem:** „Poza zakresem: Google login UI” oraz zakaz traktowania Google jako loginu w v1. Obowiązuje CTA Google w production wg `docs/frontend_ux.md`.

F-10. `/home`: układ **PageHead → timer + connected controls → select Projekt/(Task) → Ribbon („Przebieg dnia”) → blok „Statystyki dzienne” → blok „Interwały dobowe” (spine)**. Select Projekt steruje startem; przy starcie — **opcjonalny** select aktywnych (nie soft-deleted) tasków wybranego projektu (brak wyboru nie blokuje startu). Resume **bez** UI wyboru taska. **Ribbon:** oś doby z odcinkami `work`/`pause` na wspólnej skali (dane z feedu / DB dnia — **bez** live Google); odcinki **klikalne**; legenda z hintem **„Kliknij odcinek, żeby zobaczyć szczegóły.”**. **Klik odcinka → Dialog szczegółów** (bez osobnego endpointu): tytuł **„Odcinek pracy”** / **„Przerwa”**; lead `HH:MM–HH:MM` (otwarty: `HH:MM–teraz`) · czas trwania **`HH:MM:SS`**; pola **Projekt**, **Pracodawca**, **Task**, **Stan** (`odcinek otwarty` / `zamknięty`); foot **„Zamknij”**. Dane z feedu / listy dnia + otwarty odcinek z panelu trackingu; Task = `taskName` gdy znany, inaczej **„—”**. **Statystyki dzienne:** domyślnie **zwinięte**; metryki w kolejności **„Łącznie”** (`workDurationMs + pauseDurationMs` z agregatu — **bez** nowego pola API; UI **nie** sumuje feedu) → **„Czas pracy”** → **„Przerwy”** → **„Udział przerw”**; viewport **&lt; `md`:** te cztery metryki w siatce **2×2** (desktop bez wymogu 2×2). Sekcja **„Projekty”:** pasek z odcinków `work`/`pause` jak Ribbon (wysokość **13px**); **na końcu paska** tylko czas **łącznie** (work+pause, doba+projekt); **pod nazwą pracodawcy** rozróżnienie czas pracy / czas przerw. Prezentacja duration (metryki + etykiety per projekt / „Łącznie”): **`HH:MM:SS`** (`totalSec = Math.floor(ms / 1000)` — jak `formatDuration` / PageHead / timer); **zakaz** prezentacji tych duration wyłącznie jako zaokrąglonych minut. Źródło = rozszerzony `GET /statistics/day` (suma `pause` + uporządkowane segmenty typ+ms per projekt) — UI **nie** buduje sum ani segmentów z feedu; po SSE → refetch. Sumy API nadal w **ms** — bez zmiany kontraktu day. Blok **ukryty** przy pustej dobie (≥1 interwał ⇒ dostępny). **Interwały dobowe:** domyślnie **zwinięte**; po rozwinięciu — feed w układzie **spine** (godzina, projekt/task, typ, czas, Usuń), newest-first, **SSE**; czas trwania wiersza (otwarty i zamknięty) = **`HH:MM:SS`**; zakres zegarowy spine (`HH:MM–HH:MM` / `HH:MM–teraz`) **bez** wymogu sekund; nowa doba = empty state. **Paginacja client-side** tylko na `/home`: pełna lista w UI, `pageSize = 10` stałe; pod listą — poprzednia · edytowalny numer / X · następna; po zmianie listy — clamp strony do `totalPages` (jak `/sheets`), bez twardego resetu na 1 przy każdym evencie; **bez** zmian API feedu. Polling **nie** jest kanonem. Select Projekt / Task nie filtrują listy. Bez obowiązkowej kolumny / filtra Task w liście, `/summary` ani `/export`. Viewport **&lt; `md`:** connected controls wyrównane do **lewej** z licznikiem (F-6a); desktop bez zmian. **Dodaj:** button w bloku → Dialog; select **projekt** (must); **opcjonalny** select **Task** (aktywne taski projektu; brak wyboru → `taskId` null); data dnia lokalnego **tylko informacyjna, nieedytowalna**; timepickery **start** i **end** (oba obowiązkowe); podgląd wyliczonego czasu; submit blokowany przy pustych godzinach albo `start >= end`. Rytm create: toast → pauza 0,5–0,7 s → close (jak katalog); błąd (aktywna sesja / overlap) → toast z envelope, modal zostaje. **Usuń:** tylko na wierszu **zamkniętego** interwału → modal potwierdzenia (wzorzec `/sheets`); otwarty odcinek bez Usuń (API i tak odrzuca); sukces → toast; lista / stats przez SSE + refetch — **bez** lokalnego sumowania feedu.

**Zmiana względem:** F-10 bez Ribbon / spine / connected controls / bar chart. Obowiązuje powierzchnie z mockupu 1 / `docs/frontend_ux.md`.

**Zmiana względem:** F-10 Usuń bez rozróżnienia otwarty/zamknięty. Obowiązuje Usuń wyłącznie zamkniętego Interval wg `docs/frontend_ux.md` / `SPEC-KOMUNIKACJA.md`.

**Zmiana względem:** F-10 bez selectu taska przy starcie. Obowiązuje opcjonalny select aktywnych tasków + resume bez UI taska wg `docs/frontend_ux.md`.

**Zmiana względem:** F-10 z `/home` = tylko timer + feed (bez bloku statystyk). Obowiązuje zwijane „Statystyki dzienne” między selectem a feedem, ukrycie przy pustej dobie, źródło = `GET /statistics/day` + refetch po SSE — wg `docs/frontend_ux.md`.

**Zmiana względem:** F-10 z feedem zawsze rozwiniętym pod tytułem „Dzisiaj”. Obowiązuje zwijany blok „Interwały dobowe” oraz etykiety „Czas pracy” / „Przerwy” / „Projekty” — wg `docs/frontend_ux.md`.

**Zmiana względem:** F-10 z feedem / listą dnia tylko do odczytu, bez mutacji z `/home`. Obowiązuje Dodaj + Usuń przy „Interwały dobowe” wg `docs/frontend_ux.md`.

**Zmiana względem:** F-10 Ribbon tylko do odczytu (bez kliku odcinka). Obowiązuje klikalne odcinki → Dialog szczegółów + hint w legendzie wg `docs/frontend_ux.md`.

**Zmiana względem:** F-10 Dialog „Dodaj” **bez** pola Task. Obowiązuje opcjonalny select Task wg `docs/frontend_ux.md`.

**Zmiana względem:** F-10 Statystyki dzienne bez „Łącznie”; Projekty = tylko `work` na końcu paska; Interwały dobowe bez paginacji UI. Obowiązuje „Łącznie” pierwsze w metrykach, paski work+pause (13px, łącznie na końcu, praca/przerwy pod pracodawcą), źródło = rozszerzony day, paginacja client-side 10/strona + clamp, metryki 2×2 i listwa do lewej na `&lt; md` — wg `docs/frontend_ux.md`.

**Zmiana względem:** F-10 duration w Statystykach dziennych / Interwałach / Ribbon details jako human do pełnych minut (`formatHumanDuration*`, `round` do minut). Obowiązuje **`HH:MM:SS`** (`floor` ms→s) na tych trzech powierzchniach; zakres zegarowy spine bez wymogu sekund; payload API / ms bez zmian — wg `docs/frontend_ux.md`.

F-11. `/export`: UI filtrów łączonych (`projectId` / `employerId` / zakres dat) + ręczne generowanie wyłącznie **`.xlsx`**.

F-12. `/sheets`: **PageHead** (Aktywne = `meta.totalActive` / liczba `active`; Wszystkie = `meta.totalItems`) + lista ze statusem `active`/`archived` z **paginacją**. UI zawsze woła BFF → `GET /sheets` z query `page` + `pageSize` — **zakaz** live Google przy liście / readoutach / „Wiersze”. Select `pageSize`: `10` / `25` / `50` / `100`, **domyślnie 25**. Przy danych: tabela kolumn **Arkusz** / **Projekt** / **Status** / **Wiersze** / **Utworzony** (+ Usuń). **Wiersze:** `active` = liczba `Tracking` `isSynced=true` dla `projectId`; `archived` = zawsze **„—”**. Przy `totalPages > 1` — nawigacja stron. Delete zgodny z semantyką docs — bez zmian. Po Usuń: refresh bieżącej strony; pusta strona a `page > 1` → zejście o 1.

**Empty (bez pustej tabeli):** (1) `hasSheetsCredential === false` → „Brak arkuszy” + tekst o synchronizacji Google Sheets + button **„Połącz z Sheets”** (ta sama akcja OAuth co F-18). (2) credential OK + `totalItems === 0` → tylko „Brak arkuszy”. Toast po powrocie OAuth z query `?sheets_oauth=`.

**Zmiana względem:** F-12 = lista + delete bez kontrolek paginacji / bez wymogu query. Obowiązuje select `pageSize` + nawigacja stron i zawsze tryb paginacji z UI — wg `docs/frontend_ux.md`.

**Zmiana względem:** F-12 bez PageHead / kolumny „Wiersze” / empty states credential. Obowiązuje kontrakt powyżej.

F-13. Shell = **rail boczny** (otwarty/zwinięty; pamięć `localStorage`) z linkami do `/home`, `/employers`, `/projects`, `/sheets`, `/stats`, `/summary`, `/export` + brand (F-17) + **menu użytkownika** (F-18). Gdy `GET /auth/me` zwraca `isAdmin: true` — dodatkowo pozycja **„Admin”** (`/admin`, `/en/admin`) na końcu nav; dla pozostałych brak pozycji. Motyw wyłącznie przez menu (F-5 / F-18). **Bez** slim top bara jako kanonu nawigacji.

**Zmiana względem:** F-13 slim top bar + logo w top barze. Obowiązuje rail boczny wg `docs/frontend_ux.md` / mockupu 1.

**Zmiana względem:** F-13 bez `/stats` oraz kolejność sześciu widoków. Obowiązuje siedem widoków w kolejności F-1 / `docs/frontend_ux.md`.

**Zmiana względem:** F-13 bez pozycji **„Admin”**. Obowiązuje ósma pozycja tylko przy `isAdmin`; etykieta **„Admin”** w obu językach.

F-15. Ephemeralne komunikaty sukcesu/błędu w UI (auth login/register, tracking w tym 403, katalog, summary, export, sheets w tym **`?sheets_oauth=`**, **ręczne Dodaj / Usuń interwału** z `/home` **oraz** Usuń Interval z `/summary`, **błąd odczytu `/stats`**) idą przez **Sonner** (shadcn; `Toaster` w shellu / root layout). Loading / empty list / etykiety pól oraz statyczny hint polityki hasła pozostają lokalnie w widoku — nie są toastami.

**Zmiana względem:** kanon stałego tekstu pod inputem / w panelu dla ephemeralnego feedbacku (w tym create F-8). Obowiązuje toast wg `docs/frontend_ux.md`.

F-16. Na `/` pola **hasło (login)**, **hasło (register)** i **powtórz hasło** mają przełącznik widoczności (`password` ↔ `text`); domyślnie ukryte. Komponenty: Input + Button (lub Input Group shadcn); ikony zgodne z DS. Bez zmian kontraktu API/BFF.

F-17. Brand w **railu** (po zalogowaniu): poza `/home` → nawigacja do `/home`; na `/home` brand widoczny **bez** nawigacji do innej trasy.

F-18. Menu użytkownika w **railu**: trigger = ikona użytkownika (iconify) + login/e-mail zalogowanego (z **`GET /auth/me`** przez BFF / layout — w tym `hasSheetsCredential` dla F-12 oraz `isAdmin` dla F-13 / F-24) + animowana strzałka (otwarty/zamknięty). Dropdown w kolejności: **switch motywu** (off = `dark`, on = `light`; pod switchem tekst `dark` / `light`; **bez** labela „Motyw”) → **język** (switcher `pl` / `en`, F-22) → **Klucze API** (**aktywne** — otwiera modal zarządzania) → **Połącz z Sheets** → **Wyloguj**. Semantyka Sheets / logout bez zmian — lokalizacja w railu; ta sama akcja OAuth co CTA empty `/sheets` (F-12). Motyw wyłącznie w tym menu (F-5).

**Zmiana względem:** F-18 z kolejnością bez pozycji języka (motyw → Klucze API → …). Obowiązuje język po motywie, przed Klucze API — wg `docs/frontend_ux.md`.

**Modal „Klucze API”:** trzy stany (zgodne z `docs/frontend_ux.md`; BFF → `GET`/`POST`/`DELETE /api-keys`, tylko cookie — `SPEC-KOMUNIKACJA.md` F-17):

1. **Lista (start):** własne klucze (`keyName`, `createdAt`) + **Usuń** per wiersz **albo** **„Brak kluczy API”**; nad listą **„Dodaj”** (prawo, outline/sm jak **Usuń**); stopka **„Zamknij”**. Przy limicie **3**: bez **Dodaj**, komunikat limitu.
2. **Tworzenie (po „Dodaj”):** pusty input `keyName`; stopka **„Wygeneruj klucz”** (disabled przy pustej nazwie).
3. **Po create:** lista + jednorazowy plaintext + **„Kopiuj do schowka”**; **bez** inputu / **Dodaj** / **Wygeneruj**; stopka **„Zapisz”** zamyka modal.

**Zmiana względem:** wcześniejszy opis shella z theme/logout i osobnymi buttonami Wyloguj / Połącz z Sheets w top barze. Obowiązuje menu użytkownika wg `docs/frontend_ux.md`.

**Zmiana względem:** F-18 bez wskazania źródła loginu. Obowiązuje odczyt z `GET /auth/me` (`SPEC-KOMUNIKACJA.md`).

**Zmiana względem:** F-18 z toggle motywu poza menu oraz kolejnością bez switcha. Obowiązuje switch w dropdownie (nad Klucze API) + alignment do prawej wg `docs/frontend_ux.md`.

**Zmiana względem:** F-18 „Klucze API” disabled / bez modala. Obowiązuje aktywny modal z limitem 3.

**Zmiana względem:** F-18 z formularzem nazwy + „Wygeneruj klucz” widocznymi od otwarcia oraz inputem po create. Obowiązuje trzy stany: lista (**Dodaj** / **Zamknij**) → create (input + **Wygeneruj klucz**) → reveal (plaintext + **Kopiuj** + **Zapisz** bez formularza).

F-19. Document title (`metadata.title`) dla tras `(app)` z F-1 (po zalogowaniu) — wartości z katalogu tłumaczeń wg aktywnego locale (F-22). Kanon `pl`: `/home` → `Tracking - Tracking App`; `/employers` → `Pracodawcy - Tracking App`; `/projects` → `Projekty - Tracking App`; `/summary` → `Podsumowanie - Tracking App`; `/stats` → `Statystyki - Tracking App`; `/export` → `Eksport - Tracking App`; `/sheets` → `Arkusze - Tracking App`; `/admin` → `Admin - Tracking App`. Szablon `{Widok} - Tracking App`; wyjątek `/home` jak wyżej. EN `/stats` → `Stats - Tracking App`. EN `/admin` → `Admin - Tracking App`. Trasa `/` **poza** tym wymaganiem tytułów (teksty loginu z katalogu — F-22). Norma dotyczy wyłącznie tytułu zakładki — **bez** wymogu zmiany widocznych `<h1>` ani etykiet nav poza i18n.

**Zmiana względem:** brak wymogu document title w SPEC-FRONTEND. Obowiązuje kanon z `docs/frontend_ux.md` + locale.

**Zmiana względem:** F-19 bez tytułu `/admin`. Obowiązuje `Admin - Tracking App` (PL i EN) wg `docs/frontend_ux.md`.

**Zmiana względem:** F-19 z separatorem ` = ` w szablonie i tytułach. Obowiązuje ` - ` wg `docs/frontend_ux.md`.

F-20. **Bramki sesji UI** (`/` i layout `(app)`) — ta sama polityka co `SPEC-BEZPIECZENSTWO.md` F-11 / `docs/frontend_ux.md` / `docs/auth_security.md`:

| Stan | Gate `/` | Gate `(app)` |
|------|----------|--------------|
| Brak cookies sesji | Formularz logowania | Redirect na `/` |
| Żywy access (`GET /auth/me` OK) | Redirect na `/home` (bez zbędnego refresh) | Wejście do shellu |
| Sam `tt_refresh` (lub access nieważny + refresh) | BFF odnawia (`/api/auth/refresh-redirect`); **dopiero po sukcesie** `/home` | Ta sama ścieżka odnowienia |
| Fail / martwa sesja | Clear `tt_*` (+ bounce) → login na `/` | Clear → redirect na `/` |

- **Cele redirect (v1):** sesja ważna → zawsze `/home`; nieważna → zawsze `/`. Bez zapamiętywania ścieżki powrotu.
- **Zakaz pętli** `/` ↔ `(app)` ↔ `refresh-redirect` na samym „jest cookie”. Obecność `tt_refresh` **nie** wystarcza do natychmiastowego `/home`.

**Zmiana względem:** brzmienie pozwalające (implicit) wejść do apki / `/home` po samym `has(tt_access|tt_refresh)`. Obowiązuje walidacja / odnowienie + clear przy fail.

F-21. **Pływający box interwału** na trasach `(app)` **poza** `/home` (w tym `/stats` i `/admin`): powierzchnia `position: fixed` w **prawym dolnym** rogu viewportu — info o segmencie + sterowanie trackingiem. **Brak** boxa na `/` oraz na `/home` (także w idle). Semantyka boxa **bez zmian**; wizualnie dopasowany do DS mockupu 1 (connected controls jak F-3) — **bez** unieważniania tej normy.

**Zmiana względem:** F-21 bez jawnej trasy `/stats`. Obowiązuje box także na `/stats` (trasa `(app)` poza `/home`).

F-22. **Język UI (i18n):** locale **`pl`** i **`en`**; biblioteka **`next-intl`**; pliki `apps/frontend/locale/pl.json` oraz `apps/frontend/locale/en.json`. Routing: `localePrefix: 'as-needed'` (`pl` bez prefixu; `en` → `/en/...`). Preferencja początkowa: język przeglądarki; brak bezpośredniego wsparcia → **`en`**. Persystencja: cookie next-intl; **bez** pola języka w profilu API. Switcher w menu użytkownika (F-18). Po migracji: **zakaz** hardcodu copy UI poza katalogiem (chrome, etykiety — w tym **„Łącznie”**, kontrolki paginacji Interwałów dobowych, etykiety praca·przerwy przy projekcie, etykiety `/admin` z F-24 — toasty UI, login `/`, `metadata.title`). Znane envelope `code` → klucze i18n po stronie UI; surowy message API **nie** jest kanonem tłumaczenia. **Poza tą normą:** tłumaczenie treści użytkownika (nazwy projektów/tasków, notatki, input).

**Zmiana względem:** UI „tylko PL” / i18n w „Poza zakresem” SPEC-FRONTEND. Obowiązuje PL/EN + katalog + switcher wg `docs/frontend_ux.md`.

- **Stany UI:** **otwarty** / **zminimalizowany**. Toggle minimize/expand = osobna kontrolka boxa — **nie** pause/resume.
- **Otwarty:** treść = projekt; task (opcjonalnie, gdy wybrany); typ interwału; czas **bieżącego segmentu** (jak F-3). Sterowanie 1:1 z `/home`: select Projekt/(Task) + Start / Pause / Resume / Stop; selecty Projekt i Task **mogą** stać **obok siebie**.
- **Zminimalizowany:** widoczne: nazwa projektu, typ interwału, czas segmentu; **wszystkie** buttony sterowania widoczne; `disabled` wg sesji **1:1** z `/home`.
- **Pamięć expand/collapse:** `sessionStorage`; przy braku zapisu / pierwszym wejściu: **desktop = otwarty**, **mobile = zminimalizowany**. Breakpoint = ten sam co shell / DS (Tailwind `md` w shellu).
- **API / BFF:** te same komendy co `/home`; **bez** nowych endpointów; F-2 bez zmian sensu (zero reguł domenowych w BFF).

**Zmiana względem:** norma, że tracking UI jest wyłącznie panelem na `/home` (F-3 / F-10). Obowiązuje dodatkowy box na pozostałych trasach `(app)` wg `docs/frontend_ux.md`.

F-23. Widok **`/stats`** (PL **„Statystyki”**, EN **„Stats”**): układ analityczny pełnego rdzenia, **tylko odczyt**. **PageHead**. Układ: PageHead → filtry → pięć KPI → **„Statystyki ogólne”** → **„Statystyki czasu”** → **„Charakterystyka pracy”** → **„Statystyki porównawcze”**. Zestaw filtrów treściowych + zakresu dat na KPI i sekcje 2–4: `projectId`, `employerId`, `taskId`, `type` (`work` \| `pause`), `from`, `to`; kubełki bez FK osobnymi flagami. **„Statystyki ogólne”** czyta całą historię zamkniętej pracy i stan katalogu na teraz — niezależnie od `from`/`to` i filtrów treściowych. **„Wyczyść filtry”** → bieżący miesiąc (`Europe/Warsaw`) bez filtrów treściowych. Domyślny zakres = **bieżący miesiąc** kalendarzowy w `Europe/Warsaw` (klient wysyła `from`/`to`). Strefa analityki **`Europe/Warsaw`**; klient **nie** podaje `timeZone`. Interwał wchodzi, gdy nachodzi na `[from, to]`; czas po przycięciu; interwał przez północ dzieli się na doby `Europe/Warsaw`. Tylko zamknięte sesje i interwały. Nad wykresami dokładnie pięć KPI: **„Czas pracy”** okresu; **„Klienci / projekt własny / bez pracodawcy”**; **„Mediana odcinka pracy”**; **„Dni z pracą”**; **„Praca bez taska”** (czas i udział). PageHead, filtry (w tym „Wyczyść filtry”) i KPI zostają nad sekcjami i są zawsze widoczne. Po KPI **cztery** **zwijane sekcje** (nagłówek + strzałka; ten sam rodzaj zwijania co bloki na `/home` i `/summary`): **„Statystyki ogólne”** / **„General statistics”** → **„Statystyki czasu”** / **„Time statistics”** → **„Charakterystyka pracy”** / **„Work characteristics”** → **„Statystyki porównawcze”** / **„Comparative statistics”**. Skład **„Statystyki ogólne”**: **„Pracodawca — liczba projektów”** / **„Employer — number of projects”** (słupkowy; stan katalogu na teraz; oś = pracodawca, w tym **„projekt własny”** i osobny **„bez pracodawcy”**; wartość = liczba nieusuniętych projektów katalogu, także bez zarejestrowanej pracy; tylko kubełki z ≥1 projektem; kolejność malejąco po liczbie, przy remisie nazwa kubełka) → **„Pracodawca — godziny pracy”** / **„Employer — hours worked”** (liniowy; jedna linia na pracodawcę w tych samych kubełkach; oś X = doby `Europe/Warsaw` od pierwszej zamkniętej pracy do dziś; oś Y = narastająca suma zamkniętego `work`; wszystkie serie, bez top-N) → **„Projekt — godziny pracy”** / **„Project — work hours”** (liniowy; jedna linia na projekt; ta sama oś dat i narastający zamknięty `work`; praca z taskiem i bez taska razem; wszystkie serie, bez top-N). Wykres liczby projektów pomija soft-deleted; wykresy godzin zostawiają godziny soft-deleted projektów (nazwa z DB). Na wykresach godzin tylko zamknięty `work`; pauza i otwarty odcinek sesji poza wykresem. Skład pozostałych sekcji: **Statystyki czasu** = „Podział czasu pracy” + „Przepływ czasu”; **Charakterystyka pracy** = „Kiedy pracuję” (heatmapa tygodnia albo widok jednego dnia oraz kalendarz „Regularność”) + „Kształt dnia” + „Skupienie”; **Statystyki porównawcze** = „Porównanie okresów” + „Gotowość rozliczenia”. Kolejność i treść bloków wewnątrz sekcji 2–4 bez zmian. Stan startowy: otwarta tylko **„Statystyki ogólne”**; pozostałe zwinięte. Otwarcie jednej sekcji zamyka pozostałe — naraz jedna otwarta. Stan sekcji nie jest zapisywany (`localStorage` ani inna pamięć); każde wejście na `/stats` wraca do stanu startowego. Blok „Porównanie okresów” nadal ukryty bez `from`/`to`; w sekcji „Statystyki porównawcze” zostaje wtedy „Gotowość rozliczenia”. Select pokazujący jedną sekcję zamiast zwijania oraz dwie sekcje otwarte naraz — **zakaz**. Zwijane sekcje obowiązują widok, który nie jest w całości empty. Kolejność bloków sekcji 2–4: **„Podział czasu pracy”** / **„Work time split”** (stacked bar, trzy serie `work`, ziarno lokalne, start `daily`; przy `weekly` etykieta „tydzień od … do …”) → **„Przepływ czasu”** / **„Time flow”** (treemap pracodawca → projekt → task; pole kafelka = czas `work`; udziały top-1 / top-3) → **„Kiedy pracuję”** / **„When I work”** (jedna sekcja, ta sama siatka godzin 0–23. Start = heatmapa tygodnia ISO × godzina, suma `work` zakresu, `work` na wszystkie godziny odcinka. Pod nią kalendarz dni z etykietą **„Regularność”** / **„Consistency”**, kolor = czas `work`. Klik dnia z `work` > 0 w **„Regularność”** pokazuje dwa wiersze godzin **„Praca”** / **„Przerwa”**; pusta komórka = brak trackingu; bez trzeciego wiersza **„Luka”** i bez Ribbon z `/home`. Dni bez pracy nieklikalne. Inny dzień z pracą przełącza dzień; ponowny klik tego samego dnia zostaje w widoku dnia. Przy nagłówku **„Kiedy pracuję”**, obok ikony podpowiedzi: button resetu shadcn Button `ghost`, `size="icon"`, sama ikona `carbon:reset`; nazwa PL **„Przywróć heatmapę tygodnia”** / EN **„Restore week heatmap”**. Widoczność buttonu tylko po kliku etykiety dnia z pracą w **„Regularność”**. Sama zmiana filtrów buttonu nie pokazuje. Jeśli po filtrze widok dnia zostaje — button zostaje. Powrót tylko buttonem do heatmapy tygodnia bieżących filtrów. Auto-powrót po filtrze, gdy dzień nie ma `work`: heatmapa tygodnia, button znika. **„Wyczyść filtry”** bez zmiany semantyki filtrów. **Od / Do** bez zmian. Wejście na `/stats` = heatmapa tygodnia; button ukryty; wybór dnia bez `localStorage`. Payload `GET /statistics/stats` bez zmian; wybór dnia i reset lokalne, bez ponownego odczytu. **Typ = Praca** w widoku dnia = tylko wiersz **„Praca”**. Empty przy **Typ = Przerwa** bez zmian. Podpowiedź przy nagłówku wyjaśnia heatmapę tygodnia, kalendarz, drill-down dnia i reset buttonem) → **„Kształt dnia”** / **„Day shape”** (`work` / `pause` / luka) → **„Skupienie”** / **„Focus”** (histogram odcinków `work`; nagłówek pomocniczy **„Długość odcinków pracy”** / **„Work segment length”**) → **„Porównanie okresów”** / **„Period comparison”** (ukryte przy braku `from`/`to`) → **„Gotowość rozliczenia”** / **„Settlement readiness”** (`isSynced` z DB; zakaz live Sheets). **Bez** tabel jako treści widoku i **bez** układu Fazy 41 (szereg, tydzień, trend, koła rankingów, panel kontekstu). Mix wycinka nie jest osobnym panelem. Duration **`HH:MM:SS`**. Źródło = BFF → `GET /statistics/stats`; UI nie sumuje interwałów. Drill-down dnia przełącza się lokalnie z tego payloadu. Odświeżenie przy wejściu i po zmianie filtrów; bez SSE na `/stats`. Empty: gdy są projekty w katalogu albo historia `work`, a zakres widoku jest pusty — widać **„Statystyki ogólne”**; KPI i pozostałe sekcje jak przy empty zakresu. Gdy katalog pusty i brak historii — cały widok empty, bez sekcji. Błąd odczytu: toast (F-15) + widok bez cichego blanku danych. Pływający box (F-21). i18n etykiet (F-22), w tym nowe etykiety sekcji i trzech wykresów ogólnych; nazwy projektów / tasków / pracodawców bez tłumaczenia. WCAG / responsywność jak reszta `(app)` (F-6a). **Bez** Usuń Interval i **bez** edycji / delete Tracking. Kolory serii: na **„Kształt dnia”**, **„Podział czasu pracy”**, **„Gotowość rozliczenia”** (tytuł UI **„Arkusze - synchronizacja”**), **„Pracodawca — godziny pracy”** i **„Projekt — godziny pracy”** znacznik legendy, tekst etykiety serii oraz fill słupka albo stroke linii mają ten sam kolor. **„Kształt dnia”:** Praca = teal, Przerwy = gold, Luka = rose. **„Podział czasu pracy”:** Klienci = teal, projekt własny = gold, bez pracodawcy = rose. **„Gotowość rozliczenia”:** Zsynchronizowane = teal, Oczekujące = gold, Sesje projektów bez arkusza = rose. **„Pracodawca — godziny pracy”** i **„Projekt — godziny pracy”:** hue z palety projektów (rose, gold, olive, green, teal, sky, blue, slate, pink, crimson), nie z czterech tokenów teal / sky / szarości; każda seria ma kolor z palety; liczba serii bez top-N; po 10 hue kolor może się powtórzyć, o ile sąsiednie serie w legendzie nadal się różnią. Kolor **„Projekt — godziny pracy”** stabilny dla `projectId` (ta sama paleta co gradient wiersza `/summary`); kolor **„Pracodawca — godziny pracy”** stabilny dla klucza kubełka (id pracodawcy, **„projekt własny”**, **„bez pracodawcy”**); przy kolizji tego samego hue u sąsiadów seria dostaje inny hue palety. Light i dark — te same role hue; kontrast etykiet WCAG 2.2 AA (F-6a). Źródło barw: accent teal + paleta projektów. **Zakaz** nowej palety, pickera i przebudowy `--primary` / `--chart-2` / `--muted-foreground` pod te wykresy. Payload `GET /statistics/stats` bez zmian. **„Pracodawca — liczba projektów”** i pozostałe wykresy `/stats` bez wymogu zmiany kolorów w tej normie. Zgodne z `docs/frontend_ux.md`.

**Zmiana względem:** zakaz trasy `/stats` w tym etapie (F-1 / „Nie wolno” / „Poza zakresem”). Obowiązuje F-23 wg `docs/frontend_ux.md`.

**Zmiana względem:** F-23 z tabelami okresów / mix oraz wyłącznie wykresami słupkowymi. Obowiązuje: słupki (szereg, tydzień), linia (trend), koła (rankingi i mix kontekstu), tabela sesji; hover słupka bez pasa tła.

**Zmiana względem:** F-23 blok „Przepływ czasu” jako Sankey. Obowiązuje treemap `work` pracodawca → projekt → task oraz udziały top-1 / top-3.

**Zmiana względem:** F-23 „Kiedy pracuję” i „Regularność” jako osobne bloki. Obowiązuje jedna sekcja **„Kiedy pracuję”**: heatmapa oraz kalendarz dni z etykietą **„Regularność”**, z podpowiedzią wyjaśniającą oba widoki.

**Zmiana względem:** F-23 z tabelą sesji, pełnym KPI, „szereg” / „układ tygodnia (start weekly)”, rankingami wyłącznie kołowymi i etykietą kubełka tygodnia jako klucz ISO. Obowiązuje F-23 bez tabeli sesji i bez pięciu zdjętych boxów KPI; **„Aktywność w czasie”** (start `daily`); **„Bieżący tydzień”** (Pn–Nd bieżącego tygodnia ISO, bez ziarna `weekly` zakresu); trend liniowy; ranking projektów słupkowy; rankingi pracodawców i tasków w jednym wierszu z legendą pod kołem; przy `weekly` etykieta „tydzień od … do …”.

**Zmiana względem:** F-23 Fazy 41 (5 boxów, szereg, tydzień, trend, koła, brak tabeli sesji jako główna zmiana). Obowiązuje F-23 z pięcioma KPI pełnego rdzenia i blokami „Podział czasu pracy” → „Gotowość rozliczenia” wg `docs/frontend_ux.md`.

**Zmiana względem:** F-23 nagłówek bloku **„Dla kogo”** / **„For whom”**. Obowiązuje **„Podział czasu pracy”** / **„Work time split”** wg `docs/frontend_ux.md`.

**Zmiana względem:** F-23 z blokiem **„Przełączanie projektów”** / **„Project switching”** (graf przejść od 8 zmian). Obowiązuje F-23 **bez** tego bloku.

**Zmiana względem:** F-23 z blokiem **„Skupienie”** (histogram + stosunek pauza/`work` + scatter) oraz blokiem **„Życie projektów”** / **„Project lifetime”**. Obowiązuje F-23 z **„Skupienie”** jako histogramem odcinków `work`; po nim **„Porównanie okresów”**.

**Zmiana względem:** F-23 z płaską kolejnością bloków bez grupowania. Obowiązuje F-23 ze zwijanymi sekcjami wg `docs/frontend_ux.md`.

**Zmiana względem:** F-23 „jeden zestaw filtrów na cały widok” oraz „trzy zwijane sekcje” / start **„Statystyki czasu”** / empty bez sekcji. Obowiązuje: filtry na KPI i sekcje 2–4; **„Statystyki ogólne”** niezależna od filtrów; cztery sekcje; start: otwarta **„Statystyki ogólne”**; empty wg katalogu / historii i zakresu widoku jak powyżej.

**Zmiana względem:** F-23 **„Kiedy pracuję”** bez klikalnego kalendarza i bez widoku dnia. Obowiązuje heatmapa tygodnia oraz lokalny widok jednego dnia po kliku dnia z pracą w **„Regularność”**, wg `docs/frontend_ux.md`.

**Zmiana względem:** F-23 ponowny klik wraca do tygodnia; brak osobnego przycisku powrotu. Obowiązuje F-23 z buttonem resetu i bez resetu ponownym klikiem.

**Zmiana względem:** F-23 bez normy kolorów serii tych wykresów. Obowiązuje kontrast etykiet i serii: ten sam kolor znacznika, etykiety i fill albo stroke; teal / gold / rose na trzech wykresach słupkowych; paleta projektów na dwóch wykresach godzin; light i dark; WCAG 2.2 AA.

F-24. Widok **`/admin`** (PL / EN **„Admin”**): **tylko odczyt**. **PageHead**. Dane wyłącznie z BFF → `GET /statistics/admin` (`SPEC-KOMUNIKACJA.md` F-19). Tabela wszystkich użytkowników (z adminem), od najnowszej rejestracji; bez filtrów, sortowania przez użytkownika i paginacji. Kolumny i klucze i18n PL / EN: **„Użytkownik”** / **„User”** (`email`); **„Liczba projektów”** / **„Project count”** (`projectCount`); **„Praca łącznie (h)”** / **„Total work (h)”** (klucz `colHours`; `workMs` → godziny z **1** miejscem po przecinku); **„Ostatnia aktywność”** / **„Last activity”** (klucz `colLastActivity`, między godzinami a datą rejestracji; komórka: **„sesja otwarta od {data}”** / **„session open since {date}”** gdy `openSessionStartedAt` nie jest `null`, w przeciwnym razie dzień `lastActivityAt`, w przeciwnym razie **„—”**; dzień w `Europe/Warsaw`); **„Data rejestracji”** / **„Registration date”** (dzień `registeredAt` w `Europe/Warsaw`). Stany: ładowanie, pusty, błąd (toast; bez cichego blanku). Wąski ekran: tabela czytelna (scroll kontenera albo równoważny układ). Pozycja raila tylko przy `isAdmin` (F-13). Zalogowany nie-admin, który wejdzie na `/admin` → **404**. Ukrycie menu **nie** zastępuje 404 ani autoryzacji API. UI **nie** składa tabeli z innych list ani z F-23. Pływający box: tak (F-21). Loginy bez tłumaczenia.

**Zmiana względem:** brak F-24 / brak trasy `/admin`. Obowiązuje F-24 wg `docs/frontend_ux.md`.

**Zmiana względem:** F-24 z czterema kolumnami i nagłówkiem „Liczba godzin” / „Hours”. Obowiązuje pięć kolumn i nagłówek „Praca łącznie (h)” / „Total work (h)” wg `docs/frontend_ux.md`.

## Norma implementacji

### Wzorce i decyzje

- Hooki do stanu i wywołań BFF; typy w `*.types.ts`.
- Shell: **rail** z nav do siedmiu widoków + brand (F-17) + menu użytkownika (F-18; DS mockup 1); przy `isAdmin` dodatkowo **„Admin”** (F-13 / F-24); na trasach `(app)` poza `/home` — pływający box interwału (F-21).
- PageHead / Ribbon / spine / connected controls / bar chart — wzorce z `mockups/1/` i `docs/frontend_ux.md`.
- Pływający box (F-21): montaż w shellu / layoutcie app; widoczność wg trasy; `sessionStorage` expand/collapse; te same komendy BFF co panel `/home`.
- Bramki `/` i `(app)`: wspólna definicja sesji ważnej / martwej; clear przy fail; cele `/home` vs `/` (F-20).
- Komunikat błędu aktywnej sesji mapowany z envelope API (403); znane `code` → klucze i18n (F-22).
- i18n: `next-intl` + `apps/frontend/locale/{pl,en}.json`; routing `as-needed`; switcher w F-18 (F-22).
- Układ i tokeny kolorów **zgodne** z DS w `docs/frontend_ux.md` — nie równoległy zestaw barw „na oko”; **nie** terracotta jako accent.
- Responsywność 320–2560px+ oraz WCAG 2.2 AA (F-6a) — weryfikowalne na kluczowych trasach; light i dark.
- Create / edit katalogu: Dialog z `components/ui`; bez inline create/edit na stronie; `/projects` Edytuj = ten sam modal co create (prefill metadanych); zadania istniejącego projektu = osobny Dialog „Zadania” (F-8a).
- Interwały dobowe (feed dnia): EventSource / SSE zgodnie z `SPEC-KOMUNIKACJA.md`; spine UI; collapse lokalny; bez pollingu; paginacja client-side 10/strona + clamp strony; Dodaj = Dialog + timepickery + opcjonalny select Task; Usuń = confirm jak `/sheets`.
- Ribbon: odcinki klikalne → Dialog szczegółów (dane z feedu / panelu; bez endpointu details); legenda z hintem kliknięcia.
- Statystyki dzienne: odczyt rozszerzonego agregatu day przez BFF; „Łącznie” + paski work/pause (13px); duration **`HH:MM:SS`**; collapse lokalny; refetch po SSE; metryki 2×2 na `&lt; md`.
- Interwały dobowe / Ribbon details: czas trwania **`HH:MM:SS`**; zakres zegarowy spine bez wymogu sekund.
- Statystyki na `/summary`: odczyt `GET /statistics/summary` przez BFF z filtrami treściowymi listy; stary wzorzec paska (tylko `work`); collapse lokalny; refetch przy zmianie filtrów treściowych oraz po Usuń Interval (F-4); ukrycie przy pustym agregacie w zakresie; wyróżniki (separatory + gradient) wg F-4; **bez** parity układu z F-10.
- Widok `/stats` (F-23): odczyt `GET /statistics/stats` przez BFF; filtry + default miesiąca; cztery zwijane sekcje wykresów (start: otwarta **„Statystyki ogólne”**); ziarno i zwijanie lokalne z payloadu; read-only; duration `HH:MM:SS`.
- Widok `/admin` (F-24): odczyt `GET /statistics/admin` przez BFF; tabela read-only; praca łącznie w godzinach z 1 miejscem po przecinku; ostatnia aktywność (otwarta sesja / dzień / „—”) i dzień rejestracji w `Europe/Warsaw`.
- Usuń Interval na `/summary`: ten sam endpoint co F-10; modal + toast; refresh listy — bez wymogu `DELETE /tracking`; Usuń do prawej na `&lt; md`.
- Start trackingu: opcjonalny select aktywnych tasków; resume bez wyboru taska.
- Linia kontekstu pod licznikiem (F-3): opcjonalny blok nazwy taska z `taskId` stanu panelu; bez odczytu taska z payloadu sesji.

### Wolno

- Persystować preferencję dark mode i stan raila w `localStorage` (lub równoważne).
- Persystować wybór locale w cookie next-intl (bez pola języka w profilu API) — F-22.
- Używać wspólnych komponentów shadcn w `components/ui` (w tym Dialog do create katalogu oraz Sonner / `Toaster` w layout).
- Stopniowo przenosić panele ze stanu wyjściowego do `features/*`.
- Traktować `mockups/1/` jako referencję wizualną przy implementacji DS tej legalizacji; `docs/mockups/` — podpowiedź historyczna.
- Pozostawić UI rejestracji i Google login nieaktywne w non-production (spójnie z F-9 / F-14 / decyzją production-only).

### Nie wolno

- Wołać Nest, Prisma, workera ani Google bezpośrednio z klienta przeglądarki z pominięciem BFF (wyjątek techniczny: podłączenie SSE do API przy zachowaniu auth cookie — bez reguł domenowych w kliencie).
- Implementować przejść sesji trackingu wyłącznie w React jako SSOT.
- Pomijać paginacji na `/summary` albo hardcodować nieskończoną listę bez `page`/`pageSize`.
- Hardcodować nieskończoną listę na `/sheets` bez `page`/`pageSize` (F-12 wymaga trybu paginacji z UI).
- Renderować listę `/sheets` / readouty / „Wiersze” z live Google (F-12).
- Pokazywać pustą tabelę w empty `/sheets` zamiast stanów credential / pusta lista (F-12).
- Wprowadzać drugiego zestawu fontów/kolorów poza tokenami DS bez aktualizacji `frontend_ux.md`.
- Wymagać zgodności układu z plikami w `docs/mockups/` jako SoT / bramki akceptacji.
- Wymagać unit testów komponentów jako bramki v1 (`docs/testy.md`).
- Wdrażać fioletowego gradientu AI, accentu terracotta jako obowiązującego, ani drugiego accentu konkurującego z teal mockupu 1.
- Trzymać formularz create employers/projects jako inline na stronie zamiast w modalu (F-8).
- Zmieniać wspólny komponent Dialogu w `components/ui` wyłącznie pod układ modalu „Zadania” / create `/projects` (różnice tylko klasami przekazanymi z zewnątrz — F-8a).
- Zarządzać zadaniami istniejącego projektu poza Dialogiem „Zadania” (osobna trasa, ekran lub sekcja w modalu Edytuj — F-8 / F-8a).
- Wracać do message pod inputem jako kanonu create katalogu ani ephemeralnego feedbacku sukcesu/błędu po F-8 / F-15.
- Traktować disabled submit rejestracji jako kanon produktu w production (F-9).
- Ustawiać sesję / cookies po samym sukcesie rejestracji — wymagane osobne logowanie.
- Uznawać polling za kanon feedu dnia na `/home`.
- Sumować feed dnia lokalnie zamiast odczytu `GET /statistics/day` dla bloku „Statystyki dzienne”.
- Sumować wiersze tabeli `/summary` / strony paginacji zamiast odczytu `GET /statistics/summary` dla bloku „Statystyki”.
- Wymagać `DELETE /tracking/:trackingId` do spełnienia Usuń na wierszu tabeli `/summary` (F-4 = Usuń Interval).
- Sumować lokalnie Statystyki po Usuń Interval zamiast refetch `GET /statistics/summary`.
- Traktować agregat „Statystyk” na `/summary` jako niezależny od filtrów treściowych listy (F-4 = filter-aware; paginacja bez wpływu).
- Prezentować duration Statystyk dziennych / Interwałów dobowych / Ribbon details wyłącznie jako zaokrąglone minuty zamiast `HH:MM:SS` (F-10).
- Sumować lokalnie metryki widoku `/stats` zamiast odczytu `GET /statistics/stats` (F-23).
- Liczyć wykresy **„Statystyki ogólne”** w UI z katalogu albo z listy interwałów zamiast z grup payloadu `GET /statistics/stats` (F-23).
- Rysować `/stats` ze starego payloadu rankingów jako substytutu nowego agregatu (F-23).
- Dublować na `/stats` mutacje `/summary` (Usuń Interval / edit-delete Tracking).
- Przenosić bloki daily/summary stats na `/stats` jako substytut tych powierzchni.
- Pokazywać na `/stats` select jednej sekcji zamiast zwijania albo dwie sekcje wykresów otwarte naraz (F-23).
- Zapisywać stan zwijanych sekcji `/stats` w `localStorage` albo innej pamięci (F-23).
- Wprowadzać nową paletę, picker kolorów albo przebudowywać tokeny chrome `--primary` / `--chart-2` / `--muted-foreground` pod kolory serii wykresów `/stats` z F-23.
- Oferować eksport w formatach innych niż `.xlsx` jako część v1.
- Traktować Google login jako jedyny sposób logowania w production (F-14 wymaga fallbacku formularza).
- Pokazywać CTA Google login w non-production.
- Trzymać osobne buttony **Wyloguj** i **Połącz z Sheets** poza menu użytkownika w railu jako kanon (F-18).
- Trzymać slim top bar jako kanon nawigacji zamiast raila (F-13).
- Trzymać osobny toggle motywu poza menu jako kanon (motyw wyłącznie w menu — F-5 / F-18).
- Traktować pozycję **Klucze API** jako disabled placeholder bez modala (F-18: aktywny flow wymagany).
- Pokazywać plaintext klucza poza jednorazowym podglądem po create albo omijać komunikat limitu 3.
- Pokazywać input nazwy / **„Wygeneruj klucz”** na starcie modala albo po create (obok boxa plaintext) zamiast flow **Dodaj** → create → reveal + **Zapisz** (F-18).
- Redirectować na `/home` wyłącznie na podstawie obecności `tt_refresh` / `tt_access` bez me OK lub udanego odnowienia (F-20).
- Dopuszczać pętlę redirectów `/` ↔ `(app)` ↔ refresh przy martwej sesji / fail refresh (F-20).
- Zapamiętywać ścieżkę powrotu poza `/home` jako wymóg v1 (F-20: cele proste `/home` vs `/`).
- Montować pływający box interwału na `/` lub `/home` (F-21: brak na tych trasach).
- Traktować minimize/expand boxa jako pause/resume trackingu (F-21).
- Wprowadzać nowych endpointów trackingu wyłącznie pod box (F-21 / F-2).
- Traktować UI jako „desktop-only” albo zawężać używalność poza wybranymi breakpointami w zakresie 320–2560px+ (F-6a).
- Ignorować WCAG 2.2 AA (kontrast / fokus / etykiety) w light lub dark (F-6a).
- Hardcodować copy UI poza `apps/frontend/locale/{pl,en}.json` po migracji i18n (F-22).
- Traktować surowy message z envelope API jako kanon tekstu UI zamiast mapowania znanych `code` → klucze i18n (F-22).
- Pokazywać pozycję **„Admin”** albo treść `/admin` bez `isAdmin: true` (F-13 / F-24).
- Składać tabelę `/admin` z list kont albo z `GET /statistics/stats` zamiast `GET /statistics/admin` (F-24).
- Wprowadzać filtry, paginację albo mutacje na `/admin` (F-24).
- Tłumaczyć treść użytkownika (nazwy projektów/tasków, notatki, input) albo wrzucać ją do katalogu message (F-22).
- Trzymać równoległy katalog tłumaczeń UI w api/worker albo pole języka w profilu API (F-22).

### Zatwierdzony stack (obszar)

- Next.js (App Router), React, Tailwind, shadcn/ui (w tym Sonner), iconify/react, Zod, **next-intl**.
- Fonty: Space Grotesk, Inter via `next/font` (lub równoważne).
- Palette / layout: tabela tokenów i DS mockupu 1 w `docs/frontend_ux.md` (referencja `mockups/1/`).
- SSE (EventSource) dla feedu dnia.
- Message catalog: `apps/frontend/locale/pl.json`, `apps/frontend/locale/en.json`.

## Kryteria akceptacji

- [ ] Zalogowany user nawiguje `/home` ↔ `/employers` ↔ `/projects` ↔ `/sheets` ↔ `/stats` ↔ `/summary` ↔ `/export` przez **rail** (kolejność F-1 / F-13). Przy `isAdmin` w railu jest też **„Admin”**; bez `isAdmin` pozycji brak, wejście na `/admin` → 404.
- [ ] Pause/resume resetuje widoczny licznik segmentu; `/home` ma PageHead, connected controls, Ribbon, zwijany blok „Statystyki dzienne” (Łącznie → Czas pracy → Przerwy → Udział przerw; paski projektów work/pause 13px z łącznie na końcu i praca/przerwy pod pracodawcą; ukryty przy pustej dobie; metryki z BFF/`GET /statistics/day`; refetch po SSE) oraz zwijany blok „Interwały dobowe” w układzie spine (SSE, newest-first; domyślnie zwinięty; paginacja client-side 10/strona + clamp).
- [ ] `/summary`: „Wyczyść filtry” + „Skocz do strony” (lub równoważne); zmienia stronę i `pageSize` z widocznym efektem; Usuń widoczny na zamkniętym Interval, brak na otwartym; Usuń → modal → toast; po sukcesie lista i „Statystyki” spójne; zwijany blok „Statystyki” ze **starym** paskiem (tylko `work` — bez parity F-10); etykiety „Czas pracy” / „Przerwy” / „Projekty”; stats reagują na filtry treściowe (nie na `page`/`pageSize`); separatory okresów zawsze ON; gradient OFF przy filtrze `projectId`; na `&lt; md` Usuń do prawej.
- [ ] `/export` generuje `.xlsx`; `/sheets`: PageHead Aktywne/Wszystkie; tabela z kolumną „Wiersze” (archived = „—”); empty bez credentiala vs pusta lista; zmiana `pageSize` / strony ma efekt; UI zawsze wysyła `page`+`pageSize`; po Usuń refresh z regułą pustej strony; toast `sheets_oauth`.
- [ ] Switch motywu w menu użytkownika przełącza tokeny na `html` / root (w tym accent teal light/dark); off = `dark`, on = `light`; etykieta wartości pod switchem.
- [ ] BFF nie zawiera logiki max-1-sesji ani enqueue Sheets.
- [ ] Tokeny primary / tła są zgodne z tabelą w `docs/frontend_ux.md`, nie z domyślnym szablonem shadcn „purple”.
- [ ] Na `/employers` i `/projects`: **Dodaj** otwiera/zamyka modal; create/edit tylko w Dialog; **Zapisz**; sukces (create / Edytuj / usuń): toast + pauza 0,5–0,7 s + close + refresh; błąd: toast, modal otwarty; Anuluj/×/overlay zamyka bez zapisu i resetuje formularz; `/employers` ma opcjonalne `note` (lista + dialog).
- [ ] `/projects`: **Edytuj** otwiera ten sam Dialog wypełniony (metadane); Zapisz → PATCH bez `tasks`; zamknięcie bez zapisu; **brak** sekcji zadań w modalu Edytuj; lista pokazuje `stack` / ikonę GitHub gdy obecne.
- [ ] Modal create `/projects`: opcjonalne `stack` / `githubUrl`; puste `githubUrl` nie blokuje submit; sekcja zadań startowych z przewijaniem i widoczną stopką; Enter w sekcji dodaje wiersz; pusty wiersz przy zapisie odrzucany po cichu.
- [ ] Modal create/edit `/projects`: switch „projekt własny”; select z „bez pracodawcy” na końcu; pracodawca nieobowiązkowy; etykieta „projekt własny” dla systemowego `self`.
- [ ] `/projects`: przycisk z licznikiem aktywnych zadań na wierszu otwiera Dialog „Zadania”; zapis per wiersz (`PATCH` z samym `tasks[]`); modal zostaje otwarty po zapisie; newest-first; nowy wiersz na górze; „Zapisz” tylko przy dirty; usunięcie zapisanego z potwierdzeniem toastem + soft delete.
- [ ] `/home`: opcjonalny select aktywnych tasków przy starcie (nie blokuje startu bez wyboru); resume bez UI taska; układ PageHead → timer/controls → select → Ribbon → statystyki → spine; oba bloki collapse domyślnie zwinięte.
- [ ] Linia kontekstu pod licznikiem: bez taska → `projekt · status {status}` (lub samo `status {status}`); z wybranym `taskId` → `projekt · task · status {status}`; przy running/paused nazwa taska nadal z `taskId` stanu panelu (bez odczytu z payloadu sesji).
- [ ] Ribbon: klik odcinka → Dialog (tytuł praca/przerwa; lead zakresów `HH:MM`; czas trwania **`HH:MM:SS`**; Projekt / Pracodawca / Task / Stan; Zamknij); legenda z hintem kliknięcia; Task „—” gdy brak; bez osobnego endpointu details.
- [ ] Blok „Interwały dobowe”: Dodaj → Dialog (projekt must, opcjonalny Task, data informacyjna, timepickery, podgląd czasu); walidacja blokuje `start >= end` / puste godziny; Usuń tylko zamknięty → confirm jak sheets; po sukcesie lista i stats odzwierciedlają zmianę bez lokalnego sumowania feedu; paginacja UI 10/strona z kontrolkami i clampem strony po SSE/mutacjach; czas trwania wiersza (open+closed) **`HH:MM:SS`** (zakres zegarowy spine bez wymogu sekund).
- [ ] Blok „Statystyki dzienne” nie sumuje feedu lokalnie ani nie buduje segmentów z listy; przy braku interwałów doby jest ukryty; kolejność metryk z „Łącznie”; paski work+pause z łącznie na końcu; duration metryk / etykiet per projekt **`HH:MM:SS`**; na `&lt; md` metryki 2×2 i listwa do lewej; brak wymogu parity pasków na `/summary`.
- [ ] Blok „Statystyki” na `/summary` nie sumuje listy lokalnie; przy pustym agregacie w zakresie filtrów (lub pełnej historii przy ich braku) jest ukryty; zależy od filtrów treściowych (nie od `page`/`pageSize`); pasek per projekt tylko `work` (jawny drift vs F-10); wyróżniki wg macierzy F-4.
- [ ] Typowe sukcesy/błędy paneli (auth, tracking, katalog, summary, export, sheets, ręczne Dodaj/Usuń dnia, Usuń Interval z `/summary`) idą przez toast Sonner; loading/empty pozostają lokalne.
- [ ] W production formularz rejestracji (e-mail, hasło, powtórzone hasło) jest aktywny; komunikuje politykę hasła (12–32 + klasy); po sukcesie UI na `/` bez sesji.
- [ ] Submit register z hasłem poniżej polityki nie udaje sukcesu (toast / odrzucenie); hint polityki pozostaje inline.
- [ ] Na `/` trzy pola haseł (login, register, powtórz hasło) mają działający toggle show/hide; domyślnie ukryte.
- [ ] Login UI bez nowych reguł złożoności hasła.
- [ ] W non-production rejestracja nieaktywna / niedostępna; brak CTA Google login.
- [ ] W production na `/` widoczne CTA „Zaloguj z Google” oraz formularz login/register (fallback).
- [ ] Brand w railu: poza `/home` prowadzi do `/home`; na `/home` widoczne bez nawigacji.
- [ ] Shell = rail (nie slim top bar); menu użytkownika z kolejnością: switch motywu → język → Klucze API (aktywne → modal) → Połącz z Sheets → Wyloguj; bez osobnego toggle motywu poza menu.
- [ ] i18n (F-22): `pl` bez prefixu URL, `en` z `/en`; switcher zmienia locale + cookie; copy UI z `locale/*.json` (w tym „Łącznie”, paginacja Interwałów, etykiety praca·przerwy); treść użytkownika nietłumaczona; znane envelope `code` mapowane na klucze i18n.
- [ ] Modal „Klucze API”: start = lista / „Brak kluczy API” + Dodaj + Zamknij; po Dodaj = input + Wygeneruj klucz; po create = lista + plaintext + Kopiuj + Zapisz (bez formularza); przy 3 kluczach bez Dodaj + komunikat limitu.
- [ ] Trasy `(app)` mają `metadata.title` zgodny z F-19 / `docs/frontend_ux.md` (w tym wyjątek `/home`, `/stats` oraz `/admin` → `Admin - Tracking App`).
- [ ] `/stats` (F-23): PageHead; filtry + „Wyczyść filtry”; default bieżący miesiąc `Europe/Warsaw`; pięć KPI („Czas pracy”, „Klienci / projekt własny / bez pracodawcy”, „Mediana odcinka pracy”, „Dni z pracą”, „Praca bez taska”) nad sekcjami; cztery zwijane sekcje „Statystyki ogólne” (start: otwarta; trzy wykresy: liczba projektów u pracodawcy, godziny pracodawcy, godziny projektu) → „Statystyki czasu” → „Charakterystyka pracy” → „Statystyki porównawcze” (start: zwinięte); otwarcie jednej zamyka pozostałe; brak zapisu stanu sekcji w `localStorage`; bloki sekcji 2–4 w kolejności „Podział czasu pracy” → „Przepływ czasu” → „Kiedy pracuję” (heatmapa tygodnia albo widok jednego dnia oraz kalendarz „Regularność”; klik dnia z pracą → dwa wiersze „Praca” / „Przerwa” i button resetu; reset buttonem do heatmapy tygodnia; ponowny klik tego samego dnia zostaje w widoku dnia; button tylko po kliku etykiety dnia z pracą, nie po samej zmianie filtrów; jeśli po filtrze dzień nadal ma `work` — dzień i button zostają; gdy dzień nie ma `work` — heatmapa tygodnia i button znika; dni bez pracy nieklikalne; filtry dat bez zmian; payload bez zmian) → „Kształt dnia” → „Skupienie” → „Porównanie okresów” (ukryte bez `from`/`to`; wtedy w sekcji porównawczej zostaje „Gotowość rozliczenia”) → „Gotowość rozliczenia”; heatmapa godzin odcinka; **bez** tabel jako treści i **bez** układu Fazy 41; ziarno i wybór dnia lokalne; duration `HH:MM:SS`; dane wyłącznie z BFF/`GET /statistics/stats`; UI nie liczy wykresów ogólnych z katalogu ani listy; empty zakresu przy katalogu albo historii zostawia „Statystyki ogólne”; katalog pusty i brak historii = cały widok empty bez sekcji; błąd → toast; pływający box; brak mutacji; na „Kształt dnia”, „Podział czasu pracy”, „Gotowość rozliczenia” / „Arkusze - synchronizacja”, „Pracodawca — godziny pracy” i „Projekt — godziny pracy” serie rozróżnialne (ten sam kolor znacznika, etykiety i fill albo stroke), w tym na liniach godzin.
- [ ] Gate `/`: żywy access → `/home`; sam refresh → odnowienie, dopiero po sukcesie `/home`; fail → clear + login; brak auto-`/home` na samym `tt_refresh` (F-20).
- [ ] Gate `(app)` spójny z F-20 / F-11: martwa sesja → clear → `/`; brak pętli redirectów.
- [ ] Pływający box interwału: widoczny na trasach `(app)` poza `/home`; **brak** na `/` i `/home`; prawy dolny róg; stany otwarty/zminimalizowany + toggle; timer = czas segmentu; disabled buttonów 1:1 z `/home`; `sessionStorage` + default desktop otwarty / mobile zminimalizowany (breakpoint shell / DS); semantyka F-21 nietknięta (F-21).
- [ ] Tokeny / fonty zgodne z DS mockupu 1 (teal, Space Grotesk, Inter); terracotta / Sora **nie** obowiązują jako accent / display.
- [ ] UI w pełni używalne w viewportach **320px** oraz **2560px+** (oraz typowych szerokościach pomiędzy): bez poziomego scrolla strony jako jedynego sposobu obsługi; rail/scrim i box działają w tym zakresie (F-6a).
- [ ] Spełnione kryteria **WCAG 2.2 AA** dla kontrastu, widocznego fokusu i etykiet kontrolek w light i dark (F-6a).
- [ ] `/admin` (F-24): admin widzi PageHead **„Admin”** i tabelę (Użytkownik, Liczba projektów, Praca łącznie (h) z 1 miejscem po przecinku, Ostatnia aktywność: otwarta sesja / dzień / „—”, Data rejestracji jako dzień `Europe/Warsaw`); dane z BFF/`GET /statistics/admin`; stany ładowanie / pusty / błąd; etykiety PL/EN z katalogu; nie-admin nie widzi pozycji menu i dostaje 404.

## Poza zakresem

- Osobny brand book, RBAC jako system ról; dodatkowe locale poza `pl`/`en`; tłumaczenie treści użytkownika; i18n API/worker jako SoT tekstów UI. Widok `/admin` dla jednego administratora (F-24) — **w zakresie**.
- Visual regression / Storybook jako wymóg v1.
- Edycja plików w `docs/mockups/` jako warunek zmiany układu.
- Formaty eksportu inne niż `.xlsx`; polling / WebSocket jako kanon feedu `/home`.
- Alert Dialog jako zamiennik toastów; drugi system powiadomień poza Sonner.
- Obowiązkowa kolumna / filtr Task w UI `/summary`, feedzie `/home` lub `/export`.
- Osobny ekran edit projektu poza modalem Dialog.
- Stawki / przychód, porównanie z innymi użytkownikami i warstwa sync Sheets jako treść `/stats` (F-23 = analityka z interwałów DB).
