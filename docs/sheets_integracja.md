---
wersja: 10
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-13
---

# Integracja Google Sheets — Time Tracking App

Efekt uboczny po sesji i lifecycle arkusza per projekt. Przepływy: `data_flow.md`. Auth tokenów: `auth_security.md`. Norma: `spec/SPEC-SHEETS.md`.

## Rola

- Google Sheets **nie** jest SSOT — tylko eksport / rozliczenia.
- Wywołania Google **tylko z workera** przez `SheetsPort`.
- Api: zapis DB + enqueue; BFF/UI: zero Google API.

## Lista UI `/sheets` = wyłącznie DB

- Render listy arkuszy, readoutów PageHead (**Aktywne** / **Wszystkie**) i kolumny **„Wiersze”** = odczyt z PostgreSQL przez `GET /sheets` (tryb paginacji) — **zakaz** live Google / `rowCount` z Spreadsheet API przy `GET /sheets`.
- **Aktywne** = liczba Sheet ze `status=active` (meta `totalActive`). **Wszystkie** = `totalItems` paginacji.
- **„Wiersze”:** dla `active` = liczba `Tracking` z `isSynced=true` powiązanych z `projectId` arkusza; dla `archived` = w UI zawsze **„—”** (orphan: `projectId = null`, `projectName` denormalizowane zostaje w DB).
- Odczyt listy z DB **nie** wymaga credentiala Sheets. Credential jest potrzebny do mutacji sync / OAuth — empty state bez Google vs pusta lista: `frontend_ux.md` (flaga `hasSheetsCredential` w `GET /auth/me`).
- **Zmiana względem:** domniemanie, że lista / liczniki wierszy mogą pochodzić z Google. Obowiązuje wyłącznie DB powyżej.

## Port i adaptery

| Element | Miejsce |
|---------|---------|
| Kontrakt `SheetsPort` + nazwy kolejek + `SHEETS_JOB_RETRY` | `packages/shared` |
| Adapter Google (`googleapis`) | `apps/worker/src/sheets/` |
| `MockSheetsAdapter` | ten sam katalog; testy i lokalnie |

Przełącznik: **`SHEETS_ADAPTER=mock|google`** (env).

Operacje portu: `createSpreadsheet`, `deleteSpreadsheet`, **`updateSpreadsheetTitle`**, `appendSessionRow`, **`updateSessionRow`**, **`deleteSessionRow`**.

## Joby

| Kolejka | Trigger | Payload |
|---------|---------|---------|
| `sheets.sync-row` | stop trackingu **albo** ręczne create zamkniętej sesji (`POST /tracking/manual`) | `{ trackingId }` |
| `sheets.create-spreadsheet` | create projektu | `{ projectId }` |
| `sheets.update-spreadsheet-title` | `PATCH /projects/:id` przy **rzeczywistej** zmianie `name` + Sheet `active` | `{ projectId }` |
| `sheets.update-row` | edycja sesji Tracking (`/summary`) **albo** delete Interval gdy w sesji zostają inne intervale | `{ trackingId }` |
| `sheets.delete-row` | usunięcie sesji Tracking (`/summary`) **albo** delete ostatniego Interval sesji | `{ trackingId }` |
| `sheets.delete-spreadsheet` | delete arkusza z `/sheets` | `{ sheetId, spreadsheetId }` (+ opcjonalnie `projectId` gdy `active`) |

**Zmiana względem:** „`sync-row` tylko po timer stop” / update/delete-row tylko z mutacji Tracking na `/summary`. Obowiązuje te same joby także po `POST /tracking/manual` oraz po `DELETE /intervals/:intervalId` (lookup wiersza nadal po `Tracking.id`).

**Zmiana względem:** wcześniejsza reguła „delete projektu → `sheets.delete-spreadsheet`”. Obowiązuje: delete projektu **nie** enqueue’uje delete spreadsheet — Sheet przechodzi w status **`archived`** (orphan); Spreadsheet Google zostaje. Delete spreadsheet wyłącznie ze ścieżki zarządzania arkuszami (`/sheets`).

**Zmiana względem:** brak joba przy zmianie nazwy projektu. Obowiązuje: `sheets.update-spreadsheet-title` aktualizuje **tytuł** Spreadsheet Google do bieżącej nazwy projektu z DB. **Bez** przepisywania kolumny „nazwa projektu” w już zapisanych wierszach sesji (świadome odłożenie — osobna norma / Faza 9 nie jest wymagana do tytułu).

Retry: limit / delay / backoff jak w shared. Odzysk syncu po stop: sweeper (`isSynced=false`).

## Statusy Sheet i delete z UI

| Status | Znaczenie |
|--------|-----------|
| `active` | Projekt powiązany istnieje; Sheet ↔ Project 1:1 |
| `archived` | Orphan po delete projektu; brak żywego powiązania projektu; Spreadsheet Google nadal istnieje jako archiwum |

Delete z `/sheets`:

| Status | Semantyka |
|--------|-----------|
| `active` | Odpięcie od projektu w DB + usunięcie Spreadsheet w Google + usunięcie metadanych Sheet; rekordy projektu / trackingów **zostają** |
| `archived` | **Bez** weryfikacji projektu w DB; **tylko** usunięcie Spreadsheet w Google + usunięcie metadanych Sheet (zniknięcie z listy) |

## Szablon arkusza (v1)

Przy `createSpreadsheet` powstaje arkusz z **szablonem bez wykresów**: wiersz nagłówków pod kolumny syncu (poniżej), w tym kolumna **Task**. Bez dashboardów / chartów w v1.

**Bez** automatycznej migracji nagłówków / backfillu kolumny Task w już utworzonych Spreadsheet — norma dotyczy nowego szablonu i nowych zapisów wg zaktualizowanego portu.

## Wiersz sesji (`appendSessionRow` / update / delete)

Kolumny (kolejność ustalona w adapterze, semantyka stała):

| Kolumna | Źródło | Widoczność |
|---------|--------|------------|
| **Tracking.id** | id sesji z DB | **Niewidoczne** dla użytkownika końcowego (ukryta kolumna lub równoważny mechanizm szablonu); lookup update/delete wiersza |
| Nazwa projektu | z DB przy syncu | widoczna |
| Nazwa pracodawcy | z DB przy syncu; systemowy `self` → wartość prezentacyjna **„projekt własny”**; brak employerа (`null`) → puste / brak nazwy (nie „projekt własny”) | widoczna |
| **Task** (`taskName`) | nazwa taska sesji z DB (**nie** ID); brak taska na sesji → **pusta** komórka; soft-deleted Task → nadal **nazwa** z DB (historia) | widoczna |
| Start | z sesji; **format prezentacyjny lokalny** | widoczna |
| Stop | z sesji; **format prezentacyjny lokalny** | widoczna |
| Czas pracy | z `workDurationMs` (prezentacja czytelna, np. hh:mm:ss) | widoczna |

**Zmiana względem:** wcześniejszy zestaw kolumn bez Task. Obowiązuje: kolumna Task (`taskName`) w szablonie i w wierszu sesji.

Pauzy **nie** tworzą osobnych wierszy rozliczeniowych. Wiersz pozostaje **wierszem sesji Tracking** (jedna spójna nazwa taska dzięki dziedziczeniu przy resume). Kontrakt wejścia portu nadal niesie ISO/`workDurationMs` — formatowanie prezentacyjne jest w adapterze Google. `updateSessionRow` / `deleteSessionRow` identyfikują wiersz wyłącznie po ukrytym `Tracking.id`. UI `/summary` nadal czyta DB, nie Sheets jako SoT.

### Zapis nowego wiersza (`appendSessionRow` → adapter Google)

Nazwa portu `appendSessionRow` zostaje (semantyka „dopisz wiersz sesji”); w adapterze Google **nie** wolno używać `spreadsheets.values.append`, gdy kolumna `Tracking.id` jest ukryta. API `append` pomija ukryte kolumny przy detekcji tabeli — wartości przesuwają się (UUID ląduje pod „Nazwa projektu”).

Obowiązujący HOW: odczyt końca zajętej listy (np. długość kolumny A / równoważny zakres) → `values.update` na **jawny** zakres wiersza obejmujący kolumnę A i kolumny prezentacyjne — ten sam mechanizm zapisu na zakres, który już działa przy `updateSessionRow`.

**Bez** automatycznej migracji / heal już przesuniętych wierszy w istniejących Spreadsheet (cleanup ręczny poza tą normą). Lookup update/delete po ukrytym id bez zmian.

## OAuth i credentials

- **SoT:** refresh token per `userId` w **`User.googleRefreshToken`** (zaszyfrowany at-rest; klucz w env). App client secrets (`GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`) nadal w `.env`. Redirect: Connect Sheets → `GOOGLE_REDIRECT_URI`; Google login → `GOOGLE_LOGIN_REDIRECT_URI`. `.env.google` nie jest SoT.
- **Konta Google-login (production):** przy flow `/auth/google` + callback — jeden consent (identity + Sheets) zapisuje / odnawia `User.googleRefreshToken`. Użytkownik, który właśnie zalogował się Google z scope Sheets, **nie** musi osobno klikać „Połącz Sheets” dla pierwszego credentiala.
- **Konta e-mail+hasło:** flow HTTP pod `/integrations/sheets/*` (api) — start w kontekście zalogowanego użytkownika (bez zmian względem Connect Sheets).
- **Zmiana względem:** „tokeny w `.env` (v1, single-user)” oraz „jedyny zapis tokena przez `/integrations/sheets/*`”. Obowiązuje: ten sam SoT kolumny; dwa dozwolone źródła zapisu (Google login path vs Connect Sheets).
- Create / sync / update / delete spreadsheet i wierszy w kontekście **właściciela** projektu / trackingu / sheet; worker resolve właściciela zasobu i używa wyłącznie jego credentiala — bez cudzego tokena i bez fallbacku do globalnego env.
- Brak `googleRefreshToken` u właściciela = błąd tej operacji (brak credentiali), nie „cichy” fallback.
- Worker używa credentials właściciela przy `SHEETS_ADAPTER=google`.

## Niezawodność

Stop w DB najpierw (`isSynced=false`) → enqueue → sukces → `isSynced=true`. Błąd Google nie cofa stopu. Analogicznie: mutacja Tracking / ręczne create / delete Interval w DB najpierw → enqueue sync/update/delete wiersza; błąd Google nie cofa mutacji DB.

## Poza v1

Wykresy w szablonie, Sheets jako odczyt podsumowania UI, Google API z api/BFF.  
Masowy rewrite kolumny nazwy projektu w istniejących wierszach po rename projektu (osobna decyzja; **nie** część joba tytułu).
