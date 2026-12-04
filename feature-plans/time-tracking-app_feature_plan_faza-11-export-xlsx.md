# Time Tracking App — feature plan: Faza 11 eksport `.xlsx` (`/export`)

**Kotwica major:** Faza 11 — Eksport `.xlsx` (`/export`) (kroki 11.1–11.2)  
**Źródła:** `docs/frontend_ux.md`, `docs/dokumentacja_komunikacji.md`, `docs/data_flow.md`, `docs/dictionary.md`, `docs/testy.md`; `spec/SPEC-FRONTEND.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-TESTY.md`, `SPEC-GRANICE.md`; major `time-tracking-app_major_plan.md`  
**Plik:** `feature-plans/time-tracking-app_feature_plan_faza-11-export-xlsx.md`  
**Statusy kroków:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

**Uwaga wejścia:** Faza 9 major ma status `ODŁOŻONA` — świadoma decyzja zleceniodawcy; ten wycinek **nie** zależy od mutacji Tracking / sync wierszy Sheets. Ziarno eksportu = **intervale** (zatwierdzone w sesji feature planu).

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Cała Faza 11 major: `GET /export` → `.xlsx` on-demand + UI `/export` z filtrami |
| Poza zakresem | Faza 9 (mutacje Tracking / update-delete wiersza), F12 multi-user, F13 `googleRefreshToken`, formaty inne niż `.xlsx`, trwały magazyn plików, Google Sheets, E2E Playwright tylko pod export, przełącznik ziarna tracking↔interval |
| Pass rozwojowy | Nest export (DB→buffer) → BFF proxy binarne → UI download. Helper `proxyBinaryToApi` w tym samym kroku co BFF. **Brak przesunięć** między fazami major. |
| Biblioteki | `exceljs` w `apps/api` (Context7 `/exceljs/exceljs`: `Workbook`, `worksheet.columns` / `addRow`, `workbook.xlsx.writeBuffer()` → `Promise<Buffer>`); Nest 12 `StreamableFile` z `@nestjs/common` (już w deps; opcje `type` / `disposition` / `length`); Next.js Route Handler + Zod (jak pozostałe BFF) |

---

## Założenia

- Normy: `SPEC-KOMUNIKACJA` F-9, F-13; `SPEC-FRONTEND` F-1, F-11, F-13; `docs/data_flow.md` §6b; `docs/frontend_ux.md` (`/export`); `docs/dokumentacja_komunikacji.md` (GET `/export`).
- **Ziarno:** jeden wiersz arkusza = jeden `TrackingInterval` (work \| pause), scoped do `userId` sesji — semantyka filtrów jak `GET /intervals` **bez** `type` / paginacji.
- **Filtry łączone, opcjonalne:** `projectId`, `employerId`, `from`, `to` (ISO-8601). Brak filtrów = wszystkie intervale użytkownika.
- **`from`/`to`:** filtr po `startedAt` interwału (`gte` / `lte`), jak w `IntervalsService`.
- **Otwarty interwał** (`endedAt = null`): `durationMs` liczone do `Date.now()` w momencie generowania (jak lista `/intervals`).
- **Kolumny arkusza:** `employerName`, `projectName`, `type`, `startedAt`, `endedAt`, `durationMs` (nagłówki w wierszu 1).
- **Bez SheetsPort / Google** — wyłącznie Prisma → `exceljs` → odpowiedź HTTP.
- **BFF:** walidacja Zod query + forward bajtów; bez reguł domenowych. Istniejący `proxyToApi` parsuje JSON — nowy `proxyBinaryToApi`.
- **UI:** filtry lokalne + przycisk „Pobierz `.xlsx`” (ręczne); stany loading/error jawne; `fetch` → `blob` → `a.download`. Selecty projekt/pracodawca jak na `/summary`.
- Typy: brandowane ID na granicy api (`asProjectId` / `asEmployerId`); bez `any`. Frontend v1: bez unitów komponentów (`SPEC-TESTY` F-4).
- Testy: unit `ExportService` (buffer / magic bytes ZIP) + integracja `GET /export` (auth, Content-Type, PK header).

---

## FAZA 1 — Endpoint eksportu `.xlsx`

Mapowanie: major 11.1.

### KROK 1 — Nest: moduł `export` (DTO, service DB→xlsx, controller)

**Status:** `W_TRAKCIE`

**Cel:** Chroniony `GET /export` zwraca plik `.xlsx` z DB on-demand (`SPEC-KOMUNIKACJA` F-13, `docs/data_flow.md` §6b, major 11.1).

**Artefakty:**

- Zmiana: `apps/api/package.json` (+ `exceljs` via `pnpm --filter @time-tracking/api add exceljs`)
- Nowy: `apps/api/src/export/dto/export-query.dto.ts`
- Nowy: `apps/api/src/export/export.service.ts`
- Nowy: `apps/api/src/export/export.service.spec.ts`
- Nowy: `apps/api/src/export/export.controller.ts`
- Nowy: `apps/api/src/export/export.module.ts`
- Zmiana: `apps/api/src/app.module.ts` (import `ExportModule`)
- Zmiana: `apps/api/test/integration/api.integration.spec.ts` (scenariusz export)

**Implementacja**

#### Zależność

```bash
pnpm --filter @time-tracking/api add exceljs
```

(Context7 `/exceljs/exceljs`: typy własne paczki; `writeBuffer()` → `Promise<Buffer>`.)

#### Nowy plik — `apps/api/src/export/dto/export-query.dto.ts`

```typescript
import { IsISO8601, IsOptional, IsUUID } from "class-validator";

export class ExportQueryDto {
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @IsOptional()
  @IsUUID()
  employerId?: string;

  @IsOptional()
  @IsISO8601()
  from?: string;

  @IsOptional()
  @IsISO8601()
  to?: string;
}
```

#### Nowy plik — `apps/api/src/export/export.service.ts`

```typescript
import { Injectable } from "@nestjs/common";
import {
  type EmployerId,
  type ProjectId,
  type UserId,
} from "@time-tracking/shared";
import type { Prisma } from "@prisma/client";
import ExcelJS from "exceljs";
import { PrismaService } from "../prisma/prisma.service";

export type ExportFilters = {
  projectId?: ProjectId;
  employerId?: EmployerId;
  from?: Date;
  to?: Date;
};

const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

@Injectable()
export class ExportService {
  constructor(private readonly prisma: PrismaService) {}

  async buildXlsx(userId: UserId, filters: ExportFilters): Promise<Buffer> {
    const where: Prisma.TrackingIntervalWhereInput = {
      tracking: {
        userId,
        ...(filters.projectId !== undefined
          ? { projectId: filters.projectId }
          : {}),
        ...(filters.employerId !== undefined
          ? { project: { employerId: filters.employerId } }
          : {}),
      },
      ...(filters.from !== undefined || filters.to !== undefined
        ? {
            startedAt: {
              ...(filters.from !== undefined ? { gte: filters.from } : {}),
              ...(filters.to !== undefined ? { lte: filters.to } : {}),
            },
          }
        : {}),
    };

    const rows = await this.prisma.trackingInterval.findMany({
      where,
      include: {
        tracking: {
          include: {
            project: { include: { employer: true } },
          },
        },
      },
      orderBy: { startedAt: "desc" },
    });

    const now = Date.now();
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Intervals");
    sheet.columns = [
      { header: "employerName", key: "employerName", width: 24 },
      { header: "projectName", key: "projectName", width: 24 },
      { header: "type", key: "type", width: 10 },
      { header: "startedAt", key: "startedAt", width: 28 },
      { header: "endedAt", key: "endedAt", width: 28 },
      { header: "durationMs", key: "durationMs", width: 14 },
    ];

    for (const row of rows) {
      const endMs = row.endedAt?.getTime() ?? now;
      sheet.addRow({
        employerName: row.tracking.project.employer.name,
        projectName: row.tracking.project.name,
        type: row.type,
        startedAt: row.startedAt.toISOString(),
        endedAt: row.endedAt ? row.endedAt.toISOString() : "",
        durationMs: Math.max(0, endMs - row.startedAt.getTime()),
      });
    }

    const raw = await workbook.xlsx.writeBuffer();
    return Buffer.from(raw);
  }

  mimeType(): string {
    return XLSX_MIME;
  }
}
```

#### Nowy plik — `apps/api/src/export/export.controller.ts`

```typescript
import { Controller, Get, Query, StreamableFile, UseGuards } from "@nestjs/common";
import { asEmployerId, asProjectId } from "@time-tracking/shared";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { AuthUser } from "../auth/auth-user";
import { ExportQueryDto } from "./dto/export-query.dto";
import { ExportService } from "./export.service";

@Controller("export")
@UseGuards(AuthGuard)
export class ExportController {
  constructor(private readonly exportService: ExportService) {}

  @Get()
  async export(
    @CurrentUser() user: AuthUser,
    @Query() query: ExportQueryDto,
  ): Promise<StreamableFile> {
    const buffer = await this.exportService.buildXlsx(user.id, {
      ...(query.projectId !== undefined
        ? { projectId: asProjectId(query.projectId) }
        : {}),
      ...(query.employerId !== undefined
        ? { employerId: asEmployerId(query.employerId) }
        : {}),
      ...(query.from !== undefined ? { from: new Date(query.from) } : {}),
      ...(query.to !== undefined ? { to: new Date(query.to) } : {}),
    });

    return new StreamableFile(buffer, {
      type: this.exportService.mimeType(),
      disposition: 'attachment; filename="intervals-export.xlsx"',
      length: buffer.byteLength,
    });
  }
}
```

#### Nowy plik — `apps/api/src/export/export.module.ts`

```typescript
import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { ExportController } from "./export.controller";
import { ExportService } from "./export.service";

@Module({
  imports: [AuthModule],
  controllers: [ExportController],
  providers: [ExportService],
})
export class ExportModule {}
```

#### Refaktor — `apps/api/src/app.module.ts`

**teraz** (fragment importów + `imports`):

```typescript
import { DayFeedModule } from "./day-feed/day-feed.module";
import { TrackingModule } from "./tracking/tracking.module";
// …
    IntervalsModule,
    SheetsModule,
```

**zamień na:**

```typescript
import { DayFeedModule } from "./day-feed/day-feed.module";
import { ExportModule } from "./export/export.module";
import { TrackingModule } from "./tracking/tracking.module";
// …
    IntervalsModule,
    ExportModule,
    SheetsModule,
```

**Biblioteki / API**

- `exceljs`: `new ExcelJS.Workbook()` → `addWorksheet` → `columns` / `addRow` → `workbook.xlsx.writeBuffer()` (Context7 `/exceljs/exceljs`).
- Nest 12: `StreamableFile` (`type`, `disposition`, `length`) z `@nestjs/common` — streaming files; auth jak pozostałe zasoby chronione.

**Testy**

#### Nowy plik — `apps/api/src/export/export.service.spec.ts`

```typescript
import { asUserId } from "@time-tracking/shared";
import { ExportService } from "./export.service";

describe("ExportService", () => {
  it("builds xlsx buffer with ZIP magic bytes for empty result", async () => {
    const prisma = {
      trackingInterval: {
        findMany: jest.fn().mockResolvedValue([]),
      },
    };
    const service = new ExportService(prisma as never);
    const buffer = await service.buildXlsx(asUserId("11111111-1111-4111-8111-111111111111"), {});
    expect(buffer.byteLength).toBeGreaterThan(0);
    expect(buffer[0]).toBe(0x50); // P
    expect(buffer[1]).toBe(0x4b); // K
    expect(service.mimeType()).toContain("spreadsheetml");
  });

  it("maps interval row into workbook without throwing", async () => {
    const startedAt = new Date("2026-01-15T10:00:00.000Z");
    const endedAt = new Date("2026-01-15T11:00:00.000Z");
    const prisma = {
      trackingInterval: {
        findMany: jest.fn().mockResolvedValue([
          {
            type: "work",
            startedAt,
            endedAt,
            tracking: {
              project: {
                name: "P1",
                employer: { name: "E1" },
              },
            },
          },
        ]),
      },
    };
    const service = new ExportService(prisma as never);
    const buffer = await service.buildXlsx(asUserId("11111111-1111-4111-8111-111111111111"), {});
    expect(buffer[0]).toBe(0x50);
    expect(prisma.trackingInterval.findMany).toHaveBeenCalled();
  });
});
```

#### Integracja — dopisek w `apps/api/test/integration/api.integration.spec.ts`

Po istniejących testach intervals (kolejność dowolna w pliku):

```typescript
  it("integration_export_xlsx_after_stop", async () => {
    const cookie = await login();

    await fetch(`${baseUrl}/tracking/start`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie,
      },
      body: JSON.stringify({ projectId: SEED.projectId }),
    });
    await fetch(`${baseUrl}/tracking/stop`, {
      method: "POST",
      headers: { cookie },
    });

    const res = await fetch(`${baseUrl}/export`, { headers: { cookie } });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type") ?? "").toContain(
      "spreadsheetml.sheet",
    );
    const bytes = Buffer.from(await res.arrayBuffer());
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);

    const filtered = await fetch(
      `${baseUrl}/export?projectId=${SEED.projectId}&from=2020-01-01T00:00:00.000Z&to=2099-01-01T00:00:00.000Z`,
      { headers: { cookie } },
    );
    expect(filtered.status).toBe(200);
    expect(Buffer.from(await filtered.arrayBuffer())[0]).toBe(0x50);
  });

  it("integration_export_requires_auth", async () => {
    const res = await fetch(`${baseUrl}/export`);
    expect(res.status).toBe(401);
  });

  it("integration_export_invalid_project_id_returns_400", async () => {
    const cookie = await login();
    const res = await fetch(`${baseUrl}/export?projectId=not-a-uuid`, {
      headers: { cookie },
    });
    expect(res.status).toBe(400);
  });
```

**DoD kroku**

- `GET /export` (z cookie) → `200`, `Content-Type` spreadsheetml, body zaczyna się od `PK`.
- Bez auth → `401`.
- Niepoprawny UUID filtra → `400` (ValidationPipe).
- Brak wywołań SheetsPort / Google.
- Unit `ExportService` + 3 testy integracyjne zielone.

---

### KROK 2 — BFF: Zod + proxy binarne `/api/export`

**Status:** `W_TRAKCIE`

**Cel:** Lustrzana ścieżka BFF z walidacją query i przekazaniem bajtów `.xlsx` (`SPEC-KOMUNIKACJA` / `docs/dokumentacja_komunikacji.md` §BFF; major 11.1 DoD „BFF proxy”).

**Artefakty:**

- Zmiana: `apps/frontend/src/lib/api.ts` (`proxyBinaryToApi`)
- Nowy: `apps/frontend/src/app/api/export/route.ts`

**Implementacja**

#### Refaktor — `apps/frontend/src/lib/api.ts`

**teraz** (koniec pliku po `proxyOAuthGetToApi`): ostatnia funkcja OAuth bez binary helpera.

**zamień na** — dopisz na końcu pliku:

```typescript
export type BinaryProxyResult = {
  status: number;
  body: ArrayBuffer;
  contentType: string | null;
  contentDisposition: string | null;
};

/** GET binary (xlsx): do not JSON-parse body; forward Content-Type / Disposition. */
export async function proxyBinaryToApi(
  pathWithQuery: string,
  cookieHeader?: string | null,
): Promise<BinaryProxyResult> {
  const headers = new Headers();
  if (cookieHeader) {
    headers.set("cookie", cookieHeader);
  }
  const res = await fetch(`${apiBaseUrl()}${pathWithQuery}`, {
    method: "GET",
    headers,
    cache: "no-store",
  });
  return {
    status: res.status,
    body: await res.arrayBuffer(),
    contentType: res.headers.get("content-type"),
    contentDisposition: res.headers.get("content-disposition"),
  };
}
```

(`proxyToApi` / `proxyOAuthGetToApi` bez zmian.)

#### Nowy plik — `apps/frontend/src/app/api/export/route.ts`

```typescript
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { proxyBinaryToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

const ExportQuery = z.object({
  projectId: z.string().uuid().optional(),
  employerId: z.string().uuid().optional(),
  from: z.iso.datetime({ offset: true }).optional(),
  to: z.iso.datetime({ offset: true }).optional(),
});

const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const raw = Object.fromEntries(url.searchParams.entries());
  const parsed = ExportQuery.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid export query", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(parsed.data)) {
    if (value !== undefined) qs.set(key, String(value));
  }
  const path = qs.size > 0 ? `/export?${qs.toString()}` : "/export";

  const jar = await cookies();
  const result = await proxyBinaryToApi(path, cookieHeaderFrom(jar));

  if (result.status >= 400) {
    const text = new TextDecoder().decode(result.body);
    let body: unknown = text;
    try {
      body = JSON.parse(text) as unknown;
    } catch {
      // keep text
    }
    return NextResponse.json(
      typeof body === "object" && body !== null
        ? body
        : { message: "Export failed", statusCode: result.status },
      { status: result.status },
    );
  }

  const headers = new Headers();
  headers.set("Content-Type", result.contentType ?? XLSX_MIME);
  headers.set(
    "Content-Disposition",
    result.contentDisposition ??
      'attachment; filename="intervals-export.xlsx"',
  );
  return new NextResponse(result.body, { status: result.status, headers });
}
```

**Biblioteki / API**

- Zod 4 (już w frontend): `z.iso.datetime({ offset: true })` jak w `intervals/route.ts`.
- `fetch` + `arrayBuffer` — bez JSON na happy path.

**Testy**

- Brak osobnego suite BFF (`SPEC-TESTY`: proxy). Krytyczna asercja w integracji api (KROK 1). Smoke ręczny: UI → `/api/export` po FAZA 2.

**DoD kroku**

- `GET /api/export` z sesją cookie zwraca bajty `.xlsx` (nie JSON).
- Złe query → `400` JSON z BFF (bez wołania Nest przy fail Zod).
- Błąd Nest (np. 401) → JSON envelope / status, nie „zepsuty” xlsx.

---

#### Propozycja commit message

```text
feat(export): serve on-demand interval xlsx from GET /export

Add Nest ExportModule with exceljs buffer generation and a binary BFF
proxy so the UI can download filtered intervals without Sheets.
```

---

## FAZA 2 — UI `/export`

Mapowanie: major 11.2.

### KROK 1 — Feature panel + page + link w nav

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Widok filtrów + ręczne pobranie `.xlsx`; nav obejmuje `/export` (`SPEC-FRONTEND` F-11, F-13; `docs/frontend_ux.md`; major 11.2).

**Artefakty:**

- Nowy: `apps/frontend/src/features/export/export-panel.tsx`
- Nowy: `apps/frontend/src/app/(app)/export/page.tsx`
- Zmiana: `apps/frontend/src/components/app-shell.tsx` (NAV + `/export`)

**Implementacja**

#### Nowy plik — `apps/frontend/src/features/export/export-panel.tsx`

```tsx
"use client";

import { useState, type ReactElement } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type {
  CatalogEmployer,
  CatalogProject,
} from "@/features/catalog/catalog.types";

type Filters = {
  projectId: string;
  employerId: string;
  from: string;
  to: string;
};

function errorMessage(body: unknown, status: number): string {
  if (
    body != null &&
    typeof body === "object" &&
    "message" in body &&
    typeof (body as { message: unknown }).message === "string"
  ) {
    return (body as { message: string }).message;
  }
  return `Błąd ${status}`;
}

function buildQuery(filters: Filters): string {
  const qs = new URLSearchParams();
  if (filters.projectId) qs.set("projectId", filters.projectId);
  if (filters.employerId) qs.set("employerId", filters.employerId);
  if (filters.from) qs.set("from", `${filters.from}T00:00:00.000Z`);
  if (filters.to) qs.set("to", `${filters.to}T23:59:59.999Z`);
  return qs.toString();
}

const selectClassName =
  "h-11 w-full min-w-0 rounded-[var(--radius)] border border-border bg-card px-3.5 text-base text-foreground disabled:opacity-50 md:h-auto md:py-2.5 md:text-[0.95rem]";

export function ExportPanel({
  initialEmployers,
  initialProjects,
}: {
  initialEmployers: CatalogEmployer[];
  initialProjects: CatalogProject[];
}): ReactElement {
  const [employers] = useState(initialEmployers);
  const [projects] = useState(initialProjects);
  const [filters, setFilters] = useState<Filters>({
    projectId: "",
    employerId: "",
    from: "",
    to: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function download(): Promise<void> {
    setLoading(true);
    setError(null);
    try {
      const qs = buildQuery(filters);
      const res = await fetch(qs ? `/api/export?${qs}` : "/api/export");
      if (!res.ok) {
        const body: unknown = await res.json().catch(() => null);
        setError(errorMessage(body, res.status));
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "intervals-export.xlsx";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Nie udało się pobrać eksportu");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">
        Export
      </h1>
      <p className="mt-1 text-muted-foreground">
        Ręczny eksport intervali do `.xlsx` (filtry łączone; nie Sheets).
      </p>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:max-md:grid-cols-2 md:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
        <div className="flex min-w-0 flex-col gap-1.5 text-[0.95rem]">
          <Label htmlFor="export-project">Projekt</Label>
          <select
            id="export-project"
            data-testid="export-project"
            className={selectClassName}
            value={filters.projectId}
            onChange={(ev) =>
              setFilters((f) => ({ ...f, projectId: ev.target.value }))
            }
            disabled={loading}
          >
            <option value="">Wszystkie</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5 text-[0.95rem]">
          <Label htmlFor="export-employer">Pracodawca</Label>
          <select
            id="export-employer"
            data-testid="export-employer"
            className={selectClassName}
            value={filters.employerId}
            onChange={(ev) =>
              setFilters((f) => ({ ...f, employerId: ev.target.value }))
            }
            disabled={loading}
          >
            <option value="">Wszystkie</option>
            {employers.map((employer) => (
              <option key={employer.id} value={employer.id}>
                {employer.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5 text-[0.95rem]">
          <Label htmlFor="export-from">Od</Label>
          <Input
            id="export-from"
            data-testid="export-from"
            type="date"
            className="h-11 md:h-8"
            value={filters.from}
            onChange={(ev) =>
              setFilters((f) => ({ ...f, from: ev.target.value }))
            }
            disabled={loading}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5 text-[0.95rem]">
          <Label htmlFor="export-to">Do</Label>
          <Input
            id="export-to"
            data-testid="export-to"
            type="date"
            className="h-11 md:h-8"
            value={filters.to}
            onChange={(ev) =>
              setFilters((f) => ({ ...f, to: ev.target.value }))
            }
            disabled={loading}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          type="button"
          data-testid="export-download"
          disabled={loading}
          onClick={() => void download()}
        >
          {loading ? "Generowanie…" : "Pobierz .xlsx"}
        </Button>
        {error ? (
          <p className="text-[0.95rem] text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
```

#### Nowy plik — `apps/frontend/src/app/(app)/export/page.tsx`

```tsx
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactElement } from "react";
import type {
  CatalogEmployer,
  CatalogProject,
} from "@/features/catalog/catalog.types";
import { ExportPanel } from "@/features/export/export-panel";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export default async function ExportPage(): Promise<ReactElement> {
  const jar = await cookies();
  const cookieHeader = cookieHeaderFrom(jar);

  const [employersResult, projectsResult] = await Promise.all([
    proxyToApi("/employers", { cookieHeader }),
    proxyToApi("/projects", { cookieHeader }),
  ]);

  if (
    employersResult.status === 401 ||
    projectsResult.status === 401 ||
    employersResult.status >= 400 ||
    projectsResult.status >= 400
  ) {
    redirect("/");
  }

  return (
    <ExportPanel
      initialEmployers={employersResult.body as CatalogEmployer[]}
      initialProjects={projectsResult.body as CatalogProject[]}
    />
  );
}
```

#### Refaktor — `apps/frontend/src/components/app-shell.tsx`

**teraz:**

```typescript
const NAV = [
  { href: "/home", label: "Home" },
  { href: "/employers", label: "Employers" },
  { href: "/projects", label: "Projects" },
  { href: "/sheets", label: "Sheets" },
  { href: "/summary", label: "Summary" },
] as const;
```

**zamień na:**

```typescript
const NAV = [
  { href: "/home", label: "Home" },
  { href: "/employers", label: "Employers" },
  { href: "/projects", label: "Projects" },
  { href: "/sheets", label: "Sheets" },
  { href: "/summary", label: "Summary" },
  { href: "/export", label: "Export" },
] as const;
```

**Biblioteki / API**

- Istniejące shadcn `Button` / `Input` / `Label`; wzorzec filtrów z `summary-panel` (date → UTC day bounds).
- Download: `blob` + tymczasowy `<a download>` — bez nawigacji full-page.

**Testy**

- Brak unitów frontu (`SPEC-TESTY` F-4). `data-testid` pod przyszłe E2E opcjonalne.

**DoD kroku**

- Zalogowany user widzi `/export` w nav i na trasie.
- Wybór filtrów + „Pobierz `.xlsx`” pobiera plik; loading i error widoczne.
- Pusty zakres filtrów = request bez query (pełny eksport użytkownika).

---

#### Propozycja commit message

```text
feat(export): add /export UI with filters and xlsx download

Wire the nav and filter panel so users can manually download the
on-demand interval export through the BFF.
```

---

## Weryfikacja wycinka

| Kryterium | Jak sprawdzić |
|-----------|----------------|
| `GET /export` → `.xlsx`, bez magazynu | Integracja: Content-Type + `PK`; brak zapisu pliku na dysk w kodzie |
| Filtry łączone opcjonalne | Integracja z `projectId`+zakresem dat; UI buduje query tylko dla ustawionych pól |
| Brak Google / SheetsPort | ExportService tylko Prisma + exceljs |
| BFF lustrzany | `/api/export` + Zod; błędy JSON, sukces binary |
| UI `/export` + nav | Ręczny smoke; link `nav-export` |
| Zgodność docs/SPEC | F-13 KOMUNIKACJA, F-11/F-13 FRONTEND, §6b data_flow |
| Nagłówki planu | wyłącznie `FAZA` / `KROK`; commit EN Conventional Commits na końcu każdej FAZY |
| Poza zakresem | Brak F9/F12/F13, brak CSV/PDF, brak ziarna Tracking |

---

## Ślad do major (po implementacji — poza tą sesją)

| Pozycja major | Po udanej implementacji |
|---------------|-------------------------|
| Faza 11 | `WYKONANY` |
| Krok 11.1 | `WYKONANY` |
| Krok 11.2 | `WYKONANY` |

Ten skill **nie** zmienia major ani nie uruchamia `/feature-implementation`.
