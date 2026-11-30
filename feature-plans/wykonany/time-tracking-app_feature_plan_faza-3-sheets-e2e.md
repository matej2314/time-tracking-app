# Time Tracking App — feature plan: Faza 3 Sheets E2E

**Kotwica major:** Faza 3 — Prawdziwe Google Sheets end-to-end (kroki 3.1–3.4)  
**Źródła:** `docs/sheets_integracja.md`, `docs/data_flow.md`, `docs/auth_security.md`, `docs/dokumentacja_komunikacji.md`; `spec/SPEC-SHEETS.md`, `SPEC-BEZPIECZENSTWO.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-TESTY.md`; major `time-tracking-app_major_plan.md`  
**Plik:** `feature-plans/time-tracking-app_feature_plan_faza-3-sheets-e2e.md`  
**Statusy kroków:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Cała Faza 3 major (OAuth → adapter Google → sync/szablon → retry/sweeper) |
| Poza zakresem | Faza 4 (przycisk UI „Połącz Sheets”, layout); wykresy w arkuszu; multi-user token store w DB; E2E żywego Google w CI; serwer MCP; publiczne API / subdomena api |
| Decyzje HOW (wywiad) | Sekrety znane z góry (`GOOGLE_CLIENT_*`, `REDIRECT_URI`, `SHEETS_ADAPTER`, …) → root `.env` (Vault / Jenkins, **bez** nadpisywania przez OAuth). `GOOGLE_REFRESH_TOKEN` z callbacku → osobny plik root **`.env.google`** (nie Vault). Nest: `GET /integrations/sheets/start\|callback`. **Publiczny** entry OAuth wyłącznie przez BFF (`GET /api/integrations/sheets/start\|callback` → `proxyToApi` / wariant z 302); `GOOGLE_REDIRECT_URI` = URL **BFF** (nie Nest). API bez wymogu subdomeny / ekspozycji na internet. Start (Nest) wymaga cookie UI **lub** Bearer. Strefa prezentacyjna: stała `Europe/Warsaw`. |
| Pass rozwojowy | (1) Factory `SHEETS_ADAPTER` + usunięcie `googleapis` z api → KROK 2. (2) Rozszerzenie `AppendSessionRowInput` o nazwy + mapowanie w `SyncRowHandler` → **początek KROK 3**. Brak innych przesunięć vs major 3.1→3.4. |
| Biblioteki | `google-auth-library` w api (tylko OAuth2 code exchange — Context7 `/googleapis/google-api-nodejs-client`: `OAuth2`, `generateAuthUrl`, `getToken`, `setCredentials`). `googleapis` **wyłącznie** w workerze (Sheets create/append, Drive delete). Nest 12: `@UseGuards(AuthGuard)`, `res.redirect`. |

---

## Założenia

- Normy: `SPEC-SHEETS` F-1…F-7; `SPEC-BEZPIECZENSTWO` F-4, F-6; `SPEC-KOMUNIKACJA` F-1, F-5, F-7, F-8, F-10; `SPEC-TESTY` F-1, F-6, F-7.
- Stan wyjściowy po Fazie 2: enqueue trzech jobów, mock `SheetsPort`, handlery + sweeper, stop → `isSynced=false` potem enqueue; brak OAuth, brak `SHEETS_ADAPTER`, brak adaptera Google.
- „Nie wołać Google API z api” (`SPEC-KOMUNIKACJA` / `SPEC-SHEETS`) = **brak** Sheets/Drive data API w procesie api. OAuth Identity (`getToken`) na `/integrations/sheets/*` jest dozwolony i wymagany przez docs.
- Typy: branded ID na granicach portu; bez `any`; formatowanie dat tylko w adapterze Google.
- CI / domyślne testy: `SHEETS_ADAPTER=mock` (lub brak → mock).
- **Secrets split (CI/CD):** Jenkins + Vault materializuje root `.env` przy deployu i czyści workspace przy re-deploy. Callback OAuth **nie** zapisuje do `.env` — tylko do `.env.google`, żeby nie ścierać / nie mieszać z sekretem z Vault. Access token nadal tylko w pamięci `OAuth2Client`.
- Api i worker ładują oba pliki env z roota (`envFilePath`: `.env`, potem `.env.google` — późniejszy uzupełnia `GOOGLE_REFRESH_TOKEN`).
- **Compose:** `docker-compose.yml` i `docker-compose.dev.yml` montują hostowe `./.env.google` → `/app/.env.google` (RW) na serwisach **api** i **worker**. W obrazie `WORKDIR` procesu to `/app/apps/api|worker`, a `findMonorepoRoot` trafia w `/app` (jest `pnpm-workspace.yaml`) — zapis OAuth i odczyt workera idą w ten sam zamontowany plik. Przed `compose up` plik hosta musi istnieć (np. `cp .env.google.example .env.google`); bind mount nie tworzy źródła.
- **OAuth przez BFF (bez publicznego API):** Google Authorized redirect URI i `GOOGLE_REDIRECT_URI` wskazują **frontend** (`…/api/integrations/sheets/callback`). BFF proxy’uje start/callback do Nest po `API_URL` (sieć compose / localhost). Nest nadal wymienia `code` z tym samym publicznym `redirect_uri`. Zakaz drugiego 302 z BFF na host Nest w przeglądarce (wymagałoby ekspozycji api). Przycisk UI „Połącz” = Faza 4; cienkie route’y BFF = ten wycinek (KROK 1).

---

## FAZA 1 — Prawdziwe Google Sheets end-to-end

Mapowanie: KROK *n* ↔ major 3.*n*.

### KROK 1 — OAuth Sheets (oddzielony od auth UI)

**Status:** `WYKONANY`

**Cel:** Flow Nest `/integrations/sheets/*` z major 3.1 / `docs/auth_security.md` / `SPEC-BEZPIECZENSTWO` F-4 — bez mieszania z cookies `tt_access`/`tt_refresh` jako tokenami Google; po callbacku refresh token Sheets w root **`.env.google`** (czytelny dla api i workera), bez zapisu do Vaultowego `.env`. Wejście przeglądarki / Google: wyłącznie BFF `/api/integrations/sheets/*` (cienkie proxy; bez UI buttona z Fazy 4).

**Artefakty:**

- Nowe: `apps/api/src/integrations/sheets/sheets-oauth.constants.ts`
- Nowe: `apps/api/src/integrations/sheets/find-monorepo-root.ts`
- Nowe: `apps/api/src/integrations/sheets/upsert-google-env.ts`
- Nowe: `apps/api/src/integrations/sheets/sheets-oauth.service.ts`
- Nowe: `apps/api/src/integrations/sheets/sheets-oauth.controller.ts`
- Nowe: `apps/api/src/integrations/sheets/sheets-oauth.module.ts`
- Nowe: `apps/api/src/integrations/sheets/upsert-google-env.spec.ts`
- Nowe: `apps/api/src/integrations/sheets/sheets-oauth.service.spec.ts`
- Nowe: `apps/api/src/config/root-env-paths.ts` — ścieżki `.env` + `.env.google` z roota
- Nowe: `apps/worker/src/config/root-env-paths.ts` — ten sam kontrakt (lustrzany helper; bez współdzielenia FS w shared)
- Nowe: `apps/frontend/src/app/api/integrations/sheets/start/route.ts` — proxy start → Nest (`redirect: manual`, forward 302 + `Set-Cookie`)
- Nowe: `apps/frontend/src/app/api/integrations/sheets/callback/route.ts` — proxy callback + query `code`/`state`/`error`
- Zmiana: `apps/frontend/src/lib/api.ts` — helper pod OAuth (np. `proxyOAuthGetToApi`) albo rozszerzenie `proxyToApi`: `redirect: "manual"`, forward `Location`, bez wymuszonego JSON na 302
- Nowe: `.env.google.example` — tylko `GOOGLE_REFRESH_TOKEN=` (pusty placeholder)
- Zmiana: `apps/api/src/app.module.ts` — import `SheetsOauthModule` + `envFilePath` z `root-env-paths`
- Zmiana: `apps/worker/src/app.module.ts` — `envFilePath` z `root-env-paths` (load `.env.google`)
- Zmiana: `apps/api/src/config/env.validation.ts` — opcjonalne `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`
- Zmiana: `.env.example` — placeholdery client/redirect (**URI BFF**) + `SHEETS_ADAPTER`; **bez** `GOOGLE_REFRESH_TOKEN` (ten w `.env.google`)
- Zmiana: `.gitignore` — `!.env.google.example` (obok `!.env.example`; `.env.google` nadal ignorowany przez `.env.*`)
- Zmiana: `docker-compose.yml` — volume `.env.google` na `api` i `worker`
- Zmiana: `docker-compose.dev.yml` — to samo
- Zmiana: `apps/api/package.json` — **usuń** zależność `googleapis` (zostaje `google-auth-library`)
- Zmiana: `apps/api/test/integration/api.integration.spec.ts` — 401 na start bez auth

**Implementacja**

#### `sheets-oauth.constants.ts` (nowy, kompletny)

```typescript
export const SHEETS_OAUTH_STATE_COOKIE = "tt_sheets_oauth_state" as const;

export const GOOGLE_SHEETS_SCOPES = [
  "https://www.googleapis.com/auth/spreadsheets",
  "https://www.googleapis.com/auth/drive.file",
] as const;

export const ENV_GOOGLE_CLIENT_ID = "GOOGLE_CLIENT_ID" as const;
export const ENV_GOOGLE_CLIENT_SECRET = "GOOGLE_CLIENT_SECRET" as const;
export const ENV_GOOGLE_REDIRECT_URI = "GOOGLE_REDIRECT_URI" as const;
export const ENV_GOOGLE_REFRESH_TOKEN = "GOOGLE_REFRESH_TOKEN" as const;

/** Runtime OAuth refresh token file — not Vault `.env`. */
export const GOOGLE_ENV_FILENAME = ".env.google" as const;
```

#### `find-monorepo-root.ts` (nowy, kompletny)

```typescript
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

/** Walk up from `startDir` until `pnpm-workspace.yaml` (monorepo root). */
export function findMonorepoRoot(startDir: string): string {
  let dir = startDir;
  for (;;) {
    if (existsSync(join(dir, "pnpm-workspace.yaml"))) {
      return dir;
    }
    const parent = dirname(dir);
    if (parent === dir) {
      throw new Error("Monorepo root (pnpm-workspace.yaml) not found");
    }
    dir = parent;
  }
}
```

#### `apps/api/src/config/root-env-paths.ts` (nowy, kompletny)

Ten sam kształt skopiuj do `apps/worker/src/config/root-env-paths.ts` (worker: import `findMonorepoRoot` z lokalnej kopii albo inline walk — **nie** ciągnij `integrations/sheets` do workera).

```typescript
import { join } from "node:path";
import { findMonorepoRoot } from "../integrations/sheets/find-monorepo-root";

/** Nest `envFilePath`: Vault `.env` first, then OAuth `.env.google`. */
export function rootEnvFilePaths(startDir: string = process.cwd()): string[] {
  const root = findMonorepoRoot(startDir);
  return [join(root, ".env"), join(root, ".env.google")];
}
```

Worker: lokalny `findMonorepoRoot` w `apps/worker/src/config/find-monorepo-root.ts` (kopia 1:1) + `rootEnvFilePaths` bez importu z api.

#### `upsert-google-env.ts` (nowy, kompletny)

```typescript
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import {
  ENV_GOOGLE_REFRESH_TOKEN,
  GOOGLE_ENV_FILENAME,
} from "./sheets-oauth.constants";
import { findMonorepoRoot } from "./find-monorepo-root";

/**
 * Upsert keys in monorepo root `.env.google` only.
 * Never writes Vault-managed `.env`. Does not log values.
 */
export function upsertGoogleEnvKeys(
  entries: Readonly<Record<string, string>>,
  startDir: string = process.cwd(),
): string {
  const root = findMonorepoRoot(startDir);
  const envPath = join(root, GOOGLE_ENV_FILENAME);
  const existing = existsSync(envPath) ? readFileSync(envPath, "utf8") : "";
  const lines = existing.length > 0 ? existing.split(/\r?\n/) : [];
  const keys = new Set(Object.keys(entries));
  const next: string[] = [];

  for (const line of lines) {
    const match = /^([A-Za-z_][A-Za-z0-9_]*)=/.exec(line);
    if (match && keys.has(match[1]!)) {
      continue;
    }
    next.push(line);
  }

  while (next.length > 0 && next[next.length - 1] === "") {
    next.pop();
  }

  for (const [key, value] of Object.entries(entries)) {
    next.push(`${key}=${escapeEnvValue(value)}`);
  }
  next.push("");

  writeFileSync(envPath, next.join("\n"), "utf8");
  return envPath;
}

/** Convenience: persist refresh token from OAuth callback. */
export function upsertGoogleRefreshToken(
  refreshToken: string,
  startDir?: string,
): string {
  return upsertGoogleEnvKeys(
    { [ENV_GOOGLE_REFRESH_TOKEN]: refreshToken },
    startDir,
  );
}

function escapeEnvValue(value: string): string {
  if (/[\s#"']/.test(value)) {
    return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
  }
  return value;
}
```

#### `sheets-oauth.service.ts` (nowy, kompletny)

```typescript
import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { OAuth2Client } from "google-auth-library";
import { randomBytes } from "node:crypto";
import {
  ENV_GOOGLE_CLIENT_ID,
  ENV_GOOGLE_CLIENT_SECRET,
  ENV_GOOGLE_REDIRECT_URI,
  ENV_GOOGLE_REFRESH_TOKEN,
  GOOGLE_SHEETS_SCOPES,
} from "./sheets-oauth.constants";
import { upsertGoogleRefreshToken } from "./upsert-google-env";

export type SheetsOauthStart = {
  authUrl: string;
  state: string;
};

@Injectable()
export class SheetsOauthService {
  private readonly logger = new Logger(SheetsOauthService.name);

  createStart(): SheetsOauthStart {
    const client = this.requireOAuthClient();
    const state = randomBytes(24).toString("hex");
    const authUrl = client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: [...GOOGLE_SHEETS_SCOPES],
      state,
    });
    return { authUrl, state };
  }

  async completeCallback(code: string, state: string, expectedState: string | undefined): Promise<void> {
    if (!expectedState || state !== expectedState) {
      throw new UnauthorizedException("Invalid OAuth state");
    }
    if (!code) {
      throw new UnauthorizedException("Missing OAuth code");
    }

    const client = this.requireOAuthClient();
    const { tokens } = await client.getToken(code);
    const refresh = tokens.refresh_token;
    if (!refresh) {
      throw new ServiceUnavailableException(
        "Google did not return a refresh_token; revoke app access and retry with prompt=consent",
      );
    }

    const envPath = upsertGoogleRefreshToken(refresh);
    // Mirror into current process; worker needs restart or own reload of `.env.google`.
    process.env[ENV_GOOGLE_REFRESH_TOKEN] = refresh;

    this.logger.log(`Sheets OAuth linked; refresh token upserted to ${envPath}`);
  }

  private requireOAuthClient(): OAuth2Client {
    const clientId = process.env[ENV_GOOGLE_CLIENT_ID];
    const clientSecret = process.env[ENV_GOOGLE_CLIENT_SECRET];
    const redirectUri = process.env[ENV_GOOGLE_REDIRECT_URI];
    if (!clientId || !clientSecret || !redirectUri) {
      throw new ServiceUnavailableException(
        "Sheets OAuth is not configured (GOOGLE_CLIENT_ID / SECRET / REDIRECT_URI)",
      );
    }
    return new OAuth2Client(clientId, clientSecret, redirectUri);
  }
}
```

#### `sheets-oauth.controller.ts` (nowy, kompletny)

```typescript
import {
  Controller,
  Get,
  Query,
  Req,
  Res,
  UseGuards,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { AuthGuard } from "../../auth/auth.guard";
import { SHEETS_OAUTH_STATE_COOKIE } from "./sheets-oauth.constants";
import { SheetsOauthService } from "./sheets-oauth.service";

@Controller("integrations/sheets")
export class SheetsOauthController {
  constructor(private readonly oauth: SheetsOauthService) {}

  @Get("start")
  @UseGuards(AuthGuard)
  start(@Res() res: Response): void {
    const { authUrl, state } = this.oauth.createStart();
    res.cookie(SHEETS_OAUTH_STATE_COOKIE, state, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.COOKIE_SECURE === "true",
      maxAge: 10 * 60 * 1000,
    });
    res.redirect(302, authUrl);
  }

  @Get("callback")
  async callback(
    @Query("code") code: string | undefined,
    @Query("state") state: string | undefined,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ ok: true }> {
    const expected = req.cookies?.[SHEETS_OAUTH_STATE_COOKIE] as
      | string
      | undefined;
    if (!code || !state) {
      throw new UnauthorizedException("Missing OAuth code or state");
    }
    await this.oauth.completeCallback(code, state, expected);
    res.clearCookie(SHEETS_OAUTH_STATE_COOKIE, { path: "/" });
    return { ok: true };
  }
}
```

#### `sheets-oauth.module.ts` (nowy, kompletny)

```typescript
import { Module } from "@nestjs/common";
import { AuthModule } from "../../auth/auth.module";
import { SheetsOauthController } from "./sheets-oauth.controller";
import { SheetsOauthService } from "./sheets-oauth.service";

@Module({
  imports: [AuthModule],
  controllers: [SheetsOauthController],
  providers: [SheetsOauthService],
})
export class SheetsOauthModule {}
```

`GOOGLE_REDIRECT_URI` w `OAuth2Client` = **publiczny** URL BFF (ten sam string w Google Cloud Console → Authorized redirect URIs). Nest nie musi być hostem widocznym z internetu; wymiana `code` i tak używa tego URI.

#### BFF — proxy OAuth (cienkie; bez UI)

Refaktor względem: istniejący `proxyToApi` w `apps/frontend/src/lib/api.ts` (JSON + `Set-Cookie`). Start Nest zwraca **302** + cookie state — domyślny `fetch` podążyłby za redirectem po stronie serwera BFF (źle). Potrzebny wariant z `redirect: "manual"`.

##### `apps/frontend/src/lib/api.ts` — dopisz helper (obok `proxyToApi`)

```typescript
export type OAuthProxyResult = {
  status: number;
  body: unknown;
  setCookie: string[];
  location: string | null;
};

/** GET to Nest for OAuth: do not follow redirects; forward Location + Set-Cookie. */
export async function proxyOAuthGetToApi(
  pathWithQuery: string,
  cookieHeader?: string | null,
): Promise<OAuthProxyResult> {
  const headers = new Headers();
  if (cookieHeader) {
    headers.set("cookie", cookieHeader);
  }
  const res = await fetch(`${apiBaseUrl()}${pathWithQuery}`, {
    method: "GET",
    headers,
    redirect: "manual",
    cache: "no-store",
  });
  const setCookie =
    typeof res.headers.getSetCookie === "function"
      ? res.headers.getSetCookie()
      : [];
  const location = res.headers.get("location");
  let body: unknown = null;
  // 3xx: no body needed; 2xx JSON (callback success) still parsed
  if (res.status >= 200 && res.status < 300) {
    const text = await res.text();
    if (text) {
      try {
        body = JSON.parse(text) as unknown;
      } catch {
        body = text;
      }
    }
  }
  return { status: res.status, body, setCookie, location };
}
```

##### `apps/frontend/src/app/api/integrations/sheets/start/route.ts` (nowy, kompletny)

```typescript
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { proxyOAuthGetToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export async function GET(): Promise<Response> {
  const jar = await cookies();
  const result = await proxyOAuthGetToApi(
    "/integrations/sheets/start",
    cookieHeaderFrom(jar),
  );
  if (result.status >= 300 && result.status < 400 && result.location) {
    const response = NextResponse.redirect(result.location, result.status);
    for (const cookie of result.setCookie) {
      response.headers.append("set-cookie", cookie);
    }
    return response;
  }
  const response = NextResponse.json(result.body ?? { message: "OAuth start failed" }, {
    status: result.status,
  });
  for (const cookie of result.setCookie) {
    response.headers.append("set-cookie", cookie);
  }
  return response;
}
```

##### `apps/frontend/src/app/api/integrations/sheets/callback/route.ts` (nowy, kompletny)

```typescript
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { proxyOAuthGetToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export async function GET(request: Request): Promise<Response> {
  const incoming = new URL(request.url);
  const jar = await cookies();
  const result = await proxyOAuthGetToApi(
    `/integrations/sheets/callback${incoming.search}`,
    cookieHeaderFrom(jar),
  );
  const response = NextResponse.json(result.body, { status: result.status });
  for (const cookie of result.setCookie) {
    response.headers.append("set-cookie", cookie);
  }
  return response;
}
```

Flow produkcyjny / lokalny (jedna domena frontu):

```text
GET /api/integrations/sheets/start  → Nest start → 302 Google
Google → GET /api/integrations/sheets/callback?code&state → Nest callback → .env.google
```

Console (Authorized redirect URIs) + `.env`:

```text
http://localhost:3000/api/integrations/sheets/callback
https://<prod-host>/api/integrations/sheets/callback
```

(port frontu lokalnie wg compose / Next; nie `3001` Nest.)

#### Refaktor `app.module.ts` (api)

```typescript
// teraz (fragment imports)
import { ConfigModule } from "@nestjs/config";
import { AuthModule } from "./auth/auth.module";
import { validateApiEnv } from "./config/env.validation";
// ...
import { TrackingModule } from "./tracking/tracking.module";

// zamień na — dodaj SheetsOauth + rootEnvFilePaths
import { ConfigModule } from "@nestjs/config";
import { AuthModule } from "./auth/auth.module";
import { validateApiEnv } from "./config/env.validation";
import { rootEnvFilePaths } from "./config/root-env-paths";
import { SheetsOauthModule } from "./integrations/sheets/sheets-oauth.module";
// ...
import { TrackingModule } from "./tracking/tracking.module";
```

```typescript
// teraz
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateApiEnv,
    }),

// zamień na
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: rootEnvFilePaths(),
      validate: validateApiEnv,
    }),
```

```typescript
// teraz (fragment @Module imports)
    IntervalsModule,
    HealthModule,
    MetricsModule,

// zamień na
    IntervalsModule,
    SheetsOauthModule,
    HealthModule,
    MetricsModule,
```

#### Refaktor `app.module.ts` (worker) — load `.env.google`

```typescript
// teraz
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateWorkerEnv,
    }),

// zamień na
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: rootEnvFilePaths(),
      validate: validateWorkerEnv,
    }),
```

(`rootEnvFilePaths` z `apps/worker/src/config/root-env-paths.ts`.)

#### Refaktor `env.validation.ts` (api)

```typescript
// teraz — koniec klasy ApiEnv (przed closing brace)
  @IsOptional()
  @IsString()
  LOG_LEVEL?: string;
}

// zamień na
  @IsOptional()
  @IsString()
  LOG_LEVEL?: string;

  @IsOptional()
  @IsString()
  GOOGLE_CLIENT_ID?: string;

  @IsOptional()
  @IsString()
  GOOGLE_CLIENT_SECRET?: string;

  @IsOptional()
  @IsString()
  GOOGLE_REDIRECT_URI?: string;
}
```

#### `.env.example` — dopisz (bez refresh tokena)

```bash
# Sheets: static secrets (Vault → .env in deploy). Refresh token → .env.google (see .env.google.example).
# REDIRECT_URI = public BFF URL (Google Console Authorized redirect URIs) — not Nest host/port.
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=http://localhost:3000/api/integrations/sheets/callback
SHEETS_ADAPTER=mock
```

#### `.env.google.example` (nowy)

```bash
# Written by Nest callback (via BFF GET /api/integrations/sheets/callback) — not managed by Vault.
GOOGLE_REFRESH_TOKEN=
```

#### `.gitignore`

```gitignore
# teraz
.env
.env.*
!.env.example

# zamień na
.env
.env.*
!.env.example
!.env.google.example
```

#### Refaktor `docker-compose.yml` — volume `.env.google` (api + worker)

Obrazy: `WORKDIR` runnera = `/app/apps/api` / `/app/apps/worker`; monorepo root w kontenerze = `/app`. Montuj plik pod **`/app/.env.google`**.

```yaml
# api — teraz (fragment po environment / ports; brak volumes)
  api:
    build:
      context: .
      dockerfile: apps/api/Dockerfile
    container_name: time-tracking-api
    environment:
      DATABASE_URL: postgresql://${DB_USER}:${DB_PASSWORD}@db:${DB_PORT}/${DB_NAME}
      JWT_SECRET: ${JWT_SECRET}
      API_ACCESS_KEY: ${API_ACCESS_KEY}
      PORT: "3001"
      COOKIE_SECURE: ${COOKIE_SECURE:-true}
    ports:
      - "3001:3001"
    depends_on:
      migrate:
        condition: service_completed_successfully

# zamień na — dodaj volumes + (opcjonalnie) przekazanie statycznych Google z host .env
  api:
    build:
      context: .
      dockerfile: apps/api/Dockerfile
    container_name: time-tracking-api
    environment:
      DATABASE_URL: postgresql://${DB_USER}:${DB_PASSWORD}@db:${DB_PORT}/${DB_NAME}
      JWT_SECRET: ${JWT_SECRET}
      API_ACCESS_KEY: ${API_ACCESS_KEY}
      PORT: "3001"
      COOKIE_SECURE: ${COOKIE_SECURE:-true}
      GOOGLE_CLIENT_ID: ${GOOGLE_CLIENT_ID:-}
      GOOGLE_CLIENT_SECRET: ${GOOGLE_CLIENT_SECRET:-}
      GOOGLE_REDIRECT_URI: ${GOOGLE_REDIRECT_URI:-}
      SHEETS_ADAPTER: ${SHEETS_ADAPTER:-mock}
    volumes:
      - ./.env.google:/app/.env.google
    ports:
      - "3001:3001"
    depends_on:
      migrate:
        condition: service_completed_successfully
```

```yaml
# worker — teraz (fragment)
  worker:
    build:
      context: .
      dockerfile: apps/worker/Dockerfile
    container_name: time-tracking-worker
    environment:
      DATABASE_URL: postgresql://${DB_USER}:${DB_PASSWORD}@db:${DB_PORT}/${DB_NAME}
      PORT: "3002"
    ports:
      - "3002:3002"
    depends_on:
      migrate:
        condition: service_completed_successfully

# zamień na
  worker:
    build:
      context: .
      dockerfile: apps/worker/Dockerfile
    container_name: time-tracking-worker
    environment:
      DATABASE_URL: postgresql://${DB_USER}:${DB_PASSWORD}@db:${DB_PORT}/${DB_NAME}
      PORT: "3002"
      GOOGLE_CLIENT_ID: ${GOOGLE_CLIENT_ID:-}
      GOOGLE_CLIENT_SECRET: ${GOOGLE_CLIENT_SECRET:-}
      SHEETS_ADAPTER: ${SHEETS_ADAPTER:-mock}
    volumes:
      - ./.env.google:/app/.env.google
    ports:
      - "3002:3002"
    depends_on:
      migrate:
        condition: service_completed_successfully
```

`GOOGLE_REFRESH_TOKEN` **nie** wklejaj do `environment:` z host `.env` — źródłem ma być zamontowany plik (ConfigModule / `rootEnvFilePaths`).

#### Refaktor `docker-compose.dev.yml` — ten sam mount

```yaml
# api — dodaj pod environment (obok istniejących JWT/COOKIE):
      GOOGLE_CLIENT_ID: ${GOOGLE_CLIENT_ID:-}
      GOOGLE_CLIENT_SECRET: ${GOOGLE_CLIENT_SECRET:-}
      GOOGLE_REDIRECT_URI: ${GOOGLE_REDIRECT_URI:-}
      SHEETS_ADAPTER: ${SHEETS_ADAPTER:-mock}
    volumes:
      - ./.env.google:/app/.env.google

# worker — dodaj:
      GOOGLE_CLIENT_ID: ${GOOGLE_CLIENT_ID:-}
      GOOGLE_CLIENT_SECRET: ${GOOGLE_CLIENT_SECRET:-}
      SHEETS_ADAPTER: ${SHEETS_ADAPTER:-mock}
    volumes:
      - ./.env.google:/app/.env.google
```

Uwagi ops:

- Przed pierwszym `docker compose … up`: `cp .env.google.example .env.google` (pusty token OK przy `SHEETS_ADAPTER=mock`).
- Mount RW: callback w api zapisuje token widoczny na hoście; worker po restarcie wczyta nową wartość.
- Serwis `migrate` ma już `./:/app` — nie wymaga osobnego mountu `.env.google`.
- Frontend bez mountu `.env.google` (zero Google data API); BFF tylko proxy OAuth Identity.
- Port `3001` api w compose może zostać do debugu lokalnego; **produkcja nie wymaga** publikowania api na subdomenie — OAuth idzie przez BFF. `GOOGLE_REDIRECT_URI` zawsze URL frontu.

#### `apps/api/package.json`

Usuń linię `"googleapis": "^166.0.0"` z `dependencies` (OAuth = `google-auth-library`). Po zmianie: `pnpm install` w rootcie.

**Testy**

`upsert-google-env.spec.ts` — tmp dir z `pnpm-workspace.yaml`; zapis idzie do **`.env.google`**, nie do `.env`; upsert nie loguje wartości; podmienia istniejący klucz; istniejący `.env` w tmp **nietknięty**.

`sheets-oauth.service.spec.ts` — minimum: `completeCallback` z złym state → `UnauthorizedException`.

Integracja: `GET /integrations/sheets/start` bez cookie/Bearer → `401` + envelope.

**DoD kroku**

- Start pod `AuthGuard`; callback **bez** guarda, z walidacją cookie state.
- Sukces callbacku zapisuje `GOOGLE_REFRESH_TOKEN` **wyłącznie** do root `.env.google`; root `.env` (Vault) bez zapisu z OAuth.
- Nie ustawia cookies `tt_*` tokenami Google.
- Api + worker ładują `.env` i `.env.google` z roota.
- `docker-compose.yml` i `docker-compose.dev.yml`: api i worker mają volume `./.env.google:/app/.env.google`.
- Brak `googleapis` w zależnościach runtime api.
- Logi bez wartości tokenów (tylko ścieżka pliku / „linked”).
- BFF: `GET /api/integrations/sheets/start` i `…/callback` proxy’ują Nest; start forwarduje **302 + Location + Set-Cookie** (`redirect: "manual"`); callback przekazuje query string.
- `GOOGLE_REDIRECT_URI` (i Console) = publiczny URL BFF `…/api/integrations/sheets/callback` (lokalnie + prod na jednej domenie frontu); **nie** host/port Nest.

---

### KROK 2 — Adapter Google za SheetsPort; mock|google

**Status:** `WYKONANY`

**Cel:** Major 3.2 / `SPEC-SHEETS` F-1, F-2, F-6 — worker wybiera adapter env; Google wyłącznie w workerze przez port; mock zostaje domyślny dla CI.

**Artefakty:**

- Nowe: `apps/worker/src/sheets/google-sheets.adapter.ts` (szkielet wywołań API; pełna semantyka kolumn → KROK 3)
- Nowe: `apps/worker/src/sheets/sheets-adapter.factory.ts`
- Zmiana: `apps/worker/src/app.module.ts` — factory zamiast hardcode mock
- Zmiana: `apps/worker/src/config/env.validation.ts` — `SHEETS_ADAPTER`, przy `google` wymagane credentials
- Zmiana: `apps/worker/src/sheets/google-sheets.adapter.spec.ts` — unit z mockiem klienta Google (bez sieci)

**Implementacja**

#### `sheets-adapter.factory.ts` (nowy, kompletny)

```typescript
import { Logger } from "@nestjs/common";
import type { SheetsPort } from "@time-tracking/shared";
import { GoogleSheetsAdapter } from "./google-sheets.adapter";
import { MockSheetsAdapter } from "./mock-sheets.adapter";

const logger = new Logger("SheetsAdapterFactory");

export function createSheetsAdapter(): SheetsPort {
  const mode = (process.env.SHEETS_ADAPTER ?? "mock").toLowerCase();
  if (mode === "google") {
    logger.log("Using GoogleSheetsAdapter");
    return new GoogleSheetsAdapter();
  }
  if (mode !== "mock") {
    throw new Error(`Invalid SHEETS_ADAPTER=${mode}; expected mock|google`);
  }
  logger.log("Using MockSheetsAdapter");
  return new MockSheetsAdapter();
}
```

#### `google-sheets.adapter.ts` (nowy — szkielet; KROK 3 uzupełnia format / nagłówki)

W KROKU 2 plik musi kompilować się i wołać Google; kolumny mogą jeszcze iść jako raw ISO / duration ms string — **KROK 3** zamienia na prezentację lokalną + nagłówki. Minimalny komplet pod DoD 3.2:

```typescript
import { Injectable, Logger } from "@nestjs/common";
import { google } from "googleapis";
import { OAuth2Client } from "google-auth-library";
import type {
  AppendSessionRowInput,
  CreateSpreadsheetInput,
  CreateSpreadsheetResult,
  DeleteSpreadsheetInput,
  SheetsPort,
} from "@time-tracking/shared";

@Injectable()
export class GoogleSheetsAdapter implements SheetsPort {
  private readonly logger = new Logger(GoogleSheetsAdapter.name);

  async appendSessionRow(input: AppendSessionRowInput): Promise<void> {
    const sheets = this.sheetsClient();
    // KROK 3 podmieni values na sformatowany wiersz + nazwy z input
    await sheets.spreadsheets.values.append({
      spreadsheetId: input.spreadsheetId,
      range: "A:E",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [
          [
            input.projectId,
            input.trackingId,
            input.startedAt,
            input.stoppedAt,
            String(input.workDurationMs),
          ],
        ],
      },
    });
    this.logger.log(`Google append tracking=${input.trackingId}`);
  }

  async createSpreadsheet(
    input: CreateSpreadsheetInput,
  ): Promise<CreateSpreadsheetResult> {
    const sheets = this.sheetsClient();
    const created = await sheets.spreadsheets.create({
      requestBody: {
        properties: { title: input.projectName },
      },
    });
    const spreadsheetId = created.data.spreadsheetId;
    const spreadsheetUrl = created.data.spreadsheetUrl;
    if (!spreadsheetId || !spreadsheetUrl) {
      throw new Error("Google createSpreadsheet returned empty id/url");
    }
    // KROK 3: zapis wiersza nagłówków
    this.logger.log(
      `Google create project=${input.projectId} sheet=${spreadsheetId}`,
    );
    return { spreadsheetId, spreadsheetUrl };
  }

  async deleteSpreadsheet(input: DeleteSpreadsheetInput): Promise<void> {
    const drive = this.driveClient();
    await drive.files.delete({ fileId: input.spreadsheetId });
    this.logger.log(
      `Google delete project=${input.projectId} sheet=${input.spreadsheetId}`,
    );
  }

  private oauthClient(): OAuth2Client {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
    if (!clientId || !clientSecret || !refreshToken) {
      throw new Error(
        "GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN required for SHEETS_ADAPTER=google",
      );
    }
    const client = new OAuth2Client(clientId, clientSecret);
    client.setCredentials({ refresh_token: refreshToken });
    return client;
  }

  private sheetsClient() {
    return google.sheets({ version: "v4", auth: this.oauthClient() });
  }

  private driveClient() {
    return google.drive({ version: "v3", auth: this.oauthClient() });
  }
}
```

#### Refaktor `app.module.ts` (worker)

```typescript
// teraz
  providers: [
    MockSheetsAdapter,
    { provide: SHEETS_PORT, useExisting: MockSheetsAdapter },
    SyncRowHandler,
    ...
  ],

// zamień na
  providers: [
    {
      provide: SHEETS_PORT,
      useFactory: createSheetsAdapter,
    },
    SyncRowHandler,
    ...
  ],
```

Usuń nieużywany import `MockSheetsAdapter` z providerów (zostaje importowany przez factory). Import: `createSheetsAdapter` z `./sheets/sheets-adapter.factory`.

#### Refaktor `env.validation.ts` (worker)

```typescript
// teraz — klasa WorkerEnv
class WorkerEnv {
  @IsString()
  @IsNotEmpty()
  DATABASE_URL!: string;
  // ... optional PORT, LOG_LEVEL, SYNC_SWEEPER_INTERVAL_MS
}

// zamień na — dodaj pola + walidację krzyżową w validateWorkerEnv
```

Pełna klasa + walidacja:

```typescript
import { plainToInstance } from "class-transformer";
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  validateSync,
} from "class-validator";

class WorkerEnv {
  @IsString()
  @IsNotEmpty()
  DATABASE_URL!: string;

  @IsOptional()
  @IsString()
  PORT?: string;

  @IsOptional()
  @IsString()
  LOG_LEVEL?: string;

  @IsOptional()
  @IsString()
  SYNC_SWEEPER_INTERVAL_MS?: string;

  @IsOptional()
  @IsIn(["mock", "google"])
  SHEETS_ADAPTER?: string;

  @IsOptional()
  @IsString()
  GOOGLE_CLIENT_ID?: string;

  @IsOptional()
  @IsString()
  GOOGLE_CLIENT_SECRET?: string;

  @IsOptional()
  @IsString()
  GOOGLE_REFRESH_TOKEN?: string;
}

export function validateWorkerEnv(config: Record<string, unknown>): WorkerEnv {
  const parsed = plainToInstance(WorkerEnv, config, {
    enableImplicitConversion: false,
  });
  const errors = validateSync(parsed, { skipMissingProperties: false });
  if (errors.length > 0) {
    throw new Error(
      `Invalid worker env: ${errors.map((e) => Object.values(e.constraints ?? {}).join(", ")).join("; ")}`,
    );
  }
  const adapter = (parsed.SHEETS_ADAPTER ?? "mock").toLowerCase();
  if (adapter === "google") {
    if (
      !parsed.GOOGLE_CLIENT_ID ||
      !parsed.GOOGLE_CLIENT_SECRET ||
      !parsed.GOOGLE_REFRESH_TOKEN
    ) {
      throw new Error(
        "Invalid worker env: SHEETS_ADAPTER=google requires GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN",
      );
    }
  }
  return parsed;
}
```

**Testy**

- Domyślnie / `mock`: istniejące testy handlerów + sweeper zielone bez sieci.
- Unit factory: `SHEETS_ADAPTER=mock` → instancja z `appendSessionRow` działającym jak mock (albo `instanceof` jeśli nie używasz proxy).
- Unit Google adapter: mock `google.sheets` / `google.drive` (jest.mock) — `create`/`append`/`delete` wywołane; **bez** prawdziwej sieci (`SPEC-TESTY` F-7).

**DoD kroku**

- `SHEETS_ADAPTER=google` → worker używa `GoogleSheetsAdapter`.
- `mock` / brak → `MockSheetsAdapter`; CI bez Google.
- Brak importów `googleapis` w `apps/api/src` i w frontend/BFF.

---

### KROK 3 — Sync wiersza, create/delete arkusza ze szablonem

**Status:** `WYKONANY`

**Cel:** Major 3.3 / `SPEC-SHEETS` F-4, F-5 — wiersz z nazwami + start/stop lokalne (`Europe/Warsaw`) + czas pracy; create ze szablonem nagłówków; pauzy nie jako osobne wiersze (już: sync = wynik sesji przez `sessionWorkDurationMs`).

**Artefakty:**

- Zmiana: `packages/shared/src/sheets/index.ts` — `AppendSessionRowInput`
- Zmiana: `apps/worker/src/sync/sync-row.handler.ts` — include employer + nazwy
- Zmiana: `apps/worker/src/sheets/google-sheets.adapter.ts` — format + nagłówki
- Nowe: `apps/worker/src/sheets/sheet-display.ts` — formatowanie
- Nowe: `apps/worker/src/sheets/sheet-display.spec.ts`
- Zmiana: testy sync-row / sweeper — oczekiwane pola `projectName` / `employerName`

**Implementacja**

#### Pass rozwojowy — najpierw kontrakt portu

```typescript
// packages/shared/src/sheets/index.ts — teraz
export type AppendSessionRowInput = {
  trackingId: TrackingId;
  projectId: ProjectId;
  spreadsheetId: string;
  startedAt: string;
  stoppedAt: string;
  workDurationMs: number;
};

// zamień na
export type AppendSessionRowInput = {
  trackingId: TrackingId;
  projectId: ProjectId;
  spreadsheetId: string;
  projectName: string;
  employerName: string;
  startedAt: string;
  stoppedAt: string;
  workDurationMs: number;
};
```

#### `sheet-display.ts` (nowy, kompletny)

```typescript
export const SHEETS_DISPLAY_TZ = "Europe/Warsaw" as const;

export const SHEET_HEADER_ROW = [
  "Nazwa projektu",
  "Nazwa pracodawcy",
  "Start",
  "Stop",
  "Czas pracy",
] as const;

export function formatSheetsDateTime(iso: string): string {
  return new Intl.DateTimeFormat("pl-PL", {
    timeZone: SHEETS_DISPLAY_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

export function formatWorkDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function sessionRowValues(input: {
  projectName: string;
  employerName: string;
  startedAt: string;
  stoppedAt: string;
  workDurationMs: number;
}): string[] {
  return [
    input.projectName,
    input.employerName,
    formatSheetsDateTime(input.startedAt),
    formatSheetsDateTime(input.stoppedAt),
    formatWorkDuration(input.workDurationMs),
  ];
}
```

#### Refaktor `sync-row.handler.ts`

```typescript
// teraz (fragment findUnique include)
      include: {
        intervals: true,
        project: { include: { sheet: true } },
      },

// zamień na
      include: {
        intervals: true,
        project: { include: { sheet: true, employer: true } },
      },
```

```typescript
// teraz (appendSessionRow call)
    await this.sheets.appendSessionRow({
      trackingId: asTrackingId(tracking.id),
      projectId: asProjectId(tracking.projectId),
      spreadsheetId: sheet.spreadsheetId,
      startedAt: tracking.startedAt.toISOString(),
      stoppedAt: tracking.stoppedAt.toISOString(),
      workDurationMs: sessionWorkDurationMs(
        tracking.intervals.map((i) => ({
          type: i.type,
          startedAt: i.startedAt,
          endedAt: i.endedAt,
        })),
        tracking.stoppedAt,
      ),
    });

// zamień na
    await this.sheets.appendSessionRow({
      trackingId: asTrackingId(tracking.id),
      projectId: asProjectId(tracking.projectId),
      spreadsheetId: sheet.spreadsheetId,
      projectName: tracking.project.name,
      employerName: tracking.project.employer.name,
      startedAt: tracking.startedAt.toISOString(),
      stoppedAt: tracking.stoppedAt.toISOString(),
      workDurationMs: sessionWorkDurationMs(
        tracking.intervals.map((i) => ({
          type: i.type,
          startedAt: i.startedAt,
          endedAt: i.endedAt,
        })),
        tracking.stoppedAt,
      ),
    });
```

#### Refaktor `google-sheets.adapter.ts` — append + create z nagłówkami

```typescript
// appendSessionRow — zamień values na:
import { sessionRowValues, SHEET_HEADER_ROW } from "./sheet-display";

// w appendSessionRow:
      requestBody: {
        values: [sessionRowValues(input)],
      },

// w createSpreadsheet — po create, przed return:
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: "A1:E1",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [[...SHEET_HEADER_ROW]],
      },
    });
```

**Bez wykresów** w `requestBody` create (`SPEC-SHEETS` F-5).

**Testy**

- `sheet-display.spec.ts`: znany ISO UTC → string zawierający oczekiwaną datę w `Europe/Warsaw`; `3661000` ms → `01:01:01`.
- Sync handler: `mock.appended[0]` ma `projectName` / `employerName`.
- Google adapter unit: po `createSpreadsheet` wywołane `values.update` z `SHEET_HEADER_ROW`; `append` z pięcioma kolumnami prezentacyjnymi (nie raw ms jako jedyna treść „Czas pracy”).

**DoD kroku**

- Udany sync → wiersz: projekt, pracodawca, start/stop lokalne, czas pracy; `isSynced=true` (ścieżka mock + kod Google).
- Create → nagłówki pod te kolumny; brak kodu wykresów.
- Pauzy nie generują osobnego joba/wiersza (jeden `appendSessionRow` na stop sesji).

---

### KROK 4 — Retry + sweeper; fail-soft względem stopu

**Status:** `WYKONANY`

**Cel:** Major 3.4 / `SPEC-KOMUNIKACJA` F-7, F-8 / `SPEC-SHEETS` F-7 — potwierdzić i domknąć dowodami: błąd adaptera nie cofa stopu; sweeper odzyskuje `isSynced=false`; retry jobów nadal z `SHEETS_JOB_RETRY`.

**Artefakty:**

- Zmiana (testy): `apps/worker/src/sync/sync-row.handler.spec.ts` — fail adaptera → brak `isSynced=true`
- Zmiana (testy): `apps/api/src/tracking/tracking.service.spec.ts` lub integracja — po stop `isSynced=false` zanim job skończy
- Opcjonalnie: `apps/worker/src/sync/sync-fail-soft.spec.ts` jeśli czyściej w osobnym pliku
- **Bez** nowej powierzchni HTTP „uruchom sweeper” (`SPEC-KOMUNIKACJA` F-10)

**Implementacja**

Kod produkcyjny stopu i sweepra **już** spełnia kolejność commit → enqueue oraz sweeper. Ten krok = dowody + poprawka tylko jeśli test ujawni lukę (np. handler oznacza sync przed sukcesem append — obecnie oznacza **po** append; OK).

#### Test fail-soft (worker) — dopisz

```typescript
describe("sync_row_adapter_failure_leaves_isSynced_false", () => {
  it("does not mark synced when append throws", async () => {
    const trackingId = "55555555-5555-4555-8555-555555555555";
    const projectId = "33333333-3333-4333-8333-333333333333";
    const sheetId = "44444444-4444-4444-8444-444444444444";
    const startedAt = new Date("2026-01-01T10:00:00.000Z");
    const stoppedAt = new Date("2026-01-01T11:00:00.000Z");
    let isSynced = false;

    const prisma = {
      tracking: {
        findUnique: jest.fn(async () => ({
          id: trackingId,
          projectId,
          startedAt,
          stoppedAt,
          isSynced,
          intervals: [{ type: "work", startedAt, endedAt: stoppedAt }],
          project: {
            name: "Demo",
            employer: { name: "Acme" },
            sheet: {
              id: sheetId,
              spreadsheetId: "sheet-1",
              spreadsheetUrl: "https://example.invalid/s",
            },
          },
        })),
        update: jest.fn(async ({ data }: { data: { isSynced: boolean } }) => {
          isSynced = data.isSynced;
          return { id: trackingId, isSynced };
        }),
      },
      sheet: { update: jest.fn() },
      $transaction: jest.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
    };

    const handler = new SyncRowHandler(prisma as never, {
      appendSessionRow: jest.fn(async () => {
        throw new Error("Google unavailable");
      }),
      createSpreadsheet: jest.fn(),
      deleteSpreadsheet: jest.fn(),
    } as never);

    await expect(handler.handle({ trackingId })).rejects.toThrow(
      "Google unavailable",
    );
    expect(isSynced).toBe(false);
  });
});
```

Uaktualnij mocki w istniejących specach sync/sweeper o `project.name` / `employer` oraz pola `type` na intervalach jeśli brakuje po KROK 3.

#### Asercja stopu (api) — jeśli jeszcze nie ma

Po `stop`: `tracking.isSynced === false` i `stoppedAt != null` **przed** sukcesem joba (kolejka memory: zbadaj DB zaraz po odpowiedzi HTTP / po `trackingService.stop`).

**DoD kroku**

- Test: błąd `appendSessionRow` → `isSynced` pozostaje `false`; `stoppedAt` nietknięty przez handler.
- Sweeper nadal woła handler dla zatrzymanych niesynchronicznych (istniejący test + zielony po zmianie inputu).
- `SHEETS_JOB_RETRY.retryLimit >= 2` nadal egzekwowane (istniejący test kolejki / create).

---

#### Propozycja commit message

```text
feat(sheets): wire OAuth and Google adapter for fail-soft sync

Replace mock-only Sheets side effects with env-switched Google calls, expose OAuth only via BFF redirect proxy, store refresh tokens in .env.google outside Vault .env, and keep stopped sessions independent of delivery.
```

---

## Weryfikacja wycinka

| Kryterium | Dowód |
|-----------|--------|
| OAuth ≠ login UI | Prefiks Nest `/integrations/sheets`; cookie state `tt_sheets_oauth_state`; client secrets w `.env`, refresh w `.env.google` |
| OAuth przez BFF | Publiczny redirect = BFF `/api/integrations/sheets/callback`; Nest wewnętrznie; bez subdomeny api |
| Compose volume | api + worker: `./.env.google:/app/.env.google` w obu plikach compose |
| Start chroniony | `AuthGuard` na Nest `/start`; integracja 401; BFF przekazuje cookies |
| Adapter switch | `SHEETS_ADAPTER=mock\|google`; factory w workerze |
| Google tylko worker | `googleapis` usunięte z api; Sheets/Drive w `GoogleSheetsAdapter` |
| Kolumny + nagłówki | `sheet-display` + create `values.update` |
| Fail-soft + sweeper | Testy KROK 4; stop commit przed enqueue (Faza 2) |
| CI bez żywego Google | Domyślny mock; `SPEC-TESTY` F-7 |
| Zgodność docs/SPEC | Jak w założeniach; bez wykresów; bez endpointu sweeper |

---

## Ślad do major (po implementacji — informacyjnie)

Ten skill **nie** zmienia majora. Po ręcznym `/feature-implementation` (opcjonalnie) i akceptacji:

| Pozycja major | Oczekiwany status |
|---------------|-------------------|
| Faza 3 (i kroki 3.1–3.4) | `WYKONANY` |
| MILESTONE C — Sheets jako efekt uboczny działa E2E | `OSIĄGNIĘTY` |

Fazy 4–5 bez zmian z tego wycinka.
