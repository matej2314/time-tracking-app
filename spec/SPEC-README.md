---
wersja: 45
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-30
---

# SPEC — spis

Normy implementacji uszczegóławiające `docs/`. Wejście do dokumentacji: `../docs/README.md`.

## Jak czytać

1. Najpierw odpowiadający plik w `docs/` (kontekst).  
2. Potem `SPEC-*.md` obszaru (reguły przy PR / implementacji).  
3. Kryteria akceptacji w SPEC = checklist weryfikowalny.

Rejestracja w production (**bez limitu** liczby kont, bez sesji po register) oraz izolacja zasobów per `userId` — normy w `SPEC-BEZPIECZENSTWO.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-FRONTEND.md`. **Wyjątek:** jeden administrator instancji (`ADMIN_EMAIL_ADDRESS`, `isAdmin`, `GET /statistics/admin`, `/admin`) — `SPEC-BEZPIECZENSTWO.md` F-12, `SPEC-KOMUNIKACJA.md` F-19, `SPEC-FRONTEND.md` F-24.

Google login UI w **production** (cookies `tt_*`, auto-create User, conditional Sheets) + fallback login/register hasłem — normy w `SPEC-BEZPIECZENSTWO.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-FRONTEND.md`; persistence kont bez hasła — `SPEC-PERSISTENCE.md`.

SoT refresh tokena Sheets: `User.googleRefreshToken` (zaszyfrowany; zapis z Connect Sheets **lub** Google login path) — normy w `SPEC-BEZPIECZENSTWO.md`, `SPEC-PERSISTENCE.md`, `SPEC-SHEETS.md`.

Lifecycle Sheets (`active`/`archived`, mutacje wierszy, delete tylko z `/sheets`), feed dnia SSE, eksport `.xlsx` oraz mutacje Tracking z `/summary` — normy w `SPEC-SHEETS.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-PERSISTENCE.md`, `SPEC-FRONTEND.md`.

Opcjonalne `githubUrl` (i `stack`) przy Project / create `/projects` — normy w `SPEC-PERSISTENCE.md`, `SPEC-FRONTEND.md`, `SPEC-KOMUNIKACJA.md`.

Opcjonalny pracodawca przy create projektu (`employerId` nullable) + systemowy Employer `self` / flaga `self` / etykieta „projekt własny” — normy w `SPEC-PERSISTENCE.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-FRONTEND.md`, `SPEC-SHEETS.md`.

Encja **Task** (soft delete, nested w create/update projektu), opcjonalny `taskId` przy `POST /tracking/start`, dziedziczenie przy resume, **Edytuj** projekt w modalu na `/projects`, kolumna **Task (`taskName`)** w wierszu sesji Sheets — normy w `SPEC-PERSISTENCE.md`, `SPEC-GRANICE.md` (`TaskId`), `SPEC-KOMUNIKACJA.md`, `SPEC-SHEETS.md`, `SPEC-FRONTEND.md`.

Rozdzielenie zadań startowych w create od modalu **„Zadania”** na `/projects` (Edytuj bez sekcji zadań; zapis per wiersz przez istniejący `PATCH`; semantyka pominiętego / wyłącznego `tasks[]`) — normy w `SPEC-FRONTEND.md` (F-8 / F-8a), `SPEC-KOMUNIKACJA.md` (F-1), `SPEC-TESTY.md`.

Motyw light/dark wyłącznie w menu użytkownika (switch + etykieta wartości; wyrównanie pozycji dropdown do prawej) — normy w `SPEC-FRONTEND.md` (F-5, F-13, F-18).

Dzienny agregat `GET /statistics/day` (moduł `statistics`; per projekt: `work` + `pause` + uporządkowane segmenty), zwijane „Statystyki dzienne” (Łącznie; paski z łącznie na końcu + praca/przerwy pod pracodawcą; metryki 2×2 na mobile; duration **`HH:MM:SS`**) oraz zwijane „Interwały dobowe” (paginacja UI 10/strona; duration **`HH:MM:SS`**) i Ribbon details (duration **`HH:MM:SS`**) na `/home`; alignment listwy na `&lt; md` — normy w `SPEC-KOMUNIKACJA.md` (F-1, F-14), `SPEC-FRONTEND.md` (F-1, F-6a, F-10, F-22).

Agregat `GET /statistics/summary` (opcjonalne filtry treściowe jak lista; brak = pełna historia; bez `page`/`pageSize`) oraz zwijane „Statystyki” na `/summary` (pod filtrami; filter-aware; wyróżniki: separatory okresów + gradient projektu; **bez** parity pasków work/pause z `/home`; Usuń do prawej na mobile) — normy w `SPEC-KOMUNIKACJA.md` (F-1, F-15), `SPEC-FRONTEND.md` (F-1, F-4, F-6a).

Widok **`/admin`** (Admin; tabela użytkowników; tylko odczyt; cookie-only `GET /statistics/admin`; pozycja raila i 404 dla nie-admina) — normy w `SPEC-BEZPIECZENSTWO.md` (F-12), `SPEC-KOMUNIKACJA.md` (F-1, F-19), `SPEC-FRONTEND.md` (F-1, F-13, F-19, F-24), `SPEC-GRANICE.md` (F-14, F-15), `SPEC-TESTY.md` (F-2c).

Widok **`/stats`** (Statystyki / Stats; tylko odczyt; default bieżący miesiąc `Europe/Warsaw`; pełny rdzeń analityczny: pięć KPI, **cztery** zwijane sekcje wykresów — pierwsza **„Statystyki ogólne”** — i bloki od „Podział czasu pracy” do „Gotowość rozliczenia”; kalendarz **„Regularność”** otwiera widok godzin wybranego dnia w tej samej siatce **„Kiedy pracuję”**; po wyborze dnia z **„Regularność”** button resetu przy **„Kiedy pracuję”** przywraca heatmapę tygodnia bieżących filtrów; button pojawia się po kliku etykiety dnia, nie po samej zmianie filtrów; etykiety i serie wykresów **„Kształt dnia”**, **„Podział czasu pracy”**, **„Gotowość rozliczenia”** (UI **„Arkusze - synchronizacja”**), **„Pracodawca — godziny pracy”** i **„Projekt — godziny pracy”** mają rozdzielone hue palety projektu; bez tabel jako treści) oraz **`GET /statistics/stats`** (agregat F-18 pod KPI, grupy ogólne, bloki i godziny dni zakresu; nachodzenie na zakres i cięcie doby `Europe/Warsaw`; tylko zamknięte interwały; BFF `/api/statistics/stats`) — normy w `SPEC-KOMUNIKACJA.md` (F-1, F-18), `SPEC-FRONTEND.md` (F-1, F-13, F-23), `SPEC-TESTY.md` (F-2b, F-3), `SPEC-GRANICE.md` (F-15). Brak osobnego pliku SPEC tylko dla stats.

Ręczne dodawanie / usuwanie interwałów dnia na `/home` (`POST /tracking/manual` z `from`/`to` + opcjonalnym `taskId`; `DELETE /intervals/:intervalId` tylko zamknięty Interval) — normy w `SPEC-KOMUNIKACJA.md` (F-1, F-5, F-7), `SPEC-FRONTEND.md` (F-10), `SPEC-PERSISTENCE.md` (F-6a), `SPEC-SHEETS.md` (F-3), `SPEC-TESTY.md`.

**Ribbon — klikalne odcinki** (Dialog szczegółów z Projekt/Pracodawca/Task/Stan; hint w legendzie; dane z feedu / panelu, bez endpointu details) + **`taskId`/`taskName` w day-feed i `GET /intervals`** + opcjonalny Task w Dialogu „Dodaj” — normy w `SPEC-FRONTEND.md` (F-10), `SPEC-KOMUNIKACJA.md` (F-1, F-11, F-12); kanon: `docs/frontend_ux.md`, `docs/dokumentacja_komunikacji.md`.

Usuń zamkniętego Interval z tabeli `/summary` (ten sam `DELETE /intervals/:intervalId`; modal + toast; refresh listy + refetch „Statystyk”; **bez** nowego endpointu) — normy w `SPEC-FRONTEND.md` (F-1, F-4, F-15), `SPEC-KOMUNIKACJA.md` (F-1). Edit/delete Tracking (`PATCH`/`DELETE /tracking`) nadal Faza 9 — osobno.

Klucze API **per użytkownik** (max 3; hash w DB; Bearer = klucz użytkownika; **bez** env API key; CRUD `/api-keys` tylko cookie; aktywny modal w menu) — normy w `SPEC-BEZPIECZENSTWO.md` (F-3 / F-3a), `SPEC-KOMUNIKACJA.md` (F-17), `SPEC-PERSISTENCE.md` (F-11), `SPEC-FRONTEND.md` (F-18), `SPEC-GRANICE.md` (`ApiKeyId`), `SPEC-TESTY.md`.

`ApiKeys.keyHash` = materiał weryfikacji **bez** parametrów polityki scrypt w DB (polityka tylko w hasherze aplikacji) — `SPEC-BEZPIECZENSTWO.md` F-3a, `SPEC-PERSISTENCE.md` F-11, `SPEC-TESTY.md` F-2a.

Zapis nowego wiersza Sheets: adapter Google przez `values.update` na koniec listy (zakaz `values.append` przy ukrytym `Tracking.id`) — norma w `SPEC-SHEETS.md` (F-4a).

Odczyt skonfigurowanego env w Nest api/worker przez **`ConfigService`** (po `ConfigModule` + walidacji); wyjątek `NODE_ENV`; `QUEUE_DRIVER` i opcjonalne `ADMIN_EMAIL_ADDRESS` w walidacji api; OAuth state helpers z parametrem `jwtSecret` — `SPEC-GRANICE.md` F-14, `SPEC-BEZPIECZENSTWO.md` F-10 / F-12.

Bramki sesji UI BFF (`/` i `(app)`): cookie ≠ sesja ważna; odnowienie przed `/home`; clear przy martwej sesji / fail refresh; cele `/home` vs `/`; anty-pętla redirectów — `SPEC-BEZPIECZENSTWO.md` F-11, `SPEC-FRONTEND.md` F-20, `SPEC-TESTY.md` F-8.

**Pływający box interwału** na trasach `(app)` poza `/home` (brak na `/` i `/home`; stany otwarty/zminimalizowany; `sessionStorage`; te same komendy trackingu co panel `/home`) — normy w `SPEC-FRONTEND.md` (F-21); kanon UX: `docs/frontend_ux.md`.

**Redesign mockup 1** (DS teal + Space Grotesk/Inter; rail + PageHead; Ribbon/spine/connected controls/bar chart; opcjonalne `Employer.note`; `/sheets` meta DB + empty Google + `hasSheetsCredential`; UX summary „Wyczyść filtry” / „Skocz do strony”) — normy w `SPEC-FRONTEND.md`, `SPEC-PERSISTENCE.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-BEZPIECZENSTWO.md`; kanon: `docs/frontend_ux.md` + `mockups/1/`.

**Responsywność + WCAG:** pełna używalność UI w viewportach **320px–2560px+** oraz **WCAG 2.2 AA** — `docs/frontend_ux.md` (Ogólne warunki), `SPEC-FRONTEND.md` F-6a.

**i18n UI (PL/EN):** `next-intl`, katalog `apps/frontend/locale`, routing `as-needed`, switcher w menu, tylko teksty aplikacji — normy w `SPEC-FRONTEND.md` (F-22, F-18), granica katalogu w `SPEC-GRANICE.md`; kanon: `docs/frontend_ux.md`.

## Spis obszarów

| SPEC | Docs (główne) | Zakres normy |
|------|---------------|--------------|
| `SPEC-GRANICE.md` | `architektura.md`, `architektura_katalogi_pliki.md`, `brand_types.md`, `observability.md`, `deployment.md` | Monorepo, warstwy, katalogi, brand ID (w tym `TaskId`, `ApiKeyId`), ConfigModule + ConfigService (F-14; `QUEUE_DRIVER`; `ADMIN_EMAIL_ADDRESS`; wyjątek `NODE_ENV`), agregacja `stats` i `/admin` w `api/src/statistics` (F-15), pino/metrics, compose, Docker prod slim vs `Dockerfile.dev` |
| `SPEC-PERSISTENCE.md` | `architektura.md`, `sheets_integracja.md`, `auth_security.md` | PostgreSQL / Prisma / właściciel schematu; `User.googleRefreshToken`; izolacja per `userId`; status Sheet `active`/`archived` (+ `projectId` null / `projectName` przy archive); licznik synced sesji (F-7a); archive przy delete projektu; Task + soft delete + `taskId` na Interval; **ApiKeys** (F-11); opcjonalne `stack` / `githubUrl` na Project; nullable `employerId`; systemowy Employer `self`; opcjonalne **`Employer.note`**; ręczne create zamkniętej sesji + delete Interval (F-6a) |
| `SPEC-KOMUNIKACJA.md` | `dokumentacja_komunikacji.md`, `data_flow.md` | HTTP/BFF/kolejka, **`/api-keys`** (F-17), mutacje Tracking, **`POST /tracking/manual`** (opcjonalne `taskId`), **`DELETE /intervals/:intervalId`**, start z opcjonalnym `taskId` / resume z dziedziczeniem, sheets list/delete (**opcjonalna** paginacja dual-mode `GET /sheets` + `meta.totalActive` + synced count), export xlsx, SSE feed dnia (`DayFeedInterval` + `taskId`/`taskName`), **`GET /intervals`** z opcjonalnym Task, **`GET /statistics/day`** (pause + segmenty per projekt), **`GET /statistics/summary`** (filtry treściowe jak lista; bez paginacji; bez segmentów day), **`GET /statistics/stats`** (widok `/stats`; F-18; pełny rdzeń analityczny; grupy ogólne; cięcie doby; godziny dni zakresu pod widok dnia z kalendarza „Regularność”), **`GET /statistics/admin`** (F-19; cookie-only; 401/403), orkiestracja stop/manual/sync/update/delete wiersza, paginacja `/intervals`, register multi-user (w tym 409 adresu admina), `GET /auth/me` (+ `hasSheetsCredential`, `isAdmin`), izolacja chronionych zasobów (w tym statistics; wyjątek F-19); body employers: opcjonalne `note`; body projects: opcjonalne `githubUrl` / `stack` / `employerId` + flaga `self` + nested `tasks[]`; PATCH: pominięte `tasks` = bez sync; sam `tasks[]` = bez metadanych |
| `SPEC-TESTY.md` | `testy.md` | Jest, integracja, Playwright E2E; scenariusze ręczne create/delete interwału dnia; scenariusz modalu „Zadania” na `/projects`; kryteria kontraktu kluczy API (create/list/delete cookie; Bearer per-user; limit 3; unique `keyName`); **anty-pętla sesji UI** (F-8: fail refresh → login + clear; happy path odnowienia); integracja `GET /statistics/stats` (F-2b; happy path payloadu z grupami ogólnymi i cięciem doby) + smoke E2E `/stats`; integracja `GET /statistics/admin` (F-2c) |
| `SPEC-BEZPIECZENSTWO.md` | `auth_security.md` | Cookie JWT, Google login production, `GET /auth/me` (+ `hasSheetsCredential`, `isAdmin`; zakaz ekspozycji tokenów Sheets i `ADMIN_EMAIL_ADDRESS`), Bearer = klucz użytkownika (`keyHash` bez polityki scrypt w DB; **bez** env API key), CRUD kluczy tylko cookie, OAuth Sheets / `googleRefreshToken` w DB, register production bez limitu (409 także przy adresie admina); OAuth state helpers + ConfigService (F-10); **sesja ważna vs cookie** + BFF clear przy martwej sesji (F-11); administrator instancji (F-12) |
| `SPEC-SHEETS.md` | `sheets_integracja.md` | Port (append/update/delete wiersza), HOW Google dla nowego wiersza = `values.update` (zakaz `append` przy ukrytej A; F-4a), joby (w tym trigger sync po manual create; update/delete-row po delete Interval), credentials per właściciel (Connect **lub** Google login), szablon z ukrytym `Tracking.id` + kolumna Task (`taskName`), statusy, delete spreadsheet tylko z `/sheets`; kolumna pracodawcy: „projekt własny” vs puste przy `null` |
| `SPEC-FRONTEND.md` | `frontend_ux.md` (referencja: `mockups/1/`) | Trasy (w tym `/export`, `/sheets` PageHead + empty Google + kolumna „Wiersze”, **`/stats`** F-23: pełny rdzeń analityczny, pięć KPI, cztery zwijane sekcje wykresów (pierwsza „Statystyki ogólne”), bloki „Podział czasu pracy” → „Gotowość rozliczenia”; kalendarz „Regularność” otwiera widok godzin wybranego dnia w tej samej siatce; button resetu przy „Kiedy pracuję” przywraca heatmapę tygodnia; etykiety i serie wykresów z F-23, w tym „Pracodawca — godziny pracy” i „Projekt — godziny pracy”, mają rozdzielone hue palety projektu), **rail** (siedem widoków; ósma **„Admin”** przy `isAdmin`) + PageHead, Ribbon (klikalne odcinki → Dialog; duration `HH:MM:SS`) / spine / connected controls / Statystyki dzienne (Łącznie + paski work/pause; duration `HH:MM:SS`) + paginacja Interwałów na `/home`, opcjonalny Task w Dialogu „Dodaj”, „Wyczyść filtry” / „Skocz do strony” + filter-aware „Statystyki” + wyróżniki tabeli na `/summary` (paski summary bez parity home), opcjonalny select taska przy starcie, DS mockup 1 (teal; Space Grotesk / Inter), **pełna responsywność 320–2560px+** + **WCAG 2.2 AA** + alignmenty `&lt; md` (F-6a), dark mode przez switch w menu w railu, **i18n PL/EN** (`next-intl`, F-22; switcher języka w F-18), BFF, create/**Edytuj** katalogu + opcjonalne `note` employers + prezentacja `stack`/GitHub, toast Sonner (w tym `sheets_oauth`), show/hide hasła, rejestracja + CTA Google login (production); **bramki sesji** `/` i `(app)` (F-20); **pływający box interwału** poza `/home` (F-21 — semantyka bez unieważnienia; także `/stats` i `/admin`); widok **`/admin`** (F-24) |

## Docs bez osobnego SPEC

`dokumentacja_koncepcyjna.md`, `dictionary.md`, `anty_patterny.md`, `README.md` — nie dublowane osobnym SPEC; egzekucja przez obszary powyżej lub przegląd.

## Następny krok (ręcznie)

Major / feature plan / implementacja kodu — tylko gdy owner jawnie poprosi. Brakujących par SPEC na teraz nie zakładamy.
