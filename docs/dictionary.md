---
wersja: 33
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-30
---

# Słownik — Time Tracking App

Pojęcia używane w docs i w kodzie. Koncepcja produktu: `dokumentacja_koncepcyjna.md`. Identyfikatory typowane: `brand_types.md`.

## Domenowe

| Pojęcie | Znaczenie |
|---------|-----------|
| **Użytkownik (User)** | Konto na współdzielonej instancji; model pod auth. Ma własne dane domenowe (employer, project, task, tracking, sheet, **ApiKey**) izolowane per `userId`. Wielu użytkowników na jednej instancji — bez multi-tenancy SaaS. |
| **ApiKey (klucz API)** | Sekret machine/MCP należący do użytkownika: rekord `ApiKeys` (`keyId`, `keyName`, `keyHash`, `userId`, `createdAt`). Plaintext w nagłówku Bearer; w DB **tylko** hash — `keyHash` = materiał weryfikacji (`salt`+digest), **bez** metadanych polityki hashowania (np. `$scrypt$`, `ln`/`r`/`p`). Max **3** klucze na `userId`; `keyName` wymagany i **globalnie unikalny**. Plaintext ujawniany **jednorazowo** przy create; list bez sekretów. CRUD tylko przy sesji cookie. |
| **googleRefreshToken** | Pole na User: **zaszyfrowany** (odwracalnie) refresh token OAuth Google Sheets; nullable do podłączenia OAuth. **Nie** jest hashem hasła (`passwordHash`) ani loginem Google do UI. |
| **Sesja (auth)** | Stan runtime zalogowania (JWT / cookie). Istnieje, gdy użytkownik jest zalogowany — **nie** mylić z trackingiem. |
| **Tracking / sesja trackingu** | Encja sesji pracy nad jednym projektem: od `start` do `stop`, z ciągami intervali `work` / `pause`. Powstaje też przy **ręcznym dodaniu** zamkniętej sesji (`POST /tracking/manual`) — nadal pełnoprawny Tracking w SSOT, nie „osierocony” Interval poza sesją. |
| **Ręczne dodanie sesji** | Utworzenie zatrzymanego Tracking + jednego zamkniętego Interval `work` z podanymi czasami oraz granicami doby lokalnej klienta (`from` / `to`) z `/home` — omija lifecycle start→stop; opcjonalne `taskId` (jak przy `start`); ten sam sync Sheets (`sync-row`) co po `stop`. |
| **Task** | Zadanie w ramach projektu: `taskId`, `taskName` (wymagane), `taskDescription` (opcjonalne, nullable). Project → wiele Task; Interval `work` może wskazywać opcjonalnie jeden Task (`taskId` **nullable**). Soft delete (np. `deletedAt`): rekord zostaje w DB; soft-deleted **nie** pojawia się w selectcie przy `start`; powiązane intervale **zachowują** `taskId` (historia w DB). Projekt **bez** tasków jest dozwolony. Scope: przez Project (właściciel = `userId` projektu). |
| **Interval** | Trwały rekord w DB: odcinek `work` albo `pause` w ramach jednego trackingu. Log sesji (praca–przerwa–praca…). Przy `work` opcjonalne `taskId` (nullable) → Task projektu. Soft delete taska / delete projektu **nie** nulluje `taskId` „dla porządku”. Usunięcie = `DELETE /intervals/:intervalId` wyłącznie dla **zamkniętego** Interval (`endedAt` ustawione); otwarty → odrzucenie. Powierzchnie UI: feed `/home` **oraz** tabela `/summary` (ten sam endpoint). Na taśmie Ribbon klik odcinka → Dialog szczegółów (dane z feedu / listy + panel trackingu; **bez** nowej encji ani endpointu details). Nie mylić z delete całej sesji Tracking (`DELETE /tracking/:trackingId`, Faza 9) ani z **Segmentem** (licznik UI). |
| **Segment** | Bieżący odcinek licznika **w UI** (praca lub pauza). Resetuje się przy pause/resume; **nie** jest osobną encją DB. **Nie** mylić z Dialogiem szczegółów odcinka na Ribbon (to prezentacja Interval / aktywnego odcinka, nie Segment). |
| **Pływający box interwału** | Powierzchnia UI na trasach `(app)` **poza** `/home`: info o segmencie (projekt, typ interwału, czas segmentu; w stanie otwartym także opcjonalny task) + sterowanie trackingiem (selecty + Start / Pause / Resume / Stop). Stany UI: **otwarty** / **zminimalizowany** (`sessionStorage`; default desktop otwarty, mobile zminimalizowany). Pozycja: prawy dolny róg viewportu. **Brak** na `/` i `/home`. Ten sam lifecycle API co panel na `/home` — inna powierzchnia. |
| **IntervalType** | `'work' \| 'pause'` — typ intervala (i prezentacji segmentu). |
| **Employer (pracodawca / zleceniodawca)** | Encja opisująca, **dla kogo** idzie projekt. Dwa rodzaje: (1) **zwykły rekord** — CRUD użytkownika przez `/employers`; (2) **systemowy `self`** — jeden rekord per `userId`, tworzony przez system (np. lazy przy pierwszym create z flagą `self`); użytkownik **nie** tworzy / nie usuwa / nie edytuje go przez CRUD. W UI i Sheets systemowy `self` ma stałą etykietę **„projekt własny”**. Zwykły rekord ma opcjonalne pole **`note`** (nullable string — krótka notatka; brak wartości ≠ błąd; UI/API nie wymagają wypełnienia). **Zmiana względem:** „`self` = zwykły rekord CRUD / konwencja nazwy”. **Zmiana względem:** Employer bez pola notatki. |
| **Project** | Projekt pracy; należy do użytkownika. Powiązanie z employerem jest **opcjonalne** (`employerId` nullable): zwykły employer, brak pracodawcy (`null`) albo FK do systemowego `self` (projekt własny). Project → wiele Task (opcjonalnie zero). Gdy Sheet `active` — arkusz 1:1. Opcjonalne atrybuty katalogowe: **`stack`** (tekst) oraz **`githubUrl`** (URL repozytorium; puste = brak). Bez osobnej encji „repo” i bez wymogu domeny `github.com`. Delete projektu soft-delete’uje taski (nie hard cascade kasujący historię powiązań intervali). |
| **Sheet** | Metadane arkusza Google w DB (nie treść Spreadsheet API). Status: **`active`** (powiązany projekt istnieje) albo **`archived`** (orphan po delete projektu — Spreadsheet Google zostaje). |
| **Spreadsheet Google** | Zasób zewnętrzny za portem; lifecycle usuwania tylko ze ścieżki zarządzania arkuszami (`/sheets`), nie przy delete projektu. |
| **Aktywna sesja trackingu** | Tracking bez `stoppedAt` (otwarty). Co najwyżej jedna na użytkownika; kolejny `start` → 403. |
| **Czas pracy sesji** | Suma zamkniętych (i domkniętego przy stop) intervali typu `work`; pauzy nie wchodzą do sumy rozliczeniowej. |
| **isSynced** | Flaga na trackingu po stop: czy wynik sesji został dostarczony do Sheets. `false` → kolejka / sweeper. |
| **Feed dnia / Interwały dobowe** | Lista interwałów **bieżącej doby lokalnej** na `/home` (wszystkie projekty); kolejność: najnowszy zakończony na górze; UI: zwijany blok **„Interwały dobowe”** (domyślnie zwinięty); transport SSE; payload z opcjonalnym `taskId` / `taskName`. Czas trwania wiersza (otwarty/zamknięty): **`HH:MM:SS`**; zakres zegarowy spine (`HH:MM–…`) bez obowiązku sekund. Ribbon („Przebieg dnia”) wizualizuje te same odcinki — klik → Dialog szczegółów (czas trwania odcinka **`HH:MM:SS`**). Na `/home`: **paginacja client-side** pełnej listy (10 / strona; kontrolki pod listą; clamp strony po zmianie listy) — **bez** zmiany semantyki SSE / API feedu. |
| **Statystyki dzienne** | Zwijany blok na `/home` (między selectem a „Interwały dobowe”): gotowy agregat bieżącej doby lokalnej z API (`GET /statistics/day`), liczący tylko czas w granicach doby (odcinek przez północ jest przycinany, więc sumy mogą obejmować odcinek, którego nie ma w „Interwałach dobowych”; **Zmiana względem:** pełna długość odcinka); metryki: **„Łącznie”** (`work`+`pause` z agregatu) → **„Czas pracy”** → **„Przerwy”** → **„Udział przerw”**; mobile (`&lt; md`) metryki w siatce **2×2**; **„Projekty”** — pasek work+pause (jak Ribbon), **łącznie** na końcu paska, praca/przerwy pod nazwą pracodawcy. Prezentacja duration (metryki + etykiety per projekt / „Łącznie”): **`HH:MM:SS`** (`floor` ms→s); sumy API nadal w ms. **Nie** zastępuje bloku **„Statystyki”** na `/summary` ani widoku **`/stats`**. |
| **Statystyki** | Zwijany blok na `/summary` (pod filtrami, nad tabelą): gotowy agregat z API (`GET /statistics/summary`) — przy braku filtrów treściowych = **pełna** historia zamkniętych interwałów; przy filtrach (`projectId` / `employerId` / `type` / `from` / `to`) = wszystkie pasujące zamknięte interwały (**nie** strona tabeli); `page`/`pageSize` bez wpływu. Etykiety **„Czas pracy”** / **„Przerwy”** / **„Projekty”** (per projekt nadal tylko `work` na pasku — **bez** cech „Łącznie” / segmentów / wiersza praca·przerwy ze Statystyk dziennych w tym etapie). **Nie** mylić ze **Statystykami dziennymi** ani z widokiem **`/stats`**. |
| **`/stats` / Statystyki (widok)** | Trasa zalogowanego użytkownika (PL **„Statystyki”**, EN **„Stats”**): widok analityczny pełnego rdzenia w izolacji konta. KPI: **„Czas pracy”**, **„Klienci / projekt własny / bez pracodawcy”**, **„Mediana odcinka pracy”**, **„Dni z pracą”**, **„Praca bez taska”**. Wykresy w **czterech** zwijanych sekcjach (PL / EN): **„Statystyki ogólne”** / **„General statistics”** (trzy wykresy: **„Pracodawca — liczba projektów”** / **„Employer — number of projects”**, **„Pracodawca — godziny pracy”** / **„Employer — hours worked”**, **„Projekt — godziny pracy”** / **„Project — work hours”**; cała historia zamkniętej pracy i katalog, niezależnie od filtrów widoku), **„Statystyki czasu”** / **„Time statistics”** (Podział czasu pracy, Przepływ czasu), **„Charakterystyka pracy”** / **„Work characteristics”** (Kiedy pracuję — heatmapa tygodnia albo widok jednego dnia; kalendarz dni „Regularność”, dni z pracą klikalne; po wyborze dnia button resetu przywraca heatmapę tygodnia; powrót nie jest ponownym klikiem tego samego dnia; **nie** mylić z Ribbon **„Przebieg dnia”** na `/home` — Kształt dnia, Skupienie jako histogram długości odcinków `work`), **„Statystyki porównawcze”** / **„Comparative statistics”** (Porównanie okresów, Gotowość rozliczenia). To grupowanie widoku `/stats`, **nie** zwijane bloki „Statystyki dzienne” na `/home` ani „Statystyki” na `/summary`. Źródło = `GET /statistics/stats`. Semantyka KPI i odczytu bez zmian; sekcja ogólna niezależna od zakresu miesiąca. Domyślny zakres widoku = **bieżący miesiąc** kalendarzowy w `Europe/Warsaw`. Tylko odczyt. **Nie** zastępuje bloku „Statystyki dzienne” na `/home` ani bloku „Statystyki” na `/summary`. Hasła „Statystyki dzienne” i „Statystyki” (`/home` / `/summary`) bez zmian etykiet „Łącznie” / „Czas pracy” / „Przerwy”. **Nie** mylić z rankingami Fazy 41 jako kanonem. |
| **Statystyki ogólne** | Pierwsza zwijana sekcja widoku `/stats` (PL **„Statystyki ogólne”**, EN **„General statistics”**). Trzy wykresy z `GET /statistics/stats`; **nie** jest blokiem `/home` ani `/summary`. |
| **Pracodawca — liczba projektów** | Wykres słupkowy w **„Statystyki ogólne”** (EN **„Employer — number of projects”**): liczba nieusuniętych projektów katalogu per kubełek pracodawcy, w tym **„projekt własny”** i osobny **„bez pracodawcy”**. |
| **Pracodawca — godziny pracy** | Wykres liniowy w **„Statystyki ogólne”** (EN **„Employer — hours worked”**): narastająca suma zamkniętego `work` per pracodawca na dobach `Europe/Warsaw`. |
| **Projekt — godziny pracy** | Wykres liniowy w **„Statystyki ogólne”** (EN **„Project — work hours”**): narastająca suma zamkniętego `work` per projekt; praca z taskiem i bez taska razem. |
| **Wyróżniki tabeli `/summary`** | Separatory okresów (miesiąc / tydzień ISO + etykieta; zawsze ON) oraz lekki gradient tła wiersza L→P per `projectId` (OFF gdy aktywny filtr projektu). Szczegóły: `frontend_ux.md`. |
| **Eksport `.xlsx`** | Ręczne, on-demand generowanie pliku z DB (filtry łączone); **nie** jest automatycznym syncem Sheets. |

## Techniczne / integracje

| Pojęcie | Znaczenie |
|---------|-----------|
| **SSOT** | Jedyna prawda stanu: PostgreSQL. Sheets i UI są konsumentami. Historia intervali (w tym powiązanie z taskiem) jest SSOT w DB — brak Google Sheets nie degraduje historii. |
| **BFF** | Cienkie route’y Next.js (`app/api`): Zod + proxy do API; bez reguł domenowych. |
| **API** | Proces Nest HTTP — auth, tracking, CRUD, statistics (agregaty), health, metrics, export, SSE, zarządzanie arkuszami; klientami są BFF i przyszły MCP. |
| **Worker** | Proces Nest konsumujący joby pg-boss (Sheets create / sync / update / delete wiersza / delete spreadsheet) + sweeper. |
| **pg-boss** | Kolejka jobów w PostgreSQL między api a workerem. |
| **SheetsPort** | Port (kontrakt) operacji na arkuszach w `packages/shared`; adapter Google (lub mock) w workerze. |
| **Job Sheets — sync** | Po `stop` **albo** ręcznym create zamkniętej sesji: zapis wyniku sesji (efekt pracy) do arkusza projektu; payload z `trackingId`; wiersz m.in. z **nazwą taska** sesji (nie ID), gdy task obecny. |
| **Job Sheets — create** | Po utworzeniu projektu: utworzenie arkusza Google + zapis metadanych Sheet (`active`); szablon nagłówków obejmuje kolumnę Task; tytuł Spreadsheet = nazwa projektu. |
| **Job Sheets — update-spreadsheet-title** | Po `PATCH` projektu ze zmianą nazwy (Sheet `active`): ustawienie **tytułu** Spreadsheet Google na bieżącą nazwę z DB. **Nie** przepisuje komórek nazwy projektu w wierszach sesji. |
| **Job Sheets — update-row** | Po edycji sesji Tracking **albo** po delete Interval gdy w sesji zostają inne intervale: aktualizacja wiersza w Spreadsheet po ukrytym `Tracking.id` (w tym kolumna Task z nazwą z DB). |
| **Job Sheets — delete-row** | Po usunięciu sesji Tracking **albo** po delete ostatniego Interval sesji: usunięcie wiersza w Spreadsheet po ukrytym `Tracking.id`. |
| **Job Sheets — delete** | Usunięcie Spreadsheet Google — **wyłącznie** ze ścieżki zarządzania arkuszami (`/sheets`), nie przy delete projektu. |
| **SSE** | Server-Sent Events — transport zdarzeń feedu dnia dla `/home` (bez pollingu jako kanonu). |
| **Sweeper** | Okresowe odzyskiwanie trackingów ze `isSynced = false` bez skutecznego enqueue (retry / ponowna publikacja). |
| **MCP** | Zewnętrzny klient AI/IDE (osobne repo) wołający to samo HTTP API z `Authorization: Bearer` (klucz API użytkownika); implementacja serwera MCP **nie** jest w tym monorepo. |
| **OAuth Sheets** | Autoryzacja Google pod dostęp do arkuszy użytkownika; **osobna** od loginu UI (hasło + JWT). |
| **Brand ID** | Nominalne typy ID encji (`UserId`, `ProjectId`, `TaskId`, `ApiKeyId`, …) — patrz `brand_types.md`. |
| **Locale** | Kod języka UI: `pl` albo `en`. Routing `as-needed`: `pl` bez prefixu URL, `en` z `/en`. Preferencja początkowa z przeglądarki; fallback `en`. Szczegóły: `frontend_ux.md`. |
| **Message catalog / katalog tłumaczeń** | Pliki `apps/frontend/locale/{pl,en}.json` — teksty chrome aplikacji (etykiety, toasty UI, tytuły). Nie współdzielić z api/worker. |
| **Teksty aplikacji (i18n)** | Copy produktu (nav, menu, PageHead, login `/`, toasty UI, `metadata.title`, mapowanie znanych envelope `code`). **Nie** obejmuje treści wprowadzonej przez użytkownika (nazwy projektów/tasków, notatki, input). |

## Anty-synonimy (łatwo pomylić)

| Nie mylić | Z |
|-----------|---|
| Sesja (auth) | Tracking / sesja trackingu |
| Segment (UI) | Interval (DB) / Dialog szczegółów odcinka na Ribbon |
| Dialog szczegółów odcinka (Ribbon) | Segment (UI) / osobny endpoint „details” |
| Pływający box interwału (poza `/home`) | Panel / timer trackingu na `/home` (ten sam lifecycle; box **nie** na `/home`) |
| Pływający box interwału | Segment (UI) / Interval (DB) — box to powierzchnia, nie encja |
| Task (encja DB) | Segment (UI) / kolumna „Task” w Sheets (nazwa, nie ID) |
| Soft delete Task | Hard delete Task / nullowanie `taskId` na intervalach |
| Sheet (encja DB, status `active`/`archived`) | Spreadsheet Google (zasób zewnętrzny za portem) |
| Archive Sheet (delete projektu) | Delete Spreadsheet (ścieżka `/sheets`) |
| Eksport `.xlsx` (ręczny, on-demand) | Automatyczny sync wiersza Sheets |
| OAuth Sheets | Auth UI (login/hasło) |
| ApiKey (hash w DB, Bearer machine) | Sesja auth UI (cookies JWT) / `passwordHash` |
| `googleRefreshToken` (ciphertext refresh tokena Sheets) | `passwordHash` (hash hasła loginu) |
| BFF | API (miejsce reguł domenowych) |
| SSE (feed dnia) | Polling / WebSocket |
| Feed dnia (lista interwałów) | Statystyki dzienne (agregat API na `/home`) |
| Statystyki dzienne (`/home`, `GET /statistics/day`) | Statystyki (`/summary`, `GET /statistics/summary`) |
| Statystyki (`/summary`, blok) | Tabela historii `/summary` / widok `/stats` |
| Widok `/stats` (`GET /statistics/stats`) | Blok `/summary` / blok `/home` / tabela `GET /intervals` / `/summary` |
| Delete Interval (`DELETE /intervals/:intervalId`, `/home` **i** `/summary`) | Delete Tracking (`DELETE /tracking/:trackingId`, Faza 9) |
| Ręczne dodanie zamkniętej sesji (`POST /tracking/manual`) | Osierocony Interval poza Tracking |
| Teksty aplikacji (i18n) | Treść użytkownika (nazwy projektów / tasków / notatki — bez tłumaczenia) |
| Message catalog (`apps/frontend/locale`) | Envelope message API / i18n w api lub worker |
