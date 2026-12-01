# Time Tracking App — feature plan: Faza 6 Create katalogu w modalu

**Kotwica major:** Faza 6 — Create katalogu w modalu (`/employers`, `/projects`) (kroki 6.1, 6.2)  
**Źródła:** `docs/frontend_ux.md` (create katalogu, DS v1); `spec/SPEC-FRONTEND.md` (F-8, F-6, F-7); major `time-tracking-app_major_plan.md`  
**Plik:** `feature-plans/time-tracking-app_feature_plan_faza-6-catalog-modal.md`  
**Statusy kroków:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Cała Faza 6 major (6.1 + 6.2) |
| Refaktor względem | Faza 4 / Krok 4.3 (WYKONANY) — inline create → Dialog |
| Wyjątek ścieżki wstecz | Faza 5 major **nie** jest `WYKONANY`; start Fazy 6 uzgodniony z prowadzącym (refaktor UX Fazy 4, niezależny od jakości/E2E) |
| Poza zakresem | API / BFF / envelope / persistence / Sheets; edycja `docs/mockups/`; E2E Playwright; delete/edycja poza patternem create; nowe zależności UI |
| Pass rozwojowy | `Select` z `components/ui` od razu w KROK 1 (projects) — bez dwuetapowego refaktoru tej samej formy; KROK 2 = DoD DS. Brak przesunięć między fazami major. |
| Biblioteki | Base UI Dialog / Select przez shadcn w `components/ui` — Context7 `/websites/base-ui_react`: `Dialog` controlled `open` + `onOpenChange`; `Select` controlled `value` + `onValueChange` |

---

## Założenia

- Normy: `SPEC-FRONTEND` F-8 (zachowania), F-6 (DS / shadcn), F-7 (`features/catalog/`); `docs/frontend_ux.md` § Create katalogu + Komponenty.
- Istnieją: `apps/frontend/src/components/ui/dialog.tsx`, `select.tsx`, `button.tsx`, `input.tsx`, `label.tsx` — **bez** nowych plików w `components/ui`.
- Create idzie wyłącznie BFF `POST /api/employers` / `POST /api/projects` (bez zmian kontraktu).
- Pauza sukcesu: stała **600 ms** (w przedziale 0,5–0,7 s z docs/SPEC).
- Typy: `strict` w frontendzie; unia dyskryminowana feedbacku formularza; bez `any`.
- Unit testów komponentów **nie** dokładamy (`SPEC-FRONTEND` / `docs/testy.md`).

---

## FAZA 1 — Create katalogu w modalu

**Mapowanie major:** Kroki 6.1 + 6.2.  
**Status fazy (informacyjnie):** `WYKONANY`

### KROK 1 — Modal create na `/employers` i `/projects`

**Status:** `WYKONANY`

**Cel:** Formularz create employers/projects wyłącznie w Dialog; **Dodaj** = toggle; **Zapisz** = submit; sukces / błąd / close zgodnie z F-8 i major 6.1. Źródła: major 6.1, `docs/frontend_ux.md`, `SPEC-FRONTEND` F-8.

**Artefakty:**

- Zmiana: `apps/frontend/src/features/catalog/employers-panel.tsx`
- Zmiana: `apps/frontend/src/features/catalog/projects-panel.tsx`

**Biblioteki / API (Context7 Base UI):**

- `Dialog` (`DialogPrimitive.Root` w wrapperze): `open` + `onOpenChange` — przy `open === false` reset pól + feedback.
- Overlay + ×: już w `DialogContent` (`DialogOverlay` + `showCloseButton`); klik w backdrop zamyka Root.
- `Select`: `value` + `onValueChange` dla `employerId` w modalu projects.

**Implementacja — kolejność**

1. `employers-panel.tsx` — stan modala + feedback + create w Dialog.
2. `projects-panel.tsx` — to samo; wybór pracodawcy przez `Select` (nie natywny `<select>`).

#### Refaktor — `employers-panel.tsx`

**teraz** (stan + create + inline form):

```tsx
const [name, setName] = useState("");
const [error, setError] = useState<string | null>(null);

async function createEmployer(e: FormEvent): Promise<void> {
  e.preventDefault();
  setError(null);
  const res = await fetch("/api/employers", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) {
    setError(errorMessage(await res.json().catch(() => null), res.status));
    return;
  }
  setName("");
  await refresh();
}

// … JSX:
<form
  className="mt-4 flex flex-wrap items-end gap-2"
  onSubmit={(e) => void createEmployer(e)}
>
  <div className="flex min-w-[12rem] flex-1 flex-col gap-1.5">
    <Label htmlFor="employer-name">Nazwa</Label>
    <Input
      id="employer-name"
      placeholder="np. self"
      value={name}
      onChange={(ev) => setName(ev.target.value)}
      required
    />
  </div>
  <Button type="submit" className="rounded-full">
    Dodaj
  </Button>
</form>

{error ? (
  <p className="mt-3 text-[0.9rem] text-destructive">{error}</p>
) : null}
```

**zamień na:**

```tsx
const SUCCESS_CLOSE_MS = 600;

type FormFeedback =
  | { readonly kind: "error"; readonly text: string }
  | { readonly kind: "success"; readonly text: string };

const [name, setName] = useState("");
const [feedback, setFeedback] = useState<FormFeedback | null>(null);
const [open, setOpen] = useState(false);
const [submitting, setSubmitting] = useState(false);

function resetForm(): void {
  setName("");
  setFeedback(null);
}

function handleOpenChange(next: boolean): void {
  setOpen(next);
  if (!next) {
    resetForm();
  }
}

async function createEmployer(e: FormEvent): Promise<void> {
  e.preventDefault();
  setFeedback(null);
  setSubmitting(true);
  try {
    const res = await fetch("/api/employers", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (!res.ok) {
      setFeedback({
        kind: "error",
        text: errorMessage(await res.json().catch(() => null), res.status),
      });
      return;
    }
    setFeedback({ kind: "success", text: "Dodano pracodawcę." });
    await new Promise<void>((resolve) => {
      window.setTimeout(resolve, SUCCESS_CLOSE_MS);
    });
    handleOpenChange(false);
    await refresh();
  } finally {
    setSubmitting(false);
  }
}

// … po <ul> (nad listą nie — button Dodaj nad listą):
```

Układ JSX (struktura docelowa panelu):

```tsx
return (
  <div className="w-full">
    <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight">
      Employers
    </h1>
    <p className="mt-1 text-muted-foreground">CRUD pracodawców przez BFF.</p>

    <div className="mt-4 flex justify-end">
      <Button
        type="button"
        className="rounded-full"
        onClick={() => handleOpenChange(!open)}
      >
        Dodaj
      </Button>
    </div>

    <ul className="mt-4">
      {/* bez zmian mapowania / empty */}
    </ul>

    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nowy pracodawca</DialogTitle>
        </DialogHeader>
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => void createEmployer(e)}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="employer-name">Nazwa</Label>
            <Input
              id="employer-name"
              placeholder="np. self"
              value={name}
              onChange={(ev) => setName(ev.target.value)}
              required
              disabled={submitting}
            />
            {feedback ? (
              <p
                className={
                  feedback.kind === "error"
                    ? "text-[0.9rem] text-destructive"
                    : "text-[0.9rem] text-muted-foreground"
                }
              >
                {feedback.text}
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button
              type="submit"
              className="rounded-full"
              disabled={submitting}
            >
              Zapisz
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </div>
);
```

Importy do dopisania: `Dialog`, `DialogContent`, `DialogFooter`, `DialogHeader`, `DialogTitle` z `@/components/ui/dialog`. Usuń nieużywane po przeniesieniu inline form.

**Uwaga delete:** `deleteEmployer` może ustawiać `setFeedback` tylko gdy modal otwarty — albo osobny `listError` pod listą. Najmniejsza zmiana: zostaw komunikat błędu delete **pod listą** jako `listError: string | null` (nie mieszać z feedbackiem create w modalu).

```tsx
const [listError, setListError] = useState<string | null>(null);

async function deleteEmployer(id: string, employerName: string): Promise<void> {
  if (!window.confirm(`Usunąć pracodawcę „${employerName}”?`)) return;
  setListError(null);
  const res = await fetch(`/api/employers/${id}`, { method: "DELETE" });
  if (!res.ok && res.status !== 204) {
    setListError(errorMessage(await res.json().catch(() => null), res.status));
    return;
  }
  await refresh();
}

// pod <ul>:
{listError ? (
  <p className="mt-3 text-[0.9rem] text-destructive">{listError}</p>
) : null}
```

#### Refaktor — `projects-panel.tsx`

**teraz** (inline form + natywny `<select>`):

```tsx
<form
  className="mt-4 flex flex-col gap-3"
  onSubmit={(e) => void createProject(e)}
>
  {/* Input name, native select employer, Input stack, Button „Dodaj projekt” */}
</form>
{error ? (
  <p className="mt-3 text-[0.9rem] text-destructive">{error}</p>
) : null}
```

**zamień na** (ten sam kontrakt co employers: `open` / `feedback` / `SUCCESS_CLOSE_MS` / `listError` dla delete):

```tsx
const SUCCESS_CLOSE_MS = 600;

type FormFeedback =
  | { readonly kind: "error"; readonly text: string }
  | { readonly kind: "success"; readonly text: string };

const [feedback, setFeedback] = useState<FormFeedback | null>(null);
const [listError, setListError] = useState<string | null>(null);
const [open, setOpen] = useState(false);
const [submitting, setSubmitting] = useState(false);

function resetForm(): void {
  setName("");
  setStack("");
  setFeedback(null);
  setEmployerId(employers[0]?.id ?? "");
}

function handleOpenChange(next: boolean): void {
  setOpen(next);
  if (!next) {
    resetForm();
  }
}

async function createProject(e: FormEvent): Promise<void> {
  e.preventDefault();
  setFeedback(null);
  setSubmitting(true);
  try {
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name,
        employerId,
        ...(stack ? { stack } : {}),
      }),
    });
    if (!res.ok) {
      setFeedback({
        kind: "error",
        text: errorMessage(await res.json().catch(() => null), res.status),
      });
      return;
    }
    setFeedback({ kind: "success", text: "Dodano projekt." });
    await new Promise<void>((resolve) => {
      window.setTimeout(resolve, SUCCESS_CLOSE_MS);
    });
    handleOpenChange(false);
    await refresh();
  } finally {
    setSubmitting(false);
  }
}
```

JSX: **Dodaj** nad listą (toggle), lista bez zmian, modal:

```tsx
<Dialog open={open} onOpenChange={handleOpenChange}>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Nowy projekt</DialogTitle>
    </DialogHeader>
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => void createProject(e)}
    >
      <div className="flex flex-col gap-1.5 text-[0.95rem]">
        <Label htmlFor="project-name">Nazwa projektu</Label>
        <Input
          id="project-name"
          placeholder="Nazwa"
          value={name}
          onChange={(ev) => setName(ev.target.value)}
          required
          disabled={submitting}
        />
      </div>
      <div className="flex flex-col gap-1.5 text-[0.95rem]">
        <Label htmlFor="project-employer">Pracodawca</Label>
        <Select
          value={employerId || null}
          onValueChange={(value) => {
            if (typeof value === "string") {
              setEmployerId(value);
            }
          }}
          disabled={employers.length === 0 || submitting}
        >
          <SelectTrigger id="project-employer" className="w-full">
            <SelectValue placeholder="Wybierz pracodawcę" />
          </SelectTrigger>
          <SelectContent>
            {employers.map((employer) => (
              <SelectItem key={employer.id} value={employer.id}>
                {employer.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1.5 text-[0.95rem]">
        <Label htmlFor="project-stack">Stack (opcjonalnie)</Label>
        <Input
          id="project-stack"
          placeholder="Nest / Next"
          value={stack}
          onChange={(ev) => setStack(ev.target.value)}
          disabled={submitting}
        />
        {feedback ? (
          <p
            className={
              feedback.kind === "error"
                ? "text-[0.9rem] text-destructive"
                : "text-[0.9rem] text-muted-foreground"
            }
          >
            {feedback.text}
          </p>
        ) : null}
      </div>
      <DialogFooter>
        <Button
          type="submit"
          className="rounded-full"
          disabled={!employerId || submitting}
        >
          Zapisz
        </Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
```

Importy: Dialog\* + `Select`, `SelectContent`, `SelectItem`, `SelectTrigger`, `SelectValue` z `@/components/ui/select`. Usuń natywny `<select>`.

**Testy:** brak nowych unitów komponentów. Smoke ręczny: obie trasy — otwórz/zamknij Dodaj, ×, overlay, sukces, błąd walidacji/API.

**DoD kroku:**

- Na `/employers` i `/projects` brak inline create na stronie.
- **Dodaj** przełącza modal; create tylko w Dialog; submit **Zapisz**.
- Sukces: message pod polem → ~600 ms → close + refresh listy.
- Błąd: message pod polem, modal otwarty.
- × oraz overlay zamykają bez create i resetują formularz.
- Delete nadal działa; błąd delete nie psuje stanu modala create.

---

### KROK 2 — Spójność z design systemem

**Status:** `WYKONANY`

**Cel:** Create korzysta wyłącznie z Dialog/Select/Button/Input/Label z `components/ui` i tokenów DS v1 — bez równoległego zestawu kontrolek i bez edycji mockupów. Źródła: major 6.2, `docs/frontend_ux.md` § Komponenty, `SPEC-FRONTEND` F-6 / F-8.

**Artefakty:**

- Weryfikacja / ewentualne drobne poprawki klas w tych samych panelach z KROK 1 (bez nowych plików UI).

**Implementacja**

1. Checklist w obu panelach:
   - Dialog = `@/components/ui/dialog` (nie własny overlay/`div` modal).
   - Projects: employer picker = `@/components/ui/select` (zero natywnego `<select>` w create).
   - Kolory komunikatów: `text-destructive` / `text-muted-foreground`; primary CTA `rounded-full` jak w DS.
2. Jeśli po KROK 1 checklist zielona → **zero diffu**.
3. Jeśli coś odstaje (np. szerokość `SelectTrigger`, brak `w-full`) → najmniejsza poprawka klas w tym samym pliku.

**Biblioteki / API:** bez nowych pakietów; bez `npx shadcn add …` jeśli komponent już jest.

**Testy:** smoke wizualny light/dark — modal czytelny, focus ring z tokenów, bez drugiego accentu.

**DoD kroku:**

- Create na obu trasach używa Dialog (+ Select w projects) z `components/ui`.
- Brak nowego zestawu kontrolek pod ten flow.
- Brak edycji `docs/mockups/`.

---

#### Propozycja commit message

```text
feat(catalog): move employer and project create into a Dialog modal

Match F-8: Dodaj toggles the modal, Zapisz submits, success shows a short message then closes, errors stay open.
```

---

## Weryfikacja wycinka

| Kryterium | Dowód |
|-----------|--------|
| Major 6.1 | Obserwowalne zachowania Dodaj / Zapisz / message / close na `/employers` i `/projects` |
| Major 6.2 | Dialog + Select z `components/ui`, tokeny DS |
| `SPEC-FRONTEND` F-8 | Checklist kryteriów akceptacji create w modalu |
| `docs/frontend_ux.md` | Create katalogu zgodny z § Zachowania UX |
| Poza zakresem | Brak zmian API/BFF; brak edycji mockupów; historia Fazy 4 / Milestone D nietknięta w major |

---

## Ślad do major (po implementacji — informacyjnie)

Ten skill **nie** edytuje major. Po domknięciu DoD implementacji (osobna sesja) oczekiwane oznaczenia:

| Pozycja major | Po implementacji |
|---------------|------------------|
| Krok 6.1 | `WYKONANY` |
| Krok 6.2 | `WYKONANY` |
| Faza 6 | `WYKONANY` |

Faza 5 i jej milestone’e — bez zmian w tej kotwicy (wyjątek ścieżki wstecz pozostaje lokalny dla tego wycinka).
