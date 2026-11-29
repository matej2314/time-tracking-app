---
wersja: 1
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-11-29
---

# Anty-patterny — Time Tracking App

Pułapki typowe dla **tego** monorepo (modularny monolit procesowy, warstwy Nest, port/adapter Sheets, bogatszy tracking). Style i granice: `architektura.md`, katalogi: `architektura_katalogi_pliki.md`.

| Anty-pattern | Dlaczego źle | Zamiast tego |
|--------------|--------------|--------------|
| **Fat BFF** — reguły trackingu, max 1 sesji albo sync Sheets w Next | Dwa źródła prawdy; MCP i UI rozjeżdżają się | BFF = Zod + proxy; reguły tylko w api / shared |
| **Sheets jako SSOT** / podsumowanie z Google | UI i MCP patrzą w lag i błędy integracji | Odczyt historii: `GET /intervals` → DB |
| **Google API z api lub BFF** | Łamie granicę procesów; utrudnia retry/sweeper | Wyłącznie worker + `SheetsPort` |
| **Anemiczny tracking** — same CRUD-y bez przejść stanów | Łatwo o niespójne intervale `work`/`pause` | Przejścia w shared + serwis aplikacyjny |
| **`as*` w środku serwisu** / gołe `string` w sygnaturach domenowych | Fałszywe poczucie type-safety; mylenie ID | Brand ID; cast tylko na granicy zaufania (`brand_types.md`) |
| **Enqueue przed commit stopu** albo cofanie stopu przy błędzie Sheets | Utrata sesji albo niespójny stan | Commit (`isSynced=false`) → enqueue; fail-soft + sweeper |
| **Zod / class-validator w `packages/shared`** | Shared staje się warstwą HTTP; cykle zależności | Walidacja na granicach api (DTO) i BFF (Zod) |
| **Drugi aktywny tracking „na siłę”** | Łamie regułę produktu i raportowanie | Jeden aktywny; kolejny `start` → 403 |
| **Mylenie sesji auth z trackingiem** | Błędne guardy, logi, nazwy zmiennych | Sesja = login; tracking = encja pracy (`dictionary.md`) |
| **Sync pauz jako wierszy rozliczeniowych** | Fałszywe rozliczenia w arkuszu | Sync = wynik **pracy** sesji |
| **God object / god class w serwisach** | Serwis robi CRUD + kolejkę + Sheets + UI concerns | Cienkie serwisy per obszar; enqueue w queue; Sheets w workerze |
| **Fat Prisma w controllerze / BFF** | Reguły i I/O mieszają się z HTTP; trudny test | Prisma (przez serwis) za warstwą aplikacyjną; BFF bez Prisma |
| **Helpery wrzucone bezpośrednio w katalog modułu** | Bałagan, niejasny kontrakt „co jest publiczne” | Podkatalog `helpers/` albo plik `*.helpers.ts` obok modułu |

## Poza listą (świadomie nie rozbijamy tu)

Mikroserwisy „na zapas”, event-sourcing, fat BFF jako „przyszły BFF for MCP” — odrzucone w architekturze v1, nie osobne wiersze powyżej.
