---
wersja: 2
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-11-29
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
| **api** | HTTP: auth, tracking, CRUD, health, metrics; zapis stanu w DB; enqueue jobów Sheets | Wywołania Google Sheets API; render UI |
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
| **tracking** | Przejścia stanów + intervale `work`/`pause` | Max 1 aktywna sesja; stop → enqueue sync |
| **projects / employers** | Warstwowy CRUD Nest | Create projektu → enqueue create sheet; delete → delete sheet |
| **queue** | Infrastruktura w api | Publikacja jobów; bez logiki Sheets |
| **sheets (worker)** | Handlery jobów + adapter portu | Mock na starcie → prawdziwy adapter Google; sync tylko efekt pracy |
| **frontend** | UI + hooki; BFF cienki | Layout i widok podsumowania w zakresie produktu |

## Persistence

- Silnik: **PostgreSQL**.
- ORM / narzędzie schematu: **Prisma** (schemat i migracje w `packages/db`).
- Api i worker **konsumują** ten sam pakiet DB; nie utrzymują osobnych schematów.
- Google Sheets **nie** jest magazynem stanu — wyłącznie adapter wyjściowy.

## Integracja Sheets (niezawodność)

Model v1: po stop zapis w DB (`isSynced = false`) → job w kolejce → worker; **retry** na jobach; **sweeper** odzyskuje utracone enqueue. Outbox transakcyjny **nie** jest normą architektury v1.

## Stack (zatwierdzony na poziomie architektury)

| Warstwa | Wybór |
|---------|--------|
| Język | TypeScript |
| Api / worker | NestJS, class-validator / class-transformer (DTO HTTP), pg-boss, pino |
| Frontend | Next.js, BFF, shadcn, iconify/react, Zod (BFF/UI), Tailwind |
| Dane | PostgreSQL, Prisma |
| Sheets | Port w shared; implementacja Google (`googleapis` / OAuth) w workerze |
| Auth UI | PasswordHasher (`@nestjs/authentication`), JWT + refresh w cookie |

Sheets (port/adapter): `sheets_integracja.md`. Auth: `auth_security.md`. Observability: `observability.md`. Deploy: `deployment.md`.  
Egzekwowalne: `spec/SPEC-GRANICE.md`, `spec/SPEC-PERSISTENCE.md`.
