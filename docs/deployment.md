---
wersja: 4
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-30
---

# Deployment — Time Tracking App

Jak uruchamiamy procesy i bazy. Observability (logi/metryki): `observability.md`. Norma granic: `spec/SPEC-GRANICE.md`.

## Artefakty

| Artefakt | Rola |
|----------|------|
| `apps/*/Dockerfile` | Obraz **produkcyjny** per proces: api, worker, frontend (slim runner) |
| `apps/*/Dockerfile.dev` | Obraz **deweloperski** per proces (toolchain + hot-reload) |
| `Dockerfile.migrate` | Obraz joba migracji prod: wyłącznie `prisma migrate deploy` |
| `.dockerignore` (root) | Kontekst builda bez `node_modules` / `dist` / `.next` / testów / sekretów |
| `docker-compose.dev.yml` | Stack **lokalny / deweloperski** |
| `docker-compose.yml` | Compose **produkcyjny / docelowy** |
| Root `.env` | Sekrety i parametry DB / JWT — **nie** w git ani w warstwach obrazu |

## Dev (operacyjny v1)

- Skrypty: `pnpm dev:stack:up` / `dev:stack:down` → **`docker-compose.dev.yml`**.
- Usługi: `db`, `migrate` (**migrate + seed**), `api`, `worker`, `frontend`.
- Aplikacje budowane z **`apps/*/Dockerfile.dev`** (nie z Dockerfile prod).
- Hot-reload: bind-mount `src` (oraz `public` / `prisma` gdzie potrzeba) + procesy watch (`nest start --watch`, `tsc --watch`, `next dev`).
- Obrazy deweloperskie są **świadomie większe** — pełny toolchain / `devDependencies` w obrazie; wolumeny nie puchną obrazu, tylko podmieniają kod przy starcie.
- Alternatywa: sam Postgres z compose.dev + `pnpm dev:api` | `dev:worker` | `dev:frontend` na hoście (migrate/seed ręcznie przez pakiet db).

Porty i zmienne: konfiguracja w `.env` oraz plikach compose — bez osobnej tabeli w docs.

## Prod / docelowy Compose

- Plik: **`docker-compose.yml`**.
- Te same trzy aplikacje + `db` + job `migrate` (`Dockerfile.migrate`).
- `migrate`: wyłącznie **`prisma migrate deploy`** — **bez seed**.
- Sekrety (`JWT_SECRET`, hasła DB, …) z env; `COOKIE_SECURE` domyślnie twarde w kierunku prod.

### Obrazy produkcyjne (slim)

- Runner **nie** kopiuje całego monorepo (`COPY --from=build /app /app` zabronione w runnerze).
- **Frontend:** Next.js `output: 'standalone'` → start `node …/server.js` (bez `pnpm` / `corepack` w runnerze).
- **API / Worker:** po buildzie `pnpm deploy --prod` (+ wygenerowany Prisma Client); start `node dist/main.js`; zachowany entrypoint `scripts/ensure-env-google.sh`.
- **Migrate:** CLI Prisma + `schema.prisma` + `migrations/` — bez Nest / shared runtime aplikacji.
- Build stage ma pełny `pnpm install` (toolchain); runtime — wyłącznie zależności produkcyjne / artefakt standalone.

Nie uruchamiaj jednocześnie pełnego stacku z `docker-compose.dev.yml` i `docker-compose.yml` na tych samych portach/nazwach kontenerów bez rozdzielenia projektu Compose.

## Sekrety i dane

- Lokalnie: root `.env` (wzorce nazw jak w compose).
- Obrazy budowane z Dockerfile **bez** wklejania sekretów; root `.dockerignore` trzyma m.in. `.env*`, `client_secret*.json` poza kontekstem builda.
- Seed kont demo wyłącznie w ścieżce **dev**.

### Parametry procesu api (env)

| Zmienna | Rola |
|---------|------|
| `QUEUE_DRIVER` | Sterownik kolejki w procesie **api**. Wartość `memory` = joby w procesie (typowo testy integracyjne). Brak / inna wartość = **pg-boss** na `DATABASE_URL` (domyślne zachowanie runtime). Część walidowanego kontraktu env api (`.env.example`); odczyt po starcie przez `ConfigService` — szczegóły: `architektura.md`. |
| `ADMIN_EMAIL_ADDRESS` | Opcjonalny adres administratora instancji. Część walidowanego kontraktu env api. Nieustawiona lub pusta → nikt nie jest adminem; aplikacja startuje normalnie. Porównanie z `User.login` dokładne, z rozróżnieniem wielkości liter. Wartość **nie** trafia do frontendu ani do logów. Odczyt przez `ConfigService`. |

Pozostałe nazwy (`JWT_SECRET`, DB, Google app secrets, …) jak w compose / `.env.example`. Norma odczytu ConfigService **nie** obejmuje defaultów env w `packages/shared` (np. klucz szyfrowania refresh tokena przy braku argumentu).

**Kolejność ustawienia `ADMIN_EMAIL_ADDRESS`:** przed wpisaniem zmiennej operator sprawdza, że konto o tym adresie należy do administratora albo nie istnieje. W production konto admina powstaje **przed** ustawieniem zmiennej (logowanie na istniejące konto) **albo** przez logowanie Google. Potem operator ustawia zmienną w env procesu `api` i restartuje `api`. Poza production adminem jest istniejące konto (seed), którego `login` zgadza się ze zmienną. W dokumentacji **nie** wpisuje się prawdziwego adresu.

## Poza zakresem tego repo / v1 docs

- Opis i utrzymanie **Jenkins** / deploy na VPS — korzystasz z istniejącego pipeline’u poza tym dokumentem; monorepo nie wymaga Jenkinsfile jako warunku kompletnego produktu v1.
- Kubernetes, multi-region, managed DB cloud jako norma v1.
- Alpine / distroless / dalsze cięcie rozmiaru migrate poniżej rzędu api — świadomie poza obecną optymalizacją slim runnerów.
