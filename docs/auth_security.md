---
wersja: 13
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-30
---

# Auth i bezpieczeństwo — Time Tracking App

Mechanizmy uwierzytelniania i granice sekretów. Kontrakt ścieżek: `dokumentacja_komunikacji.md`. Norma: `spec/SPEC-BEZPIECZENSTWO.md`.

## Trzy osobne mechanizmy

| Mechanizm | Do czego | Wejście |
|-----------|----------|---------|
| **Auth UI** | Sesja przeglądarki (BFF → API) | login + hasło **albo** Google OAuth login (production) → cookies JWT |
| **API key (MCP / machine)** | Ten sam kontrakt zasobów API bez cookies; kontekst właściciela klucza | `Authorization: Bearer <plaintext>` — klucz wygenerowany przez użytkownika (hash w DB) |
| **OAuth Google Sheets** | Dostęp workera/api do arkuszy użytkownika | konta hasłowe: flow `/integrations/sheets/*`; konta Google-login: ten sam consent przy `/auth/google*` → refresh token w **`User.googleRefreshToken`** (zaszyfrowany) |

Nie mylić: OAuth Sheets dla kont hasłowych **nie** loguje do UI; Google login **jest** loginem UI (production) i przy tym samym consent może też zapisać credential Sheets; API key **nie** zastępuje cookies UI i **nie** zarządza kluczami.

## Auth UI

- Hash haseł: `PasswordHasher` (`@nestjs/authentication`) — hasło hashowane przed zapisem do DB (także przy rejestracji). Konta utworzone wyłącznie przez Google login mogą mieć `passwordHash = null`.
- JWT: access TTL **15m**, refresh TTL **7d**; claim `typ`: `access` | `refresh`.
- Cookies httpOnly: `tt_access`, `tt_refresh`, path `/`.
- Atrybuty (jak w kodzie): `sameSite: "lax"`; `secure` gdy `COOKIE_SECURE=true`.
- Endpointy sesji: `POST /auth/login`, `/auth/refresh`, `/auth/logout`; odczyt tożsamości: **`GET /auth/me`** (wymaga ważnej sesji cookie **lub** Bearer) → `{ user: { id, login, hasSheetsCredential, isAdmin } }` — `hasSheetsCredential` informuje UI o **obecności** credentiala Sheets w DB (boolean); `isAdmin` liczone po stronie API (`User.login` dokładnie równy `ADMIN_EMAIL_ADDRESS`, porównanie rozróżnia wielkość liter; zmienna nieustawiona lub pusta → `false`); wartość zmiennej **nie** trafia do frontendu; **bez** haseł, **bez** `googleRefreshToken` / ciphertext / plaintextu tokenów w odpowiedzi; używane m.in. przez shell (etykieta menu, pozycja **„Admin”**) oraz empty state `/sheets`.
- **Sesja ważna vs obecność cookie:** obecność `tt_access` / `tt_refresh` w jarze **nie** oznacza sesji ważnej. Sesja ważna = udowodniona tożsamość: ważny access (`GET /auth/me` OK) **albo** udane odnowienie przez refresh (BFF → Nest `/auth/refresh`, typowo Route Handler `refresh-redirect` z `Set-Cookie`). Sam `tt_refresh` wymaga odnowienia zanim BFF / layout uzna użytkownika za zalogowanego.
- **Martwa sesja:** są cookies `tt_*`, ale nie da się ustalić tożsamości (`GET /auth/me` → 401) **i** odnowienie przez refresh się nie udaje (albo jest zablokowane one-shot bounce po nieudanym odzyskaniu). Przy martwej sesji / fail odnowienia BFF **musi** wyczyścić `tt_access`, `tt_refresh` oraz pomocnicze `tt_refresh_bounce`, potem dopiero pokazać logowanie (`/` / redirect na `/`).
- **Happy path odnowienia:** wygasły access + **ważny** refresh → BFF odnawia sesję → dalsza praca w appce bez pętli redirectów.
- **`tt_refresh_bounce`:** opcjonalny cookie one-shot anty-pętli layout ↔ `refresh-redirect`. Działa **tylko** wraz z regułą clear powyżej; sam bounce **nie** zastępuje czyszczenia cookies sesji UI.
- **Google login (tylko production):** `GET /auth/google` (start) + `GET /auth/google/callback`. Sukces → **te same** cookies `tt_access` / `tt_refresh` co po `POST /auth/login`. Pierwszy Google login z nieznanym e-mailem → auto-tworzenie `User` (e-mail z Google; `passwordHash` może być `null`). Kolizja e-mail (konto już w DB) → **logowanie do istniejącego** konta (bez drugiego rekordu). Poza `NODE_ENV=production` ścieżki Google login są **niedostępne** (dev/test: seed / login hasłem bez zmian).

**Zmiana względem:** domniemanie „cookie `tt_*` w jarze = zalogowany / wolno wejść do `(app)`”. Obowiązuje: sesja ważna tylko po udowodnionej tożsamości (me OK lub udane odnowienie); fail / martwa sesja → clear cookies przed loginem.

**Zmiana względem:** brak jawnego endpointu odczytu bieżącego użytkownika. Obowiązuje `GET /auth/me` przy ważnej sesji / Bearer.

**Zmiana względem:** `/auth/me` bez sygnału o credentialu Sheets. Obowiązuje `hasSheetsCredential`; zakaz ekspozycji `googleRefreshToken` / ciphertext w odpowiedziach HTTP (w tym `/auth/me`).

**Zmiana względem:** `/auth/me` bez flagi administratora. Obowiązuje `isAdmin`; zakaz wysyłania `ADMIN_EMAIL_ADDRESS` do frontendu.
- **Rejestracja (production):** `POST /auth/register` — body: e-mail + hasło; konto od razu aktywne (bez potwierdzenia e-mail); **bez limitu** liczby użytkowników (kolejne rejestracje tworzą kolejne konta; konflikt **409** przy kolizji unikalnego e-mail/login **oraz** gdy e-mail jest dokładnie równy `ADMIN_EMAIL_ADDRESS` — ta sama odpowiedź 409 co zajęty adres, bo rejestracja nie potwierdza e-maila). Endpoint aktywny **tylko** przy `NODE_ENV=production`; poza production niedostępny (dev bez zmian — seed / login jak dziś). Sukces rejestracji **nie** ustawia cookies; użytkownik loguje się osobno przez `POST /auth/login` albo Google login.
- **Polityka hasła (tylko register):** hasło musi mieć długość **12–32** znaków oraz ≥1 cyfrę `0-9`, ≥1 wielką literę `A-Z` i ≥1 znak specjalny z listy ``!@#$%^&*()_+-=[]{}|;:,.<>?``. Alfabet liter/cyfr: tylko ASCII; klasy nie zastępują się nawzajem; znaki spoza listy specjalnych nie liczą się jako „specjalny”. **Bez** wymogu małej litery. API = SoT odrzucenia (przed hashem/zapisem); BFF może lustrzać te same reguły (jak mismatch haseł). Istniejące konta: bez wymuszonej zmiany hasła.
- **`POST /auth/login`:** weryfikacja hasła jak dziś (hash / match) — **bez** rewalidacji złożoności; słabsze hasła istniejących kont nadal logują się. Login e-mail+hasło i register pozostają **pełnoprawnym fallbackiem** obok Google.

**Zmiana względem:** wcześniejsza norma „max **1** użytkownik / kolejna rejestracja → konflikt limitu”. Obowiązuje: otwarta rejestracja wielu kont w production.

**Zmiana względem:** brak reguł złożoności hasła przy register. Obowiązuje: polityka 12–32 + klasy wyłącznie przy `POST /auth/register`; login bez tej walidacji.

**Zmiana względem:** „Google login UI poza v1”. Obowiązuje: Google OAuth login UI w **production** (cookies `tt_*`); niedostępny poza production.

**Zmiana względem:** konflikt rejestracji wyłącznie przy kolizji unikalnego e-mail/login. Obowiązuje także odrzucenie adresu admina tą samą odpowiedzią **409**.

## Administrator instancji

- Admin = konto, którego `User.login` jest **dokładnie** równy `ADMIN_EMAIL_ADDRESS`; porównanie rozróżnia wielkość liter. Brak osobnej tabeli ról.
- Zmienna nieustawiona lub pusta → nikt nie jest adminem; aplikacja startuje normalnie.
- Przed ustawieniem zmiennej operator sprawdza, że konto o tym adresie należy do administratora albo nie istnieje. W production konto admina powstaje przed ustawieniem zmiennej albo przez logowanie Google (kolejność: `deployment.md`).
- Poza production (brak rejestracji i logowania Google) adminem jest istniejące konto, którego `login` zgadza się ze zmienną.
- `GET /statistics/admin`: sesja **wyłącznie** z cookie. Brak sesji lub `Authorization: Bearer` → **401**; zalogowany nie-admin → **403**. Autoryzacja egzekwowana w API; ukrycie menu nie wystarcza.
- To **jawny wyjątek** od izolacji per `userId` i od „RBAC poza zakresem”: jeden admin, bez systemu ról, tylko dane widoku `/admin`: agregaty oraz daty `lastActivityAt` i `openSessionStartedAt`, bez wglądu w projekty, taski i odcinki.
- **Zmiana względem:** wyjątek obejmujący same agregaty. Obowiązuje rozszerzenie o dwie daty aktywności innych kont.

**Zmiana względem:** brak roli administratora; RBAC poza v1 bez wyjątku. Obowiązuje pojedynczy admin wg powyżej.

## Bearer (MCP / API)

- Klucz API **per użytkownik**: plaintext w nagłówku `Authorization: Bearer <plaintext>`; weryfikacja przez **hash** w tabeli `ApiKeys`; subject = `userId` właściciela rekordu. Chronione zasoby działają w kontekście tego użytkownika (jak cookie).
- **Nie** ma long-lived API key w zmiennej środowiskowej ani wymogu walidacji takiej zmiennej przy starcie aplikacji.
- Hash sekretu klucza: ta sama biblioteka co auth (`PasswordHasher` / `@nestjs/authentication`), z **osobną** polityką parametrów hashowania względem haseł UI; polityka haseł auth **bez zmian**. Plaintext **nigdy** nie jest SoT w DB.
- **`ApiKeys.keyHash`:** wyłącznie materiał weryfikacji (`salt` + digest, np. `salt$digest`). **Zakaz** utrwalania w tej kolumnie parametrów polityki scrypt (`ln` / `r` / `p`, identyfikator schematu typu `$scrypt$`). Polityka parametrów żyje **tylko** w kodzie aplikacji (konfiguracja hashera). Zmiana parametrów w kodzie → istniejące compact-hashe przestają weryfikować; użytkownik tworzy klucz od nowa (brak plaintextu do rehashu).
- Zarządzanie kluczami (create / list / delete): **wyłącznie** przy sesji cookie (UI/BFF). Bearer **nie** tworzy, nie listuje i nie usuwa kluczy.
- Jednorazowe ujawnienie plaintextu: **tylko** w odpowiedzi `POST /api-keys` (create). List i persistence bez plaintextu i bez ujawniania `keyHash`.
- Limit: max **3** klucze na `userId`; `keyName` wymagany, niepusty, **globalnie unikalny**.
- Nie logować plaintextu klucza ani `keyHash`.
- Implementacja serwera MCP — poza tym monorepo; ten dokument ustala tylko kontrakt wejścia do API.

**Zmiana względem:** „jeden long-lived API key w env / jeden klucz na instancję / bez izolacji per user”. Obowiązuje: klucze użytkownika w DB (hash); Bearer = plaintext użytkownika; subject = `userId`; CRUD tylko cookie.

**Zmiana względem:** wcześniejszy zapis „hash w DB” bez granicy persistence. Obowiązuje: `keyHash` = materiał `salt`+digest **bez** parametrów polityki scrypt w tabeli `ApiKeys`; polityka tylko w aplikacji.

## OAuth Sheets

- Prefiks dla kont e-mail+hasło (oraz uzupełnienia credentiali poza Google-login path): `/integrations/sheets/...` (start + callback).
- **Konta Google-login (production):** przy udanym Google login **jeden** consent (identity + scope Sheets) → zapis zaszyfrowanego refresh tokena do `User.googleRefreshToken` (ten sam model co multi-user / Faza 13). Osobne „Połącz Sheets” **nie** jest wymagane do pierwszego credentiala po takim loginie.
- **Konta hasłowe:** OAuth Sheets bez zmian — `/integrations/sheets/*`; login hasłem **nie** dostaje scope Sheets.
- **Zmiana względem:** „tokeny Google w `.env` / `.env.google` (instancja jednoużytkownikowa)”. Obowiązuje: refresh token użytkownika w kolumnie **`User.googleRefreshToken`** (ciphertext at-rest; klucz szyfrowania w env, np. `GOOGLE_TOKEN_ENCRYPTION_KEY`); app client secrets (`GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`) nadal w `.env` (wspólne dla instancji). Redirect URI: Sheets → `GOOGLE_REDIRECT_URI` (pod `/integrations/sheets/…`); Google login → `GOOGLE_LOGIN_REDIRECT_URI` (pod `/auth/google/callback`). `.env.google` **nie** jest SoT runtime.
- Nie logować wartości tokenów; nie wkładać ich do cookies sesji UI (`tt_*` ≠ token Sheets).
- UI poznaje wyłącznie **obecność** credentiala (`hasSheetsCredential` w `/auth/me`) — nigdy samego sekretu.

## Publiczne i sekrety

- Bez auth: `GET /health`, `GET /metrics` (api; worker metrics = scrape ops).
- W env m.in.: `JWT_SECRET`, klucz szyfrowania tokenów Sheets, app secrets Google OAuth (w tym osobny redirect login), hasła DB — **nie** w obrazie Docker ani w git; kontekst builda filtruje m.in. `.env*` / `client_secret*.json` (`.dockerignore`, `deployment.md`). **Bez** machine / MCP API key w env.
- Logi: bez haseł, refresh/access tokenów, plaintextu / hasha kluczy API, tokenów Google (`observability.md`).

## Poza v1

MFA, RBAC jako system ról (wielu adminów, uprawnienia, zarządzanie użytkownikami), multi-tenancy SaaS, rate limit logowania, Sentry; rotacja / TTL / scopes / rate limit per klucz API. Jeden administrator instancji i odczyt `/admin` — **w zakresie** (`dokumentacja_koncepcyjna.md`).
