# Time Tracking App — feature plan: Faza 7 rejestracja użytkowników

**Kotwica major:** Faza 7 — Rejestracja użytkowników (production) (kroki 7.1–7.3)  
**Źródła:** `docs/auth_security.md`, `docs/dokumentacja_komunikacji.md`, `docs/data_flow.md`, `docs/frontend_ux.md`, `docs/testy.md`; `spec/SPEC-BEZPIECZENSTWO.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-FRONTEND.md`, `SPEC-TESTY.md`; major `time-tracking-app_major_plan.md`  
**Plik:** `feature-plans/time-tracking-app_feature_plan_faza-7-rejestracja.md`  
**Statusy kroków:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Cała Faza 7 major (API register → BFF → UI production) + faza HOW testów integracyjnych/E2E |
| Poza zakresem | Multi-user, potwierdzenie e-mail, MFA, Google login UI, zmiana seed/login w non-production, unit/component testy frontu |
| Decyzje HOW (wywiad) | Unity istotnych modułów **równolegle z kodem API** (`AuthService.register`). Front/BFF: **bez unitów** — pokrycie UI jednym dodatkowym Playwright. Integracja API + Playwright na końcu (FAZA 4). |
| Pass rozwojowy | Brak przesunięć: API → BFF → UI → integracja/E2E |
| Biblioteki | NestJS 12 (`ConflictException`, `NotFoundException` — Context7 `/nestjs/docs.nestjs.com`); `@nestjs/authentication` `PasswordHasher` (już w api); class-validator `IsEmail`; Zod w BFF; Playwright (istniejący suite) |

---

## Założenia

- Normy: `SPEC-BEZPIECZENSTWO` F-7; `SPEC-KOMUNIKACJA` F-1…F-4; `SPEC-FRONTEND` F-9; `SPEC-TESTY` F-1, F-2, F-4, F-6.
- Stan wyjściowy: login/refresh/logout + cookies; `PasswordHasher` / `hashPassword`; BFF `POST /api/auth/login`; `LoginForm` z zakładką rejestracji **disabled**; seed demo w non-production.
- Pole DB: `User.login` (unique) — wartość e-maila z register trafia do `login`; późniejszy login UI używa tego samego identyfikatora w polu `login`.
- Body API: `{ email, password }` (bez confirm). BFF przyjmuje `{ email, password, passwordConfirm }` i odrzuca mismatch przed proxy.
- Gate: wyłącznie `NODE_ENV === "production"`. Poza production: API → `404` (`NotFoundException`); UI nieaktywne.
- Sukces register: **bez** `Set-Cookie` sesji; UI wraca na `/` i wymaga osobnego logowania.
- Typy: bez `any`; jawne DTO / Zod na granicach HTTP; `AuthUser` z brandowanym `id`.

---

## FAZA 1 — API: `POST /auth/register` (+ unit `AuthService`)

Mapowanie: major 7.1.

### KROK 1 — `RegisterDto` + `AuthService.register` + unity

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Utworzenie pierwszego (jedynego) użytkownika w production: hash hasła, limit 1, bez cookies (`SPEC-BEZPIECZENSTWO` F-7; `docs/auth_security.md`).

**Artefakty:**

- Nowy: `apps/api/src/auth/dto/register.dto.ts`
- Zmiana: `apps/api/src/auth/auth.service.ts`
- Zmiana: `apps/api/src/auth/auth.service.spec.ts`

**Implementacja**

Nowy plik `register.dto.ts` (kompletny):

```typescript
import { IsEmail, IsString, MinLength } from "class-validator";

export class RegisterDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(4)
  password!: string;
}
```

W `AuthService` — dopisz metodę (bez ustawiania cookies). Importy: dodać `ConflictException`, `NotFoundException` z `@nestjs/common`.

```typescript
// teraz (fragment — brak register)
async login(
  login: string,
  password: string,
  res: Response,
): Promise<AuthUser> {
  // ...
}

// zamień na — po login, przed refresh (kolejność metod dowolna; register publiczny):
async register(email: string, password: string): Promise<AuthUser> {
  if (process.env.NODE_ENV !== "production") {
    throw new NotFoundException();
  }

  const user = await this.prisma.$transaction(async (tx) => {
    const existing = await tx.user.count();
    if (existing > 0) {
      throw new ConflictException("User already registered");
    }
    const passwordHash = await this.hasher.hash(password);
    return tx.user.create({
      data: { login: email, passwordHash },
    });
  });

  return { id: asUserId(user.id), login: user.login };
}

async login(
  login: string,
  password: string,
  res: Response,
): Promise<AuthUser> {
  // ... bez zmian
}
```

Dopisz do `auth.service.spec.ts` (wzór mocków jak w istniejących describe):

```typescript
describe("auth_register", () => {
  const previousEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = previousEnv;
  });

  function prismaForRegister(opts: {
    count: number;
    created?: { id: string; login: string; passwordHash: string };
  }) {
    return {
      $transaction: jest.fn(async (fn: (tx: unknown) => Promise<unknown>) => {
        const tx = {
          user: {
            count: jest.fn(async () => opts.count),
            create: jest.fn(async () => {
              if (!opts.created) {
                throw new Error("create not expected");
              }
              return opts.created;
            }),
          },
        };
        return fn(tx);
      }),
    };
  }

  it("creates first user in production without touching cookies", async () => {
    process.env.NODE_ENV = "production";
    const created = {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      login: "owner@example.com",
      passwordHash: "hash",
    };
    const prisma = prismaForRegister({ count: 0, created });
    const service = new AuthService(prisma as never);
    const res = mockRes();
    const user = await service.register("owner@example.com", "secret12");
    expect(user).toEqual({
      id: created.id,
      login: "owner@example.com",
    });
    expect(Object.keys(res.cookies)).toHaveLength(0);
  });

  it("rejects second user with ConflictException", async () => {
    process.env.NODE_ENV = "production";
    const prisma = prismaForRegister({ count: 1 });
    const service = new AuthService(prisma as never);
    await expect(
      service.register("other@example.com", "secret12"),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it("is unavailable outside production", async () => {
    process.env.NODE_ENV = "development";
    const prisma = prismaForRegister({ count: 0 });
    const service = new AuthService(prisma as never);
    await expect(
      service.register("owner@example.com", "secret12"),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
```

Uwaga: `register` nie przyjmuje `Response` — asercja „bez cookies” w unicie to brak wywołania `setAuthCookies`; w integracji (FAZA 4) sprawdzamy brak `Set-Cookie` sesji na HTTP.

**Biblioteki:** Nest `ConflictException` / `NotFoundException` (Context7 NestJS docs); `PasswordHasher` już w serwisie.

**Testy:** powyższe unity w tym samym kroku co kod.

**DoD kroku:**

- W production pierwsze `register` tworzy usera z hashem w `login=email`.
- Druga rejestracja → `ConflictException`.
- Poza production → `NotFoundException`.
- Unity zielone; istniejące testy auth nietknięte poza dopiskiem.

---

### KROK 2 — `AuthController` `POST /auth/register`

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Publiczny endpoint HTTP bez ustawiania cookies (`docs/dokumentacja_komunikacji.md`; major 7.1).

**Artefakty:**

- Zmiana: `apps/api/src/auth/auth.controller.ts`

**Implementacja**

```typescript
// teraz — brak register; login jak dziś
@Post("login")
@HttpCode(200)
async login(
  @Body() body: LoginDto,
  @Res({ passthrough: true }) res: Response,
): Promise<{ user: AuthUser }> {
  const user = await this.auth.login(body.login, body.password, res);
  return { user };
}

// zamień na — dopisz register (bez @Res cookies); import RegisterDto
@Post("register")
@HttpCode(201)
async register(
  @Body() body: RegisterDto,
): Promise<{ user: AuthUser }> {
  const user = await this.auth.register(body.email, body.password);
  return { user };
}

@Post("login")
@HttpCode(200)
async login(
  @Body() body: LoginDto,
  @Res({ passthrough: true }) res: Response,
): Promise<{ user: AuthUser }> {
  const user = await this.auth.login(body.login, body.password, res);
  return { user };
}
```

Bez `AuthGuard` na register (jak login). Globalny `ValidationPipe` waliduje DTO.

**Biblioteki:** brak nowych.

**Testy:** pokrycie HTTP w FAZA 4 KROK 1; tu brak osobnego suitu kontrolera.

**DoD kroku:**

- `POST /auth/register` zwraca `201` + `{ user }` w production przy pustej tabeli users.
- Odpowiedź **bez** `Set-Cookie` `tt_access` / `tt_refresh`.

---

#### Propozycja commit message

```text
feat(auth): add production-only POST /auth/register for first user

Hash the password before insert, reject a second account with 409, and keep the endpoint unavailable outside production without issuing session cookies.
```

---

## FAZA 2 — BFF: Zod (hasło = powtórzone) + proxy

Mapowanie: major 7.2.

### KROK 1 — `POST /api/auth/register`

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Walidacja równości haseł w BFF przed Nest; proxy tylko `email` + `password` (`SPEC-KOMUNIKACJA` F-4). Bez unitów BFF — mismatch i proxy weryfikuje FAZA 4 (integracja API + Playwright inactive / smoke).

**Artefakty:**

- Nowy: `apps/frontend/src/app/api/auth/register/route.ts`

**Implementacja**

Kompletny plik (wzór: `login/route.ts`):

```typescript
import { NextResponse } from "next/server";
import { z } from "zod";
import { proxyToApi } from "@/lib/api";

const RegisterBody = z
  .object({
    email: z.string().email().min(1),
    password: z.string().min(4),
    passwordConfirm: z.string().min(4),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    message: "Passwords do not match",
    path: ["passwordConfirm"],
  });

export async function POST(request: Request): Promise<Response> {
  const parsed = RegisterBody.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid register payload", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const { email, password } = parsed.data;
  const result = await proxyToApi("/auth/register", {
    method: "POST",
    body: { email, password },
  });

  // Register never establishes UI session — do not forward Set-Cookie.
  return NextResponse.json(result.body, { status: result.status });
}
```

**Biblioteki:** Zod (już w frontend); bez nowych paczek.

**Testy:** brak unitów (decyzja HOW). Mismatch → 400 bez wywołania Nest — obserwowalne ręcznie / przy e2e gdy UI aktywne; w default CI UI inactive, więc asercja mismatch nie jest bramką tego kroku. Kontrakt proxy domyka FAZA 4 KROK 1 ( Nest body bez confirm).

**DoD kroku:**

- Mismatch haseł → `400`, Nest nie dostaje requestu z niespójnymi hasłami.
- Zgodne hasła → proxy `{ email, password }` na `/auth/register`.
- Sukces BFF **nie** dokleja cookies sesji.

---

#### Propozycja commit message

```text
feat(bff): proxy register after password confirmation check

Reject mismatched passwords in Zod before calling Nest and forward only email and password without session cookies.
```

---

## FAZA 3 — Frontend: aktywacja rejestracji w production

Mapowanie: major 7.3. Bez unitów komponentów (`SPEC-TESTY` F-4 / `SPEC-FRONTEND`).

### KROK 1 — `LoginForm` + flaga production z page

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Formularz e-mail + hasło + powtórzone hasło aktywny tylko w production; po sukcesie `/` bez sesji (`SPEC-FRONTEND` F-9; `docs/frontend_ux.md`).

**Artefakty:**

- Zmiana: `apps/frontend/src/app/page.tsx`
- Zmiana: `apps/frontend/src/components/login-form.tsx`

**Implementacja**

`page.tsx` — przekaż flagę z serwera (`NODE_ENV`):

```typescript
// teraz
<LoginForm />

// zamień na
<LoginForm registrationEnabled={process.env.NODE_ENV === "production"} />
```

`login-form.tsx` — refaktor zakładki register (kontrolowane pola + submit). Fragmenty:

```typescript
// teraz — props brak; register disabled + tekst „poza v1”
export function LoginForm(): ReactElement {
  // ...
}

// zamień na — prop + stan register + handlery
type LoginFormProps = {
  registrationEnabled: boolean;
};

export function LoginForm({
  registrationEnabled,
}: LoginFormProps): ReactElement {
  const router = useRouter();
  const [tab, setTab] = useState<AuthTab>("login");
  // ... istniejący stan login ...
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regPasswordConfirm, setRegPasswordConfirm] = useState("");

  async function onRegisterSubmit(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (!registrationEnabled) {
      return;
    }
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: regEmail,
          password: regPassword,
          passwordConfirm: regPasswordConfirm,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        setError(data?.message ?? "Rejestracja nieudana");
        return;
      }
      setTab("login");
      setLogin(regEmail);
      setPassword("");
      setRegPassword("");
      setRegPasswordConfirm("");
      router.push("/");
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  // w JSX zakładki register:
  // - Label „E-mail”, input data-testid="register-email"
  // - hasło data-testid="register-password"
  // - powtórz data-testid="register-password-confirm"
  // - Button data-testid="register-submit" disabled={!registrationEnabled || pending}
  // - tekst pomocy gdy !registrationEnabled: „Rejestracja dostępna tylko w production.”
  // - onSubmit={onRegisterSubmit}; usunąć „poza v1”
}
```

Pełny JSX register (wstaw zamiast obecnego `tab === "register"` bloku):

```tsx
<form onSubmit={onRegisterSubmit} className="flex w-full flex-col gap-3">
  <div className="flex flex-col gap-[0.35rem]">
    <Label htmlFor="reg-email">E-mail</Label>
    <Input
      id="reg-email"
      data-testid="register-email"
      type="email"
      className="h-11 rounded-xl px-3 md:h-10"
      value={regEmail}
      onChange={(e) => setRegEmail(e.target.value)}
      autoComplete="username"
      required
      disabled={!registrationEnabled}
    />
  </div>
  <div className="flex flex-col gap-[0.35rem]">
    <Label htmlFor="reg-password">Hasło</Label>
    <Input
      id="reg-password"
      data-testid="register-password"
      type="password"
      className="h-11 rounded-xl px-3 md:h-10"
      value={regPassword}
      onChange={(e) => setRegPassword(e.target.value)}
      autoComplete="new-password"
      required
      disabled={!registrationEnabled}
    />
  </div>
  <div className="flex flex-col gap-[0.35rem]">
    <Label htmlFor="reg-password2">Powtórz hasło</Label>
    <Input
      id="reg-password2"
      data-testid="register-password-confirm"
      type="password"
      className="h-11 rounded-xl px-3 md:h-10"
      value={regPasswordConfirm}
      onChange={(e) => setRegPasswordConfirm(e.target.value)}
      autoComplete="new-password"
      required
      disabled={!registrationEnabled}
    />
  </div>
  {error && tab === "register" ? (
    <p className="text-sm text-destructive">{error}</p>
  ) : null}
  <Button
    type="submit"
    data-testid="register-submit"
    disabled={!registrationEnabled || pending}
    className="mt-1 h-11 rounded-full px-4 md:h-10"
  >
    {pending ? "Tworzenie…" : "Utwórz konto"}
  </Button>
  {!registrationEnabled ? (
    <p className="text-[0.85rem] text-muted-foreground">
      Rejestracja dostępna tylko w production.
    </p>
  ) : null}
</form>
```

**Biblioteki:** brak nowych.

**Testy:** bez unitów komponentów; Playwright w FAZA 4 KROK 2.

**DoD kroku:**

- W production (`registrationEnabled=true`) submit aktywny; sukces → pozostanie/powrót na `/`, brak automatycznego `/home`.
- W non-production submit disabled + komunikat; flow register nieaktywny.
- `data-testid` pod e2e jak wyżej.

---

#### Propozycja commit message

```text
feat(ui): enable production registration form without auto-login

Wire the register tab to the BFF, keep it disabled outside production, and return to the login page so the user signs in separately.
```

---

## FAZA 4 — Testy integracyjne API + E2E Playwright

Faza dodatkowa HOW (poza numeracją major). Domknięcie obserwowalności DoD Fazy 7.

### KROK 1 — Integracja Jest: gate, hash, 409, brak cookies, login po register

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** HTTP+DB dla `POST /auth/register` (`SPEC-TESTY` F-2; `SPEC-BEZPIECZENSTWO` kryteria register).

**Artefakty:**

- Zmiana: `apps/api/test/integration/api.integration.spec.ts`

**Implementacja**

Helper wipe + restore seed (w pliku suite; Prisma cascade / kolejność przez Restrict na `Project.employerId`):

```typescript
async function wipeUsersSubtree(): Promise<void> {
  await prisma.trackingInterval.deleteMany();
  await prisma.tracking.deleteMany();
  await prisma.sheet.deleteMany();
  await prisma.project.deleteMany();
  await prisma.employer.deleteMany();
  await prisma.user.deleteMany();
}

async function restoreSeedUser(): Promise<void> {
  const hasher = new PasswordHasher({ logN: 10 });
  const passwordHash = await hasher.hash(SEED.password);
  await prisma.user.create({
    data: {
      id: SEED.userId,
      login: SEED.login,
      passwordHash,
    },
  });
  // employer + project + sheet jak w packages/db seed — minimalnie to, czego wymagają późniejsze testy suite
  await prisma.employer.create({
    data: {
      id: SEED.employerId,
      name: "Demo Employer",
      userId: SEED.userId,
    },
  });
  await prisma.project.create({
    data: {
      id: SEED.projectId,
      name: "Demo Project",
      userId: SEED.userId,
      employerId: SEED.employerId,
    },
  });
  await prisma.sheet.create({
    data: {
      id: SEED.sheetId,
      projectId: SEED.projectId,
      spreadsheetId: "seed-sheet",
      spreadsheetUrl: "https://example.invalid/seed",
    },
  });
}
```

Import `PasswordHasher` z `@nestjs/authentication` w pliku integracji.

Describe (uruchamiać **po** testach zależnych od seed **albo** izolować `afterAll` restore — preferuj osobny `describe` na końcu pliku z własnym `afterAll` restore, żeby nie psuć pozostałych `it`):

```typescript
describe("auth register", () => {
  const previousEnv = process.env.NODE_ENV;

  afterAll(async () => {
    process.env.NODE_ENV = previousEnv;
    await wipeUsersSubtree();
    await restoreSeedUser();
  });

  it("integration_register_production_creates_user_without_session_cookies", async () => {
    process.env.NODE_ENV = "production";
    await wipeUsersSubtree();

    const res = await fetch(`${baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "owner@example.com",
        password: "secret12",
      }),
    });
    expect(res.status).toBe(201);
    const jar = cookieJarFromResponse(res);
    expect(hasCookie(jar, ACCESS_COOKIE)).toBe(false);
    expect(hasCookie(jar, REFRESH_COOKIE)).toBe(false);

    const row = await prisma.user.findUnique({
      where: { login: "owner@example.com" },
    });
    expect(row).toBeTruthy();
    expect(row!.passwordHash).not.toBe("secret12");
    expect(row!.passwordHash.length).toBeGreaterThan(20);

    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        login: "owner@example.com",
        password: "secret12",
      }),
    });
    expect(loginRes.status).toBe(200);
    const loginJar = cookieJarFromResponse(loginRes);
    expect(hasCookie(loginJar, ACCESS_COOKIE)).toBe(true);
  });

  it("integration_register_second_user_conflict", async () => {
    process.env.NODE_ENV = "production";
    // po poprzednim teście user już istnieje — albo ensure count >= 1
    const res = await fetch(`${baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "second@example.com",
        password: "secret12",
      }),
    });
    expect(res.status).toBe(409);
    const body = (await res.json()) as { statusCode: number; message: string };
    expect(body.statusCode).toBe(409);
  });

  it("integration_register_unavailable_outside_production", async () => {
    process.env.NODE_ENV = "development";
    const res = await fetch(`${baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "dev@example.com",
        password: "secret12",
      }),
    });
    expect(res.status).toBe(404);
  });
});
```

Jeśli kolejność `it` w suite jest równoległa — wyłącz (`fullyParallel` i tak false w Playwright; Jest w api: trzymać `describe` serial + restore w `afterAll`). Gdy inne testy w tym samym pliku zależą od seed **w trakcie** tego describe — przenieś cały describe register do osobnego pliku `auth-register.integration.spec.ts` w tym samym katalogu (ten sam `setup-env.cjs`). Preferuj **osobny plik**, jeśli seed-restore w środku jednego pliku jest kruchy:

- Nowy (preferowany przy konflikcie kolejności): `apps/api/test/integration/auth-register.integration.spec.ts` — ten sam bootstrap `AppModule` co w `api.integration.spec.ts` (skrócone: login cookies asercje niepotrzebne poza register→login).

**Biblioteki:** brak nowych.

**Testy:** powyższe; nie usuwać istniejących (`SPEC-TESTY` F-6).

**DoD kroku:**

- Production: `201`, hash w DB, brak cookies sesji, login tymi credentialami działa.
- Druga rejestracja: `409` + envelope.
- Non-production: `404`.

---

### KROK 2 — Playwright: rejestracja nieaktywna w domyślnym e2e

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Jeden dodatkowy test E2E na stacku `pnpm dev:stack:up` (non-production + seed) — UI register pozostaje nieaktywne (`SPEC-FRONTEND` F-9 non-prod; decyzja HOW: bez unitów frontu). Pełna ścieżka UI production (submit → `/` → login) = smoke poza domyślnym CI (compose/`NODE_ENV=production` bez seed); krytyczna ścieżka happy-path w CI = integracja (KROK 1).

**Artefakty:**

- Nowy: `apps/frontend/e2e/register-inactive.spec.ts`

**Implementacja**

```typescript
import { expect, test } from "@playwright/test";

test.describe("register (non-production)", () => {
  test("register tab stays inactive on default e2e stack", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Rejestracja" }).click();
    await expect(page.getByTestId("register-submit")).toBeDisabled();
    await expect(
      page.getByText("Rejestracja dostępna tylko w production."),
    ).toBeVisible();
  });
});
```

**Biblioteki:** Playwright (istniejący config — bez `webServer`, wymaga stacku).

**Testy:** powyższy jeden plik; nie ruszać `critical-path.spec.ts`.

**DoD kroku:**

- Na domyślnym e2e: zakładka Rejestracja, submit disabled, komunikat production-only.
- Istniejące e2e nadal przechodzą.

---

#### Propozycja commit message

```text
test(auth): cover register gate in API integration and inactive UI e2e

Assert production-only registration, conflict and cookie-free success in Jest, and keep the register tab disabled on the default non-production Playwright stack.
```

---

## Weryfikacja wycinka

| Kryterium | Jak |
|-----------|-----|
| Major 7.1 | `POST /auth/register` + unity + integracja |
| Major 7.2 | BFF Zod refine + proxy bez confirm / bez cookies |
| Major 7.3 | UI production-only; non-prod inactive (Playwright) |
| `SPEC-BEZPIECZENSTWO` F-7 | hash, limit 1, bez cookies, gate `NODE_ENV` |
| `SPEC-KOMUNIKACJA` F-1…F-4 | endpoint + BFF walidacja confirm |
| `SPEC-FRONTEND` F-9 | aktywny form w production; non-prod nieaktywny |
| `SPEC-TESTY` | unity api równolegle; integracja + 1 Playwright; bez unitów komponentów |
| Pass rozwojowy | API → BFF → UI → testy końcowe |

---

## Ślad do major (po implementacji — poza tą sesją)

| Pozycja major | Po implementacji |
|---------------|------------------|
| Faza 7 | `WYKONANY` |
| Krok 7.1 | `WYKONANY` |
| Krok 7.2 | `WYKONANY` |
| Krok 7.3 | `WYKONANY` |

Brak milestone’u po Fazie 7 w major — nic do `OSIĄGNIĘTY`.
