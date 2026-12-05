# Time Tracking App — feature plan: Faza 14 polityka hasła

**Kotwica major:** Faza 14 — Polityka hasła przy rejestracji (kroki 14.1–14.3)  
**Źródła:** `docs/auth_security.md`, `docs/frontend_ux.md`, `docs/dokumentacja_komunikacji.md`, `docs/testy.md`; `spec/SPEC-BEZPIECZENSTWO.md` F-8, `SPEC-FRONTEND.md` F-9, `SPEC-KOMUNIKACJA.md` F-2/F-4, `SPEC-GRANICE.md` F-5, `SPEC-TESTY.md`; major `time-tracking-app_major_plan.md`  
**Plik:** `feature-plans/time-tracking-app_feature_plan_faza-14-password-policy.md`  
**Statusy kroków:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

**Uwaga wejścia:** Faza 9 major ma status `ODŁOŻONA` — świadoma decyzja zleceniodawcy; ten wycinek **nie** zależy od mutacji Tracking / sync wierszy Sheets.

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Cała Faza 14 major: SoT walidacji hasła na `POST /auth/register` → lustrzana BFF/UI → login bez złożoności + regresja |
| Poza zakresem | Faza 15 (Google login), forced reset haseł, zmiana limitu kont, Faza 9, MFA |
| Pass rozwojowy | Pure helper w shared **przed** DTO i Zod; update fixture’ów register w FAZA 1 (hasła zgodne z polityką). **Brak przesunięć** między fazami major |
| Biblioteki | `class-validator` ^0.14 (`ValidateBy` / `registerDecorator` — Context7 `/typestack/class-validator` v0.14.x); Zod ^4.1.12 (wzór `refine` + `error` z istniejącego BFF register — bez osobnego Context7 przez limit wywołań) |

---

## Założenia

- Normy: `SPEC-BEZPIECZENSTWO` F-8; `SPEC-FRONTEND` F-9; `SPEC-KOMUNIKACJA` F-2, F-4; `SPEC-GRANICE` F-5 (**zakaz** Zod/class-validator w `packages/shared`).
- Polityka (`docs/auth_security.md`): długość **12–32**; ≥1 cyfra `0-9`; ≥1 `A-Z`; ≥1 znak z ``!@#$%^&*()_+-=[]{}|;:,.<>?``; klasy ASCII dla litery/cyfry w sensie wymaganych zbiorów; **bez** wymogu małej litery; klasy nie zastępują się.
- API = SoT (ValidationPipe → envelope 400); 409 wyłącznie kolizja e-mail/login.
- BFF **lustrzuje** tę samą pure funkcję; UI: hint + client-side reject przed fetch.
- `POST /auth/login` / `LoginDto` / BFF login: **bez** reguł F-8; seed `demo1234` nadal loguje.
- Fixture rejestracji w testach: stała zgodna z polityką, np. `RegPassword1!` (zamiast `secret12` na ścieżkach sukcesu / 409).
- Typy: bez `any`; jawne typy na eksportach shared; DTO jak dziś.

---

## FAZA 1 — API: SoT walidacji hasła

Mapowanie: major 14.1.

### KROK 1 — Pure helper w shared + `RegisterDto`

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Jedna egzekwowalna reguła polityki w shared (bez walidatorów HTTP); `RegisterDto` odrzuca naruszenie **przed** `PasswordHasher` / DB (`SPEC-BEZPIECZENSTWO` F-8, `SPEC-GRANICE` F-5, major 14.1).

**Artefakty:**

- Nowy: `packages/shared/src/password/register-password-policy.ts`
- Nowy: `packages/shared/src/password/index.ts`
- Nowy: `packages/shared/src/password/register-password-policy.spec.ts`
- Zmiana: `packages/shared/src/index.ts` (re-export)
- Zmiana: `packages/shared/src/shared_package_exports_resolvable.spec.ts`
- Zmiana: `apps/api/src/auth/dto/register.dto.ts`

**Implementacja**

#### Nowy plik — `packages/shared/src/password/register-password-policy.ts`

```typescript
/** Allowed special characters for register password policy (docs/auth_security). */
export const REGISTER_PASSWORD_SPECIALS = "!@#$%^&*()_+-=[]{}|;:,.<>?";

export const REGISTER_PASSWORD_MIN_LENGTH = 12;
export const REGISTER_PASSWORD_MAX_LENGTH = 32;

/**
 * Register-only password policy: length 12–32, ≥1 digit 0-9, ≥1 A-Z,
 * ≥1 special from REGISTER_PASSWORD_SPECIALS. No lowercase requirement.
 */
export function meetsRegisterPasswordPolicy(password: string): boolean {
  if (
    password.length < REGISTER_PASSWORD_MIN_LENGTH ||
    password.length > REGISTER_PASSWORD_MAX_LENGTH
  ) {
    return false;
  }

  let hasDigit = false;
  let hasUpper = false;
  let hasSpecial = false;

  for (const ch of password) {
    if (ch >= "0" && ch <= "9") {
      hasDigit = true;
    } else if (ch >= "A" && ch <= "Z") {
      hasUpper = true;
    } else if (REGISTER_PASSWORD_SPECIALS.includes(ch)) {
      hasSpecial = true;
    }
  }

  return hasDigit && hasUpper && hasSpecial;
}
```

#### Nowy plik — `packages/shared/src/password/index.ts`

```typescript
export {
  REGISTER_PASSWORD_MAX_LENGTH,
  REGISTER_PASSWORD_MIN_LENGTH,
  REGISTER_PASSWORD_SPECIALS,
  meetsRegisterPasswordPolicy,
} from "./register-password-policy";
```

#### Zmiana — `packages/shared/src/index.ts`

**teraz** (koniec pliku, po day-feed):

```typescript
export type { DayFeedEvent, DayFeedInterval } from "./day-feed";
```

**zamień na:**

```typescript
export type { DayFeedEvent, DayFeedInterval } from "./day-feed";

export {
  REGISTER_PASSWORD_MAX_LENGTH,
  REGISTER_PASSWORD_MIN_LENGTH,
  REGISTER_PASSWORD_SPECIALS,
  meetsRegisterPasswordPolicy,
} from "./password";
```

#### Zmiana — `apps/api/src/auth/dto/register.dto.ts`

**teraz:**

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

**zamień na:**

```typescript
import { meetsRegisterPasswordPolicy } from "@time-tracking/shared";
import { IsEmail, IsString, ValidateBy } from "class-validator";

const REGISTER_PASSWORD_MESSAGE =
  "Password must be 12-32 characters with at least one digit, one A-Z letter, and one allowed special character";

function IsRegisterPassword() {
  return ValidateBy({
    name: "isRegisterPassword",
    validator: {
      validate: (value: unknown): boolean =>
        typeof value === "string" && meetsRegisterPasswordPolicy(value),
      defaultMessage: (): string => REGISTER_PASSWORD_MESSAGE,
    },
  });
}

export class RegisterDto {
  @IsEmail()
  email!: string;

  @IsString()
  @IsRegisterPassword()
  password!: string;
}
```

Źródło API: Context7 `/typestack/class-validator` — custom validator (`ValidateBy` / `registerDecorator` / `ValidatorConstraint`); tu cienki `ValidateBy` wołający pure helper.

**DoD kroku:**

- `meetsRegisterPasswordPolicy` w barrelu `@time-tracking/shared`.
- Request register z hasłem poniżej polityki → 400 envelope (nie 409); zgodne hasło przechodzi ValidationPipe do serwisu.
- Brak Zod/class-validator w `packages/shared`.

---

### KROK 2 — Testy shared + API (unit / integration) + fixture’y

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Obserwowalna egzekucja F-8; ścieżki sukcesu / 409 używają haseł zgodnych z polityką; słabe hasło → walidacja (`SPEC-TESTY.md`, major 14.1 DoD).

**Artefakty:**

- Nowy: `packages/shared/src/password/register-password-policy.spec.ts`
- Zmiana: `packages/shared/src/shared_package_exports_resolvable.spec.ts`
- Zmiana: `apps/api/src/auth/auth.service.spec.ts` (fixture register → zgodne hasło; serwis nadal nie waliduje polityki — DTO to SoT HTTP)
- Zmiana: `apps/api/test/integration/auth-register.integration.spec.ts`
- Zmiana: `apps/api/test/integration/user-isolation.integration.spec.ts`

**Implementacja**

#### Nowy plik — `packages/shared/src/password/register-password-policy.spec.ts`

```typescript
import {
  REGISTER_PASSWORD_SPECIALS,
  meetsRegisterPasswordPolicy,
} from "./register-password-policy";

describe("meetsRegisterPasswordPolicy", () => {
  it("accepts a compliant password", () => {
    expect(meetsRegisterPasswordPolicy("RegPassword1!")).toBe(true);
  });

  it("rejects too short", () => {
    expect(meetsRegisterPasswordPolicy("Abcdef1!xy")).toBe(false);
  });

  it("rejects too long", () => {
    expect(meetsRegisterPasswordPolicy(`${"A".repeat(31)}1!`)).toBe(false);
  });

  it("rejects missing digit", () => {
    expect(meetsRegisterPasswordPolicy("RegPassword!!")).toBe(false);
  });

  it("rejects missing uppercase", () => {
    expect(meetsRegisterPasswordPolicy("regpassword1!")).toBe(false);
  });

  it("rejects missing special from allow-list", () => {
    expect(meetsRegisterPasswordPolicy("RegPassword12")).toBe(false);
  });

  it("rejects special outside allow-list only", () => {
    expect(meetsRegisterPasswordPolicy("RegPassword1~")).toBe(false);
  });

  it("does not require lowercase", () => {
    expect(meetsRegisterPasswordPolicy("ABCDEFGHIJ1!")).toBe(true);
  });

  it("exposes the documented special set", () => {
    expect(REGISTER_PASSWORD_SPECIALS).toBe("!@#$%^&*()_+-=[]{}|;:,.<>?");
  });
});
```

#### Zmiana — `shared_package_exports_resolvable.spec.ts`

**teraz:**

```typescript
  it("exports domain primitives", () => {
    expect(SHEETS_SYNC_QUEUE).toBe("sheets.sync-row");
    expect(typeof sessionWorkDurationMs).toBe("function");
    expect(typeof currentSegmentDurationMs).toBe("function");
  });
```

**zamień na:**

```typescript
  it("exports domain primitives", () => {
    expect(SHEETS_SYNC_QUEUE).toBe("sheets.sync-row");
    expect(typeof sessionWorkDurationMs).toBe("function");
    expect(typeof currentSegmentDurationMs).toBe("function");
    expect(typeof barrel.meetsRegisterPasswordPolicy).toBe("function");
  });
```

(dopisz `meetsRegisterPasswordPolicy` do importu z `./index` albo użyj `barrel` — plik już importuje `* as barrel`).

#### Stała testowa (integration / isolation)

W plikach integration używaj:

```typescript
const REGISTER_OK = "RegPassword1!";
```

**Refaktor fixture’ów** — zamień hasła register:

| Plik | `teraz` | `zamień na` |
|------|---------|-------------|
| `auth-register.integration.spec.ts` | `"secret12"` na register/login po register | `REGISTER_OK` |
| `auth-register.integration.spec.ts` | `"other-secret"` (duplicate → 409) | `REGISTER_OK` albo `"OtherSecret1!"` (musi przejść politykę, żeby dojść do 409) |
| `user-isolation.integration.spec.ts` | `"secret12"` register + login | `REGISTER_OK` |
| `auth.service.spec.ts` | `"secret12"` w `register(...)` | `REGISTER_OK` (serwis nie egzekwuje F-8; spójność fixture) |

#### Nowy case integration — walidacja polityki

Dopisz w `auth-register.integration.spec.ts`:

```typescript
  it("integration_register_weak_password_returns_400_not_409", async () => {
    process.env.NODE_ENV = "production";
    await wipeUsersSubtree();

    const res = await registerProduction("weak@example.com", "secret12");
    expect(res.status).toBe(400);
    const body = (await res.json()) as { statusCode: number; message: string };
    expect(body.statusCode).toBe(400);
    expect(await prisma.user.count()).toBe(0);
  });
```

**Uwaga:** test `integration_register_unavailable_outside_production` musi wysłać **zgodne** hasło — inaczej ValidationPipe zwróci 400 zanim serwis rzuci 404.

**DoD kroku:**

- Unit shared: akceptacja / odrzucenia klas polityki.
- Integration: słabe hasło → 400, brak wiersza User; zgodne + unikalny e-mail → 201 bez cookies; duplicate → 409; poza production + zgodne hasło → 404.
- `pnpm test:shared` oraz `pnpm test:api` / integration w zakresie auth — zielone dla tych case’ów.

#### Propozycja commit message

```text
feat(auth): enforce register password policy before hashing

Reject weak passwords at the API boundary so complexity rules stay register-only and never reach PasswordHasher.
```

---

## FAZA 2 — BFF/UI: lustrzana walidacja + komunikaty

Mapowanie: major 14.2.

### KROK 1 — Zod BFF + hint / feedback w formularzu register

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** Production register komunikuje i egzekwuje politykę po stronie BFF/UI; submit niespełniający nie udaje sukcesu; non-production nadal nieaktywne (`SPEC-FRONTEND` F-9, `SPEC-KOMUNIKACJA` F-4, major 14.2).

**Artefakty:**

- Zmiana: `apps/frontend/src/app/api/auth/register/route.ts`
- Zmiana: `apps/frontend/src/components/login-form.tsx`

**Implementacja**

#### Zmiana — `apps/frontend/src/app/api/auth/register/route.ts`

**teraz:**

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
    error: "Passwords do not match",
    path: ["passwordConfirm"],
  });
```

**zamień na:**

```typescript
import { NextResponse } from "next/server";
import { meetsRegisterPasswordPolicy } from "@time-tracking/shared";
import { z } from "zod";
import { proxyToApi } from "@/lib/api";

const RegisterBody = z
  .object({
    email: z.string().email().min(1),
    password: z
      .string()
      .refine(meetsRegisterPasswordPolicy, {
        error:
          "Password must be 12-32 characters with digit, A-Z, and an allowed special character",
      }),
    passwordConfirm: z.string().min(1),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    error: "Passwords do not match",
    path: ["passwordConfirm"],
  });
```

(reszta `POST` bez zmian — nadal proxy tylko `email` + `password`, bez cookies).

Zod: ten sam kształt `refine` + `error` co mismatch w tym pliku (projekt: Zod ^4.1.12).

#### Zmiana — `apps/frontend/src/components/login-form.tsx`

1. Import:

```typescript
import { meetsRegisterPasswordPolicy } from "@time-tracking/shared";
```

2. W `onRegisterSubmit`, **po** checku mismatch, **przed** `setPending(true)`:

```typescript
    if (!meetsRegisterPasswordPolicy(regPassword)) {
      setError(
        "Hasło: 12–32 znaków, co najmniej 1 cyfra, 1 wielka litera (A–Z) i 1 znak specjalny z listy !@#$%^&*()_+-=[]{}|;:,.<>?",
      );
      return;
    }
```

3. Pod polem hasła (gdy `registrationEnabled`), hint:

```tsx
            <p className="text-[0.85rem] text-muted-foreground">
              12–32 znaków; cyfra; wielka litera A–Z; znak z !@#$%^&*()_+-=[]{}|;:,.<>?
            </p>
```

Login tab / pola login: **bez** zmian reguł złożoności.

**DoD kroku:**

- BFF: body ze słabym hasłem → 400 lokalnie (bez udanego proxy sukcesu).
- UI production: widoczny hint; client reject przy słabym haśle; mismatch nadal działa.
- Non-production: register disabled jak dziś.

#### Propozycja commit message

```text
feat(frontend): mirror register password policy in BFF and form

Surface the same complexity rules as the API so weak passwords fail before proxy and users see clear feedback.
```

---

## FAZA 3 — Login bez złożoności + regresja

Mapowanie: major 14.3.

### KROK 1 — Potwierdzenie LoginDto / BFF login + regresja słabego hasła

**Status:** `NIE_ROZPOCZĘTY`

**Cel:** `POST /auth/login` i login UI **bez** reguł F-8; istniejące konta (seed) logują się jak dziś (`SPEC-BEZPIECZENSTWO` F-8 / „Nie wolno” na login, major 14.3).

**Artefakty:**

- Bez zmiany kontraktu: `apps/api/src/auth/dto/login.dto.ts` (pozostaje `@MinLength(4)` — **nie** polityka register)
- Bez zmiany kontraktu: `apps/frontend/src/app/api/auth/login/route.ts` (`z.string().min(4)`)
- Zmiana (test): `apps/api/test/integration/auth-register.integration.spec.ts` **albo** istniejący `api.integration.spec.ts` — jawny case regresji

**Implementacja**

#### Świadomy brak refaktoru LoginDto

`LoginDto` zostaje:

```typescript
  @IsString()
  @MinLength(4)
  password!: string;
```

**Zakaz** w tym kroku: `@IsRegisterPassword()`, `meetsRegisterPasswordPolicy` na login.

#### Test regresji (dopisz, jeśli nie pokryte wprost)

W `auth-register.integration.spec.ts` (po restore seed w `afterAll` ścieżka już zakłada SEED) — albo w `api.integration.spec.ts` przy istniejącym loginie seed:

```typescript
  it("integration_login_seed_weak_password_still_succeeds", async () => {
    process.env.NODE_ENV = "development";
    // SEED.password === "demo1234" — fails register policy, must still login
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ login: SEED.login, password: SEED.password }),
    });
    expect(res.status).toBe(200);
  });
```

(Jeśli suite register czyści DB — uruchom po `restoreSeedUser` albo w suite, które ma seed.)

**DoD kroku:**

- Grep: brak `meetsRegisterPasswordPolicy` / `IsRegisterPassword` w `login.dto.ts` i `login/route.ts`.
- Login seed `demo1234` → 200 + cookies.
- Register nadal jedynym miejscem F-8.

#### Propozycja commit message

```text
test(auth): keep login free of register password complexity rules

Prove seeded weaker passwords still authenticate so F-8 stays register-only.
```

---

## Weryfikacja wycinka

| Kryterium | Jak sprawdzić |
|-----------|----------------|
| Register słabe hasło | Integration → 400 envelope, `user.count() === 0` |
| Register zgodne + unikalny e-mail | 201, hash ≠ plaintext, brak cookies |
| Duplicate e-mail | 409 (hasło zgodne z polityką) |
| Gate production | Poza production + zgodne hasło → 404 |
| BFF/UI | Zod + client reject; hint na formularzu; non-prod disabled |
| Login | Seed / istniejące słabe hasło → sukces; LoginDto bez F-8 |
| Granice shared | Brak Zod/class-validator w `packages/shared` |
| Zgodność docs/SPEC | F-8 bezpieczeństwo, F-9 frontend, F-2/F-4 komunikacja |

**Komendy (orientacyjnie):** `pnpm test:shared`, `pnpm test:api`, `pnpm test:integration` (auth/isolation).

---

## Ślad do major (po implementacji — poza tą sesją)

| Pozycja major | Oczekiwany status po implementacji |
|---------------|-------------------------------------|
| Faza 14 | `WYKONANY` |
| Krok 14.1 | `WYKONANY` |
| Krok 14.2 | `WYKONANY` |
| Krok 14.3 | `WYKONANY` |

Ten skill **nie** zmienia major. Brak milestone między Fazą 13 a 14.

---

## Checklist jakości planu

- [x] Kotwica = cała Faza 14; ścieżka wstecz OK (Faza 9 `ODŁOŻONA` świadomie)
- [x] Nagłówki wyłącznie `FAZA` / `KROK`
- [x] Commit message EN Conventional Commits na końcu każdej fazy
- [x] Kompletny kod nowych plików; refaktory jako `teraz → zamień na`
- [x] Pass rozwojowy: helper wcześniej; fixture’y w FAZA 1
- [x] Bez odwołań do planów pomocniczych w rootcie
- [x] Major / docs / SPEC nietknięte w tej sesji
