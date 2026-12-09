# Time Tracking App — feature plan: Faza 20.8 Zapis nowego wiersza Sheets przez update

**Kotwica major:** Faza 20.8 — Zapis nowego wiersza Sheets przez update (ukryta kolumna A) (kroki 20.8.1–20.8.3)  
**Źródła:** `docs/sheets_integracja.md` (zapis nowego wiersza), `docs/data_flow.md`, `docs/dokumentacja_komunikacji.md`, `docs/testy.md`; `spec/SPEC-SHEETS.md` (F-4a), `SPEC-TESTY.md`; major `time-tracking-app_major_plan.md`  
**Plik:** `feature-plans/time-tracking-app_feature_plan_faza-20-8-sheets-append-via-update.md`  
**Statusy kroków:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

**Uwaga wejścia:** Faza 9 major = `ODŁOŻONA` — świadome odłożenie potwierdzone w sesji. Ten plan **nie** ożywia edit/delete Tracking (`PATCH`/`DELETE /tracking`). Krok 9.2 (port update/delete-row) już `WYKONANY` wariantem A w 20.6 — tu tylko HOW zapisu **nowego** wiersza.

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Cała Faza 20.8 major: `appendSessionRow` w adapterze Google przez `values.update` na wyliczony indeks; testy; spójność fallbacku `updateSessionRow` |
| Poza zakresem | Rename portu / jobów; kolumna Task (Faza 21); auto-migracja / heal już przesuniętych wierszy; zmiany shared `SheetsPort`; UI/API; mock adapter poza regresją kompilacji |
| Pass rozwojowy | **Przesunięcie:** major 20.8.2 (testy) na koniec — po refaktorze append i weryfikacji spójności update/delete. Kolejność w planie: 20.8.1 → 20.8.3 → 20.8.2 |
| Biblioteki | `googleapis` `^166` — Sheets v4 `spreadsheets.values.get` / `.update` (już w adapterze); Context7: docs Google Sheets API (values.update vs append) |

---

## Założenia

- Norma: `SPEC-SHEETS` F-4a + `docs/sheets_integracja.md` — przy ukrytej kolumnie A **zakaz** `spreadsheets.values.append`; zapis nowego wiersza = odczyt końca kolumny A → `values.update` na jawny zakres `A{n}:F{n}`.
- Nazwa portu `appendSessionRow`, job `sheets.sync-row`, szablon `SHEET_HEADER_ROW` / `sessionRowValues` (A–F, **bez** Task) — **bez** zmian kontraktu.
- Reuse: ten sam `values.update` + `sessionRowValues` co `updateSessionRow`; ten sam `values.get` zakresu `A:A` co `findRowIndexByTrackingId`.
- Indeks wiersza: `nextRow = (values?.length ?? 0) + 1` (1-based A1); po samym nagłówku → wiersz 2.
- `updateSessionRow` przy braku wiersza nadal woła `appendSessionRow` — po KROK 1 fallback automatycznie bez `append` API; KROK 2 to asercja / brak innych wywołań `values.append`.
- `MockSheetsAdapter` — bez Google API; bez obowiązkowej zmiany semantyki.
- Typy: bez `any`; istniejące inputy shared bez rozszerzania powierzchni.

**Context7 (Sheets API v4):** `values.append` szuka „tabeli” w zakresie i dopisuje od pierwszej kolumny tabeli (pomija ukryte przy detekcji — stąd shift). `values.update` zapisuje na **podany** zakres A1. W tym repo klient Nest używa `requestBody: { values }` (jak istniejący `updateSessionRow`) — nie wzorca `resource` ze snippetów Node w docs.

---

## FAZA 1 — Adapter Google: nowy wiersz przez values.update

Mapowanie: major 20.8.1 → 20.8.3 → 20.8.2 (kolejność ≠ numeracja major; pass rozwojowy).

### KROK 1 — Refaktor `appendSessionRow`: odczyt końca A → `values.update`

**Status:** `WYKONANY`

**Cel:** Nowy wiersz sesji ląduje z UUID w kolumnie A i nazwą projektu w B — bez shifta. Major 20.8.1; `SPEC-SHEETS` F-4a; `docs/sheets_integracja.md`.

**Artefakty:**

- Zmiana: `apps/worker/src/sheets/google-sheets.adapter.ts`

**Implementacja**

#### Refaktor — `GoogleSheetsAdapter.appendSessionRow`

`teraz`:

```ts
async appendSessionRow(
  input: AppendSessionRowInput,
  auth?: SheetsGoogleAuth,
): Promise<void> {
  const sheets = this.sheetsClient(auth);
  this.logger.log(
    `Google append request tracking=${input.trackingId} spreadsheetId=${input.spreadsheetId}`,
  );
  const response = await sheets.spreadsheets.values.append({
    spreadsheetId: input.spreadsheetId,
    range: "A:F",
    valueInputOption: "USER_ENTERED",
    requestBody: {
      values: [sessionRowValues({ ...input, trackingId: input.trackingId })],
    },
  });
  this.logger.log(
    `Google append response tracking=${input.trackingId} updatedRange=${response.data.updates?.updatedRange ?? "n/a"} updatedRows=${response.data.updates?.updatedRows ?? "n/a"}`,
  );
}
```

`zamień na`:

```ts
async appendSessionRow(
  input: AppendSessionRowInput,
  auth?: SheetsGoogleAuth,
): Promise<void> {
  const sheets = this.sheetsClient(auth);
  const occupied = await sheets.spreadsheets.values.get({
    spreadsheetId: input.spreadsheetId,
    range: "A:A",
  });
  const nextRow = (occupied.data.values?.length ?? 0) + 1;
  const range = `A${nextRow}:F${nextRow}`;
  this.logger.log(
    `Google appendSessionRow (update) tracking=${input.trackingId} spreadsheetId=${input.spreadsheetId} range=${range}`,
  );
  const response = await sheets.spreadsheets.values.update({
    spreadsheetId: input.spreadsheetId,
    range,
    valueInputOption: "USER_ENTERED",
    requestBody: {
      values: [sessionRowValues({ ...input, trackingId: input.trackingId })],
    },
  });
  this.logger.log(
    `Google appendSessionRow response tracking=${input.trackingId} updatedRange=${response.data.updatedRange ?? "n/a"} updatedRows=${response.data.updatedRows ?? "n/a"}`,
  );
}
```

**Kolejność w kroku:** tylko ta metoda; nie ruszaj `createSpreadsheet` / `deleteSessionRow` / shared.

**Biblioteki / API:** `googleapis` Sheets v4 — `values.get` + `values.update` (jak istniejący update wiersza). Źródło: Context7 `/websites/developers_google_workspace_sheets_api` + wzorzec w pliku.

**Testy:** w KROK 3.

**DoD kroku:**

- W `appendSessionRow` brak wywołania `spreadsheets.values.append`.
- Zapis idzie przez `values.update` na zakres zaczynający się od `A`.
- Port shared / joby bez rename.

---

### KROK 2 — Spójność `updateSessionRow` / `deleteSessionRow` (brak szkodliwego append)

**Status:** `WYKONANY`

**Cel:** Lookup po A bez zmian; fallback „brak wiersza” w `updateSessionRow` nie woła `values.append` API. Major 20.8.3; Faza 20.6 (ukryte id).

**Artefakty:**

- Przegląd / ewentualnie zero diff w: `apps/worker/src/sheets/google-sheets.adapter.ts` (`updateSessionRow`, `deleteSessionRow`, `findRowIndexByTrackingId`)
- Grep w `apps/worker/src/sheets/`: brak nowych / pozostałych `values.append` poza ewentualnym dead mockiem w spec (usuń użycie w testach w KROK 3)

**Implementacja**

1. **Bez zmiany logiki** `updateSessionRow`, jeśli nadal:

```ts
if (rowIndex === null) {
  await this.appendSessionRow(input, auth);
  return;
}
```

Po KROK 1 ta ścieżka jest bezpieczna (update na wyliczony indeks).

2. **`deleteSessionRow`:** bez zmian (skip gdy brak wiersza; `deleteDimension` gdy jest).
3. **`findRowIndexByTrackingId`:** bez zmian (lookup `A:A` od wiersza 1).
4. W adapterze Google **żadne** inne miejsce nie woła `values.append` (po KROK 1 jedyne historyczne wywołanie znika). `appendMock` w spec może zostać zdefiniowany, ale asercje w KROK 3 wymagają `not.toHaveBeenCalled()` przy sync/fallback.

**Nie** wprowadzaj osobnego „heal” ani drugiej ścieżki zapisu poza `appendSessionRow` / istniejącym update.

**DoD kroku:**

- `updateSessionRow` / `deleteSessionRow` zachowują lookup po A.
- Fallback braku wiersza nie używa `values.append`.
- Brak `values.append` w `google-sheets.adapter.ts`.

---

### KROK 3 — Testy unit adaptera (update + brak append; regresja shifta)

**Status:** `WYKONANY`

**Cel:** Regresja do `append` pada w CI; happy path i fallback przechodzą na `values.update`. Major 20.8.2; `docs/testy.md`; `SPEC-SHEETS` F-4a.

**Artefakty:**

- Zmiana: `apps/worker/src/sheets/google-sheets.adapter.spec.ts`

**Implementacja**

#### Refaktor testów — `appendSessionRow` / fallback `updateSessionRow`

`teraz` (fragmenty do wymiany):

```ts
it("appendSessionRow sends six columns with trackingId first", async () => {
  // ...
  await adapter.appendSessionRow(sampleRow, ownerAuth);

  expect(appendMock).toHaveBeenCalled();
  // ... asercje na appendMock.mock.calls[0]
});

it("updateSessionRow appends when Tracking.id is missing", async () => {
  getValuesMock.mockResolvedValueOnce({
    data: { values: [["Tracking.id"]] },
  });
  // ...
  expect(appendMock).toHaveBeenCalled();
  expect(updateMock).not.toHaveBeenCalled();
});
```

`zamień na` (szkic pełnych case’ów — dopasuj do istniejących mocków `getValuesMock` / `updateMock` / `appendMock`):

```ts
it("appendSessionRow writes via values.update on next A:F row (no append)", async () => {
  getValuesMock.mockResolvedValueOnce({
    data: { values: [["Tracking.id"]] },
  });
  const { GoogleSheetsAdapter } = await import("./google-sheets.adapter");
  const adapter = new GoogleSheetsAdapter();
  await adapter.appendSessionRow(sampleRow, ownerAuth);

  expect(appendMock).not.toHaveBeenCalled();
  expect(getValuesMock).toHaveBeenCalledWith(
    expect.objectContaining({
      spreadsheetId: "sheet-1",
      range: "A:A",
    }),
  );
  expect(updateMock).toHaveBeenCalledWith(
    expect.objectContaining({
      spreadsheetId: "sheet-1",
      range: "A2:F2",
      valueInputOption: "USER_ENTERED",
    }),
  );
  const call = updateMock.mock.calls[0]?.[0] as {
    requestBody: { values: string[][] };
  };
  const row = call.requestBody.values[0]!;
  expect(row).toHaveLength(6);
  expect(row[0]).toBe(trackingId);
  expect(row[1]).toBe("Demo");
  expect(row[2]).toBe("Acme");
  expect(row[5]).toBe("01:00:00");
  expect(row[5]).not.toBe("3600000");
});

it("appendSessionRow targets row after last occupied A cell", async () => {
  getValuesMock.mockResolvedValueOnce({
    data: {
      values: [["Tracking.id"], ["id-1"], ["id-2"]],
    },
  });
  const { GoogleSheetsAdapter } = await import("./google-sheets.adapter");
  const adapter = new GoogleSheetsAdapter();
  await adapter.appendSessionRow(sampleRow, ownerAuth);

  expect(appendMock).not.toHaveBeenCalled();
  expect(updateMock).toHaveBeenCalledWith(
    expect.objectContaining({ range: "A4:F4" }),
  );
});

it("updateSessionRow falls back to appendSessionRow without values.append", async () => {
  // find: tylko nagłówek → null; potem appendSessionRow: get A:A (nagłówek) → update A2
  getValuesMock
    .mockResolvedValueOnce({ data: { values: [["Tracking.id"]] } })
    .mockResolvedValueOnce({ data: { values: [["Tracking.id"]] } });
  const { GoogleSheetsAdapter } = await import("./google-sheets.adapter");
  const adapter = new GoogleSheetsAdapter();
  await adapter.updateSessionRow(sampleRow, ownerAuth);

  expect(appendMock).not.toHaveBeenCalled();
  expect(updateMock).toHaveBeenCalledWith(
    expect.objectContaining({
      spreadsheetId: "sheet-1",
      range: "A2:F2",
    }),
  );
});
```

Zostaw bez zmian merytorycznych: update istniejącego wiersza (`A2:F2` + `appendMock` not called), delete, createSpreadsheet, deleteSpreadsheet — o ile nie zależą od starego append.

**Komenda:** z root / `apps/worker` — istniejący skrypt unit dla `google-sheets.adapter.spec.ts` (jak w repo, np. `pnpm`/`npm` test z filtrem nazwy pliku).

**DoD kroku:**

- Testy padają przy powrocie do `values.append` w `appendSessionRow`.
- Przechodzą: update na `A2` po samym nagłówku; update na kolejny wiersz po danych; fallback `updateSessionRow` bez `appendMock`.
- Nadal: sześć kolumn, `trackingId` pierwsze, czas pracy sformatowany (nie raw ms).

---

#### Propozycja commit message

```text
fix(sheets): write new session rows via values.update on column A

Avoid spreadsheets.values.append when Tracking.id is hidden so UUID stays in A and project name in B.
```

---

## Weryfikacja wycinka

| Kryterium | Dowód |
|-----------|--------|
| F-4a / docs: brak `values.append` przy ukrytej A | Kod `appendSessionRow` + grep adaptera |
| UUID w A, projekt w B | Unit: `row[0]` / `row[1]` + zakres `A{n}:F{n}` |
| Port / job bez rename | Brak zmian `packages/shared` / nazw kolejek |
| Lookup update/delete po A | Istniejące testy + fallback bez append |
| Bez Task / bez heal | Szablon nadal 6 kolumn; brak migracji |
| Faza 9 nietknięta | Brak `PATCH`/`DELETE /tracking` |

---

## Ślad do major (po implementacji — poza tą sesją)

| Pozycja | Po implementacji |
|---------|------------------|
| Faza 20.8 | `WYKONANY` |
| Krok 20.8.1 | `WYKONANY` |
| Krok 20.8.2 | `WYKONANY` |
| Krok 20.8.3 | `WYKONANY` |
| Faza 9 | nadal `ODŁOŻONA` |
| Faza 21 | nietknięta |

Ten skill **nie** zmienia major ani nie uruchamia `/feature-implementation`.
