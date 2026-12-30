---
wersja: 28
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-30
---

# Przepływy danych — Time Tracking App

Jak dane i komendy przechodzą przez procesy. Kontrakty ścieżek: `dokumentacja_komunikacji.md`. Pojęcia: `dictionary.md`. Sheets: `sheets_integracja.md`. Auth flows: `auth_security.md`. UI trasy: `frontend_ux.md`.

## Mapa procesów (skrót)

```text
UI ──BFF──► API ──enqueue──► Worker ──SheetsPort──► Google Sheets
 │            │                 │
 │            └──── PostgreSQL (SSOT) ────┘
 ├── SSE ◄── API (feed dnia /home)
 ├── BFF ──► GET /statistics/day (agregat doby /home)
 ├── BFF ──► GET /statistics/summary (agregat /summary; opcjonalne filtry treściowe)
 ├── BFF ──► GET /statistics/stats (agregat widoku /stats)
 └── BFF ──► GET /statistics/admin (tabela użytkowników; tylko cookie, tylko admin)
```

---

## 1. Login UI (e-mail + hasło)

```mermaid
sequenceDiagram
  participant UI
  participant BFF
  participant API
  participant DB
  UI->>BFF: POST /auth/login (login, hasło)
  BFF->>API: proxy + walidacja Zod
  API->>DB: weryfikacja użytkownika
  API-->>BFF: Set-Cookie tt_access, tt_refresh
  BFF-->>UI: cookies w odpowiedzi
```

Sesja auth = stan runtime zalogowania. Refresh / logout idą tą samą ścieżką BFF → API. Login hasłem **nie** ustawia credentiali Sheets.

**MCP / machine:** bez cookies — `Authorization: Bearer <plaintext>` prosto na API; weryfikacja hasha w `ApiKeys` → subject = `userId` właściciela (te same zasoby chronione, poza `/api-keys*`).

---

## 1c. Klucze API — zarządzanie (cookie) i Bearer lookup

```text
UI → BFF → GET/POST/DELETE /api-keys → API → DB (ApiKeys)
```

| Operacja | Auth | Efekt |
|----------|------|--------|
| List | cookie | własne rekordy: `keyId`, `keyName`, `createdAt` — bez plaintext / `keyHash` |
| Create | cookie | body `{ keyName }` → hash do DB + **jednorazowy** plaintext w odpowiedzi; max 3 / user; `keyName` globalnie unikalny |
| Delete | cookie | tylko własny `keyId` |

```text
Klient machine/MCP → API (Authorization: Bearer <plaintext>)
  → lookup / weryfikacja keyHash w ApiKeys → subject userId
  → chronione zasoby w kontekście właściciela
```

CRUD `/api-keys*` **nie** przyjmuje Bearer. Brak API key w env jako SoT wejścia.

**Zmiana względem:** „jeden API key z env / Bearer bez izolacji per user”. Obowiązuje per-user klucze w DB + cookie-only zarządzanie.

---

## 1b. Google login UI (tylko production)

```mermaid
sequenceDiagram
  participant UI
  participant API
  participant DB
  participant Google
  UI->>API: GET /auth/google (start)
  API->>Google: redirect OAuth (identity + Sheets)
  Google-->>API: GET /auth/google/callback (kod)
  API->>DB: find/upsert User po e-mailu; zapis User.googleRefreshToken
  API-->>UI: Set-Cookie tt_access, tt_refresh
```

- Pierwszy login z nieznanym e-mailem → auto-create `User` (`passwordHash` może być `null`).
- E-mail już w DB → logowanie do **istniejącego** konta (bez drugiego rekordu).
- Sukces → **te same** cookies `tt_*` co po `POST /auth/login`.
- Przy Google path: jeden consent identity + Sheets → ciphertext w `User.googleRefreshToken` (bez osobnego „Połącz Sheets” do pierwszego credentiala).
- Poza production ścieżki niedostępne (dev/test: seed / login hasłem).

---

## 1a. Rejestracja (tylko production)

```mermaid
sequenceDiagram
  participant UI
  participant BFF
  participant API
  participant DB
  UI->>BFF: POST register (e-mail, hasło, powtórzone hasło)
  BFF->>BFF: walidacja zgodności haseł (Zod)
  alt mismatch haseł
    BFF-->>UI: odrzucenie (bez wywołania API)
  else zgodne
    BFF->>API: POST /auth/register (e-mail, hasło)
    API->>DB: hash (PasswordHasher) + zapis user (bez limitu liczby kont)
    API-->>BFF: sukces bez Set-Cookie
    BFF-->>UI: sukces
    UI->>UI: przejście na /
  end
```

Na ścieżce register **nie** ma cookies sesji. Po sukcesie użytkownik loguje się osobno (`POST /auth/login`). Poza production endpoint i UI rejestracji niedostępne / nieaktywne. Konflikt **409** przy kolizji unikalnego e-mail/login **oraz** gdy e-mail jest dokładnie równy `ADMIN_EMAIL_ADDRESS` (ta sama odpowiedź 409 co zajęty adres).

**Zmiana względem:** konflikt rejestracji wyłącznie przy kolizji unikalnego e-mail/login. Obowiązuje także odrzucenie adresu admina tą samą odpowiedzią **409**.

---

## 2. Tracking: start → pause → resume → stop

Źródło prawdy: DB. UI trzyma tylko **segment** (licznik bieżącego odcinka).

```mermaid
stateDiagram-v2
  [*] --> Work: start (projectId, opcjonalnie taskId)
  Work --> Pause: pause
  Pause --> Work: resume (dziedziczy taskId)
  Work --> [*]: stop
  Pause --> [*]: stop
```

| Krok | DB | UI |
|------|----|----|
| `start` | Nowy tracking + otwarty interval `work`; body: `projectId` + opcjonalne `taskId` (musi należeć do projektu i **nie** być soft-deleted) | Segment work od zera; opcjonalny select aktywnych tasków projektu |
| `pause` | Domknięcie `work`, otwarcie `pause` | Reset → segment pause |
| `resume` | Domknięcie `pause`, otwarcie `work` z **odziedziczonym** `taskId` z ostatniego zamkniętego `work` tej sesji; bez body wyboru taska | Reset → segment work (nie suma sesji); **bez** UI wyboru taska |
| `stop` | Domknięcie otwartego intervala, `stoppedAt`, `isSynced=false` | Koniec licznika; nowy task dopiero przy kolejnym `start` |

Drugi `start` przy aktywnej sesji → **403** (bez zapisu). Zamknięcie przeglądarki **nie** kończy trackingu.

**Zmiana względem:** start wyłącznie z `projectId` / resume bez semantyki taska. Obowiązuje: opcjonalny `taskId` przy starcie; dziedziczenie przy resume.

---

## 3. Stop → sync Sheets

Kolejność v1 (bez outboxa transakcyjnego):

1. **Commit** w API: stan stop + `isSynced = false`.
2. **Enqueue** `sheets.sync-row` `{ trackingId }`.
3. Worker: `appendSessionRow` — payload budowany z DB: czas **pracy** sesji; wiersz z ukrytym `Tracking.id`, nazwą projektu, nazwą pracodawcy, **nazwą taska** sesji (nie ID; brak taska → pusta komórka; soft-deleted → nadal nazwa z DB), start, stop → przy sukcesie `isSynced = true`. Adapter Google zapisuje nowy wiersz przez `values.update` na koniec listy (nie `values.append` przy ukrytej kolumnie A) — norma: `sheets_integracja.md`.

```mermaid
sequenceDiagram
  participant API
  participant DB
  participant Q as pg-boss
  participant W as Worker
  participant G as Google Sheets
  API->>DB: stop + isSynced=false (commit)
  API->>Q: enqueue sync-row
  Q->>W: job
  W->>G: appendSessionRow
  W->>DB: isSynced=true
```

Niepowodzenie Google / joba **nie** cofa `stoppedAt`. Utrata enqueue → sweeper.

---

## 3a. Edycja / usunięcie Tracking → wiersz Sheets

Źródło: mutacje z `/summary` (poziom sesji Tracking; pola edycji: `startedAt` / `stoppedAt` → przeliczenie czasu pracy; bez zmiany projektu sesji).

| Zdarzenie | DB (commit najpierw) | Kolejka | Worker |
|-----------|----------------------|---------|--------|
| Edycja sesji | Aktualizacja Tracking (+ intervale wg reguł domeny) | `sheets.update-row` `{ trackingId }` | `updateSessionRow` po ukrytym `Tracking.id` (w tym kolumna Task z nazwą z DB) |
| Usunięcie sesji | Usunięcie Tracking (+ powiązanych intervali) | `sheets.delete-row` `{ trackingId }` | `deleteSessionRow` po ukrytym `Tracking.id` |

Fail-soft jak przy stop: błąd Google **nie** cofa mutacji DB.

Po udanej mutacji dnia bieżącego API może emitować zdarzenie SSE do klientów feedu `/home`.

---

## 3b. Ręczne dodanie zamkniętej sesji (`POST /tracking/manual`)

Źródło: `/home` — uzupełnienie zapomnianego czasu pracy w **bieżącej dobie lokalnej** (omija lifecycle start→stop).

```text
UI → BFF → POST /tracking/manual → API → DB (Tracking zatrzymany + zamknięty work)
                                    → enqueue sheets.sync-row
                                    → emisja day-feed / SSE
UI (po SSE) → BFF → GET /statistics/day (refetch agregatu)
```

| Krok | Reguła |
|------|--------|
| Body | `projectId` + `startedAt` / `stoppedAt` + **`from` / `to`** (granice bieżącej doby lokalnej klienta, jak feed/stats) + **opcjonalne** `taskId` (walidacja jak `start`; brak → null) |
| Walidacja | `from` **wcześniejszy** niż `to`; oba czasy sesji ∈ `[from, to]`; `startedAt` **wcześniejszy** niż `stoppedAt`; overlap z istniejącym interwałem użytkownika → odrzucenie walidacyjne |
| Aktywna sesja | jak drugi `start` → **403** + envelope |
| DB | transakcja: Tracking z `stoppedAt` + jeden zamknięty Interval `work`; `isSynced=false` gdy sync dotyczy |
| Sheets | ten sam `sheets.sync-row` co po stopie (gdy arkusz podpięty); fail-soft — błąd Google nie cofa DB |
| Feed / stats | emisja day-feed → istniejący refetch `GET /statistics/day` na `/home` |

**Zmiana względem:** body manual **bez** `taskId`. Obowiązuje opcjonalne `taskId` (walidacja jak `start`).

---

## 3c. Usunięcie interwału (`DELETE /intervals/:intervalId`)

Źródło UI: button **Usuń** na wierszu **zamkniętego** Interval — z `/home` („Interwały dobowe”) **albo** z `/summary` (tabela historii). Semantyka HTTP **bez** nowego endpointu. Nie mylić z `DELETE /tracking/:trackingId` (cała sesja Tracking — Faza 9).

```text
UI (/home lub /summary) → BFF → DELETE /intervals/:intervalId → API → DB (+ enqueue update/delete-row)
UI /home (po sukcesie, gdy dotyczy doby) → SSE day-feed → refetch GET /statistics/day
UI /summary (po sukcesie) → refresh GET /intervals + refetch GET /statistics/summary
```

| Przypadek | DB (commit najpierw) | Kolejka | Po sukcesie |
|-----------|----------------------|---------|-------------|
| Ostatni Interval w sesji | Usunięcie Interval + Tracking | `sheets.delete-row` `{ trackingId }` | `/home`: emisja day-feed → refetch stats dnia; `/summary`: refresh listy + refetch „Statystyk” |
| Zostają inne Intervale | Usunięcie Interval; przeliczenie `startedAt` / `stoppedAt` / czasu pracy sesji Tracking | `sheets.update-row` `{ trackingId }` | j.w. |

Ownership: tylko Interval należący do `userId` właściciela. **Otwarty** Interval (`endedAt == null`, np. aktywna sesja) → **odrzucenie walidacyjne** (bez mutacji DB / enqueue / feed). Fail-soft jak przy mutacjach Tracking: błąd Google **nie** cofa DB. Lookup wiersza Sheets nadal po `Tracking.id`. Brak Sheet na projekcie → commit DB OK, **bez** enqueue update/delete-row.

---

## 4. Sweeper

Worker okresowo znajduje trackingi ze `isSynced = false` (po stopie) bez skutecznego dostarczenia i ponownie publikuje / dokańcza sync. To **wewnętrzna** orkiestracja — nie osobna powierzchnia HTTP.

---

## 5. Projekt → arkusz / taski

| Zdarzenie | Kolejka / efekt DB | Efekt |
|-----------|--------------------|--------|
| `POST /projects` (sukces w DB) | nested `tasks[]` (opcjonalne); `sheets.create-spreadsheet` `{ projectId }` | Projekt + taski w DB; worker tworzy Spreadsheet (szablon z kolumną Task) + metadane Sheet (`active`) |
| `PATCH /projects/:id` | nested zarządzanie taskami; usunięcie z listy = **soft delete** (Interval zachowuje `taskId`); pełna semantyka pól jak create (w tym `self` / employer); przy **zmianie `name`** i Sheet `active` → enqueue `sheets.update-spreadsheet-title` `{ projectId }` | Update rekordu; worker ustawia **tytuł** Spreadsheet = nowa nazwa z DB. **Bez** rewrite kolumny nazwy projektu w istniejących wierszach. Brak Sheet `active` / brak zmiany nazwy → **bez** enqueue tytułu |
| `DELETE /projects/:id` | **Bez** enqueue `sheets.delete-spreadsheet` | Sheet → **`archived`** (orphan); Spreadsheet Google zostaje; Taski projektu → soft delete; intervale i `taskId` zostają |

Fail-soft przy create / update tytułu: stan projektu w DB pozostaje SSOT; dostarczenie asynchroniczne + retry. Brak `googleRefreshToken` właściciela = błąd **tej** operacji (jak inne joby Google), nie cofnięcie PATCH.

**Zmiana względem:** PATCH bez semantyki `self` / bez nested tasków; delete bez soft delete tasków. Obowiązuje: pełna parzystość create/edit + soft delete tasków.

**Zmiana względem:** „PATCH projektu bez enqueue Sheets”. Obowiązuje enqueue tytułu przy zmianie nazwy + Sheet `active`; rewrite wierszy poza tą normą.

---

## 5a. Delete arkusza z `/sheets`

| Status Sheet | Orkiestracja |
|--------------|--------------|
| `active` | Commit: odpięcie od projektu + usunięcie metadanych Sheet → enqueue `sheets.delete-spreadsheet` → worker usuwa Spreadsheet w Google. Projekt / trackingi **zostają**. |
| `archived` | **Bez** lookupu / weryfikacji projektu w DB. Commit: usunięcie metadanych Sheet → enqueue delete spreadsheet → worker usuwa Spreadsheet w Google. |

---

## 6. Podsumowanie (odczyt)

```text
UI → BFF → GET /intervals?filtry → API → DB → lista intervali
```

**Nie** czyta Google Sheets. Filtry: projekt, pracodawca, typ, zakres dat (UTC). Mutacje sesji: sekcja 3a.

---

## 6a. Feed dnia na `/home` (SSE)

```text
UI ──EventSource──► API GET /events/day-feed  ──►  strumień zdarzeń
UI ──BFF (opcjonalny snapshot)──► API ──► DB (interwały bieżącej doby)
```

- Zakres: **wszystkie** projekty / interwały **bieżącej doby lokalnej**.
- Kolejność prezentacji: **najnowszy zakończony na górze**.
- Transport: **SSE** — bez pollingu jako kanonu.
- Nowa doba lokalna = pusta lista (do pojawienia się nowych zdarzeń).
- Emisja m.in. po domknięciu interwału / stopie oraz po mutacjach trackingu dnia bieżącego.
- Kształt `DayFeedInterval` / upsert: jak lista dnia — w tym opcjonalne `taskId` / `taskName` (spójnie z `GET /intervals`); **bez** osobnego HTTP „details”.

---

## 6a′. Statystyki dzienne na `/home` (agregat)

```text
UI → BFF → GET /statistics/day → API (moduł statistics) → DB (agregacja interwałów bieżącej doby)
```

- Granice bieżącej doby lokalnej (`from` / `to` klienta) **te same** co w feedzie (sekcja 6a), ale inna zasada włączania odcinków: agregat bierze każdy zamknięty odcinek (`work` i `pause`) nachodzący na `[from, to]` i liczy tylko część w tych granicach (sumy doby, sumy per projekt, czasy segmentów).
- Feed bez zmian: pokazuje odcinki rozpoczęte w danej dobie, więc odcinek sprzed północy liczy się w sumach, a na liście go nie ma.
- **Zmiana względem:** „ta sama semantyka doby co feed” i liczenie pełnej długości odcinka.
- Odpowiedź na poziomie doby: suma `work`, suma `pause` (bez liczby interwałów).
- Lista per projekt: nazwa + suma `work` + suma `pause` + **uporządkowane segmenty** (typ `work` \| `pause` + czas w ms) — pod pasek „Projekty” jak Ribbon na `/home`.
- UI **nie** wylicza sum ani segmentów z elementów feedu — czyta gotowy agregat.
- Po zdarzeniu SSE feedu dnia: **ponowny** odczyt `GET /statistics/day` (BFF → API). Kontrakt transportu SSE feedu **bez zmian**.
- Brak nowych tabel — agregacja z istniejących interwałów.
- `GET /statistics/summary` / sekcja 6a″ — **bez** wymogu tych samych segmentów / `pause` per projekt w tym etapie.

---

## 6a″. Statystyki na `/summary` (agregat pod filtrami treściowymi)

```text
UI (/summary) → BFF → GET /statistics/summary?[filtry treściowe] → API (moduł statistics) → DB (agregacja zamkniętych interwałów użytkownika)
```

- Zakres: **zamknięte** interwały zalogowanego użytkownika. Opcjonalne query jak lista `/intervals` (bez paginacji): `projectId`, `employerId`, `type`, `from`, `to`. **Brak** tych parametrów → agregat **całej** historii zamkniętych interwałów. **Z** filtrami → agregat **wszystkich** pasujących zamkniętych interwałów (**nie** bieżąca strona tabeli).
- `page` / `pageSize` **nie** wchodzą do `GET /statistics/summary`.
- Kształt odpowiedzi jak przy dziennym: suma `work`, suma `pause`, lista per projekt (nazwa + suma `work`); bez liczby interwałów; **bez** cichego rozszerzania o segmenty day / „Łącznie”.
- UI **nie** sumuje wierszy listy `GET /intervals` ani stron paginacji — czyta gotowy agregat; refetch przy zmianie filtrów treściowych oraz po Usuń Interval.
- Osobny od przepływu 6a′ / SSE refetch na `/home` — bez mieszania transportów.
- Prezentacja duration na `/home` (`HH:MM:SS`) **nie** zmienia payloadu `GET /statistics/day` / day-feed / intervals (nadal ms).

**Zmiana względem:** `GET /statistics/summary` bez query / bez powiązania z filtrami listy (zawsze pełna historia). Obowiązuje te same filtry treściowe co lista; brak filtrów = pełna historia.

---

## 6a‴. Widok `/stats` (agregat analityczny)

```text
UI (/stats) → BFF → GET /statistics/stats?[filtry] → API (moduł statistics) → DB (agregacja zamkniętych interwałów; cięcie doby i godzin w Europe/Warsaw; katalog projektów pod liczbę projektów w grupach ogólnych)
```

- Osobny od przepływu 6a′ (`day`) i 6a″ (`summary`). Transport bez zmian: BFF → API → DB.
- Zakres KPI i bloków sekcji 2–4: **zamknięte** sesje (`stoppedAt`) i interwały (`endedAt`) zalogowanego użytkownika; otwarty odcinek aktywnej sesji **nie** wchodzi. Interwał wchodzi, gdy **nachodzi** na `[from, to]`; czas liczony po przycięciu. Interwał przez północ **dzieli się** na doby `Europe/Warsaw`. Heatmapa rozkłada `work` na wszystkie godziny odcinka. Strefa granic doby / tygodnia ISO / miesiąca: **`Europe/Warsaw`**. Query `from` / `to` — ISO-8601 UTC. Klient **nie** podaje `timeZone`. Grupy **„Statystyki ogólne”** liczą całą historię zamkniętej pracy oraz katalog projektów i **nie** stosują tego zakresu query.
- Zmiana filtrów / zakresu → **ponowny** odczyt `GET /statistics/stats`. Grupy ogólne w odpowiedzi **nie** zależą od query zakresu ani treści; pozostałe grupy nadal respektują query. Payload po filtrze niesie godziny dni nowego wycinka.
- Przełączenie ziarna serii „Podział czasu pracy” (`daily` / `weekly` / `monthly` / `all`) → **lokalnie** z już pobranego payloadu; **nie** jest drugim endpointem. Porównanie okresu liczy serwer.
- Rozwijanie i zwijanie **czterech** sekcji wykresów `/stats` jest lokalne w UI; **nie** jest drugim endpointem i **nie** ponawia `GET /statistics/stats`.
- Wybór dnia w **„Regularność”** i powrót do heatmapy tygodnia buttonem resetu są lokalne w UI; **nie** ponawiają `GET /statistics/stats` i **nie** są drugim endpointem (jak ziarno **„Podział czasu pracy”** i zwijanie sekcji).
- UI **nie** buduje widoku z `GET /intervals` ani z `summary` / `day` ani nie składa wykresów ogólnych z katalogu. Payload gotowy pod KPI, grupy ogólne i bloki analityczne, w tym godziny dni zakresu pod widok jednego dnia — **bez** tabel / rankingów jako wymaganego kształtu. Nadal jeden odczyt; bez SSE na `/stats`.

**Zmiana względem:** brak przepływu odczytu `/stats`. Obowiązuje sekcja 6a‴.

**Zmiana względem:** 6a‴ bez reguł nachodzenia / cięcia i z payloadem rankingów. Obowiązuje agregacja nachodzących zamkniętych interwałów, cięcie doby i godzin w `Europe/Warsaw` oraz payload pod bloki analityczne. `day` / `summary` / feed bez zmian.

**Zmiana względem:** payload 6a‴ ze scatterem sesji, stosunkiem pauza/`work` i życiem projektów. Obowiązuje payload pod pozostałe bloki `/stats`; skupienie = histogram odcinków `work`. Transport bez zmian.

**Zmiana względem:** 6a‴ z trzema sekcjami i payloadem bez grup ogólnych. Obowiązuje ten sam transport i jeden odczyt; payload niesie grupy **„Statystyki ogólne”**; zwijanie czterech sekcji zostaje lokalne.

**Zmiana względem:** 6a‴ bez lokalnego przełączenia heatmapy na jeden dzień. Obowiązuje jeden odczyt i lokalny drill-down dnia z payloadu `GET /statistics/stats`. UI nadal nie buduje `/stats` z `GET /intervals` ani z `day` / `summary`.

**Zmiana względem:** powrót lokalny ponownym klikiem dnia. Obowiązuje lokalny reset buttonem; transport i payload bez zmian.

---

## 6a⁗. Widok `/admin` (tabela użytkowników)

```text
UI (/admin) → BFF → GET /statistics/admin → API (moduł statistics) → DB (użytkownicy + liczba nieusuniętych projektów + suma zamkniętego work + koniec ostatniego odcinka work + start otwartej sesji)
```

- Osobny od przepływów 6a′ (`day`), 6a″ (`summary`) i 6a‴ (`/stats`). Kontrakt tych trzech **bez zmian**.
- Auth: sesja **wyłącznie** z cookie. Brak sesji lub `Authorization: Bearer` → **401**; zalogowany nie-admin → **403**. Autoryzacja w API.
- Admin = `User.login` dokładnie równy `ADMIN_EMAIL_ADDRESS` (wielkość liter ma znaczenie). Zmienna nieustawiona lub pusta → nikt nie jest adminem; endpoint → 403 dla zalogowanych, `isAdmin: false` w `GET /auth/me`.
- Odpowiedź: `{ users: [{ userId, email, projectCount, workMs, lastActivityAt, openSessionStartedAt, registeredAt }] }`. Wszyscy użytkownicy (z adminem), od najnowszej rejestracji. `projectCount` = nieusunięte projekty. `workMs` = suma zamkniętych interwałów `work` z całej historii, także z usuniętych projektów; pauza i otwarty interwał poza sumą. `lastActivityAt` = koniec najpóźniejszego zamkniętego interwału `work` z całej historii, także z usuniętych projektów; `openSessionStartedAt` = start niezatrzymanej sesji (praca lub pauza), bez progu wieku; oba ISO-8601 UTC albo `null`. Komórka „Ostatnia aktywność”: otwarta sesja, w przeciwnym razie `lastActivityAt`, w przeciwnym razie „—”. `registeredAt` ISO-8601 UTC; UI pokazuje dni w `Europe/Warsaw`. Godziny w UI z 1 miejscem po przecinku.
- UI **nie** składa tabeli z list użytkowników ani z `GET /statistics/stats`. Bez filtrów, paginacji i mutacji.
- `GET /auth/me` (BFF → API) niesie `isAdmin` — shell pokazuje pozycję **„Admin”** tylko przy `true`. Wartość `ADMIN_EMAIL_ADDRESS` nie idzie do frontendu.

**Zmiana względem:** brak przepływu odczytu `/admin`. Obowiązuje sekcja 6a⁗.

**Zmiana względem:** 6a⁗ bez dat aktywności. Obowiązuje odczyt ostatniego odcinka `work` i otwartej sesji każdego konta.

---

## 6b. Eksport `.xlsx` (on-demand)

```text
UI → BFF → GET /export?filtry → API → DB → plik .xlsx (bez trwałego magazynu)
```

Filtry łączone: `projectId` / `employerId` / zakres dat. Tylko format **`.xlsx`**. Nie woła Google Sheets.

---

## 7. OAuth Sheets — Connect Sheets (skrót)

Dotyczy **kont e-mail+hasło** (oraz uzupełnienia / odnowienia credentiali tam, gdzie Google-login path nie obowiązuje lub nie dostarczył tokena). Konta zalogowane Google w production dostają pierwszy credential w flow **1b** — bez wymogu osobnego „Połącz Sheets”.

```mermaid
sequenceDiagram
  participant UI
  participant API
  participant DB
  participant Google
  UI->>API: GET/POST /integrations/sheets/... (start, sesja UI)
  API->>Google: redirect OAuth
  Google-->>API: callback z kodem
  API->>DB: zaszyfrowany refresh token → User.googleRefreshToken właściciela sesji
  API-->>UI: powiązanie konta arkuszy OK
```

Osobny mechanizm od loginu hasłem; **nie** zastępuje Google login UI. Właściciel arkuszy = użytkownik aplikacji.

**Zmiana względem:** wcześniejszy SoT plikowy (upsert `.env.google` / tokeny w `.env`). Obowiązuje: SoT = kolumna **`User.googleRefreshToken`** (ciphertext); app secrets OAuth nadal w `.env`. Przy jobach Sheets worker resolve właściciela zasobu (`userId`) → odczyt / deszyfracja jego tokena → Google; **bez** fallbacku do globalnego env ani cudzego tokena. Brak wartości = błąd konfiguracji / brak credentiali dla tej operacji.

---

## Świadomie poza tym dokumentem

- Transakcyjny outbox.
- Osobny host / flow „tylko MCP”.
- Sync pauz jako osobnych wierszy rozliczeniowych w Sheets.
- Polling / WebSocket jako kanon feedu dnia.
- Sumowanie feedu dnia wyłącznie po stronie UI zamiast `GET /statistics/day`.
- Sumowanie tabeli `/summary` / stron paginacji zamiast `GET /statistics/summary`.
- Budowanie `/stats` z `GET /intervals` albo z `summary` / `day` zamiast `GET /statistics/stats`.
- Budowanie `/admin` z list kont albo z `GET /statistics/stats` zamiast `GET /statistics/admin`.
- Udostępnianie `GET /statistics/admin` przez Bearer.
- Traktowanie przełączenia ziarna wykresu `/stats` jako drugiego endpointu.
- Trwały magazyn plików eksportu.
