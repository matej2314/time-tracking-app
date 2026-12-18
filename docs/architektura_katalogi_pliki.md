---
wersja: 7
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-18
---

# Architektura katalogów i plików — Time Tracking App

## Cel dokumentu

**Docelowe** drzewo monorepo spójne ze stylem z `architektura.md`. Stan wyjściowy repo już zbliża się do tego układu; brakujące katalogi (`logging/`, `config/`, `common/`, `features/`, podkatalogi `shared`) dochodzą przy dojściu do kompletnego produktu — bez przepisywania granic procesów.

## Zasady rozmieszczenia

| Zasada | Konsekwencja |
|--------|----------------|
| Jeden obszar Nest = jeden katalog w `apps/api/src` (lub worker) | auth, tracking, projects, … |
| Port Sheets w shared; adapter tylko w workerze | brak Google API w api/frontend |
| BFF tylko w `apps/frontend/src/app/api` | UI nie woła Nest bezpośrednio z przeglądarki poza BFF |
| Logika UI w `features/*/hooks`; `components/` bez domeny | cienki UI |
| Typy lokalne: `*.types.ts` przy module/feature; współdzielone między procesami → `packages/shared` | bez Zod/class-validator w shared |
| Cross-cutting api w `common/`, `logging/`, `config/` | nie w root `src/` jako luźne pliki „na zawsze” |

## Docelowe drzewo

```text
time-tracking-app/
├── docker-compose.yml
├── docker-compose.dev.yml
├── Dockerfile.migrate
├── .dockerignore
├── apps/
│   ├── api/
│   │   ├── Dockerfile
│   │   ├── Dockerfile.dev
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── auth/
│   │   │   │   ├── dto/
│   │   │   │   └── *.types.ts
│   │   │   ├── employers/
│   │   │   │   ├── dto/
│   │   │   │   └── *.types.ts
│   │   │   ├── projects/
│   │   │   │   ├── dto/
│   │   │   │   └── *.types.ts
│   │   │   ├── tracking/
│   │   │   │   ├── dto/
│   │   │   │   └── *.types.ts
│   │   │   ├── statistics/
│   │   │   │   ├── dto/
│   │   │   │   └── …
│   │   │   ├── day-feed/
│   │   │   ├── queue/
│   │   │   ├── health/
│   │   │   ├── metrics/
│   │   │   ├── prisma/
│   │   │   ├── logging/
│   │   │   ├── config/
│   │   │   └── common/
│   │   └── test/
│   │       └── integration/
│   │
│   ├── worker/
│   │   ├── Dockerfile
│   │   ├── Dockerfile.dev
│   │   └── src/
│   │       ├── main.ts
│   │       ├── app.module.ts
│   │       ├── boss/
│   │       ├── prisma/
│   │       ├── sheets/
│   │       └── sync/
│   │
│   └── frontend/
│       ├── Dockerfile
│       ├── Dockerfile.dev
│       ├── locale/
│       │   ├── pl.json
│       │   └── en.json
│       └── src/
│           ├── app/
│           │   ├── api/
│           │   │   ├── auth/
│           │   │   ├── employers/
│           │   │   ├── projects/
│           │   │   ├── tracking/
│           │   │   ├── statistics/
│           │   │   └── …
│           │   └── …/
│           ├── features/
│           │   ├── tracking/
│           │   ├── day-feed/
│           │   ├── day-stats/
│           │   ├── catalog/
│           │   ├── summary/
│           │   └── stats/
│           ├── components/
│           └── lib/
│
└── packages/
    ├── db/
    │   ├── prisma/
    │   │   ├── schema.prisma
    │   │   └── migrations/
    │   ├── scripts/
    │   └── src/
    └── shared/
        └── src/
            ├── ids/
            ├── session/
            ├── sheets/
            ├── day-feed/
            ├── statistics/
            └── index.ts
```

### Uwagi do katalogów

- **`apps/api/src/logging/`** — moduł logowania (zastępuje luźny logger w root `src`).
- **`apps/api/src/config/`** — `ConfigModule` + walidacja env procesu api; po starcie odczyt skonfigurowanych zmiennych przez `ConfigService` (nie ad-hoc `process.env` w serwisach/kontrolerach; wyjątek: `NODE_ENV`). Worker: równoważny `config/` (lub walidacja przy `ConfigModule.forRoot`) + `ConfigService` w providerach / `useFactory`.
- **`apps/api/src/common/`** — wspólny obiekt błędu, `APP_GUARD`, helpery procesu.
- **`apps/api/src/statistics/`** — odczyty agregatów `GET /statistics/day`, `GET /statistics/summary` oraz `GET /statistics/stats` (bez własnych tabel; bez nowego drzewa katalogów; jedyne miejsce agregacji `stats`).
- **`apps/api/src/day-feed/`** — hub / kontroler SSE feedu dnia.
- **`apps/worker/src/sheets/`** — handlery jobów + adaptery (`mock` → Google).
- **`apps/worker/src/sync/`** — sweeper / odzyskiwanie niesynchronizowanych stopów.
- **`apps/frontend/src/features/*`** — komponenty obszaru, hooki, lokalne `*.types.ts` (m.in. `day-feed`, `day-stats`; dopuszczalny feature folder widoku `/stats` — **bez** nowego procesu i bez nowego pakietu workspace).
- **`apps/frontend/locale/`** — message catalog UI (`pl.json`, `en.json`); należy wyłącznie do procesu frontendu — **bez** równoległego katalogu tłumaczeń UI w `apps/api` / `apps/worker`.
- **`packages/shared/src/{ids,session,sheets,day-feed,statistics}/`** — kontrakty i reguły bez walidatorów HTTP (w tym kontrakt `stats`); publiczny barrel w `index.ts`.
- **`apps/*/Dockerfile`** vs **`Dockerfile.dev`** — prod (slim) vs lokalny hot-reload; szczegóły: `deployment.md`.
- **`Dockerfile.migrate`** + root **`.dockerignore`** — job migracji prod i filtr kontekstu builda; nie dublować sekretów w warstwach obrazu.

## Mapowanie styl → katalogi

| Styl (z architektury) | Odbicie w drzewie |
|----------------------|-------------------|
| Modularny monolit procesowy | `apps/api`, `apps/worker`, `apps/frontend` |
| Warstwy Nest + obszary | katalogi modułów w `api/src`, `worker/src` |
| Port/adapter Sheets | `shared/src/sheets` + `worker/src/sheets` |
| Tracking = przejścia stanów | `shared/src/session` + `api/src/tracking` |
| Cienki BFF | `frontend/src/app/api` |
| UI bez domeny w shared components | `features/` vs `components/` |

Norma egzekwowalna: dopisek w `spec/SPEC-GRANICE.md`.
