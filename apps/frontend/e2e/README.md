# E2E (Playwright)

## Wymagania

1. Stack deweloperski: z roota `pnpm dev:stack:up` (seed demo w migrate).
2. `SHEETS_ADAPTER=mock` (domyślne na api w `docker-compose.dev.yml`) — E2E nie asercjonuje Google Sheets.
3. Jednorazowo przeglądarka: `pnpm --filter @time-tracking/frontend exec playwright install chromium`.

## Uruchomienie

```bash
pnpm test:e2e
```

Opcjonalnie: `E2E_BASE_URL=http://localhost:3000 pnpm test:e2e`.

## Zakres v1

- Ścieżka krytyczna: login → start/pause/resume/stop → summary.
- Smoke: create projektu.
- Poza zakresem: żywy OAuth Sheets, visual regression.
