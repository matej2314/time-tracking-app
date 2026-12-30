---
wersja: 6
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-30
---

# Dokumentacja — Time Tracking App

Jak czytać zestaw w `docs/`. Normy implementacji: katalog `spec/` (spis: `../spec/SPEC-README.md`).

## Od czego zacząć

1. `dokumentacja_koncepcyjna.md` — cel, zakres, poza zakresem  
2. `architektura.md` + `architektura_katalogi_pliki.md` — procesy i drzewo  
3. `dokumentacja_komunikacji.md` + `data_flow.md` — kontrakty i przepływy  

Dalej według tematu z tabeli.

## Mapa temat → plik

| Temat | Plik |
|-------|------|
| Koncepcja / zakres produktu | `dokumentacja_koncepcyjna.md` |
| Architektura procesów i warstw | `architektura.md` |
| Drzewo katalogów | `architektura_katalogi_pliki.md` |
| Kontrakt I/O (HTTP, BFF, kolejka, Sheets) | `dokumentacja_komunikacji.md` |
| Brandowane ID | `brand_types.md` |
| Słownik pojęć | `dictionary.md` |
| Przepływy danych | `data_flow.md` |
| Anty-patterny | `anty_patterny.md` |
| Strategia testów | `testy.md` |
| Observability | `observability.md` |
| Deploy / Compose (prod slim vs `Dockerfile.dev`) | `deployment.md` |
| Auth i sekrety | `auth_security.md` |
| Integracja Google Sheets | `sheets_integracja.md` |
| Frontend / UX / design system | `frontend_ux.md` |
| Widok `/stats` (Statystyki / Stats) | `frontend_ux.md`, `dokumentacja_komunikacji.md`, `data_flow.md` |
| Widok `/admin` (Admin; tabela użytkowników) | `frontend_ux.md`, `dokumentacja_komunikacji.md`, `data_flow.md`, `auth_security.md`, `dokumentacja_koncepcyjna.md`, `deployment.md` |
| Mockupy layoutu (wzór startowy / podpowiedź; kanon w `frontend_ux.md`) | `mockups/main/c/`, `mockups/pages/c/` |

## Docs vs SPEC

| Docs | Rola |
|------|------|
| `docs/*` | Wspólne rozumienie: *dlaczego / jak pomyślany system* |
| `spec/SPEC-*.md` | Norma przy kodzie: wolno / nie wolno, kryteria |

Nie startuj major / feature plan z samego faktu istnienia docs — dopiero na jawne życzenie.
