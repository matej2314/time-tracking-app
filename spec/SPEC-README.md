---
wersja: 4
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-02
---

# SPEC — spis

Normy implementacji uszczegóławiające `docs/`. Wejście do dokumentacji: `../docs/README.md`.

## Jak czytać

1. Najpierw odpowiadający plik w `docs/` (kontekst).  
2. Potem `SPEC-*.md` obszaru (reguły przy PR / implementacji).  
3. Kryteria akceptacji w SPEC = checklist weryfikowalny.

Rejestracja w production (limit 1 użytkownika, bez sesji po register) — normy w `SPEC-BEZPIECZENSTWO.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-FRONTEND.md`.

## Spis obszarów

| SPEC | Docs (główne) | Zakres normy |
|------|---------------|--------------|
| `SPEC-GRANICE.md` | `architektura.md`, `architektura_katalogi_pliki.md`, `brand_types.md`, `observability.md`, `deployment.md` | Monorepo, warstwy, katalogi, brand ID, pino/metrics, compose |
| `SPEC-PERSISTENCE.md` | `architektura.md` | PostgreSQL / Prisma / właściciel schematu |
| `SPEC-KOMUNIKACJA.md` | `dokumentacja_komunikacji.md`, `data_flow.md` | HTTP/BFF/kolejka, orkiestracja stop/sync, paginacja `/intervals`, register |
| `SPEC-TESTY.md` | `testy.md` | Jest, integracja, Playwright E2E |
| `SPEC-BEZPIECZENSTWO.md` | `auth_security.md` | Cookie JWT, API key Bearer, OAuth Sheets / sekrety, register production |
| `SPEC-SHEETS.md` | `sheets_integracja.md` | Port, adapter, szablon, kolumny wiersza |
| `SPEC-FRONTEND.md` | `frontend_ux.md` (mockupy: wzór startowy / podpowiedź) | Trasy, DS (terracotta), dark mode, BFF, summary, create katalogu w modalu, rejestracja production |

## Docs bez osobnego SPEC

`dokumentacja_koncepcyjna.md`, `dictionary.md`, `anty_patterny.md`, `README.md` — nie dublowane osobnym SPEC; egzekucja przez obszary powyżej lub przegląd.

## Następny krok (ręcznie)

`/create-major-implementation-plan` — gdy owner jawnie poprosi. Brakujących par SPEC na teraz nie zakładamy (auth/sheets/frontend dociągnięte w sesji docs).
