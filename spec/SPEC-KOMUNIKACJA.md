---
wersja: 39
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-30
---

# SPEC — Komunikacja / I/O

## Cel / zakres względem dokumentacji

Norma implementacji powierzchni z `docs/dokumentacja_komunikacji.md` oraz orkiestracji z `docs/data_flow.md`. Bez redefinicji architektury procesów (`docs/architektura.md`, `SPEC-GRANICE.md`).

## Wymagania

F-1. Publiczny kontrakt HTTP Nest obejmuje: auth (`POST /auth/register`, `/auth/login`, `GET /auth/google`, `GET /auth/google/callback`, `/auth/refresh`, `/auth/logout`, **`GET /auth/me`**), **klucze API** (`GET /api-keys`, `POST /api-keys`, `DELETE /api-keys/:keyId` — F-17), tracking (w tym `POST /tracking/manual`, `PATCH` / `DELETE /tracking/:trackingId`), CRUD employers/projects, `GET /intervals`, **`DELETE /intervals/:intervalId`**, **`GET /statistics/day`**, **`GET /statistics/summary`**, **`GET /statistics/stats`**, **`GET /statistics/admin`**, `GET /sheets` (dual-mode paginacja — F-16), `DELETE /sheets/:sheetId`, `GET /export`, `GET /events/day-feed` (SSE), OAuth Sheets (Connect) pod `/integrations/sheets/*`, `GET /health`, `GET /metrics`. Google login (`/auth/google*`) **tylko** `NODE_ENV=production`; sukces callback → cookies `tt_*`; przy Google path także zapis `User.googleRefreshToken`. OAuth Sheets `/integrations/sheets/*` pozostaje dla ścieżki hasłowej. `GET /auth/me` wymaga sesji cookie **lub** Bearer (klucz użytkownika) i zwraca `{ user: { id, login, hasSheetsCredential, isAdmin } }` — `hasSheetsCredential: boolean` = obecność credentiala w DB; `isAdmin: boolean` liczone w API; **bez** haseł / tokenów / `googleRefreshToken` / ciphertext / wartości `ADMIN_EMAIL_ADDRESS`.

**Employers — note:** body/view create/update/list zwykłego pracodawcy obejmuje opcjonalne **`note`** (nullable string; pominięcie / `null` / pusty ≡ brak; **nie** wymagane).

**Tracking — Task:** `POST /tracking/start` body: `projectId` + opcjonalne `taskId` (`taskId` musi należeć do projektu i **nie** być soft-deleted). `POST /tracking/resume` **dziedziczy** `taskId` z ostatniego zamkniętego `work` tej sesji; **bez** body wyboru taska. Zgodne z `docs/dokumentacja_komunikacji.md` / `docs/data_flow.md`.

**Tracking — ręczne create / delete Interval:** `POST /tracking/manual` body: `projectId` + `startedAt` / `stoppedAt` + **`from` / `to`** (granice bieżącej doby lokalnej klienta) + **opcjonalne** `taskId` (walidacja jak przy `start`: task projektu, nie soft-deleted; brak / `null` → Interval bez taska); `from` **wcześniejszy** niż `to`; oba czasy sesji ∈ `[from, to]`; `startedAt` **wcześniejszy** niż `stoppedAt`. Commit: Tracking zatrzymany + jeden zamknięty Interval `work` → enqueue `sheets.sync-row` → emisja day-feed. Guardy: aktywna sesja → **403** (jak drugi `start`); overlap z istniejącym interwałem użytkownika → błąd walidacji; `from >= to` / czasy poza oknem / `startedAt >= stoppedAt` → odrzucenie. `DELETE /intervals/:intervalId`: ownership `userId`; **tylko zamknięty** Interval (`endedAt` ustawione) — otwarty → błąd walidacji; ostatni Interval sesji → delete Tracking + `sheets.delete-row`; inaczej przeliczenie sesji + `sheets.update-row`; brak Sheet → DB OK bez joba; potem emisja day-feed. **Powierzchnia wywołania:** UI `/home` **oraz** UI `/summary` — **bez** nowego zasobu HTTP; semantyka endpointu bez zmian. Zgodne z `docs/dokumentacja_komunikacji.md` / `docs/data_flow.md` (sekcje 3b / 3c).

**Zmiana względem:** wcześniejsze brzmienie F-1 (ręczne create/delete) bez pól `from`/`to` w body oraz bez jawnego zakazu delete otwartego Interval. Obowiązuje body z granicami doby klienta oraz delete wyłącznie zamkniętego Interval wg powyższego.

**Zmiana względem:** F-1 sugerujące Usuń Interval wyłącznie z feedu `/home`. Obowiązuje ten sam `DELETE /intervals/:intervalId` także z UI `/summary`; **bez** wymogu nowego endpointu ani `DELETE /tracking` dla tej legalizacji.

**Zmiana względem:** F-1 `POST /tracking/manual` **bez** `taskId`. Obowiązuje opcjonalne `taskId` (walidacja jak `start`) wg `docs/dokumentacja_komunikacji.md`.

**Projects — Task + PATCH:** Body create (`POST /projects`): **nazwa** wymagana; **`employerId` opcjonalne**; flaga **`self`** (boolean, domyślnie `false`); opcjonalne **`stack`** oraz **`githubUrl`** (walidacja poprawnego URL; **bez** wymogu domeny `github.com`; brak / puste → `null`); opcjonalne nested **`tasks[]`** (`taskName` wymagane, `taskDescription` opcjonalne). Przy `self: true` API wiąże systemowy Employer `self` użytkownika (weryfikacja; obcy / zbędny `employerId` odrzucany lub ignorowany zgodnie z tą normą). Brak employerа → `employerId = null`. Projekt bez tasków dozwolony. **`PATCH /projects/:id`:** parzystość pól z create (w tym `self` / employer + opcjonalne nested `tasks[]`). Semantyka `tasks` w body: **pominięcie** pola → zadania projektu **nietknięte** (brak synchronizacji listy); body z **samym** `tasks[]` → poprawne, synchronizuje listę, **nie** modyfikuje metadanych projektu; usunięcie taska z listy w `tasks[]` = **soft delete** (Interval zachowuje `taskId`). Odczyt tasków: GET projektu / listy. Osobne endpointy CRUD Task poza zasobem projektu: **poza zakresem** — powierzchnie UI (w tym modal „Zadania”) używają istniejącego `PATCH` (bez nowych endpointów).

Zmiana względem: wcześniejsze F-1 bez mutacji Tracking, sheets list/delete, export i SSE oraz bez Google login pod `/auth/*`.

**Zmiana względem:** F-1 bez `GET /auth/me`. Obowiązuje odczyt bieżącego użytkownika wg `docs/dokumentacja_komunikacji.md`.

**Zmiana względem:** `/auth/me` bez `hasSheetsCredential`; employers bez `note`. Obowiązuje flaga credential + opcjonalne `note` wg `docs/dokumentacja_komunikacji.md`.

**Zmiana względem:** F-1 bez opcjonalnych pól katalogu projektu w body. Obowiązuje opcjonalne `stack` / `githubUrl` przy CRUD projects.

**Zmiana względem:** wymagany employer w create; **`PATCH /projects` bez nowej semantyki `self`**; brak Task. Obowiązuje: opcjonalne `employerId` + `self`; PATCH z semantyką create + opcjonalna synchronizacja `tasks[]` (pominięcie = bez zmian zadań; sam `tasks[]` = bez zmian metadanych); opcjonalny `taskId` przy starcie i dziedziczenie przy resume.

**Zmiana względem:** F-1 bez modułu / endpointu `statistics`. Obowiązuje `GET /statistics/day` (agregat bieżącej doby lokalnej) wg `docs/dokumentacja_komunikacji.md` / `docs/data_flow.md`.

**Zmiana względem:** F-1 z samym `GET /statistics/day`. Obowiązuje także `GET /statistics/summary` (agregat zamkniętych interwałów; opcjonalne filtry treściowe) wg `docs/dokumentacja_komunikacji.md` / `docs/data_flow.md` (sekcja 6a″).

**Zmiana względem:** F-1 z `day` + `summary` bez `GET /statistics/stats`. Obowiązuje także `GET /statistics/stats` (F-18) wg `docs/dokumentacja_komunikacji.md` / `docs/data_flow.md` (sekcja 6a‴).

**Zmiana względem:** F-1 bez `GET /statistics/admin` oraz `/auth/me` bez `isAdmin`. Obowiązuje F-19 oraz `isAdmin` w `GET /auth/me` wg `docs/dokumentacja_komunikacji.md` / `docs/data_flow.md` (sekcja 6a⁗).

**Zmiana względem:** F-1 z mutacjami tylko przez lifecycle start/pause/resume/stop oraz `PATCH`/`DELETE /tracking/:trackingId`. Obowiązuje także `POST /tracking/manual` i `DELETE /intervals/:intervalId` wg powyżej.

F-2. Błędy HTTP API zwracają JSON: `{ statusCode, message, code? }` — jeden kształt dla walidacji, auth i błędów biznesowych mapowanych na HTTP. Przy register: naruszenie polityki hasła (`SPEC-BEZPIECZENSTWO.md` F-8 / `docs/auth_security.md`) → **błąd walidacji** (envelope); konflikt (409) przy kolizji unikalnego e-mail/login **oraz** gdy e-mail jest dokładnie równy `ADMIN_EMAIL_ADDRESS` (ta sama odpowiedź 409) — **bez** mapowania „limitu 1 użytkownika” i **bez** używania 409 na niespełnioną złożoność.

**Zmiana względem:** wcześniejsze F-2 z konfliktem limitu 1 przy register. Obowiązuje multi-user register wg `docs/dokumentacja_komunikacji.md`.

**Zmiana względem:** F-2 bez rozróżnienia walidacji polityki hasła vs 409. Obowiązuje: polityka → walidacja; 409 tylko unikalność.

**Zmiana względem:** F-2 409 wyłącznie przy kolizji unikalnego e-mail/login. Obowiązuje także 409 przy adresie admina (F-19 / `SPEC-BEZPIECZENSTWO.md` F-12).

F-3. UI (przez BFF) używa cookies `tt_access` / `tt_refresh` (po loginie hasłem **lub** Google callback w production); klient MCP / API machine używa `Authorization: Bearer <plaintext>` (klucz API użytkownika). Cookie **lub** Bearer chronią te same zasoby (poza health/metrics, poza `/api-keys*` i poza **`GET /statistics/admin`**), w tym **`GET /auth/me`**. Endpointy `/api-keys*` — **tylko** cookie (F-17). **`GET /statistics/admin`** — **tylko** cookie (F-19); Bearer → 401. Sukces `POST /auth/register` **nie** ustawia cookies. Chronione zasoby działają w kontekście subject cookie JWT / właściciela klucza Bearer — izolacja per `userId`. **Wyjątek F-19:** admin czyta agregaty wszystkich użytkowników. `POST /auth/login` bez rewalidacji złożoności hasła.

F-4. BFF waliduje wejście (Zod) i proxy’uje; **zero** reguł domenowych trackingu / syncu. Przy rejestracji BFF sprawdza równość hasło / powtórzone hasło przed proxy i **może** lustrzać politykę złożoności (F-8); API = SoT odrzucenia. API nie przyjmuje pola confirm. Przy create `/projects` BFF mapuje włączony switch „projekt własny” → `self: true` (cienkie mapowanie UI→flaga; **bez** resolve ID systemowego `self` w BFF).

F-5. Joby Sheets o nazwach `sheets.sync-row`, `sheets.create-spreadsheet`, `sheets.update-spreadsheet-title`, `sheets.update-row`, `sheets.delete-row`, `sheets.delete-spreadsheet` z payloadami zgodnymi ze shared; publikacja z api, obsługa w workerze przez port. Trigger `sheets.sync-row` = stop **albo** `POST /tracking/manual`. Trigger `sheets.update-row` / `sheets.delete-row` = mutacje Tracking z `/summary` **albo** `DELETE /intervals/:intervalId` (update gdy zostają inne intervale; delete-row gdy ostatni). Trigger `sheets.delete-spreadsheet` = delete z `/sheets` — **nie** delete projektu. Trigger `sheets.update-spreadsheet-title` = `PATCH /projects/:id` przy rzeczywistej zmianie `name` + Sheet `active` — **nie** mutacja Tracking / Faza 9.

Zmiana względem: wcześniejsze F-5 („trzy joby”) oraz powiązanie delete spreadsheet z delete projektu. Obowiązuje zestaw jobów z `SPEC-SHEETS.md` i archive przy delete projektu (`SPEC-PERSISTENCE.md`).

**Zmiana względem:** F-5 bez joba tytułu. Obowiązuje `sheets.update-spreadsheet-title` wg `docs/data_flow.md`.

F-6. `GET /health` i `GET /metrics` są dostępne bez auth.

F-7. Po `stop` **oraz** po `POST /tracking/manual`: najpierw trwały commit w DB (`stoppedAt`, zamknięty interval `work`, `isSynced=false`), potem enqueue sync; brak transakcyjnego outboxa w v1. Po edycji/usunięciu Tracking **oraz** po `DELETE /intervals/:intervalId`: najpierw commit DB, potem enqueue update/delete-row. Po `PATCH` projektu ze zmianą nazwy: najpierw commit DB, potem (gdy Sheet `active`) enqueue `sheets.update-spreadsheet-title`.

F-8. Niepowodzenie joba / Google **nie** cofa zatrzymanej ani zmutowanej sesji ani ręcznego create / delete Interval ani `PATCH` projektu w DB; dostarczenie po stop / manual create domyka `isSynced` albo odzyskuje sweeper. Fail-soft dotyczy też update/delete wiersza oraz update tytułu Spreadsheet.

F-9. Podsumowanie / historia intervali wyłącznie przez `GET /intervals` z DB — nie z Google Sheets. Eksport `.xlsx` wyłącznie przez `GET /export` z DB — nie z Google Sheets.

F-10. Sweeper jest wewnętrzny (worker); nie jest publiczną powierzchnią HTTP.

F-11. `GET /intervals` obsługuje paginację: query `page`, `pageSize` oraz meta w odpowiedzi (`page`, `pageSize`, `totalItems` / `totalPages` lub równoważne); UI `/summary` eksponuje wybór `pageSize`. Element listy niesie opcjonalne **`taskId`** / **`taskName`** (`null` / brak → UI „—”; preferuj `taskName` z join, gdy rekord Task istnieje).

**Zmiana względem:** F-11 / elementy listy bez Task. Obowiązuje opcjonalne `taskId` + `taskName` wg `docs/dokumentacja_komunikacji.md`.

F-12. `GET /events/day-feed` dostarcza SSE feedu dnia (bieżąca doba lokalna, wszystkie projekty); polling **nie** jest kanonem tego feedu. Payload `DayFeedInterval` / upsert SSE: ten sam kształt pól taska co lista (`taskId` / `taskName` opcjonalne). **Bez** osobnego endpointu HTTP „szczegóły odcinka”.

**Zmiana względem:** F-12 day-feed bez ekspozycji Task. Obowiązuje `taskId` / `taskName` w upsert / `DayFeedInterval` wg `docs/dokumentacja_komunikacji.md`.

F-13. `GET /export` generuje `.xlsx` on-demand z filtrami łączonymi `projectId` / `employerId` / zakres dat; bez trwałego magazynu pliku; inne formaty pliku poza zakresem v1.

F-14. `GET /statistics/day` zwraca agregat **bieżącej doby lokalnej** zalogowanego użytkownika (te same granice doby co feed dnia / F-12): suma czasu `work`, suma czasu `pause`; lista per projekt (nazwa + suma `work` + suma `pause` + uporządkowane segmenty typ `work`\|`pause` + czas w ms); **bez** liczby interwałów. Auth cookie lub Bearer; izolacja per `userId`. Agregacja z istniejących interwałów w DB — **bez** osobnego magazynu. BFF: cienkie proxy (lustrzana ścieżka); UI **nie** wylicza sum ani segmentów wyłącznie z listy feedu. Z każdego zamkniętego interwału `work` i `pause` nachodzącego na `[from, to]` liczy się **tylko część w tych granicach** (sumy doby, sumy per projekt, czasy segmentów); granice przesyła klient. Włączanie różni się od feedu: feed pokazuje odcinki rozpoczęte w dobie i pozostaje bez zmian, więc odcinek sprzed północy liczy się w agregacie, a w feedzie go nie ma.

**Zmiana względem:** brak normy dziennego agregatu `statistics`. Obowiązuje F-14 wg `docs/dokumentacja_komunikacji.md` i `docs/data_flow.md` (sekcja 6a′).

**Zmiana względem:** F-14 per projekt = tylko suma `work`. Obowiązuje także suma `pause` + uporządkowane segmenty (typ + ms) — spójnie z `docs/data_flow.md` 6a′.

**Zmiana względem:** F-14 z „tą samą semantyką doby co feed” i pełną długością każdego nachodzącego odcinka. Obowiązuje przycinanie do `[from, to]` wg `docs/data_flow.md` 6a′.

F-15. `GET /statistics/summary` zwraca agregat **zamkniętych** interwałów zalogowanego użytkownika: suma czasu `work`, suma czasu `pause`, lista per projekt (nazwa + suma `work`); **bez** liczby interwałów; **bez** wymogu `pause` per projekt ani segmentów w tym etapie. Auth cookie lub Bearer; izolacja per `userId`. Agregacja z istniejących interwałów w DB — **bez** osobnego magazynu. BFF: cienkie proxy (forward filtrów); UI `/summary` **nie** sumuje wierszy tabeli ani stron paginacji.

**Query (opcjonalne filtry treściowe):** te same pola co `GET /intervals` **bez** paginacji: `projectId`, `employerId`, `type`, `from`, `to`. **Brak** tych parametrów → pełna historia zamkniętych interwałów użytkownika. **Z** filtrami → wszystkie pasujące zamknięte interwały (**nie** bieżąca strona tabeli). `page` / `pageSize` **nie** należą do tego endpointu i **nie** wpływają na agregat.

**Zmiana względem:** F-15 bez query / niezależność od filtrów listy (zawsze cała historia). Obowiązuje opcjonalne filtry treściowe jak lista; brak = pełna historia; paginacja bez wpływu — wg `docs/dokumentacja_komunikacji.md` / `docs/data_flow.md` (6a″).

**Zmiana względem:** F-14 / „ten etap = tylko endpoint dzienny”. Obowiązuje `day` **oraz** `summary` (F-14 + F-15) — kontrakt **bez rozszerzenia**; `/stats` ich **nie** zastępuje — wg `docs/dokumentacja_komunikacji.md` i `docs/data_flow.md` (sekcja 6a″). Prezentacja duration `HH:MM:SS` na `/home` **nie** zmienia kontraktu day / intervals (nadal ms).

**Zmiana względem:** F-14 / F-15 — dalsze `/statistics/*` i trasa `/stats` poza tym etapem (norma „tylko day + summary”). Obowiązuje `GET /statistics/stats` (F-18) oraz trasa `/stats`.

F-16. `GET /sheets` ma **opcjonalną** paginację (dual-mode), **inną** semantykę niż obowiązkowa paginacja `GET /intervals` (F-11):

| Query | Odpowiedź |
|-------|-----------|
| Brak `page` **i** `pageSize` | pełna tablica metadanych Sheet (`SheetView[]`) jak dotychczas |
| Oba obecne | `{ items, meta }` — `meta`: `page`, `pageSize`, `totalItems`, `totalPages`, **`totalActive`** (liczba Sheet `status=active`); pozycje z polem licznika synced (np. `syncedSessionCount`) — dla `archived`: `null` / pominięcie (UI „—”); **bez** wywołania Google |
| Tylko jeden z parametrów | błąd walidacji (bez domyślania drugiego) |

`page` od 1; poza zakresem — pusta strona / meta spójna z `/intervals`. `pageSize` allowlista: `10` / `25` / `50` / `100`. Paginacja i wyliczenia z **DB** egzekwowane w **api**; BFF = forwarding query + nowych pól bez logiki domenowej. Auth / izolacja per `userId` bez zmian. **Bez** nowego endpointu listującego arkusze. **Zakaz** live Google przy `GET /sheets`.

**Zmiana względem:** `GET /sheets` = wyłącznie pełna lista bez query. Obowiązuje dual-mode powyżej — wg `docs/dokumentacja_komunikacji.md`.

**Zmiana względem:** meta bez `totalActive` / pozycji bez licznika synced. Obowiązuje `totalActive` + pole wierszy z DB.

F-17. Zarządzanie kluczami API (tylko cookie):

| Metoda | Ścieżka | Kontrakt |
|--------|---------|----------|
| `GET` | `/api-keys` | lista **własnych** kluczy: `keyId`, `keyName`, `createdAt` — **bez** plaintextu i **bez** `keyHash` |
| `POST` | `/api-keys` | body `{ keyName }` (wymagany, niepusty); sukces: meta + **jednorazowy** plaintext; max **3** klucze na `userId` (4. create → odrzucenie); `keyName` **globalnie unikalny** (kolizja → konflikt) |
| `DELETE` | `/api-keys/:keyId` | usunięcie **własnego** klucza; obcy / nieistniejący `keyId` → błąd |

Auth: `/api-keys*` **wyłącznie** cookie — Bearer **nie** zarządza kluczami. BFF = cienkie proxy (Zod + forwarding). Zgodne z `docs/dokumentacja_komunikacji.md` / `docs/auth_security.md`.

**Zmiana względem:** brak powierzchni HTTP `/api-keys` oraz Bearer z env. Obowiązuje F-17 + Bearer = klucz użytkownika (F-3 w `SPEC-BEZPIECZENSTWO.md`).

F-18. `GET /statistics/stats` zwraca jeden response gotowy do wizualizacji widoku `/stats` (pięć KPI, trzy wykresy **„Statystyki ogólne”** i bloki: Podział czasu pracy, Przepływ czasu, Kiedy pracuję — heatmapa tygodnia, kalendarz dni „Regularność” oraz godziny 0–23 dni zakresu z `work` i `pause`, Kształt dnia, Skupienie, Porównanie okresów, Gotowość rozliczenia); czasy w **ms**. KPI: czas `work` okresu; trzy czasy kubełków pracodawcy; mediana odcinka `work`; dni z pracą; czas i udział pracy bez taska. Medianę, udziały i porównanie okresu liczy **serwer**. Grupy ogólne wystarczające do: (a) liczby nieusuniętych projektów katalogu per kubełek pracodawcy (w tym **„projekt własny”** i osobny **„bez pracodawcy”**; tylko kubełki z ≥1 projektem; projekty bez zarejestrowanej pracy wchodzą do licznika); (b) narastającego zamkniętego `work` per pracodawca na dobach `Europe/Warsaw` od pierwszej zamkniętej pracy do dziś; (c) tej samej serii per projekt (praca z taskiem i bez taska razem). Czasy w ms. Wykres liczby projektów pomija soft-deleted; serie godzin zostawiają godziny soft-deleted projektów (nazwa z DB). Na seriach godzin tylko zamknięty `work`; pauza i otwarty odcinek sesji poza tymi grupami. Serie „Podział czasu pracy” we wszystkich ziarnach `daily` / `weekly` / `monthly` / `all`. Hierarchia `work` pracodawca → projekt → task (wizualizacja: treemap); heatmapa ISO × godzina 0–23 z `work` na wszystkie godziny odcinka; kalendarz dni; godziny 0–23 dni zakresu (`work` i `pause`) obok dotychczasowej heatmapy tygodnia i kalendarza, rozłożone na wszystkie godziny odcinka po cięciu doby `Europe/Warsaw`; pola `heatmap` i `calendar` bez zmiany nazw; kształt dnia; skupienie (histogram odcinków `work`); porównanie z okresem poprzedzającym (brak `from`/`to` → bez porównania); liczniki `isSynced` z DB. **Bez** tabel sesji / okresów / rankingów jako wymaganego kształtu. Empty dotychczasowych KPI i bloków: brak zamkniętego `work` w zakresie — **bez** wymogu starego `kpi`. Grupy ogólne mogą być niepuste przy katalogu albo historii zamkniętej pracy. Klucz kubełka tygodnia może zostać `YYYY-Www`. Tylko **zamknięte** sesje (`stoppedAt`) i interwały (`endedAt`); otwarty odcinek aktywnej sesji **nie** wchodzi. Interwał wchodzi do KPI i bloków, gdy nachodzi na `[from, to]`; czas po przycięciu; interwał przez północ dzieli się na doby `Europe/Warsaw`. Auth cookie lub Bearer; izolacja wyłącznie danych `userId` sesji / klucza. Strefa na stałe **`Europe/Warsaw`** (IANA; DST); klient **nie** podaje `timeZone`. Query `from` / `to` — ISO-8601 UTC. Query treściowe: `projectId`, `employerId`, `taskId`, `type` (`work` \| `pause`); kubełki bez FK — osobne flagi query, nie UUID. Nazwy query i auth **bez zmian**. Grupy ogólne **ignorują** query `from`/`to` i filtry treściowe; pozostałe grupy nadal respektują query. Soft-deleted projekty i taski zostają w dotychczasowych agregatach (nazwa z DB). `self` i `null` to dwa osobne kubełki. Agregacja w api (moduł `statistics`) z istniejących interwałów oraz odczyt katalogu projektów pod liczbę projektów — **bez** osobnego magazynu. BFF: cienkie proxy `/api/statistics/stats` (Zod + forward query); zero reguł domenowych. UI **nie** składa widoku z `GET /intervals` ani z `day` / `summary` ani nie liczy grup ogólnych z katalogu. UI **nie** składa godzin dnia z `GET /intervals`. UI przełącza ziarno i widok dnia **lokalnie**. Jeden odczyt; query, auth, BFF, `day` / `summary` bez zmian nazw i semantyki. Wizualizacja grupuje bloki wg `SPEC-FRONTEND.md` F-23; response **nie** dostaje pól stanu sekcji. Kontrakt F-14 i F-15 **bez** zmian semantyki. **Bez** nowego endpointu. **Bez** odczytu Google.

**Zmiana względem:** norma „tylko `day` + `summary`” oraz trasa `/stats` / dalsze `/statistics/*` poza etapem. Obowiązuje F-18 wg `docs/dokumentacja_komunikacji.md` / `docs/data_flow.md` (sekcja 6a‴). F-14 i F-15 nadal opisują dotychczasowe endpointy.

**Zmiana względem:** F-18 payload „Przepływ czasu” opisany jako Sankey. Obowiązuje hierarchia `work` pracodawca → projekt → task pod treemap; kształt pól response bez zmiany nazw.

**Zmiana względem:** F-18 z polem przełączania projektów w `GET /statistics/stats`. Obowiązuje response **bez** tego pola; pozostały kontrakt F-18 bez zmian.

**Zmiana względem:** F-18 z scatterem czasu sesji × `work`, stosunkiem pauza/`work` sesji oraz życiem projektów w `GET /statistics/stats`. Obowiązuje F-18 bez tych grup; skupienie = histogram odcinków `work`. Query, auth i BFF bez zmian nazw.

**Zmiana względem:** F-18 lista bloków z osobnymi „Kiedy pracuję” i „Regularność”. Obowiązuje wizualizacja jednej sekcji **„Kiedy pracuję”** (heatmapa oraz kalendarz dni „Regularność”); pola `heatmap` i `calendar` bez zmiany nazw.

**Zmiana względem:** F-18 / payload z tabelą sesji i pełnym KPI zakresu. Obowiązuje F-18 bez `tables.sessions` i bez zdjętych pól top-level `kpi`; kontekst nadal niesie czas pracy wycinka i udział. Query i auth F-18 bez zmian.

**Zmiana względem:** F-18 po Fazie 41. Obowiązuje payload pod pięć KPI i bloki analityczne; nachodzenie na zakres; cięcie doby; heatmapa godzin odcinka; porównanie okresu i `isSynced` z DB. Query, auth, F-14 i F-15 bez zmian.

**Zmiana względem:** F-18 nazwa serii UI **„Dla kogo”**. Obowiązuje **„Podział czasu pracy”**; pola `forWhom` / ziarna bez zmiany nazw.

**Zmiana względem:** F-18 opisuje bloki bez grupowania UI. Obowiązuje F-18 z prezentacją wg F-23.

**Zmiana względem:** F-18 bez grup ogólnych; prezentacja trzech sekcji bez nowych pól. Obowiązuje F-18 z grupami pod trzy wykresy **„Statystyki ogólne”**; query widoku nie zawęża tych grup. F-14 i F-15 bez zmian. BFF `/api/statistics/stats` nadal Zod + forward query.

**Zmiana względem:** F-18 bez godzin jednego dnia. Obowiązuje F-18 z godzinami dni zakresu (`work` i `pause`) w tym samym response; pola `heatmap` i `calendar` bez zmiany nazw. UI przełącza dzień lokalnie; query, auth, BFF, F-14 i F-15 bez zmian.

F-19. `GET /statistics/admin` zwraca `{ users: [{ userId, email, projectCount, workMs, lastActivityAt, openSessionStartedAt, registeredAt }] }` pod widok `/admin`. Wszyscy użytkownicy (z adminem), od najnowszej rejestracji; tylko odczyt; bez filtrów i paginacji. `email` = `login`. `projectCount` = nieusunięte projekty. `workMs` = suma zamkniętych interwałów `work` z całej historii, także z usuniętych projektów; pauza i otwarty interwał poza sumą. `lastActivityAt` = koniec najpóźniejszego zamkniętego interwału `work` z całej historii, także z usuniętych projektów; `openSessionStartedAt` = `startedAt` niezatrzymanej sesji (praca lub pauza), bez progu wieku; oba w ISO-8601 UTC albo `null`. `registeredAt` = `createdAt` w ISO-8601 UTC. Auth: sesja **wyłącznie** z cookie. Brak sesji lub `Authorization: Bearer` → **401**; zalogowany nie-admin → **403**. Admin = `User.login` dokładnie równy `ADMIN_EMAIL_ADDRESS` (F-12 w `SPEC-BEZPIECZENSTWO.md`). Agregacja w api (moduł `statistics`). BFF: cienkie proxy `/api/statistics/admin` (forward cookie); zero reguł domenowych. UI **nie** składa tabeli z innych list ani z F-18. F-19 nie zmienia kontraktu F-14, F-15 ani F-18.

**Zmiana względem:** brak F-19; „Poza zakresem” wykluczało endpointy `/statistics/*` inne niż `day`, `summary` i `stats`. Obowiązuje F-19 wg `docs/dokumentacja_komunikacji.md` / `docs/data_flow.md` (sekcja 6a⁗).

**Zmiana względem:** F-19 bez `lastActivityAt` i `openSessionStartedAt`. Obowiązują oba pola wg `docs/dokumentacja_komunikacji.md`.

## Norma implementacji

### Wzorce i decyzje

- Controllery Nest cienkie; mapowanie wyjątków domenowych → envelope w jednym filterze / warstwie HTTP.
- Pause/resume/stop/start jako akcje na zasobie trackingu; start z opcjonalnym `taskId`; resume z dziedziczeniem; `POST /tracking/manual` dla zamkniętej sesji z `/home` (opcjonalne `taskId`); `PATCH`/`DELETE /tracking/:trackingId` dla mutacji Tracking (Faza 9); `DELETE /intervals/:intervalId` dla Usuń Interval z `/home` **i** `/summary`.
- Filtry i paginacja `GET /intervals` egzekwowane w api (query → zapytanie DB), nie w BFF jako „biznes”; elementy listy + day-feed upsert z opcjonalnym `taskId`/`taskName`.
- Opcjonalna paginacja `GET /sheets` (F-16) egzekwowana w api; BFF tylko forward `page`/`pageSize`.
- Agregaty `GET /statistics/day`, `GET /statistics/summary`, `GET /statistics/stats` oraz `GET /statistics/admin` wyliczane w api (moduł `statistics`) z interwałów DB; `stats` dodatkowo czyta katalog projektów pod grupy ogólne; `admin` czyta użytkowników, liczniki, ostatnie zamknięte interwały `work` i otwarte sesje wg F-19; BFF tylko proxy.
- OAuth Sheets Connect izolowany od login/hasło UI (prefiks `/integrations/sheets/*`); Google login UI pod `/auth/google*` (production-only) — osobna ścieżka od Connect.
- Orkiestracja stop/manual/sync/sweeper i mutacji wierszy zgodna z `docs/data_flow.md` (kolejność commit → enqueue; fail-soft na Sheets; payload wiersza z DB obejmuje **nazwę taska** sesji).
- Delete projektu: Sheet → `archived`; soft delete tasków; **bez** enqueue delete spreadsheet.

### Wolno

- Lustrzane route’y BFF 1:1 do Nest dla ścieżek używanych przez UI (w tym `statistics`, `api-keys`).
- Opcjonalne `code` w envelope przy błędach, które UI/MCP rozróżniają (np. aktywna sesja).
- Memory driver kolejki w testach, o ile nazwy jobów i semantyka enqueue zostają.
- Ponowne enqueue z sweepra dla `isSynced=false` po stopie.
- Podłączenie EventSource do API (bezpośrednio lub przez BFF) bez reguł domenowych w BFF.

### Nie wolno

- Logować ani zwracać haseł, refresh tokenów ani plaintextu kluczy API poza jednorazową odpowiedzią `POST /api-keys` (cookies / Bearer według klienta).
- Przyjmować Bearer na `/api-keys*` albo ujawniać plaintext / `keyHash` w `GET /api-keys`.
- Przyjmować Bearer na `GET /statistics/admin` albo zwracać wartość `ADMIN_EMAIL_ADDRESS` w odpowiedzi HTTP (F-19).
- Wymagać od UI składania tabeli `/admin` z list kont albo z `GET /statistics/stats` zamiast odczytu `GET /statistics/admin` (F-19).
- Wołać Google API z BFF lub api (tylko worker + port).
- Publikować jobów Sheets pod innymi nazwami niż w shared bez aktualizacji docs komunikacji i tego SPEC.
- Traktować odpowiedź Sheets jako źródło prawdy dla `GET /intervals` lub `GET /export`.
- Enqueue sync / update-row / delete-row **przed** trwałym zapisem mutacji albo cofać mutację DB przy błędzie Sheets.
- Enqueue `sheets.delete-spreadsheet` przy delete projektu.
- Wystawiać osobnego „MCP-only” hosta w tym repo jako wymóg v1.
- Wystawiać HTTP endpointu „uruchom sweeper” jako część kontraktu produktu v1.
- Uznawać polling za kanon feedu dnia na `/home`.
- Wymagać od UI sumowania feedu dnia albo budowania segmentów paska z listy zamiast odczytu `GET /statistics/day`.
- Wymagać od UI sumowania tabeli `/summary` / stron paginacji zamiast odczytu `GET /statistics/summary`.
- Wymagać od UI składania widoku `/stats` z `GET /intervals` albo z `day` / `summary` albo liczenia grup **„Statystyki ogólne”** z katalogu zamiast odczytu `GET /statistics/stats` (F-18).
- Domyślać brakujący `page` lub `pageSize` przy `GET /sheets`, gdy podano tylko jeden z nich (F-16).
- Przenosić logikę paginacji `GET /sheets` do BFF zamiast api (F-16).

### Zatwierdzony stack (obszar)

- NestJS HTTP + ValidationPipe / DTO (class-validator) na granicy api.
- Next.js Route Handlers jako BFF + Zod.
- pg-boss; kontrakt kolejek w `@time-tracking/shared`.
- Prometheus text na `/metrics`; health przez Terminus (lub równoważny check DB).
- SSE (EventSource) dla feedu dnia.

## Kryteria akceptacji

- [ ] Dokumentowane ścieżki auth/api-keys/tracking/CRUD/intervals/statistics/sheets/export/SSE/health/metrics istnieją lub mają jawny plan dojścia spójny z tym SPEC przy lukach względem stanu wyjściowego.
- [ ] `GET /api-keys` (cookie) → lista bez sekretów; `POST /api-keys` → meta + jednorazowy plaintext; limit 3 / user; kolizja globalna `keyName` → konflikt; `DELETE /api-keys/:keyId` tylko własny; Bearer na `/api-keys*` → odrzucenie; BFF = Zod + proxy.
- [ ] Body `POST`/`PATCH /projects` przyjmuje opcjonalne `stack` i `githubUrl` (URL bez limitu domeny); puste / brak → brak URL w persistence; opcjonalne nested `tasks[]`; soft delete przy usunięciu z listy w `tasks[]` w PATCH.
- [ ] `POST /projects`: `employerId` opcjonalne; `self: true` wiąże systemowy `self`; brak employerа → `null`; `PATCH /projects` z semantyką create (w tym `self` / employer).
- [ ] `PATCH /projects/:id` bez pola `tasks` → zadania nietknięte; `PATCH` z samym `tasks[]` → synchronizacja listy bez zmiany metadanych.
- [ ] `POST /tracking/start` przyjmuje opcjonalne `taskId` (walidacja: projekt + nie soft-deleted); `resume` dziedziczy `taskId` bez body wyboru.
- [ ] `POST /tracking/manual`: body `projectId` + czasy + `from`/`to` + opcjonalne `taskId` (walidacja jak start); guardy aktywna sesja / overlap / `from < to` / okno doby / `start < end`; po sukcesie enqueue `sync-row` + emisja day-feed.
- [ ] `DELETE /intervals/:intervalId`: ownership; otwarty → 400; ostatni → delete Tracking + `delete-row`; inaczej przeliczenie + `update-row`; brak Sheet → bez joba; emisja day-feed; BFF = Zod + proxy; wywołanie z UI `/home` **lub** `/summary` — **bez** nowego zasobu.
- [ ] BFF create/edit projektu: switch → `self: true` bez resolve ID w BFF.
- [ ] Brak osobnych endpointów CRUD Task poza nested create/update projektu.
- [ ] Test/smoke: błąd biznesowy (np. drugi start) zwraca JSON z `statusCode` i `message`.
- [ ] BFF nie zawiera przejść sesji ani enqueue Sheets.
- [ ] Worker konsumuje kolejki Sheets z F-5; api tylko enqueue.
- [ ] `/health` i `/metrics` odpowiadają bez cookie i bez Bearer.
- [ ] Próba syncu pauzy jako osobnego wiersza rozliczeniowego Sheets jest sprzeczna z kontraktem (sync = wynik pracy sesji).
- [ ] Test/scenariusz: po stopie rekord ma `isSynced=false` zanim job zakończy sukces; błąd adaptera nie usuwa `stoppedAt`.
- [ ] Odczyt podsumowania i eksport nie wołają SheetsPort ani Google.
- [ ] `GET /intervals` z `page`/`pageSize` zwraca stronę i meta; elementy z opcjonalnym `taskId`/`taskName`; niedozwolony `pageSize` → błąd walidacji.
- [ ] `GET /sheets` bez query → pełna tablica; z poprawnymi `page`+`pageSize` → `{ items, meta }` z `totalActive` + polem synced (archived → null/pominięcie); bez live Google; tylko jeden parametr / niedozwolony `pageSize` → błąd walidacji; BFF forward bez reguł biznesowych.
- [ ] Create/update/list employers przyjmuje opcjonalne `note` (nullable; brak ≠ błąd).
- [ ] Delete projektu nie publikuje `sheets.delete-spreadsheet`.
- [ ] `PATCH` nazwy projektu ze Sheet `active` publikuje `sheets.update-spreadsheet-title`; bez zmiany nazwy / bez Sheet `active` — bez tego joba; BFF nie enqueue’uje Sheets.
- [ ] `GET /export` zwraca `.xlsx`; inne formaty nie są częścią kontraktu v1.
- [ ] Feed dnia używa SSE (`GET /events/day-feed`), nie pollingu jako kanonu; upsert / `DayFeedInterval` niesie opcjonalne `taskId`/`taskName`; brak osobnego endpointu details.
- [ ] `GET /statistics/day` (cookie lub Bearer) zwraca sumy `work`/`pause` na poziomie doby + listę per projekt z sumą `work`, sumą `pause` i uporządkowanymi segmentami (typ + ms) w zakresie bieżącej doby lokalnej, przy czym z odcinka nachodzącego na dobę liczy się tylko część w `[from, to]`; bez sesji → 401; izolacja per `userId`; BFF proxy bez reguł domenowych.
- [ ] `GET /statistics/summary` (cookie lub Bearer) zwraca sumy `work`/`pause` + listę per projekt dla `work`; bez filtrów treściowych → pełna historia zamkniętych; z `projectId`/`employerId`/`type`/`from`/`to` → agregat w zakresie filtrów (**nie** strona tabeli); `page`/`pageSize` bez wpływu; **bez** wymogu segmentów / `pause` per projekt; bez sesji → 401; izolacja per `userId`; BFF proxy bez reguł domenowych.
- [ ] `GET /statistics/stats` (cookie lub Bearer): happy path **nie** wymaga tabel ani `kpi` Fazy 41; payload niesie grupy pól pod pięć KPI, trzy wykresy **„Statystyki ogólne”** (katalog per pracodawca, narastający zamknięty `work` per pracodawca i per projekt, doby `Europe/Warsaw`) i bloki analityczne, nachodzenie na zakres i cięcie doby, heatmapę godzin, godziny dni zakresu (`work` i `pause`), trzy kubełki pracodawcy, porównanie okresu (gdy są daty) i liczniki `isSynced` z DB; query zakresu/treści **nie** zmienia grup ogólnych i nadal zmienia dotychczasowe KPI i bloki; bez sesji → 401; izolacja per `userId`; filtr treściowy zawęża dotychczasowy agregat; otwarty interwał **nie** wchodzi; BFF `/api/statistics/stats` = Zod + forward query bez reguł domenowych; UI nie składa godzin dnia z `GET /intervals`.
- [ ] Register z hasłem poniżej polityki → błąd walidacji (envelope), nie 409; 409 przy kolizji e-mail/login **oraz** przy adresie `ADMIN_EMAIL_ADDRESS`.
- [ ] `GET /auth/me` z ważną sesją (cookie lub Bearer) → `{ user: { id, login, hasSheetsCredential, isAdmin } }`; bez sesji → 401 + envelope; odpowiedź bez haseł / tokenów / ciphertext Sheets / wartości `ADMIN_EMAIL_ADDRESS`.
- [ ] `GET /statistics/admin` (tylko cookie, F-19): admin → 200 z `{ users: [{ userId, email, projectCount, workMs, lastActivityAt, openSessionStartedAt, registeredAt }] }`, wszyscy użytkownicy od najnowszej rejestracji; nie-admin → 403; brak sesji lub Bearer → 401; BFF `/api/statistics/admin` = proxy cookie bez reguł domenowych; F-14 / F-15 / F-18 bez regresji.

## Poza zakresem

- Implementacja serwera MCP.
- Pełna specyfikacja kolumn arkusza Google (→ `SPEC-SHEETS.md`; tu semantyka append/update/delete wiersza + nazwa taska w payloadzie z DB).
- Osobne HTTP CRUD Task poza nested create/update projektu.
- Transakcyjny outbox.
- Webhooki, CLI, wersjonowanie `/api/v1` (brak prefiksu wersji w v1, o ile docs nie zmienią).
- WebSocket / polling jako kanon feedu `/home`.
- Formaty eksportu inne niż `.xlsx`.
- Endpointy `/statistics/*` inne niż `day`, `summary`, `stats` i `admin` (F-14 / F-15 / F-18 / F-19). Filtry treściowe na `summary` — w zakresie F-15; bez paginacji i bez segmentów day na summary. Filtry i paginacja na `admin` — poza F-19.
