---
wersja: 4
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-04
---

# SPEC — Bezpieczeństwo i auth

## Cel / zakres względem dokumentacji

Norma implementacji auth i sekretów wg `docs/auth_security.md`. Nie redefiniuje listy endpointów (`dokumentacja_komunikacji.md`, `SPEC-KOMUNIKACJA.md`) ani deploy (`deployment.md`).

## Wymagania

F-1. Auth UI: login/hasło + `PasswordHasher`; sesja przez cookies JWT `tt_access` / `tt_refresh` (httpOnly, path `/`, `sameSite: lax`, `secure` sterowane `COOKIE_SECURE`).

F-2. TTL JWT: access **15m**, refresh **7d** (lub równoważne maxAge cookie spójne z TTL).

F-3. Klient MCP / machine: wyłącznie **`Authorization: Bearer`** z **API key z env** — nie cookie UI i nie access JWT wydany przy loginie przeglądarki jako domyślny mechanizm MCP. Jeden klucz na instancję (bez izolacji per user).

F-4. OAuth Sheets oddzielony od `/auth/*`; refresh token użytkownika w **`User.googleRefreshToken`** (ciphertext at-rest; klucz szyfrowania w env, np. `GOOGLE_TOKEN_ENCRYPTION_KEY`); app client secrets Google (`GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_REDIRECT_URI`) w `.env`. Zakaz logowania wartości tokena.

**Zmiana względem:** wcześniejsze F-4 „tokeny Google w v1 w `.env`”. Obowiązuje SoT w DB per User; `.env.google` nie jest SoT runtime.

F-5. `GET /health` i `GET /metrics` bez wymogu auth.

F-6. Hasła, JWT, API key i tokeny Google **nie** trafiają do logów ani do warstw obrazu Docker; root `.dockerignore` trzyma m.in. `.env*` i `client_secret*.json` poza kontekstem builda (szczegóły: `docs/deployment.md`, `SPEC-GRANICE.md` F-13).

F-7. `POST /auth/register` (e-mail + hasło): aktywny **tylko** przy `NODE_ENV=production`; hasło hashowane `PasswordHasher` przed zapisem do DB; **bez limitu** liczby użytkowników (kolejne konta dozwolone; konflikt tylko przy kolizji unikalnego e-mail/login); sukces **bez** ustawiania cookies sesji.

**Zmiana względem:** wcześniejsze F-7 „max **1** użytkownik w instancji” oraz wcześniejszy zapis ograniczający Auth UI do login/refresh/logout. Obowiązuje register multi-user w production wg `docs/auth_security.md`.

## Norma implementacji

### Wzorce i decyzje

- Guard / `APP_GUARD`: zasoby chronione akceptują **albo** ważną sesję cookie (subject = `userId`), **albo** poprawny Bearer API key.
- Chronione listy i mutacje działają w kontekście zalogowanego `userId` — bez wglądu w dane innych użytkowników.
- Refresh rotuje/odnawia cookies zgodnie z serwisem auth; logout czyści cookies.
- BFF przekazuje cookies; nie przechowuje haseł.
- Register poza production niedostępny; kolizja unikalnego e-mail/login → konflikt (409 / envelope).

### Wolno

- Trzymać nazwy zmiennych env API key / Sheets / klucza szyfrowania tokenów w `.env.example` **bez** wartości.
- Używać tego samego modelu autoryzacji po udanym Bearer co po cookie (API key = machine entry, nie izolacja multi-user).

### Nie wolno

- Używać OAuth Google jako loginu UI w v1.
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

### Zatwierdzony stack (obszar)

- `@nestjs/authentication` (`PasswordHasher`, JWT signer/verifier).
- Cookies httpOnly (Nest / Express cookie).
- Env dla `JWT_SECRET`, API key MCP, klucza szyfrowania tokenów Sheets, app secrets Google OAuth.

## Kryteria akceptacji

- [ ] Login ustawia `tt_access` i `tt_refresh` httpOnly; logout je czyści.
- [ ] Request z poprawnym Bearer API key (env) przechodzi na chroniony endpoint bez cookies.
- [ ] Request ze złym Bearer / bez sesji → 401 i envelope błędu.
- [ ] Grep / review: brak logowania sekretów na ścieżkach auth i OAuth.
- [ ] `/health` i `/metrics` bez cookie i bez Bearer.
- [ ] Po sukcesie register hasło w DB jest hashem (nie plaintext); odpowiedź **bez** cookies sesji.
- [ ] Druga rejestracja z innym e-mailem w production → sukces (kolejne konto); kolizja e-mail/login → odrzucenie (konflikt).
- [ ] Poza production `POST /auth/register` niedostępny.
- [ ] Po OAuth Sheets refresh token trafia do `User.googleRefreshToken` (zaszyfrowany), nie do `.env.google` jako SoT.

## Poza zakresem

- Google login UI, MFA, RBAC, rate limit.
- Implementacja serwera MCP.
- Sentry / WAF.
- Multi-tenancy SaaS; potwierdzenie e-mail; izolacja API key per user.
