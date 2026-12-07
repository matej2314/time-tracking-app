# Time Tracking App — feature plan: Faza 16 Shell logo + menu użytkownika

**Kotwica major:** Faza 16 — Shell: klikalne logo + menu użytkownika (kroki 16.1–16.4)  
**Źródła:** `docs/frontend_ux.md`, `docs/dokumentacja_komunikacji.md`, `docs/auth_security.md`, `docs/testy.md`; `spec/SPEC-FRONTEND.md` (F-13, F-17, F-18), `SPEC-KOMUNIKACJA.md`, `SPEC-BEZPIECZENSTWO.md`, `SPEC-TESTY.md`; `time-tracking-app_major_plan.md`  
**Świadome odłożenie:** Faza 9 major = `ODŁOŻONA` — potwierdzone przez użytkownika przed tym planem.

**Statusy kroków feature:** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`

---

## Meta

| Pole | Wartość |
|------|---------|
| Wycinek | Pełna Faza 16 major |
| Plik | `feature-plans/time-tracking-app_feature_plan_faza-16-shell-logo-user-menu.md` |
| Poza zakresem | Modal / zarządzanie kluczami API; zmiana semantyki Connect Sheets / logout / cookies; Faza 9; nowe trasy produktowe |
| Pass rozwojowy | Major **16.1 → KROK 1** (`/auth/me` przed etykietą triggera). 16.2 → KROK 2 (logo). **16.3+16.4 → KROK 3** (menu + usunięcie osobnych buttonów w jednym refaktorze shella). Kolejność `KROK` ≠ numeracja major (scalenie 16.3/16.4). |

---

## Założenia (stack — odwołania, nie przepisywanie SPEC)

- `GET /auth/me` (cookie **lub** Bearer) → `{ user: { id, login } }` bez sekretów (`SPEC-KOMUNIKACJA` F-1/F-3, `SPEC-BEZPIECZENSTWO` F-1).
- Layout `(app)` przekazuje `userLogin` do `AppShell` (odczyt serwerowy przez `proxyToApi`, jak dotychczasowy probe sesji).
- Shell: logo F-17; menu F-18 (iconify + login + strzałka; Klucze API disabled; Sheets; Wyloguj); `ThemeToggle` poza menu.
- Reuse: istniejący `dropdown-menu` (Base UI / shadcn), `@iconify/react`, `AuthGuard` / `CurrentUser`, `proxyToApi` — bez nowych zależności.
- Semantyka Sheets: nadal `href="/api/integrations/sheets/start"`; logout: `POST /api/auth/logout` jak dziś.

---

## FAZA 1 — Shell: logo + menu użytkownika (+ `/auth/me`)

### KROK 1 — API + BFF: `GET /auth/me` → login w layoutcie

**Status:** `WYKONANY`

**Cel:** Odczyt bieżącej tożsamości pod etykietę menu (major 16.1; `docs/dokumentacja_komunikacji.md`, `docs/auth_security.md`; `SPEC-KOMUNIKACJA` F-1/F-3; `SPEC-BEZPIECZENSTWO` F-1). Layout app używa `/auth/me` zamiast probe `/employers` do bramki 401 + przekazuje `login` do shella.

**Artefakty:**

- Zmiana: `apps/api/src/auth/auth.controller.ts`
- Nowy: `apps/frontend/src/app/api/auth/me/route.ts`
- Zmiana: `apps/frontend/src/app/(app)/layout.tsx`
- Zmiana: `apps/api/test/integration/api.integration.spec.ts` (2 asercje)

#### Implementacja — Nest

Plik: `apps/api/src/auth/auth.controller.ts` — dopisz obok `logout` (importy `Get` / `UseGuards` / `CurrentUser` / `AuthUser` już są):

```ts
  @Get("me")
  @UseGuards(AuthGuard)
  me(@CurrentUser() user: AuthUser): { user: AuthUser } {
    return { user };
  }
```

Bez DTO: odpowiedź = istniejący typ `AuthUser` (`id: UserId`, `login: string`). Guard jak na `logout` (cookie lub Bearer).

#### Nowy plik — BFF

`apps/frontend/src/app/api/auth/me/route.ts`:

```ts
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export async function GET(): Promise<Response> {
  const jar = await cookies();
  const result = await proxyToApi("/auth/me", {
    method: "GET",
    cookieHeader: cookieHeaderFrom(jar),
  });
  return NextResponse.json(result.body, { status: result.status });
}
```

#### Refaktor — `(app)/layout.tsx`

**Teraz:** probe `proxyToApi("/employers")` + `<AppShell>{children}</AppShell>` bez propsów.

**Zamień na** (zachowaj bounce refresh jak dziś; tylko źródło probe + prop):

```tsx
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactElement, ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

function loginFromMeBody(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const user = (body as { user?: unknown }).user;
  if (!user || typeof user !== "object") return null;
  const login = (user as { login?: unknown }).login;
  return typeof login === "string" && login.length > 0 ? login : null;
}

export default async function AppLayout({
  children,
}: {
  children: ReactNode;
}): Promise<ReactElement> {
  const jar = await cookies();
  const hasSession = jar.has("tt_access") || jar.has("tt_refresh");
  if (!hasSession) {
    redirect("/");
  }

  const cookieHeader = cookieHeaderFrom(jar);
  const me = await proxyToApi("/auth/me", { cookieHeader });
  if (me.status === 401) {
    if (jar.has("tt_refresh") && !jar.has("tt_refresh_bounce")) {
      redirect("/api/auth/refresh-redirect?next=%2Fhome");
    }
    redirect("/");
  }

  const userLogin = loginFromMeBody(me.body);
  if (!userLogin) {
    redirect("/");
  }

  return <AppShell userLogin={userLogin}>{children}</AppShell>;
}
```

W tym samym kroku **tylko** dodaj prop do sygnatury `AppShell` (reszta UI w KROK 2–3):

```tsx
export function AppShell({
  children,
  userLogin,
}: {
  children: ReactNode;
  userLogin: string;
}): ReactElement {
```

(tymczasowo `userLogin` może być nieużywane do KROK 3 — albo od razu w triggerze w KROK 3; nie dodawaj dead-code wrapperów).

#### Biblioteki / API

- Nest `@Get` + `@UseGuards(AuthGuard)` + `@CurrentUser()` — wzorzec jak `logout` w tym samym kontrolerze.
- Next Route Handler + `proxyToApi` — jak `logout/route.ts`.
- Bez Context7 dla Nest/Next poza istniejącym wzorcem repo.

#### Testy

W `apps/api/test/integration/api.integration.spec.ts` po istniejących testach auth (obok logout):

```ts
  it("integration_auth_me_returns_user_with_session", async () => {
    const cookie = await login();
    const res = await fetch(`${baseUrl}/auth/me`, {
      headers: { cookie },
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { user: { id: string; login: string } };
    expect(body.user.login).toBe(SEED.login);
    expect(typeof body.user.id).toBe("string");
    expect(body.user.id.length).toBeGreaterThan(0);
  });

  it("integration_auth_me_rejects_without_session", async () => {
    const res = await fetch(`${baseUrl}/auth/me`);
    expect(res.status).toBe(401);
    const body = (await res.json()) as { statusCode: number; message: string };
    expect(body.statusCode).toBe(401);
    expect(typeof body.message).toBe("string");
  });
```

#### DoD kroku

- `GET /auth/me` z cookie → `{ user: { id, login } }`; bez sesji → 401 + envelope.
- BFF `GET /api/auth/me` proxy’uje status/body.
- Layout po zalogowaniu przekazuje niepusty `userLogin` do `AppShell`; 401 zachowuje bounce refresh.

---

### KROK 2 — Logo: reguła `/home` vs poza

**Status:** `WYKONANY`

**Cel:** Klikalne logo poza `/home` → `/home`; na `/home` widoczne bez nawigacji (major 16.2; `SPEC-FRONTEND` F-17; `docs/frontend_ux.md`).

**Artefakty:**

- Zmiana: `apps/frontend/src/components/app-shell.tsx`

#### Refaktor — logo w `AppShell`

**Teraz:** dwa `<Image>` (light/dark) bez linku.

**Zamień na** (zachowaj istniejące ścieżki assetów i klasy dark):

```tsx
  const onHome = pathname === "/home";
  const logo = (
    <>
      <Image
        src="/tracking-logo.png"
        alt="Tracking App Logo"
        width={32}
        height={32}
        className="size-8 dark:hidden"
      />
      <Image
        src="/tracking-logo-light.png"
        alt="Tracking App Logo"
        width={32}
        height={32}
        className="hidden size-8 dark:block"
      />
    </>
  );

  // w headerze, w miejscu dotychczasowych Image:
  {onHome ? (
    <span data-testid="shell-logo" className="inline-flex items-center">
      {logo}
    </span>
  ) : (
    <Link
      href="/home"
      data-testid="shell-logo"
      className="inline-flex items-center"
      aria-label="Home"
    >
      {logo}
    </Link>
  )}
```

`Link` już importowany w pliku.

#### Biblioteki

- `next/link`, `next/image` — jak w obecnym shellu.

#### Testy

- Brak nowego E2E obowiązkowego (`docs/testy.md`: krytyczna ścieżka bez pełnego UI). Weryfikacja ręczna / smoke: klik logo na `/projects` → `/home`; na `/home` brak nawigacji (element nie jest linkiem albo `href` nie prowadzi poza home).

#### DoD kroku

- Poza `/home`: `data-testid="shell-logo"` to link do `/home`.
- Na `/home`: logo widoczne, bez nawigacji do innej trasy.

---

### KROK 3 — Menu użytkownika + przeniesienie Sheets / Wyloguj

**Status:** `WYKONANY`

**Cel:** Dropdown zamiast osobnych buttonów; trigger z iconify + `userLogin` + animowana strzałka; kolejność: Klucze API (disabled), Połącz z Sheets, Wyloguj; theme poza menu (major 16.3+16.4; `SPEC-FRONTEND` F-13/F-18).

**Artefakty:**

- Zmiana: `apps/frontend/src/components/app-shell.tsx`

#### Refaktor — kontener kontrolek w top barze

**Usuń** z bloku akcji (desktop + mobile w hamburgerze) osobne:

- `<a href="/api/integrations/sheets/start" …>Połącz Sheets</a>`
- `<Button … onClick={logout}>Wyloguj</Button>`

**Zostaw** `ThemeToggle` (mobile przy hamburgerze + desktop `hidden md:block` jak dziś).

**Dodaj** menu użytkownika zawsze widoczne w prawej grupie (obok theme na desktop; na mobile obok theme przy hamburgerze — nie chowaj go wyłącznie w rozwiniętym nav):

```tsx
import { Icon } from "@iconify/react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// wewnątrz AppShell — po ThemeToggle (desktop) / w rzędzie mobile:
<DropdownMenu>
  <DropdownMenuTrigger
    data-testid="user-menu-trigger"
    className={cn(
      buttonVariants({ variant: "outline", size: "sm" }),
      "inline-flex h-11 items-center gap-2 px-3 md:h-7",
    )}
  >
    <Icon icon="mdi:account-circle-outline" className="size-4" aria-hidden />
    <span className="max-w-40 truncate text-sm">{userLogin}</span>
    <Icon
      icon="mdi:chevron-down"
      className="size-4 transition-transform duration-150 [[data-popup-open]_&]:rotate-180"
      aria-hidden
    />
  </DropdownMenuTrigger>
  <DropdownMenuContent align="end" className="min-w-48">
    <DropdownMenuItem disabled data-testid="user-menu-api-keys">
      Klucze API
    </DropdownMenuItem>
    <DropdownMenuItem
      data-testid="user-menu-sheets"
      render={
        <a href="/api/integrations/sheets/start" />
      }
    >
      Połącz z Sheets
    </DropdownMenuItem>
    <DropdownMenuItem
      data-testid="user-menu-logout"
      variant="destructive"
      onClick={() => void logout()}
    >
      Wyloguj
    </DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```

Uwagi implementacyjne (ponytail):

1. Jeśli `DropdownMenuItem` w tym repo **nie** eksponuje `render` (Base UI Item) — użyj `onClick` + `window.location.assign("/api/integrations/sheets/start")` albo zagnieżdżony `<a className="…">` w itemie; semantyka href bez zmian.
2. Strzałka: klasa z `data-popup-open` na triggerze Base UI (`DropdownMenuTrigger` → `Menu.Trigger`); jeśli selektor nie trafia, kontroluj `open` / `onOpenChange` na `DropdownMenu` i `rotate-180` gdy `open`.
3. Ikony: `@iconify/react` (`Icon icon="mdi:…"`) — paczka już w `apps/frontend/package.json`. Context7 dla `@iconify-icon/react` **nie** stosuj; w projekcie jest `@iconify/react`.
4. Etykieta Sheets w UI: „Połącz z Sheets” (docs/SPEC); stary tekst „Połącz Sheets” znika wraz z buttonem.
5. Blok `basis-full` akcji po usunięciu Sheets/Wyloguj: na mobile hamburger nadal tylko **nav**; theme + user menu poza / obok hamburgera, żeby konto było dostępne bez otwierania menu nawigacji.

Szkic układu headera (struktura, nie pełny plik):

```tsx
<header>
  <div className="…flex…">
    {/* logo KROK 2 */}
    <div className="ml-auto flex items-center gap-2 md:hidden">
      <ThemeToggle className="h-11 px-3" />
      {/* UserMenu trigger — zawsze */}
      <Button … aria-controls="app-nav">Menu</Button>
    </div>
    <nav id="app-nav" …>{/* tylko NAV links */}</nav>
    <div className="hidden md:ml-auto md:flex md:items-center md:gap-[0.45rem]">
      <ThemeToggle />
      {/* UserMenu — desktop */}
    </div>
  </div>
</header>
```

Wyodrębnij mały lokalny fragment JSX / funkcję w tym samym pliku tylko jeśli duplikacja mobile/desktop bolałaby — bez nowego pliku komponentu „na zapas”.

#### Biblioteki

- **@iconify/react** (Context7 `/iconify/iconify`): `<Icon icon="prefix:name" />` — w projekcie import z `@iconify/react`, nie `@iconify-icon/react`.
- **Base UI Menu** (Context7 `/websites/base-ui_react`): `data-popup-open` / `open`+`onOpenChange` na Root; item `disabled` → `data-disabled` (style już w `dropdown-menu.tsx`).
- shadcn wrapper `components/ui/dropdown-menu` — reuse, bez drugiego menu.

#### Testy

- Integracja `/auth/me` z KROK 1 wystarcza po stronie API.
- E2E: opcjonalny smoke w istniejącym suite **tylko** jeśli tani (np. po `loginAsDemo` expect `user-menu-trigger` visible + tekst loginu). Nie rozbudowuj krytycznej ścieżki o pełny dropdown Sheets OAuth.

#### DoD kroku

- Top bar **bez** osobnych buttonów Wyloguj / Połącz Sheets.
- Trigger pokazuje `userLogin`; strzałka reaguje na otwarcie.
- Dropdown: Klucze API nieklikalne; Sheets i Wyloguj jak wcześniej semantycznie; `ThemeToggle` poza menu.

---

#### Propozycja commit message

```text
feat(shell): add user menu, home logo, and GET /auth/me

Expose current login for the shell trigger and move Sheets/logout into a dropdown so the top bar matches F-17/F-18.
```

---

## Weryfikacja wycinka

| Kryterium | Dowód |
|-----------|--------|
| `GET /auth/me` cookie/Bearer → `{ user: { id, login } }`; 401 bez sesji | testy integracyjne KROK 1 |
| BFF `/api/auth/me` | route + ręczny smoke |
| Logo F-17 | klik poza `/home` → `/home`; na `/home` bez linku |
| Menu F-18 | kolejność pozycji; Klucze API disabled; theme poza menu |
| Sheets / logout | ten sam start OAuth / POST logout |
| Zgodność docs/SPEC | bez nowych endpointów poza `/auth/me`; bez modala kluczy |
| Brak sekretów w planie / odpowiedziach me | tylko `id` + `login` |

---

## Ślad do major (po implementacji — informacyjnie)

| Pozycja major | Po implementacji |
|---------------|------------------|
| Faza 16 | `WYKONANY` |
| Krok 16.1 | `WYKONANY` |
| Krok 16.2 | `WYKONANY` |
| Krok 16.3 | `WYKONANY` |
| Krok 16.4 | `WYKONANY` |

Ten plan **nie** zmienia pliku major. Statusy aktualizuje użytkownik lub sesja `/feature-implementation` na życzenie.

---

## Checklist jakości (sesja create-feature)

- [x] Kotwica = Faza 16; ścieżka wstecz OK; Faza 9 `ODŁOŻONA` świadomie
- [x] Nagłówki wyłącznie `FAZA` / `KROK`
- [x] Commit message EN Conventional Commits na końcu fazy
- [x] Nowy kod kompletny (najmniejszy design); refaktory `teraz → zamień na` / fragmenty
- [x] Bez odwołań do planów pomocniczych w rootcie
- [x] Major / docs / SPEC nietknięte w **tym** pliku (edycje warstw wyżej były wcześniejszym krokiem sesji)
