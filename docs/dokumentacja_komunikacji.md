---
wersja: 27
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-18
---

# Dokumentacja komunikacji — Time Tracking App

## Cel i powierzchnie

Normatywny kontrakt I/O systemu z otoczeniem. Architektura *dlaczego* — w `architektura.md`. Auth: `auth_security.md`. Podsumowanie UI: `frontend_ux.md`. Sheets: `sheets_integracja.md`. Norma: `spec/SPEC-KOMUNIKACJA.md`.

| Powierzchnia | Zakres | Świadomie poza |
|--------------|--------|----------------|
| **HTTP API (Nest)** | Auth, klucze API (`/api-keys`), tracking, CRUD, intervals, mutacje Tracking, statistics (`day` + `summary` + `stats`), sheets list/delete, export xlsx, SSE feed dnia, OAuth Sheets, health, metrics; klienci: BFF + MCP | Osobne API „tylko MCP” |
| **BFF (Next `app/api`)** | Proxy + walidacja Zod → API | Reguły domenowe |
| **Kolejka pg-boss** | Joby Sheets api → worker | Publiczny broker dla trzecich stron |
| **Google Sheets API** | Adapter worker → Google | SSOT; sync pauz jako wierszy rozliczeniowych |
| **SSE** | Strumień zdarzeń feedu dnia dla `/home` | Polling / WebSocket jako kanon |

Brak: webhooki przychodzące, CLI.

---

## 1. HTTP API (Nest)

### Wspólne

- Czasy w request/response i DB: **ISO-8601 UTC**; UI/Sheets mogą formatować prezentacyjnie.
- Auth UI: cookie httpOnly **`tt_access`**, **`tt_refresh`** (path `/`).
- Auth klienta MCP / machine: nagłówek **`Authorization: Bearer <plaintext>`** — klucz API użytkownika (hash w DB); subject = `userId` właściciela; ten sam kontrakt zasobów co UI (poza zarządzaniem kluczami).
- Chronione zasoby (tracking, employers, projects, intervals, statistics, sheets, export, day-feed, start OAuth Sheets, `GET /auth/me`): cookie **lub** Bearer. Endpointy **`/api-keys*`** — **tylko** cookie (Bearer nie zarządza kluczami).
- **`GET /health`**, **`GET /metrics`** — **bez** auth.

### Envelope błędu

Wszystkie błędy HTTP API w jednym kształcie:

```json
{
  "statusCode": 403,
  "message": "Active tracking session already exists",
  "code": "ACTIVE_SESSION_EXISTS"
}
```

| Pole | Wymagane | Opis |
|------|----------|------|
| `statusCode` | tak | HTTP status |
| `message` | tak | czytelny komunikat |
| `code` | nie | stabilny kod maszynowy, gdy ma sens dla klienta |

### Auth

| Metoda | Ścieżka | Auth | Opis |
|--------|---------|------|------|
| `POST` | `/auth/register` | nie | body: e-mail + hasło; **bez** cookies; tylko `NODE_ENV=production`; hasło podlega polityce złożoności z `auth_security.md` (12–32 + klasy) — naruszenie → błąd walidacji (envelope); konflikt (409) wyłącznie przy kolizji unikalnego e-mail/login (**bez** limitu liczby kont) |
| `POST` | `/auth/login` | nie | body: login + hasło → ustawia cookies (bez rewalidacji złożoności hasła) |
| `GET` | `/auth/google` | nie | start Google OAuth login; **tylko** `NODE_ENV=production`; poza production niedostępny |
| `GET` | `/auth/google/callback` | nie | callback Google login; sukces → cookies `tt_access` / `tt_refresh` (jak po loginie hasłem); upsert/find `User` po e-mailu; przy Google path także zapis refresh tokena Sheets do `User.googleRefreshToken` |
| `POST` | `/auth/refresh` | refresh cookie | nowe cookies |
| `POST` | `/auth/logout` | sesja | czyści cookies |
| `GET` | `/auth/me` | sesja (cookie) **lub** Bearer | bieżący użytkownik: `{ user: { id, login, hasSheetsCredential } }`; `hasSheetsCredential: boolean` = obecność credentiala Sheets w DB (**bez** ujawniania tokena / ciphertext); bez haseł / tokenów; do etykiety menu użytkownika i empty `/sheets` |

`POST /auth/register` i Google login poza production są niedostępne. OAuth Google **Sheets** dla kont hasłowych nadal pod `/integrations/sheets/*` (nie mylić z `/auth/google*`).

**Zmiana względem:** brak odczytu bieżącego użytkownika po sesji. Obowiązuje `GET /auth/me` (cookie lub Bearer) → `{ user: { id, login } }`.

**Zmiana względem:** `/auth/me` bez flagi credentiala. Obowiązuje `hasSheetsCredential` (boolean) — bez sekretów w odpowiedzi.

Chronione zasoby (tracking, employers, projects, intervals, statistics, sheets, export, day-feed, start OAuth Sheets) działają w kontekście **zalogowanego** `userId` (cookie lub Bearer klucza użytkownika) — bez wglądu w dane innych użytkowników na tej samej instancji.

### Klucze API

| Metoda | Ścieżka | Auth | Opis |
|--------|---------|------|------|
| `GET` | `/api-keys` | sesja (cookie) | lista **własnych** kluczy: `keyId`, `keyName`, `createdAt` — **bez** plaintextu i **bez** `keyHash` |
| `POST` | `/api-keys` | sesja (cookie) | body `{ keyName }` (wymagany, niepusty); sukces: meta rekordu + **jednorazowy** plaintext w odpowiedzi; max **3** klucze na `userId` (4. create → odrzucenie); `keyName` **globalnie unikalny** (kolizja → konflikt) |
| `DELETE` | `/api-keys/:keyId` | sesja (cookie) | usunięcie **własnego** klucza; obcy / nieistniejący `keyId` → błąd |

Bearer **nie** jest dozwolony na `/api-keys*`. BFF = cienkie proxy tych ścieżek (Zod + forwarding cookies).

**Zmiana względem:** brak powierzchni HTTP zarządzania kluczami; Bearer z env. Obowiązuje CRUD `/api-keys` tylko cookie oraz Bearer = klucz użytkownika z DB.

### Tracking

| Metoda | Ścieżka | Opis |
|--------|---------|------|
| `POST` | `/tracking/start` | body: `projectId` + opcjonalne `taskId`; `taskId` musi należeć do projektu i **nie** być soft-deleted; 403 gdy aktywna sesja |
| `POST` | `/tracking/pause` | domyka interval `work`, otwiera `pause` |
| `POST` | `/tracking/resume` | domyka `pause`, otwiera `work` z **odziedziczonym** `taskId` z ostatniego zamkniętego `work` tej sesji; **bez** body wyboru taska |
| `POST` | `/tracking/stop` | domyka otwarty interval + `stoppedAt`; enqueue sync (payload z DB obejmuje nazwę taska sesji, nie ID) |
| `POST` | `/tracking/manual` | ręczne dodanie **zamkniętej** sesji pracy: body `projectId` + `startedAt` / `stoppedAt` + **`from` / `to`** (granice bieżącej doby lokalnej klienta) + **opcjonalne** `taskId` (walidacja jak przy `start`: task projektu, nie soft-deleted; brak / `null` → Interval bez taska); `from` **wcześniejszy** niż `to`; oba czasy sesji ∈ `[from, to]`; `startedAt` **wcześniejszy** niż `stoppedAt`; commit Tracking zatrzymany + jeden zamknięty Interval `work` → enqueue `sheets.sync-row` → emisja day-feed; 403 przy aktywnej sesji (jak drugi `start`); overlap z istniejącym interwałem użytkownika → błąd walidacji |
| `GET` | `/tracking/active` | aktywna sesja lub pusty wynik |
| `PATCH` | `/tracking/:trackingId` | edycja sesji: body `startedAt` / `stoppedAt` → przeliczenie czasu pracy; **bez** zmiany projektu; enqueue `sheets.update-row` |
| `DELETE` | `/tracking/:trackingId` | usunięcie sesji (+ intervali); enqueue `sheets.delete-row` |

Pause/resume to operacje na sesji, nie osobne zasoby REST. Mutacje `PATCH`/`DELETE` służą widokowi `/summary`. `POST /tracking/manual` służy `/home` (uzupełnienie zapomnianego czasu) — omija lifecycle start→stop, ale zostaje pełnoprawnym Trackingiem w SSOT.

**Zmiana względem:** start tylko z `projectId`; resume bez dziedziczenia taska. Obowiązuje: opcjonalny `taskId` przy starcie; dziedziczenie przy resume.

**Zmiana względem:** mutacje tylko przez lifecycle start/pause/resume/stop oraz `PATCH`/`DELETE /tracking/:trackingId`. Obowiązuje także `POST /tracking/manual` (zamknięta sesja) oraz `DELETE /intervals/:intervalId` (sekcja Interwały).

**Zmiana względem:** `POST /tracking/manual` **bez** `taskId`. Obowiązuje opcjonalne `taskId` (walidacja jak `start`).

### Interwały / podsumowanie

| Metoda | Ścieżka | Opis |
|--------|---------|------|
| `GET` | `/intervals` | log intervali z filtrami, **paginacją** i wyborem rozmiaru strony |
| `DELETE` | `/intervals/:intervalId` | usunięcie wskazanego **zamkniętego** Interval (scoped do właściciela `userId`); trigger UI: `/home` **lub** `/summary` (bez nowego zasobu); otwarty (`endedAt == null`) → błąd walidacji; jeśli to **ostatni** interval w sesji Tracking → kasuje Tracking + enqueue `sheets.delete-row`; jeśli w sesji zostają inne intervale → przeliczenie `startedAt` / `stoppedAt` / czasu pracy sesji + enqueue `sheets.update-row`; brak Sheet → DB OK bez joba; po commitcie — emisja day-feed (gdy dotyczy bieżącej doby) |

**Query (filtry):**

| Parametr | Opis |
|----------|------|
| `projectId` | opcjonalnie |
| `employerId` | opcjonalnie |
| `type` | `work` \| `pause` (opcjonalnie) |
| `from` | początek zakresu dat (UTC), opcjonalnie |
| `to` | koniec zakresu dat (UTC), opcjonalnie |

**Query (paginacja):**

| Parametr | Opis |
|----------|------|
| `page` | numer strony (od 1); domyślnie `1` |
| `pageSize` | liczba wierszy na stronę; dozwolone wartości ustalone w API (np. 10 / 25 / 50); wybór także w UI `/summary` |

**Odpowiedź (semantyka):** lista elementów strony + meta paginacji (`page`, `pageSize`, `totalItems` / `totalPages` lub równoważne).  
**Element listy:** nazwa projektu, nazwa pracodawcy, typ interwału, czas trwania, data — spójnie z widokiem podsumowania; oraz opcjonalne **`taskId`** / **`taskName`** (`null` / brak → UI „—”; preferuj `taskName` z join, gdy rekord Task istnieje — także soft-deleted).

### Employers / projects

Standardowy CRUD:

- `GET/POST /employers`, `GET/PATCH/DELETE /employers/:id` — body/view zwykłego pracodawcy: nazwa + opcjonalne **`note`** (nullable string; pominięcie / `null` / pusty ≡ brak notatki; **nie** wymagane przy create/update)
- `GET/POST /projects`, `GET/PATCH/DELETE /projects/:id`

**Zmiana względem:** kontrakt employer bez `note`. Obowiązuje opcjonalne `note` end-to-end (DB → API → BFF → FE).

**Body create projektu (`POST /projects`):** **nazwa** wymagana; **`employerId` opcjonalne**; flaga **`self`** (boolean, domyślnie `false`); opcjonalne **`stack`** oraz **`githubUrl`** (poprawny URL; **bez** limitu domeny `github.com`); opcjonalne nested **`tasks[]`** (`taskName` wymagane, `taskDescription` opcjonalne). Brak wartości / puste `githubUrl` → `null` w persistence. Projekt bez tasków jest dozwolony.

Semantyka powiązania z pracodawcą przy create:

| Stan | Body / wynik |
|------|----------------|
| Zwykły employer | `employerId` = id z katalogu; `self` false / pominięte |
| Bez pracodawcy | brak `employerId` (lub równoważnie „bez pracodawcy” z UI) → `employerId = null` w persistence |
| Projekt własny | `self: true` → API wiąże systemowy Employer `self` użytkownika (tworzy lazy przy pierwszym użyciu); zbędny / obcy `employerId` odrzucany lub ignorowany wg normy SPEC |

BFF przy włączonym switchu „projekt własny” ustawia `self: true` (cienkie mapowanie UI→flaga; bez resolve ID w BFF).

**Body update projektu (`PATCH /projects/:id`):** parzystość pól z create — nazwa, `self` / employer, `stack`, `githubUrl` oraz opcjonalne nested `tasks[]`. Semantyka pól w body:
- **Pominięcie** pola `tasks` → zadania projektu **nietknięte** (brak synchronizacji listy).
- Body zawierające **wyłącznie** `tasks[]` → poprawne; synchronizuje listę zadań, **nie** modyfikuje metadanych projektu.
- Usunięcie taska z listy w `tasks[]` = **soft delete** (rekord zostaje; Interval zachowuje `taskId`).
Odczyt tasków: z GET projektu / listy. Osobne endpointy CRUD Task poza zasobem projektu: **poza zakresem** — powierzchnie UI (w tym modal „Zadania”) korzystają z istniejącego `PATCH`.

**Zmiana względem:** „pola wymagane (nazwa, employer)” oraz „`PATCH /projects` bez nowej semantyki `self`”. Obowiązuje: nazwa wymagana; pracodawca opcjonalny; `self: true` = projekt własny; PATCH z semantyką create + opcjonalna synchronizacja `tasks[]` (pominięcie = bez zmian zadań; sam `tasks[]` = bez zmian metadanych).

Create projektu → efekt uboczny: enqueue **create spreadsheet**.  
`PATCH /projects/:id` przy **rzeczywistej** zmianie nazwy i Sheet `active` → efekt uboczny: enqueue **`sheets.update-spreadsheet-title`** (tytuł Spreadsheet = nowa nazwa). **Bez** enqueue przy samym PATCH bez zmiany `name` / bez Sheet `active`. **Bez** aktualizacji komórek nazwy projektu w już zapisanych wierszach.  
Delete projektu → **bez** enqueue delete spreadsheet; efekt uboczny = Sheet → status **`archived`** (orphan); Spreadsheet Google zostaje; Taski projektu → soft delete; intervale zostają.

### Zarządzanie arkuszami (`/sheets`)

| Metoda | Ścieżka | Opis |
|--------|---------|------|
| `GET` | `/sheets` | lista metadanych Sheet ze statusem `active` / `archived`; **opcjonalna** paginacja query (dual-mode) |
| `DELETE` | `/sheets/:sheetId` | delete wg statusu: `active` = odpięcie + Google + metadane; `archived` = tylko Google + metadane (**bez** weryfikacji projektu) |

**Query (paginacja, opcjonalna):**

| Parametr | Opis |
|----------|------|
| `page` | numer strony (od 1); poza zakresem — pusta strona / meta spójna z `GET /intervals` |
| `pageSize` | dozwolone: `10` / `25` / `50` / `100` (ta sama allowlista co intervale) |

**Dual-mode odpowiedzi:**

| Query | Odpowiedź |
|-------|-----------|
| Brak `page` **i** `pageSize` | pełna tablica metadanych Sheet jak dotychczas (`SheetView[]`) |
| Oba obecne (`page` + `pageSize`) | `{ items, meta }` — `meta`: `page`, `pageSize`, `totalItems`, `totalPages`, **`totalActive`** (liczba Sheet `status=active`); pozycje z polem licznika zsynchronizowanych sesji (np. `syncedSessionCount`) — dla `archived`: `null` / pominięcie z obowiązkiem UI **„—”**; **bez** wywołania Google |
| Tylko jeden z parametrów | błąd walidacji (bez domyślania drugiego) |

Paginację i wyliczenie „Wierszy” / `totalActive` egzekwuje **api** (query → DB). BFF: cienkie proxy z forwardingiem `page`/`pageSize` i nowych pól — bez reguł biznesowych w BFF. UI `/sheets` zawsze woła tryb z query (patrz `frontend_ux.md`). **Zakaz** live Google przy `GET /sheets`.

**Zmiana względem:** `GET /sheets` = wyłącznie pełna lista bez query. Obowiązuje dual-mode powyżej; tryb bez parametrów zostaje dla klientów spoza UI `/sheets`.

**Zmiana względem:** meta bez `totalActive` / pozycji bez licznika synced. Obowiązuje `totalActive` + pole wierszy z DB; empty Google — `frontend_ux.md` + `hasSheetsCredential`.

### Eksport

| Metoda | Ścieżka | Opis |
|--------|---------|------|
| `GET` | `/export` | generuje plik **`.xlsx` on-demand**; query: `projectId` / `employerId` / `from` / `to` (łączone, opcjonalne); bez trwałego magazynu |

### SSE — feed dnia

| Metoda | Ścieżka | Opis |
|--------|---------|------|
| `GET` | `/events/day-feed` | strumień SSE zdarzeń feedu dnia dla `/home` (interwały bieżącej doby lokalnej, wszystkie projekty) |

**Payload (`DayFeedInterval` / upsert):** ten sam kształt co element listy dnia — m.in. projekt, pracodawca, typ, czasy, oraz opcjonalne **`taskId`** / **`taskName`** (`null` / brak → UI „—”). Upsert SSE niesie te same pola taska co snapshot / lista. **Bez** osobnego endpointu HTTP „szczegóły odcinka” — Dialog Ribbon czyta feed + panel trackingu.

**Zmiana względem:** feed / `GET /intervals` bez ekspozycji Task. Obowiązuje opcjonalne `taskId` + `taskName` w day-feed i pozycjach listy.

### Statystyki (agregaty)

| Metoda | Ścieżka | Opis |
|--------|---------|------|
| `GET` | `/statistics/day` | agregat **bieżącej doby lokalnej** zalogowanego użytkownika (ta sama semantyka doby co feed dnia): suma czasu `work`, suma czasu `pause`; lista per projekt (nazwa + suma `work` + suma `pause` + uporządkowane segmenty typ `work`\|`pause` + czas w ms); **bez** liczby interwałów; auth cookie/Bearer; izolacja per `userId`; agregacja z istniejących interwałów w DB (bez osobnego magazynu) |
| `GET` | `/statistics/summary` | agregat **zamkniętych** interwałów zalogowanego użytkownika: suma czasu `work`, suma czasu `pause`, lista per projekt (nazwa + suma `work`); **bez** liczby interwałów; **bez** wymogu `pause` per projekt ani segmentów w tym etapie; auth cookie/Bearer; izolacja per `userId`; agregacja z istniejących interwałów w DB (bez osobnego magazynu) |
| `GET` | `/statistics/stats` | odczyt **wyłącznie** pod widok `/stats`: jeden response gotowy do wizualizacji (KPI, rankingi, mix, heatmapa dzień×godzina, anatomia sesji, kontekst projektu/pracodawcy, tabela okresów, serie czasowe we **wszystkich** ziarnach `daily` / `weekly` / `monthly` / `all`); czasy w **ms**; auth cookie/Bearer; izolacja per `userId`; tylko zamknięte interwały (`endedAt` ustawione); strefa **`Europe/Warsaw`** (IANA; DST); klient **nie** podaje `timeZone`; query `from` / `to` nadal ISO-8601 UTC; agregacja z istniejących interwałów w DB (bez osobnego magazynu) |

**Query (`GET /statistics/summary` — filtry treściowe, opcjonalne):** te same pola co lista `GET /intervals` **bez** paginacji: `projectId`, `employerId`, `type`, `from`, `to`. **Brak** tych parametrów → pełna historia zamkniętych interwałów użytkownika. **Z** filtrami → wszystkie pasujące zamknięte interwały (**nie** strona tabeli). `page` / `pageSize` **nie** należą do tego endpointu. Kontrakt `GET /statistics/day` i `GET /statistics/summary` **bez zmian**.

**Query (`GET /statistics/stats`):** `projectId`, `employerId`, `taskId`, `type` (`work` \| `pause`), `from`, `to`. Dodatkowo kubełki bez FK: projekty bez pracodawcy oraz interwały bez taska — **osobne flagi query, nie UUID**. Klient **nie** podaje `timeZone`. Granice doby, tygodnia ISO (start **poniedziałek**) i miesiąca liczone w **`Europe/Warsaw`**. Brak dat po stronie UI i tak defaultuje do bieżącego miesiąca (`Europe/Warsaw`) — klient wysyła `from`/`to` tego miesiąca. Historia katalogu: soft-deleted projekty i taski **zostają** w agregatach (nazwa z DB). Selecty filtrów: projekty / taski z historii użytkownika w zakresie, nie tylko aktywny katalog. Ziarno wykresu **nie** jest query drugiego endpointu — payload niesie wszystkie ziarna; UI przełącza lokalnie.

**Payload wysokiego poziomu (`GET /statistics/stats`, ms):** KPI (suma `work`, suma `pause`, łącznie, udział przerw, liczba zamkniętych sesji Tracking, liczba zamkniętych interwałów `work`/`pause`, liczba dni aktywnych, średnia `work` na dzień aktywny, średni i najdłuższy czas `work` sesji); szeregi `work` / `pause` / łącznie w kubełkach; mix i rankingi projekt / pracodawca (w tym `self` / „projekt własny” oraz brak pracodawcy) / task (w tym brak taska); heatmapa dzień tygodnia × godzina startu, czas `work`; anatomia sesji (średnia liczba pauz i odcinków `work` na sesję, udział przerw, kubełki długości sesji); kontekst przy filtrze projektu albo pracodawcy (KPI wycinka, mix podrzędny, udział wycinka w `work` użytkownika w tym samym zakresie dat); tabele okresów / projektów / pracodawców / tasków / sesji — bez mutacji. **Bez** schematu implementacyjnego. **Bez** nowego procesu / kolejki.

**Zmiana względem:** „ten etap = tylko endpoint dzienny”. Obowiązuje `GET /statistics/day` **oraz** `GET /statistics/summary` wg powyżej (kontrakt **bez zmian**). UI `/home` nie wylicza sum z feedu; UI `/summary` nie sumuje wierszy tabeli ani stron — czyta gotowy agregat `summary`.

**Zmiana względem:** dalsze `/statistics/*` i trasa `/stats` poza tym etapem. Obowiązuje `GET /statistics/stats` pod widok `/stats`; `/stats` w zakresie etapu. UI `/stats` **nie** składa metryk z `GET /intervals` ani z `day` / `summary`.

**Zmiana względem:** `GET /statistics/summary` bez query / niezależny od filtrów listy (zawsze cała historia). Obowiązuje opcjonalne filtry treściowe jak lista; brak = pełna historia; paginacja bez wpływu.

**Zmiana względem:** `GET /statistics/day` per projekt = tylko suma `work`. Obowiązuje także suma `pause` + uporządkowane segmenty (typ + ms) — spójnie z `data_flow.md` 6a′; `summary` bez cichego rozszerzenia o te same segmenty. Prezentacja duration `HH:MM:SS` na `/home` **nie** zmienia kontraktu day / intervals (nadal ms).

### Integracja Sheets (OAuth)

| Metoda | Ścieżka (kształt) | Opis |
|--------|-------------------|------|
| `GET`/`POST` | `/integrations/sheets/...` | start OAuth i callback; **nie** login UI |

Szczegóły ścieżek start/callback doprecyzowuje implementacja przy zachowaniu prefiksu `/integrations/sheets`.

### Operacje

| Metoda | Ścieżka | Auth | Opis |
|--------|--------|------|------|
| `GET` | `/health` | nie | m.in. ping DB |
| `GET` | `/metrics` | nie | Prometheus text |

---

## 2. BFF (Next.js)

- Lokalizacja: `apps/frontend/src/app/api/**`.
- Rola: przekazać cookie / odpowiedź z Nest; **podstawowa walidacja Zod** wejścia.
- Przy rejestracji: BFF sprawdza zgodność hasło / powtórzone hasło przed proxy; może lustrzać politykę złożoności hasła z `auth_security.md` (jak mismatch); API = SoT odrzucenia. API dostaje tylko e-mail + hasło (bez pola confirm).
- **Nie** implementuje reguł trackingu, max 1 sesji ani syncu Sheets.
- Ścieżki lustrzane względem API (auth, **api-keys** (`GET`/`POST`/`DELETE`), tracking w tym `POST /tracking/manual`, employers, projects, intervals w tym `DELETE /intervals/:intervalId`, statistics, sheets w tym forwarding query `page`/`pageSize` na `GET /sheets`, export, …). SSE: proxy lub bezpośrednie podłączenie UI do API zgodnie z ograniczeniami EventSource / cookie — bez reguł domenowych w BFF. Odczyty agregatów: cienkie proxy BFF → `GET /statistics/day`, BFF → `GET /statistics/summary` oraz lustro BFF → `/api/statistics/stats` (`GET /statistics/stats`; Zod + forward query; zero reguł domenowych). Ręczne create / delete interwału: Zod + proxy; **zero** reguł syncu Sheets w BFF. Lista arkuszy: forwarding query paginacji bez logiki biznesowej w BFF. Klucze API: Zod + proxy; limity / unikalność egzekwuje API.

---

## 3. Kolejka pg-boss (wewnętrzna)

Publikacja z api; konsumpcja w workerze. Nazwy i retry ze shared:

| Kolejka | Trigger | Payload (rdzeń) |
|---------|---------|-----------------|
| `sheets.sync-row` | stop trackingu **albo** `POST /tracking/manual` | `{ trackingId }` |
| `sheets.create-spreadsheet` | create projektu | `{ projectId }` |
| `sheets.update-spreadsheet-title` | PATCH projektu: zmiana `name` + Sheet `active` | `{ projectId }` |
| `sheets.update-row` | edycja sesji Tracking **albo** delete Interval gdy w sesji zostają inne intervale | `{ trackingId }` |
| `sheets.delete-row` | usunięcie sesji Tracking **albo** delete ostatniego Interval sesji | `{ trackingId }` |
| `sheets.delete-spreadsheet` | delete z `/sheets` (nie delete projektu) | `{ sheetId, spreadsheetId }` (+ opcjonalnie `projectId` gdy `active`) |

Retry: limit / delay / backoff jak w kontrakcie shared (`SHEETS_JOB_RETRY`).  
Odzyskiwanie utraconych synców po stop: sweeper workera (nie osobna kolejka publiczna).

---

## 4. Google Sheets (adapter)

Worker woła port:

| Operacja | Sens |
|----------|------|
| `createSpreadsheet` | arkusz per projekt (szablon z ukrytym `Tracking.id` + kolumna Task); tytuł = nazwa projektu |
| `deleteSpreadsheet` | wyłącznie ze ścieżki zarządzania arkuszami (`/sheets`) |
| `updateSpreadsheetTitle` | tytuł Spreadsheet = bieżąca nazwa projektu (po PATCH `name`) |
| `appendSessionRow` | wiersz po stop (czas **pracy** sesji; kolumny m.in. nazwa projektu, pracodawca, **taskName**, start, stop); Google: zapis przez `values.update` na koniec listy — **nie** `values.append` przy ukrytej A (`sheets_integracja.md`); nazwa metody / job `sheets.sync-row` bez zmian |
| `updateSessionRow` | aktualizacja wiersza po edycji Tracking (lookup po ukrytym id; w tym Task) |
| `deleteSessionRow` | usunięcie wiersza po delete Tracking (lookup po ukrytym id) |

Sheets ≠ źródło prawdy. Niepowodzenie syncu / update / delete wiersza nie cofa mutacji w DB; `isSynced` / sweeper opisują dostarczenie po stop.

---

## Założenia dla klientów

1. UI polega na cookie sesyjnych przez BFF (w tym zarządzanie kluczami API); MCP / machine na `Authorization: Bearer` z kluczem użytkownika (hash w DB) — bez CRUD `/api-keys` przez Bearer.
2. Drugi `start` przy aktywnej sesji → **403** + envelope z komunikatem.
3. Podsumowanie UI czyta **`GET /intervals`**, nie Sheets; **Usuń Interval** z tabeli → `DELETE /intervals/:intervalId` (ten sam kontrakt co z `/home`); po sukcesie refresh listy + refetch `GET /statistics/summary`. Mutacje całej sesji Tracking (`PATCH`/`DELETE /tracking/:trackingId`) — Faza 9.
4. Feed dnia na `/home` przez **SSE** (`GET /events/day-feed`), bez pollingu jako kanonu; ręczne create / delete interwału → te same mutacje HTTP (`POST /tracking/manual`, `DELETE /intervals/:intervalId`) + emisja feedu; delete Interval wołany także z UI `/summary`.
5. Statystyki dzienne na `/home` z **`GET /statistics/day`** (BFF → API; w tym `pause` + segmenty per projekt); UI nie sumuje feedu lokalnie ani nie buduje segmentów z listy; po zdarzeniu SSE — ponowny odczyt agregatu.
6. Statystyki na `/summary` z **`GET /statistics/summary`** (BFF → API) z tymi samymi filtrami treściowymi co lista (bez `page`/`pageSize`); UI nie sumuje tabeli / stron; przy braku filtrów — pełna historia; refetch przy zmianie filtrów treściowych oraz po Usuń Interval.
7. Widok `/stats` czyta wyłącznie **`GET /statistics/stats`** (BFF → `/api/statistics/stats`); UI nie liczy metryk z listy interwałów; default zakresu po stronie klienta = bieżący miesiąc (`Europe/Warsaw`); kontrakt `day` / `summary` bez zmian.
8. Format dat w arkuszach może być prezentacyjny; kontrakt API pozostaje UTC ISO-8601.
