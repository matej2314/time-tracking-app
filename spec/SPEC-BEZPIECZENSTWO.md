---
wersja: 14
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-30
---

# SPEC — Bezpieczeństwo i auth

## Cel / zakres względem dokumentacji

Norma implementacji auth i sekretów wg `docs/auth_security.md`. Nie redefiniuje listy endpointów (`dokumentacja_komunikacji.md`, `SPEC-KOMUNIKACJA.md`) ani deploy (`deployment.md`).

## Wymagania

F-1. Auth UI: login/hasło + `PasswordHasher` **oraz** (w production) Google OAuth login; sesja przez cookies JWT `tt_access` / `tt_refresh` (httpOnly, path `/`, `sameSite: lax`, `secure` sterowane `COOKIE_SECURE`). Sukces Google login ustawia **te same** cookies co `POST /auth/login`. Odczyt bieżącej tożsamości: `GET /auth/me` (sesja cookie lub Bearer) → `{ user: { id, login, hasSheetsCredential, isAdmin } }` — `hasSheetsCredential` = obecność credentiala Sheets w DB (boolean); `isAdmin` liczone po stronie API (F-12); **bez** haseł, **bez** `googleRefreshToken` / ciphertext / plaintextu tokenów; **bez** wartości `ADMIN_EMAIL_ADDRESS` w odpowiedzi.

**Zmiana względem:** F-1 bez jawnego odczytu `/auth/me`. Obowiązuje endpoint tożsamości wg `docs/auth_security.md` / `SPEC-KOMUNIKACJA.md`.

**Zmiana względem:** `/auth/me` bez flagi credentiala. Obowiązuje `hasSheetsCredential`; zakaz ekspozycji sekretów Sheets w HTTP.

**Zmiana względem:** `/auth/me` bez `isAdmin`. Obowiązuje `isAdmin` wg F-12 / `docs/auth_security.md`.

F-2. TTL JWT: access **15m**, refresh **7d** (lub równoważne maxAge cookie spójne z TTL).

F-3. Klient MCP / machine: wyłącznie **`Authorization: Bearer <plaintext>`** — klucz API **użytkownika** (rekord `ApiKeys`, weryfikacja **hasha**); subject = `userId` właściciela. **Nie** cookie UI i nie access JWT z loginu przeglądarki jako domyślny mechanizm MCP. **Nie** ma long-lived API key w zmiennej środowiskowej ani wymogu walidacji takiej zmiennej przy starcie.

**Zmiana względem:** F-3 „API key z env / jeden klucz na instancję / bez izolacji per user”. Obowiązuje per-user Bearer z DB wg `docs/auth_security.md`.

F-3a. Hash sekretu klucza API: ta sama biblioteka co auth (`PasswordHasher` / `@nestjs/authentication`) z **osobną** polityką parametrów hashowania względem haseł UI; polityka haseł auth (F-8) **bez zmian**. Kolumna `ApiKeys.keyHash` przechowuje **wyłącznie** materiał weryfikacji (`salt` + digest); **zakaz** utrwalania w DB parametrów polityki scrypt (`ln` / `r` / `p`, identyfikator schematu typu `$scrypt$`) — polityka wyłącznie w konfiguracji hashera aplikacji. Plaintext **nigdy** nie jest SoT w DB. CRUD kluczy (create / list / delete) **tylko** przy sesji cookie; Bearer **nie** zarządza kluczami. Plaintext ujawniany **jednorazowo** wyłącznie w odpowiedzi create; zakaz logowania plaintextu / `keyHash`.

**Zmiana względem:** F-3a „hash w DB” bez granicy persistence polityki. Obowiązuje: `keyHash` bez parametrów scrypt w kolumnie; polityka tylko w aplikacji — wg `docs/auth_security.md`.

F-4. OAuth Sheets dla kont hasłowych: oddzielony pod `/integrations/sheets/*`. Refresh token użytkownika w **`User.googleRefreshToken`** (ciphertext at-rest; klucz szyfrowania w env, np. `GOOGLE_TOKEN_ENCRYPTION_KEY`); app client secrets Google (`GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`) w `.env`; redirect Sheets → `GOOGLE_REDIRECT_URI`; redirect Google login → `GOOGLE_LOGIN_REDIRECT_URI`. Zakaz logowania wartości tokena. Zakaz mieszania tokenów Sheets z cookies `tt_*`.

**Zmiana względem:** wcześniejsze F-4 „tokeny Google w v1 w `.env`”. Obowiązuje SoT w DB per User; `.env.google` nie jest SoT runtime.

F-5. `GET /health` i `GET /metrics` bez wymogu auth.

F-6. Hasła, JWT, plaintext / hash kluczy API i tokeny Google **nie** trafiają do logów ani do warstw obrazu Docker; root `.dockerignore` trzyma m.in. `.env*` i `client_secret*.json` poza kontekstem builda (szczegóły: `docs/deployment.md`, `SPEC-GRANICE.md` F-13).

F-7. `POST /auth/register` (e-mail + hasło): aktywny **tylko** przy `NODE_ENV=production`; hasło hashowane `PasswordHasher` przed zapisem do DB; **bez limitu** liczby użytkowników (kolejne konta dozwolone; konflikt **409** przy kolizji unikalnego e-mail/login **oraz** gdy e-mail jest dokładnie równy `ADMIN_EMAIL_ADDRESS` — ta sama odpowiedź 409 co zajęty adres); sukces **bez** ustawiania cookies sesji.

**Zmiana względem:** wcześniejsze F-7 „max **1** użytkownik w instancji” oraz wcześniejszy zapis ograniczający Auth UI do login/refresh/logout. Obowiązuje register multi-user w production wg `docs/auth_security.md`.

**Zmiana względem:** F-7 konflikt wyłącznie przy kolizji unikalnego e-mail/login. Obowiązuje także odrzucenie adresu admina tą samą odpowiedzią **409** (F-12).

F-8. Przy `POST /auth/register` hasło musi spełniać politykę złożoności z `docs/auth_security.md`: długość **12–32**; ≥1 cyfra `0-9`; ≥1 wielka litera `A-Z`; ≥1 znak specjalny z listy ``!@#$%^&*()_+-=[]{}|;:,.<>?``; alfabet liter/cyfr tylko ASCII; klasy nie zastępują się nawzajem; **bez** wymogu małej litery. Naruszenie → odrzucenie walidacji (envelope) **przed** hashem/zapisem. API = SoT; BFF może lustrzać. `POST /auth/login` **nie** rewaliduje złożoności (hash / match jak dziś); istniejące konta bez forced reset.

**Zmiana względem:** F-7 bez reguł złożoności hasła. Obowiązuje polityka wyłącznie na register; login bez tej walidacji.

F-9. Google OAuth login UI: aktywny **tylko** przy `NODE_ENV=production` (`GET /auth/google` + `GET /auth/google/callback`). Pierwszy login z nieznanym e-mailem → auto-tworzenie `User` (`passwordHash` może być `null`). Kolizja e-mail → logowanie do **istniejącego** konta (bez drugiego rekordu). Przy Google path: jeden consent identity + Sheets → zapis `User.googleRefreshToken` (ciphertext). Poza production ścieżki niedostępne.

**Zmiana względem:** „Nie wolno: Używać OAuth Google jako loginu UI w v1” oraz „Poza zakresem: Google login UI”. Obowiązuje Google login w production wg `docs/auth_security.md`; zabrania się go poza production.

F-10. Podpis / weryfikacja OAuth **state** (Google login i Sheets): helpery pure z parametrem sekretu JWT (`jwtSecret`); caller (`AuthService` / serwisy OAuth / kontroler) dostarcza sekret z **`ConfigService`**. Moduły helperów **nie** czytają `process.env.JWT_SECRET`. Sekrety i app config Google w tych serwisach Nest — z ConfigService (poza gate’ami `NODE_ENV` przez `process.env`). Norma **nie** usuwa defaultu `process.env` w `packages/shared` crypto (szyfrowanie refresh tokena przy braku argumentu klucza).

**Zmiana względem:** milczenie o źródle `JWT_SECRET` w helperach state (ad-hoc env w helperze było niesprzeczne z ciszą SPEC). Obowiązuje wariant A wg `docs/architektura.md` / `SPEC-GRANICE.md` F-14.

F-11. **Sesja UI ważna vs obecność cookie:** obecność `tt_access` / `tt_refresh` **nie** wystarcza do uznania użytkownika za zalogowanego. Sesja ważna = udowodniona tożsamość: `GET /auth/me` OK (ważny access) **albo** udane odnowienie przez refresh (BFF Route Handler `refresh-redirect` → Nest `/auth/refresh` z `Set-Cookie`). Sam `tt_refresh` wymaga odnowienia przed wejściem do `(app)` / redirectem na `/home`.

**Martwa sesja:** są cookies `tt_*`, ale `GET /auth/me` → 401 **i** odnowienie failuje (albo jest zablokowane one-shot bounce po nieudanym odzyskaniu). Przy martwej sesji / fail odnowienia BFF **musi** wyczyścić `tt_access`, `tt_refresh` oraz pomocnicze `tt_refresh_bounce`, potem dopiero login (`/` / redirect na `/`).

**Happy path:** wygasły access + ważny refresh → odnowienie BFF → dalsza praca w appce bez pętli redirectów.

**`tt_refresh_bounce`:** opcjonalny one-shot anty-pętli layout ↔ refresh; **nie** zastępuje clear cookies.

**Zmiana względem:** domniemanie / cisza pozwalające traktować „cookie w jarze” jako sesję ważną. Obowiązuje walidacja / odnowienie + clear przy fail — wg `docs/auth_security.md`.

F-12. **Administrator instancji** (wg `docs/auth_security.md`, `docs/dokumentacja_komunikacji.md`): konto, którego `User.login` jest **dokładnie** równy `ADMIN_EMAIL_ADDRESS`; porównanie rozróżnia wielkość liter. Zmienna nieustawiona lub pusta → nikt nie jest adminem; aplikacja startuje normalnie. `GET /auth/me` zwraca `isAdmin: boolean` liczone w API. `POST /auth/register` odrzuca adres admina tą samą odpowiedzią **409** co zajęty adres. `GET /statistics/admin`: sesja **wyłącznie** z cookie; brak sesji lub `Authorization: Bearer` → **401**; zalogowany nie-admin → **403**. Autoryzacja egzekwowana w **API** — ukrycie pozycji menu **nie** wystarcza. To **jawny wyjątek** od izolacji per `userId` i od „RBAC poza zakresem”: jeden admin, bez systemu ról, tylko dane widoku `/admin` (`email`/`login`, `projectCount`, `workMs`, `lastActivityAt`, `openSessionStartedAt`, `registeredAt`), bez wglądu w projekty, taski i interwały. Przed ustawieniem zmiennej operator sprawdza, że konto o tym adresie należy do administratora albo nie istnieje.

**Zmiana względem:** brak normy administratora; izolacja per `userId` bez wyjątku. Obowiązuje F-12.

**Zmiana względem:** F-12 z wyjątkiem ograniczonym do agregatów. Obowiązują także daty `lastActivityAt` i `openSessionStartedAt`.

## Norma implementacji

### Wzorce i decyzje

- Guard / `APP_GUARD`: zasoby chronione (poza `/api-keys*`) akceptują **albo** ważną sesję cookie (subject = `userId`), **albo** poprawny Bearer klucza użytkownika (lookup hasha → `userId`).
- Endpointy `/api-keys*` — **tylko** cookie; Bearer odrzucany.
- Chronione listy i mutacje działają w kontekście zalogowanego `userId` — bez wglądu w dane innych użytkowników. **Wyjątek F-12:** `GET /statistics/admin` (cookie, tylko admin) zwraca agregaty oraz daty `lastActivityAt` i `openSessionStartedAt` wszystkich użytkowników.
- `GET /statistics/admin` **nie** przyjmuje Bearer (F-12).
- Refresh rotuje/odnawia cookies zgodnie z serwisem auth; logout czyści cookies.
- BFF: przed uznaniem sesji UI za ważną — me OK albo udane odnowienie; przy fail / martwej sesji clear `tt_*` (+ bounce) przed loginem (F-11).
- BFF przekazuje cookies; nie przechowuje haseł.
- Register poza production niedostępny; kolizja unikalnego e-mail/login **oraz** adres admina (F-12) → konflikt (409 / envelope).
- Walidacja polityki hasła (F-8) wyłącznie na `POST /auth/register`; login DTO **bez** tych reguł.
- Google login poza production niedostępny; cookies po callback = ten sam mechanizm co po loginie hasłem; token Sheets **nie** trafia do `tt_*`.
- OAuth state: pure helper + `jwtSecret` z callera (ConfigService); bez `process.env` w module helpera.

### Wolno

- Trzymać nazwy zmiennych env (`JWT_SECRET`, klucz szyfrowania tokenów Sheets, app secrets Google / `GOOGLE_LOGIN_REDIRECT_URI`) w `.env.example` **bez** wartości — **bez** machine API key w env.
- Używać tego samego modelu autoryzacji zasobów po udanym Bearer (subject = właściciel klucza) co po cookie.
- Lustrzać politykę F-8 w BFF przy register (jak mismatch haseł); SoT pozostaje w API.
- Tworzyć konta z `passwordHash = null` wyłącznie przez Google login (production).
- Czytać `process.env.NODE_ENV` wyłącznie w gate’ach production (register / Google login) — spójnie z `SPEC-GRANICE.md` F-14.
- Zachować default odczytu env w shared crypto przy braku jawnego argumentu klucza (poza zakresem F-10).

### Nie wolno

- Używać OAuth Google jako loginu UI **poza** `NODE_ENV=production`.
- Wystawiać plaintext klucza API w body poza jednorazową odpowiedzią create; logować plaintext / `keyHash`.
- Utrwalać w `ApiKeys.keyHash` parametry polityki scrypt (`ln` / `r` / `p`, `$scrypt$` lub równoważny self-describing PHC z polityką) — polityka wyłącznie w hasherze aplikacji (F-3a).
- Wymagać / trzymać machine API key w env i w walidacji konfiguracji startowej.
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
- Pozwalać Bearerowi create / list / delete kluczy API.
- Czytać `process.env.JWT_SECRET` (ani innych sekretów z walidacji) wewnątrz helperów OAuth state — sekret tylko z parametru callera (F-10).
- Uznawać użytkownika za zalogowanego wyłącznie na podstawie obecności `tt_access` / `tt_refresh` bez me / udanego refresh (F-11).
- Po fail odnowienia / martwej sesji zostawiać `tt_refresh` (lub inne `tt_*`) i redirectować z powrotem do `(app)` / `/home` bez clear (F-11).
- Traktować sam `tt_refresh_bounce` jako zamiennik clear cookies (F-11).
- Wysyłać `ADMIN_EMAIL_ADDRESS` do frontendu lub logów (F-12).
- Udostępniać `GET /statistics/admin` przez Bearer (F-12).
- Uznawać ukrycie pozycji menu **„Admin”** za wystarczającą autoryzację widoku `/admin` (F-12).

### Zatwierdzony stack (obszar)

- `@nestjs/authentication` (`PasswordHasher`, JWT signer/verifier) — w tym hash kluczy API z osobną polityką parametrów.
- Cookies httpOnly (Nest / Express cookie).
- Env dla `JWT_SECRET`, klucza szyfrowania tokenów Sheets, app secrets Google OAuth (w tym `GOOGLE_LOGIN_REDIRECT_URI`) — **bez** API key MCP w env; odczyt w Nest przez ConfigService (F-10 / `SPEC-GRANICE.md` F-14).

## Kryteria akceptacji

- [ ] Login (hasło lub Google w production) ustawia `tt_access` i `tt_refresh` httpOnly; logout je czyści.
- [ ] Request z poprawnym Bearer (klucz użytkownika z DB) przechodzi na chroniony endpoint bez cookies; subject = właściciel klucza.
- [ ] Po create `ApiKeys.keyHash` w persistence to materiał `salt`+digest **bez** parametrów polityki scrypt (`$scrypt$`, `ln=` itd.) — F-3a.
- [ ] Request ze złym Bearer / bez sesji → 401 i envelope błędu.
- [ ] Brak wymogu / obecności machine API key w env i w walidacji startowej.
- [ ] Grep / review: brak logowania sekretów na ścieżkach auth, OAuth i kluczy API.
- [ ] `/health` i `/metrics` bez cookie i bez Bearer.
- [ ] Po sukcesie register hasło w DB jest hashem (nie plaintext); odpowiedź **bez** cookies sesji.
- [ ] Druga rejestracja z innym e-mailem w production → sukces (kolejne konto); kolizja e-mail/login **oraz** adres `ADMIN_EMAIL_ADDRESS` → odrzucenie (konflikt 409).
- [ ] Poza production `POST /auth/register` i Google login niedostępne.
- [ ] Register z hasłem poniżej polityki F-8 → odrzucenie walidacji (bez zapisu / bez hasha sukcesu).
- [ ] Login ze starym/słabszym hasłem istniejącego konta → bez wymogu spełnienia F-8 przy samym loginie.
- [ ] Po OAuth Sheets (Connect) lub Google login path refresh token trafia do `User.googleRefreshToken` (zaszyfrowany), nie do `.env.google` jako SoT.
- [ ] Pierwszy Google login tworzy User; ponowny z tym samym e-mailem loguje istniejące konto.
- [ ] `GET /auth/me` przy ważnej sesji zwraca `id` + `login` + `hasSheetsCredential` + `isAdmin`; bez sekretów / `googleRefreshToken` / wartości `ADMIN_EMAIL_ADDRESS` w body; bez sesji → 401.
- [ ] F-12: `User.login` dokładnie równy ustawionemu `ADMIN_EMAIL_ADDRESS` → `isAdmin: true`; inna wielkość liter, brak lub pusta zmienna → `isAdmin: false`; aplikacja startuje przy braku zmiennej.
- [ ] F-12: `GET /statistics/admin` z cookie admina → 200; cookie nie-admina → 403; brak sesji lub Bearer → 401.
- [ ] F-12: `POST /auth/register` z adresem równym `ADMIN_EMAIL_ADDRESS` → 409 (ta sama klasa odpowiedzi co zajęty adres).
- [ ] Review: wartość `ADMIN_EMAIL_ADDRESS` nie trafia do odpowiedzi HTTP frontendu ani do logów.
- [ ] Review: helpery OAuth state przyjmują `jwtSecret` z callera; brak `process.env.JWT_SECRET` w module helpera; Nest auth/OAuth czyta sekrety przez ConfigService (F-10).
- [ ] Fail refresh / martwa sesja: BFF czyści `tt_access`, `tt_refresh`, `tt_refresh_bounce`; użytkownik ląduje na `/` bez pętli; pozostały `tt_refresh` nie pcha z powrotem do `(app)` bez walidacji (F-11).
- [ ] Wygasły access + ważny refresh → odnowienie → wejście do appki; sam `tt_refresh` bez udanego odnowienia **nie** otwiera `(app)` (F-11).

## Poza zakresem

- MFA, RBAC jako system ról (wielu adminów, uprawnienia, zarządzanie użytkownikami), rate limit. Jeden administrator instancji (F-12) — **w zakresie**.
- Implementacja serwera MCP.
- Sentry / WAF.
- Multi-tenancy SaaS; potwierdzenie e-mail; osobny flow „ustaw hasło później” dla kont tylko-Google.
- Rotacja / TTL / scopes / rate limit per klucz API.
