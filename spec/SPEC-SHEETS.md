---
wersja: 1
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-11-29
---

# SPEC — Integracja Sheets

## Cel / zakres względem dokumentacji

Norma implementacji Google Sheets wg `docs/sheets_integracja.md`. Orkiestracja stop/sync: `docs/data_flow.md`, `SPEC-KOMUNIKACJA.md`. Tokeny: `docs/auth_security.md`.

## Wymagania

F-1. Jedyny kontrakt wyjścia do arkuszy: `SheetsPort` w `packages/shared`; implementacje wyłącznie w `apps/worker/src/sheets/`.

F-2. Wybór adaptera: env **`SHEETS_ADAPTER=mock|google`**; Google przez **`googleapis`**.

F-3. Joby wyłącznie: `sheets.sync-row`, `sheets.create-spreadsheet`, `sheets.delete-spreadsheet` + retry jak `SHEETS_JOB_RETRY`.

F-4. `appendSessionRow` zapisuje wiersz z kolumnami: nazwa projektu, nazwa pracodawcy, start, stop, czas pracy — czasy w arkuszu **prezentacyjne lokalne**; bez wierszy pauz.

F-5. `createSpreadsheet` zakłada **szablon z nagłówkami** pod te kolumny; **bez wykresów** w v1.

F-6. Brak wywołań Google API z procesu api, BFF i frontendu.

F-7. Niepowodzenie Sheets nie cofa `stoppedAt`; `isSynced` / sweeper opisują dostarczenie.

## Norma implementacji

### Wzorce i decyzje

- Handler joba ładuje dane z DB (projekt, employer, tracking) → mapuje na input portu / wiersz.
- Mock używany w testach CI; Google w środowisku z OAuth/env.
- Format lokalny dat/czasu: spójna strefa/konwencja w adapterze (jedna funkcja formatująca).

### Wolno

- Trzymać `MockSheetsAdapter` obok adaptera Google.
- Rozszerzyć prezentację duration (np. `1h 02m`) bez zmiany semantyki `workDurationMs` w porcie.
- Uzupełniać metadane Sheet w DB po udanym create.

### Nie wolno

- Syncować intervali `pause` jako osobnych wierszy rozliczeniowych.
- Czytać podsumowanie UI z Sheets.
- Wołać `googleapis` spoza workera.
- Wymagać wykresów / bogatego dashboardu w szablonie v1.
- Zmieniać nazw kolejek bez aktualizacji docs komunikacji / data_flow / tego SPEC.

### Zatwierdzony stack (obszar)

- `googleapis` (adapter Google).
- pg-boss (joby).
- Port i stałe w `@time-tracking/shared`.

## Kryteria akceptacji

- [ ] Przy `SHEETS_ADAPTER=mock` testy workera / sync przechodzą bez sieci Google.
- [ ] Create projektu (ścieżka z jobem) tworzy arkusz z wierszem nagłówków zgodnym z kolumnami F-4.
- [ ] Po stop + udanym sync: wiersz zawiera projekt, pracodawcę, start/stop lokalne, czas pracy; `isSynced=true`.
- [ ] Review zależności: brak `googleapis` w frontend / BFF jako ścieżka runtime UI.
- [ ] Brak wykresów w kodzie szablonu create v1.

## Poza zakresem

- Wykresy i zaawansowane formatowanie arkusza.
- Multi-user OAuth token store w DB (v1 = `.env`).
- Sheets jako SSOT.
