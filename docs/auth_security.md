---
wersja: 5
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-05
---

# Auth i bezpieczeństwo — Time Tracking App

Mechanizmy uwierzytelniania i granice sekretów. Kontrakt ścieżek: `dokumentacja_komunikacji.md`. Norma: `spec/SPEC-BEZPIECZENSTWO.md`.

## Trzy osobne mechanizmy

| Mechanizm | Do czego | Wejście |
|-----------|----------|---------|
| **Auth UI** | Sesja przeglądarki (BFF → API) | login + hasło → cookies JWT |
| **API key (MCP / machine)** | Ten sam kontrakt zasobów API bez cookies | `Authorization: Bearer <API_KEY>` z env |
| **OAuth Google Sheets** | Dostęp workera/api do arkuszy użytkownika | flow `/integrations/sheets/*`; refresh token użytkownika w **`User.googleRefreshToken`** (zaszyfrowany) |

Nie mylić: OAuth Sheets **nie** loguje do UI; API key **nie** zastępuje cookies UI.

## Auth UI

- Hash haseł: `PasswordHasher` (`@nestjs/authentication`) — hasło hashowane przed zapisem do DB (także przy rejestracji).
- JWT: access TTL **15m**, refresh TTL **7d**; claim `typ`: `access` | `refresh`.
- Cookies httpOnly: `tt_access`, `tt_refresh`, path `/`.
- Atrybuty (jak w kodzie): `sameSite: "lax"`; `secure` gdy `COOKIE_SECURE=true`.
- Endpointy sesji: `POST /auth/login`, `/auth/refresh`, `/auth/logout`.
- **Rejestracja (production):** `POST /auth/register` — body: e-mail + hasło; konto od razu aktywne (bez potwierdzenia e-mail); **bez limitu** liczby użytkowników (kolejne rejestracje tworzą kolejne konta; konflikt tylko przy kolizji unikalnego e-mail/login). Endpoint aktywny **tylko** przy `NODE_ENV=production`; poza production niedostępny (dev bez zmian — seed / login jak dziś). Sukces rejestracji **nie** ustawia cookies; użytkownik loguje się osobno przez `POST /auth/login`.
- **Polityka hasła (tylko register):** hasło musi mieć długość **12–32** znaków oraz ≥1 cyfrę `0-9`, ≥1 wielką literę `A-Z` i ≥1 znak specjalny z listy ``!@#$%^&*()_+-=[]{}|;:,.<>?``. Alfabet liter/cyfr: tylko ASCII; klasy nie zastępują się nawzajem; znaki spoza listy specjalnych nie liczą się jako „specjalny”. **Bez** wymogu małej litery. API = SoT odrzucenia (przed hashem/zapisem); BFF może lustrzać te same reguły (jak mismatch haseł). Istniejące konta: bez wymuszonej zmiany hasła.
- **`POST /auth/login`:** weryfikacja hasła jak dziś (hash / match) — **bez** rewalidacji złożoności; słabsze hasła istniejących kont nadal logują się.

**Zmiana względem:** wcześniejsza norma „max **1** użytkownik / kolejna rejestracja → konflikt limitu”. Obowiązuje: otwarta rejestracja wielu kont w production.

**Zmiana względem:** brak reguł złożoności hasła przy register. Obowiązuje: polityka 12–32 + klasy wyłącznie przy `POST /auth/register`; login bez tej walidacji.

## Bearer (MCP / API)

- Osobny **long-lived API key** w zmiennej środowiskowej (nie access JWT z loginu UI) — **jeden klucz na instancję** (bez izolacji per user).
- Nagłówek: `Authorization: Bearer <API_KEY>`.
- Chroni te same zasoby co sesja UI (poza `/health`, `/metrics`).
- Implementacja serwera MCP — poza tym monorepo; ten dokument ustala tylko kontrakt wejścia do API.

## OAuth Sheets

- Prefiks: `/integrations/sheets/...` (start + callback).
- **Zmiana względem:** „tokeny Google w `.env` / `.env.google` (instancja jednoużytkownikowa)”. Obowiązuje: refresh token użytkownika w kolumnie **`User.googleRefreshToken`** (ciphertext at-rest; klucz szyfrowania w env, np. `GOOGLE_TOKEN_ENCRYPTION_KEY`); app client secrets (`GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_REDIRECT_URI`) nadal w `.env` (wspólne dla instancji). `.env.google` **nie** jest SoT runtime.
- Nie logować wartości tokenów; nie wkładać ich do cookies sesji UI.

## Publiczne i sekrety

- Bez auth: `GET /health`, `GET /metrics` (api; worker metrics = scrape ops).
- W env m.in.: `JWT_SECRET`, API key MCP, klucz szyfrowania tokenów Sheets, app secrets Google OAuth, hasła DB — **nie** w obrazie Docker ani w git; kontekst builda filtruje m.in. `.env*` / `client_secret*.json` (`.dockerignore`, `deployment.md`).
- Logi: bez haseł, refresh/access tokenów, API key, tokenów Google (`observability.md`).

## Poza v1

Google login UI, MFA, RBAC, multi-tenancy SaaS, rate limit logowania, Sentry.
