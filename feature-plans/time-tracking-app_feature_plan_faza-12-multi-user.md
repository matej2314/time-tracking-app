# Time Tracking App — feature plan: Faza 12 multi-user

**Kotwica major:** Faza 12 — Multi-user: rejestracja bez limitu + izolacja per `userId` (kroki 12.1–12.3)  
**Źródła:** `docs/dokumentacja_koncepcyjna.md`, `docs/auth_security.md`, `docs/dokumentacja_komunikacji.md`, `docs/data_flow.md`, `docs/frontend_ux.md`, `docs/testy.md`; `spec/SPEC-BEZPIECZENSTWO.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-FRONTEND.md`, `SPEC-PERSISTENCE.md`, `SPEC-TESTY.md`; major `time-tracking-app_major_plan.md`  
**Plik:** `feature-plans/time-tracking-app_feature_plan_faza-12-multi-user.md`  
**Statusy kroków:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

**Uwaga wejścia:** Faza 9 major ma status `ODŁOŻONA` — świadoma decyzja zleceniodawcy; ten wycinek **nie** zależy od mutacji Tracking / sync wierszy Sheets. Bramka ścieżki wstecz pominięta wyłącznie dla Fazy 9 w tej sesji.

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Cała Faza 12 major: drop limitu 1 przy `POST /auth/register` → dowód izolacji per `userId` → UI bez założenia „tylko pierwsze konto” |
| Poza zakresem | Faza 9 (mutacje Tracking / Sheets rows), Faza 13 (`User.googleRefreshToken`), izolacja API key per user, multi-tenancy SaaS / RBAC, potwierdzenie e-mail, MFA, Google login UI, zmiana seed/login w non-production |
| Pass rozwojowy | Register bez limitu → testy izolacji (cross-user) → weryfikacja UI. **Brak przesunięć** względem major 12.1→12.2→12.3 |
| Biblioteki | Nest 12 `ConflictException` / `NotFoundException` (Context7 `/nestjs/docs.nestjs.com`: `ConflictException` → HTTP 409); Prisma `P2002` unique na `User.login`; istniejący `PasswordHasher`, Jest, Playwright |

---

## Założenia

- Normy: `SPEC-BEZPIECZENSTWO` F-7; `SPEC-KOMUNIKACJA` F-2, F-3; `SPEC-FRONTEND` F-9; `SPEC-PERSISTENCE` F-3, F-6; `SPEC-TESTY` F-1, F-2, F-4, F-6.
- Stan wyjściowy (po Fazie 7): register production-only, hash, **bez** cookies na sukcesie; **limit 1** w `AuthService.register` (`user.count() > 0` + Serializable). UI: zakładka register aktywna tylko przy `NODE_ENV=production`; copy bez limitu 1 (tylko „Rejestracja dostępna tylko w production.”).
- Stan wyjściowy izolacji: employers / projects / tracking / intervals / sheets / export filtrują po `userId`; day-feed hub filtruje SSE po `userId`; start OAuth Sheets za `AuthGuard`. API key Bearer → `findFirst` użytkownika (jeden klucz na instancję) — **zgodnie ze SPEC**, poza tym wycinkiem.
- Konflikt register: wyłącznie kolizja unikalnego `User.login` (e-mail) → `ConflictException` / 409. Komunikat może pozostać `"User already registered"` (bez osobnego kodu limitu).
- Po dropie limitu: **bez** `count()` i **bez** Serializable — wystarczy `user.create` + catch `P2002` (unikalność DB).
- Typy: `AuthUser.id` brandowane; bez `any`. Frontend v1: bez unitów komponentów (`SPEC-TESTY` F-4).
- Testy: unit + integracja api; istniejący Playwright `register-inactive` zostaje; bez obowiązkowego E2E production multi-register w CI (gate `NODE_ENV`).

---

## FAZA 1 — API register bez limitu 1

Mapowanie: major 12.1.

### KROK 1 — `AuthService.register`: drop limitu + unity

**Status:** `W_TRAKCIE`

**Cel:** Kolejne unikalne konta w production powstają; konflikt tylko przy kolizji e-mail/login (`SPEC-BEZPIECZENSTWO` F-7, `docs/auth_security.md`, major 12.1). Gate `NODE_ENV` i brak cookies bez zmian.

**Artefakty:**

- Zmiana: `apps/api/src/auth/auth.service.ts`
- Zmiana: `apps/api/src/auth/auth.service.spec.ts`

**Implementacja**

#### `auth.service.ts` — `register`

```typescript
// teraz
async register(email: string, password: string): Promise<AuthUser> {
  if (process.env.NODE_ENV !== "production") {
    throw new NotFoundException();
  }

  const passwordHash = await this.hasher.hash(password);

  try {
    const user = await this.prisma.$transaction(
      async (tx) => {
        const existing = await tx.user.count();
        if (existing > 0) {
          throw new ConflictException("User already registered");
        }
        return tx.user.create({
          data: { login: email, passwordHash },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    return { id: asUserId(user.id), login: user.login };
  } catch (err) {
    if (err instanceof ConflictException) {
      throw err;
    }
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      (err.code === "P2034" || err.code === "P2002")
    ) {
      throw new ConflictException("User already registered");
    }
    throw err;
  }
}

// zamień na
async register(email: string, password: string): Promise<AuthUser> {
  if (process.env.NODE_ENV !== "production") {
    throw new NotFoundException();
  }

  const passwordHash = await this.hasher.hash(password);

  try {
    const user = await this.prisma.user.create({
      data: { login: email, passwordHash },
    });
    return { id: asUserId(user.id), login: user.login };
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      throw new ConflictException("User already registered");
    }
    throw err;
  }
}
```

Usuń nieużywany import `Prisma.TransactionIsolationLevel` jeśli po zmianie nie ma innych odwołań w pliku (sam typ `Prisma` zostaje przez `PrismaClientKnownRequestError`).

#### `auth.service.spec.ts` — describe `auth_register`

```typescript
// teraz — helper oparty o count + transaction
function prismaForRegister(opts: {
  count: number;
  created?: { id: string; login: string; passwordHash: string };
}) {
  const create = jest.fn(
    async (args: { data: { login: string; passwordHash: string } }) => {
      if (!opts.created) {
        throw new Error("create not expected");
      }
      return { ...opts.created, login: args.data.login };
    },
  );
  return {
    create,
    $transaction: jest.fn(
      async (
        fn: (tx: unknown) => Promise<unknown>,
        _options?: { isolationLevel?: string },
      ) => {
        const tx = {
          user: {
            count: jest.fn(async () => opts.count),
            create,
          },
        };
        return fn(tx);
      },
    ),
  };
}

// zamień na — mock create na prisma.user (bez count / $transaction)
function prismaForRegister(opts: {
  created?: { id: string; login: string; passwordHash: string };
  onCreate?: (args: {
    data: { login: string; passwordHash: string };
  }) => Promise<never> | never;
}) {
  const create = jest.fn(
    async (args: { data: { login: string; passwordHash: string } }) => {
      if (opts.onCreate) {
        await opts.onCreate(args);
      }
      if (!opts.created) {
        throw new Error("create not expected");
      }
      return { ...opts.created, login: args.data.login };
    },
  );
  return {
    user: { create },
  };
}
```

Testy w tym samym describe — zamień scenariusze:

```typescript
// teraz
it("creates first user in production with hashed password", async () => {
  process.env.NODE_ENV = "production";
  const created = { /* ... */ };
  const prisma = prismaForRegister({ count: 0, created });
  // ... expect prisma.$transaction ... Serializable
});

it("rejects second user with ConflictException", async () => {
  process.env.NODE_ENV = "production";
  const prisma = prismaForRegister({ count: 1 });
  // expect ConflictException; create not called
});

it("maps serialization failure to ConflictException", async () => {
  // P2034 via $transaction
});

// zamień na
it("creates user in production with hashed password", async () => {
  process.env.NODE_ENV = "production";
  const created = {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    login: "owner@example.com",
    passwordHash: "hash",
  };
  const prisma = prismaForRegister({ created });
  const service = new AuthService(prisma as never);
  const user = await service.register("owner@example.com", "secret12");
  expect(user).toEqual({
    id: created.id,
    login: "owner@example.com",
  });
  expect(prisma.user.create).toHaveBeenCalledWith({
    data: {
      login: "owner@example.com",
      passwordHash: expect.any(String),
    },
  });
  const storedHash = (
    prisma.user.create.mock.calls[0] as [
      { data: { login: string; passwordHash: string } },
    ]
  )[0].data.passwordHash;
  expect(storedHash).not.toBe("secret12");
  expect(storedHash.length).toBeGreaterThan(0);
});

it("allows another user when accounts already exist", async () => {
  process.env.NODE_ENV = "production";
  const created = {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    login: "second@example.com",
    passwordHash: "hash",
  };
  const prisma = prismaForRegister({ created });
  const service = new AuthService(prisma as never);
  const user = await service.register("second@example.com", "secret12");
  expect(user.login).toBe("second@example.com");
  expect(prisma.user.create).toHaveBeenCalled();
});

it("maps unique login conflict to ConflictException", async () => {
  process.env.NODE_ENV = "production";
  const prisma = prismaForRegister({
    onCreate: () => {
      throw new Prisma.PrismaClientKnownRequestError("unique", {
        code: "P2002",
        clientVersion: "test",
        meta: { target: ["login"] },
      });
    },
  });
  const service = new AuthService(prisma as never);
  await expect(
    service.register("owner@example.com", "secret12"),
  ).rejects.toBeInstanceOf(ConflictException);
});

it("is unavailable outside production", async () => {
  process.env.NODE_ENV = "development";
  const prisma = prismaForRegister({});
  const service = new AuthService(prisma as never);
  await expect(
    service.register("owner@example.com", "secret12"),
  ).rejects.toBeInstanceOf(NotFoundException);
});
```

Usuń test `maps serialization failure to ConflictException` (P2034) — po dropie Serializable nie ma ścieżki.

**Biblioteki / API:** Nest `ConflictException` → 409 (Context7 `/nestjs/docs.nestjs.com`). Prisma `P2002` na `@unique` `User.login`.

**Testy:** jak wyżej w tym kroku.

**DoD kroku:**

- Unit: drugie konto (osobny e-mail) przechodzi; `P2002` → `ConflictException`; poza production → `NotFoundException`.
- Brak `user.count()` / limitu 1 w `register`.
- Sukces register nadal **nie** ustawia cookies (bez zmian w metodzie).

---

### KROK 2 — Integracja: drugie konto OK + kolizja e-mail

**Status:** `W_TRAKCIE`

**Cel:** HTTP potwierdza major 12.1 / `SPEC-BEZPIECZENSTWO` checklist: druga rejestracja z innym e-mailem → 201; ten sam e-mail → 409.

**Artefakty:**

- Zmiana: `apps/api/test/integration/auth-register.integration.spec.ts`

**Implementacja**

```typescript
// teraz
it("integration_register_second_user_conflict", async () => {
  process.env.NODE_ENV = "production";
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

// zamień na
it("integration_register_second_unique_user_succeeds", async () => {
  process.env.NODE_ENV = "production";
  // poprzedni test zostawił owner@example.com — albo upewnij się wipe+pierwszy user w tym describe
  const res = await fetch(`${baseUrl}/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      email: "second@example.com",
      password: "secret12",
    }),
  });
  expect(res.status).toBe(201);
  const jar = cookieJarFromResponse(res);
  expect(hasCookie(jar, ACCESS_COOKIE)).toBe(false);
  expect(hasCookie(jar, REFRESH_COOKIE)).toBe(false);

  const row = await prisma.user.findUnique({
    where: { login: "second@example.com" },
  });
  expect(row).toBeTruthy();
});

it("integration_register_duplicate_email_conflict", async () => {
  process.env.NODE_ENV = "production";
  const res = await fetch(`${baseUrl}/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      email: "owner@example.com",
      password: "other-secret",
    }),
  });
  expect(res.status).toBe(409);
  const body = (await res.json()) as { statusCode: number; message: string };
  expect(body.statusCode).toBe(409);
});
```

Kolejność w pliku: po `integration_register_production_creates_user_without_session_cookies` (zostawia `owner@…`), potem `second_unique` (201), potem `duplicate_email` (409 na `owner@…`). Test `unavailable_outside_production` bez zmian merytorycznych.

**DoD kroku:**

- Integracja: 2 unikalne e-maile → dwa wiersze User; duplikat → 409 + envelope; poza production → 404.
- `pnpm` testy api obejmujące ten plik przechodzą.

---

#### Propozycja commit message

```text
feat(auth): allow multiple production registrations

Drop the single-user count gate so only unique login collisions return 409.
```

---

## FAZA 2 — Izolacja list i mutacji per `userId`

Mapowanie: major 12.2.

### KROK 1 — Audyt ścieżek + łatanie luk

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Chronione zasoby nie ujawniają / nie mutują danych innego `userId` (`SPEC-KOMUNIKACJA` F-3, `SPEC-BEZPIECZENSTWO`, `SPEC-PERSISTENCE` F-3, major 12.2).

**Artefakty (oczekiwane odczyty; zmiany tylko przy luce):**

- Odczyt: `employers.service.ts`, `projects.service.ts`, `tracking.service.ts`, `intervals.service.ts`, `sheets.service.ts`, `export.service.ts`, `day-feed.hub.ts` / controller, `sheets-oauth.controller.ts` (`start` + `AuthGuard`)
- Zmiana: wyłącznie plik z luką (filtr `userId` / `findOwned`), jeśli audyt coś znajdzie

**Implementacja**

Checklist audytu (oznacz w PR / notatce implementacji):

| Powierzchnia | Oczekiwanie |
|--------------|-------------|
| Employers list/get/create/update/remove | `where: { userId }` / `findOwned` |
| Projects list/get/create/update/remove | `where: { userId }`; employer obcy → 404 |
| Tracking start/pause/resume/stop/active | `userId` + projekt owned |
| Intervals list | `tracking: { userId }` |
| Sheets list/remove | `where: { userId }` |
| Export buildXlsx | `tracking: { userId }` |
| Day-feed SSE | `hub.stream(user.id)` + filter po `userId` |
| OAuth Sheets `start` | `AuthGuard` (subject = sesja) |

**Poza tym krokiem (nie „łatać” tu):** `AuthService.userFromApiAccessKey` → pierwszy user — norma `SPEC-BEZPIECZENSTWO` F-3 (jeden klucz na instancję).

Jeśli audyt **nie** znajdzie luki: **zero** diffu aplikacji w tym kroku — tylko potwierdzenie w DoD.

**DoD kroku:**

- Checklist przejrzana; każda luka naprawiona filtrem `userId` / `findOwned` (bez nowych warstw authz).
- Brak zmiany zachowania API key.

---

### KROK 2 — Testy cross-user

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Dowód izolacji: request usera A nie zwraca / nie mutuje zasobów B (`SPEC-TESTY` F-1/F-2, major 12.2).

**Artefakty:**

- Zmiana: `apps/api/src/employers/employers.service.spec.ts` (unit cross-user)
- Nowy lub zmiana: `apps/api/test/integration/user-isolation.integration.spec.ts` (preferuj **nowy** plik — czytelniejszy niż rozrost auth-register)

**Implementacja**

#### Unit — dopisek do `employers.service.spec.ts`

```typescript
describe("employer_isolation_per_userId", () => {
  it("list and get do not expose another users employer", async () => {
    const { service } = createHarness();
    const owned = await service.create("user-1", "Acme");
    await service.create("user-2", "Other Co");

    const listFor1 = await service.list("user-1");
    expect(listFor1.map((e) => e.id)).toEqual([owned.id]);

    await expect(service.get("user-2", owned.id)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
```

Dodaj import `NotFoundException` z `@nestjs/common` obok istniejącego `ConflictException`.

#### Integracja — nowy plik `apps/api/test/integration/user-isolation.integration.spec.ts`

Kompletny szkic (wzór bootstrapu jak `auth-register.integration.spec.ts`: `AppModule`, cookieParser, ValidationPipe, HttpEnvelopeFilter, `wipe` poddrzewa userów):

```typescript
import { PasswordHasher } from "@nestjs/authentication";
import { ValidationPipe, type INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import cookieParser from "cookie-parser";
import { AppModule } from "../../src/app.module";
import { ACCESS_COOKIE } from "../../src/auth/auth.constants";
import { HttpEnvelopeFilter } from "../../src/common/http-exception.filter";
import { PrismaService } from "../../src/prisma/prisma.service";

function cookieJarFromResponse(res: Response): string {
  const headers = res.headers as Headers & { getSetCookie?: () => string[] };
  const setCookies: string[] =
    typeof headers.getSetCookie === "function"
      ? [...headers.getSetCookie()]
      : [];
  if (setCookies.length === 0) {
    const single = res.headers.get("set-cookie");
    if (single) {
      setCookies.push(single);
    }
  }
  return setCookies
    .map((c) => c.split(";")[0]?.trim())
    .filter((c): c is string => Boolean(c))
    .join("; ");
}

describe("user isolation", () => {
  let app: INestApplication;
  let baseUrl: string;
  let prisma: PrismaService;
  const previousEnv = process.env.NODE_ENV;

  async function wipeUsersSubtree(): Promise<void> {
    await prisma.trackingInterval.deleteMany();
    await prisma.tracking.deleteMany();
    await prisma.sheet.deleteMany();
    await prisma.project.deleteMany();
    await prisma.employer.deleteMany();
    await prisma.user.deleteMany();
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalFilters(new HttpEnvelopeFilter());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.listen(0, "127.0.0.1");
    baseUrl = await app.getUrl();
    prisma = app.get(PrismaService);
  }, 60_000);

  afterAll(async () => {
    process.env.NODE_ENV = previousEnv;
    if (prisma) {
      await wipeUsersSubtree();
    }
    if (app) {
      await app.close();
    }
  });

  it("integration_user_a_cannot_list_employer_of_user_b", async () => {
    process.env.NODE_ENV = "production";
    await wipeUsersSubtree();

    const regA = await fetch(`${baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "a@example.com", password: "secret12" }),
    });
    expect(regA.status).toBe(201);
    const regB = await fetch(`${baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "b@example.com", password: "secret12" }),
    });
    expect(regB.status).toBe(201);

    const loginA = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ login: "a@example.com", password: "secret12" }),
    });
    const jarA = cookieJarFromResponse(loginA);
    expect(jarA.includes(`${ACCESS_COOKIE}=`)).toBe(true);

    const createEmp = await fetch(`${baseUrl}/employers`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: jarA,
      },
      body: JSON.stringify({ name: "Only A" }),
    });
    expect(createEmp.status).toBe(201);
    const emp = (await createEmp.json()) as { id: string };

    const loginB = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ login: "b@example.com", password: "secret12" }),
    });
    const jarB = cookieJarFromResponse(loginB);

    const listB = await fetch(`${baseUrl}/employers`, {
      headers: { cookie: jarB },
    });
    expect(listB.status).toBe(200);
    const items = (await listB.json()) as Array<{ id: string }>;
    expect(items.map((e) => e.id)).not.toContain(emp.id);

    const getB = await fetch(`${baseUrl}/employers/${emp.id}`, {
      headers: { cookie: jarB },
    });
    expect(getB.status).toBe(404);
  });
});
```

Uwaga: jeśli endpoint create employer zwraca inny status / kształt body — dopasuj do istniejącego kontraktu kontrolera (bez zmiany API „przy okazji”). Po teście przywróć seed jak w innych plikach integracyjnych, jeśli suite CI tego wymaga (wzoruj `afterAll` z `auth-register.integration.spec.ts`).

Sheets już ma unit izolacji listy (`sheets_list_returns_…`) — nie dubluj hurtowo; employers + jedna integracja HTTP wystarczają jako dowód reprezentatywny.

**DoD kroku:**

- Unit employers: A nie widzi / nie getuje pracodawcy B.
- Integracja: dwa konta przez register → employer A niewidoczny dla sesji B (list + get 404).
- Istniejące zielone testy sheets/tracking izolacji nie zepsute.

---

#### Propozycja commit message

```text
test(api): prove per-user isolation on employers

Lock the multi-user contract with unit and HTTP checks that user B cannot see A's catalog.
```

(Jeśli KROK 1 wprowadzi realną łatę w serwisie: zmień `type` na `fix` i dopisz jedno zdanie body o luce.)

---

## FAZA 3 — UI bez „tylko pierwsze konto”

Mapowanie: major 12.3.

### KROK 1 — Weryfikacja copy/UX register

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Formularz register w production pozostaje aktywny dla kolejnych osób; UX bez założenia limitu 1 (`SPEC-FRONTEND` F-9, `docs/frontend_ux.md`, major 12.3).

**Artefakty:**

- Odczyt: `apps/frontend/src/components/login-form.tsx`, `apps/frontend/src/app/page.tsx`
- Odczyt: `apps/frontend/e2e/register-inactive.spec.ts`
- Zmiana: tylko gdy audyt znajdzie copy/gate limitu 1 (stan wyjściowy: **brak** takiego copy)

**Implementacja**

Stan oczekiwany (już w repo — potwierdź, nie przepisywać na zapas):

- `registrationEnabled={process.env.NODE_ENV === "production"}` na `LoginForm`.
- Submit register disabled poza production; hint: „Rejestracja dostępna tylko w production.”
- Brak tekstów w stylu „tylko pierwsze konto” / „limit użytkowników”.
- Po sukcesie: tab login + `router.push("/")` bez sesji (bez zmian).

Jeśli pojawi się copy limitu 1 — usuń / zamień na neutralne (bez nowych komponentów).

E2E: istniejący `register-inactive.spec.ts` zostaje (`SPEC-TESTY` F-6). **Bez** nowego Playwright production multi-register w CI (wymagałby `NODE_ENV=production` na stacku E2e) — pokrycie multi-register = FAZA 1 integracja api.

**DoD kroku:**

- Production: zakładka register aktywna (pola + submit enabled gdy `registrationEnabled`).
- Non-production: e2e inactive nadal zielony.
- Brak UX zakładającego max 1 konto.

---

#### Propozycja commit message

```text
chore(frontend): confirm register UX allows multiple accounts

Keep production registration open without single-account copy; no behavior change when audit is clean.
```

(Jeśli diff UI = 0: wolno pominąć osobny commit frontu i domknąć weryfikację w nocie PR / DoD — nie wymuszaj pustego commita.)

---

## Weryfikacja wycinka

| Kryterium | Dowód |
|-----------|--------|
| Drugie unikalne konto w production | Unit + integracja FAZA 1 |
| Kolizja e-mail → 409 | Unit P2002 + integracja duplicate |
| Register poza production niedostępny | Bez zmian; testy istniejące |
| Izolacja employers (reprezentatywna) | Unit + integracja FAZA 2 |
| Pozostałe powierzchnie scoped | Checklist FAZA 2 KROK 1 |
| UI bez limitu 1 | Audyt FAZA 3; e2e non-prod |
| Zgodność docs/SPEC | `auth_security`, `dokumentacja_komunikacji`, SPEC-BEZPIECZENSTWO F-7, SPEC-KOMUNIKACJA F-2/F-3, SPEC-FRONTEND F-9 |
| Poza zakresem nietknięte | F9, F13, API key multi-user, SaaS |

---

## Ślad do major (po implementacji — informacyjnie)

| Pozycja major | Po implementacji |
|---------------|------------------|
| Faza 12 | `WYKONANY` |
| Krok 12.1 | `WYKONANY` |
| Krok 12.2 | `WYKONANY` |
| Krok 12.3 | `WYKONANY` |

Ten skill **nie** zmienia pliku major. Milestone’ów między Fazą 11 a 12 brak.
