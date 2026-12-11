# Time Tracking App — feature plan: Faza 26 klucze API per użytkownik

**Kotwica major:** Faza 26 — Klucze API per użytkownik (kroki 26.1–26.5)  
**Źródła:** `docs/auth_security.md`, `docs/dokumentacja_komunikacji.md`, `docs/frontend_ux.md`, `docs/dictionary.md`, `docs/brand_types.md`, `docs/data_flow.md`; `spec/SPEC-BEZPIECZENSTWO.md` (F-3 / F-3a), `SPEC-KOMUNIKACJA.md` (F-17), `SPEC-PERSISTENCE.md` (F-11), `SPEC-FRONTEND.md` (F-18), `SPEC-GRANICE.md` (F-7 `ApiKeyId`), `SPEC-TESTY.md` (F-2a); major `time-tracking-app_major_plan.md`  
**Plik:** `feature-plans/time-tracking-app_feature_plan_faza-26-api-keys.md`  
**Statusy kroków:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

**Uwaga wejścia:** Faza 9 major = `ODŁOŻONA` — świadome odłożenie potwierdzone w sesji. Prefiks faz przed 26 = `WYKONANY` (poza F9); milestone’y A–D = `OSIĄGNIĘTY`. Brak linii Grandfathering w majorze.

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Cała Faza 26 major: model `ApiKeys` + HTTP/BFF `/api-keys` + Bearer per-user (hash) + usunięcie env API key + UI modal w menu; opcjonalnie nginx + lokalna kolekcja Postman (gitignore) |
| Poza zakresem (twarde) | Nginx / subdomena jako wymóg DoD fazy; commit kolekcji Postman z sekretami do gita; zmiana polityki haseł UI (F-8); CRUD kluczy przez Bearer; przepisywanie historii Faz 2 / 16 / 20 |
| Pass rozwojowy | Major 26.4 (hasher) **przed** 26.2/26.3 — create i verify Bearera wymagają hashera. Kolejność w planie: 26.1 → 26.4 → 26.2 → 26.3 → 26.5 → opcjonalny nginx + Postman. **Przesunięcie:** major 26.4 → KROK 2 |
| Biblioteki | `@nestjs/authentication` `PasswordHasher` (lokalne d.ts v0.1.8: `logN` 10–22, default 17; projekt auth UI = `logN: 14`; klucze = **osobna** instancja `logN: 12`); Nest `CanActivate` / `SetMetadata` (Context7 `/nestjs/docs.nestjs.com`); Prisma UUID + unique; BFF Zod + `proxyToApi`; UI Dialog/shadcn jak katalog |

---

## Założenia

- Normy: `SPEC-BEZPIECZENSTWO` F-3/F-3a; `SPEC-KOMUNIKACJA` F-17; `SPEC-PERSISTENCE` F-11; `SPEC-FRONTEND` F-18; `SPEC-GRANICE` F-7; `SPEC-TESTY` F-2a.
- **Plaintext** tylko w odpowiedzi `POST /api-keys`; list / DB bez plaintext i bez ujawniania `keyHash`.
- **Format plaintextu (HOW):** `ttak_<keyId>_<secret>` — `keyId` = UUID rekordu; `secret` = `randomBytes(32)` base64url. Lookup O(1) po `keyId`, potem `PasswordHasher.verify` całego plaintextu względem `keyHash`. Bez dodatkowej kolumny poza F-11.
- **Hasher kluczy:** `new PasswordHasher({ logN: 12 })` — świadomie inny niż haseł UI (`logN: 14`); w testach unit/integracji wolno `logN: 10` jak dziś dla haseł.
- **Cookie-only `/api-keys*`:** osobny guard — obecność `Authorization: Bearer` → 401 (bez spadku na cookie).
- **Limit 3 / user** i **unique `keyName` globalnie** egzekwuje api (nie BFF).
- **Typy:** brand `ApiKeyId` / `UserId` w api; frontend: jawne typy granicy; bez `any`.
- Frontend bez unitów komponentów (`SPEC-TESTY` F-4) — unit serwisów + integracja HTTP F-2a; UI smoke opcjonalny (nie blokuje DoD 1–5).

---

## FAZA 1 — Klucze API per użytkownik (major Faza 26)

Mapowanie: major 26.1–26.5 (+ opcjonalny nginx + lokalna kolekcja Postman poza DoD major).

### KROK 1 — Brand `ApiKeyId` + model / migracja `ApiKeys`

**Status:** `WYKONANY`

**Cel:** Schemat F-11 + brand `ApiKeyId` (major 26.1; `SPEC-PERSISTENCE` F-11; `SPEC-GRANICE` F-7; `docs/brand_types.md`).

**Artefakty:**

- Zmiana: `packages/shared/src/ids/index.ts`
- Zmiana: `packages/shared/src/index.ts` (re-export)
- Zmiana: `packages/db/prisma/schema.prisma`
- Nowy: `packages/db/prisma/migrations/20261211120000_api_keys/migration.sql` (timestamp przy implementacji dopasować do kolejki)

**Implementacja**

#### Refaktor — `packages/shared/src/ids/index.ts`

`teraz` (fragment — brak `ApiKeyId`):

```typescript
export type TrackingIntervalId = Brand<string, "TrackingIntervalId">;
// … asTrackingIntervalId …
```

`zamień na` — dopisz obok pozostałych brandów:

```typescript
export type ApiKeyId = Brand<string, "ApiKeyId">;

export function asApiKeyId(value: string): ApiKeyId {
  return value as ApiKeyId;
}
```

Re-export w `packages/shared/src/index.ts` jak dla `TaskId`.

#### Refaktor — `packages/db/prisma/schema.prisma`

W `model User` dopisz relację:

```prisma
  apiKeys            ApiKey[]
```

Nowy model (pola = F-11; konwencja singular jak `Task` / `User`):

```prisma
model ApiKey {
  id        String   @id @default(uuid()) @db.Uuid
  keyName   String   @unique
  keyHash   String
  userId    String   @db.Uuid
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())

  @@index([userId])
  @@map("ApiKeys")
}
```

#### Nowy plik — migracja SQL (szkielet)

```sql
CREATE TABLE "ApiKeys" (
    "id" UUID NOT NULL,
    "keyName" TEXT NOT NULL,
    "keyHash" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ApiKeys_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ApiKeys_keyName_key" ON "ApiKeys"("keyName");
CREATE INDEX "ApiKeys_userId_idx" ON "ApiKeys"("userId");

ALTER TABLE "ApiKeys" ADD CONSTRAINT "ApiKeys_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
```

**Testy:** brak osobnego — pokrycie przez kroki 3–4 (integracja). Po migracji: `prisma generate` w pakiecie db.

**DoD kroku:**

- Brand `ApiKeyId` + `asApiKeyId` w shared.
- Tabela `ApiKeys` z polami F-11; `keyName` unique; FK cascade; bez kolumny plaintext.

---

### KROK 2 — `PasswordHasher`: osobna polityka parametrów dla kluczy

**Status:** `WYKONANY`

**Cel:** Osobna instancja hashera dla sekretów kluczy API (major 26.4; `SPEC-BEZPIECZENSTWO` F-3a). Polityka haseł UI (`logN: 14` w `AuthService`) **bez zmian**.

**Artefakty:**

- Nowy: `apps/api/src/api-keys/api-key-hasher.ts`
- Nowy: `apps/api/src/api-keys/api-key-hasher.spec.ts`
- Nowy: `apps/api/src/api-keys/api-key-plaintext.ts` (format + parse — użyte w KROK 3/4)

**Implementacja**

#### Nowy plik — `apps/api/src/api-keys/api-key-hasher.ts`

Źródło API: lokalne `@nestjs/authentication` 0.1.8 (`PasswordHasherOptions.logN` 10–22; encoded `$scrypt$ln=…`). Context7 nie indeksuje tego pakietu — fallback: lokalne d.ts / README.

```typescript
import { PasswordHasher } from "@nestjs/authentication";

/** Osobna polityka względem haseł UI (`AuthService` = logN 14). */
export const API_KEY_HASHER_LOG_N = 12;

export function createApiKeyHasher(
  logN: number = API_KEY_HASHER_LOG_N,
): PasswordHasher {
  return new PasswordHasher({ logN });
}
```

#### Nowy plik — `apps/api/src/api-keys/api-key-plaintext.ts`

```typescript
import { randomBytes, randomUUID } from "node:crypto";
import { asApiKeyId, type ApiKeyId } from "@time-tracking/shared";

const PREFIX = "ttak";

export type ParsedApiKeyPlaintext = {
  keyId: ApiKeyId;
  plaintext: string;
};

/** Generuje id + jednorazowy plaintext `ttak_<uuid>_<secret>`. */
export function generateApiKeyPlaintext(): ParsedApiKeyPlaintext {
  const id = randomUUID();
  const secret = randomBytes(32).toString("base64url");
  const plaintext = `${PREFIX}_${id}_${secret}`;
  return { keyId: asApiKeyId(id), plaintext };
}

/** Parse Bearera; zły kształt → null (bez throw). */
export function parseApiKeyPlaintext(
  token: string,
): ParsedApiKeyPlaintext | null {
  const parts = token.split("_");
  if (parts.length < 3 || parts[0] !== PREFIX) {
    return null;
  }
  const keyId = parts[1];
  if (
    keyId === undefined ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      keyId,
    )
  ) {
    return null;
  }
  return { keyId: asApiKeyId(keyId), plaintext: token };
}
```

#### Nowy plik — `apps/api/src/api-keys/api-key-hasher.spec.ts`

```typescript
import { createApiKeyHasher } from "./api-key-hasher";
import { generateApiKeyPlaintext } from "./api-key-plaintext";

describe("api key hasher policy", () => {
  it("hashes and verifies with separate logN instance", async () => {
    const hasher = createApiKeyHasher(10);
    const { plaintext } = generateApiKeyPlaintext();
    const hash = await hasher.hash(plaintext);
    await expect(hasher.verify(plaintext, hash)).resolves.toBe(true);
    await expect(hasher.verify("wrong", hash)).resolves.toBe(false);
    expect(hash.startsWith("$scrypt$ln=10,")).toBe(true);
  });
});
```

**DoD kroku:**

- Osobny hasher (`logN: 12` prod); UI `logN: 14` nietknięty.
- Format plaintextu ustalony; unit verify OK.
- Brak logowania plaintext / hash.

---

### KROK 3 — HTTP + BFF `/api-keys` (cookie-only)

**Status:** `WYKONANY`

**Cel:** `GET` / `POST` / `DELETE /api-keys/:keyId` tylko cookie; BFF cienkie proxy (major 26.2; `SPEC-KOMUNIKACJA` F-17).

**Artefakty:**

- Nowy: `apps/api/src/api-keys/dto/create-api-key.dto.ts`
- Nowy: `apps/api/src/api-keys/api-keys.service.ts`
- Nowy: `apps/api/src/api-keys/api-keys.service.spec.ts`
- Nowy: `apps/api/src/api-keys/api-keys.controller.ts`
- Nowy: `apps/api/src/api-keys/cookie-auth.guard.ts`
- Nowy: `apps/api/src/api-keys/api-keys.module.ts`
- Zmiana: `apps/api/src/app.module.ts` — import `ApiKeysModule`
- Nowy: `apps/frontend/src/app/api/api-keys/route.ts`
- Nowy: `apps/frontend/src/app/api/api-keys/[keyId]/route.ts`
- Zmiana / dopisek: `apps/api/test/integration/api.integration.spec.ts` (F-2a create/list/delete/Bearer-on-api-keys)

**Implementacja**

#### Nowy plik — `apps/api/src/api-keys/dto/create-api-key.dto.ts`

```typescript
import { IsNotEmpty, IsString, MaxLength, MinLength } from "class-validator";

export class CreateApiKeyDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(120)
  keyName!: string;
}
```

#### Nowy plik — `apps/api/src/api-keys/cookie-auth.guard.ts`

Wzór guardów: Context7 Nest `CanActivate`. Bearer obecny → odrzucenie (F-17).

```typescript
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { AuthService } from "../auth/auth.service";
import { ACCESS_COOKIE } from "../auth/auth.constants";
import type { AuthedRequest } from "../auth/auth.guard";

function hasBearer(authorization: string | undefined): boolean {
  return /^Bearer\s+\S+/i.test(authorization ?? "");
}

@Injectable()
export class CookieAuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const authorization =
      typeof req.headers.authorization === "string"
        ? req.headers.authorization
        : undefined;
    if (hasBearer(authorization)) {
      throw new UnauthorizedException("Authentication required");
    }
    const token = req.cookies?.[ACCESS_COOKIE] as string | undefined;
    const user = await this.auth.userFromAccessToken(token);
    if (!user) {
      throw new UnauthorizedException("Authentication required");
    }
    req.user = user;
    return true;
  }
}
```

#### Nowy plik — `apps/api/src/api-keys/api-keys.service.ts`

```typescript
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import {
  asApiKeyId,
  asUserId,
  type ApiKeyId,
  type UserId,
} from "@time-tracking/shared";
import { PrismaService } from "../prisma/prisma.service";
import { createApiKeyHasher } from "./api-key-hasher";
import {
  generateApiKeyPlaintext,
  parseApiKeyPlaintext,
} from "./api-key-plaintext";

export const MAX_API_KEYS_PER_USER = 3;

export type ApiKeyListItem = {
  keyId: ApiKeyId;
  keyName: string;
  createdAt: string;
};

export type ApiKeyCreated = ApiKeyListItem & {
  plaintext: string;
};

@Injectable()
export class ApiKeysService {
  private readonly hasher = createApiKeyHasher();

  constructor(private readonly prisma: PrismaService) {}

  async list(userId: UserId): Promise<ApiKeyListItem[]> {
    const rows = await this.prisma.apiKey.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { id: true, keyName: true, createdAt: true },
    });
    return rows.map((r) => ({
      keyId: asApiKeyId(r.id),
      keyName: r.keyName,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async create(userId: UserId, keyName: string): Promise<ApiKeyCreated> {
    const trimmed = keyName.trim();
    if (!trimmed) {
      throw new ConflictException("keyName required");
    }
    const count = await this.prisma.apiKey.count({ where: { userId } });
    if (count >= MAX_API_KEYS_PER_USER) {
      throw new ConflictException("API key limit reached");
    }
    const { keyId, plaintext } = generateApiKeyPlaintext();
    const keyHash = await this.hasher.hash(plaintext);
    try {
      const row = await this.prisma.apiKey.create({
        data: {
          id: keyId,
          keyName: trimmed,
          keyHash,
          userId,
        },
      });
      return {
        keyId: asApiKeyId(row.id),
        keyName: row.keyName,
        createdAt: row.createdAt.toISOString(),
        plaintext,
      };
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        throw new ConflictException("keyName already exists");
      }
      throw err;
    }
  }

  async remove(userId: UserId, keyId: ApiKeyId): Promise<void> {
    const result = await this.prisma.apiKey.deleteMany({
      where: { id: keyId, userId },
    });
    if (result.count === 0) {
      throw new NotFoundException("API key not found");
    }
  }

  /** Lookup Bearera (KROK 4) — O(1) po keyId z formatu plaintextu + verify hash. */
  async userIdFromBearerPlaintext(
    bearerToken: string,
  ): Promise<UserId | null> {
    const parsed = parseApiKeyPlaintext(bearerToken);
    if (!parsed) {
      await this.hasher.verify(bearerToken, undefined);
      return null;
    }
    const row = await this.prisma.apiKey.findUnique({
      where: { id: parsed.keyId },
      select: { keyHash: true, userId: true },
    });
    const ok = await this.hasher.verify(
      parsed.plaintext,
      row?.keyHash ?? undefined,
    );
    if (!ok || !row) {
      return null;
    }
    return asUserId(row.userId);
  }
}
```

#### Nowy plik — `apps/api/src/api-keys/api-keys.controller.ts`

```typescript
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from "@nestjs/common";
import { asApiKeyId } from "@time-tracking/shared";
import { CurrentUser } from "../auth/current-user.decorator";
import type { AuthUser } from "../auth/auth-user";
import { CookieAuthGuard } from "./cookie-auth.guard";
import { CreateApiKeyDto } from "./dto/create-api-key.dto";
import {
  ApiKeysService,
  type ApiKeyCreated,
  type ApiKeyListItem,
} from "./api-keys.service";

@Controller("api-keys")
@UseGuards(CookieAuthGuard)
export class ApiKeysController {
  constructor(private readonly apiKeys: ApiKeysService) {}

  @Get()
  list(@CurrentUser() user: AuthUser): Promise<ApiKeyListItem[]> {
    return this.apiKeys.list(user.id);
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateApiKeyDto,
  ): Promise<ApiKeyCreated> {
    return this.apiKeys.create(user.id, body.keyName);
  }

  @Delete(":keyId")
  @HttpCode(204)
  async remove(
    @CurrentUser() user: AuthUser,
    @Param("keyId", ParseUUIDPipe) keyId: string,
  ): Promise<void> {
    await this.apiKeys.remove(user.id, asApiKeyId(keyId));
  }
}
```

#### Nowy plik — `apps/api/src/api-keys/api-keys.module.ts`

```typescript
import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { ApiKeysController } from "./api-keys.controller";
import { ApiKeysService } from "./api-keys.service";
import { CookieAuthGuard } from "./cookie-auth.guard";

@Module({
  imports: [AuthModule],
  controllers: [ApiKeysController],
  providers: [ApiKeysService, CookieAuthGuard],
  exports: [ApiKeysService],
})
export class ApiKeysModule {}
```

`ApiKeysService` (z `userIdFromBearerPlaintext`) eksportowany pod KROK 4 — `AuthService.userFromApiAccessKey` deleguje tu.

#### Refaktor — `apps/api/src/app.module.ts`

`teraz` (fragment imports):

```typescript
    AuthModule,
    DayFeedModule,
```

`zamień na`:

```typescript
    AuthModule,
    ApiKeysModule,
    DayFeedModule,
```

(+ import `ApiKeysModule`).

#### Nowy plik — BFF `apps/frontend/src/app/api/api-keys/route.ts`

Wzór: `employers/route.ts`.

```typescript
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

const CreateApiKeyBody = z.object({
  keyName: z.string().min(1).max(120),
});

export async function GET(): Promise<Response> {
  const jar = await cookies();
  const result = await proxyToApi("/api-keys", {
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}

export async function POST(request: Request): Promise<Response> {
  const parsed = CreateApiKeyBody.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid api-key payload", issues: parsed.error.issues },
      { status: 400 },
    );
  }
  const jar = await cookies();
  const result = await proxyToApi("/api-keys", {
    method: "POST",
    body: parsed.data,
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}
```

#### Nowy plik — BFF `apps/frontend/src/app/api/api-keys/[keyId]/route.ts`

```typescript
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

type RouteContext = { params: Promise<{ keyId: string }> };

export async function DELETE(
  _request: Request,
  context: RouteContext,
): Promise<Response> {
  const { keyId } = await context.params;
  const jar = await cookies();
  const result = await proxyToApi(`/api-keys/${keyId}`, {
    method: "DELETE",
    cookieHeader: cookieHeaderFrom(jar),
  });
  if (result.status === 204) {
    return new NextResponse(null, { status: 204 });
  }
  return NextResponse.json(result.body, { status: result.status });
}
```

#### Unit — `api-keys.service.spec.ts` (szkic)

- create → meta + `plaintext`; list bez `plaintext`/`keyHash`
- 4. create → `ConflictException`
- duplicate `keyName` → `ConflictException`
- delete obcy `keyId` → `NotFoundException`

#### Integracja — dopiski F-2a (po KROK 4 Bearer też)

Na końcu KROK 3 wystarczą cookie-scenariusze; Bearer na chroniony zasób po KROK 4. Minimalnie w tym kroku:

- `POST /api-keys` cookie → 201/200 + plaintext raz
- `GET /api-keys` → bez plaintext/`keyHash`
- `DELETE` własny → 204; obcy → 404
- `Authorization: Bearer …` na `/api-keys` → 401

**DoD kroku:**

- Kontrakt F-17; limit 3 + unique `keyName`; BFF Zod + proxy; Bearer na `/api-keys*` odrzucony.

---

### KROK 4 — Guard Bearer: lookup hasha → `userId`; usunięcie env API key

**Status:** `WYKONANY`

**Cel:** Bearer = plaintext użytkownika; subject = właściciel; brak `API_ACCESS_KEY` w env / walidacji (major 26.3; `SPEC-BEZPIECZENSTWO` F-3).

**Artefakty:**

- Zmiana: `apps/api/src/auth/auth.service.ts` — `userFromApiAccessKey` → lookup DB
- Zmiana: `apps/api/src/auth/auth.module.ts` — import `ApiKeysModule` (forwardRef jeśli cykl) **albo** wstrzyknięcie `ApiKeysService`
- Zmiana: `apps/api/src/auth/auth.service.spec.ts`, `auth.guard.spec.ts` (mock nowej ścieżki)
- Zmiana: `apps/api/src/config/env.validation.ts` — usuń `API_ACCESS_KEY`
- Zmiana: `.env.example`, `docker-compose.yml`, `docker-compose.dev.yml`
- Zmiana: `apps/api/test/integration/setup-env.cjs` — usuń `API_ACCESS_KEY`
- Zmiana: `apps/api/test/integration/api.integration.spec.ts` — Bearer z kluczem użytkownika

**Uwaga cyklu modułów:** `ApiKeysModule` importuje `AuthModule` (CookieAuthGuard). `AuthService` potrzebuje `ApiKeysService`. Rozwiązanie ponytail: **`forwardRef`** po obu stronach **albo** przenieś `userIdFromBearerPlaintext` do lekkiego providera w `AuthModule` używającego tylko `PrismaService` + `createApiKeyHasher` (duplikat 5 linii hashera — gorsze). Preferuj:

```typescript
// auth.module.ts
imports: [forwardRef(() => ApiKeysModule)],
// api-keys.module.ts
imports: [forwardRef(() => AuthModule)],
exports: [ApiKeysService],
```

i w `AuthService` ctor: `@Inject(forwardRef(() => ApiKeysService))`.

**Implementacja**

#### Refaktor — `apps/api/src/auth/auth.service.ts`

`teraz`:

```typescript
  async userFromApiAccessKey(
    bearerToken: string | undefined,
  ): Promise<AuthUser | null> {
    const expected = process.env.API_ACCESS_KEY;
    if (!bearerToken || !expected) {
      return null;
    }
    if (!apiAccessKeyMatches(bearerToken, expected)) {
      return null;
    }
    const user = await this.prisma.user.findFirst({
      orderBy: { createdAt: "asc" },
    });
    if (!user) {
      return null;
    }
    return { id: asUserId(user.id), login: user.login };
  }
```

`zamień na`:

```typescript
  async userFromApiAccessKey(
    bearerToken: string | undefined,
  ): Promise<AuthUser | null> {
    if (!bearerToken) {
      return null;
    }
    const userId =
      await this.apiKeys.userIdFromBearerPlaintext(bearerToken);
    if (!userId) {
      return null;
    }
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return null;
    }
    return { id: asUserId(user.id), login: user.login };
  }
```

Usuń `apiAccessKeyMatches` + import `timingSafeEqual` jeśli nieużywane.

Nazwa metody `userFromApiAccessKey` **zostaje** (mniej diffu w guardzie); semantyka = klucz użytkownika.

#### Refaktor — `env.validation.ts`

Usuń pole:

```typescript
  @IsString()
  @IsNotEmpty()
  API_ACCESS_KEY!: string;
```

#### Refaktor — compose / `.env.example` / `setup-env.cjs`

Usuń `API_ACCESS_KEY` z environment serwisu `api` (dev + prod) oraz z `.env.example` i `setup-env.cjs`.

#### Integracja — Bearer per-user

Zastąp testy oparte o `process.env.API_ACCESS_KEY`:

1. Login cookie → `POST /api-keys` `{ keyName: "mcp" }` → zapamiętaj `plaintext`.
2. `GET /tracking/active` z `Authorization: Bearer ${plaintext}` → 200/204.
3. Zły Bearer → 401; zły Bearer + cookie → 401 (bez fallbacku).
4. Bearer na `GET /api-keys` → 401.

**DoD kroku:**

- Poprawny Bearer użytkownika chroni zasoby; zły → 401.
- Brak wymogu / obecności machine API key w env i walidacji startowej.
- Cookie auth bez regresji.

---

### KROK 5 — UI: aktywne „Klucze API” + modal

**Status:** `WYKONANY`

**Cel:** Pozycja menu aktywna → modal lista / Usuń / Wygeneruj / jednorazowy plaintext + Kopiuj; limit 3 (major 26.5; `SPEC-FRONTEND` F-18; `docs/frontend_ux.md`).

**Artefakty:**

- Nowy: `apps/frontend/src/features/api-keys/api-keys.types.ts`
- Nowy: `apps/frontend/src/features/api-keys/api-keys-dialog.tsx`
- Zmiana: `apps/frontend/src/components/app-shell.tsx` — trigger + stan open

**Implementacja**

#### Nowy plik — `apps/frontend/src/features/api-keys/api-keys.types.ts`

```typescript
export type ApiKeyListItem = {
  keyId: string;
  keyName: string;
  createdAt: string;
};

export type ApiKeyCreated = ApiKeyListItem & {
  plaintext: string;
};
```

#### Nowy plik — `apps/frontend/src/features/api-keys/api-keys-dialog.tsx`

```tsx
"use client";

import { useEffect, useState, type ReactElement } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CONFIRM_TOASTER_ID } from "@/components/ui/sonner";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api-fetch";
import type { ApiKeyCreated, ApiKeyListItem } from "./api-keys.types";

const LIMIT = 3;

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

function formatCreatedAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return iso;
  }
  return d.toLocaleString("pl-PL");
}

export function ApiKeysDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}): ReactElement {
  const [items, setItems] = useState<ApiKeyListItem[]>([]);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [revealed, setRevealed] = useState<string | null>(null);
  const atLimit = items.length >= LIMIT;

  useEffect(() => {
    if (!open) {
      return;
    }
    let cancelled = false;
    void (async () => {
      const res = await apiFetch("/api/api-keys");
      const body: unknown = await res.json().catch(() => null);
      if (cancelled) {
        return;
      }
      if (!res.ok) {
        toast.error(errorMessage(body, res.status));
        return;
      }
      setItems(Array.isArray(body) ? (body as ApiKeyListItem[]) : []);
      setRevealed(null);
      setName("");
    })();
    return () => {
      cancelled = true;
    };
  }, [open]);

  async function createKey(): Promise<void> {
    const keyName = name.trim();
    if (!keyName || atLimit || busy) {
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch("/api/api-keys", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ keyName }),
      });
      const body: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(errorMessage(body, res.status));
        return;
      }
      const created = body as ApiKeyCreated;
      setItems((prev) => [
        {
          keyId: created.keyId,
          keyName: created.keyName,
          createdAt: created.createdAt,
        },
        ...prev,
      ]);
      setRevealed(created.plaintext);
      setName("");
      toast.success("Wygenerowano klucz API.");
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete(item: ApiKeyListItem): void {
    toast("Usunąć ten klucz API?", {
      id: `api-key-del-${item.keyId}`,
      toasterId: CONFIRM_TOASTER_ID,
      action: {
        label: "Usuń",
        onClick: () => {
          void deleteKey(item);
        },
      },
      cancel: { label: "Anuluj", onClick: () => undefined },
    });
  }

  async function deleteKey(item: ApiKeyListItem): Promise<void> {
    setBusy(true);
    try {
      const res = await apiFetch(`/api/api-keys/${item.keyId}`, {
        method: "DELETE",
      });
      if (res.status !== 204 && !res.ok) {
        const body: unknown = await res.json().catch(() => null);
        toast.error(errorMessage(body, res.status));
        return;
      }
      setItems((prev) => prev.filter((k) => k.keyId !== item.keyId));
      setRevealed(null);
      toast.success("Usunięto klucz API.");
    } finally {
      setBusy(false);
    }
  }

  async function copyPlaintext(): Promise<void> {
    if (!revealed) {
      return;
    }
    await navigator.clipboard.writeText(revealed);
    toast.success("Skopiowano do schowka.");
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="api-keys-dialog" className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Klucze API</DialogTitle>
        </DialogHeader>

        <ul className="flex max-h-48 flex-col gap-2 overflow-y-auto text-sm">
          {items.length === 0 ? (
            <li className="text-muted-foreground">Brak kluczy.</li>
          ) : (
            items.map((item) => (
              <li
                key={item.keyId}
                className="flex items-center justify-between gap-2 border-b border-border py-2"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">{item.keyName}</div>
                  <div className="text-muted-foreground">
                    {formatCreatedAt(item.createdAt)}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => confirmDelete(item)}
                >
                  Usuń
                </Button>
              </li>
            ))
          )}
        </ul>

        {revealed ? (
          <div className="space-y-2 rounded-md border border-border p-3 text-sm">
            <p className="text-muted-foreground">
              Skopiuj klucz teraz — nie pokażemy go ponownie.
            </p>
            <code
              data-testid="api-key-plaintext"
              className="block break-all text-xs"
            >
              {revealed}
            </code>
            <Button type="button" size="sm" onClick={() => void copyPlaintext()}>
              Kopiuj do schowka
            </Button>
          </div>
        ) : null}

        <div className="space-y-2">
          <Input
            data-testid="api-key-name-input"
            placeholder="Nazwa klucza"
            value={name}
            disabled={atLimit || busy}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void createKey();
              }
            }}
          />
          {atLimit ? (
            <p className="text-sm text-muted-foreground">
              Osiągnięto maksymalną liczbę kluczy (3).
            </p>
          ) : null}
        </div>

        <DialogFooter>
          <Button
            type="button"
            data-testid="api-key-generate"
            disabled={atLimit || busy || name.trim().length === 0}
            onClick={() => void createKey()}
          >
            Wygeneruj klucz
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

**Zachowania:** otwarcie → `GET`; Usuń z potwierdzeniem; create → jednorazowy plaintext + Kopiuj; przy 3 kluczach Wygeneruj disabled + komunikat limitu.

#### Refaktor — `app-shell.tsx`

`teraz`:

```tsx
          <DropdownMenuItem
            disabled
            data-testid="user-menu-api-keys"
            className="justify-end"
          >
            Klucze API
          </DropdownMenuItem>
```

`zamień na` (stan `apiKeysOpen` w `AppShell` / `UserMenu`):

```tsx
          <DropdownMenuItem
            data-testid="user-menu-api-keys"
            className="justify-end"
            onClick={() => setApiKeysOpen(true)}
          >
            Klucze API
          </DropdownMenuItem>
```

+ render `<ApiKeysDialog open={apiKeysOpen} onOpenChange={setApiKeysOpen} />` obok shella.

**DoD kroku:**

- Flow F-18; dane przez BFF cookie; pozycja nie jest `disabled`.

---

### KROK 6 — (opcjonalny) Szablon nginx + lokalna kolekcja Postman

**Status:** `WYKONANY`

**Nota:** Sukces częściowy — kolekcja Postman + gitignore; nginx świadomie pominięty.

**Cel:** (1) Ops-ready przykład ekspozycji Nest dla klientów Bearer / MCP. (2) Lokalna kolekcja Postman **całego obecnego HTTP API** Nest do ręcznego wołania z Bearer. **Poza DoD fazy major** i **bez twardego DoD tego kroku** — wolno pominąć przy implementacji 1–5 (albo zrobić tylko jedną z dwóch części).

**Artefakty (gdy wykonywany):**

- Nowy: `deploy/nginx-api-bearer.conf.example`
- Nowy (lokalnie, **nie w gicie**): `time-tracking-api.postman_collection.json` w **rootcie** projektu
- Zmiana: `.gitignore` — wpis na ten plik kolekcji

---

#### 6a — nginx (szablon w repo)

```nginx
# Przykład: wystawienie Nest API pod subdomeną dla klientów Bearer (MCP / machine).
# Nie jest wymagane do UI / CRUD kluczy przez BFF (cookie).
# Dostosuj: server_name, upstream, TLS (terminacja poza tym fragmentem).

upstream time_tracking_api {
    server 127.0.0.1:5600;  # mapowanie z docker-compose.yml ports api
}

server {
    listen 443 ssl http2;
    server_name api.example.com;

    # ssl_certificate     /path/to/fullchain.pem;
    # ssl_certificate_key /path/to/privkey.pem;

    location / {
        proxy_pass http://time_tracking_api;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Authorization $http_authorization;
        proxy_pass_header Authorization;
    }
}
```

**Uwagi:** CORS / cookie UI nadal przez frontend; ten vhost jest pod machine Bearer. Nie commitować prawdziwych certów / haseł.

---

#### 6b — kolekcja Postman (root + gitignore)

**Kontrakt pliku**

| Pole | Wartość |
|------|---------|
| Ścieżka | `time-tracking-api.postman_collection.json` (root monorepo) |
| Format | Postman Collection v2.1 |
| Git | **wyłącznie lokalnie** — wpis w `.gitignore` |
| Auth zapytań chronionych | dziedziczenie z kolekcji: `Authorization: Bearer {{apiToken}}` |
| `apiToken` | zmienna w **scope kolekcji**, `type: "secret"` (plaintext klucza użytkownika z `POST /api-keys` w UI) |
| `baseUrl` | zmienna w **scope kolekcji** — bazowy URL instancji Nest (np. `http://localhost:5600` albo URL za nginx) |

**Refaktor — `.gitignore`**

`teraz` (koniec sekcji sekretów / lokalnych artefaktów) — dopisz linię:

```gitignore
time-tracking-api.postman_collection.json
```

**Zakres requestów** — foldery = powierzchnia Nest po Fazie 26 (nie BFF Next):

| Folder | Requesty |
|--------|----------|
| Health | `GET /health` |
| Metrics | `GET /metrics` |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`, `GET /auth/google`, `GET /auth/google/callback` |
| Api keys | `GET /api-keys`, `POST /api-keys`, `DELETE /api-keys/:keyId` — **cookie-only** (F-17): w kolekcji `auth: noauth` + opis, że Bearer tu celowo odpada; do testu machine używaj klucza z UI, nie CRUD z tej kolekcji |
| Tracking | `POST /tracking/start\|manual\|pause\|resume\|stop`, `GET /tracking/active` |
| Employers | `GET/POST /employers`, `GET/PATCH/DELETE /employers/:id` |
| Projects | `GET/POST /projects`, `GET/PATCH/DELETE /projects/:id` |
| Intervals | `GET /intervals`, `DELETE /intervals/:intervalId` |
| Statistics | `GET /statistics/day`, `GET /statistics/summary` |
| Sheets | `GET /sheets`, `DELETE /sheets/:sheetId` |
| Export | `GET /export` |
| Day feed | `GET /events/day-feed` (SSE — w Postman jako zwykły GET; pełny stream poza zakresem komfortu UI Postmana) |
| Sheets OAuth | `GET /integrations/sheets/start`, `GET /integrations/sheets/callback` |

Publiczne / cookie-oriented: `auth.type = noauth` na folderze lub requeście. Reszta: dziedziczy Bearer kolekcji.

**Szablon kolekcji** (skompresowany — przy implementacji rozwinąć wszystkie requesty z tabeli; URL = `{{baseUrl}}/…`; path params jako zmienne kolekcji tam gdzie trzeba, np. `projectId`, `keyId`):

```json
{
  "info": {
    "name": "Time Tracking App — Nest API",
    "description": "Lokalna kolekcja całego HTTP API. Auth chronionych zasobów = Bearer {{apiToken}} (sekret kolekcji). Plik w .gitignore — nie commitować z wypełnionym tokenem.",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "auth": {
    "type": "bearer",
    "bearer": [
      {
        "key": "token",
        "value": "{{apiToken}}",
        "type": "string"
      }
    ]
  },
  "variable": [
    {
      "key": "baseUrl",
      "value": "http://localhost:5600",
      "type": "string"
    },
    {
      "key": "apiToken",
      "value": "",
      "type": "secret"
    },
    {
      "key": "projectId",
      "value": "",
      "type": "string"
    },
    {
      "key": "employerId",
      "value": "",
      "type": "string"
    },
    {
      "key": "sheetId",
      "value": "",
      "type": "string"
    },
    {
      "key": "intervalId",
      "value": "",
      "type": "string"
    },
    {
      "key": "keyId",
      "value": "",
      "type": "string"
    },
    {
      "key": "trackingId",
      "value": "",
      "type": "string"
    }
  ],
  "item": [
    {
      "name": "Health",
      "item": [
        {
          "name": "GET health",
          "auth": { "type": "noauth" },
          "request": {
            "method": "GET",
            "header": [],
            "url": "{{baseUrl}}/health"
          }
        }
      ]
    },
    {
      "name": "Metrics",
      "item": [
        {
          "name": "GET metrics",
          "auth": { "type": "noauth" },
          "request": {
            "method": "GET",
            "header": [],
            "url": "{{baseUrl}}/metrics"
          }
        }
      ]
    },
    {
      "name": "Auth",
      "auth": { "type": "noauth" },
      "item": [
        {
          "name": "POST register",
          "request": {
            "method": "POST",
            "header": [{ "key": "Content-Type", "value": "application/json" }],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"login\": \"user@example.com\",\n  \"password\": \"ChangeMe1!aaaa\"\n}"
            },
            "url": "{{baseUrl}}/auth/register"
          }
        },
        {
          "name": "POST login",
          "request": {
            "method": "POST",
            "header": [{ "key": "Content-Type", "value": "application/json" }],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"login\": \"user@example.com\",\n  \"password\": \"ChangeMe1!aaaa\"\n}"
            },
            "url": "{{baseUrl}}/auth/login"
          }
        },
        {
          "name": "POST refresh",
          "request": { "method": "POST", "header": [], "url": "{{baseUrl}}/auth/refresh" }
        },
        {
          "name": "POST logout",
          "request": { "method": "POST", "header": [], "url": "{{baseUrl}}/auth/logout" }
        },
        {
          "name": "GET me",
          "request": { "method": "GET", "header": [], "url": "{{baseUrl}}/auth/me" }
        },
        {
          "name": "GET google",
          "request": { "method": "GET", "header": [], "url": "{{baseUrl}}/auth/google" }
        },
        {
          "name": "GET google callback",
          "request": {
            "method": "GET",
            "header": [],
            "url": "{{baseUrl}}/auth/google/callback?code="
          }
        }
      ]
    },
    {
      "name": "Api keys (cookie-only — no Bearer)",
      "auth": { "type": "noauth" },
      "description": "F-17: tylko cookie. Bearer na tych ścieżkach → 401. Token machine bierz z UI modalu Klucze API.",
      "item": [
        {
          "name": "GET api-keys",
          "request": { "method": "GET", "header": [], "url": "{{baseUrl}}/api-keys" }
        },
        {
          "name": "POST api-keys",
          "request": {
            "method": "POST",
            "header": [{ "key": "Content-Type", "value": "application/json" }],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"keyName\": \"mcp-local\"\n}"
            },
            "url": "{{baseUrl}}/api-keys"
          }
        },
        {
          "name": "DELETE api-keys/:keyId",
          "request": {
            "method": "DELETE",
            "header": [],
            "url": "{{baseUrl}}/api-keys/{{keyId}}"
          }
        }
      ]
    },
    {
      "name": "Tracking",
      "item": [
        {
          "name": "POST start",
          "request": {
            "method": "POST",
            "header": [{ "key": "Content-Type", "value": "application/json" }],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"projectId\": \"{{projectId}}\"\n}"
            },
            "url": "{{baseUrl}}/tracking/start"
          }
        },
        {
          "name": "POST manual",
          "request": {
            "method": "POST",
            "header": [{ "key": "Content-Type", "value": "application/json" }],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"projectId\": \"{{projectId}}\",\n  \"from\": \"2026-12-11T09:00:00.000Z\",\n  \"to\": \"2026-12-11T10:00:00.000Z\"\n}"
            },
            "url": "{{baseUrl}}/tracking/manual"
          }
        },
        {
          "name": "POST pause",
          "request": { "method": "POST", "header": [], "url": "{{baseUrl}}/tracking/pause" }
        },
        {
          "name": "POST resume",
          "request": { "method": "POST", "header": [], "url": "{{baseUrl}}/tracking/resume" }
        },
        {
          "name": "POST stop",
          "request": { "method": "POST", "header": [], "url": "{{baseUrl}}/tracking/stop" }
        },
        {
          "name": "GET active",
          "request": { "method": "GET", "header": [], "url": "{{baseUrl}}/tracking/active" }
        }
      ]
    },
    {
      "name": "Employers",
      "item": [
        {
          "name": "GET list",
          "request": { "method": "GET", "header": [], "url": "{{baseUrl}}/employers" }
        },
        {
          "name": "POST create",
          "request": {
            "method": "POST",
            "header": [{ "key": "Content-Type", "value": "application/json" }],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"name\": \"Acme\"\n}"
            },
            "url": "{{baseUrl}}/employers"
          }
        },
        {
          "name": "GET by id",
          "request": {
            "method": "GET",
            "header": [],
            "url": "{{baseUrl}}/employers/{{employerId}}"
          }
        },
        {
          "name": "PATCH by id",
          "request": {
            "method": "PATCH",
            "header": [{ "key": "Content-Type", "value": "application/json" }],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"name\": \"Acme Updated\"\n}"
            },
            "url": "{{baseUrl}}/employers/{{employerId}}"
          }
        },
        {
          "name": "DELETE by id",
          "request": {
            "method": "DELETE",
            "header": [],
            "url": "{{baseUrl}}/employers/{{employerId}}"
          }
        }
      ]
    },
    {
      "name": "Projects",
      "item": [
        {
          "name": "GET list",
          "request": { "method": "GET", "header": [], "url": "{{baseUrl}}/projects" }
        },
        {
          "name": "POST create",
          "request": {
            "method": "POST",
            "header": [{ "key": "Content-Type", "value": "application/json" }],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"name\": \"App\",\n  \"employerId\": \"{{employerId}}\"\n}"
            },
            "url": "{{baseUrl}}/projects"
          }
        },
        {
          "name": "GET by id",
          "request": {
            "method": "GET",
            "header": [],
            "url": "{{baseUrl}}/projects/{{projectId}}"
          }
        },
        {
          "name": "PATCH by id",
          "request": {
            "method": "PATCH",
            "header": [{ "key": "Content-Type", "value": "application/json" }],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"name\": \"App Updated\"\n}"
            },
            "url": "{{baseUrl}}/projects/{{projectId}}"
          }
        },
        {
          "name": "DELETE by id",
          "request": {
            "method": "DELETE",
            "header": [],
            "url": "{{baseUrl}}/projects/{{projectId}}"
          }
        }
      ]
    },
    {
      "name": "Intervals",
      "item": [
        {
          "name": "GET list",
          "request": {
            "method": "GET",
            "header": [],
            "url": "{{baseUrl}}/intervals?page=1&pageSize=25"
          }
        },
        {
          "name": "DELETE by id",
          "request": {
            "method": "DELETE",
            "header": [],
            "url": "{{baseUrl}}/intervals/{{intervalId}}"
          }
        }
      ]
    },
    {
      "name": "Statistics",
      "item": [
        {
          "name": "GET day",
          "request": { "method": "GET", "header": [], "url": "{{baseUrl}}/statistics/day" }
        },
        {
          "name": "GET summary",
          "request": {
            "method": "GET",
            "header": [],
            "url": "{{baseUrl}}/statistics/summary"
          }
        }
      ]
    },
    {
      "name": "Sheets",
      "item": [
        {
          "name": "GET list",
          "request": {
            "method": "GET",
            "header": [],
            "url": "{{baseUrl}}/sheets?page=1&pageSize=25"
          }
        },
        {
          "name": "DELETE by id",
          "request": {
            "method": "DELETE",
            "header": [],
            "url": "{{baseUrl}}/sheets/{{sheetId}}"
          }
        }
      ]
    },
    {
      "name": "Export",
      "item": [
        {
          "name": "GET export xlsx",
          "request": { "method": "GET", "header": [], "url": "{{baseUrl}}/export" }
        }
      ]
    },
    {
      "name": "Day feed",
      "item": [
        {
          "name": "GET events/day-feed (SSE)",
          "request": {
            "method": "GET",
            "header": [{ "key": "Accept", "value": "text/event-stream" }],
            "url": "{{baseUrl}}/events/day-feed"
          }
        }
      ]
    },
    {
      "name": "Sheets OAuth",
      "item": [
        {
          "name": "GET start",
          "request": {
            "method": "GET",
            "header": [],
            "url": "{{baseUrl}}/integrations/sheets/start"
          }
        },
        {
          "name": "GET callback",
          "request": {
            "method": "GET",
            "header": [],
            "url": "{{baseUrl}}/integrations/sheets/callback?code="
          }
        }
      ]
    }
  ]
}
```

**Użycie lokalne:** Importuj plik w Postmanie → ustaw `baseUrl` → wklej plaintext klucza z UI do `apiToken` (secret) → wołaj chronione zasoby. Nie commituj pliku z wypełnionym sekretem (gitignore).

**DoD kroku:** brak (opcjonalny). Sukces częściowy = nginx **i/lub** kolekcja + wpis gitignore; albo świadome pominięcie całości.

---

#### Propozycja commit message

```text
feat(auth): add per-user API keys with hashed Bearer auth

Replace env API_ACCESS_KEY with ApiKeys in DB; cookie-only /api-keys CRUD and menu modal.
```

(Opcjonalny KROK 6: w commicie wolno `deploy/nginx-api-bearer.conf.example` + wpis `.gitignore` na kolekcję Postman — **bez** commita samego pliku kolekcji z tokenem. Body opcjonalne: `Optional nginx example; Postman collection stays local via gitignore.`)

---

## Weryfikacja wycinka

| Kryterium | Dowód |
|-----------|--------|
| F-11 model | Migracja `ApiKeys`; brand `ApiKeyId` |
| F-17 HTTP/BFF | Integracja create/list/delete cookie; Bearer na `/api-keys*` → 401 |
| F-3 / F-3a Bearer | Integracja: create → Bearer na chroniony zasób; zły → 401; brak env key |
| F-18 UI | Menu aktywne → modal; limit 3; jednorazowy plaintext + Kopiuj |
| F-2a testy | Scenariusze w `api.integration.spec.ts` (+ unit serwisu/hashera) |
| Cookie bez regresji | Istniejące testy login / me / tracking |
| Nginx / Postman | Poza DoD; KROK 6 opcjonalny; kolekcja gitignore + Bearer secret / `baseUrl` |
| Typy | `ApiKeyId` / DTO / typy frontu; bez `any` |

---

## Ślad do major (po implementacji — poza tą sesją)

| Pozycja major | Po wdrożeniu |
|---------------|--------------|
| Faza 26 | `WYKONANY` |
| Krok 26.1 | `WYKONANY` |
| Krok 26.2 | `WYKONANY` |
| Krok 26.3 | `WYKONANY` |
| Krok 26.4 | `WYKONANY` |
| Krok 26.5 | `WYKONANY` |

KROK 6 feature planu **nie** ma odpowiednika w major (poza zakresem DoD fazy). Ten plan **nie** zmienia pliku major.
