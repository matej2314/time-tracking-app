# Time Tracking App — feature plan: Faza 25 paginacja listy `/sheets`

**Kotwica major:** Faza 25 — Paginacja listy arkuszy (`/sheets`) (kroki 25.1–25.4)  
**Źródła:** `docs/dokumentacja_komunikacji.md`, `docs/frontend_ux.md`; `spec/SPEC-KOMUNIKACJA.md` (F-16), `SPEC-FRONTEND.md` (F-12), `SPEC-TESTY.md`; major `time-tracking-app_major_plan.md`  
**Plik:** `feature-plans/time-tracking-app_feature_plan_faza-25-sheets-pagination.md`  
**Statusy kroków:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

**Uwaga wejścia:** Faza 9 major = `ODŁOŻONA` — świadome odłożenie potwierdzone w sesji. Prefiks faz 1–8 / 10–24 = `WYKONANY`; milestone’y A–D = `OSIĄGNIĘTY`.

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Cała Faza 25 major: dual-mode `GET /sheets` + BFF forward query + UI select `pageSize`/strony + regresja trybu bez query i delete |
| Poza zakresem | Nowy endpoint listujący arkusze; zmiana semantyki delete `active`/`archived`; obowiązkowa paginacja jak `/intervals` (tu dual-mode); E2E Playwright (SPEC-TESTY nie wymaga osobnego smoke `/sheets` dla paginacji); przepisywanie historii Fazy 8 |
| Pass rozwojowy | API → BFF → UI → regresja. **Brak przesunięć** względem major 25.1→25.2→25.3→25.4 |
| Biblioteki | NestJS 12 `@Query` + `ValidationPipe` / `class-validator` + `class-transformer` `@Type(() => Number)` (Context7 `/nestjs/docs.nestjs.com`: query to string → `transform: true`; `@IsOptional` vs `@ValidateIf`); Prisma `count` + `findMany` `skip`/`take` jak `IntervalsService.list`; Next Route Handler + `URLSearchParams` jak `/api/intervals`; Select/Button shadcn jak `/summary` |

---

## Założenia

- Normy: `SPEC-KOMUNIKACJA` F-16; `SPEC-FRONTEND` F-12; `docs/dokumentacja_komunikacji.md` (sekcja `/sheets`); `docs/frontend_ux.md` (`/sheets`).
- **Dual-mode (≠ `/intervals`):** brak `page` **i** `pageSize` → `SheetView[]`; oba obecne → `{ items, meta }`; tylko jeden → błąd walidacji (**bez** domyślania drugiego). Allowlista `pageSize`: `10` / `25` / `50` / `100`. `page` od 1; poza zakresem — pusta strona / meta jak `/intervals` (`totalPages = 0` gdy `totalItems === 0`).
- **UI zawsze** woła tryb z query (`page` + `pageSize`, domyślnie `pageSize=25`). Nawigacja stron: prev/next jak `/summary` (dozwolone przez F-12).
- **Po Usuń:** refresh bieżącej strony; jeśli `items.length === 0` i `page > 1` → `page - 1` i ponowny odczyt.
- **BFF:** forward `page`/`pageSize` bez XOR / bez inventowania brakującego parametru (reguła dual-mode w **api**).
- **Typy:** brandowane `SheetId` / `UserId` w api; frontend: jawne typy granicy (`SheetsListResult`); bez `any`. Frontend bez unitów komponentów (`SPEC-TESTY` F-4) — unit serwisu + integracja HTTP.

---

## FAZA 1 — Paginacja listy arkuszy (`/sheets`)

Mapowanie: major 25.1–25.4.

### KROK 1 — API: `GET /sheets` dual-mode

**Status:** `WYKONANY`

**Cel:** Opcjonalna paginacja istniejącego `GET /sheets` — major 25.1, `SPEC-KOMUNIKACJA` F-16; bez nowego endpointu; izolacja per `userId` bez zmian.

**Artefakty:**

- Nowy: `apps/api/src/sheets/dto/list-sheets-query.dto.ts`
- Zmiana: `apps/api/src/sheets/sheets.service.ts`
- Zmiana: `apps/api/src/sheets/sheets.controller.ts`
- Zmiana: `apps/api/src/sheets/sheets.service.spec.ts` (case’y dual-mode)

**Implementacja**

#### Nowy plik — `apps/api/src/sheets/dto/list-sheets-query.dto.ts`

Bez domyślnych wartości `page`/`pageSize` (inaczej niż `ListIntervalsQueryDto` — tu brak parametrów = tryb pełnej listy).

```typescript
import { Type } from "class-transformer";
import { IsIn, IsInt, IsOptional, Min } from "class-validator";

export const SHEET_PAGE_SIZES = [10, 25, 50, 100] as const;
export type SheetPageSize = (typeof SHEET_PAGE_SIZES)[number];

export class ListSheetsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsIn(SHEET_PAGE_SIZES)
  pageSize?: number;
}
```

Źródło praktyki: Context7 NestJS Validation — query string + `transform` / `@Type(() => Number)`; `@IsOptional` pomija walidatory gdy wartość `undefined` (brak obu parametrów = OK). XOR obu pól egzekwuje controller (poniżej), nie BFF.

#### Refaktor — `apps/api/src/sheets/sheets.service.ts`

`teraz` (sygnatura + ciało `list`):

```typescript
  async list(userId: UserId): Promise<SheetView[]> {
    const rows = await this.prisma.sheet.findMany({
      where: { userId },
      include: { project: { select: { name: true } } },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    });
    return rows.map(toView);
  }
```

`zamień na`:

```typescript
export type SheetsListResult = {
  items: SheetView[];
  meta: {
    page: number;
    pageSize: SheetPageSize;
    totalItems: number;
    totalPages: number;
  };
};

export type ListSheetsPagination = {
  page: number;
  pageSize: SheetPageSize;
};

  async list(userId: UserId): Promise<SheetView[]>;
  async list(
    userId: UserId,
    pagination: ListSheetsPagination,
  ): Promise<SheetsListResult>;
  async list(
    userId: UserId,
    pagination?: ListSheetsPagination,
  ): Promise<SheetView[] | SheetsListResult> {
    const where = { userId };
    const orderBy = [
      { status: "asc" as const },
      { createdAt: "desc" as const },
    ];
    const include = { project: { select: { name: true } } };

    if (pagination === undefined) {
      const rows = await this.prisma.sheet.findMany({
        where,
        include,
        orderBy,
      });
      return rows.map(toView);
    }

    const { page, pageSize } = pagination;
    const [totalItems, rows] = await this.prisma.$transaction([
      this.prisma.sheet.count({ where }),
      this.prisma.sheet.findMany({
        where,
        include,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize);
    return {
      items: rows.map(toView),
      meta: { page, pageSize, totalItems, totalPages },
    };
  }
```

Importy: dodać `type SheetPageSize` z DTO. `toView` / `remove` bez zmian.

#### Refaktor — `apps/api/src/sheets/sheets.controller.ts`

`teraz`:

```typescript
  @Get()
  list(@CurrentUser() user: AuthUser): Promise<SheetView[]> {
    return this.sheets.list(user.id);
  }
```

`zamień na`:

```typescript
  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: ListSheetsQueryDto,
  ): Promise<SheetView[] | SheetsListResult> {
    const hasPage = query.page !== undefined;
    const hasPageSize = query.pageSize !== undefined;
    if (hasPage !== hasPageSize) {
      throw new BadRequestException(
        "page and pageSize must both be provided or both omitted",
      );
    }
    if (hasPage && hasPageSize) {
      return this.sheets.list(user.id, {
        page: query.page as number,
        pageSize: query.pageSize as SheetPageSize,
      });
    }
    return this.sheets.list(user.id);
  }
```

Importy: `BadRequestException`, `Query`, `ListSheetsQueryDto`, `SheetPageSize`, `SheetsListResult`.

**Testy (unit, w tym kroku):**

- Istniejący `sheets_list_returns_active_and_archived_for_owner` — wywołanie `list(userId)` bez drugiego arg → nadal tablica (tryb pełny).
- Nowy: `list` z `{ page: 1, pageSize: 10 }` → `{ items, meta }` (harness: `count` + `findMany` z `skip`/`take`).
- Nowy: `page` poza zakresem (np. `page: 99` przy małej liczbie wierszy) → `items: []`, `meta.totalPages` spójne.

Aktualizacja harnessu `findMany`: respektować opcjonalne `skip`/`take`; dodać `prisma.sheet.count`.

**DoD kroku:**

- Bez query → pełna `SheetView[]`.
- `page`+`pageSize` z allowlisty → `{ items, meta }` z polami jak `/intervals`.
- Tylko jeden parametr / niedozwolony `pageSize` → 400 (envelope).
- Izolacja `userId` bez regresji.

---

### KROK 2 — BFF: forwarding query `page`/`pageSize`

**Status:** `WYKONANY`

**Cel:** Cienkie proxy — major 25.2, `SPEC-KOMUNIKACJA` F-16 / Faza 4.5; bez reguł dual-mode w BFF.

**Artefakty:**

- Zmiana: `apps/frontend/src/app/api/sheets/route.ts`

**Implementacja**

#### Refaktor — `apps/frontend/src/app/api/sheets/route.ts`

`teraz`:

```typescript
export async function GET(): Promise<Response> {
  const jar = await cookies();
  const result = await proxyToApi("/sheets", {
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}
```

`zamień na`:

```typescript
const SHEET_PAGE_SIZES = [10, 25, 50, 100] as const;

const SheetsQuery = z.object({
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce
    .number()
    .int()
    .refine((n): n is (typeof SHEET_PAGE_SIZES)[number] =>
      (SHEET_PAGE_SIZES as readonly number[]).includes(n),
    )
    .optional(),
});

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const raw = Object.fromEntries(url.searchParams.entries());
  const parsed = SheetsQuery.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid sheets query", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  // Forward tylko obecne klucze — bez XOR / bez domyślania (dual-mode w api).
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(parsed.data)) {
    if (value !== undefined) qs.set(key, String(value));
  }
  const path = qs.size > 0 ? `/sheets?${qs.toString()}` : "/sheets";

  const jar = await cookies();
  const result = await proxyToApi(path, {
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}
```

Importy: dodać `z` z `zod` (wzorzec `/api/intervals/route.ts`). `DELETE` w `[sheetId]/route.ts` bez zmian.

**DoD kroku:**

- Query z UI dociera do api; brak obu parametrów → `/sheets` bez query; BFF nie uzupełnia brakującego `page`/`pageSize`.

---

### KROK 3 — UI `/sheets`: select `pageSize` + strony

**Status:** `WYKONANY`

**Cel:** Kontrolki paginacji i zawsze tryb z query — major 25.3, `SPEC-FRONTEND` F-12 / `docs/frontend_ux.md`.

**Artefakty:**

- Zmiana: `apps/frontend/src/features/sheets/sheets.types.ts`
- Zmiana: `apps/frontend/src/app/(app)/sheets/page.tsx`
- Zmiana: `apps/frontend/src/features/sheets/sheets-panel.tsx`

**Implementacja**

#### Refaktor — `apps/frontend/src/features/sheets/sheets.types.ts`

`teraz`:

```typescript
export type CatalogSheet = {
  id: string;
  status: SheetStatus;
  spreadsheetId: string;
  spreadsheetUrl: string;
  projectId: string | null;
  projectName: string | null;
  syncedAt: string | null;
  createdAt: string;
};
```

`zamień na` (dopisek po `CatalogSheet`):

```typescript
export type SheetsListResult = {
  items: CatalogSheet[];
  meta: {
    page: number;
    pageSize: 10 | 25 | 50 | 100;
    totalItems: number;
    totalPages: number;
  };
};
```

#### Refaktor — `apps/frontend/src/app/(app)/sheets/page.tsx`

SSR jak `/summary`: pierwszy odczyt z `page=1&pageSize=25` (tryb paginacji).

`teraz` (istotny fragment):

```typescript
  const result = await proxyToApi("/sheets", {
    cookieHeader: cookieHeaderFrom(jar),
  });
  if (result.status === 401 || result.status >= 400) {
    redirect("/");
  }
  return <SheetsPanel initialSheets={result.body as CatalogSheet[]} />;
```

`zamień na`:

```typescript
const EMPTY_SHEETS: SheetsListResult = {
  items: [],
  meta: { page: 1, pageSize: 25, totalItems: 0, totalPages: 0 },
};

function asSheetsList(body: unknown): SheetsListResult {
  if (
    body != null &&
    typeof body === "object" &&
    "items" in body &&
    "meta" in body
  ) {
    return body as SheetsListResult;
  }
  return EMPTY_SHEETS;
}

  const result = await proxyToApi("/sheets?page=1&pageSize=25", {
    cookieHeader: cookieHeaderFrom(jar),
  });
  if (result.status === 401 || result.status >= 400) {
    redirect("/");
  }
  return (
    <SheetsPanel
      initialSheets={
        result.status < 400 ? asSheetsList(result.body) : EMPTY_SHEETS
      }
    />
  );
```

(Import `SheetsListResult`; usunąć nieużywany cast na samą tablicę.)

#### Refaktor — `apps/frontend/src/features/sheets/sheets-panel.tsx`

Kształt: stan `result` (`SheetsListResult`) + `page` / `pageSize`; `load(page, pageSize)` przez `apiFetch('/api/sheets?' + qs)`; select `pageSize` (domyślnie z `initialSheets.meta`); prev/next jak `/summary`; po Usuń → `load` z regułą pustej strony (nie sam lokalny `filter`).

Kluczowe fragmenty `zamień na` (props + load + delete + kontrolki):

```typescript
const PAGE_SIZES = [10, 25, 50, 100] as const;
type PageSize = (typeof PAGE_SIZES)[number];

export function SheetsPanel({
  initialSheets,
}: {
  initialSheets: SheetsListResult;
}): ReactElement {
  const [result, setResult] = useState(initialSheets);
  const [page, setPage] = useState(initialSheets.meta.page);
  const [pageSize, setPageSize] = useState<PageSize>(
    initialSheets.meta.pageSize,
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setResult(initialSheets);
    setPage(initialSheets.meta.page);
    setPageSize(initialSheets.meta.pageSize);
  }, [initialSheets]);

  async function load(nextPage: number, nextSize: PageSize): Promise<void> {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(nextPage),
        pageSize: String(nextSize),
      });
      const res = await apiFetch(`/api/sheets?${qs.toString()}`);
      if (!res.ok) {
        toast.error(errorMessage(await res.json().catch(() => null), res.status));
        return;
      }
      const body: unknown = await res.json();
      if (
        body == null ||
        typeof body !== "object" ||
        !("items" in body) ||
        !("meta" in body)
      ) {
        toast.error("Nieprawidłowa odpowiedź listy arkuszy");
        return;
      }
      const parsed = body as SheetsListResult;
      setResult(parsed);
      setPage(parsed.meta.page);
      setPageSize(parsed.meta.pageSize);
    } finally {
      setLoading(false);
    }
  }

  function deleteSheet(id: string, projectName: string): void {
    toast(`Czy na pewno chcesz usunąć arkusz dla projektu ${projectName}?`, {
      id: "confirm-delete-sheet",
      toasterId: CONFIRM_TOASTER_ID,
      duration: Infinity,
      action: {
        label: "Usuń",
        onClick: () => {
          void (async () => {
            const res = await apiFetch(`/api/sheets/${id}`, { method: "DELETE" });
            if (!res.ok && res.status !== 204) {
              toast.error(
                errorMessage(await res.json().catch(() => null), res.status),
              );
              return;
            }
            let nextPage = page;
            await load(nextPage, pageSize);
            // Po sukcesie: jeśli bieżąca strona pusta i page > 1 → zejście o 1.
            // load ustawia result — ponowny odczyt stanu przez callback poniżej:
          })();
        },
      },
      cancel: { label: "Anuluj", onClick: () => undefined },
    });
  }
```

Reguła pustej strony — w `onClick` po udanym DELETE (bez `router.refresh` jako SoT listy):

```typescript
            const qs = new URLSearchParams({
              page: String(page),
              pageSize: String(pageSize),
            });
            const listRes = await apiFetch(`/api/sheets?${qs.toString()}`);
            // …parse SheetsListResult…
            if (parsed.items.length === 0 && page > 1) {
              await load(page - 1, pageSize);
            } else {
              setResult(parsed);
              setPage(parsed.meta.page);
            }
```

Albo: `await load(page, pageSize)` → jeśli po `load` wiemy z odpowiedzi, że pusto i `page > 1`, drugi `load(page - 1, pageSize)`. Najprościej: helper `async function refreshAfterDelete(): Promise<void>` w panelu.

UI lista: mapować `result.items` (nie `sheets`). Kontrolki pod listą (wzorzec klas z `summary-panel`):

```tsx
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="sheets-page-size" className="text-[0.875rem]">
            pageSize
          </Label>
          <Select
            value={String(pageSize)}
            onValueChange={(value) => {
              if (typeof value !== "string") return;
              const size = Number(value);
              if ((PAGE_SIZES as readonly number[]).includes(size)) {
                void load(1, size as PageSize);
              }
            }}
            items={PAGE_SIZES.map((size) => ({
              value: String(size),
              label: String(size),
            }))}
            disabled={loading}
          >
            <SelectTrigger
              id="sheets-page-size"
              data-testid="sheets-page-size"
              className="h-11 w-full text-[1rem] md:h-8"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZES.map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          type="button"
          variant="ghost"
          className="h-11 md:h-8"
          disabled={loading || page <= 1}
          data-testid="sheets-page-prev"
          onClick={() => void load(page - 1, pageSize)}
        >
          Poprzednia
        </Button>
        <span className="text-muted-foreground">
          Strona {page} / {Math.max(1, result.meta.totalPages)}
        </span>
        <Button
          type="button"
          variant="ghost"
          className="h-11 md:h-8"
          disabled={loading || page >= Math.max(1, result.meta.totalPages)}
          data-testid="sheets-page-next"
          onClick={() => void load(page + 1, pageSize)}
        >
          Następna
        </Button>
      </div>
```

Zmiana `pageSize` resetuje do strony 1 (jak sensowne UX na `/summary` przy zmianie filtrów). Zachować listę / status / Usuń / confirm toast — **bez** usuwania istniejącej powierzchni.

**DoD kroku:**

- UI zawsze wysyła `page`+`pageSize`; domyślnie 25; zmiana strony / `pageSize` zmienia listę.
- Po Usuń: refresh; pusta strona i `page > 1` → zejście o 1.
- Semantyka Usuń (confirm + DELETE) bez regresji copy/UX.

---

### KROK 4 — Regresja: tryb bez query + semantyka delete

**Status:** `WYKONANY`

**Cel:** Potwierdzenie kontraktu Fazy 8 + dual-mode — major 25.4; `SPEC-TESTY` F-2 / F-6 (dokładać, nie wykasowywać zielonych).

**Artefakty:**

- Zmiana: `apps/api/src/sheets/sheets.service.spec.ts` (jeśli brakuje case’ów z KROK 1)
- Zmiana: `apps/api/test/integration/api.integration.spec.ts`

**Implementacja**

Integracja — **dodać** (nie zastępować `integration_sheets_list_with_auth`):

```typescript
  it("integration_sheets_list_paginated_returns_items_meta", async () => {
    const cookie = await login();
    const res = await fetch(`${baseUrl}/sheets?page=1&pageSize=10`, {
      headers: { cookie },
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      items: unknown[];
      meta: {
        page: number;
        pageSize: number;
        totalItems: number;
        totalPages: number;
      };
    };
    expect(Array.isArray(body.items)).toBe(true);
    expect(body.meta.page).toBe(1);
    expect(body.meta.pageSize).toBe(10);
    expect(typeof body.meta.totalItems).toBe("number");
    expect(typeof body.meta.totalPages).toBe("number");
  });

  it("integration_sheets_list_only_page_returns_400", async () => {
    const cookie = await login();
    const res = await fetch(`${baseUrl}/sheets?page=1`, {
      headers: { cookie },
    });
    expect(res.status).toBe(400);
  });

  it("integration_sheets_list_invalid_page_size_returns_400", async () => {
    const cookie = await login();
    const res = await fetch(`${baseUrl}/sheets?page=1&pageSize=7`, {
      headers: { cookie },
    });
    expect(res.status).toBe(400);
  });
```

Istniejące:

- `integration_sheets_list_with_auth` — **zostaje** (bez query → tablica).
- `integration_sheets_delete_active_*` / `archived_*` / 404 / 401 — **bez zmian zakresu** (regresja semantyki delete).

**DoD kroku:**

- Bez query → pełna tablica (klient spoza UI).
- Paginacja + walidacja XOR / allowlista pokryte w integracji.
- Delete `active`/`archived` zielone jak przed Fazą 25.

---

#### Propozycja commit message

```text
feat(sheets): add optional dual-mode pagination to GET /sheets

UI /sheets always requests page+pageSize; clients without query keep the full array.
```

---

## Weryfikacja wycinka

| Kryterium | Dowód |
|-----------|--------|
| Dual-mode F-16 | Unit + integracja: brak query / oba / jeden / zły `pageSize` |
| UI F-12 | Select `pageSize` (domyślnie 25), prev/next, zawsze query; refresh po Usuń z zejściem strony |
| BFF cienki | Forward bez XOR / bez defaultów |
| Delete bez regresji | Istniejące testy delete + UI confirm |
| Brak nowego endpointu | Tylko rozszerzenie `GET /sheets` |
| Typy | Overload api; `SheetsListResult` na froncie; bez `any` |

---

## Ślad do major (po implementacji — poza tą sesją)

| Pozycja major | Po wdrożeniu |
|---------------|--------------|
| Faza 25 | `WYKONANY` |
| Krok 25.1 | `WYKONANY` |
| Krok 25.2 | `WYKONANY` |
| Krok 25.3 | `WYKONANY` |
| Krok 25.4 | `WYKONANY` |

Ten plan **nie** zmienia pliku major.
