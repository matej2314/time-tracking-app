---
wersja: 2
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-02
---

# SPEC — Bezpieczeństwo i auth

## Cel / zakres względem dokumentacji

Norma implementacji auth i sekretów wg `docs/auth_security.md`. Nie redefiniuje listy endpointów (`dokumentacja_komunikacji.md`, `SPEC-KOMUNIKACJA.md`) ani deploy (`deployment.md`).

## Wymagania

F-1. Auth UI: login/hasło + `PasswordHasher`; sesja przez cookies JWT `tt_access` / `tt_refresh` (httpOnly, path `/`, `sameSite: lax`, `secure` sterowane `COOKIE_SECURE`).

F-2. TTL JWT: access **15m**, refresh **7d** (lub równoważne maxAge cookie spójne z TTL).

F-3. Klient MCP / machine: wyłącznie **`Authorization: Bearer`** z **API key z env** — nie cookie UI i nie access JWT wydany przy loginie przeglądarki jako domyślny mechanizm MCP.

F-4. OAuth Sheets oddzielony od `/auth/*`; tokeny Google w v1 w **`.env`**.

F-5. `GET /health` i `GET /metrics` bez wymogu auth.

F-6. Hasła, JWT, API key i tokeny Google **nie** trafiają do logów ani do warstw obrazu Docker.

F-7. `POST /auth/register` (e-mail + hasło): aktywny **tylko** przy `NODE_ENV=production`; hasło hashowane `PasswordHasher` przed zapisem do DB; max **1** użytkownik w instancji; sukces **bez** ustawiania cookies sesji.

Zmiana względem: wcześniejszy zapis ograniczający Auth UI do login/refresh/logout (F-1 bez register). Obowiązuje register w production wg `docs/auth_security.md`.

## Norma implementacji

### Wzorce i decyzje

- Guard / `APP_GUARD`: zasoby chronione akceptują **albo** ważną sesję cookie, **albo** poprawny Bearer API key (spójny model użytkownika single-tenant).
- Refresh rotuje/odnawia cookies zgodnie z serwisem auth; logout czyści cookies.
- BFF przekazuje cookies; nie przechowuje haseł.
- Register poza production niedostępny; druga rejestracja przy istniejącym użytkowniku → konflikt (409 / envelope).

### Wolno

- Trzymać nazwy zmiennych env API key / Sheets w `.env.example` **bez** wartości.
- Używać tego samego `user` / kontekstu autoryzacji po udanym Bearer co po cookie (jednoużytkownikowo).

### Nie wolno

- Używać OAuth Google jako loginu UI w v1.
- Wystawiać API key w body odpowiedzi login albo w logach.
- Mieszać tokeny Sheets z cookies `tt_*`.
- Wymagać auth na `/health` / `/metrics` bez zmiany docs komunikacji i tego SPEC.
- Traktować access JWT z cookie jako jedyny wspierany mechanizm MCP.
- Ustawiać cookies sesji przy sukcesie `POST /auth/register`.
- Zapisywać hasła plaintext do DB.
- Aktywować `POST /auth/register` poza `NODE_ENV=production`.

### Zatwierdzony stack (obszar)

- `@nestjs/authentication` (`PasswordHasher`, JWT signer/verifier).
- Cookies httpOnly (Nest / Express cookie).
- Env dla `JWT_SECRET`, API key MCP, tokenów Sheets.

## Kryteria akceptacji

- [ ] Login ustawia `tt_access` i `tt_refresh` httpOnly; logout je czyści.
- [ ] Request z poprawnym Bearer API key (env) przechodzi na chroniony endpoint bez cookies.
- [ ] Request ze złym Bearer / bez sesji → 401 i envelope błędu.
- [ ] Grep / review: brak logowania sekretów na ścieżkach auth i OAuth.
- [ ] `/health` i `/metrics` bez cookie i bez Bearer.
- [ ] Po sukcesie register hasło w DB jest hashem (nie plaintext); odpowiedź **bez** cookies sesji.
- [ ] Druga rejestracja przy istniejącym użytkowniku → odrzucenie (konflikt).
- [ ] Poza production `POST /auth/register` niedostępny.

## Poza zakresem

- Google login UI, MFA, RBAC, rate limit.
- Implementacja serwera MCP.
- Sentry / WAF.
- Multi-user / potwierdzenie e-mail.
