# Time Tracking App — feature plan: Faza 23 linia kontekstu (opcjonalny task)

**Kotwica major:** Faza 23 — Linia kontekstu pod licznikiem: opcjonalna nazwa taska (Krok 23.1)  
**Źródła:** `docs/frontend_ux.md`, `spec/SPEC-FRONTEND.md` (F-3), `time-tracking-app_major_plan.md`  
**Statusy kroków feature:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | UI `/home`: opcjonalna nazwa taska w linii kontekstu pod licznikiem segmentowym |
| Major | Faza 23 / Krok 23.1 |
| Prefiks ścieżki wstecz | Fazy przed 23 = `WYKONANY` albo `ODŁOŻONA` (Faza 9 — świadome odłożenie potwierdzone w sesji feature planu); milestone’e A–D = `OSIĄGNIĘTY` |
| Poza zakresem wycinka | API / BFF / persistence / Sheets; feed; `/summary`; logika selectu Projekt/Task; odczyt taska z payloadu sesji / intervali; truncate/ellipsis „na zapas”; zmiana `segmentLabel` |
| Po implementacji (informacyjnie) | Major: Faza 23 + Krok 23.1 → `WYKONANY` — **edycja major poza tym skillem** |

---

## Założenia

- Stack: istniejący frontend (`TrackingPanel` w `features/tracking/`); bez nowych zależności.
- Typy: reuse `TrackingProjectOption` / `TrackingProjectTaskOption` z `tracking.types.ts` — bez nowych branded typów (lokalny lookup po `taskId` w stanie panelu).
- Kontrakt: `docs/frontend_ux.md` (linia kontekstu) + `SPEC-FRONTEND.md` F-3; wygrywa SPEC przy konflikcie z praktyką zewnętrzną.
- Select taska przy starcie (major 21.4) już istnieje; ta faza tylko prezentuje wybrany `taskId` w linii pod licznikiem.

---

## FAZA 1 — Linia kontekstu z opcjonalnym taskiem (major Faza 23)

### KROK 1 — Rozszerzenie linii pod licznikiem w TrackingPanel

**Status:** `WYKONANY`

**Cel:** W boxie timera na `/home`, pod cyframi segmentu, linia kontekstu pokazuje opcjonalną nazwę taska gdy w stanie panelu jest wybrany `taskId` — zgodnie z major Krok 23.1, `docs/frontend_ux.md` i `SPEC-FRONTEND.md` F-3. Bez zmian API/BFF/Sheets; bez zmiany `segmentLabel`.

**Artefakty:**

- Zmiana: `apps/frontend/src/features/tracking/tracking-panel.tsx` (fragment budowy linii + opcjonalny `data-testid`)

### Refaktor — `teraz` → `zamień na`

Plik: `apps/frontend/src/features/tracking/tracking-panel.tsx`  
Symbol: budowa `projectLine` (ok. L112–L116) oraz render linii pod licznikiem (ok. L180).

**Teraz:**

```tsx
  const selectedProject = projects.find((p) => p.id === projectId);
  const statusText = session?.status ?? "idle";
  const projectLine = selectedProject
    ? `${selectedProject.name} · status ${statusText}`
    : `status ${statusText}`;
```

…oraz w JSX:

```tsx
        <div className="text-muted-foreground">{projectLine}</div>
```

**Zamień na:**

```tsx
  const selectedProject = projects.find((p) => p.id === projectId);
  const selectedTasks = selectedProject?.tasks ?? [];
  const selectedTask = selectedTasks.find((t) => t.id === taskId);
  const statusText = session?.status ?? "idle";
  const projectLine = selectedProject
    ? selectedTask
      ? `${selectedProject.name} · ${selectedTask.taskName} · status ${statusText}`
      : `${selectedProject.name} · status ${statusText}`
    : `status ${statusText}`;
```

…oraz w JSX:

```tsx
        <div
          data-testid="tracking-context-line"
          className="text-muted-foreground"
        >
          {projectLine}
        </div>
```

**Uwagi implementacyjne (kolejność w pliku):**

1. Dziś `selectedTasks` jest deklarowane **później** (ok. L161, przy `showTaskSelect`). Po tym refaktorze **przenieś** `const selectedTasks = selectedProject?.tasks ?? [];` **w górę** (tuż po `selectedProject`), żeby `selectedTask` / `projectLine` i `showTaskSelect` korzystały z jednej deklaracji — **usuń** drugą, późniejszą deklarację `selectedTasks`, żeby uniknąć shadow / duplikatu.
2. Nazwa taska z `selectedTask.taskName` (lista `tasks` projektu w stanie panelu), **nie** z payloadu sesji.
3. Gdy `taskId` niepasujący / pusty → zachowanie jak bez taska (gałąź bez bloku taska).
4. Przy running/paused select jest ukryty (`showTaskSelect`), ale `taskId` w stanie zostaje — linia nadal pokazuje nazwę, jeśli `taskId` wskazuje aktywny task na liście projektu.
5. Separator ` · ` i brzmienie `status {statusText}` bez zmian; `segmentLabel` nietknięty.

### Biblioteki / API

Brak nowego API zewnętrznego. Czysty JSX / stringi React — bez Context7.

### Testy

- Brak nowego pliku testu (zmiana prezentacyjna jednej linii; brak nowej logiki domenowej).
- DoD obserwowalne ręcznie / E2E: tekst `data-testid="tracking-context-line"` w trzech wariantach (bez projektu; projekt bez taska; projekt + task, także po Start gdy select ukryty).
- Regresja: `data-testid="tracking-task"` nadal tylko przy `canStart && selectedTasks.length > 0`.

### DoD (krok)

- Bez `taskId` / bez dopasowanego taska: `projekt · status {status}` albo samo `status {status}`.
- Z dopasowanym `taskId`: `projekt · {taskName} · status {status}`.
- Running/paused przy zachowanym `taskId` w stanie: nazwa taska nadal widoczna w linii.
- Select taska przy starcie (21.4) bez regresji; `segmentLabel` bez zmian.
- Zero diffów w API / BFF / Sheets / persistence.

---

#### Propozycja commit message

```text
feat(tracking): show optional task name in timer context line

Surface the panel-selected task under the segment counter so running/paused sessions keep the chosen task visible without reading session payload.
```

---

## Weryfikacja wycinka

| Kryterium | Oczekiwanie |
|-----------|-------------|
| Pokrycie kotwicy | Major Faza 23 / 23.1 — linia pod licznikiem z opcjonalnym taskiem |
| docs / SPEC | Zgodne z `docs/frontend_ux.md` i `SPEC-FRONTEND.md` F-3 |
| Poza zakresem | Brak API/BFF/Sheets/feed/summary/truncate/`segmentLabel` |
| Kod | Refaktor fragmentu `teraz → zamień na`; jeden plik UI |
| Nagłówki | Wyłącznie `FAZA` / `KROK` |
| Commit | Jedna propozycja Conventional Commits (EN) na końcu FAZA 1 |
| Major | Nietknięty w tej sesji |

---

## Ślad do major (informacyjnie, po implementacji)

| Pozycja major | Po domknięciu DoD |
|---------------|-------------------|
| Faza 23 | `WYKONANY` |
| Krok 23.1 | `WYKONANY` |

Brak nowego `MILESTONE` w tej fazie.
