# Time Tracking App (PoC)

Aplikacja do śledzenia czasu pracy: sesje Start / Pause / Resume / Stop, katalog projektów i synchronizacja wiersza do arkusza Google.

Monorepo **pnpm**: `apps/api`, `apps/worker`, `apps/frontend`, `packages/shared`, `packages/db`.

## Wymagania

- Node 24, pnpm 12
- Docker

## Stack lokalny (`docker-compose.dev.yml` + seed)

```bash
pnpm install
pnpm dev:stack:up
```

Serwisy: PostgreSQL, API, frontend, worker (porty / env — root `.env` + compose). Stack deweloperski buduje `apps/*/Dockerfile.dev` (hot-reload: mount `src` + watch). Compose produkcyjny/docelowy: `docker-compose.yml` + slim `Dockerfile` / `Dockerfile.migrate` (migracje **bez** seed).

Konto seed (tylko dev): **demo** / **demo1234**. Projekt seed: `PoC Demo`.

### Ścieżka demo

1. Otwórz http://localhost:3000 → zaloguj (demo / demo1234).
2. Wybierz projekt → **Start** → licznik pracy (bieżący segment).
3. **Pause** → licznik pauzy od ~0; **Resume** → tryb pracy, licznik znowu od ~0 (czas bieżącego segmentu, nie suma sesji).
4. **Stop** → job `sheets.sync-row` → worker + `MockSheetsAdapter` → `tracking.isSynced=true`.
5. Health: `curl -s http://localhost:3001/health`.

Auth: login + hasło + JWT cookie (Google login UI poza zakresem).

Stop stacku:

```bash
pnpm dev:stack:down
```

## Dev bez compose (osobne procesy)

1. Podnieś Postgres (`docker compose -f docker-compose.dev.yml up -d db` wystarczy).
2. `export DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/time_tracking`
3. `pnpm --filter @time-tracking/db prisma:generate`
4. `pnpm --filter @time-tracking/db exec prisma migrate deploy`
5. `pnpm --filter @time-tracking/db seed`
6. `pnpm dev:api` | `pnpm dev:worker` | `pnpm dev:frontend`

## Prisma Studio

Przy działającym `db` z compose:

```bash
pnpm prisma:studio
# albo: pnpm --filter @time-tracking/db prisma:studio
```

Wymaga root `.env` z `DATABASE_URL` na hostowy Postgres (`127.0.0.1:${DB_PORT}`) — bez tego Studio nie widzi seeda z stacku.

## Jakość

```bash
pnpm exec tsc --noEmit
pnpm lint
pnpm test
```

Integracyjne API (prawdziwy HTTP → Nest + osobna Postgres na `:5433`, `QUEUE_DRIVER=memory`):

```bash
# pretest stawia/seeduje DB z INTEGRATION_DB_URL; posttest ją zamyka
pnpm test:integration
```

## Licencja

Projekt jest **własnościowy** (nie open-source). Kod jest publiczny wyłącznie do oceny portfolio / przeglądu technicznego. Szczegóły: [LICENSE](./LICENSE).

© 2026 Mateusz Śliwowski. All rights reserved.
