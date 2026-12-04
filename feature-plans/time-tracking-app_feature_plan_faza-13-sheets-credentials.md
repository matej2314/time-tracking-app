# Time Tracking App — feature plan: Faza 13 credentials Sheets

**Kotwica major:** Faza 13 — Credentials Sheets: `User.googleRefreshToken` zamiast `.env.google` (kroki 13.1–13.3)  
**Źródła:** `docs/auth_security.md`, `docs/data_flow.md`, `docs/sheets_integracja.md`, `docs/deployment.md`, `docs/testy.md`; `spec/SPEC-BEZPIECZENSTWO.md`, `SPEC-PERSISTENCE.md`, `SPEC-SHEETS.md`, `SPEC-TESTY.md`, `SPEC-GRANICE.md`; major `time-tracking-app_major_plan.md`  
**Plik:** `feature-plans/time-tracking-app_feature_plan_faza-13-sheets-credentials.md`  
**Statusy kroków:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

**Uwaga wejścia:** Faza 9 major ma status `ODŁOŻONA` — świadoma decyzja zleceniodawcy; ten wycinek **nie** zależy od mutacji Tracking / sync wierszy Sheets. Bramka ścieżki wstecz pominięta wyłącznie dla Fazy 9 w tej sesji.

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Cała Faza 13 major: kolumna + szyfrowanie → OAuth zapis na User → worker resolve właściciela bez `.env.google` |
| Poza zakresem | Faza 9 (`updateSessionRow` / `deleteSessionRow`), Google login UI, migracja/import tokena z `.env.google`, izolacja API key per user, MFA / RBAC |
| Pass rozwojowy | 13.1 → 13.2 → 13.3. **Brak przesunięć** między fazami major. W FAZIE 3: port/adapter przed handlerami; `userId` w payload delete przed handlerem delete |
| Biblioteki | Node.js `crypto` (`createCipheriv` / `createDecipheriv` `aes-256-gcm`, `getAuthTag` / `setAuthTag` — Context7 `/nodejs/node`); Prisma 6 nullable `String`; istniejący `google-auth-library` / `googleapis`; Nest `AuthGuard` + `PrismaService` |

---

## Założenia

- Normy: `SPEC-BEZPIECZENSTWO` F-4, F-6; `SPEC-PERSISTENCE` F-9; `SPEC-SHEETS` F-2, F-9; docs `auth_security` / `sheets_integracja` / `data_flow` §7.
- Stan wyjściowy: OAuth start za `AuthGuard`; callback upsertuje `GOOGLE_REFRESH_TOKEN` do root `.env.google`; worker `readGoogleRefreshToken()` + fallback `process.env.GOOGLE_REFRESH_TOKEN`; compose/Docker volume / entrypoint pod plik OAuth.
- SoT po wycinku: wyłącznie `User.googleRefreshToken` (ciphertext). App secrets (`GOOGLE_CLIENT_ID` / `SECRET` / `REDIRECT_URI`) nadal w `.env`. **Brak** migracji tokena z pliku — wymagany ponowny OAuth.
- Klucz: `GOOGLE_TOKEN_ENCRYPTION_KEY` = **32 bajty w base64** (`openssl rand -base64 32`). Algorytm: AES-256-GCM; IV 12 B; authTag 16 B; zapis DB = `base64url(iv ‖ authTag ‖ ciphertext)`.
- Helper crypto w `@time-tracking/shared/crypto` (subpath) — **bez** re-exportu z głównego barrelu (frontend importuje `@time-tracking/shared`).
- OAuth state: podpis HMAC-SHA256 na `JWT_SECRET` (payload: nonce + `userId`); wartość state = cookie CSRF. Callback **bez** `AuthGuard` (consent może trwać dłużej niż TTL access 15m); `userId` z zweryfikowanego state.
- `SheetsPort`: opcjonalny drugi argument `SheetsGoogleAuth` (`{ refreshToken: string }`). Mock ignoruje; Google **wymaga**. Zakaz odczytu refresh z env / pliku.
- Delete Sheet: API kasuje wiersz DB **przed** jobem → `SheetsDeleteJobPayload.userId` obowiązkowe (wzięte z `sheet.userId` przed delete).
- Typy: bez `any`; `UserId` brandowane na granicach auth; payload jobów jak dziś `string` UUID (zgodnie z istniejącym kontraktem shared).
- Testy: unit shared crypto + OAuth service + adapter/handlery; bez obowiązkowego żywego Google w CI.

---

## FAZA 1 — Persistence + szyfrowanie

Mapowanie: major 13.1.

### KROK 1 — Kolumna `User.googleRefreshToken` + env name

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Schemat w `packages/db` ma nullable ciphertext ≠ `passwordHash`; nazwa klucza w `.env.example` (`SPEC-PERSISTENCE` F-9, `SPEC-BEZPIECZENSTWO` F-4, major 13.1).

**Artefakty:**

- Zmiana: `packages/db/prisma/schema.prisma`
- Nowe: `packages/db/prisma/migrations/20261204160000_user_google_refresh_token/migration.sql`
- Zmiana: `.env.example`

**Implementacja**

#### `schema.prisma` — model `User`

```prisma
// teraz
model User {
  id           String     @id @default(uuid()) @db.Uuid
  login        String     @unique
  passwordHash String
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt
  employers    Employer[]
  projects     Project[]
  trackings    Tracking[]
  sheets       Sheet[]
}

// zamień na
model User {
  id                 String     @id @default(uuid()) @db.Uuid
  login              String     @unique
  passwordHash       String
  googleRefreshToken String?
  createdAt          DateTime   @default(now())
  updatedAt          DateTime   @updatedAt
  employers          Employer[]
  projects           Project[]
  trackings          Tracking[]
  sheets             Sheet[]
}
```

#### `migration.sql` (nowy)

```sql
-- AlterTable
ALTER TABLE "User" ADD COLUMN "googleRefreshToken" TEXT;
```

#### `.env.example`

```bash
# teraz (fragment Sheets)
# Sheets: static secrets (Vault → .env in deploy). Refresh token → .env.google (see .env.google.example).
# REDIRECT_URI = public BFF URL (Google Console Authorized redirect URIs) — not Nest host/port.
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=http://localhost:3000/api/integrations/sheets/callback
SHEETS_ADAPTER=mock

# zamień na
# Sheets: app OAuth secrets in .env. Refresh token SoT = User.googleRefreshToken (encrypted).
# GOOGLE_TOKEN_ENCRYPTION_KEY: 32 raw bytes, base64 (openssl rand -base64 32).
# REDIRECT_URI = public BFF URL (Google Console Authorized redirect URIs) — not Nest host/port.
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=http://localhost:3000/api/integrations/sheets/callback
GOOGLE_TOKEN_ENCRYPTION_KEY=
SHEETS_ADAPTER=mock
```

**Biblioteki / API:** Prisma migrate SQL — jak poprzednie migracje w `packages/db/prisma/migrations/`.

**Testy:** brak osobnego testu migracji; generacja klienta Prisma w DoD.

**DoD kroku:**

- `schema.prisma` zawiera `googleRefreshToken String?`.
- Migracja dodaje kolumnę `TEXT` nullable.
- `.env.example` ma `GOOGLE_TOKEN_ENCRYPTION_KEY=` i nie wskazuje `.env.google` jako SoT refresh.

---

### KROK 2 — Helper encrypt/decrypt + testy

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Wspólna deszyfracja dla api (zapis) i workera (odczyt); ciphertext round-trip; brak logowania wartości (`SPEC-BEZPIECZENSTWO` F-4/F-6).

**Artefakty:**

- Nowe: `packages/shared/src/crypto/google-refresh-token.ts`
- Nowe: `packages/shared/src/crypto/google-refresh-token.spec.ts`
- Nowe: `packages/shared/src/crypto/index.ts`
- Zmiana: `packages/shared/package.json` (exports subpath `./crypto`)
- Zmiana: `packages/shared/src/shared_package_exports_resolvable.spec.ts` (opcjonalnie: assert subpath nie jest w barrelu — albo osobny test importu `../crypto`)

**Implementacja**

#### `packages/shared/src/crypto/google-refresh-token.ts` (nowy, kompletny)

```typescript
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";

const ALGORITHM = "aes-256-gcm" as const;
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;
const KEY_LENGTH = 32;

export const ENV_GOOGLE_TOKEN_ENCRYPTION_KEY =
  "GOOGLE_TOKEN_ENCRYPTION_KEY" as const;

function resolveEncryptionKey(
  rawKey: string | undefined = process.env[ENV_GOOGLE_TOKEN_ENCRYPTION_KEY],
): Buffer {
  if (!rawKey) {
    throw new Error(`${ENV_GOOGLE_TOKEN_ENCRYPTION_KEY} is not set`);
  }
  const key = Buffer.from(rawKey, "base64");
  if (key.length !== KEY_LENGTH) {
    throw new Error(
      `${ENV_GOOGLE_TOKEN_ENCRYPTION_KEY} must decode to ${KEY_LENGTH} bytes (base64)`,
    );
  }
  return key;
}

/** Encrypt plaintext refresh token → DB ciphertext (base64url). */
export function encryptGoogleRefreshToken(
  plaintext: string,
  rawKey?: string,
): string {
  if (plaintext.length === 0) {
    throw new Error("refresh token plaintext must be non-empty");
  }
  const key = resolveEncryptionKey(rawKey);
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, encrypted]).toString("base64url");
}

/** Decrypt DB ciphertext → plaintext refresh token. */
export function decryptGoogleRefreshToken(
  ciphertext: string,
  rawKey?: string,
): string {
  if (ciphertext.length === 0) {
    throw new Error("refresh token ciphertext must be non-empty");
  }
  const key = resolveEncryptionKey(rawKey);
  const buf = Buffer.from(ciphertext, "base64url");
  if (buf.length <= IV_LENGTH + AUTH_TAG_LENGTH) {
    throw new Error("refresh token ciphertext is truncated");
  }
  const iv = buf.subarray(0, IV_LENGTH);
  const authTag = buf.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
  const encrypted = buf.subarray(IV_LENGTH + AUTH_TAG_LENGTH);
  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]).toString("utf8");
}
```

#### `packages/shared/src/crypto/index.ts` (nowy)

```typescript
export {
  ENV_GOOGLE_TOKEN_ENCRYPTION_KEY,
  decryptGoogleRefreshToken,
  encryptGoogleRefreshToken,
} from "./google-refresh-token";
```

#### `packages/shared/package.json` — exports

```json
// teraz
"exports": {
  ".": {
    "types": "./dist/index.d.ts",
    "default": "./dist/index.js"
  }
}

// zamień na
"exports": {
  ".": {
    "types": "./dist/index.d.ts",
    "default": "./dist/index.js"
  },
  "./crypto": {
    "types": "./dist/crypto/index.d.ts",
    "default": "./dist/crypto/index.js"
  }
}
```

**Uwaga:** **nie** dodawaj `export … from "./crypto"` w `packages/shared/src/index.ts`.

#### `google-refresh-token.spec.ts` (nowy, szkic pełny)

```typescript
import {
  decryptGoogleRefreshToken,
  encryptGoogleRefreshToken,
} from "./google-refresh-token";

const KEY = Buffer.alloc(32, 7).toString("base64");

describe("google_refresh_token_crypto", () => {
  it("round-trips plaintext", () => {
    const plain = "refresh-token-value";
    const cipher = encryptGoogleRefreshToken(plain, KEY);
    expect(cipher).not.toContain(plain);
    expect(decryptGoogleRefreshToken(cipher, KEY)).toBe(plain);
  });

  it("rejects wrong key", () => {
    const cipher = encryptGoogleRefreshToken("x", KEY);
    const other = Buffer.alloc(32, 9).toString("base64");
    expect(() => decryptGoogleRefreshToken(cipher, other)).toThrow();
  });

  it("rejects missing key", () => {
    const prev = process.env.GOOGLE_TOKEN_ENCRYPTION_KEY;
    delete process.env.GOOGLE_TOKEN_ENCRYPTION_KEY;
    try {
      expect(() => encryptGoogleRefreshToken("x")).toThrow(
        /GOOGLE_TOKEN_ENCRYPTION_KEY/,
      );
    } finally {
      if (prev === undefined) {
        delete process.env.GOOGLE_TOKEN_ENCRYPTION_KEY;
      } else {
        process.env.GOOGLE_TOKEN_ENCRYPTION_KEY = prev;
      }
    }
  });
});
```

**Biblioteki / API:** Node `crypto` AES-GCM (Context7 `/nodejs/node`: `createCipheriv` / `getAuthTag` / `setAuthTag` przed `final` przy GCM).

**DoD kroku:**

- `pnpm --filter @time-tracking/shared test` przechodzi (crypto + istniejące).
- Import `@time-tracking/shared/crypto` resolvuje się; główny barrel **bez** `node:crypto`.

---

#### Propozycja commit message

```text
feat(db): add encrypted User.googleRefreshToken and shared AES-GCM helpers

Sheets refresh tokens move to per-user ciphertext; encryption key is env-only.
```

---

## FAZA 2 — OAuth callback → zapis na User

Mapowanie: major 13.2.

### KROK 1 — Podpisany state + zapis ciphertext na User

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Po udanym OAuth zaszyfrowany refresh trafia do `User.googleRefreshToken` właściciela z state; bez upsertu pliku (`docs/data_flow.md` §7, major 13.2).

**Artefakty:**

- Zmiana: `apps/api/src/integrations/sheets/sheets-oauth.constants.ts`
- Nowe: `apps/api/src/integrations/sheets/oauth-state.ts`
- Nowe: `apps/api/src/integrations/sheets/oauth-state.spec.ts`
- Zmiana: `apps/api/src/integrations/sheets/sheets-oauth.service.ts`
- Zmiana: `apps/api/src/integrations/sheets/sheets-oauth.controller.ts`
- Zmiana: `apps/api/src/integrations/sheets/sheets-oauth.service.spec.ts`
- Zmiana: `apps/api/src/config/env.validation.ts` (opcjonalne pole `GOOGLE_TOKEN_ENCRYPTION_KEY`)

**Implementacja**

#### `sheets-oauth.constants.ts`

```typescript
// teraz
export const ENV_GOOGLE_REFRESH_TOKEN = "GOOGLE_REFRESH_TOKEN" as const;

/** Runtime OAuth refresh token file — not Vault `.env`. */
export const GOOGLE_ENV_FILENAME = ".env.google" as const;

// zamień na — usuń ENV_GOOGLE_REFRESH_TOKEN i GOOGLE_ENV_FILENAME;
// zostaw SCOPES, CLIENT_*, REDIRECT, SHEETS_OAUTH_STATE_COOKIE
```

#### `oauth-state.ts` (nowy, kompletny)

```typescript
import {
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

export type OAuthStatePayload = {
  n: string;
  u: string;
};

function requireJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set");
  }
  return secret;
}

export function signSheetsOAuthState(userId: string): string {
  const payload: OAuthStatePayload = {
    n: randomBytes(16).toString("hex"),
    u: userId,
  };
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const sig = createHmac("sha256", requireJwtSecret())
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

export function verifySheetsOAuthState(state: string): OAuthStatePayload {
  const dot = state.indexOf(".");
  if (dot <= 0 || dot === state.length - 1) {
    throw new Error("Invalid OAuth state format");
  }
  const body = state.slice(0, dot);
  const sig = state.slice(dot + 1);
  const expected = createHmac("sha256", requireJwtSecret())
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
    (parsed as OAuthStatePayload).u.length === 0
  ) {
    throw new Error("Invalid OAuth state payload");
  }
  return parsed as OAuthStatePayload;
}
```

#### `sheets-oauth.service.ts` — `teraz → zamień na` (kluczowe fragmenty)

```typescript
// teraz — imports i completeCallback zapisują .env.google
import { upsertGoogleRefreshToken } from "./upsert-google-env";
// createStart(): state = randomBytes…
// completeCallback: upsertGoogleRefreshToken(refresh); process.env[ENV_GOOGLE_REFRESH_TOKEN] = refresh;

// zamień na
import { Injectable, Logger, ServiceUnavailableException, UnauthorizedException } from "@nestjs/common";
import { OAuth2Client } from "google-auth-library";
import {
  encryptGoogleRefreshToken,
} from "@time-tracking/shared/crypto";
import { PrismaService } from "../../prisma/prisma.service";
import {
  ENV_GOOGLE_CLIENT_ID,
  ENV_GOOGLE_CLIENT_SECRET,
  ENV_GOOGLE_REDIRECT_URI,
  GOOGLE_SHEETS_SCOPES,
} from "./sheets-oauth.constants";
import { signSheetsOAuthState, verifySheetsOAuthState } from "./oauth-state";

export type SheetsOauthStart = {
  authUrl: string;
  state: string;
};

@Injectable()
export class SheetsOauthService {
  private readonly logger = new Logger(SheetsOauthService.name);

  constructor(private readonly prisma: PrismaService) {}

  createStart(userId: string): SheetsOauthStart {
    const client = this.requireOAuthClient();
    const state = signSheetsOAuthState(userId);
    const authUrl = client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: [...GOOGLE_SHEETS_SCOPES],
      state,
    });
    return { authUrl, state };
  }

  async completeCallback(
    code: string,
    state: string,
    expectedState: string | undefined,
  ): Promise<void> {
    if (!expectedState || state !== expectedState) {
      throw new UnauthorizedException("Invalid OAuth state");
    }
    if (!code) {
      throw new UnauthorizedException("Missing OAuth code");
    }

    let userId: string;
    try {
      userId = verifySheetsOAuthState(state).u;
    } catch {
      throw new UnauthorizedException("Invalid OAuth state");
    }

    const client = this.requireOAuthClient();
    const { tokens } = await client.getToken(code);
    const refresh = tokens.refresh_token;
    if (!refresh) {
      throw new ServiceUnavailableException(
        "Google did not return a refresh_token; revoke app access and retry with prompt=consent",
      );
    }

    const ciphertext = encryptGoogleRefreshToken(refresh);
    await this.prisma.user.update({
      where: { id: userId },
      data: { googleRefreshToken: ciphertext },
    });

    this.logger.log(`Sheets OAuth linked for userId=${userId}`);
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

#### `sheets-oauth.controller.ts` — start z `user.id`

```typescript
// teraz
@Get("start")
@UseGuards(AuthGuard)
start(@Res() res: Response): void {
  const { authUrl, state } = this.oauth.createStart();
  // cookie + redirect
}

// zamień na
import type { AuthedRequest } from "../../auth/auth.guard";

@Get("start")
@UseGuards(AuthGuard)
start(@Req() req: AuthedRequest, @Res() res: Response): void {
  const user = req.user;
  if (!user) {
    throw new UnauthorizedException("Authentication required");
  }
  const { authUrl, state } = this.oauth.createStart(user.id);
  res.cookie(SHEETS_OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.COOKIE_SECURE === "true",
    maxAge: 10 * 60 * 1000,
  });
  res.redirect(302, authUrl);
}
```

Callback bez zmian w sygnaturze HTTP — nadal czyści cookie state po `completeCallback`.

#### `env.validation.ts` (api) — dodaj opcjonalne pole

```typescript
  @IsOptional()
  @IsString()
  GOOGLE_TOKEN_ENCRYPTION_KEY?: string;
```

**Testy:**

- `oauth-state.spec.ts`: sign → verify zwraca to samo `u`; zła sygnatura → throw.
- `sheets-oauth.service.spec.ts`: mock Prisma + mock `getToken`; sukces zapisuje ciphertext (nie plaintext); zły state → `UnauthorizedException`; brak wywołań fs / `.env.google`.

**DoD kroku:**

- Start wymaga sesji; state niesie `userId`.
- Callback zapisuje wyłącznie zaszyfrowaną wartość w DB dla tego `userId`.
- Log sukcesu bez wartości tokena.

---

### KROK 2 — Usunięcie SoT `.env.google` (api + infra)

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** `.env.google` nie jest SoT runtime; brak upsertu i zbędnego entrypointu/volume (`SPEC-BEZPIECZENSTWO` F-4, major 13.2 DoD).

**Artefakty:**

- Usuń: `apps/api/src/integrations/sheets/upsert-google-env.ts`
- Usuń: `apps/api/src/integrations/sheets/upsert-google-env.spec.ts`
- Usuń: `.env.google.example`
- Usuń: `scripts/ensure-env-google.sh`
- Zmiana: `apps/api/src/config/root-env-paths.ts` (+ mirror worker)
- Zmiana: `apps/api/Dockerfile`, `apps/api/Dockerfile.dev`, `apps/worker/Dockerfile`, `apps/worker/Dockerfile.dev` — bez `ENTRYPOINT ensure-env-google`
- Zmiana: `docker-compose.dev.yml` — bez mountu `./.env.google`
- Zmiana: `docker-compose.yml` — bez volume `sheets_oauth` na api/worker (i definicji volume, jeśli nieużywany)
- Zmiana: `.gitignore` — usuń wyjątek `!.env.google.example` jeśli obecny

**Implementacja**

#### `root-env-paths.ts` (api i worker — ten sam kształt)

```typescript
// teraz
return [join(root, ".env"), join(root, ".env.google")];

// zamień na
return [join(root, ".env")];
```

#### Dockerfiles — usuń COPY/chmod/ENTRYPOINT `ensure-env-google.sh`; domyślny CMD bez wrappera (jak po usunięciu ENTRYPOINT).

#### Compose

- `docker-compose.dev.yml`: usuń linie `- ./.env.google:/app/.env.google` z api i worker.
- `docker-compose.yml`: usuń `volumes: - sheets_oauth:/app/oauth` z api/worker oraz `sheets_oauth:` z top-level `volumes`, jeśli nic innego go nie używa.
- Dodaj `GOOGLE_TOKEN_ENCRYPTION_KEY: ${GOOGLE_TOKEN_ENCRYPTION_KEY}` do `environment` api i worker (prod compose), obok innych sekretów Sheets.

**Testy:** usunięcie `upsert-google-env.spec.ts`; grepy w CI/unit nie importują usuniętych modułów.

**DoD kroku:**

- Brak plików upsert / `.env.google.example` / `ensure-env-google.sh`.
- Nest ładuje tylko `.env`.
- Compose nie montuje `.env.google` / `sheets_oauth` jako SoT refresh.

---

#### Propozycja commit message

```text
feat(sheets-oauth): store encrypted refresh token on User after OAuth

Drop .env.google as runtime source of truth; bind callback to signed user state.
```

---

## FAZA 3 — Worker: właściciel + odczyt tokena

Mapowanie: major 13.3.

### KROK 1 — `SheetsPort` / adapter: credential per wywołanie

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Adapter Google używa wyłącznie przekazanego refresh tokena właściciela; zero fallbacku env/plik (`SPEC-SHEETS` F-2, F-9).

**Artefakty:**

- Zmiana: `packages/shared/src/sheets/index.ts`
- Zmiana: `packages/shared/src/index.ts` (re-export typu `SheetsGoogleAuth` jeśli eksportujecie typy sheets)
- Zmiana: `apps/worker/src/sheets/google-sheets.adapter.ts`
- Zmiana: `apps/worker/src/sheets/mock-sheets.adapter.ts`
- Zmiana: `apps/worker/src/sheets/google-sheets.adapter.spec.ts`
- Zmiana: `apps/worker/src/sheets/sheets-adapter.factory.ts`
- Zmiana: `apps/worker/src/config/env.validation.ts` (+ spec)

**Implementacja**

#### `packages/shared/src/sheets/index.ts`

```typescript
// dodaj
export type SheetsGoogleAuth = {
  refreshToken: string;
};

export interface SheetsPort {
  appendSessionRow(
    input: AppendSessionRowInput,
    auth?: SheetsGoogleAuth,
  ): Promise<void>;
  createSpreadsheet(
    input: CreateSpreadsheetInput,
    auth?: SheetsGoogleAuth,
  ): Promise<CreateSpreadsheetResult>;
  deleteSpreadsheet(
    input: DeleteSpreadsheetInput,
    auth?: SheetsGoogleAuth,
  ): Promise<void>;
}
```

Re-export `SheetsGoogleAuth` z `packages/shared/src/index.ts` obok pozostałych typów sheets.

#### `google-sheets.adapter.ts` — `oauthClient` i metody

```typescript
// teraz
import { readGoogleRefreshToken } from "../config/read-google-refresh-token";
// oauthClient() czyta readGoogleRefreshToken() ?? process.env.GOOGLE_REFRESH_TOKEN

// zamień na — bez importu readGoogleRefreshToken
import type { SheetsGoogleAuth, SheetsPort, … } from "@time-tracking/shared";

async appendSessionRow(
  input: AppendSessionRowInput,
  auth?: SheetsGoogleAuth,
): Promise<void> {
  const sheets = this.sheetsClient(auth);
  // … bez zmian w values.append
}

async createSpreadsheet(
  input: CreateSpreadsheetInput,
  auth?: SheetsGoogleAuth,
): Promise<CreateSpreadsheetResult> {
  const sheets = this.sheetsClient(auth);
  // …
}

async deleteSpreadsheet(
  input: DeleteSpreadsheetInput,
  auth?: SheetsGoogleAuth,
): Promise<void> {
  const drive = this.driveClient(auth);
  // …
}

private oauthClient(auth: SheetsGoogleAuth | undefined) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = auth?.refreshToken;
  if (!clientId || !clientSecret || !refreshToken) {
    const missing = [
      !clientId ? "GOOGLE_CLIENT_ID" : null,
      !clientSecret ? "GOOGLE_CLIENT_SECRET" : null,
      !refreshToken ? "owner googleRefreshToken" : null,
    ].filter(Boolean);
    throw new Error(
      `SHEETS_ADAPTER=google missing credentials: ${missing.join(", ")}`,
    );
  }
  const client = new google.auth.OAuth2(clientId, clientSecret);
  client.setCredentials({ refresh_token: refreshToken });
  return client;
}

private sheetsClient(auth?: SheetsGoogleAuth) {
  return google.sheets({ version: "v4", auth: this.oauthClient(auth) });
}

private driveClient(auth?: SheetsGoogleAuth) {
  return google.drive({ version: "v3", auth: this.oauthClient(auth) });
}
```

#### `mock-sheets.adapter.ts`

Dodaj opcjonalny drugi parametr `auth?: SheetsGoogleAuth` do trzech metod — **ignoruj** `auth` (signature-only).

#### `sheets-adapter.factory.ts`

```typescript
// teraz
if (!process.env.GOOGLE_REFRESH_TOKEN) {
  logger.warn("GOOGLE_REFRESH_TOKEN not set at boot — … .env.google …");
}

// zamień na
logger.log(
  "GoogleSheetsAdapter ready — refresh tokens resolved per job owner from DB",
);
```

#### `env.validation.ts` (worker)

```typescript
// usuń GOOGLE_REFRESH_TOKEN z klasy WorkerEnv
// dodaj:
@IsOptional()
@IsString()
GOOGLE_TOKEN_ENCRYPTION_KEY?: string;

// przy SHEETS_ADAPTER=google wymagaj CLIENT_ID/SECRET jak dziś;
// GOOGLE_TOKEN_ENCRYPTION_KEY sprawdzane przy deszyfracji (call-time), nie obowiązkowe przy mock
```

**Testy adaptera:** wywołania z `auth: { refreshToken: "refresh" }`; expect `lastRefreshToken === "refresh"`; wywołanie bez auth → throw z `owner googleRefreshToken`; **bez** `process.env.GOOGLE_REFRESH_TOKEN` / `readGoogleRefreshToken`.

**DoD kroku:**

- Port przyjmuje auth; Google bez auth → błąd; mock przechodzi bez auth.

---

### KROK 2 — Handlery: resolve właściciela + deszyfracja

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Job używa wyłącznie tokena właściciela zasobu; brak credentiala = błąd operacji (`SPEC-SHEETS` F-9, major 13.3).

**Artefakty:**

- Nowe: `apps/worker/src/sheets/resolve-owner-refresh-token.ts`
- Nowe: `apps/worker/src/sheets/resolve-owner-refresh-token.spec.ts`
- Zmiana: `packages/shared/src/sheets/index.ts` — `SheetsDeleteJobPayload`
- Zmiana: `apps/api/src/queue/queue.service.ts` — `enqueueSheetsDelete`
- Zmiana: `apps/api/src/sheets/sheets.service.ts` — przekaż `userId`
- Zmiana: `apps/worker/src/sheets/create-spreadsheet.handler.ts`
- Zmiana: `apps/worker/src/sync/sync-row.handler.ts`
- Zmiana: `apps/worker/src/sheets/delete-spreadsheet.handler.ts`
- Zmiana: `apps/worker/src/boss/boss.service.ts` — log presence bez `GOOGLE_REFRESH_TOKEN`

**Implementacja**

#### `resolve-owner-refresh-token.ts` (nowy, kompletny)

```typescript
import { decryptGoogleRefreshToken } from "@time-tracking/shared/crypto";
import type { PrismaClient } from "@time-tracking/db";

export async function resolveOwnerRefreshToken(
  prisma: PrismaClient,
  userId: string,
): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { googleRefreshToken: true },
  });
  if (!user?.googleRefreshToken) {
    throw new Error(
      `Sheets credentials missing for userId=${userId} (googleRefreshToken)`,
    );
  }
  return decryptGoogleRefreshToken(user.googleRefreshToken);
}
```

#### `SheetsDeleteJobPayload`

```typescript
// teraz
export type SheetsDeleteJobPayload = {
  sheetId: string;
  spreadsheetId: string;
  projectId?: string;
};

// zamień na
export type SheetsDeleteJobPayload = {
  sheetId: string;
  spreadsheetId: string;
  userId: string;
  projectId?: string;
};
```

#### `sheets.service.ts` — `remove`

```typescript
await this.queue.enqueueSheetsDelete({
  sheetId: sheet.id,
  spreadsheetId: sheet.spreadsheetId,
  userId: sheet.userId,
  ...(projectId !== undefined ? { projectId } : {}),
});
```

#### Handlery (wzorzec)

```typescript
// create-spreadsheet.handler.ts — po załadowaniu project
const refreshToken = await resolveOwnerRefreshToken(
  this.prisma,
  project.userId,
);
const created = await this.sheets.createSpreadsheet(
  { projectId: asProjectId(project.id), projectName: project.name },
  { refreshToken },
);

// sync-row.handler.ts — tracking.userId
const refreshToken = await resolveOwnerRefreshToken(
  this.prisma,
  tracking.userId,
);
await this.sheets.appendSessionRow({ … }, { refreshToken });

// delete-spreadsheet.handler.ts — potrzebuje PrismaClient
constructor(
  private readonly prisma: PrismaClient,
  @Inject(SHEETS_PORT) private readonly sheets: SheetsPort,
) {}

async handle(payload: SheetsDeleteJobPayload): Promise<void> {
  const refreshToken = await resolveOwnerRefreshToken(
    this.prisma,
    payload.userId,
  );
  await this.sheets.deleteSpreadsheet(
    {
      spreadsheetId: payload.spreadsheetId,
      ...(payload.projectId !== undefined
        ? { projectId: asProjectId(payload.projectId) }
        : {}),
    },
    { refreshToken },
  );
}
```

Upewnij się, że `DeleteSpreadsheetHandler` jest zarejestrowany z `PrismaClient` (jak create/sync).

#### `boss.service.ts` — `logGoogleCredentialPresence`

```typescript
const flags = {
  GOOGLE_CLIENT_ID: Boolean(process.env.GOOGLE_CLIENT_ID),
  GOOGLE_CLIENT_SECRET: Boolean(process.env.GOOGLE_CLIENT_SECRET),
  GOOGLE_TOKEN_ENCRYPTION_KEY: Boolean(
    process.env.GOOGLE_TOKEN_ENCRYPTION_KEY,
  ),
};
// warn gdy brak CLIENT_* lub ENCRYPTION_KEY — bez wzmianki o .env.google / GOOGLE_REFRESH_TOKEN
```

**Testy:**

- `resolve-owner-refresh-token.spec.ts`: null token → throw; ciphertext + key → plaintext.
- Handlery (istniejące/unit): przy mock porcie przekazują `auth`; przy braku tokena w DB job kończy się błędem (nie cichy skip z cudzym tokenem).
- Api: enqueue delete zawiera `userId` (unit `sheets.service` jeśli istnieje / dopisz asercję).

**DoD kroku:**

- Create / sync / delete używają tokena właściciela.
- Brak `googleRefreshToken` → błąd joba.
- Payload delete niesie `userId`.

---

### KROK 3 — Cleanup `readGoogleRefreshToken` + regresja

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Usunąć dead code odczytu `.env.google`; grepy czyste (`SPEC-SHEETS` F-9).

**Artefakty:**

- Usuń: `apps/worker/src/config/read-google-refresh-token.ts`
- Usuń: `apps/worker/src/config/read-google-refresh-token.spec.ts`
- Usuń nieużywane: `apps/api/src/integrations/sheets/find-monorepo-root.ts` **tylko jeśli** po usunięciu upsert nic go nie importuje (worker ma własny `find-monorepo-root` dla root-env-paths — **zostaw** workerowy).
- Grep monorepo: brak `GOOGLE_REFRESH_TOKEN` jako SoT runtime (poza ewentualnymi komentarzami historycznymi w `feature-plans/wykonany` — **nie edytuj** starych planów).

**DoD kroku:**

- Brak `read-google-refresh-token*`.
- `pnpm` testy api + worker + shared w zakresie Sheets/OAuth przechodzą.
- Ręczny smoke (poza CI): OAuth → wartość w DB (ciphertext) → job create/sync przy `SHEETS_ADAPTER=google` z tokenem usera.

---

#### Propozycja commit message

```text
feat(worker): resolve Sheets credentials per resource owner

Google adapter takes per-call refresh tokens from User; remove .env.google readers.
```

---

## Weryfikacja wycinka

| Kryterium | Dowód |
|-----------|--------|
| Kolumna + semantyka ciphertext | migracja + crypto tests |
| OAuth → DB, nie plik | service spec + brak upsert |
| Worker bez cudzego/globalnego tokena | handler/adapter tests; throw przy null |
| `.env.google` nie SoT | usunięte pliki + compose/Docker |
| Zgodność docs/SPEC | F-4 BEZP, F-9 PERSIST/SHEETS |
| Poza zakresem | brak Fazy 9 port ops; brak Google login UI |

---

## Ślad do major (po implementacji — poza tą sesją)

| Pozycja major | Po implementacji |
|---------------|------------------|
| Faza 13 | `WYKONANY` |
| Krok 13.1 | `WYKONANY` |
| Krok 13.2 | `WYKONANY` |
| Krok 13.3 | `WYKONANY` |
| Faza 9 | pozostaje `ODŁOŻONA` (świadomie) |

Ten skill **nie** zmienia major ani nie uruchamia `/feature-implementation`.
