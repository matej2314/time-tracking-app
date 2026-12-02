---
wersja: 4
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-02
---

# SPEC — Komunikacja / I/O

## Cel / zakres względem dokumentacji

Norma implementacji powierzchni z `docs/dokumentacja_komunikacji.md` oraz orkiestracji z `docs/data_flow.md`. Bez redefinicji architektury procesów (`docs/architektura.md`, `SPEC-GRANICE.md`).

## Wymagania

F-1. Publiczny kontrakt HTTP Nest obejmuje: auth (`POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`), tracking, CRUD employers/projects, `GET /intervals`, OAuth Sheets pod `/integrations/sheets/*`, `GET /health`, `GET /metrics`.

Zmiana względem: wcześniejsze F-1 wymieniające auth (cookie) bez jawnego `POST /auth/register`.

F-2. Błędy HTTP API zwracają JSON: `{ statusCode, message, code? }` — jeden kształt dla walidacji, auth i błędów biznesowych mapowanych na HTTP (w tym konflikt limitu 1 użytkownika przy register).

F-3. UI (przez BFF) używa cookies `tt_access` / `tt_refresh`; klient MCP / API machine używa `Authorization: Bearer <token>`. Oba mechanizmy chronią te same zasoby chronione (poza health/metrics). Sukces `POST /auth/register` **nie** ustawia cookies.

F-4. BFF waliduje wejście (Zod) i proxy’uje; **zero** reguł domenowych trackingu / syncu. Przy rejestracji BFF sprawdza równość hasło / powtórzone hasło przed proxy; API nie przyjmuje pola confirm.

F-5. Joby Sheets wyłącznie o nazwach `sheets.sync-row`, `sheets.create-spreadsheet`, `sheets.delete-spreadsheet` z payloadami zgodnymi ze shared; publikacja z api, obsługa w workerze przez port.

F-6. `GET /health` i `GET /metrics` są dostępne bez auth.

F-7. Po `stop`: najpierw trwały commit w DB (`stoppedAt`, domknięty interval, `isSynced=false`), potem enqueue sync; brak transakcyjnego outboxa w v1.

F-8. Niepowodzenie joba / Google **nie** cofa zatrzymanej sesji w DB; dostarczenie domyka `isSynced` albo odzyskuje sweeper.

F-9. Podsumowanie / historia intervali wyłącznie przez `GET /intervals` z DB — nie z Google Sheets.

F-10. Sweeper jest wewnętrzny (worker); nie jest publiczną powierzchnią HTTP.

F-11. `GET /intervals` obsługuje paginację: query `page`, `pageSize` oraz meta w odpowiedzi (`page`, `pageSize`, `totalItems` / `totalPages` lub równoważne); UI `/summary` eksponuje wybór `pageSize`.

## Norma implementacji

### Wzorce i decyzje

- Controllery Nest cienkie; mapowanie wyjątków domenowych → envelope w jednym filterze / warstwie HTTP.
- Pause/resume/stop/start jako akcje na zasobie trackingu, nie osobne encje REST.
- Filtry i paginacja `GET /intervals` egzekwowane w api (query → zapytanie DB), nie w BFF jako „biznes”.
- OAuth Sheets izolowany od login/hasło UI (osobny prefiks ścieżek).
- Orkiestracja stop/sync/sweeper zgodna z `docs/data_flow.md` (kolejność commit → enqueue; fail-soft na Sheets).

### Wolno

- Lustrzane route’y BFF 1:1 do Nest dla ścieżek używanych przez UI.
- Opcjonalne `code` w envelope przy błędach, które UI/MCP rozróżniają (np. aktywna sesja).
- Memory driver kolejki w testach, o ile nazwy jobów i semantyka enqueue zostają.
- Ponowne enqueue z sweepra dla `isSynced=false` po stopie.

### Nie wolno

- Logować ani zwracać haseł, refresh tokenów w body na success path login (cookies / Bearer według klienta).
- Wołać Google API z BFF lub api (tylko worker + port).
- Publikować jobów Sheets pod innymi nazwami niż w shared bez aktualizacji docs komunikacji i tego SPEC.
- Traktować odpowiedź Sheets jako źródło prawdy dla `GET /intervals`.
- Enqueue sync **przed** trwałym zapisem stopu albo cofać stop przy błędzie Sheets.
- Wystawiać osobnego „MCP-only” hosta w tym repo jako wymóg v1.
- Wystawiać HTTP endpointu „uruchom sweeper” jako część kontraktu produktu v1.

### Zatwierdzony stack (obszar)

- NestJS HTTP + ValidationPipe / DTO (class-validator) na granicy api.
- Next.js Route Handlers jako BFF + Zod.
- pg-boss; kontrakt kolejek w `@time-tracking/shared`.
- Prometheus text na `/metrics`; health przez Terminus (lub równoważny check DB).

## Kryteria akceptacji

- [ ] Dokumentowane ścieżki auth/tracking/CRUD/intervals/health/metrics istnieją lub mają jawny plan dojścia spójny z tym SPEC przy lukach względem stanu wyjściowego (`/intervals`, OAuth Sheets).
- [ ] Test/smoke: błąd biznesowy (np. drugi start) zwraca JSON z `statusCode` i `message`.
- [ ] BFF nie zawiera przejść sesji ani enqueue Sheets.
- [ ] Worker konsumuje trzy kolejki Sheets; api tylko enqueue.
- [ ] `/health` i `/metrics` odpowiadają bez cookie i bez Bearer.
- [ ] Próba syncu pauzy jako osobnego wiersza rozliczeniowego Sheets jest sprzeczna z kontraktem (sync = wynik pracy sesji).
- [ ] Test/scenariusz: po stopie rekord ma `isSynced=false` zanim job zakończy sukces; błąd adaptera nie usuwa `stoppedAt`.
- [ ] Odczyt podsumowania nie woła SheetsPort ani Google.
- [ ] `GET /intervals` z `page`/`pageSize` zwraca stronę i meta; niedozwolony `pageSize` → błąd walidacji.

## Poza zakresem

- Implementacja serwera MCP.
- Pełna specyfikacja kolumn arkusza Google (poza semantyką appendSessionRow).
- Transakcyjny outbox.
- Webhooki, CLI, wersjonowanie `/api/v1` (brak prefiksu wersji w v1, o ile docs nie zmienią).
