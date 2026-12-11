# Time Tracking App — feature plan: Faza 27 (`keyHash` compact)

**Kotwica major:** Faza 27 — `ApiKeys.keyHash` bez polityki scrypt w DB (kroki 27.1–27.2).  
**Źródła:** `docs/auth_security.md`, `docs/dictionary.md`, `SPEC-BEZPIECZENSTWO.md` F-3a, `SPEC-PERSISTENCE.md` F-11, `SPEC-TESTY.md` F-2a, major Faza 27.  
**Refaktor względem:** Faza 26 / Krok 26.4 (`WYKONANY`) — zawężenie formatu persistence `keyHash`; bez przepisywania historii 26.x.

**Statusy kroków feature:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Compact `ApiKeys.keyHash` (`salt$digest`); polityka scrypt tylko w hasherze aplikacji; Bearer / F-2a |
| Major | Faza 27 (27.1 + 27.2) |
| Poza zakresem | Dual-read legacy PHC; migracja wierszy `ApiKeys`; zmiana `User.passwordHash` / F-8; nowa kolumna / typ Prisma; UI / BFF / nginx |
| Pass rozwojowy | Brak przesunięć między fazami major. KROK 2 używa helperów z KROK 1 — kolejność naturalna. |
| Biblioteki | `@nestjs/authentication` `PasswordHasher` 0.1.8 — lokalne `dist` (Context7 nie indeksuje pakietu): `hash()` → `$scrypt$ln=…,r=…,p=…$salt$hash`; `verify()` parsuje wyłącznie ten PHC. |
| Świadome odłożenie | Faza 9 major (`ODŁOŻONA`) — potwierdzone w sesji feature planu; nie blokuje wycinka. |
| Po implementacji (informacyjnie) | Major: Faza 27 / 27.1 / 27.2 → `WYKONANY` — **edycja major poza tym skillem** |

---

## Założenia

- Format zapisu: `salt$digest` (unpadded base64 jak w PHC PasswordHasher), **bez** `$scrypt$` / `ln=` / `r=` / `p=`.
- Polityka kluczy: `logN = 12`, `r = 8`, `p = 1` — jawnie w `createApiKeyHasher` / stałych; te same wartości przy rehydrate przed `verify`.
- Istniejące wiersze z pełnym PHC w `keyHash` (lokalne testy): **bez** dual-read — po wdrożeniu nie weryfikują; użytkownik tworzy klucz od nowa.
- `ApiKeysService` nadal używa `PasswordHasher`; warstwa compact to cienkie encode/decode wokół stringów.
- Typy: `string` dla encoded/compact (brak brandów — nie są wymienialne z ID domenowymi w publicznym API HTTP).

---

## FAZA 1 — `ApiKeys.keyHash` compact (major Faza 27)

### KROK 1 — Compact encode + zapis `keyHash`

**Status:** `WYKONANY`

**Cel:** Przy create `keyHash` w DB = materiał `salt$digest` bez metadanych polityki scrypt. Polityka wyłącznie w konfiguracji hashera. Odniesienie: major 27.1; `SPEC-BEZPIECZENSTWO.md` F-3a; `SPEC-PERSISTENCE.md` F-11; `docs/auth_security.md`.

**Artefakty:**

- Zmiana: `apps/api/src/api-keys/api-key-hasher.ts` (rozszerzenie o politykę jawną + helpery compact)
- Zmiana: `apps/api/src/api-keys/api-keys.service.ts` (create: strip przed zapisem)
- Zmiana: `apps/api/src/api-keys/api-key-hasher.spec.ts` (roundtrip compact)

**Biblioteki / API:** `@nestjs/authentication` 0.1.8 — lokalne `password-hasher.service.js`: `hash` zawsze zwraca PHC; `verify` wymaga PHC (`FORMAT`). Context7: brak indeksu pakietu → fallback lokalny.

#### Refaktor — `api-key-hasher.ts` (plik cały → zamień na)

**Teraz:**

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

**Zamień na:**

```typescript
import { PasswordHasher } from "@nestjs/authentication";

/** Osobna polityka względem haseł UI (`AuthService` = logN 14). */
export const API_KEY_HASHER_LOG_N = 12;
/** Defaults PasswordHasher — jawne, bo compact w DB nie niesie polityki. */
export const API_KEY_HASHER_R = 8;
export const API_KEY_HASHER_P = 1;

const PHC_POLICY_PREFIX = /^\$scrypt\$ln=\d{1,2},r=\d{1,3},p=\d{1,3}\$/;

export type ApiKeyHasherPolicy = {
  logN: number;
  r: number;
  p: number;
};

export function apiKeyHasherPolicy(
  logN: number = API_KEY_HASHER_LOG_N,
): ApiKeyHasherPolicy {
  return { logN, r: API_KEY_HASHER_R, p: API_KEY_HASHER_P };
}

export function createApiKeyHasher(
  logN: number = API_KEY_HASHER_LOG_N,
): PasswordHasher {
  const { r, p } = apiKeyHasherPolicy(logN);
  return new PasswordHasher({ logN, r, p });
}

/**
 * PHC z `PasswordHasher.hash` → materiał `salt$digest` (bez `$scrypt$` / ln/r/p).
 * Unexpected encoding → throw (błąd programisty przy create).
 */
export function toCompactKeyHash(encoded: string): string {
  if (!PHC_POLICY_PREFIX.test(encoded)) {
    throw new Error("unexpected api key hash encoding");
  }
  return encoded.replace(PHC_POLICY_PREFIX, "");
}

/**
 * Compact z DB → PHC pod `PasswordHasher.verify`.
 * Legacy PHC / ślad polityki w kolumnie → `undefined` (verify jak unknown; bez dual-read).
 */
export function toEncodedKeyHash(
  compact: string,
  policy: ApiKeyHasherPolicy = apiKeyHasherPolicy(),
): string | undefined {
  if (
    compact.length === 0 ||
    compact.includes("$scrypt$") ||
    /(?:^|[,$])ln=/.test(compact)
  ) {
    return undefined;
  }
  const { logN, r, p } = policy;
  return `$scrypt$ln=${logN},r=${r},p=${p}$${compact}`;
}
```

#### Refaktor — `api-keys.service.ts` (create)

**Teraz:**

```typescript
    const { keyId, plaintext } = generateApiKeyPlaintext();
    const keyHash = await this.hasher.hash(plaintext);
```

**Zamień na:**

```typescript
    const { keyId, plaintext } = generateApiKeyPlaintext();
    const keyHash = toCompactKeyHash(await this.hasher.hash(plaintext));
```

Dodaj import: `toCompactKeyHash` (oraz w KROK 2: `toEncodedKeyHash`, `apiKeyHasherPolicy`) z `./api-key-hasher`.

Kolejność w kroku: najpierw helpery w `api-key-hasher.ts`, potem create w serwisie, potem unit hasher.

#### Testy — `api-key-hasher.spec.ts` (plik cały → zamień na)

```typescript
import {
  apiKeyHasherPolicy,
  createApiKeyHasher,
  toCompactKeyHash,
  toEncodedKeyHash,
} from "./api-key-hasher";
import { generateApiKeyPlaintext } from "./api-key-plaintext";

describe("api key hasher policy", () => {
  it("hashes PHC then compact round-trips verify without policy in compact", async () => {
    const logN = 10;
    const hasher = createApiKeyHasher(logN);
    const policy = apiKeyHasherPolicy(logN);
    const { plaintext } = generateApiKeyPlaintext();
    const encoded = await hasher.hash(plaintext);
    expect(encoded.startsWith(`$scrypt$ln=${logN},`)).toBe(true);

    const compact = toCompactKeyHash(encoded);
    expect(compact.includes("$scrypt$")).toBe(false);
    expect(compact.includes("ln=")).toBe(false);
    expect(compact.split("$")).toHaveLength(2);

    const rehydrated = toEncodedKeyHash(compact, policy);
    expect(rehydrated).toBe(encoded);
    await expect(hasher.verify(plaintext, rehydrated)).resolves.toBe(true);
    await expect(hasher.verify("wrong", rehydrated)).resolves.toBe(false);
  });

  it("rejects legacy PHC stored as compact (no dual-read)", () => {
    const legacy =
      "$scrypt$ln=10,r=8,p=1$AAAAAAAAAAAAAAAAAAAAAA$BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB";
    expect(toEncodedKeyHash(legacy)).toBeUndefined();
  });
});
```

**DoD kroku:**

- Po create wiersz `ApiKeys.keyHash` nie zawiera `$scrypt$` ani `ln=` (unit roundtrip + asercja w KROK 2 na integracji).
- Brak nowej kolumny / zmiany typu Prisma.
- `User.passwordHash` / polityka haseł UI nietknięte.

---

### KROK 2 — Verify Bearer + regresja + F-2a

**Status:** `WYKONANY`

**Cel:** Bearer: lookup O(1) po `keyId` + `verify` na PHC zbudowanym z compact + polityki aplikacji. Cookie bez regresji. Asercja F-2a na persistence po create. Odniesienie: major 27.2; `SPEC-TESTY.md` F-2a; `SPEC-BEZPIECZENSTWO.md` F-3a.

**Artefakty:**

- Zmiana: `apps/api/src/api-keys/api-keys.service.ts` (`userIdFromBearerPlaintext`)
- Zmiana: `apps/api/src/api-keys/api-keys.service.spec.ts` (opcjonalnie: create przekazuje compact do Prisma)
- Zmiana: `apps/api/test/integration/api.integration.spec.ts` (F-2a na `keyHash` po create)

#### Refaktor — `api-keys.service.ts` (pola + verify)

**Teraz:**

```typescript
export class ApiKeysService {
  private readonly hasher = createApiKeyHasher();

  constructor(private readonly prisma: PrismaService) {}
```

**Zamień na:**

```typescript
export class ApiKeysService {
  private readonly hasher = createApiKeyHasher();
  private readonly hasherPolicy = apiKeyHasherPolicy();

  constructor(private readonly prisma: PrismaService) {}
```

**Teraz** (`userIdFromBearerPlaintext`):

```typescript
    const row = await this.prisma.apiKey.findUnique({
      where: { id: parsed.keyId },
      select: { keyHash: true, userId: true },
    });
    const ok = await this.hasher.verify(
      parsed.plaintext,
      row?.keyHash ?? undefined,
    );
```

**Zamień na:**

```typescript
    const row = await this.prisma.apiKey.findUnique({
      where: { id: parsed.keyId },
      select: { keyHash: true, userId: true },
    });
    const encoded = row?.keyHash
      ? toEncodedKeyHash(row.keyHash, this.hasherPolicy)
      : undefined;
    const ok = await this.hasher.verify(parsed.plaintext, encoded);
```

Importy z `./api-key-hasher`: `createApiKeyHasher`, `apiKeyHasherPolicy`, `toCompactKeyHash`, `toEncodedKeyHash`.

#### Testy — unit serwisu (dopisek w istniejącym `create` test)

W teście `create returns meta + plaintext…`, po `service.create`:

```typescript
    const createArg = apiKey.create.mock.calls[0]?.[0] as {
      data: { keyHash: string };
    };
    expect(createArg.data.keyHash.includes("$scrypt$")).toBe(false);
    expect(createArg.data.keyHash.includes("ln=")).toBe(false);
```

(`mock.calls` — zgodnie z `jest.fn` już używanym w pliku; dostosuj dostęp do args, jeśli wrapper mocka w projekcie jest inny.)

#### Testy — integracja F-2a

W `integration_api_keys_cookie_crud_and_bearer_auth`, zaraz po udanym create (gdy masz `created.keyId`):

```typescript
    const stored = await prisma.apiKey.findUnique({
      where: { id: created.keyId },
      select: { keyHash: true },
    });
    expect(stored?.keyHash).toBeTruthy();
    expect(stored!.keyHash.includes("$scrypt$")).toBe(false);
    expect(stored!.keyHash.includes("ln=")).toBe(false);
```

Istniejące asercje Bearer (`/auth/me`, `/tracking/active`, Bearer na `/api-keys` → 401, zły Bearer → 401) **zostają** — to regresja 27.2.

**DoD kroku:**

- Poprawny Bearer chroni zasoby; zły → 401; Bearer na `/api-keys*` → 401.
- Po create `keyHash` w DB bez `$scrypt$` / `ln=` (F-2a).
- Cookie CRUD kluczy bez regresji.

---

#### Propozycja commit message

```text
feat(api-keys): store compact keyHash without scrypt policy in DB

Keep scrypt parameters only in the app hasher config and rehydrate PHC at verify so Bearer lookup stays O(1) after keyId parse.
```

---

## Weryfikacja wycinka

| Kryterium | Dowód |
|-----------|--------|
| Compact w DB | Unit roundtrip + integracja F-2a |
| Polityka nie w DB | Brak `$scrypt$` / `ln=` w `keyHash` |
| Bearer OK / zły 401 | Istniejący scenariusz integracji + rehydrate |
| Bez migracji / dual-read | `toEncodedKeyHash` odrzuca legacy PHC |
| Faza 26 nietknięta historycznie | Tylko refaktor plików api-keys; major 26 bez edycji w tej sesji |
| Zgodność docs/SPEC | F-3a, F-11, F-2a, `auth_security.md` |

**Komendy (po implementacji, poza tym skillem):**

```bash
pnpm --filter api test -- api-key-hasher.spec.ts api-keys.service.spec.ts
pnpm --filter api test:integration -- api.integration.spec.ts
```

---

## Ślad do major (informacyjnie)

Po spełnieniu DoD implementacji (poza tą sesją):

| Pozycja major | Oczekiwany status |
|---------------|-------------------|
| Faza 27 | `WYKONANY` |
| Krok 27.1 | `WYKONANY` |
| Krok 27.2 | `WYKONANY` |

Ten skill **nie** zmienia pliku major.
