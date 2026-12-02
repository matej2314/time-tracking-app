---
wersja: 2
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-02
---

# Auth i bezpieczeństwo — Time Tracking App

Mechanizmy uwierzytelniania i granice sekretów. Kontrakt ścieżek: `dokumentacja_komunikacji.md`. Norma: `spec/SPEC-BEZPIECZENSTWO.md`.

## Trzy osobne mechanizmy

| Mechanizm | Do czego | Wejście |
|-----------|----------|---------|
| **Auth UI** | Sesja przeglądarki (BFF → API) | login + hasło → cookies JWT |
| **API key (MCP / machine)** | Ten sam kontrakt zasobów API bez cookies | `Authorization: Bearer <API_KEY>` z env |
| **OAuth Google Sheets** | Dostęp workera/api do arkuszy użytkownika | flow `/integrations/sheets/*`; tokeny w **`.env`** |

Nie mylić: OAuth Sheets **nie** loguje do UI; API key **nie** zastępuje cookies UI.

## Auth UI

- Hash haseł: `PasswordHasher` (`@nestjs/authentication`) — hasło hashowane przed zapisem do DB (także przy rejestracji).
- JWT: access TTL **15m**, refresh TTL **7d**; claim `typ`: `access` | `refresh`.
- Cookies httpOnly: `tt_access`, `tt_refresh`, path `/`.
- Atrybuty (jak w kodzie): `sameSite: "lax"`; `secure` gdy `COOKIE_SECURE=true`.
- Endpointy sesji: `POST /auth/login`, `/auth/refresh`, `/auth/logout`.
- **Rejestracja (production):** `POST /auth/register` — body: e-mail + hasło; konto od razu aktywne (bez potwierdzenia e-mail); max **1** użytkownik w instancji (kolejna rejestracja → konflikt). Endpoint aktywny **tylko** przy `NODE_ENV=production`; poza production niedostępny (dev bez zmian — seed / login jak dziś). Sukces rejestracji **nie** ustawia cookies; użytkownik loguje się osobno przez `POST /auth/login`.

## Bearer (MCP / API)

- Osobny **long-lived API key** w zmiennej środowiskowej (nie access JWT z loginu UI).
- Nagłówek: `Authorization: Bearer <API_KEY>`.
- Chroni te same zasoby co sesja UI (poza `/health`, `/metrics`).
- Implementacja serwera MCP — poza tym monorepo; ten dokument ustala tylko kontrakt wejścia do API.

## OAuth Sheets

- Prefiks: `/integrations/sheets/...` (start + callback).
- Tokeny Google w v1: **`.env`** (instancja jednoużytkownikowa).
- Nie logować wartości tokenów; nie wkładać ich do cookies sesji UI.

## Publiczne i sekrety

- Bez auth: `GET /health`, `GET /metrics` (api; worker metrics = scrape ops).
- W env m.in.: `JWT_SECRET`, API key MCP, sekrety/tokeny Sheets, hasła DB — **nie** w obrazie Docker ani w git.
- Logi: bez haseł, refresh/access tokenów, API key, tokenów Google (`observability.md`).

## Poza v1

Google login UI, MFA, RBAC / multi-user, rate limit logowania, Sentry.
