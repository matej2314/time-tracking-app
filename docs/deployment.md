---
wersja: 1
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-11-29
---

# Deployment — Time Tracking App

Jak uruchamiamy procesy i bazy. Observability (logi/metryki): `observability.md`. Norma granic: `spec/SPEC-GRANICE.md`.

## Artefakty

| Artefakt | Rola |
|----------|------|
| `apps/*/Dockerfile` | Obraz per proces: api, worker, frontend |
| `docker-compose.dev.yml` | Stack **lokalny / deweloperski** |
| `docker-compose.yml` | Compose **produkcyjny / docelowy** |
| Root `.env` | Sekrety i parametry DB / JWT — **nie** w git ani w warstwach obrazu |

## Dev (operacyjny v1)

- Skrypty: `pnpm dev:stack:up` / `dev:stack:down` → **`docker-compose.dev.yml`**.
- Usługi: `db`, `migrate` (**migrate + seed**), `api`, `worker`, `frontend`.
- Alternatywa: sam Postgres z compose.dev + `pnpm dev:api` | `dev:worker` | `dev:frontend` na hoście (migrate/seed ręcznie przez pakiet db).

Porty i zmienne: konfiguracja w `.env` oraz plikach compose — bez osobnej tabeli w docs.

## Prod / docelowy Compose

- Plik: **`docker-compose.yml`**.
- Te same trzy aplikacje + `db` + job `migrate`.
- `migrate`: wyłącznie **`prisma migrate deploy`** — **bez seed**.
- Sekrety (`JWT_SECRET`, hasła DB, …) z env; `COOKIE_SECURE` domyślnie twarde w kierunku prod.

Nie uruchamiaj jednocześnie pełnego stacku z `docker-compose.dev.yml` i `docker-compose.yml` na tych samych portach/nazwach kontenerów bez rozdzielenia projektu Compose.

## Sekrety i dane

- Lokalnie: root `.env` (wzorce nazw jak w compose).
- Obrazy budowane z Dockerfile **bez** wklejania sekretów.
- Seed kont demo wyłącznie w ścieżce **dev**.

## Poza zakresem tego repo / v1 docs

- Opis i utrzymanie **Jenkins** / deploy na VPS — korzystasz z istniejącego pipeline’u poza tym dokumentem; monorepo nie wymaga Jenkinsfile jako warunku kompletnego produktu v1.
- Kubernetes, multi-region, managed DB cloud jako norma v1.
