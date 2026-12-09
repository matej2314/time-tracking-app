# Time Tracking App — feature plan: Faza 20.7 Usuń Interval z `/summary`

**Kotwica major:** Faza 20.7 — Usuń Interval z tabeli `/summary` (kroki 20.7.1–20.7.3)  
**Źródła:** `docs/frontend_ux.md`, `docs/dokumentacja_koncepcyjna.md`, `docs/dictionary.md`, `docs/data_flow.md` (§3c), `docs/dokumentacja_komunikacji.md`; `spec/SPEC-FRONTEND.md` (F-1, F-4, F-15), `SPEC-KOMUNIKACJA.md` (F-1 delete Interval), `SPEC-TESTY.md`; major `time-tracking-app_major_plan.md`  
**Plik:** `feature-plans/time-tracking-app_feature_plan_faza-20-7-summary-delete-interval.md`  
**Statusy kroków:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

**Uwaga wejścia:** Faza 9 major = `ODŁOŻONA` — świadome odłożenie potwierdzone w sesji. Ten plan **nie** ożywia edit/delete Tracking (`PATCH`/`DELETE /tracking`).

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Cała Faza 20.7 major: Usuń zamkniętego Interval na `/summary` + refresh listy + refetch „Statystyk” |
| Poza zakresem | Nowe endpointy HTTP; edit/delete Tracking (Faza 9); Task (Faza 21); zmiana semantyki `DELETE /intervals/:intervalId`; lokalne sumowanie tabeli; trasa `/stats` |
| Pass rozwojowy | **Przesunięcie:** ekspozycja `revision` w `SummaryStatsBlock` (jak `DailyStatsBlock`) przed wiringiem sukcesu Usuń. Dalej: Usuń UI → refresh/refetch → smoke |
| Biblioteki | Sonner (`toast` + `CONFIRM_TOASTER_ID`) i React `useEffect([revision])` — **reuse API już w repo** (`day-feed-list`, `daily-stats-block`); Context7 nie wymagany |

---

## Założenia

- Normy: `SPEC-FRONTEND` F-4 / F-15; `SPEC-KOMUNIKACJA` F-1 (delete Interval z `/home` **i** `/summary`); `docs/frontend_ux.md` (`/summary` → Usuń); `docs/data_flow.md` §3c.
- **Reuse API:** BFF `DELETE /api/intervals/:intervalId` (`apps/frontend/src/app/api/intervals/[intervalId]/route.ts`) + Nest z Fazy 20.6 — **bez** nowego route.
- **Usuń tylko** gdy `endedAt != null` (typ `IntervalListItem`); otwarty wiersz bez buttona.
- **Confirm:** toast Sonner z `toasterId: CONFIRM_TOASTER_ID` (wzorzec `day-feed-list` / `/sheets`) — nie osobny Dialog.
- **Po sukcesie:** `toast.success` → `load(filters, page)` (bieżące filtry/paginacja) + bump `statsRevision` → refetch `GET /statistics/summary` przez blok; **bez** lokalnego sumowania tabeli.
- **Typy:** props `revision: number`; bez `any`; `endedAt: string | null` już w `summary.types.ts`. Frontend bez unitów komponentów (`SPEC-TESTY` F-4) — smoke manual / istniejące E2E bez nowych testów API.

---

## FAZA 1 — Usuń Interval z tabeli `/summary`

Mapowanie: major 20.7.1–20.7.3 (+ prep refetch pod 20.7.2).

### KROK 1 — SummaryStatsBlock: refetch na żądanie rodzica

**Status:** `WYKONANY`

**Cel:** Blok „Statystyki” przeładowuje agregat po usunięciu Interval — prep pod major 20.7.2; wzorzec jak `DailyStatsBlock.revision` (Faza 20.5 / 22). `SPEC-FRONTEND` F-4 (refetch po Usuń).

**Artefakty:**

- Zmiana: `apps/frontend/src/features/summary/summary-stats-block.tsx`

**Implementacja**

#### Refaktor — `apps/frontend/src/features/summary/summary-stats-block.tsx`

`teraz` (sygnatura + efekt mount-only):

```tsx
export function SummaryStatsBlock(): ReactElement | null {
  const [open, setOpen] = useState(false);
  const [stats, setStats] = useState<DayStatistics | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const next = await loadSummaryStatistics();
        if (!cancelled) setStats(next);
      } catch {
        // hide block on first-load failure (no last-good yet)
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready || stats == null || isEmptyAggregate(stats)) return null;
  // ... UI bez zmian strukturalnych
}
```

`zamień na`:

```tsx
export function SummaryStatsBlock({
  revision,
}: {
  revision: number;
}): ReactElement | null {
  const [open, setOpen] = useState(false);
  const [stats, setStats] = useState<DayStatistics | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const next = await loadSummaryStatistics();
        if (!cancelled) setStats(next);
      } catch {
        // first load: leave stats null → hide; refetch: keep last-good
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [revision]);

  if (!ready || stats == null || isEmptyAggregate(stats)) return null;
  // ... reszta UI (collapse, etykiety) bez zmian
}
```

**Uwagi:**

- Pusty agregat po delete ostatniego Interval → `isEmptyAggregate` → blok znika (jak SPEC: ukrycie przy pustej historii).
- Call site w `SummaryPanel` dostanie `revision` w KROKu 2/3 (tymczasowo `revision={0}` albo od razu state — wdrażać z KROKiem 2).

**Biblioteki / API:** React `useEffect` deps — jak `DailyStatsBlock`; bez nowych paczek.

**Testy:** brak unitów UI; weryfikacja w KROKu 3/4 (refetch po delete).

**DoD kroku:**

- `SummaryStatsBlock` przyjmuje `revision: number`; zmiana `revision` wywołuje ponowny `loadSummaryStatistics()`.
- Pusty agregat nadal ukrywa blok; brak regresji etykiet / collapse.

---

### KROK 2 — SummaryPanel: Usuń + confirm → DELETE

**Status:** `WYKONANY`

**Cel:** Button Usuń na zamkniętym Interval w tabeli i liście mobile `/summary` → confirm Sonner → `DELETE /api/intervals/:id`. Major 20.7.1; `SPEC-FRONTEND` F-4 / F-15; wzorzec `day-feed-list.confirmDelete`.

**Artefakty:**

- Zmiana: `apps/frontend/src/features/summary/summary-panel.tsx`

**Implementacja**

#### Refaktor — `apps/frontend/src/features/summary/summary-panel.tsx`

1. Importy: dodać `CONFIRM_TOASTER_ID` z `@/components/ui/sonner`; typ `IntervalListItem` z `@/features/summary/summary.types` (jeśli nie inferowany).

2. State pod KROK 1+3:

```tsx
const [statsRevision, setStatsRevision] = useState(0);
```

3. Helper confirm (lokalnie w pliku — **bez** wspólnego extractu z day-feed):

```tsx
function confirmDeleteInterval(
  item: IntervalListItem,
  onDeleted: () => void,
): void {
  toast(`Czy na pewno chcesz usunąć ten interwał?`, {
    id: `confirm-delete-summary-interval-${item.id}`,
    toasterId: CONFIRM_TOASTER_ID,
    duration: Infinity,
    action: {
      label: "Usuń",
      onClick: () => {
        void (async () => {
          const res = await apiFetch(`/api/intervals/${item.id}`, {
            method: "DELETE",
          });
          if (!res.ok && res.status !== 204) {
            toast.error(
              errorMessage(await res.json().catch(() => null), res.status),
            );
            return;
          }
          toast.success("Usunięto interwał.");
          onDeleted();
        })();
      },
    },
    cancel: { label: "Anuluj", onClick: () => undefined },
  });
}
```

4. W `SummaryPanel`: przekazać blokowi stats:

```tsx
<SummaryStatsBlock revision={statsRevision} />
```

5. **Mobile lista** (`md:hidden`): przy wierszu z `item.endedAt` — button Usuń:

```tsx
{item.endedAt ? (
  <Button
    type="button"
    variant="outline"
    size="sm"
    data-testid={`summary-delete-${item.id}`}
    disabled={loading}
    onClick={() =>
      confirmDeleteInterval(item, () => {
        // KROK 3: refresh + bump — wstawić tu pełny callback
      })
    }
  >
    Usuń
  </Button>
) : null}
```

6. **Tabela desktop:** dodać kolumnę (pusty `TableHead` lub bez etykiety) + `colSpan` empty state `5` → `6`; w wierszu:

```tsx
<TableCell className="text-right">
  {item.endedAt ? (
    <Button
      type="button"
      variant="outline"
      size="sm"
      data-testid={`summary-delete-${item.id}`}
      disabled={loading}
      onClick={() =>
        confirmDeleteInterval(item, () => {
          /* KROK 3 */
        })
      }
    >
      Usuń
    </Button>
  ) : null}
</TableCell>
```

**Kolejność w kroku:** najpierw helper + buttony (callback pusty / no-op tymczasowo OK tylko w trakcie edycji — w jednym PR z KROKiem 3 callback kompletny). Preferuj wdrożyć KROK 2+3 w jednej sesji implementacji, żeby nie commitować Usuń bez refresh.

**Biblioteki / API:** Sonner jak day-feed; `apiFetch` DELETE → istniejący BFF.

**Testy:** brak unitów; DoD przez UI smoke (KROK 4).

**DoD kroku:**

- Usuń widoczny tylko gdy `endedAt != null` (mobile + desktop).
- Klik → confirm toast; Anuluj nie woła DELETE.
- Błąd DELETE → `toast.error`, lista bez cichego blanku.
- Brak nowego API / braku `DELETE /tracking`.

---

### KROK 3 — Po sukcesie: refresh listy + refetch Statystyk

**Status:** `WYKONANY`

**Cel:** Po udanym delete lista i „Statystyki” spójne z DB. Major 20.7.2; `SPEC-FRONTEND` F-4; `docs/data_flow.md` §3c.

**Artefakty:**

- Zmiana: `apps/frontend/src/features/summary/summary-panel.tsx` (callback `onDeleted`)

**Implementacja**

#### Refaktor — callback sukcesu w `summary-panel.tsx`

`teraz` (placeholder z KROKu 2):

```tsx
confirmDeleteInterval(item, () => {
  /* KROK 3 */
});
```

`zamień na`:

```tsx
confirmDeleteInterval(item, () => {
  void load(filters, page);
  setStatsRevision((n) => n + 1);
});
```

**Uwagi:**

- `load` i `filters` / `page` z closure komponentu (jak paginacja).
- **Bez** lokalnego odejmowania `durationMs` od state listy ani ręcznej korekty sum w bloku stats.
- Gdy strona zostanie pusta po delete — akceptowalne (użytkownik wraca „Poprzednia”); **bez** auto-clamp page (ponytail).
- SSE day-feed z API i tak odświeży `/home` jeśli otwarte — tu nic nie robić.

**Biblioteki / API:** istniejące `load` + `loadSummaryStatistics` przez `revision`.

**Testy:** ręczne — delete zamkniętego → wiersz znika / meta się zmienia; „Czas pracy” / projekty w bloku odzwierciedlają usunięcie; delete ostatniego Interval w historii → blok „Statystyki” znika.

**DoD kroku:**

- Po sukcesie: toast sukcesu + odświeżona `GET /intervals` (te same filtry/page) + refetch `GET /statistics/summary`.
- Brak lokalnego sumowania tabeli.

---

### KROK 4 — Smoke: brak regresji `/home` / timer / agregatów

**Status:** `WYKONANY`

**Cel:** Major 20.7.3 — Usuń na „Interwały dobowe”, lifecycle timer, „Statystyki dzienne” i „Statystyki” działają jak przed fazą.

**Artefakty:** brak zmian kodu (checklist weryfikacji).

**Implementacja**

Checklist (manual / istniejące ścieżki E2E jeśli pokrywają):

1. `/home`: Usuń zamknięty interwał z feedu → toast + lista/SSE + stats dnia OK.
2. `/home`: start → pause → resume → stop bez regresji.
3. `/home`: blok „Statystyki dzienne” nadal refetch po SSE; etykiety bez zmian.
4. `/summary`: blok „Statystyki” collapse / hide empty bez regresji poza Usuń.
5. Faza 9 nadal nietknięta: brak UI edit/delete Tracking na `/summary`.

**Testy:** smoke jak wyżej; bez nowych testów Nest (semantyka DELETE już z 20.6).

**DoD kroku:**

- Brak regresji Usuń na `/home`, timera i obu bloków agregatu.
- Brak przypadkowego UI Tracking mutacji.

---

#### Propozycja commit message

```text
feat(summary): allow deleting closed intervals from the summary table

Reuse DELETE /intervals and refresh the list plus summary stats so /summary stays consistent without local aggregation.
```

---

## Weryfikacja wycinka

| Kryterium | Jak sprawdzić |
|-----------|----------------|
| Kotwica 20.7.1–20.7.3 | Usuń + confirm; refresh + refetch; smoke regresji |
| Docs / SPEC | `frontend_ux` Usuń na `/summary`; F-4 / F-15; data_flow §3c; bez `DELETE /tracking` |
| Brak nowego API | Tylko istniejący BFF DELETE |
| Pass rozwojowy | `revision` przed wiringiem sukcesu |
| Nagłówki | wyłącznie `FAZA` / `KROK` |
| Commit message | EN, Conventional Commits, na końcu FAZA 1 |
| Major nietknięty | tylko ślad poniżej |
| Faza 9 | nadal `ODŁOŻONA` |

---

## Ślad do major (po implementacji — poza tą sesją)

| Pozycja major | Po implementacji |
|---------------|------------------|
| Faza 20.7 | `WYKONANY` |
| Krok 20.7.1 | `WYKONANY` |
| Krok 20.7.2 | `WYKONANY` |
| Krok 20.7.3 | `WYKONANY` |
| Faza 9 | pozostaje `ODŁOŻONA` |

Ten skill **nie** zmienia pliku major ani nie uruchamia `/feature-implementation`.
