---
wersja: 7
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-07
---

# SPEC — Bezpieczeństwo i auth

## Cel / zakres względem dokumentacji

Norma implementacji auth i sekretów wg `docs/auth_security.md`. Nie redefiniuje listy endpointów (`dokumentacja_komunikacji.md`, `SPEC-KOMUNIKACJA.md`) ani deploy (`deployment.md`).

## Wymagania

F-1. Auth UI: login/hasło + `PasswordHasher` **oraz** (w production) Google OAuth login; sesja przez cookies JWT `tt_access` / `tt_refresh` (httpOnly, path `/`, `sameSite: lax`, `secure` sterowane `COOKIE_SECURE`). Sukces Google login ustawia **te same** cookies co `POST /auth/login`. Odczyt bieżącej tożsamości: `GET /auth/me` (sesja cookie lub Bearer) → `{ user: { id, login } }` — bez haseł i tokenów w odpowiedzi.

**Zmiana względem:** F-1 bez jawnego odczytu `/auth/me`. Obowiązuje endpoint tożsamości wg `docs/auth_security.md` / `SPEC-KOMUNIKACJA.md`.

F-2. TTL JWT: access **15m**, refresh **7d** (lub równoważne maxAge cookie spójne z TTL).

F-3. Klient MCP / machine: wyłącznie **`Authorization: Bearer`** z **API key z env** — nie cookie UI i nie access JWT wydany przy loginie przeglądarki jako domyślny mechanizm MCP. Jeden klucz na instancję (bez izolacji per user).

F-4. OAuth Sheets dla kont hasłowych: oddzielony pod `/integrations/sheets/*`. Refresh token użytkownika w **`User.googleRefreshToken`** (ciphertext at-rest; klucz szyfrowania w env, np. `GOOGLE_TOKEN_ENCRYPTION_KEY`); app client secrets Google (`GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`) w `.env`; redirect Sheets → `GOOGLE_REDIRECT_URI`; redirect Google login → `GOOGLE_LOGIN_REDIRECT_URI`. Zakaz logowania wartości tokena. Zakaz mieszania tokenów Sheets z cookies `tt_*`.

**Zmiana względem:** wcześniejsze F-4 „tokeny Google w v1 w `.env`”. Obowiązuje SoT w DB per User; `.env.google` nie jest SoT runtime.

F-5. `GET /health` i `GET /metrics` bez wymogu auth.

F-6. Hasła, JWT, API key i tokeny Google **nie** trafiają do logów ani do warstw obrazu Docker; root `.dockerignore` trzyma m.in. `.env*` i `client_secret*.json` poza kontekstem builda (szczegóły: `docs/deployment.md`, `SPEC-GRANICE.md` F-13).

F-7. `POST /auth/register` (e-mail + hasło): aktywny **tylko** przy `NODE_ENV=production`; hasło hashowane `PasswordHasher` przed zapisem do DB; **bez limitu** liczby użytkowników (kolejne konta dozwolone; konflikt tylko przy kolizji unikalnego e-mail/login); sukces **bez** ustawiania cookies sesji.

**Zmiana względem:** wcześniejsze F-7 „max **1** użytkownik w instancji” oraz wcześniejszy zapis ograniczający Auth UI do login/refresh/logout. Obowiązuje register multi-user w production wg `docs/auth_security.md`.

F-8. Przy `POST /auth/register` hasło musi spełniać politykę złożoności z `docs/auth_security.md`: długość **12–32**; ≥1 cyfra `0-9`; ≥1 wielka litera `A-Z`; ≥1 znak specjalny z listy ``!@#$%^&*()_+-=[]{}|;:,.<>?``; alfabet liter/cyfr tylko ASCII; klasy nie zastępują się nawzajem; **bez** wymogu małej litery. Naruszenie → odrzucenie walidacji (envelope) **przed** hashem/zapisem. API = SoT; BFF może lustrzać. `POST /auth/login` **nie** rewaliduje złożoności (hash / match jak dziś); istniejące konta bez forced reset.

**Zmiana względem:** F-7 bez reguł złożoności hasła. Obowiązuje polityka wyłącznie na register; login bez tej walidacji.

F-9. Google OAuth login UI: aktywny **tylko** przy `NODE_ENV=production` (`GET /auth/google` + `GET /auth/google/callback`). Pierwszy login z nieznanym e-mailem → auto-tworzenie `User` (`passwordHash` może być `null`). Kolizja e-mail → logowanie do **istniejącego** konta (bez drugiego rekordu). Przy Google path: jeden consent identity + Sheets → zapis `User.googleRefreshToken` (ciphertext). Poza production ścieżki niedostępne.

**Zmiana względem:** „Nie wolno: Używać OAuth Google jako loginu UI w v1” oraz „Poza zakresem: Google login UI”. Obowiązuje Google login w production wg `docs/auth_security.md`; zabrania się go poza production.

## Norma implementacji

### Wzorce i decyzje

- Guard / `APP_GUARD`: zasoby chronione akceptują **albo** ważną sesję cookie (subject = `userId`), **albo** poprawny Bearer API key.
- Chronione listy i mutacje działają w kontekście zalogowanego `userId` — bez wglądu w dane innych użytkowników.
- Refresh rotuje/odnawia cookies zgodnie z serwisem auth; logout czyści cookies.
- BFF przekazuje cookies; nie przechowuje haseł.
- Register poza production niedostępny; kolizja unikalnego e-mail/login → konflikt (409 / envelope).
- Walidacja polityki hasła (F-8) wyłącznie na `POST /auth/register`; login DTO **bez** tych reguł.
- Google login poza production niedostępny; cookies po callback = ten sam mechanizm co po loginie hasłem; token Sheets **nie** trafia do `tt_*`.

### Wolno

- Trzymać nazwy zmiennych env API key / Sheets / klucza szyfrowania tokenów / `GOOGLE_LOGIN_REDIRECT_URI` w `.env.example` **bez** wartości.
- Używać tego samego modelu autoryzacji po udanym Bearer co po cookie (API key = machine entry, nie izolacja multi-user).
- Lustrzać politykę F-8 w BFF przy register (jak mismatch haseł); SoT pozostaje w API.
- Tworzyć konta z `passwordHash = null` wyłącznie przez Google login (production).

### Nie wolno

- Używać OAuth Google jako loginu UI **poza** `NODE_ENV=production`.
- Wystawiać API key w body odpowiedzi login albo w logach.
- Mieszać tokeny Sheets z cookies `tt_*`.
- Traktować `.env.google` / plaintext refresh token w pliku env jako SoT runtime.
- Logować plaintext / ciphertext refresh tokena Google.
- Wymagać auth na `/health` / `/metrics` bez zmiany docs komunikacji i tego SPEC.
- Traktować access JWT z cookie jako jedyny wspierany mechanizm MCP.
- Ustawiać cookies sesji przy sukcesie `POST /auth/register`.
- Zapisywać hasła plaintext do DB.
- Aktywować `POST /auth/register` poza `NODE_ENV=production`.
- Odrzucać kolejną rejestrację wyłącznie z powodu „limitu 1 użytkownika”.
- Stosować walidację złożoności hasła (F-8) na `POST /auth/login`.
- Przyjmować przy register hasło niespełniające F-8 (haszować/zapisywać mimo naruszenia).
- Tworzyć drugie konto przy Google login z e-mailem już obecnym w DB.

### Zatwierdzony stack (obszar)

- `@nestjs/authentication` (`PasswordHasher`, JWT signer/verifier).
- Cookies httpOnly (Nest / Express cookie).
- Env dla `JWT_SECRET`, API key MCP, klucza szyfrowania tokenów Sheets, app secrets Google OAuth (w tym `GOOGLE_LOGIN_REDIRECT_URI`).

## Kryteria akceptacji

- [ ] Login (hasło lub Google w production) ustawia `tt_access` i `tt_refresh` httpOnly; logout je czyści.
- [ ] Request z poprawnym Bearer API key (env) przechodzi na chroniony endpoint bez cookies.
- [ ] Request ze złym Bearer / bez sesji → 401 i envelope błędu.
- [ ] Grep / review: brak logowania sekretów na ścieżkach auth i OAuth.
- [ ] `/health` i `/metrics` bez cookie i bez Bearer.
- [ ] Po sukcesie register hasło w DB jest hashem (nie plaintext); odpowiedź **bez** cookies sesji.
- [ ] Druga rejestracja z innym e-mailem w production → sukces (kolejne konto); kolizja e-mail/login → odrzucenie (konflikt).
- [ ] Poza production `POST /auth/register` i Google login niedostępne.
- [ ] Register z hasłem poniżej polityki F-8 → odrzucenie walidacji (bez zapisu / bez hasha sukcesu).
- [ ] Login ze starym/słabszym hasłem istniejącego konta → bez wymogu spełnienia F-8 przy samym loginie.
- [ ] Po OAuth Sheets (Connect) lub Google login path refresh token trafia do `User.googleRefreshToken` (zaszyfrowany), nie do `.env.google` jako SoT.
- [ ] Pierwszy Google login tworzy User; ponowny z tym samym e-mailem loguje istniejące konto.
- [ ] `GET /auth/me` przy ważnej sesji zwraca `id` + `login`; bez sekretów w body; bez sesji → 401.

## Poza zakresem

- MFA, RBAC, rate limit.
- Implementacja serwera MCP.
- Sentry / WAF.
- Multi-tenancy SaaS; potwierdzenie e-mail; izolacja API key per user; osobny flow „ustaw hasło później” dla kont tylko-Google.
