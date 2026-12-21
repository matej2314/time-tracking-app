---
wersja: 11
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-21
---

# Architektura — Time Tracking App

## Cel dokumentu

Opisuje **jak system jest ustrukturyzowany**: procesy, warstwy, granice zależności, styl architektury i persistence. Kontrakty I/O (ścieżki HTTP, payloady) — w `dokumentacja_komunikacji.md`. Drzewo katalogów — w `architektura_katalogi_pliki.md`.

## Styl architektury

| Poziom | Decyzja |
|--------|---------|
| **Globalny** | Modularny monolit **procesowy**: trzy deployable aplikacje + współdzielone pakiety. W Nest (api, worker): **warstwy** (controller → serwis aplikacyjny → reguły/shared → infrastruktura) oraz **port/adapter** na Sheets i kolejkę. |
| **Dziedziczenie** | Ten sam styl we wszystkich modułach api/worker, z wyjątkiem trackingu. |
| **Tracking (wyjątek)** | Bogatsza logika **przejść stanów sesji** i intervali w shared + serwisie aplikacyjnym — nie anemiczny CRUD. |
| **Frontend** | Prezentacja + hooki; BFF = proxy i podstawowa walidacja wejścia, **bez** reguł domenowych. |
| **Poza v1** | Mikroserwisy, event-sourcing, pełny CQRS, „fat BFF”. |

## Procesy i granice

```text
┌─────────────┐     BFF (proxy/Zod)      ┌─────────────┐
│  frontend   │ ───────────────────────► │     api     │
└─────────────┘                          └──────┬──────┘
                                                │ enqueue (pg-boss)
                                                ▼
                                         ┌─────────────┐
                                         │   worker    │──► SheetsPort (adapter Google)
                                         └─────────────┘
                                                │
                     ┌──────────────────────────┴──────────────────────────┐
                     │              PostgreSQL (SSOT) via Prisma            │
                     │                 packages/db                          │
                     └─────────────────────────────────────────────────────┘
```

| Proces | Odpowiedzialność | Nie robi |
|--------|------------------|----------|
| **api** | HTTP: auth, tracking, CRUD, statistics, health, metrics; zapis stanu w DB; enqueue jobów Sheets | Wywołania Google Sheets API; render UI |
| **worker** | Joby: create/delete arkusza, sync wiersza, retry; sweeper niesynchronizowanych stopów | Publiczne HTTP API produktu; reguły UI |
| **frontend** | UI, licznik segmentowy, podsumowania; BFF → api | Bezpośredni dostęp do DB / workera / Google |

**Klienci API (docelowo):** UI przez BFF oraz zewnętrzny klient MCP (osobne repo) z kluczem w nagłówku. Implementacja MCP **nie** należy do tego monorepo.

## Monorepo i pakiety

- **pnpm workspaces**, bez turbo.
- `apps/*` — procesy uruchomieniowe.
- `packages/db` — schemat Prisma, migracje, eksport klienta / helperów DB; **jedyny właściciel schematu**.
- `packages/shared` — typy, identyfikatory, reguły sesji/przejść, kontrakt portu Sheets; **bez** Zod i class-validator.

Zależności: aplikacje mogą zależeć od `packages/*`; pakiety **nie** zależą od `apps/*`. Frontend nie importuje Prisma ani kodu workera.

## Moduły (logiczne)

| Obszar | Styl wewnętrzny | Uwagi |
|--------|-----------------|-------|
| **auth** | Warstwowy Nest (CRUD/sesja) | Login/hasło, JWT cookie, refresh; OAuth Sheets osobno |
| **tracking** | Przejścia stanów + intervale `work`/`pause` | Max 1 aktywna sesja; opcjonalny `taskId` przy starcie `work`; dziedziczenie `taskId` przy resume; stop → enqueue sync |
| **projects / employers** | Warstwowy CRUD Nest | Create/update projektu z nested taskami (soft delete); create → enqueue create sheet; delete projektu → archive Sheet + soft delete tasków (intervale zostają) |
| **statistics** | Odczyty agregatów (warstwowy Nest) | `GET /statistics/day`, `GET /statistics/summary` oraz `GET /statistics/stats` (jedyny odczyt `/stats`, także pod widok jednego dnia z kalendarza „Regularność”: agregacja z interwałów DB, w tym godziny dni zakresu, oraz odczyt katalogu projektów pod liczbę projektów w grupach ogólnych); **bez** własnego magazynu / tabel; **bez** jobów Sheets |
| **queue** | Infrastruktura w api | Publikacja jobów; bez logiki Sheets |
| **sheets (worker)** | Handlery jobów + adapter portu | Mock / Google; sync wiersza sesji z nazwą taska (gdy obecny); szablon z kolumną Task |
| **frontend** | UI + hooki; BFF cienki | Katalog `/projects` (create + edit), tracking z opcjonalnym selectem taska, zwijane „Statystyki dzienne” + zwijane „Interwały dobowe” na `/home`, `/summary` z zwijanymi „Statystykami” + tabelą, powierzchnia analityczna `/stats` (odczyt pełnego rdzenia, cztery sekcje; BFF nadal cienkie proxy `GET /statistics/stats`) |

**Zmiana względem:** `/stats` jako rankingi / heatmapa / KPI Faz 40–41. Obowiązuje odczyt analityczny pełnego rdzenia z interwałów DB; nadal bez własnego magazynu i bez jobów Sheets.

**Zmiana względem:** opis `stats` bez grup ogólnych i bez odczytu katalogu w tym agregacie. Obowiązuje: `GET /statistics/stats` nadal jedyny odczyt `/stats`; katalog projektów pod liczbę projektów czytany w module `statistics`, nie w UI; bez nowego procesu ani tabeli.

**Zmiana względem:** opis `stats` bez godzin dnia w tym samym agregacie. Obowiązuje: `GET /statistics/stats` nadal jedyny odczyt `/stats`, także pod widok dnia; bez drugiego endpointu, bez nowego magazynu i bez jobów Sheets.

## Persistence

- Silnik: **PostgreSQL**.
- ORM / narzędzie schematu: **Prisma** (schemat i migracje w `packages/db`).
- Api i worker **konsumują** ten sam pakiet DB; nie utrzymują osobnych schematów.
- Model obejmuje m.in. **Task** (soft delete) oraz opcjonalne `taskId` na Interval; historia intervali = SSOT w DB (także bez Sheets).
- Google Sheets **nie** jest magazynem stanu — wyłącznie adapter wyjściowy.
- **Zmiana względem:** model bez encji Task / bez soft delete tasków. Obowiązuje: Task w persistence; soft delete zamiast hard cascade kasującego historię.

## Integracja Sheets (niezawodność)

Model v1: po stop zapis w DB (`isSynced = false`) → job w kolejce → worker; **retry** na jobach; **sweeper** odzyskuje utracone enqueue. Outbox transakcyjny **nie** jest normą architektury v1.

## Konfiguracja procesów Nest (api / worker)

- Start: **`ConfigModule.forRoot`** + funkcja walidacji env procesu (`validateApiEnv` / `validateWorkerEnv`).
- Po starcie: skonfigurowane zmienne runtime (DB, JWT, Google app secrets, `QUEUE_DRIVER`, `SHEETS_ADAPTER`, …) odczytywane przez **`ConfigService`** — nie przez ad-hoc `process.env` w serwisach / kontrolerach Nest.
- **Wyjątek:** gate’y oparte o `NODE_ENV` mogą czytać `process.env.NODE_ENV` (zmienna systemowa / platformowa).
- Helpery HMAC OAuth state (Google login i Sheets) pozostają **pure**: sekret JWT przekazuje caller (z `ConfigService`); helper **nie** czyta `process.env`.
- Pakiet `packages/shared` (np. default klucza szyfrowania refresh tokena przy braku argumentu) **nie** jest objęty tą normą ConfigService.

Ad-hoc `process.env` w serwisach/kontrolerach Nest dla zmiennych z walidacji (poza `NODE_ENV`) = drift względem kanonu.

## Stack (zatwierdzony na poziomie architektury)

| Warstwa | Wybór |
|---------|--------|
| Język | TypeScript |
| Api / worker | NestJS, ConfigModule + ConfigService, class-validator / class-transformer (DTO HTTP), pg-boss, pino |
| Frontend | Next.js, BFF, shadcn, iconify/react, Zod (BFF/UI), Tailwind |
| Dane | PostgreSQL, Prisma |
| Sheets | Port w shared; implementacja Google (`googleapis` / OAuth) w workerze |
| Auth UI | PasswordHasher (`@nestjs/authentication`), JWT + refresh w cookie |

Sheets (port/adapter): `sheets_integracja.md`. Auth: `auth_security.md`. Observability: `observability.md`. Deploy: `deployment.md`.  
Egzekwowalne: `spec/SPEC-GRANICE.md`, `spec/SPEC-PERSISTENCE.md`.
