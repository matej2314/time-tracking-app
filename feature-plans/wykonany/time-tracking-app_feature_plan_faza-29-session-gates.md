# Time Tracking App — feature plan: Faza 29 (bramki sesji UI / anty-pętla)

**Kotwica major:** Faza 29 — Bramki sesji UI / anty-pętla redirectów (BFF), kroki 29.1–29.3.  
**Źródła:** `docs/auth_security.md`, `docs/frontend_ux.md`, `docs/testy.md`, `SPEC-BEZPIECZENSTWO.md` F-11, `SPEC-FRONTEND.md` F-20, `SPEC-TESTY.md` F-8, major Faza 29.  
**Refaktor względem:** Faza 2 / 2.1 (cookies — `WYKONANY`), Faza 4 / 4.5 (BFF — `WYKONANY`), Faza 16 (layout + `/auth/me` — `WYKONANY`) — uzupełnienie bramek i clear przy fail; **bez** przepisywania historii tych faz.

**Statusy kroków feature:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Cookie ≠ sesja ważna; odnowienie przed `/home`; clear `tt_access` / `tt_refresh` / `tt_refresh_bounce` przy fail; wspólna bramka `/` i `(app)`; regresja anty-pętli |
| Major | Faza 29 (29.1–29.3) |
| Poza zakresem | TTL JWT; nazwy cookies; kontrakt Nest `/auth/*`; middleware Next jako wymóg; zapamiętywanie `next` poza `/home`; Faza 9 |
| Pass rozwojowy | Brak przesunięć między krokami major. Kolejność: clear + `refresh-redirect` → bramki → testy |
| Biblioteki | Next.js ^16.0.3 — Context7 `/vercel/next.js` v16: mutacja cookies (`.delete` / `.set`) **tylko** Route Handler lub Server Action; RSC czyta cookies i `redirect()` — clear przez Route Handler. `NextResponse.cookies` / `cookies()` w handlerze |
| Świadome odłożenie | Faza 9 major (`ODŁOŻONA`) — potwierdzone w sesji feature planu; nie blokuje wycinka |
| Po implementacji (informacyjnie) | Major: Faza 29 / 29.1–29.3 → `WYKONANY` — **edycja major poza tym skillem** |

---

## Założenia

- Cele redirect v1: sesja ważna → `/home`; nieważna → `/`. Bez zapamiętywania ścieżki powrotu.
- `tt_refresh_bounce` zostaje one-shot anty-pętli layout ↔ refresh **tylko** wraz z clear — nie zamiast clear (`SPEC-BEZPIECZENSTWO.md` F-11).
- Layout `(app)` i `page.tsx` **nie** mogą `cookies().delete` (Next 16: tylko Route Handler / Server Action) → cienki `GET /api/auth/clear-session` czyści jar i 302 na `/`.
- Wspólna decyzja sesji w jednym helperze (layout + `/`) — jedna definicja ważna / renew / dead (`SPEC-FRONTEND.md` F-20).
- Nazwy cookies UI w frontendzie: stałe stringi jak dziś (`tt_*`); bez zależności od `apps/api` constants.
- Testy: E2E Playwright (istniejący `apps/frontend/e2e`, stack `pnpm dev:stack:up`) — bez nowej warstwy unit pod route handlery.
- Typy: unia dyskryminowana decyzji sesji; `unknown` + zawężenie przy body `/auth/me`; zakaz `any`.

---

## FAZA 1 — Bramki sesji UI / anty-pętla (major Faza 29)

### KROK 1 — Clear cookies + `refresh-redirect` przy fail (major 29.1)

**Status:** `WYKONANY`

**Cel:** Przy fail odnowienia / braku refresh BFF czyści `tt_access`, `tt_refresh`, `tt_refresh_bounce` na odpowiedzi HTTP, potem login na `/`. RSC ma ścieżkę clear bez mutacji cookies w komponencie. Odniesienie: major 29.1; `SPEC-BEZPIECZENSTWO.md` F-11; `docs/auth_security.md`.

**Artefakty:**

- Zmiana: `apps/frontend/src/lib/cookies.ts`
- Zmiana: `apps/frontend/src/app/api/auth/refresh-redirect/route.ts`
- Nowy: `apps/frontend/src/app/api/auth/clear-session/route.ts`

**Biblioteki / API:** Next.js 16 — `NextResponse` + `response.cookies.set(name, "", { path: "/", maxAge: 0, httpOnly: true, sameSite: "lax" })` (niezawodny clear przy `path: "/"`). Relative `Location` jak w istniejącym `refresh-redirect` (Docker bind-host). Context7: mutacja cookies wyłącznie w Route Handler.

#### Refaktor — `cookies.ts`

**Teraz:**

```typescript
export function cookieHeaderFrom(jar: {
  getAll: () => Array<{ name: string; value: string }>;
}): string {
  return jar
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");
}
```

**Zamień na:**

```typescript
import type { NextResponse } from "next/server";

export const ACCESS_COOKIE = "tt_access";
export const REFRESH_COOKIE = "tt_refresh";
export const REFRESH_BOUNCE_COOKIE = "tt_refresh_bounce";

export function cookieHeaderFrom(jar: {
  getAll: () => Array<{ name: string; value: string }>;
}): string {
  return jar
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");
}

/** Expire UI session cookies on a Route Handler response (RSC cannot mutate cookies). */
export function clearUiSessionCookies(response: NextResponse): void {
  for (const name of [
    ACCESS_COOKIE,
    REFRESH_COOKIE,
    REFRESH_BOUNCE_COOKIE,
  ] as const) {
    response.cookies.set(name, "", {
      path: "/",
      maxAge: 0,
      httpOnly: true,
      sameSite: "lax",
    });
  }
}
```

#### Nowy plik — `clear-session/route.ts` (kompletny)

```typescript
import { NextResponse } from "next/server";
import { clearUiSessionCookies } from "@/lib/cookies";

/** Relative Location — avoids bind-host 0.0.0.0 from request.url in Docker. */
function redirectRelative(location: string): NextResponse {
  return new NextResponse(null, {
    status: 302,
    headers: { Location: location },
  });
}

/** Clear tt_* session cookies then land on login — for RSC gates that cannot Set-Cookie. */
export async function GET(): Promise<Response> {
  const response = redirectRelative("/");
  clearUiSessionCookies(response);
  return response;
}
```

#### Refaktor — `refresh-redirect/route.ts`

**Teraz** (fragmenty kluczowe):

```typescript
export const REFRESH_BOUNCE_COOKIE = "tt_refresh_bounce";
// ...
  if (!jar.has("tt_refresh")) {
    return redirectRelative("/");
  }
  // ...
  if (result.status < 200 || result.status >= 300) {
    return redirectRelative("/");
  }
  // ...
  response.cookies.set(REFRESH_BOUNCE_COOKIE, "1", {
```

**Zamień na** (cały plik po refaktorze — jeden spójny kształt):

```typescript
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { proxyToApi } from "@/lib/api";
import {
  REFRESH_BOUNCE_COOKIE,
  REFRESH_COOKIE,
  clearUiSessionCookies,
  cookieHeaderFrom,
} from "@/lib/cookies";

/** Same-origin relative path only (open-redirect guard). */
function safeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/home";
  }
  return raw;
}

/** Relative Location — avoids bind-host 0.0.0.0 from request.url in Docker. */
function redirectRelative(location: string): NextResponse {
  return new NextResponse(null, {
    status: 302,
    headers: { Location: location },
  });
}

function redirectHomeAfterClear(): NextResponse {
  const response = redirectRelative("/");
  clearUiSessionCookies(response);
  return response;
}

/** Re-issue tt_access/tt_refresh then redirect — for RSC layouts that cannot Set-Cookie. */
export async function GET(request: Request): Promise<Response> {
  const incoming = new URL(request.url);
  const next = safeNextPath(incoming.searchParams.get("next"));
  const jar = await cookies();

  if (!jar.has(REFRESH_COOKIE)) {
    return redirectHomeAfterClear();
  }

  const result = await proxyToApi("/auth/refresh", {
    method: "POST",
    cookieHeader: cookieHeaderFrom(jar),
  });

  if (result.status < 200 || result.status >= 300) {
    return redirectHomeAfterClear();
  }

  const response = redirectRelative(next);
  for (const cookie of result.setCookie) {
    response.headers.append("set-cookie", cookie);
  }
  response.cookies.set(REFRESH_BOUNCE_COOKIE, "1", {
    path: "/",
    maxAge: 60,
    httpOnly: true,
    sameSite: "lax",
  });
  return response;
}
```

**Kolejność w kroku:** najpierw `cookies.ts`, potem `clear-session`, potem `refresh-redirect` (importuje stałe / clear).

**Testy:** pokrycie w KROK 3 (fail refresh → clear).

**DoD kroku:**

- Fail `/api/auth/refresh-redirect` ustawia wygaszenie trzech cookies i `Location: /`.
- `GET /api/auth/clear-session` czyści te same cookies i wraca na `/`.
- Brak eksportu `REFRESH_BOUNCE_COOKIE` z route — stała w `lib/cookies.ts`.

---

### KROK 2 — Gate `/` i `(app)` wg tabeli docs/SPEC (major 29.2)

**Status:** `WYKONANY`

**Cel:** `page.tsx` i layout `(app)` dzielą tę samą definicję sesji: brak cookies → login; me OK → `/home` / shell; sam refresh / access 401 + refresh → odnowienie; fail / bounce / martwa → clear-session → `/`. Zakaz auto-`/home` na samym `has(tt_*)`. Odniesienie: major 29.2; `SPEC-FRONTEND.md` F-20; `docs/frontend_ux.md` (tabela bramek).

**Artefakty:**

- Nowy: `apps/frontend/src/lib/ui-session.ts`
- Zmiana: `apps/frontend/src/app/page.tsx`
- Zmiana: `apps/frontend/src/app/(app)/layout.tsx`

#### Nowy plik — `ui-session.ts` (kompletny)

```typescript
import { proxyToApi } from "@/lib/api";
import {
  ACCESS_COOKIE,
  REFRESH_BOUNCE_COOKIE,
  REFRESH_COOKIE,
  cookieHeaderFrom,
} from "@/lib/cookies";

export type UiSessionDecision =
  | { kind: "anonymous" }
  | { kind: "authed"; userLogin: string }
  | { kind: "renew" }
  | { kind: "dead" };

type CookieJar = {
  getAll: () => Array<{ name: string; value: string }>;
  has: (name: string) => boolean;
};

function loginFromMeBody(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const user = (body as { user?: unknown }).user;
  if (!user || typeof user !== "object") return null;
  const login = (user as { login?: unknown }).login;
  return typeof login === "string" && login.length > 0 ? login : null;
}

/**
 * Shared gate for `/` and `(app)` — cookie presence alone is never "logged in".
 * renew → BFF refresh-redirect; dead → clear-session Route Handler.
 */
export async function decideUiSession(
  jar: CookieJar,
): Promise<UiSessionDecision> {
  const hasAccess = jar.has(ACCESS_COOKIE);
  const hasRefresh = jar.has(REFRESH_COOKIE);
  if (!hasAccess && !hasRefresh) {
    return { kind: "anonymous" };
  }

  if (hasAccess) {
    const me = await proxyToApi("/auth/me", {
      cookieHeader: cookieHeaderFrom(jar),
    });
    if (me.status === 200) {
      const userLogin = loginFromMeBody(me.body);
      if (userLogin) {
        return { kind: "authed", userLogin };
      }
      return { kind: "dead" };
    }
    if (hasRefresh && !jar.has(REFRESH_BOUNCE_COOKIE)) {
      return { kind: "renew" };
    }
    return { kind: "dead" };
  }

  if (hasRefresh && !jar.has(REFRESH_BOUNCE_COOKIE)) {
    return { kind: "renew" };
  }
  return { kind: "dead" };
}
```

#### Refaktor — `page.tsx`

**Teraz:**

```typescript
export default async function Page(): Promise<ReactElement> {
  const jar = await cookies();
  if (jar.has("tt_access") || jar.has("tt_refresh")) {
    redirect("/home");
  }
  // ... LoginForm
}
```

**Zamień na:**

```typescript
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactElement } from "react";
import { LoginForm } from "@/components/login-form";
import { decideUiSession } from "@/lib/ui-session";

export default async function Page(): Promise<ReactElement> {
  const jar = await cookies();
  const decision = await decideUiSession(jar);

  if (decision.kind === "authed") {
    redirect("/home");
  }
  if (decision.kind === "renew") {
    redirect("/api/auth/refresh-redirect?next=%2Fhome");
  }
  if (decision.kind === "dead") {
    redirect("/api/auth/clear-session");
  }

  return (
    <main
      className="grid min-h-dvh place-items-center pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]"
      style={{
        background:
          "radial-gradient(ellipse at top, color-mix(in oklab, var(--primary) 12%, transparent), transparent 55%), var(--background)",
      }}
    >
      <div className="w-full max-w-110 p-2">
        <h1 className="font-heading mb-1 text-[clamp(1.75rem,8vw,2rem)] font-semibold tracking-tight">
          Time Tracking
        </h1>
        <LoginForm
          registrationEnabled={process.env.NODE_ENV === "production"}
          googleLoginEnabled={process.env.NODE_ENV === "production"}
        />
      </div>
    </main>
  );
}
```

#### Refaktor — `(app)/layout.tsx`

**Teraz:** `hasSession` na `has(tt_*)`; przy 401 bez clear → `redirect("/")` (pętla z `/`).

**Zamień na** (cały plik):

```typescript
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import type { ReactElement, ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { decideUiSession } from "@/lib/ui-session";

export const metadata: Metadata = {
  title: {
    template: "%s - Tracking App",
    default: "Tracking App",
  },
};

export default async function AppLayout({
  children,
}: {
  children: ReactNode;
}): Promise<ReactElement> {
  const jar = await cookies();
  const decision = await decideUiSession(jar);

  if (decision.kind === "anonymous") {
    redirect("/");
  }
  if (decision.kind === "renew") {
    redirect("/api/auth/refresh-redirect?next=%2Fhome");
  }
  if (decision.kind === "dead") {
    redirect("/api/auth/clear-session");
  }

  return <AppShell userLogin={decision.userLogin}>{children}</AppShell>;
}
```

**Kolejność:** najpierw `ui-session.ts`, potem `page.tsx` i `layout.tsx`.

**DoD kroku:**

- Gate `/` i `(app)` zgodne z tabelą w `docs/frontend_ux.md` / F-20.
- Brak redirectu na `/home` wyłącznie na `has(tt_access|tt_refresh)`.
- Martwa sesja / fail → `/api/auth/clear-session`, nie goły `/` z żywym `tt_refresh`.

---

### KROK 3 — Regresja anty-pętli (major 29.3)

**Status:** `WYKONANY`

**Cel:** Dwa scenariusze z `SPEC-TESTY.md` F-8 / `docs/testy.md`: (1) nieważny refresh / martwa sesja → `/` bez pętli + cookies wyczyszczone; (2) wygasły access + ważny refresh → wejście bez pętli. Odniesienie: major 29.3.

**Artefakty:**

- Nowy: `apps/frontend/e2e/session-gates.spec.ts`

**Biblioteki / API:** Playwright ^1.65 — `context.addCookies` / `clearCookies` / `cookies()`; `page.goto`; asercje URL + `login-input` / `tracking-timer`. Wymaga stacku jak pozostałe E2E (`playwright.config.ts`).

#### Nowy plik — `session-gates.spec.ts` (kompletny)

```typescript
import { expect, test, type BrowserContext } from "@playwright/test";
import { loginAsDemo } from "./helpers";

const COOKIE_BASE = {
  domain: "localhost",
  path: "/",
  httpOnly: true,
  sameSite: "Lax" as const,
};

async function sessionCookieNames(
  context: BrowserContext,
): Promise<Set<string>> {
  const jar = await context.cookies();
  return new Set(
    jar
      .filter((c) =>
        ["tt_access", "tt_refresh", "tt_refresh_bounce"].includes(c.name),
      )
      .filter((c) => c.value.length > 0)
      .map((c) => c.name),
  );
}

test.describe("session gates / anti-redirect-loop", () => {
  test("invalid refresh → login without loop; session cookies cleared", async ({
    page,
    context,
  }) => {
    await context.addCookies([
      {
        ...COOKIE_BASE,
        name: "tt_refresh",
        value: "not-a-valid-refresh-token",
      },
    ]);

    await page.goto("/home", { waitUntil: "domcontentloaded" });

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId("login-input")).toBeVisible();

    const left = await sessionCookieNames(context);
    expect(left.has("tt_refresh")).toBe(false);
    expect(left.has("tt_access")).toBe(false);
    expect(left.has("tt_refresh_bounce")).toBe(false);
  });

  test("expired access + valid refresh → enter /home without loop", async ({
    page,
    context,
  }) => {
    await loginAsDemo(page);

    const jar = await context.cookies();
    const refresh = jar.find((c) => c.name === "tt_refresh");
    expect(refresh?.value).toBeTruthy();

    await context.clearCookies();
    await context.addCookies([
      {
        ...COOKIE_BASE,
        name: "tt_refresh",
        value: refresh!.value,
      },
    ]);

    await page.goto("/home", { waitUntil: "domcontentloaded" });

    await expect(page).toHaveURL(/\/home/);
    await expect(page.getByTestId("tracking-timer")).toBeVisible();
  });
});
```

**DoD kroku:**

- Oba scenariusze F-8 mają pokrycie E2E; asercje obejmują clear (scenariusz 1) i wejście bez pętli (scenariusz 2).
- `page.goto("/home")` przy martwym refresh **nie** kończy się `ERR_TOO_MANY_REDIRECTS` (Playwright rzuciłby przy pętli).

---

#### Propozycja commit message

```text
fix(auth): stop UI session redirect loops by validating before /home

Clear tt_* cookies on refresh failure and share the same gate for / and (app).
```

---

## Weryfikacja wycinka

| Kryterium | Jak sprawdzić |
|-----------|----------------|
| Brak pętli przy martwym refresh | E2E KROK 3 + ręcznie: cookie śmieć `tt_refresh` → `/home` → login |
| Happy path odnowienia | E2E: sam ważny `tt_refresh` → `/home` |
| Clear przy fail | Po fail / clear-session brak niepustych `tt_access` / `tt_refresh` / `tt_refresh_bounce` |
| Zgodność docs/SPEC | Tabela F-20 / `frontend_ux.md`; F-11 clear; F-8 testy |
| Poza zakresem nietknięte | Brak zmian Nest `/auth/*`, TTL, middleware Next |

---

## Ślad do major (informacyjnie, po implementacji)

| Pozycja major | Po implementacji |
|---------------|------------------|
| Faza 29 | `WYKONANY` |
| Krok 29.1 | `WYKONANY` |
| Krok 29.2 | `WYKONANY` |
| Krok 29.3 | `WYKONANY` |

Edycja statusów major — **poza** tą sesją feature planu (ręcznie lub `/feature-implementation` na życzenie).
