# Time Tracking App (PoC)

Monorepo pnpm: `apps/api`, `apps/worker`, `apps/frontend`, `packages/shared`, `packages/db`.

## Wymagania

- Node 22+, pnpm 12
- Docker (ścieżka oddania PoC)

## Stack lokalny (compose + seed)

```bash
pnpm install
pnpm dev:stack:up
```

Serwisy: PostgreSQL `:5432`, API `:3001`, frontend `:3000`, worker w tle.

Konto seed: **demo** / **demo1234**. Projekt seed: `PoC Demo`.

### Ścieżka demo

1. Otwórz http://localhost:3000 → zaloguj (demo / demo1234).
2. Wybierz projekt → **Start** → licznik pracy.
3. **Pause** → licznik pauzy; **Resume** → znowu praca.
4. **Stop** → job `sheets.sync-row` → worker + `MockSheetsAdapter` → `tracking.isSynced=true`.
5. Health: `curl -s http://localhost:3001/health`.

Stop stacku:

```bash
pnpm dev:stack:down
```

## Dev bez compose (osobne procesy)

1. Podnieś Postgres (`docker compose up -d db` wystarczy).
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

Wymaga `packages/db/.env` (albo root `.env`) z `DATABASE_URL` na `127.0.0.1:5432` — bez tego Studio nie widzi seeda z stacku.

## Jakość

```bash
pnpm exec tsc --noEmit
pnpm lint
pnpm test
```

Integracyjne: `pnpm test:integration` (stub OK w tym wycinku).

## MCP / Jenkins

Implementacja MCP i zmiany Jenkins są poza PoC (wzmiance w decyzjach sprintu).
