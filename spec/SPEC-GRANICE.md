---
wersja: 15
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-30
---

# SPEC — Granice i monorepo

## Cel / zakres względem dokumentacji

Norma implementacji granic procesów, zależności workspace, warstw, **lokalizacji katalogów**, **brandowanych ID**, **observability** oraz **compose deploy**. Kontekst: `docs/architektura.md`, `docs/architektura_katalogi_pliki.md`, `docs/brand_types.md`, `docs/observability.md`, `docs/deployment.md`, `docs/dokumentacja_koncepcyjna.md`. Bez przepisywania pełnego kontraktu HTTP (to `dokumentacja_komunikacji.md` + `SPEC-KOMUNIKACJA.md`).

## Wymagania

F-1. Repozytorium to monorepo **pnpm workspaces** z procesami `apps/api`, `apps/worker`, `apps/frontend` oraz pakietami `packages/db`, `packages/shared` (bez turbo jako orchestratora buildów).

F-2. Frontend komunikuje się z backendem **wyłącznie** przez warstwę BFF → api. Brak bezpośrednich wywołań workera, Prisma ani Google API z UI.

F-3. Efekty uboczne Google Sheets realizuje **worker** przez port `SheetsPort` (kontrakt w `packages/shared`); api tylko zapisuje stan i **enqueue** jobów.

F-4. Reguły przejść sesji trackingu i liczenia segmentów żyją w **shared i/lub serwisie api**, nie w BFF ani komponentach UI jako źródło prawdy.

F-5. `packages/shared` nie zawiera Zod ani class-validator; walidacja HTTP Nest = class-validator/class-transformer na DTO; walidacja BFF/UI = Zod.

F-6. Układ katalogów docelowych jest zgodny z `docs/architektura_katalogi_pliki.md` (ewolucja od stanu wyjściowego, nie równoległe drzewo „obok”).

F-7. Identyfikatory encji w warstwie domenowej / aplikacyjnej używają brandów z `packages/shared` (`UserId`, `EmployerId`, `ProjectId`, `TaskId`, `SheetId`, `TrackingId`, `TrackingIntervalId`, `ApiKeyId`) zgodnie z `docs/brand_types.md`.

**Zmiana względem:** lista brandów F-7 bez `TaskId`. Obowiązuje `TaskId` na równi z pozostałymi ID encji v1.

**Zmiana względem:** lista brandów F-7 bez `ApiKeyId`. Obowiązuje `ApiKeyId` na równi z pozostałymi ID encji v1.

F-8. Logowanie w **api i workerze** oparte o **pino** (JSON stdout); w api — wydzielony moduł/katalog `logging/` (nie trwały luźny plik w root `src/`); w workerze — równoważna lokalizacja modułowa.

F-9. Oba procesy Nest ekspozytują **Prometheus** `GET /metrics` (api i worker) zgodnie z `docs/observability.md`.

F-10. Stack lokalny: **`docker-compose.dev.yml`** (api + worker + frontend + db + migrate **z seed**); skrypty `dev:stack:*` używają tego pliku; aplikacje budowane z **`apps/*/Dockerfile.dev`** (hot-reload przez bind-mount źródeł + procesy watch).

F-11. Compose produkcyjny/docelowy: root **`docker-compose.yml`** (api + worker + frontend + db + migrate **bez seed**), zgodnie z `docs/deployment.md`; aplikacje z **`apps/*/Dockerfile`**, migracje z **`Dockerfile.migrate`**.

F-12. Jenkins / pipeline VPS **nie** jest wymogiem kompletności monorepo v1 (poza zakresem docs produktu).

F-13. Obrazy **produkcyjne**: runner bez kopiowania całego monorepo; frontend = Next `standalone`; api/worker = artefakt deploy (`pnpm deploy --prod` lub równoważny wycinek) + Prisma Client; migrate = CLI Prisma + schema/migrations. Root **`.dockerignore`** wyklucza m.in. `node_modules`, artefakty builda, testy e2e oraz sekrety z kontekstu builda.
Zmiana względem: wcześniejsze F-10/F-11 i stack Docker (tylko „Dockerfile per app” + split compose, bez rozróżnienia prod slim vs `Dockerfile.dev` / `.dockerignore`).

F-14. Start procesów **api** i **worker**: `ConfigModule.forRoot` + walidacja env (`validateApiEnv` / `validateWorkerEnv`). Po starcie klasy Nest objęte kontraktem konfiguracji (serwisy / kontrolery auth, queue, Sheets OAuth oraz factory adaptera Sheets) **nie** czytają ad-hoc `process.env` dla zmiennych z walidacji — używają **`ConfigService`**. Schemat walidacji api obejmuje **`QUEUE_DRIVER`**: `memory` = kolejka in-process; brak / inna wartość = pg-boss (zgodnie z `docs/deployment.md`). Schemat walidacji api (`validateApiEnv`) obejmuje także opcjonalne **`ADMIN_EMAIL_ADDRESS`**: nieustawiona lub pusta → nikt nie jest adminem; odczyt po starcie przez **`ConfigService`**. W workerze wybór **`SHEETS_ADAPTER`** w factory adaptera pochodzi z wartości ConfigService (`inject` w `useFactory`). **Wyjątek:** gate’y oparte o `NODE_ENV` mogą czytać `process.env.NODE_ENV`. Norma **nie** obejmuje defaultów env w `packages/shared` (np. klucz szyfrowania refresh tokena).

**Zmiana względem:** milczenie SPEC o odczycie env wyłącznie przez `ConfigModule` przy starcie (bez normy `ConfigService` w providerach). Obowiązuje F-14 wg `docs/architektura.md` / `docs/deployment.md`.

**Zmiana względem:** F-14 bez `ADMIN_EMAIL_ADDRESS`. Obowiązuje opcjonalna zmienna w `validateApiEnv` i odczyt przez `ConfigService` wg `docs/deployment.md`.

F-15. Agregacja odczytu `stats` oraz `GET /statistics/admin` zostaje w istniejącym `apps/api/src/statistics/` oraz kontrakcie `packages/shared/src/statistics/` (typy odpowiedzi admin w `packages/shared`). Dopuszczalny odczyt katalogu projektów w tym module pod grupy ogólne (liczba projektów) oraz odczyt użytkowników / projektów / interwałów / otwartych sesji (`Tracking`) pod tabelę `/admin`. **Bez** nowego brand ID, **bez** nowego procesu, **bez** nowej tabeli. Dopuszczalny feature folder frontendu pod widok `/stats` oraz `/admin` zgodny z `docs/architektura_katalogi_pliki.md` — bez nowego drzewa obowiązkowego poza tym.

**Zmiana względem:** trzy procesy bez wzmianki o agregacji `stats` w module `statistics`. Obowiązuje F-15 wg `docs/architektura.md`. Granice procesów bez zmian; statistics nadal w api.

**Zmiana względem:** F-15 bez wzmianki o liczbie projektów katalogu w agregacie `stats`. Obowiązuje dopuszczalny odczyt katalogu projektów w module `statistics` pod grupy ogólne; bez przenoszenia liczenia do frontendu; bez nowego procesu / tabeli.

**Zmiana względem:** F-15 tylko agregacja `stats`. Obowiązuje także agregacja `GET /statistics/admin` w `apps/api/src/statistics/` oraz typy odpowiedzi w `packages/shared`; bez nowego procesu i bez zmiany schematu bazy.

**Zmiana względem:** F-15 bez odczytu sesji. Obowiązuje odczyt otwartych `Tracking` pod `/admin`; bez zmiany schematu bazy.

## Norma implementacji

### Wzorce i decyzje

- **Modularny monolit procesowy** + warstwy Nest: cienkie controllery, logika w serwisach / shared, infrastruktura (Prisma, kolejka, adapter Sheets) za portami lub dedykowanymi modułami.
- Moduły Nest odzwierciedlają obszary (auth, tracking, projects, employers, queue, …) z jawnymi eksportami — bez „workera w api” i bez cykli providerów.
- Tracking: dozwolone przejścia stanów egzekwowane centralnie; niedozwolone przejście = błąd biznesowy / HTTP zgodny z kontraktem, nie ciche no-op.
- Zamiana mock → prawdziwy adapter Sheets **bez** zmiany kontraktu domenowego ani portu w shared.

### Lokalizacje (katalogi)

- Obszary Nest api: `apps/api/src/<obszar>/` (+ `dto/`, lokalne `*.types.ts`).
- Cross-cutting api: `logging/`, `config/`, `common/` (wspólny error, `APP_GUARD`) — nie jako trwałe „luźne” pliki w root `src/` po refaktorze; metryki api: `metrics/`.
- Cross-cutting worker: logowanie (pino) i `metrics/` (ekspozycja Prometheus) w katalogach modułowych workera — nie pojedynczy plik „na zawsze” w root `src/`.
- Port Sheets i kontrakt kolejki: `packages/shared/src/sheets/`; reguły sesji: `packages/shared/src/session/`; ID: `packages/shared/src/ids/`; eksport publiczny przez `packages/shared/src/index.ts`.
- Adaptery i handlery Sheets: wyłącznie `apps/worker/src/sheets/`; sweeper: `apps/worker/src/sync/`.
- BFF: wyłącznie `apps/frontend/src/app/api/`.
- UI obszarowe: `apps/frontend/src/features/<obszar>/` (komponenty + hooki + `*.types.ts`); `components/` tylko na współdzielone UI bez reguł domenowych.
- Message catalog UI: wyłącznie `apps/frontend/locale/` (`pl.json`, `en.json`) — proces frontendu; **bez** równoległego katalogu tłumaczeń UI w `apps/api` / `apps/worker`.

### Brand types (ID)

- W v1 brandujemy **tylko** ID encji wymienione w F-7 (w tym `TaskId`, `ApiKeyId`); `IntervalType` = `'work' | 'pause'`; daty ISO i ms bez brandu.
- Funkcje `as*` (w tym `asTaskId`) wolno wyłącznie na granicy zaufania (DTO/Prisma/job → domena), nie w środku serwisu „dla kompilacji”.
- Brand nie zastępuje walidacji formatu na wejściu HTTP/BFF.

### Wolno

- Importować `@time-tracking/shared` i `@time-tracking/db` z api oraz worker.
- Trzymać helpery prezentacyjne czasu (np. duration segmentu) w `packages/shared/src/session/`, jeśli nie ciągną walidatorów HTTP.
- Używać guardów / interceptorów Nest do auth i cross-cutting (w tym spójny `APP_GUARD` w `common/`).
- Stopniowo przenosić kod ze stanu wyjściowego do docelowych katalogów w kolejnych zmianach produktu.
- Trzymać `/metrics` workera jako scrape ops (bez wymogu UI produktu).
- Używać `docker compose -f docker-compose.dev.yml` w skryptach deweloperskich; `docker-compose.yml` bez argumentu `-f` = ścieżka prod/docelowa.
- Trzymać w `Dockerfile.dev` pełny toolchain (devDependencies) i montować `src` pod hot-reload — większy obraz deweloperski jest oczekiwany.
- W prod runnerze startować proces bezpośrednio (`node dist/main.js` / `node …/server.js` / bin Prisma), bez wymogu `pnpm` / `corepack` w finalnym obrazie.
- Czytać `process.env.NODE_ENV` w gate’ach production (register / Google login) — F-14.
- Wstrzykiwać `ConfigService` do serwisów / kontrolerów Nest oraz do `useFactory` (worker: factory adaptera Sheets).

### Nie wolno

- Umieszczać reguł biznesowych trackingu (max 1 sesja, lifecycle intervali, SSOT czasu) w BFF lub wyłącznie w React / `components/`.
- Importować `apps/*` z `packages/*`.
- Wywoływać Google Sheets API z procesu api lub frontend.
- Trzymać implementację adaptera Sheets poza `apps/worker/src/sheets/`.
- Trzymać route’y BFF poza `apps/frontend/src/app/api/`.
- Trzymać message catalog UI (pliki `.json` tłumaczeń chrome) poza `apps/frontend/locale/` albo jako wspólny katalog współdzielony z api/worker.
- Dodawać Zod / class-validator do `packages/shared`.
- Używać gołego `string` w nowych sygnaturach domenowych tam, gdzie kontrakt wymaga brandowanego ID.
- Castować `as*` poza granicą zaufania albo brandować typy spoza listy v1 bez aktualizacji `docs/brand_types.md` i tego SPEC.
- Zostawiać logowanie api/worker wyłącznie na domyślnym Logger Nest **bez** pino w docelowym stanie v1; trzymać logger api jako luźny plik poza `logging/` po refaktorze.
- Logować sekrety (hasła, tokeny sesji, sekrety OAuth Sheets).
- Wprowadzać mikroserwisów, event-sourcingu, pełnego CQRS ani „fat BFF” w v1 bez zmiany `docs/architektura.md` i tego SPEC.
- Wymagać Grafany / Sentry jako warunku ukończenia v1 bez zmiany `docs/observability.md`.
- Seedać bazę w produkcyjnym `docker-compose.yml`.
- Trzymać sekrety (JWT, hasła DB) w Dockerfile / warstwach obrazu ani w kontekście builda omijanym przez `.dockerignore`.
- W runnerze prod robić `COPY --from=build /app /app` (cały workspace) zamiast slim artefaktu.
- Budować usługi stacku deweloperskiego z Dockerfile prod (bez hot-reload), jeśli ścieżka to `docker-compose.dev.yml` / `dev:stack:*`.
- Wymagać Jenkinsfile w tym repo jako warunku v1 bez zmiany `docs/deployment.md`.
- Czytać ad-hoc `process.env` dla zmiennych z walidacji env w objętych serwisach / kontrolerach Nest / factory adaptera Sheets (poza wyjątkiem `NODE_ENV` z F-14).
- Pomijać `QUEUE_DRIVER` w schemacie walidacji env api.
- Pomijać `ADMIN_EMAIL_ADDRESS` w schemacie walidacji env api (F-14); czytać tę zmienną ad-hoc z `process.env` w objętych serwisach Nest.
- Liczyć agregat `/admin` poza `apps/api/src/statistics/` albo składać go w BFF / UI.

### Zatwierdzony stack (obszar)

- NestJS (api, worker) z ConfigModule + ConfigService, Next.js (frontend + BFF), pnpm workspaces.
- pg-boss jako kolejka między api a workerem (`QUEUE_DRIVER=memory` dozwolone w api dla testów).
- Port Sheets w shared; implementacje adaptera w workerze.
- pino (logi); Prometheus text na `/metrics` (api + worker).
- Docker: `Dockerfile` (prod slim) + `Dockerfile.dev` (hot-reload) per app; `Dockerfile.migrate`; Compose split: `docker-compose.dev.yml` vs `docker-compose.yml`; root `.dockerignore`.

## Kryteria akceptacji

- [ ] `pnpm` workspace rozwiązuje `@time-tracking/shared` i `@time-tracking/db` z api i workera.
- [ ] Przegląd zależności: frontend nie zależy od Prisma / worker / googleapis jako runtime ścieżki UI.
- [ ] Test lub review: niedozwolone przejście sesji odrzucone poza warstwą UI.
- [ ] Worker obsługuje joby Sheets wyłącznie przez port; api nie zawiera wywołań Google API.
- [ ] Brak Zod i class-validator w `packages/shared` (grep / lint granicy pakietu).
- [ ] Po refaktorach katalogowych: obecne są (lub jawny plan w toku do) `api/src/{logging,config,common,statistics,day-feed}`, `frontend/src/features/*` (w tym `day-feed` / `day-stats`; opcjonalnie feature folder `/stats`), `frontend/locale/{pl,en}.json`, `shared/src/{ids,session,sheets,day-feed,statistics}` zgodnie z docs katalogów. Agregacja `stats` w `api/src/statistics` (F-15), w tym odczyt katalogu pod grupy ogólne; bez nowego drzewa obowiązkowego; bez nowego procesu.
- [ ] Message catalog UI wyłącznie w `apps/frontend/locale/` — brak równoległego katalogu tłumaczeń UI w api/worker.
- [ ] Review TS: serwisy trackingu/projektów przyjmują brandowane ID; `as*` tylko na granicach.
- [ ] Api i worker: pino podpięte pod Nest logger; `/metrics` odpowiada tekstem Prometheus na obu procesach.
- [ ] `pnpm dev:stack:up` używa `-f docker-compose.dev.yml` i `apps/*/Dockerfile.dev`; root `docker-compose.yml` nie uruchamia seed i używa Dockerfile prod + `Dockerfile.migrate`.
- [ ] Oba compose zawierają api, worker, frontend (+ db + migrate).
- [ ] Review Dockerfile prod: brak `COPY --from=build /app /app` w runnerze; frontend standalone; api/worker deploy/wycinek; migrate bez Nest.
- [ ] Review: objęte serwisy/kontrolery Nest i factory Sheets używają ConfigService; `QUEUE_DRIVER` w `validateApiEnv`; brak ad-hoc `process.env` poza `NODE_ENV` (F-14).
- [ ] Review: `ADMIN_EMAIL_ADDRESS` w `validateApiEnv` (opcjonalna); odczyt przez ConfigService; agregacja `/admin` w `api/src/statistics`; typy w `packages/shared` (F-14, F-15).

## Poza zakresem

- Schemat tabel i migracje (→ `SPEC-PERSISTENCE.md`).
- Szczegóły payloadów HTTP / nagłówka MCP (→ dokumentacja komunikacji + SPEC I/O).
- Grafana, Sentry, tracing, alerting (→ `docs/observability.md`, poza v1).
- Jenkins / deploy VPS (→ `docs/deployment.md`, poza zakresem monorepo v1).
- Implementacja serwera MCP w tym repozytorium.
- Jednorazowe przeniesienie całego drzewa w jednej zmianie (dopuszczalna ewolucja).
