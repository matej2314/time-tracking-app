---
wersja: 1
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-11-29
---

# Integracja Google Sheets — Time Tracking App

Efekt uboczny po sesji i lifecycle arkusza per projekt. Przepływy: `data_flow.md`. Auth tokenów: `auth_security.md`. Norma: `spec/SPEC-SHEETS.md`.

## Rola

- Google Sheets **nie** jest SSOT — tylko eksport / rozliczenia.
- Wywołania Google **tylko z workera** przez `SheetsPort`.
- Api: zapis DB + enqueue; BFF/UI: zero Google API.

## Port i adaptery

| Element | Miejsce |
|---------|---------|
| Kontrakt `SheetsPort` + nazwy kolejek + `SHEETS_JOB_RETRY` | `packages/shared` |
| Adapter Google (`googleapis`) | `apps/worker/src/sheets/` |
| `MockSheetsAdapter` | ten sam katalog; testy i lokalnie |

Przełącznik: **`SHEETS_ADAPTER=mock|google`** (env).

Operacje portu: `createSpreadsheet`, `deleteSpreadsheet`, `appendSessionRow`.

## Joby

| Kolejka | Trigger | Payload |
|---------|---------|---------|
| `sheets.sync-row` | stop trackingu | `{ trackingId }` |
| `sheets.create-spreadsheet` | create projektu | `{ projectId }` |
| `sheets.delete-spreadsheet` | delete projektu | `{ projectId, spreadsheetId }` |

Retry: limit / delay / backoff jak w shared. Odzysk syncu: sweeper (`isSynced=false`).

## Szablon arkusza (v1)

Przy `createSpreadsheet` powstaje arkusz z **szablonem bez wykresów**: wiersz nagłówków pod kolumny syncu (poniżej). Bez dashboardów / chartów w v1.

## Wiersz sesji (`appendSessionRow`)

Kolumny (kolejność ustalona w adapterze, semantyka stała):

| Kolumna | Źródło |
|---------|--------|
| Nazwa projektu | z DB przy syncu |
| Nazwa pracodawcy | z DB przy syncu |
| Start | z sesji; **format prezentacyjny lokalny** |
| Stop | z sesji; **format prezentacyjny lokalny** |
| Czas pracy | z `workDurationMs` (prezentacja czytelna, np. hh:mm:ss) |

Pauzy **nie** tworzą osobnych wierszy rozliczeniowych. Kontrakt wejścia portu nadal niesie ISO/`workDurationMs` — formatowanie prezentacyjne jest w adapterze Google.

## OAuth

- Flow HTTP pod `/integrations/sheets/*` (api).
- Tokeny w **`.env`** (v1, single-user).
- Worker używa tych credentials przy `SHEETS_ADAPTER=google`.

## Niezawodność

Stop w DB najpierw (`isSynced=false`) → enqueue → sukces → `isSynced=true`. Błąd Google nie cofa stopu.

## Poza v1

Wykresy w szablonie, Sheets jako odczyt podsumowania UI, Google API z api/BFF.
