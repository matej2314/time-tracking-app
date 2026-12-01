# Kryteria sukcesu v1 — dowody

Źródło listy: `docs/dokumentacja_koncepcyjna.md` § Kryteria sukcesu pierwszej kompletnej wersji.  
Wypełnij kolumnę „Wynik” przy domknięciu Fazy 5 (`OK` / `OK (ręczny smoke)` / fail + nota).

| # | Kryterium (skrót) | Dowód | Wynik |
|---|-------------------|-------|-------|
| 1 | start → pause → resume → stop; intervale work/pause; licznik segmentowy | E2E `critical-path.spec.ts` + unit `session.spec.ts` / tracking; UI `tracking-segment-label` | OK — `pnpm test:e2e` (critical-path) + `pnpm test` 2026-12-01 |
| 2 | Po stop wiersz w prawdziwym arkuszu Google (OAuth E2E) | **Ręczny smoke** poza CI: `SHEETS_ADAPTER=google` + powiązane OAuth; sprawdź wiersz w arkuszu projektu. Nie w `pnpm test:e2e`. | OK (ręczny smoke) — create projektu → real `spreadsheetId` → start/stop → worker `Google append response … updatedRows=1` / `Synced tracking dbb51b3d-…` (arkusz `1RVy2soyWFdPan98-W07wCh_M7V669tDMPhSAlikKsiM`) 2026-12-01. Uwaga: seed `PoC Demo` ma `spreadsheetId=mock-spreadsheet-demo` (append 404) — smoke na nowym projekcie. |
| 3 | Summary filtruje po projekcie, pracodawcy, typie, dacie | E2E filtr `summary-type=work` (UI); API: `projectId`/`employerId`/`type`/`from`–`to` w `integration_intervals_list_after_stop` (+ unit `intervals.service.spec.ts`) | OK — typ w E2E; projekt/pracodawca/data w integracji API 2026-12-01. E2E nie klika `summary-project` / `summary-employer` / dat. |
| 4 | API tracking + CRUD pod MCP (Bearer API key) | Integracja `integration_bearer_api_key_allows_protected_resource` + CRUD projects | OK — `pnpm test:integration` 2026-12-01 |
| 5 | Zamknięcie przeglądarki nie kończy sesji; drugi start → 403 | Integracja 403; produkt: sesja w DB po zamknięciu karty (smoke ręczny opcjonalny) + E2E lifecycle | OK — `integration_second_start_while_active_returns_403` + E2E lifecycle 2026-12-01 |
| 6 | Suite: typy, lint, unit, integracja, E2E krytyczna ścieżka | `pnpm exec tsc` / build pakietów; `pnpm lint`; `pnpm test`; `pnpm test:integration`; `pnpm test:e2e` | OK — lint / tsc / unit / integration / e2e zielone 2026-12-01 |

## Poza zakresem (świadomie — nie rozszerzać)

- Dashboard Grafana; login Google w UI; Jenkins na VPS; serwer MCP w tym repo; multi-user; Sheets jako SSOT.

## Komendy bramki jakości (lokalnie / CI bez Google)

```bash
pnpm lint
pnpm test
pnpm test:integration
pnpm dev:stack:up   # jeśli jeszcze nie
pnpm test:e2e
```

Ręczny smoke Sheets (#2): osobno, z credentials OAuth — wynik wpisz w tabeli.
