# Time Tracking App — feature plan: Faza 28 (ConfigService)

**Kotwica major:** Faza 28 — ConfigService zamiast ad-hoc `process.env` (api / worker), kroki 28.1–28.5.  
**Źródła:** `docs/architektura.md`, `docs/architektura_katalogi_pliki.md`, `docs/deployment.md`, `SPEC-GRANICE.md` F-14, `SPEC-BEZPIECZENSTWO.md` F-10, major Faza 28.  
**Refaktor względem:** Faza 1 / fundament config (`WYKONANY`) — `ConfigModule` + walidacja już są; providerzy nadal czytają ad-hoc `process.env`. Bez przepisywania historii Fazy 1.

**Statusy kroków feature:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Odczyt skonfigurowanych zmiennych przez `ConfigService`; `QUEUE_DRIVER` w `ApiEnv` + `.env.example`; OAuth state pure z `jwtSecret`; worker factory przez `useFactory` + `inject` |
| Major | Faza 28 (28.1–28.5) |
| Poza zakresem | `packages/shared` crypto (default env); `resolve-owner-refresh-token.ts`; `auth.controller` / `main.ts` / pino / `boss.service` / `google-sheets.adapter` i inne pliki poza listą major |
| Pass rozwojowy | Major **28.3 przed 28.2** (helpery oauth z `jwtSecret` zanim callery w serwisach). Brak przesunięć między fazami major. |
| Biblioteki | `@nestjs/config` ^12.1.1 — Context7 `/nestjs/docs.nestjs.com`: `ConfigService` w konstruktorze; `get` / `getOrThrow`; `useFactory` + `inject: [ConfigService]` |
| Świadome odłożenie | Faza 9 major (`ODŁOŻONA`) — potwierdzone w sesji feature planu; nie blokuje wycinka. |
| Po implementacji (informacyjnie) | Major: Faza 28 / 28.1–28.5 → `WYKONANY` — **edycja major poza tym skillem** |

---

## Założenia

- `ConfigModule.forRoot({ validate })` już globalny w api i worker — **bez** zmiany bootstrapu, poza dopisaniem `QUEUE_DRIVER` do schematu api.
- Semantyka wartości bez zmian: ten sam klucz → ta sama decyzja runtime (`memory` vs pg-boss, `mock` vs `google`, cookies `secure`, OAuth secrets).
- Gate’y `NODE_ENV` (`AuthService.register`, `GoogleLoginService.requireProduction`) **zostają** na `process.env.NODE_ENV` (F-14 / F-10).
- OAuth helpers: wariant A — parametr `jwtSecret: string`; brak `process.env` w module helpera.
- Worker: `createSheetsAdapter` przyjmuje wartość trybu (string); `ConfigService` wchodzi wyłącznie w `useFactory` (`inject`) — factory nie czyta `process.env.SHEETS_ADAPTER`.
- Typy: `ConfigService` bez generyka `ConfigService<ApiEnv>` (repo dziś nie typuje config); `get<string>(…)`. Zakaz `any`. Unity: cienki mock `{ get(key) => … }` jako `ConfigService`.
- Testy mutujące `process.env` dla objętych serwisów → mock `ConfigService` (albo jawny `jwtSecret` w helperach). Integracje: po `sign*` przekazać `process.env.JWT_SECRET` / wartość z env testowego (nadal ustawione przed importem AppModule).

---

## FAZA 1 — ConfigService zamiast ad-hoc `process.env` (major Faza 28)

### KROK 1 — `ApiEnv` + `.env.example`: `QUEUE_DRIVER`

**Status:** `WYKONANY`

**Cel:** Walidacja api zna `QUEUE_DRIVER`; przykład w `.env.example` bez sekretów. Odniesienie: major 28.1; `SPEC-GRANICE.md` F-14; `docs/deployment.md`.

**Artefakty:**

- Zmiana: `apps/api/src/config/env.validation.ts`
- Zmiana: `.env.example`

**Biblioteki / API:** `class-validator` `@IsOptional` + `@IsString` (jak pozostałe opcjonalne pola `ApiEnv`). Semantyka: `memory` = in-process; brak / inna wartość = pg-boss — **bez** `@IsIn` (zgodnie z docs: „brak / inna wartość”).

#### Refaktor — `env.validation.ts` (dopisek pola)

**Teraz** (fragment klasy `ApiEnv`, po `LOG_LEVEL`):

```typescript
  @IsOptional()
  @IsString()
  LOG_LEVEL?: string;

  @IsOptional()
  @IsString()
  GOOGLE_CLIENT_ID?: string;
```

**Zamień na:**

```typescript
  @IsOptional()
  @IsString()
  LOG_LEVEL?: string;

  /** `memory` = kolejka in-process; brak / inna wartość = pg-boss. */
  @IsOptional()
  @IsString()
  QUEUE_DRIVER?: string;

  @IsOptional()
  @IsString()
  GOOGLE_CLIENT_ID?: string;
```

`validateApiEnv` — bez zmian sygnatury / ciała (zwraca `parsed` z nowym polem).

#### Refaktor — `.env.example`

**Teraz** (koniec bloku Sheets):

```bash
SHEETS_ADAPTER=mock
```

**Zamień na:**

```bash
SHEETS_ADAPTER=mock
# QUEUE_DRIVER=memory  # in-process jobs (np. testy); brak / inna wartość = pg-boss
```

**Testy:** brak osobnego pliku walidacji api (worker ma `env.validation.spec.ts`). Wystarczy: po KROK 3 unity `queue.service.spec` z mockiem `QUEUE_DRIVER=memory` przechodzą; opcjonalnie ręcznie `validateApiEnv({ DATABASE_URL: "…", JWT_SECRET: "x".repeat(32), QUEUE_DRIVER: "memory" })` nie rzuca.

**DoD kroku:**

- `ApiEnv` ma opcjonalne `QUEUE_DRIVER`.
- `.env.example` dokumentuje `QUEUE_DRIVER` bez sekretów.
- Brak zmiany semantyki pg-boss / memory.

---

### KROK 2 — OAuth state helpers: parametr `jwtSecret` (major 28.3)

**Status:** `WYKONANY`

**Cel:** Helpery Google login i Sheets OAuth jako pure functions z `jwtSecret`; zero `process.env` w module. Odniesienie: major 28.3; `SPEC-BEZPIECZENSTWO.md` F-10; `docs/architektura.md`.

**Artefakty:**

- Zmiana: `apps/api/src/auth/google-login-oauth-state.ts` (pełny plik)
- Zmiana: `apps/api/src/integrations/sheets/oauth-state.ts` (pełny plik)
- Zmiana: `apps/api/src/auth/google-login-oauth-state.spec.ts`
- Zmiana: `apps/api/src/integrations/sheets/oauth-state.spec.ts`
- Callery serwisów / integracji — **w KROK 3** (tu tylko helper + jego unity; tymczasowo callery jeszcze nie kompilują się do zielonego bez KROK 3 w tym samym commicie fazy).

**Biblioteki / API:** stdlib `node:crypto` (bez zmian).

#### Nowy kształt — `google-login-oauth-state.ts` (plik cały)

```typescript
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const GOOGLE_LOGIN_OAUTH_STATE_MAX_AGE_MS = 10 * 60 * 1000;

export type GoogleLoginOAuthStatePayload = {
  n: string;
  t: number;
};

function requireJwtSecret(jwtSecret: string): string {
  if (!jwtSecret) {
    throw new Error("JWT_SECRET is not set");
  }
  return jwtSecret;
}

export function signGoogleLoginOAuthState(jwtSecret: string): string {
  const payload: GoogleLoginOAuthStatePayload = {
    n: randomBytes(16).toString("hex"),
    t: Date.now(),
  };
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const sig = createHmac("sha256", requireJwtSecret(jwtSecret))
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

export function verifyGoogleLoginOAuthState(
  state: string,
  jwtSecret: string,
): GoogleLoginOAuthStatePayload {
  const secret = requireJwtSecret(jwtSecret);
  const dot = state.indexOf(".");
  if (dot <= 0 || dot === state.length - 1) {
    throw new Error("Invalid OAuth state format");
  }
  const body = state.slice(0, dot);
  const sig = state.slice(dot + 1);
  const expected = createHmac("sha256", secret)
    .update(body)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (
    sigBuf.length !== expectedBuf.length ||
    !timingSafeEqual(sigBuf, expectedBuf)
  ) {
    throw new Error("Invalid OAuth state signature");
  }
  const parsed = JSON.parse(
    Buffer.from(body, "base64url").toString("utf8"),
  ) as unknown;
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    typeof (parsed as GoogleLoginOAuthStatePayload).n !== "string" ||
    typeof (parsed as GoogleLoginOAuthStatePayload).t !== "number"
  ) {
    throw new Error("Invalid OAuth state payload");
  }
  const ageMs = Date.now() - (parsed as GoogleLoginOAuthStatePayload).t;
  if (ageMs < 0 || ageMs > GOOGLE_LOGIN_OAUTH_STATE_MAX_AGE_MS) {
    throw new Error("Invalid OAuth state expired");
  }
  return parsed as GoogleLoginOAuthStatePayload;
}
```

#### Nowy kształt — `oauth-state.ts` (Sheets, plik cały)

```typescript
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** Same window as SHEETS_OAUTH_STATE_COOKIE maxAge. */
export const SHEETS_OAUTH_STATE_MAX_AGE_MS = 10 * 60 * 1000;

export type OAuthStatePayload = {
  n: string;
  u: string;
  t: number;
};

function requireJwtSecret(jwtSecret: string): string {
  if (!jwtSecret) {
    throw new Error("JWT_SECRET is not set");
  }
  return jwtSecret;
}

export function signSheetsOAuthState(
  userId: string,
  jwtSecret: string,
): string {
  const payload: OAuthStatePayload = {
    n: randomBytes(16).toString("hex"),
    u: userId,
    t: Date.now(),
  };
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const sig = createHmac("sha256", requireJwtSecret(jwtSecret))
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

export function verifySheetsOAuthState(
  state: string,
  jwtSecret: string,
): OAuthStatePayload {
  const secret = requireJwtSecret(jwtSecret);
  const dot = state.indexOf(".");
  if (dot <= 0 || dot === state.length - 1) {
    throw new Error("Invalid OAuth state format");
  }
  const body = state.slice(0, dot);
  const sig = state.slice(dot + 1);
  const expected = createHmac("sha256", secret)
    .update(body)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (
    sigBuf.length !== expectedBuf.length ||
    !timingSafeEqual(sigBuf, expectedBuf)
  ) {
    throw new Error("Invalid OAuth state signature");
  }
  const parsed = JSON.parse(
    Buffer.from(body, "base64url").toString("utf8"),
  ) as unknown;
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    typeof (parsed as OAuthStatePayload).n !== "string" ||
    typeof (parsed as OAuthStatePayload).u !== "string" ||
    (parsed as OAuthStatePayload).u.length === 0 ||
    typeof (parsed as OAuthStatePayload).t !== "number"
  ) {
    throw new Error("Invalid OAuth state payload");
  }
  const ageMs = Date.now() - (parsed as OAuthStatePayload).t;
  if (ageMs < 0 || ageMs > SHEETS_OAUTH_STATE_MAX_AGE_MS) {
    throw new Error("Invalid OAuth state expired");
  }
  return parsed as OAuthStatePayload;
}
```

#### Refaktor — unity helperów

Stała w specu, np. `const JWT = "test-jwt-secret-for-google-login-oauth-state"` (Sheets analogicznie). Wywołania: `signGoogleLoginOAuthState(JWT)`, `verifyGoogleLoginOAuthState(state, JWT)`. Usunąć `beforeEach` ustawiający `process.env.JWT_SECRET` w tych dwóch plikach (HMAC w teście expired: `createHmac("sha256", JWT)`).

**DoD kroku:**

- Oba helpery bez `process.env`.
- Unity helperów podają jawny sekret i przechodzą.
- Sygnatury gotowe pod KROK 3 (callery w tym samym diffie fazy).

---

### KROK 3 — ConfigService w serwisach / kontrolerach api (major 28.2)

**Status:** `WYKONANY`

**Cel:** Wymienione pliki czytają zmienne z walidacji przez `ConfigService`; `NODE_ENV` bez zmian na `process.env`. Odniesienie: major 28.2; F-14; F-10.

**Artefakty:**

- Zmiana: `apps/api/src/auth/auth.service.ts` (+ `auth.service.spec.ts`)
- Zmiana: `apps/api/src/auth/google-login.service.ts` (+ `google-login.service.spec.ts`)
- Zmiana: `apps/api/src/integrations/sheets/sheets-oauth.service.ts` (+ `sheets-oauth.service.spec.ts`)
- Zmiana: `apps/api/src/integrations/sheets/sheets-oauth.controller.ts`
- Zmiana: `apps/api/src/queue/queue.service.ts` (+ `queue.service.spec.ts`)
- Zmiana: `apps/api/test/integration/auth-google.integration.spec.ts` (argument `jwtSecret` przy `signGoogleLoginOAuthState`)

**Biblioteki / API:** `@nestjs/config` — `import { ConfigService } from "@nestjs/config"`; DI w konstruktorze; `config.get<string>("KEY")`. Context7: inject via constructor; optional `get`, required via lokalny throw (zachować istniejące komunikaty `JWT_SECRET` / 503 CONFIG) zamiast masowego `getOrThrow` (semantyka HTTP już ustalona).

#### Wspólny helper testowy (inline w specach, bez nowego pliku)

```typescript
import type { ConfigService } from "@nestjs/config";

function mockConfig(map: Record<string, string | undefined>): ConfigService {
  return {
    get: (key: string) => map[key],
  } as ConfigService;
}
```

Dla przypadków „usuń klucz mid-test”: mutowalny `map` albo nowy `mockConfig` przy tworzeniu serwisu.

#### Refaktor — `auth.service.ts`

**Teraz:**

```typescript
function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET is not set or is less than 32 characters");
  }
  return secret;
}

// constructor(prisma, apiKeys) { const key = jwtSecret(); ... }
// register: process.env.NODE_ENV !== "production"
// setAuthCookies: process.env.COOKIE_SECURE === "true"
```

**Zamień na (kształt):**

```typescript
import { ConfigService } from "@nestjs/config";
// ... istniejące importy Nest / auth

@Injectable()
export class AuthService {
  // ... pola signerów bez zmian

  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => ApiKeysService))
    private readonly apiKeys: ApiKeysService,
    private readonly config: ConfigService,
  ) {
    const key = this.requireJwtSecret();
    // ... JwtSigner / JwtVerifier jak dziś
  }

  async register(email: string, password: string): Promise<AuthUser> {
    if (process.env.NODE_ENV !== "production") {
      throw new NotFoundException();
    }
    // ... reszta bez zmian
  }

  private requireJwtSecret(): string {
    const secret = this.config.get<string>("JWT_SECRET");
    if (!secret || secret.length < 32) {
      throw new Error("JWT_SECRET is not set or is less than 32 characters");
    }
    return secret;
  }

  private setAuthCookies(res: Response, userId: string): void {
    const access = this.accessSigner.sign({ sub: userId, typ: "access" });
    const refresh = this.refreshSigner.sign({ sub: userId, typ: "refresh" });
    const secure = this.config.get<string>("COOKIE_SECURE") === "true";
    // ... cookie options jak dziś
  }
}
```

Usunąć wolną funkcję `jwtSecret()` na poziomie pliku. Spec: `new AuthService(prisma, noopApiKeys, mockConfig({ JWT_SECRET: JWT_FOR_UNIT, COOKIE_SECURE: "false" }))`.

#### Refaktor — `google-login.service.ts`

**Teraz:** `constructor(prisma)`; `signGoogleLoginOAuthState()` / `verify…(state)`; Google env przez `process.env[ENV_*]`; `NODE_ENV` przez `process.env`.

**Zamień na (fragmenty):**

```typescript
constructor(
  private readonly prisma: PrismaService,
  private readonly config: ConfigService,
) {}

requireProduction(): void {
  if (process.env.NODE_ENV !== "production") {
    throw new NotFoundException();
  }
}

createStart(): GoogleLoginStart {
  this.requireProduction();
  this.requireEncryptionKey();
  const client = this.requireOAuthClient();
  const state = signGoogleLoginOAuthState(this.requireJwtSecret());
  // ... generateAuthUrl bez zmian
}

// w completeCallback:
verifyGoogleLoginOAuthState(state, this.requireJwtSecret());

private requireJwtSecret(): string {
  const secret = this.config.get<string>("JWT_SECRET");
  if (!secret) {
    throw new Error("JWT_SECRET is not set");
  }
  return secret;
}

private requireEncryptionKey(): void {
  const rawKey = this.config.get<string>(ENV_GOOGLE_TOKEN_ENCRYPTION_KEY);
  // te same throw ServiceUnavailableException co dziś
}

private requireOAuthClient(): OAuth2Client {
  const clientId = this.config.get<string>(ENV_GOOGLE_CLIENT_ID);
  const clientSecret = this.config.get<string>(ENV_GOOGLE_CLIENT_SECRET);
  const redirectUri = this.config.get<string>(ENV_GOOGLE_LOGIN_REDIRECT_URI);
  // te same 503 co dziś
}

// verifyIdToken audience:
const clientId = this.config.get<string>(ENV_GOOGLE_CLIENT_ID);
```

Spec: `new GoogleLoginService(prisma, mockConfig({…}))`; `signGoogleLoginOAuthState(jwtFromMap)` przy ręcznym state. `NODE_ENV` nadal z `process.env` w testach gate’a.

#### Refaktor — `sheets-oauth.service.ts`

Analogicznie: wstrzyknąć `ConfigService`; `signSheetsOAuthState(userId, this.requireJwtSecret())`; `verifySheetsOAuthState(state, this.requireJwtSecret())`; env Google / encryption z `this.config.get`.

#### Refaktor — `sheets-oauth.controller.ts`

**Teraz:**

```typescript
constructor(private readonly oauth: SheetsOauthService) {}
// secure: process.env.COOKIE_SECURE === "true",
```

**Zamień na:**

```typescript
constructor(
  private readonly oauth: SheetsOauthService,
  private readonly config: ConfigService,
) {}
// secure: this.config.get<string>("COOKIE_SECURE") === "true",
```

#### Refaktor — `queue.service.ts`

**Teraz:**

```typescript
constructor() {
  this.useMemory = process.env.QUEUE_DRIVER === "memory";
}
// onModuleInit: process.env.DATABASE_URL
```

**Zamień na:**

```typescript
constructor(private readonly config: ConfigService) {
  this.useMemory = this.config.get<string>("QUEUE_DRIVER") === "memory";
}

async onModuleInit(): Promise<void> {
  if (this.useMemory) {
    this.logger.warn("QUEUE_DRIVER=memory — jobs stay in-process");
    return;
  }
  const connectionString = this.config.get<string>("DATABASE_URL");
  if (!connectionString) {
    throw new Error("DATABASE_URL is required for pg-boss");
  }
  // ... reszta bez zmian
}
```

Spec: `new QueueService(mockConfig({ QUEUE_DRIVER: "memory" }))` / `{ QUEUE_DRIVER: "pg-boss" }` — **bez** polegania na mutacji `process.env.QUEUE_DRIVER` po konstrukcji.

#### Integracja Google login

```typescript
const state = signGoogleLoginOAuthState(process.env.JWT_SECRET as string);
```

(env i tak ustawione przed `ConfigModule` w tym pliku).

**DoD kroku:**

- W plikach listy major: brak ad-hoc `process.env` dla zmiennych z walidacji (poza `NODE_ENV`).
- Unity / integracja Google: zielone po dostosowaniu mocków i argumentów `jwtSecret`.
- Nest DI: `ConfigModule` globalny — bez zmian w `AuthModule` / `QueueModule` (ConfigService dostępny).

---

### KROK 4 — Worker: `sheets-adapter.factory` + `useFactory` / `inject` (major 28.4)

**Status:** `WYKONANY`

**Cel:** Wybór adaptera z wartości ConfigService w `useFactory`; free function bez `process.env.SHEETS_ADAPTER`. Odniesienie: major 28.4; F-14. `SHEETS_ADAPTER` już w `WorkerEnv` — bez zmiany walidacji workera.

**Artefakty:**

- Zmiana: `apps/worker/src/sheets/sheets-adapter.factory.ts`
- Zmiana: `apps/worker/src/app.module.ts`
- Zmiana: `apps/worker/src/sheets/sheets-adapter.factory.spec.ts`

**Biblioteki / API:** Nest `inject: [ConfigService]` + `useFactory` (Context7: ten sam wzorzec co `registerAsync` / factory providers).

#### Refaktor — `sheets-adapter.factory.ts`

**Teraz:**

```typescript
export function createSheetsAdapter(): SheetsPort {
  const mode = (process.env.SHEETS_ADAPTER ?? "mock").toLowerCase();
  // ...
}
```

**Zamień na:**

```typescript
import { Logger } from "@nestjs/common";
import type { SheetsPort } from "@time-tracking/shared";
import { GoogleSheetsAdapter } from "./google-sheets.adapter";
import { MockSheetsAdapter } from "./mock-sheets.adapter";

const logger = new Logger("SheetsAdapterFactory");

/** `sheetsAdapter` z ConfigService w useFactory — nie z process.env. */
export function createSheetsAdapter(
  sheetsAdapter?: string,
): SheetsPort {
  const mode = (sheetsAdapter ?? "mock").toLowerCase();
  if (mode === "google") {
    logger.log("Using GoogleSheetsAdapter");
    logger.log(
      "GoogleSheetsAdapter ready — refresh tokens resolved per job owner from DB",
    );
    return new GoogleSheetsAdapter();
  }
  if (mode !== "mock") {
    throw new Error(`Invalid SHEETS_ADAPTER=${mode}; expected mock|google`);
  }
  logger.log("Using MockSheetsAdapter");
  return new MockSheetsAdapter();
}
```

#### Refaktor — `app.module.ts` (provider)

**Teraz:**

```typescript
{
  provide: SHEETS_PORT,
  useFactory: createSheetsAdapter,
},
```

**Zamień na:**

```typescript
import { ConfigService } from "@nestjs/config";
// ...
{
  provide: SHEETS_PORT,
  inject: [ConfigService],
  useFactory: (config: ConfigService) =>
    createSheetsAdapter(config.get<string>("SHEETS_ADAPTER")),
},
```

#### Refaktor — `sheets-adapter.factory.spec.ts`

Wywołania z jawnym argumentem: `createSheetsAdapter(undefined)` / `"mock"` / `"google"` / `"potato"`. Usunąć mutacje `process.env.SHEETS_ADAPTER` w tym specu.

**DoD kroku:**

- Factory / provider bez ad-hoc `process.env.SHEETS_ADAPTER`.
- `inject: [ConfigService]` w `AppModule`.
- Spec factory zielony.

---

### KROK 5 — Wyjątki zakresu / review (major 28.5)

**Status:** `WYKONANY`

**Cel:** Potwierdzić świadome wyjątki; brak driftu poza listę plików fazy. Odniesienie: major 28.5; F-14 poza-zakres.

**Artefakty:** brak nowych plików — checklista review (grep).

**Checklist (obserwowalna):**

1. W objętych plikach KROK 2–4: brak `process.env.` poza `NODE_ENV` w `auth.service` / `google-login.service`.
2. `packages/shared/src/crypto/google-refresh-token.ts` — **nietknięty** (default env przy braku argumentu).
3. `apps/worker/src/sheets/resolve-owner-refresh-token.ts` — **nietknięty** (`process.env.SHEETS_ADAPTER` nadal OK poza Fazą 28).
4. Poza listą (świadomy drift, nie naprawiać w tej fazie): m.in. `auth.controller` (`COOKIE_SECURE`), `main.ts` (`PORT`), `logging/pino-logger.ts`, `boss.service.ts`, `google-sheets.adapter.ts`.
5. Kompilacja / unity objętych pakietów: `pnpm --filter api test` (lub równoważny skrypt repo) dla zmienionych speców; worker: spec factory.

**DoD kroku:**

- Checklist spełniona; shared crypto i resolve-owner bez diffu.
- Brak „przy okazji” rozszerzenia listy plików.

---

#### Propozycja commit message

```text
refactor(config): read runtime env via ConfigService in api and worker

Keep NODE_ENV gates on process.env; pass JWT secret into OAuth state helpers;
register Sheets adapter factory with ConfigService inject.
```

---

## Weryfikacja wycinka

| Kryterium | Jak sprawdzić |
|-----------|----------------|
| `QUEUE_DRIVER` w `ApiEnv` + `.env.example` | Pole + komentarz w przykładzie |
| Objęte serwisy/kontrolery / factory | ConfigService lub parametr z useFactory; grep `process.env` tylko `NODE_ENV` w gate’ach |
| OAuth helpers pure | Brak `process.env` w obu plikach state; unity z jawnym sekretem |
| Shared crypto / poza listą | `git diff` bez tych ścieżek (poza checklistą „nietknięte”) |
| Zgodność docs/SPEC | F-14, F-10, `architektura.md`, `deployment.md` |
| Regresja semantyki | Te same wartości env → memory/pg-boss, mock/google, cookies, OAuth |

---

## Ślad do major (informacyjnie, po implementacji)

| Pozycja | Po implementacji |
|---------|------------------|
| Faza 28 | `WYKONANY` |
| Krok 28.1 | `WYKONANY` |
| Krok 28.2 | `WYKONANY` |
| Krok 28.3 | `WYKONANY` |
| Krok 28.4 | `WYKONANY` |
| Krok 28.5 | `WYKONANY` |

Edycja statusów major — **poza** tą sesją / skill feature planu.
