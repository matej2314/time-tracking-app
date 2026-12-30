---
wersja: 32
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-30
---

# Dokumentacja koncepcyjna — Time Tracking App

## Cel produktu

**Time Tracking App** to prywatna aplikacja do śledzenia czasu pracy nad projektami realizowanymi na własne potrzeby albo na rzecz pracodawcy. Użytkownik identyfikuje pracę przez **nazwę projektu** oraz powiązanie ze zleceniodawcą w jednym z trzech stanów: zwykły employer z katalogu, brak pracodawcy albo **projekt własny** (systemowy `self` — bez ręcznego dodawania kategorii pod side-projecty).

Najważniejsza wartość:

- **Sesja w tle** — zamknięcie frontendu nie kończy trackingu; źródłem prawdy jest wyłącznie baza danych.
- **Jedno API** dla warstwy UI oraz przyszłego klienta MCP (narzędzia AI / IDE), bez logiki biznesowej w cienkim BFF.
- **Arkusz Google per projekt** jako efekt uboczny po zakończeniu sesji — uproszczenie rozliczeń i analityki, bez zastępowania bazy.

Stan wyjściowy repozytorium to działający monorepo (api, worker, frontend, PostgreSQL) z auth, trackingiem, CRUD oraz mockowanym adapterem Sheets. Docelowa wersja produktu domyka pełną funkcjonalność według założeń poniżej — nie „domknięcie demo”.

## Dla kogo jest system

| Segment | Potrzeba |
|---------|----------|
| **Użytkownik konta (na wspólnej instancji)** | Start/pauza/wznowienie/stop pracy nad własnymi projektami; zarządzanie własnymi projektami i pracodawcami; podgląd historii intervali i podsumowań; feed dnia na `/home`; sterowanie trackingiem także z **pływającego boxa interwału** poza `/home`; eksport `.xlsx`; zarządzanie arkuszami — w izolacji od innych kont. |
| **Administrator instancji** | Jedno konto, którego `User.login` jest dokładnie równy `ADMIN_EMAIL_ADDRESS` (porównanie rozróżnia wielkość liter). Widzi tabelę użytkowników na `/admin` (agregaty: login, liczba nieusuniętych projektów, suma godzin zamkniętego `work`, ostatnia aktywność, start otwartej sesji, data rejestracji). Bez systemu ról, bez zarządzania kontami. Gdy zmienna nieustawiona lub pusta — nikt nie jest adminem; aplikacja startuje normalnie. |
| **Warstwa UI (Next.js + BFF)** | Cienki klient HTTP do API: walidacja wejścia, proxy, licznik segmentowy (panel `/home` + pływający box poza `/home`), widoki zarządzania, podsumowania, eksportu i arkuszy; odbiór SSE feedu dnia. Chrome UI dwujęzyczny (`pl` / `en`); treść użytkownika bez i18n; API nie jest źródłem prawdy tekstów UI. |
| **Przyszły klient MCP (osobne repozytorium)** | Te same operacje trackingu i CRUD oraz odczyt kontekstu z bazy — przez API z unikalnym kluczem w nagłówku. |
| **Integracja Google Sheets** | Automatyczny arkusz przy projekcie; wiersz z wynikiem sesji po stop; aktualizacja/usuwanie wiersza po mutacji sesji; właścicielem arkuszy jest zalogowany użytkownik; credential per konto (`User.googleRefreshToken`) — przy Google login (production) z tego samego consentu, przy koncie hasłowym przez osobne „Połącz Sheets”. |

**Zmiana względem:** wcześniejsza norma „instancja jednoużytkownikowa / max **1** konto”. Obowiązuje: **wielu niezależnych użytkowników** na jednej instancji VPS; dane domenowe i credential Sheets izolowane per konto (`userId`). Brak multi-tenancy SaaS (osobne tenanty / billing). W **production** kolejne konta powstają przez rejestrację e-mail + hasło **bez limitu** liczby użytkowników; w **dev** bootstrap bez zmian (seed).

**Zmiana względem:** izolacja per `userId` bez wyjątku oraz „RBAC poza zakresem” bez doprecyzowania. Obowiązuje: izolacja zostaje dla zwykłych kont; **jawny wyjątek** — administrator instancji czyta wyłącznie agregaty z widoku `/admin` (login, liczba nieusuniętych projektów, suma `workMs`, `lastActivityAt`, `openSessionStartedAt`, data rejestracji). To **nie** jest system ról ani RBAC: jeden admin, porównanie `User.login` z `ADMIN_EMAIL_ADDRESS`.

**Zmiana względem:** wyjątek ograniczony do loginu, liczby projektów, `workMs` i daty rejestracji. Obowiązują także daty `lastActivityAt` i `openSessionStartedAt`; admin nadal nie widzi projektów, tasków ani odcinków innych kont.

## Zakres produktu (pierwsza kompletna wersja)

### Rdzeń domenowy

- Auth UI: login e-mail + hasło **oraz** (w production) Google OAuth login → sesja JWT w cookie projektowym (`tt_access` / `tt_refresh`); w production — rejestracja e-mail + hasło **bez limitu** liczby kont (bez sesji po register). Login hasłem i register pozostają pełnoprawnym fallbackiem. `GET /auth/me` zwraca dodatkowo `isAdmin: boolean` liczone po stronie API; wartość `ADMIN_EMAIL_ADDRESS` **nie** trafia do frontendu. `POST /auth/register` odrzuca adres admina tą samą odpowiedzią **409** co zajęty adres (rejestracja nie potwierdza e-maila). Przed ustawieniem zmiennej operator sprawdza, że konto o tym adresie należy do administratora albo nie istnieje.
- Tracking: `start` / `stop` / `pause` / `resume`; maksymalnie jedna aktywna sesja **per użytkownik** (kolejny start → 403 + komunikat w UI). Przy `start` opcjonalny wybór **Task** aktywnego (nie soft-deleted) z wybranego projektu; przy `resume` nowy interval `work` **dziedziczy** `taskId` z ostatniego zamkniętego `work` tej sesji (UI resume bez wyboru taska; nowy task dopiero po `stop` i kolejnym `start`).
- Czas pracy sesji = suma intervali pracy; czasy w DB w ISO-8601 UTC; UI i arkusze — formatowanie prezentacyjne.
- Encje i relacje: użytkownik, pracodawca, projekt, **task**, arkusz (sheet), tracking, tracking interval. Project → wiele Task (projekt bez tasków dozwolony); Interval → opcjonalnie jeden Task (`taskId` nullable). Soft delete taska zachowuje rekord i powiązania historii; hard delete / nullowanie `taskId` „dla porządku” — poza produktem.
- Interwały z typem **`work` | `pause`**: tabela intervali jest logiem sesji (praca–przerwa–praca…); typ zapisywany wraz z rekordem. Historia intervali (w tym powiązanie z taskiem) = SSOT w DB — brak Sheets nie degraduje historii.
- Widok podsumowania pracy (`/summary`): filtry treściowe (projekt, pracodawca, typ, dzień lub przedział dat) → zwijany blok **„Statystyki”** (agregat z API w **zakresie tych filtrów**; bez filtrów = pełna historia zamkniętych; **bez** wpływu paginacji listy; UI nie sumuje tabeli) → tabela (projekt, pracodawca, typ interwału, czas, data) z wyróżnikami wizualnymi (separatory okresów miesiąc/tydzień ISO; gradient tła per projekt — OFF przy filtrze projektu); **Usuń** pojedynczego **zamkniętego** Interval z historii (`DELETE /intervals/:intervalId` — ten sam kontrakt co z feedu `/home`: DB + Sheets update-row / delete-row). **Edycja i usuwanie całej sesji Tracking** — poza tym etapem (Faza 9). Bez obowiązkowego pola / filtra Task w UI `/summary`, feedzie `/home` ani `/export` w tej legalizacji. Blok „Statystyki” **nie** zastępuje tabeli historii ani widoku `/stats`; `/stats` **nie** zastępuje tabeli historii.
  - **Zmiana względem:** „Statystyki” = zawsze cała historia / niezależne od filtrów listy. Obowiązuje filter-aware agregat (te same filtry treściowe co lista; bez paginacji) + wyróżniki tabeli — szczegóły: `frontend_ux.md`.
- `/home`: pod selectem Projekt — opcjonalny select aktywnych tasków przy starcie; między selectem a interwałami — zwijany blok **„Statystyki dzienne”** (etykiety UI: „Czas pracy” / „Przerwy” / „Projekty”; agregat z API, nie z lokalnego sumowania feedu); poniżej — zwijany blok **„Interwały dobowe”** (live lista interwałów bieżącej doby lokalnej, wszystkie projekty, newest-first, transport **SSE**, bez pollingu; domyślnie zwinięty). Duration w Statystykach dziennych, Interwałach dobowych i szczegółach odcinka Ribbon: **`HH:MM:SS`** (prezentacja; sumy API nadal w ms). Z bloku „Interwały dobowe”: **ręczne dodanie** zamkniętej sesji pracy (Tracking + jeden zamknięty Interval `work` w bieżącej dobie lokalnej — gdy użytkownik zapomniał timera) oraz **usunięcie** interwału z listy (z konsekwencjami dla sesji / Sheets / agregatu dnia). Ręczny wpis = pełnoprawny Tracking w SSOT (DB); sync Sheets fail-soft i odświeżenie stats jak po stopie / mutacjach dnia. **Poza tym etapem:** Task w formularzu dodawania; wpisy poza bieżącą dobą lokalną. Blok statystyk nie zastępuje `/summary` ani widoku `/stats`.
  - **Zmiana względem:** duration na tych powierzchniach `/home` jako human do pełnych minut. Obowiązuje `HH:MM:SS` — szczegóły: `frontend_ux.md`.
- **Pływający box interwału** na trasach `(app)` poza `/home` (i poza `/`): użytkownik widzi stan segmentu i steruje trackingiem (Start / Pause / Resume / Stop + selecty) bez powrotu na `/home`. Szczegóły UX: `frontend_ux.md`. **Bez** boxa na `/home` (zostaje timer-first) i na `/`.
- Widok analityczny zalogowanego użytkownika (`/stats`, locale `en`: `/en/stats`): PageHead / nav PL **„Statystyki”**, EN **„Stats”**; tylko odczyt, izolacja `userId`. Odpowiada na pytania: ile czasu pracy, dla kogo, nad czym, kiedy, jak wyglądał dzień, jak długie były odcinki pracy, jak okres ma się do poprzedniego, czy zamknięte sesje są gotowe do rozliczenia w arkuszu, ile projektów jest u pracodawcy oraz jak narasta czas pracy u pracodawcy i na projekcie. KPI: **„Czas pracy”**, **„Klienci / projekt własny / bez pracodawcy”**, **„Mediana odcinka pracy”**, **„Dni z pracą”**, **„Praca bez taska”**. Po KPI wykresy są w **czterech** zwijanych sekcjach: **„Statystyki ogólne”**, **„Statystyki czasu”**, **„Charakterystyka pracy”**, **„Statystyki porównawcze”**. Użytkownik rozwija jedną z nich. Sekcja **„Statystyki ogólne”** czyta całą historię zamkniętej pracy i stan katalogu na teraz — niezależnie od `from`/`to` i filtrów treściowych widoku. Trzy wykresy tej sekcji: **„Pracodawca — liczba projektów”** (słupkowy; oś = pracodawca, w tym **„projekt własny”** i osobny **„bez pracodawcy”**; wartość = liczba nieusuniętych projektów katalogu, także bez zarejestrowanej pracy; tylko kubełki z ≥1 projektem; kolejność malejąco po liczbie, przy remisie nazwa kubełka); **„Pracodawca — godziny pracy”** (liniowy; jedna linia na pracodawcę w tych samych kubełkach; oś X = doby `Europe/Warsaw` od pierwszej zamkniętej pracy do dziś; oś Y = narastająca suma zamkniętego `work`); **„Projekt — godziny pracy”** (liniowy; jedna linia na projekt; ta sama oś dat i narastający zamknięty `work`; praca z taskiem i bez taska razem). Wszystkie serie, bez top-N. Wykres liczby projektów pomija soft-deleted; wykresy godzin zostawiają godziny soft-deleted projektów (nazwa z DB). Na wykresach godzin tylko zamknięty `work`; pauza i otwarty odcinek sesji poza wykresem. Filtry widoku nadal obowiązują KPI i sekcje 2–4. Pytania analityczne sekcji czasu, charakterystyki i porównania zostają. Bloki: Podział czasu pracy, Przepływ czasu, Kiedy pracuję (heatmapa tygodnia zakresu oraz kalendarz dni z etykietą „Regularność”; po wyborze dnia z pracą z kalendarza — rozkład godzin tego dnia: `work` i `pause`), Kształt dnia, Skupienie (histogram długości odcinków `work`), Porównanie okresów, Gotowość rozliczenia. Pytanie „jak wyglądał dzień” obejmuje sumy **„Kształt dnia”** oraz wybrany dzień z kalendarza na siatce godzin, bez taśmy doby z `/home`. Powrót z wybranego dnia do wzorca tygodnia jest buttonem resetu przy **„Kiedy pracuję”**. Źródło = gotowy agregat `GET /statistics/stats` (PostgreSQL, moduł `statistics`); UI **nie** sumuje surowych interwałów ani katalogu. Sheets i Google **nie** są źródłem odczytu. Tylko odczyt (bez Usuń Interval i bez mutacji Tracking). `/summary` zostaje historią interwałów. Nie kopiuje bloków „Statystyki dzienne” (`/home`) ani „Statystyki” (`/summary`) — te bloki zostają. Szczegóły UX: `frontend_ux.md`; kontrakt: `dokumentacja_komunikacji.md`.
  - **Zmiana względem:** pełny widok `/stats` poza tym etapem (wykresy / filtry historii). Obowiązuje widok `/stats` w zakresie produktu wg decyzji powyżej.
  - **Zmiana względem:** `/stats` z tabelami i pełnym rzędem KPI. Obowiązuje analityka bez tabel jako treści widoku i bez zdjętych boxów KPI. Historia sesji zostaje na `/summary`.
  - **Zmiana względem:** `/stats` Fazy 41 (pozostałe KPI, wykresy, heatmapa, rankingi). Obowiązuje analityka pełnego rdzenia: pięć KPI i bloki od „Podział czasu pracy” do „Gotowość rozliczenia”. `/summary` nie jest zastępowane.
  - **Zmiana względem:** nagłówek bloku „Dla kogo”. Obowiązuje **„Podział czasu pracy”**.
  - **Zmiana względem:** „Kiedy pracuję” i „Regularność” jako osobne bloki `/stats`. Obowiązuje jedna sekcja „Kiedy pracuję” z heatmapą i kalendarzem dni „Regularność”.
  - **Zmiana względem:** **„Kiedy pracuję”** bez drill-downu dnia. Obowiązuje wzorzec tygodnia zakresu oraz, po wyborze dnia z **„Regularność”**, rozkład godzin tego dnia. Źródło nadal `GET /statistics/stats`; UI nie sumuje interwałów.
  - **Zmiana względem:** drill-down dnia bez buttonu resetu. Obowiązuje wybór dnia z **„Regularność”** oraz reset do heatmapy tygodnia bieżących filtrów. Źródło nadal `GET /statistics/stats`.
  - **Zmiana względem:** widok z blokami zawsze rozwiniętymi jeden pod drugim. Obowiązuje grupowanie w zwijane sekcje; wejście pokazuje filtry i KPI.
  - **Zmiana względem:** grupowanie w trzy zwijane sekcje i start **„Statystyki czasu”**. Obowiązuje **cztery** sekcje; pierwsza **„Statystyki ogólne”**; wejście pokazuje filtry, KPI i otwartą **„Statystyki ogólne”**; pozostałe sekcje zwinięte. Sekcja ogólna niezależna od zakresu miesiąca i filtrów treściowych. Zakres produktu i tylko odczyt na `/stats` bez zmian.
- Widok administratora instancji (`/admin`, locale `en`: `/en/admin`): tabela wszystkich użytkowników (z adminem), od najnowszej rejestracji; tylko odczyt, bez filtrów i paginacji. Kolumny: użytkownik (= `login`), liczba projektów (nieusunięte), praca łącznie, nagłówek **„Praca łącznie (h)”** / **„Total work (h)”** (suma zamkniętych interwałów `work` z całej historii, także z usuniętych projektów; API w ms, UI w godzinach z 1 miejscem po przecinku), ostatnia aktywność, nagłówek **„Ostatnia aktywność”** / **„Last activity”** (gdy jest niezatrzymana sesja, w pracy lub na pauzie: „sesja otwarta od {data}” / „session open since {date}” wg `openSessionStartedAt`; w przeciwnym razie dzień `lastActivityAt`, czyli końca najpóźniejszego zamkniętego odcinka `work` z całej historii, także z usuniętych projektów; w przeciwnym razie „—”; dzień w `Europe/Warsaw`), data rejestracji (`createdAt`, dzień w `Europe/Warsaw`). Źródło: `GET /statistics/admin` (sesja wyłącznie z cookie). Pozycja menu **„Admin”** w obu językach tylko gdy `isAdmin`; dla pozostałych brak pozycji, wejście na trasę → 404. `GET /statistics/day`, `/summary` i `/stats` bez zmian. Szczegóły UX: `frontend_ux.md`; kontrakt: `dokumentacja_komunikacji.md`.
  - **Zmiana względem:** brak widoku przekrojowego użytkowników i zakaz wglądu w dane innych kont bez wyjątku. Obowiązuje widok `/admin` wyłącznie dla administratora instancji, z agregatami powyżej.
  - **Zmiana względem:** cztery kolumny z nagłówkiem „Liczba godzin”. Obowiązuje pięć kolumn z „Ostatnią aktywnością” i nagłówkiem „Praca łącznie (h)”; sposób liczenia `workMs` bez zmian.
- Widok `/export`: ręczne generowanie pliku **`.xlsx` on-demand** z filtrami łączonymi (projekt / pracodawca / zakres dat) — fallback względem syncu Sheets.
- Widok `/sheets`: lista arkuszy ze statusem `active` / `archived`; delete wg semantyki statusu (patrz Sheets).
- Obowiązkowa zmiana layoutu aplikacji względem stanu wyjściowego UI.
- CRUD projektów i pracodawców (pracodawca: opcjonalna notatka `note`); **create i edycja** projektu w modalu na `/projects` (pełna parzystość pól, w tym lista tasków); arkusz tworzony przy dodaniu projektu. Zmiana **nazwy** projektu przy Sheet `active` → asynchroniczna aktualizacja **tytułu** Spreadsheet Google (fail-soft); **bez** automatycznego przepisywania nazwy projektu w już zapisanych wierszach arkusza. Delete projektu **archiwizuje** Sheet (`archived`, orphan) oraz soft-delete’uje taski projektu; Spreadsheet Google **zostaje** jako archiwum — bez enqueue `sheets.delete-spreadsheet`; intervale i `taskId` na nich zostają.
- **Zmiana względem:** „CRUD projektów bez ekranu edit / bez Task” oraz „arkusz usuwany przy usunięciu projektu”. Obowiązuje: Task + edycja w modalu; archive Sheet przy delete projektu; tytuł arkusza śledzi nazwę projektu.
- **Zmiana względem:** edycja nazwy projektu bez efektu w Google. Obowiązuje job tytułu; rewrite komórek wierszy — poza tym zakresem v1 (świadome odłożenie).

### Integracje i jakość w zakresie

- **Prawdziwy Google Sheets + OAuth Sheets** — port/adapter; synchronizacja po stop obejmuje wyłącznie segmenty / wynik pracy (nie pauzy jako osobne wiersze rozliczeniowe, o ile kontrakt syncu tego nie wymaga inaczej w detalach technicznych); wiersz sesji zawiera m.in. **nazwę taska** (gdy sesja ma task; soft-deleted → nadal nazwa z DB; brak taska → pusta komórka); po edycji/usunięciu sesji — update/delete wiersza po ukrytym `Tracking.id`. Credential: konta Google-login (production) — scope Sheets przy loginie; konta hasłowe — istniejący Connect Sheets (`/integrations/sheets/*`). Bez automatycznej migracji nagłówków w już utworzonych Spreadsheet.
- **API gotowe pod MCP** — kontrakt HTTP używalny przez zewnętrzny klient z kluczem w nagłówku; implementacja modułu MCP **nie** jest częścią tego repozytorium.
- **Testy E2E** jako element poprzeczki jakości produktu.
- Utrzymanie monorepo (pnpm workspaces, bez turbo): procesy **api**, **worker**, **frontend**; wspólne typy/logika w `packages/` bez Zod i class-validator.
- Docker per proces: slim obrazy prod (`Dockerfile`) vs stack deweloperski (`Dockerfile.dev` + hot-reload); compose split (dev ze seedem / prod bez seedu); skrypty `dev:stack:*`.

### Założenia jakości / DX przy dojściu do kompletnego produktu

Bez osobnych „feature’ów produktowych”, ale jako oczekiwany stan kodu:

- wydzielony moduł logowania (zamiast luźnego pliku loggera w api),
- ConfigModule w api,
- na froncie: grupowanie stanu, logika w hookach, typy w `*.types.ts` (współdzielone w shared procesu),
- przegląd delete / powiązań sheet–project (archive vs delete z `/sheets`), guardy z `APP_GUARD`, poprawny refresh sesji, wspólny obiekt błędu.

## Poza zakresem (świadomie później lub poza tym repo)

| Temat | Status |
|-------|--------|
| Dashboard Grafana | Później (pino + `/metrics` pozostają w zakresie observability bazowej) |
| Deploy tej aplikacji przez istniejący pipeline Jenkins na VPS | Później (pipeline istnieje; dopięcie poza pierwszą kompletną wersją w tym dokumencie) |
| Implementacja serwera / modułu MCP | Osobne repozytorium |
| Multi-tenancy SaaS (osobne tenanty / billing); RBAC jako system ról | Poza produktem (multi-user na jednej instancji — w zakresie). **Wyjątek:** jeden administrator instancji i widok `/admin` z agregatami — w zakresie; bez ról, wielu adminów i zarządzania użytkownikami |
| Google Sheets jako źródło prawdy | Poza produktem |
| Eksport w formatach innych niż `.xlsx` | Poza pierwszą kompletną wersją |
| Polling / WebSocket jako kanon feedu `/home` | Poza produktem (kanon = SSE) |
| Stawki / przychód, porównanie z innymi użytkownikami, aktywność z `githubUrl`, treść komórek Google | Poza widokiem `/stats` (analityka z interwałów DB; pasek `isSynced` z DB **wchodzi** do `/stats` i **nie** jest warstwą live Sheets; bloki `/home` i `/summary` bez zmian kontraktu) |
| Tłumaczenie treści użytkownika / i18n API jako SoT tekstów UI | Poza produktem — tylko chrome aplikacji PL/EN (`frontend_ux.md`) |

## Główne założenia

1. **Baza danych = jedyne źródło prawdy** — Sheets i UI są konsumentami / adapterami.
2. **Trzy procesy aplikacyjne** — api (HTTP + komendy trackingu i CRUD + SSE + export), worker (async: create arkusza, sync/update/delete wierszy, delete spreadsheet ze ścieżki `/sheets`, retry), frontend (BFF → api; bez reguł biznesowych poza podstawową walidacją).
3. **Tracking w tle** — lifecycle sesji nie zależy od otwartego UI.
4. **Jeden timer w UI** — przy pauzie reset i odliczanie pauzy; przy resume reset i odliczanie **bieżącego segmentu pracy**, nie sumy sesji (suma zostaje regułą domenową / DB / sync). Ta sama semantyka segmentu na `/home` i w pływającym boxie poza `/home`.
5. **Credential Sheets vs sesja UI** — cookies `tt_*` nigdy nie niosą tokena Sheets; konta hasłowe łączą Sheets osobnym OAuth (`/integrations/sheets/*`); konta Google-login (production) dostają credential w tym samym consentcie co login. Właścicielem arkuszy jest użytkownik aplikacji.
6. **Fail-soft na efekcie ubocznym Sheets** — niepowodzenie syncu / update / delete wiersza nie unieważnia zatrzymanej ani zmutowanej sesji w DB; dostarczenie jest asynchroniczne (kolejka + odzyskiwanie gdzie dotyczy).

## Słownik skrótowy

| Pojęcie | Znaczenie |
|---------|-----------|
| Tracking | Sesja pracy nad jednym projektem (od start do stop) |
| Interval | Odcinek `work` lub `pause` w ramach trackingu; `work` może mieć opcjonalny `taskId` |
| Task | Zadanie w projekcie; opcjonalne przy starcie `work`; soft delete zachowuje historię |
| Employer | Zwykły zleceniodawca (CRUD) albo systemowy `self` (etykieta „projekt własny”); projekt może też nie mieć pracodawcy; zwykły rekord — opcjonalne `note` (nullable; brak ≠ błąd) |
| Sheet | Metadane arkusza Google; status `active` albo `archived` |
| BFF | Cienka warstwa Next.js proxy/walidacja przed API |
| MCP | Zewnętrzny klient AI/IDE korzystający z API |
| SSE | Server-Sent Events — transport feedu dnia na `/home` |

Szczegóły pojęć: `dictionary.md`. Struktura systemu: `architektura.md`. Auth: `auth_security.md`. Sheets: `sheets_integracja.md`. UI: `frontend_ux.md`. Spis: `README.md`.

## Kryteria sukcesu pierwszej kompletnej wersji

- Użytkownik prowadzi sesję start → pause → resume → stop; w DB powstaje ciąg intervali `work`/`pause`; UI pokazuje licznik segmentowy zgodnie z regułami (panel `/home` oraz pływający box poza `/home`).
- Po stop wiersz trafia do prawdziwego arkusza Google projektu (OAuth Sheets działa end-to-end); po edycji/usunięciu sesji z `/summary` wiersz w Sheets jest aktualizowany / usuwany (po ukrytym `Tracking.id`).
- Widok podsumowania filtruje historię po projekcie, pracodawcy, typie interwału i dacie; użytkownik **usuwa** zamknięty Interval z tabeli (modal + toast; refresh listy i refetch „Statystyk”); zwijany blok „Statystyki” pokazuje agregat z API w zakresie filtrów treściowych (pełna historia przy ich braku; bez sumowania tabeli / bez wpływu paginacji); tabela z wyróżnikami okresów / projektu. Edycja/delete całej sesji Tracking — poza tym etapem (Faza 9). Blok „Statystyki” nie zastępuje tabeli historii ani `/stats`.
- Widok `/stats` jest w menu między Sheets a Summary; użytkownik filtruje zakres (domyślnie bieżący miesiąc w `Europe/Warsaw`) i treść; dane z agregatu API `GET /statistics/stats`; UI nie liczy metryk z listy interwałów ani z katalogu; widok tylko do odczytu. Wejście pokazuje filtry, KPI i otwartą sekcję **„Statystyki ogólne”**; sekcje **„Statystyki czasu”**, **„Charakterystyka pracy”** i **„Statystyki porównawcze”** są zwinięte. Użytkownik rozwija jedną z czterech sekcji. **„Statystyki ogólne”** pokazuje trzy wykresy: liczbę projektów u pracodawcy oraz narastający czas pracy u pracodawcy i na projekcie — niezależnie od zakresu miesiąca. Bez listy interwałów użytkownik widzi podział pracodawców, przepływ do tasków, rytm, kształt dnia, porównanie okresu (gdy zakres ma daty) i gotowość rozliczenia z DB. Gdy są projekty w katalogu albo historia `work`, a zakres widoku jest pusty, widać **„Statystyki ogólne”**; KPI i pozostałe sekcje jak przy empty zakresu. Gdy katalog pusty i brak historii, cały widok jest empty, bez sekcji. Historia zostaje na `/summary`.
- Na `/home` przy ≥1 interwale doby — zwijany blok „Statystyki dzienne” z gotowym agregatem API (bez lokalnego sumowania feedu); pod nim zwijany blok „Interwały dobowe” z live listą (wszystkie projekty, newest-first, SSE); duration w stats / interwałach / Ribbon details jako **`HH:MM:SS`**; użytkownik może **dodać** zamknięty czas pracy bieżącej doby i **usunąć** interwał z listy — Sheets i agregat dnia zachowują się jak dla sesji z timera; brak regresji Usuń na `/home` względem Usuń na `/summary`.
- `/export` generuje `.xlsx` on-demand z filtrami; `/sheets` pokazuje statusy i pozwala usunąć arkusz wg semantyki `active`/`archived`.
- Delete projektu archiwizuje Sheet (`archived`) bez usuwania Spreadsheet w Google.
- API pozwala wykonać tracking i CRUD w sposób używalny dla przyszłego klienta MCP (klucz w nagłówku).
- Zamknięcie przeglądarki nie kończy aktywnej sesji; drugi start przy aktywnej sesji kończy się 403.
- Administrator instancji (gdy `ADMIN_EMAIL_ADDRESS` ustawione i `User.login` dokładnie zgodny) widzi `/admin` z tabelą użytkowników; pozostali nie mają pozycji menu i przy wejściu na trasę dostają 404; API `GET /statistics/admin` bez sesji cookie albo z Bearer → 401, zalogowany nie-admin → 403. `GET /auth/me` niesie `isAdmin`; rejestracja adresu admina → 409.
- Suite obejmuje m.in. typy, lint, unit, integrację API oraz E2E na krytycznej ścieżce.
