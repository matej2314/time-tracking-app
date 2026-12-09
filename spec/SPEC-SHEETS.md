---
wersja: 9
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-09
---

# SPEC — Integracja Sheets

## Cel / zakres względem dokumentacji

Norma implementacji Google Sheets wg `docs/sheets_integracja.md`. Orkiestracja stop/sync i mutacji wierszy: `docs/data_flow.md`, `SPEC-KOMUNIKACJA.md`. Tokeny: `docs/auth_security.md`.

## Wymagania

F-1. Jedyny kontrakt wyjścia do arkuszy: `SheetsPort` w `packages/shared`; implementacje wyłącznie w `apps/worker/src/sheets/`.

F-2. Wybór adaptera: env **`SHEETS_ADAPTER=mock|google`**; Google przez **`googleapis`**. Adapter Google używa refresh tokena **właściciela zasobu** (User / `userId`), nie współdzielonego pliku env jako SoT.

**Zmiana względem:** wcześniejsza norma auth tokenów „v1 = `.env` / single-user”. Obowiązuje credential per właściciel z `User.googleRefreshToken` (`SPEC-PERSISTENCE.md`, `SPEC-BEZPIECZENSTWO.md`).

F-3. Joby Sheets: `sheets.sync-row`, `sheets.create-spreadsheet`, `sheets.update-spreadsheet-title`, `sheets.update-row`, `sheets.delete-row`, `sheets.delete-spreadsheet` + retry jak `SHEETS_JOB_RETRY`. Trigger `sheets.sync-row` = stop trackingu **albo** ręczne create zamkniętej sesji (`POST /tracking/manual`). Trigger `sheets.update-row` = edycja Tracking **albo** delete Interval gdy w sesji zostają inne intervale. Trigger `sheets.delete-row` = usunięcie Tracking **albo** delete ostatniego Interval sesji. Lookup wiersza nadal po ukrytym `Tracking.id`. **Bez** nowych nazw kolejek.

Zmiana względem: wcześniejsze F-3 ograniczające zestaw do trzech jobów oraz triggera `sheets.delete-spreadsheet` przy delete projektu. Obowiązuje: delete spreadsheet **wyłącznie** ze ścieżki zarządzania arkuszami (`/sheets`); delete projektu **nie** enqueue’uje tego joba.

**Zmiana względem:** F-3 bez joba tytułu. Obowiązuje `sheets.update-spreadsheet-title` przy zmianie nazwy projektu (Sheet `active`) wg `docs/sheets_integracja.md` / `docs/data_flow.md`.

**Zmiana względem:** F-3 z triggerami sync/update/delete-row wyłącznie po timer stop / mutacjach Tracking z `/summary`. Obowiązuje te same joby także po `POST /tracking/manual` i `DELETE /intervals/:intervalId` wg `docs/sheets_integracja.md`.

F-4. `appendSessionRow` / `updateSessionRow` zapisują wiersz z kolumnami: **ukryte `Tracking.id`**, nazwa projektu, nazwa pracodawcy, **task (`taskName`, nie ID)**, start, stop, czas pracy — czasy w arkuszu **prezentacyjne lokalne**; bez wierszy pauz. Kolumna nazwy pracodawcy: systemowy Employer `self` → wartość prezentacyjna **„projekt własny”**; brak employerа (`null`) → puste / brak nazwy (**nie** „projekt własny”). Kolumna Task: brak taska na sesji → **pusta** komórka; soft-deleted Task → nadal **nazwa** z DB. `updateSessionRow` / `deleteSessionRow` identyfikują wiersz po ukrytym `Tracking.id`.

Zmiana względem: wcześniejsze F-4 bez kolumny `Tracking.id` i bez mutacji wiersza.

**Zmiana względem:** założenie zawsze niepustej nazwy pracodawcy z CRUD / konwencji ręcznego `self`. Obowiązuje mapowanie etykiety wg `docs/sheets_integracja.md`.

**Zmiana względem:** F-4 bez kolumny Task. Obowiązuje `taskName` w wierszu sesji wg `docs/sheets_integracja.md`.

F-4a. Adapter Google dla `appendSessionRow` zapisuje **nowy** wiersz wyłącznie przez `values.update` (lub równoważny zapis na **jawny** zakres wiersza obejmujący ukryte `Tracking.id`); najpierw odczyt końca zajętej listy (np. długość kolumny A). **Zakaz** `spreadsheets.values.append` przy ukrytej kolumnie A. Nazwa portu `appendSessionRow` i job `sheets.sync-row` **bez** zmian. **Bez** auto-migracji / heal już przesuniętych wierszy.

**Zmiana względem:** wcześniejsze założenie / praktyka zapisu nowego wiersza przez `values.append`. Obowiązuje update na wyliczony indeks wg `docs/sheets_integracja.md`.

F-5. `createSpreadsheet` zakłada **szablon z nagłówkami** pod te kolumny (w tym kolumna Task oraz mechanizm niewidoczności `Tracking.id` dla użytkownika końcowego); **tytuł** Spreadsheet = nazwa projektu; **bez wykresów** w v1. **Bez** normy automatycznej migracji nagłówków / backfillu kolumny Task w już utworzonych Spreadsheet.

F-5a. `updateSpreadsheetTitle` ustawia tytuł Spreadsheet Google na bieżącą nazwę projektu z DB. Trigger: `PATCH /projects/:id` przy **rzeczywistej** zmianie `name` **oraz** Sheet statusu `active` powiązanym z projektem — api enqueue `sheets.update-spreadsheet-title` `{ projectId }` **po** commitcie DB. Brak Sheet `active` / brak zmiany nazwy → **bez** enqueue. Operacja **nie** przepisuje kolumny nazwy projektu w istniejących wierszach sesji. Fail-soft: błąd Google / brak credentiala właściciela **nie** cofa PATCH projektu.

**Zmiana względem:** brak normy tytułu po rename. Obowiązuje F-5a; rewrite wierszy poza tą normą.

F-6. Brak wywołań Google API z procesu api, BFF i frontendu.

F-7. Niepowodzenie Sheets nie cofa `stoppedAt`, mutacji Tracking, ręcznego create / delete Interval ani `PATCH` projektu w DB; `isSynced` / sweeper opisują dostarczenie po stop / manual create.

F-8. Metadane Sheet mają status **`active`** | **`archived`**. Delete projektu → Sheet `archived` (orphan), Spreadsheet Google zostaje. Delete z `/sheets`: `active` = odpięcie od projektu + usunięcie Spreadsheet + usunięcie metadanych (projekt/trackingi zostają); `archived` = usunięcie Spreadsheet + metadanych **bez** weryfikacji projektu w DB.

F-9. Brak credentiala właściciela (`googleRefreshToken` null / brak deszyfracji) = błąd **tej** operacji; **zakaz** fallbacku do tokena innego usera albo legacy `.env.google`.

F-10. Zapis / odnowienie `User.googleRefreshToken` może pochodzić z: (a) callbacku Connect Sheets `/integrations/sheets/*` (konta hasłowe / uzupełnienie credentiali), **albo** (b) callbacku Google login `/auth/google/callback` (production; ten sam SoT kolumny). Connect Sheets pozostaje wymagany dla kont hasłowych bez credentiala. Google-login path **nie** jest jedynym, ani wykluczającym, zapisem tokena.

**Zmiana względem:** założenie, że wyłącznie `/integrations/sheets/*` zapisuje refresh token. Obowiązuje dwa źródła zapisu wg `docs/sheets_integracja.md`.

## Norma implementacji

### Wzorce i decyzje

- Handler joba ładuje dane z DB (projekt, employer, tracking, **task / taskName**) → resolve właściciela (`userId`) → deszyfracja jego `googleRefreshToken` → mapuje na input portu / wiersz; update/delete wiersza po ukrytym id.
- Mock używany w testach CI; Google w środowisku z OAuth + tokenem właściciela w DB.
- Format lokalny dat/czasu: spójna strefa/konwencja w adapterze (jedna funkcja formatująca).
- Operacje portu: `createSpreadsheet`, `deleteSpreadsheet`, `updateSpreadsheetTitle`, `appendSessionRow`, `updateSessionRow`, `deleteSessionRow`.
- `appendSessionRow` (adapter Google): odczyt końca listy → `values.update` na jawny zakres z kolumną A; **nie** `values.append` przy ukrytej A (F-4a).
- Handler `sheets.update-spreadsheet-title`: ładuje projekt + Sheet `active` → resolve właściciela → `updateSpreadsheetTitle`; brak Sheet `active` w momencie joba = no-op sukces (idempotentnie).

### Wolno

- Trzymać `MockSheetsAdapter` obok adaptera Google.
- Rozszerzyć prezentację duration (np. `1h 02m`) bez zmiany semantyki `workDurationMs` w porcie.
- Uzupełniać metadane Sheet w DB po udanym create (status `active`).
- Ukryć kolumnę `Tracking.id` w szablonie Google (lub równoważny mechanizm), o ile worker nadal może po niej lookupować.
- Używać tego samego wzorca zapisu na jawny zakres przy fallbacku „brak wiersza” w ścieżkach sync / update (bez szkodliwego `append` API).

### Nie wolno

- Syncować intervali `pause` jako osobnych wierszy rozliczeniowych.
- Czytać podsumowanie UI z Sheets.
- Wołać `googleapis` spoza workera.
- Wymagać wykresów / bogatego dashboardu w szablonie v1.
- Enqueue `sheets.delete-spreadsheet` przy delete projektu.
- Używać tokena innego użytkownika albo legacy `.env.google` jako fallback.
- Zmieniać nazw kolejek bez aktualizacji docs komunikacji / data_flow / tego SPEC.
- Wymagać weryfikacji projektu w DB przy delete Sheet w statusie `archived`.
- Używać `spreadsheets.values.append` w adapterze Google przy ukrytej kolumnie `Tracking.id` (F-4a).

### Zatwierdzony stack (obszar)

- `googleapis` (adapter Google).
- pg-boss (joby).
- Port i stałe w `@time-tracking/shared`.

## Kryteria akceptacji

- [ ] Przy `SHEETS_ADAPTER=mock` testy workera / sync / update / delete wiersza przechodzą bez sieci Google.
- [ ] Create projektu (ścieżka z jobem) tworzy arkusz z wierszem nagłówków zgodnym z kolumnami F-4 (w tym ukryte id + Task).
- [ ] Po stop + udanym sync: wiersz zawiera projekt, nazwę pracodawcy (lub „projekt własny” / puste przy `null`), **taskName** (lub puste przy braku taska; soft-deleted → nazwa z DB), start/stop lokalne, czas pracy oraz ukryte `Tracking.id`; `isSynced=true`.
- [ ] Po syncu nowego wiersza: UUID w kolumnie A (ukrytej), nazwa projektu w kolumnie prezentacyjnej — **bez** przesunięcia o jedną kolumnę; unit adaptera Google asercuje `values.update` na zakres od A oraz **brak** wywołania `values.append` (F-4a).
- [ ] Po edycji/usunięciu Tracking **oraz** po delete Interval (update-row / delete-row wg reguły ostatniego): job aktualizuje/usuwa wiersz po ukrytym id; błąd Google nie cofa mutacji DB.
- [ ] Po `POST /tracking/manual`: enqueue `sheets.sync-row` jak po stopie; błąd Google nie cofa DB.
- [ ] Delete projektu ustawia Sheet `archived` i **nie** woła delete spreadsheet.
- [ ] Delete z `/sheets` dla `active` i `archived` zgodny z F-8.
- [ ] Job Google przy braku `googleRefreshToken` właściciela kończy się błędem konfiguracji / braku credentiali — bez fallbacku globalnego.
- [ ] Review zależności: brak `googleapis` w frontend / BFF jako ścieżka runtime UI.
- [ ] Brak wykresów w kodzie szablonu create v1.
- [ ] Po Google login (production) albo Connect Sheets wartość SoT leży w `User.googleRefreshToken` (ciphertext).
- [ ] Po `PATCH` nazwy projektu ze Sheet `active`: enqueue `sheets.update-spreadsheet-title`; mock/Google ustawia tytuł = nowa nazwa; błąd Google nie cofa PATCH; bez enqueue gdy nazwa bez zmian lub brak Sheet `active`.

## Poza zakresem

- Wykresy i zaawansowane formatowanie arkusza.
- Automatyczna migracja nagłówków / backfill kolumny Task w istniejących Spreadsheet.
- Auto-migracja / heal wierszy już przesuniętych przez historyczne `values.append` przy ukrytej A.
- Rewrite kolumny nazwy projektu w już zapisanych wierszach sesji po rename projektu.
- Migracja tokena z `.env.google` (wymagany ponowny OAuth).
- Sheets jako SSOT.
