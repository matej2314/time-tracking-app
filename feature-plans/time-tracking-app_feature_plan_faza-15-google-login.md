# Time Tracking App — feature plan: Faza 15 Google login

**Kotwica major:** Faza 15 — Google login UI + sesja + conditional Sheets (kroki 15.1–15.5)  
**Źródła:** `docs/auth_security.md`, `docs/data_flow.md`, `docs/dokumentacja_komunikacji.md`, `docs/frontend_ux.md`, `docs/sheets_integracja.md`, `docs/deployment.md`; `spec/SPEC-BEZPIECZENSTWO.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-FRONTEND.md`, `SPEC-SHEETS.md`, `SPEC-PERSISTENCE.md`, `SPEC-TESTY.md`; `time-tracking-app_major_plan.md`  
**Świadome odłożenie:** Faza 9 major = `ODŁOŻONA` — potwierdzone przez użytkownika przed tym planem.

**Statusy kroków feature:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Pełna Faza 15 major |
| Plik | `feature-plans/time-tracking-app_feature_plan_faza-15-google-login.md` |
| Poza zakresem | Faza 9 (mutacje Tracking); żywy OAuth w CI; zmiana Connect Sheets redirect/scope; osobny Client ID; forced reset haseł |
| Pass rozwojowy | Major **15.2 → KROK 1** (nullable `passwordHash` przed callbackiem tworzącym User bez hasła). Reszta: 15.1 → 15.3 → 15.4 → 15.5. Kolejność `KROK` ≠ numeracja major. |
| Env / GCP | `GOOGLE_LOGIN_REDIRECT_URI` już w `.env.example` / środowiskach użytkownika; ten plan **nie** powtarza setupu GCP — tylko użycie w kodzie + compose. |

---

## Założenia (stack — odwołania, nie przepisywanie SPEC)

- Jeden `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`; dwa redirecty: Connect = `GOOGLE_REDIRECT_URI`, login = `GOOGLE_LOGIN_REDIRECT_URI` (`SPEC-BEZPIECZENSTWO` F-4 / F-9).
- Google login **tylko** `NODE_ENV=production` (jak register); sukces → te same cookies `tt_access` / `tt_refresh` co `POST /auth/login`.
- E-mail Google mapowany na `User.login` (unikalność); kolizja → logowanie istniejącego konta, bez drugiego rekordu.
- Google path: jeden consent identity + Sheets → ciphertext w `User.googleRefreshToken` (SoT z Fazy 13). Konta hasłowe: Connect `/integrations/sheets/*` bez regresji.
- Biblioteki: istniejące `google-auth-library` (`OAuth2Client.generateAuthUrl` / `getToken` / `verifyIdToken`), `@nestjs/authentication` (cookies JWT), Prisma, Next BFF `proxyOAuthGetToApi` — bez nowych zależności.
- Dokumentacja OAuth (Context7 / Google Identity): `access_type=offline`, `prompt=consent` dla refresh tokena; scope login = `openid` + `email` + dotychczasowe Sheets; `redirect_uri` musi 1:1 zgadzać się z listą w Cloud Console.

---

## FAZA 1 — Google login UI + sesja + conditional Sheets

### KROK 1 — Persistence: `passwordHash` nullable

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Model dopuszcza konta Google-only (`passwordHash = null`) zgodnie z major 15.2, `SPEC-PERSISTENCE` F-10, `SPEC-BEZPIECZENSTWO` F-9. Istniejące wiersze z hashem bez zmian.

**Artefakty:**

- Zmiana: `packages/db/prisma/schema.prisma`
- Nowy: `packages/db/prisma/migrations/20261207120000_user_password_hash_nullable/migration.sql` (timestamp dopasuj do chwili implementacji)

#### Refaktor — schema

Plik: `packages/db/prisma/schema.prisma` (model `User`).

**Teraz:**

```prisma
  passwordHash       String
```

**Zamień na:**

```prisma
  passwordHash       String?
```

#### Nowy plik — migracja

`packages/db/prisma/migrations/20261207120000_user_password_hash_nullable/migration.sql`:

```sql
-- AlterTable
ALTER TABLE "User" ALTER COLUMN "passwordHash" DROP NOT NULL;
```

Bez `DEFAULT`, bez backfillu: prod ma wyłącznie konta z hashem (dotychczasowy NOT NULL).

#### Biblioteki

Prisma migrate — jak w `docs/deployment.md` (`prisma migrate deploy` w jobie migrate).

#### Testy

- Po generate: typy Prisma `passwordHash: string | null`.
- Regresja unit: `auth.service.spec` login z hashem nadal przechodzi; dodaj case (w KROK 2/5): login hasłem przy `passwordHash: null` → 401.

#### DoD (krok)

- Schema + migracja: `passwordHash` nullable.
- `prisma migrate deploy` na czystej i na DB z istniejącymi userami nie kasuje hashów.
- Login hasłem dla seed / istniejących kont bez regresji kompilacji (typy dogonione w kolejnych krokach tam, gdzie create wymaga `string`).

---

### KROK 2 — Env + endpointy `/auth/google*` + cookies `tt_*`

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Production-only start/callback Google login ustawiają sesję UI jak major 15.1 / `SPEC-BEZPIECZENSTWO` F-1, F-9 / `SPEC-KOMUNIKACJA` F-1. Non-production → niedostępne (404 jak register).

**Artefakty:**

- Nowy: `apps/api/src/auth/google-login.constants.ts`
- Nowy: `apps/api/src/auth/google-login-oauth-state.ts`
- Nowy: `apps/api/src/auth/google-login-oauth-state.spec.ts`
- Nowy: `apps/api/src/auth/google-login.service.ts`
- Nowy: `apps/api/src/auth/google-login.service.spec.ts`
- Zmiana: `apps/api/src/auth/auth.service.ts` — publiczne `establishSession`
- Zmiana: `apps/api/src/auth/auth.controller.ts` — `GET google`, `GET google/callback`
- Zmiana: `apps/api/src/auth/auth.module.ts` — provider `GoogleLoginService`
- Zmiana: `apps/api/src/config/env.validation.ts` — opcjonalne `GOOGLE_LOGIN_REDIRECT_URI`
- Zmiana: `docker-compose.yml`, `docker-compose.dev.yml` — przekazanie `GOOGLE_LOGIN_REDIRECT_URI` do **api** (nie wymagane na workerze)
- Nowy: `apps/frontend/src/app/api/auth/google/route.ts`
- Nowy: `apps/frontend/src/app/api/auth/google/callback/route.ts`
- `.env.example` — **bez zmian treści** (klucz już jest); przy implementacji tylko potwierdź obecność

#### Nowy plik — stałe

`apps/api/src/auth/google-login.constants.ts`:

```typescript
import { GOOGLE_SHEETS_SCOPES } from "../integrations/sheets/sheets-oauth.constants";

export const GOOGLE_LOGIN_OAUTH_STATE_COOKIE =
  "tt_google_login_oauth_state" as const;

export const ENV_GOOGLE_LOGIN_REDIRECT_URI =
  "GOOGLE_LOGIN_REDIRECT_URI" as const;

/** Identity + Sheets — jeden consent na Google login path (SPEC-BEZPIECZENSTWO F-9). */
export const GOOGLE_LOGIN_SCOPES = [
  "openid",
  "email",
  ...GOOGLE_SHEETS_SCOPES,
] as const;

export const GOOGLE_LOGIN_CODE = {
  DENIED: "GOOGLE_LOGIN_DENIED",
  GOOGLE_ERROR: "GOOGLE_LOGIN_GOOGLE_ERROR",
  INVALID_STATE: "GOOGLE_LOGIN_INVALID_STATE",
  NO_EMAIL: "GOOGLE_LOGIN_NO_EMAIL",
  NO_REFRESH_TOKEN: "GOOGLE_LOGIN_NO_REFRESH_TOKEN",
  CONFIG: "GOOGLE_LOGIN_CONFIG",
} as const;

export type GoogleLoginCode =
  (typeof GOOGLE_LOGIN_CODE)[keyof typeof GOOGLE_LOGIN_CODE];
```

#### Nowy plik — state CSRF (bez `userId` — user jeszcze nieznany)

`apps/api/src/auth/google-login-oauth-state.ts`:

```typescript
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const GOOGLE_LOGIN_OAUTH_STATE_MAX_AGE_MS = 10 * 60 * 1000;

export type GoogleLoginOAuthStatePayload = {
  n: string;
  t: number;
};

function requireJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set");
  }
  return secret;
}

export function signGoogleLoginOAuthState(): string {
  const payload: GoogleLoginOAuthStatePayload = {
    n: randomBytes(16).toString("hex"),
    t: Date.now(),
  };
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const sig = createHmac("sha256", requireJwtSecret())
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

export function verifyGoogleLoginOAuthState(
  state: string,
): GoogleLoginOAuthStatePayload {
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

#### Nowy plik — serwis OAuth login (upsert User; zapis Sheets tokena = KROK 3 w tym samym `completeCallback`)

`apps/api/src/auth/google-login.service.ts`:

```typescript
import {
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { OAuth2Client } from "google-auth-library";
import {
  ENV_GOOGLE_TOKEN_ENCRYPTION_KEY,
  encryptGoogleRefreshToken,
} from "@time-tracking/shared/crypto";
import { asUserId } from "@time-tracking/shared";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthUser } from "./auth-user";
import {
  ENV_GOOGLE_LOGIN_REDIRECT_URI,
  GOOGLE_LOGIN_CODE,
  GOOGLE_LOGIN_SCOPES,
} from "./google-login.constants";
import {
  signGoogleLoginOAuthState,
  verifyGoogleLoginOAuthState,
} from "./google-login-oauth-state";
import {
  ENV_GOOGLE_CLIENT_ID,
  ENV_GOOGLE_CLIENT_SECRET,
} from "../integrations/sheets/sheets-oauth.constants";

const ENCRYPTION_KEY_BYTES = 32;

export type GoogleLoginStart = {
  authUrl: string;
  state: string;
};

export type GoogleLoginCompleteResult = {
  user: AuthUser;
};

@Injectable()
export class GoogleLoginService {
  private readonly logger = new Logger(GoogleLoginService.name);

  constructor(private readonly prisma: PrismaService) {}

  requireProduction(): void {
    if (process.env.NODE_ENV !== "production") {
      throw new NotFoundException();
    }
  }

  createStart(): GoogleLoginStart {
    this.requireProduction();
    this.requireEncryptionKey();
    const client = this.requireOAuthClient();
    const state = signGoogleLoginOAuthState();
    const authUrl = client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: [...GOOGLE_LOGIN_SCOPES],
      state,
    });
    return { authUrl, state };
  }

  async completeCallback(
    code: string,
    state: string,
    expectedState: string | undefined,
  ): Promise<GoogleLoginCompleteResult> {
    this.requireProduction();

    if (!expectedState || state !== expectedState) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: "Invalid OAuth state",
        code: GOOGLE_LOGIN_CODE.INVALID_STATE,
      });
    }
    if (!code) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: "Missing OAuth code",
        code: GOOGLE_LOGIN_CODE.INVALID_STATE,
      });
    }

    try {
      verifyGoogleLoginOAuthState(state);
    } catch {
      throw new UnauthorizedException({
        statusCode: 401,
        message: "Invalid OAuth state",
        code: GOOGLE_LOGIN_CODE.INVALID_STATE,
      });
    }

    this.requireEncryptionKey();
    const client = this.requireOAuthClient();
    const { tokens } = await client.getToken(code);
    const idToken = tokens.id_token;
    if (!idToken) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: "Google did not return id_token",
        code: GOOGLE_LOGIN_CODE.NO_EMAIL,
      });
    }

    const clientId = process.env[ENV_GOOGLE_CLIENT_ID];
    if (!clientId) {
      throw new ServiceUnavailableException({
        statusCode: 503,
        message: "Google login is not configured (GOOGLE_CLIENT_ID)",
        code: GOOGLE_LOGIN_CODE.CONFIG,
      });
    }

    const ticket = await client.verifyIdToken({
      idToken,
      audience: clientId,
    });
    const payload = ticket.getPayload();
    const email = payload?.email;
    if (!email || payload?.email_verified === false) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: "Google account email missing or unverified",
        code: GOOGLE_LOGIN_CODE.NO_EMAIL,
      });
    }

    let user = await this.prisma.user.findUnique({ where: { login: email } });
    if (!user) {
      user = await this.prisma.user.create({
        data: { login: email, passwordHash: null },
      });
      this.logger.log(`Google login created user login=${email}`);
    } else {
      this.logger.log(`Google login existing user login=${email}`);
    }

    const refresh = tokens.refresh_token;
    if (refresh) {
      const ciphertext = encryptGoogleRefreshToken(refresh);
      await this.prisma.user.update({
        where: { id: user.id },
        data: { googleRefreshToken: ciphertext },
      });
    } else if (!user.googleRefreshToken) {
      // R1: brak nowego refresh i brak SoT — nie domykaj sesji „niby z Sheets”
      throw new ServiceUnavailableException({
        statusCode: 503,
        message:
          "Google did not return a refresh_token; revoke app access and retry with prompt=consent",
        code: GOOGLE_LOGIN_CODE.NO_REFRESH_TOKEN,
      });
    }

    return {
      user: { id: asUserId(user.id), login: user.login },
    };
  }

  private requireEncryptionKey(): void {
    const rawKey = process.env[ENV_GOOGLE_TOKEN_ENCRYPTION_KEY];
    if (!rawKey) {
      throw new ServiceUnavailableException({
        statusCode: 503,
        message: "Google login is not configured (GOOGLE_TOKEN_ENCRYPTION_KEY)",
        code: GOOGLE_LOGIN_CODE.CONFIG,
      });
    }
    if (Buffer.from(rawKey, "base64").length !== ENCRYPTION_KEY_BYTES) {
      throw new ServiceUnavailableException({
        statusCode: 503,
        message: "Google login is not configured (GOOGLE_TOKEN_ENCRYPTION_KEY)",
        code: GOOGLE_LOGIN_CODE.CONFIG,
      });
    }
  }

  private requireOAuthClient(): OAuth2Client {
    const clientId = process.env[ENV_GOOGLE_CLIENT_ID];
    const clientSecret = process.env[ENV_GOOGLE_CLIENT_SECRET];
    const redirectUri = process.env[ENV_GOOGLE_LOGIN_REDIRECT_URI];
    if (!clientId || !clientSecret || !redirectUri) {
      throw new ServiceUnavailableException({
        statusCode: 503,
        message:
          "Google login is not configured (GOOGLE_CLIENT_ID / SECRET / GOOGLE_LOGIN_REDIRECT_URI)",
        code: GOOGLE_LOGIN_CODE.CONFIG,
      });
    }
    return new OAuth2Client(clientId, clientSecret, redirectUri);
  }
}
```

Uwaga implementacyjna (KROK 3): zapis `googleRefreshToken` jest **w tym samym** `completeCallback` — nie osobny serwis. Connect Sheets **nie** zmienia scope ani redirecta.

#### Refaktor — `AuthService.establishSession`

Plik: `apps/api/src/auth/auth.service.ts`.

**Teraz** (prywatne cookies tylko z `login` / `refresh`):

```typescript
  private setAuthCookies(res: Response, userId: string): void {
```

**Zamień na** (publiczna sesja UI + prywatny helper bez duplikacji flag):

```typescript
  /** Sesja UI (login hasłem, refresh, Google callback) — te same flagi cookies. */
  establishSession(res: Response, userId: string): void {
    this.setAuthCookies(res, userId);
  }

  private setAuthCookies(res: Response, userId: string): void {
```

W `login` / `refresh` zostaw wywołania `this.setAuthCookies` **albo** zamień na `this.establishSession` — jedno wyjście, bez zmiany semantyki.

Login hasłem przy `passwordHash: null`: obecne `hasher.verify(password, user?.passwordHash)` ma zostać bezpieczne (false / 401). Jeśli typy `PasswordHasher` nie przyjmują `null`, zawęż:

```typescript
    const valid = await this.hasher.verify(
      password,
      user?.passwordHash ?? undefined,
    );
```

#### Refaktor — controller

Plik: `apps/api/src/auth/auth.controller.ts`.

**Dodaj importy:** `Get`, `Query`, `Req` (jeśli brak), `UnauthorizedException`. `GOOGLE_LOGIN_*` / `GOOGLE_LOGIN_OAUTH_STATE_MAX_AGE_MS`, `GoogleLoginService`, typ `Request`.

**Dopisz metody** (obok istniejących POST):

```typescript
  constructor(
    private readonly auth: AuthService,
    private readonly googleLogin: GoogleLoginService,
  ) {}

  @Get("google")
  startGoogle(@Res() res: Response): void {
    const { authUrl, state } = this.googleLogin.createStart();
    res.cookie(GOOGLE_LOGIN_OAUTH_STATE_COOKIE, state, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.COOKIE_SECURE === "true",
      maxAge: GOOGLE_LOGIN_OAUTH_STATE_MAX_AGE_MS,
    });
    res.redirect(302, authUrl);
  }

  @Get("google/callback")
  async googleCallback(
    @Query("code") code: string | undefined,
    @Query("state") state: string | undefined,
    @Query("error") oauthError: string | undefined,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: AuthUser }> {
    if (oauthError) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: oauthError,
        code:
          oauthError === "access_denied"
            ? GOOGLE_LOGIN_CODE.DENIED
            : GOOGLE_LOGIN_CODE.GOOGLE_ERROR,
      });
    }
    const expected = req.cookies?.[GOOGLE_LOGIN_OAUTH_STATE_COOKIE] as
      | string
      | undefined;
    if (!code || !state) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: "Missing OAuth code or state",
        code: GOOGLE_LOGIN_CODE.INVALID_STATE,
      });
    }
    const result = await this.googleLogin.completeCallback(
      code,
      state,
      expected,
    );
    res.clearCookie(GOOGLE_LOGIN_OAUTH_STATE_COOKIE, { path: "/" });
    this.auth.establishSession(res, result.user.id);
    return { user: result.user };
  }
```

`AuthModule`: dodaj `GoogleLoginService` do `providers` (export nie wymagany poza modułem).

#### Refaktor — env.validation

Plik: `apps/api/src/config/env.validation.ts` — w klasie `ApiEnv` po `GOOGLE_REDIRECT_URI`:

**Dopisz:**

```typescript
  @IsOptional()
  @IsString()
  GOOGLE_LOGIN_REDIRECT_URI?: string;
```

Opcjonalne przy boot — walidacja kompletności dopiero w `requireOAuthClient` (jak Connect).

#### Refaktor — compose

`docker-compose.yml` (serwis `api`, obok innych `GOOGLE_*`):

```yaml
      GOOGLE_LOGIN_REDIRECT_URI: ${GOOGLE_LOGIN_REDIRECT_URI}
```

`docker-compose.dev.yml` (serwis `api`):

```yaml
      GOOGLE_LOGIN_REDIRECT_URI: ${GOOGLE_LOGIN_REDIRECT_URI:-}
```

Worker: **bez** tej zmiennej.

#### Nowy plik — BFF start

`apps/frontend/src/app/api/auth/google/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { proxyOAuthGetToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export async function GET(): Promise<Response> {
  const jar = await cookies();
  const result = await proxyOAuthGetToApi(
    "/auth/google",
    cookieHeaderFrom(jar),
  );
  if (result.status >= 300 && result.status < 400 && result.location) {
    const response = NextResponse.redirect(result.location, result.status);
    for (const cookie of result.setCookie) {
      response.headers.append("set-cookie", cookie);
    }
    return response;
  }
  const response = NextResponse.json(
    result.body ?? { message: "Google login start failed" },
    { status: result.status },
  );
  for (const cookie of result.setCookie) {
    response.headers.append("set-cookie", cookie);
  }
  return response;
}
```

#### Nowy plik — BFF callback

`apps/frontend/src/app/api/auth/google/callback/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { proxyOAuthGetToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

const GOOGLE_LOGIN_OAUTH_STATE_COOKIE = "tt_google_login_oauth_state";

function redirectRelative(location: string): NextResponse {
  return new NextResponse(null, {
    status: 302,
    headers: { Location: location },
  });
}

export async function GET(request: Request): Promise<Response> {
  const incoming = new URL(request.url);
  const jar = await cookies();
  const cookieHeader = cookieHeaderFrom(jar);

  const clearState = (response: NextResponse): void => {
    response.cookies.delete({
      name: GOOGLE_LOGIN_OAUTH_STATE_COOKIE,
      path: "/",
    });
  };

  if (incoming.searchParams.get("error")) {
    const response = redirectRelative("/?google_auth=denied");
    clearState(response);
    return response;
  }

  const result = await proxyOAuthGetToApi(
    `/auth/google/callback${incoming.search}`,
    cookieHeader,
  );

  if (result.status >= 200 && result.status < 300) {
    const response = redirectRelative("/home");
    clearState(response);
    for (const cookie of result.setCookie) {
      response.headers.append("set-cookie", cookie);
    }
    return response;
  }

  const response = redirectRelative("/?google_auth=error");
  clearState(response);
  for (const cookie of result.setCookie) {
    response.headers.append("set-cookie", cookie);
  }
  return response;
}
```

#### Biblioteki / API

- `google-auth-library`: `generateAuthUrl` (`access_type: "offline"`, `prompt: "consent"`, scope), `getToken`, `verifyIdToken` + `email` / `email_verified` (OpenID Connect; Context7 Google Identity).
- Nest: `NotFoundException` poza production; cookies jak auth hasłem.
- Next: istniejący `proxyOAuthGetToApi` (`redirect: "manual"`).

#### Testy

- `google-login-oauth-state.spec.ts` — sign/verify; zły sig; expired.
- `google-login.service.spec.ts` — mock `OAuth2Client`; poza production → `NotFoundException`; happy path create `passwordHash: null` + ciphertext; existing login → brak drugiego create; brak `id_token` / unverified email → 401; brak refresh i brak SoT → 503; z SoT bez nowego refresh → OK (R1).
- Rozszerz `auth.service.spec.ts`: `establishSession` ustawia `tt_*`; login przy `passwordHash: null` → 401.
- Integration (wzorzec `auth-register.integration.spec.ts`): production callback (z mockiem Google lub spy na serwisie na poziomie HTTP jeśli taniej) ustawia cookies; `NODE_ENV=development` → `GET /auth/google` 404.

#### DoD (krok)

- Production: start → Google; callback → `tt_access` / `tt_refresh` + clear state cookie; BFF redirect `/home` z Set-Cookie.
- Non-production: `GET /auth/google*` → 404; login hasłem bez regresji.
- `GOOGLE_LOGIN_REDIRECT_URI` w `ApiEnv` (optional) i w compose api.
- Connect Sheets nietknięty (osobny redirect + scope).

---

### KROK 3 — Conditional Sheets w callback Google login

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Major 15.3 / `SPEC-SHEETS` F-10: Google path zapisuje / odnawia `User.googleRefreshToken`; hasłowe Connect bez regresji; `tt_*` ≠ token Sheets.

**Artefakty:** już pokryte w `GoogleLoginService.completeCallback` (KROK 2). Ten krok = **weryfikacja kontraktu + testy regresji Connect**, bez drugiego zapisu SoT.

#### Implementacja

1. Potwierdź scope startu = `GOOGLE_LOGIN_SCOPES` (identity + Sheets) — wyłącznie na `/auth/google*`.
2. `SheetsOauthService` / `GOOGLE_SHEETS_SCOPES` / `GOOGLE_REDIRECT_URI` — **bez zmian**.
3. Po Google login z refresh: ciphertext w DB; cookies sesji **nie** zawierają plaintext tokena Sheets (grep / assert w teście: wartości `tt_*` ≠ refresh plaintext).
4. Konto hasłowe bez Google login: nadal `/api/integrations/sheets/start` → Connect.

#### Testy

- Unit Google login: po `completeCallback` `encrypt` round-trip (`decryptGoogleRefreshToken`) jak w `sheets-oauth.service.spec.ts`.
- Regresja: istniejący `sheets-oauth.service.spec.ts` nadal zielony bez zmian semantyki.
- Integration smoke (opcjonalnie): start Connect nadal 401 bez sesji (`api.integration.spec`).

#### DoD (krok)

- Po Google path w DB jest zaszyfrowany refresh (gdy Google go zwróci / R1 z istniejącym SoT).
- Connect Sheets działa jak przed Fazą 15.
- Brak mieszania tokena Sheets z cookies UI.

---

### KROK 4 — UI `/`: CTA Google + fallback formularz

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Major 15.4 / `SPEC-FRONTEND` F-14: w production CTA „Zaloguj z Google” obok login/register; Google nie jest jedyną opcją; non-production bez CTA.

**Artefakty:**

- Zmiana: `apps/frontend/src/app/page.tsx`
- Zmiana: `apps/frontend/src/components/login-form.tsx`

#### Refaktor — page

Plik: `apps/frontend/src/app/page.tsx`.

**Teraz:**

```tsx
        <LoginForm registrationEnabled={process.env.NODE_ENV === "production"} />
```

**Zamień na:**

```tsx
        <LoginForm
          registrationEnabled={process.env.NODE_ENV === "production"}
          googleLoginEnabled={process.env.NODE_ENV === "production"}
        />
```

#### Refaktor — LoginForm

Plik: `apps/frontend/src/components/login-form.tsx`.

**Teraz** (props):

```tsx
type LoginFormProps = {
  registrationEnabled: boolean;
};

export function LoginForm({
  registrationEnabled,
}: LoginFormProps): ReactElement {
```

**Zamień na:**

```tsx
type LoginFormProps = {
  registrationEnabled: boolean;
  googleLoginEnabled: boolean;
};

export function LoginForm({
  registrationEnabled,
  googleLoginEnabled,
}: LoginFormProps): ReactElement {
```

W gałęzi `tab === "login"`, **nad** formularzem hasła (pierwszorzędna opcja), gdy `googleLoginEnabled`:

```tsx
          {googleLoginEnabled ? (
            <>
              <a
                href="/api/auth/google"
                data-testid="google-login"
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "mt-1 flex h-11 items-center justify-center rounded-full px-4 md:h-10",
                )}
              >
                Zaloguj z Google
              </a>
              <p className="text-center text-[0.85rem] text-muted-foreground">
                albo e-mail i hasło
              </p>
            </>
          ) : null}
```

Import: `buttonVariants` z `@/components/ui/button` (jak `app-shell` dla „Połącz Sheets” — nawigacja GET, nie `fetch`). Formularz login + zakładka register **zostają** bez zmian semantyki.

Opcjonalnie (lekki UX, bez obowiązkowego toast lib): jeśli `typeof window !== "undefined"` i query `google_auth=denied|error` — jeden `toast.error` w `useEffect` na mount; nie blokuje DoD jeśli pominięte, byle CTA i formularze działały.

#### Testy

- Jeśli są testy komponentu / Playwright na `/`: asercja braku `google-login` poza production; w production obecność CTA + `login-submit` / register.
- Bez żywego Google w CI (SPEC-TESTY).

#### DoD (krok)

- Production build: widoczne „Zaloguj z Google” + login/register.
- Non-production: brak CTA Google; register jak dziś (disabled + copy).

---

### KROK 5 — Non-production: brak regresji seed / login hasłem

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Major 15.5 — dev/test bez Google login; seed + `POST /auth/login` jak przed Fazą 15.

**Artefakty:**

- Zmiana / dopisek testów: `apps/api/src/auth/auth.service.spec.ts`, `apps/api/test/integration/auth-register.integration.spec.ts` (lub nowy `auth-google.integration.spec.ts`)
- Przegląd seed (`packages/db` seed): create User nadal z hashem — bez `null`

#### Implementacja

1. Upewnij się, że seed **nie** ustawia `passwordHash: null`.
2. Checklist manual / automat:
   - `NODE_ENV=development`: `GET /auth/google` → 404; UI bez CTA; login seed OK.
   - `NODE_ENV=production` (smoke lokalny): Google path konfigurowalny; login/register hasłem OK.
3. CI: domyślnie non-production / mock Sheets — bez credentials Google login.

#### Testy

```typescript
  it("google_login_unavailable_outside_production", async () => {
    process.env.NODE_ENV = "development";
    // GET /auth/google → 404 (Nest NotFoundException)
  });

  it("password_login_rejects_google_only_user", async () => {
    // user z passwordHash: null → login hasłem → UnauthorizedException
  });
```

#### DoD (krok)

- Seed + login hasłem w non-production zielone.
- Brak wymogu Google w CI.
- Register production nietknięty semantycznie (nadal bez cookies po sukcesie).

---

#### Propozycja commit message

```text
feat(auth): add production Google login with Sheets consent

Allow Google OAuth sign-in in production using the same tt_* session cookies
as password login, create passwordless users by email, and store encrypted
Sheets refresh tokens from the same consent without breaking Connect Sheets.
```

---

## Weryfikacja wycinka

| Kryterium | Dowód |
|-----------|--------|
| Kotwica 15.1–15.5 pokryta | KROK 1–5 |
| Docs/SPEC | Auth cookies + production gate; SoT `googleRefreshToken`; CTA F-14; Connect osobno |
| Kompletny kod nowych plików | constants, state, service, BFF routes, migracja SQL |
| Refaktory fragmentami | schema, AuthService, controller, LoginForm, page, compose, env |
| Pass rozwojowy | 15.2 przed endpointami — wykonany w kolejności KROK |
| Nagłówki | wyłącznie `FAZA` / `KROK` |
| Commit message EN | na końcu FAZA 1 |
| Major nietknięty | tylko ślad poniżej |
| Brak sekretów w planie | tak |
| Brak odwołań do planów pomocniczych w rootcie | tak |
| CI bez żywego Google | KROK 5 + SPEC-TESTY |

**Checklist techniczny po implementacji (nie w tej sesji):**

- [ ] Migracja nullable na DB z 2–3 userami hasłowymi — hashe zostają; login/register OK
- [ ] Production: Google CTA → consent → `/home` z sesją; `googleRefreshToken` ciphertext
- [ ] Production: login/register hasłem nadal OK
- [ ] Non-production / CI: brak Google; seed login OK
- [ ] Connect Sheets (konto hasłowe) bez regresji

---

## Ślad do major (informacyjnie — edycja major poza tym skillem)

Po **rzeczywistej** implementacji i akceptacji użytkownika (np. sesja `/feature-implementation`):

| Pozycja major | Oczekiwany status |
|---------------|-------------------|
| Faza 15 | `WYKONANY` |
| Krok 15.1 | `WYKONANY` |
| Krok 15.2 | `WYKONANY` |
| Krok 15.3 | `WYKONANY` |
| Krok 15.4 | `WYKONANY` |
| Krok 15.5 | `WYKONANY` |

Brak milestone’u bezpośrednio po Fazie 15 w major — nic do `OSIĄGNIĘTY` przy samym tym wycinku.
