---
wersja: 18
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-30
---

# SPEC — Testy

## Cel / zakres względem dokumentacji

Norma implementacji i utrzymania testów wg `docs/testy.md`. Nie redefiniuje kontraktów HTTP ani przepływów (`dokumentacja_komunikacji.md`, `data_flow.md`).

## Wymagania

F-1. Unit (Jest) utrzymujemy w `packages/shared`, `apps/api`, `apps/worker` dla logiki bez przeglądarki.

F-2. Integracja API (Jest + DB, kolejka memory) pozostaje w api; nowe scenariusze HTTP/DB dokłada się do tej warstwy, nie do E2E „na skróty”. Scenariusze kontraktowe ręcznych interwałów dnia (gdy zakres wdrożony): create OK; 403 przy aktywnej sesji; overlap → walidacja; delete ostatniego vs nieostatniego Interval; delete **otwartego** Interval → walidacja (bez mutacji); **bez** regresji timer lifecycle ani mutacji Tracking na `/summary`.

**Zmiana względem:** F-2 bez scenariusza odrzucenia delete otwartego Interval. Obowiązuje ten scenariusz przy wdrożonym zakresie ręcznych interwałów.

F-2a. Przy wdrożonym zakresie kluczy API — scenariusze kontraktowe (integracja): `POST /api-keys` (cookie) → meta + jednorazowy plaintext; po create wartość `keyHash` w persistence **nie** zawiera identyfikatorów polityki scrypt (np. `$scrypt$`, `ln=`); `GET /api-keys` bez plaintext / `keyHash`; `DELETE /api-keys/:keyId` tylko własny; Bearer na `/api-keys*` → odrzucenie; Bearer z poprawnym kluczem użytkownika na chroniony zasób → OK (subject = właściciel); zły Bearer → 401; 4. create przy limicie 3 → odrzucenie; kolizja globalna `keyName` → konflikt.

**Zmiana względem:** brak kryteriów testów kontraktu `/api-keys` / Bearer per-user. Obowiązuje F-2a wg `SPEC-KOMUNIKACJA.md` / `SPEC-BEZPIECZENSTWO.md`.

**Zmiana względem:** F-2a bez asercji formatu `keyHash`. Obowiązuje: po create brak `$scrypt$` / `ln=` (i równoważnych) w persistence — wg `SPEC-BEZPIECZENSTWO.md` F-3a / `SPEC-PERSISTENCE.md` F-11.

F-2b. Przy wdrożonym zakresie widoku `/stats` — scenariusze kontraktowe integracji `GET /statistics/stats`: happy path **nie** wymaga tabel ani `kpi` Fazy 41; asercje payloadu: cięcie doby, heatmapa godzin, godziny dni zakresu (`work` i `pause`), pięć KPI, kubełki pracodawcy, porównanie okresu, `isSynced` z DB; grupy ogólne (katalog per pracodawca, narastający zamknięty `work` per pracodawca i per projekt, doby `Europe/Warsaw`); query zakresu/treści **nie** zmienia grup ogólnych i nadal zmienia dotychczasowe KPI i bloki; 401 bez sesji; izolacja per `userId`; tylko zamknięte interwały; filtr treściowy; kubełek bez FK; default zakresu **nie** jest liczony w UI z listy interwałów. Dotychczasowe asercje F-2b zostają. UI **nie** jest źródłem sum `/stats`. Kontrakt `day` / `summary` bez regresji. Smoke `/stats` bez zmiany roli trasy. Reset UI **„Kiedy pracuję”** nie dokłada asercji payloadu `GET /statistics/stats`.

**Zmiana względem:** F-2 bez scenariusza `GET /statistics/stats`. Obowiązuje F-2b wg `SPEC-KOMUNIKACJA.md` F-18 / `docs/testy.md`.

**Zmiana względem:** F-2b happy path bez sprecyzowania braku `tables.sessions` i zdjętych pól top-level `kpi`. Obowiązuje happy path wg zaktualizowanego F-18 / `docs/testy.md`. Smoke F-3 bez zmian roli.

**Zmiana względem:** F-2b happy path Fazy 41. Obowiązuje happy path nowego payloadu i reguł cięcia wg `SPEC-KOMUNIKACJA.md` F-18 / `docs/testy.md`. Smoke F-3 bez zmian roli.

**Zmiana względem:** F-2b happy path bez grup ogólnych. Obowiązuje asercja grup **„Statystyki ogólne”** i ich niezależność od query. Smoke F-3 bez zmiany roli.

**Zmiana względem:** F-2b bez asercji godzin dnia. Obowiązuje happy path z godzinami dni zakresu (`work` i `pause`) w `GET /statistics/stats` wg `SPEC-KOMUNIKACJA.md` F-18 / `docs/testy.md`. Smoke F-3 bez zmiany roli.

**Zmiana względem:** F-2b / F-3 bez wzmianki o resecie widoku dnia. Obowiązuje brak nowej asercji payloadu i brak zmiany roli smoke.

F-2c. Przy wdrożonym zakresie widoku `/admin` — scenariusze kontraktowe integracji `GET /statistics/admin` oraz powiązanego auth:

| Scenariusz | Oczekiwany wynik |
|------------|------------------|
| Admin (cookie; `login` dokładnie równy ustawionemu `ADMIN_EMAIL_ADDRESS`) | **200**; `{ users: [...] }` z poprawnymi `projectCount` i sumą `workMs`; wszyscy użytkownicy od najnowszej rejestracji |
| Inny zalogowany użytkownik | **403** |
| Brak sesji | **401** |
| `Authorization: Bearer` (nawet z kluczem admina) | **401** |
| Brak / pusta `ADMIN_EMAIL_ADDRESS` | zalogowany → **403**; `GET /auth/me` → `isAdmin: false` |
| `POST /auth/register` z adresem równym `ADMIN_EMAIL_ADDRESS` | **409** (jak zajęty adres) |
| Użytkownik bez projektów | `projectCount` = 0, `workMs` = 0 |
| Projekt soft-deleted | nie wchodzi do `projectCount`; zamknięty `work` tego projektu **wchodzi** do `workMs` |
| Interwał `pause` | poza `workMs` |
| Otwarty interwał (`endedAt` puste) | poza `workMs` |
| Konto bez interwałów i sesji | `lastActivityAt` = `null`, `openSessionStartedAt` = `null` |
| Konto tylko z interwałami `pause` | `lastActivityAt` = `null` |
| Interwał `pause` późniejszy niż ostatni `work` | nie przesuwa `lastActivityAt` |
| Otwarta sesja w pracy albo na pauzie | `openSessionStartedAt` = start sesji; otwarty interwał nie wpływa na `lastActivityAt` |
| Sesja po stop | `openSessionStartedAt` = `null` |
| Zamknięty `work` z usuniętego projektu | liczy się do `lastActivityAt` |

Kontrakt `GET /statistics/day` / `summary` / `stats` bez regresji z powodu F-2c.

**Zmiana względem:** brak F-2c. Obowiązuje F-2c wg `SPEC-KOMUNIKACJA.md` F-19 / `SPEC-BEZPIECZENSTWO.md` F-12.

**Zmiana względem:** F-2c bez scenariuszy `lastActivityAt` i `openSessionStartedAt`. Obowiązują wiersze powyżej.

F-2d. Cięcie doby w `GET /statistics/day` — scenariusze kontraktowe integracji (`SPEC-KOMUNIKACJA.md` F-14):

| Scenariusz | Oczekiwany wynik |
|------------|------------------|
| `work` 23:00–01:00 | po 1 h w każdej z dwóch dób |
| Interwał dłuższy niż doba, odczyt środkowego dnia | nie więcej niż długość doby |
| `pause` przez północ | przycięta tak samo jak `work` |
| Interwał w całości w dobie | liczony bez zmian |

**Zmiana względem:** brak scenariuszy granic doby. Obowiązuje F-2d wg `docs/testy.md`.

F-3. E2E v1 używa **Playwright** i obejmuje co najmniej: login → start/pause/resume/stop → podsumowanie. Dozwolony smoke paneli `/home` (zwijane „Statystyki dzienne” + „Interwały dobowe”; opcjonalnie Dodaj / Usuń), smoke bloku „Statystyki” na `/summary`, opcjonalny smoke **Usuń Interval** na `/summary` oraz smoke wejścia na `/stats` z raila (pozycja między Sheets a Summary) obok ścieżki krytycznej — bez zastępowania jej. Bez nowego obowiązku E2E resetu ani kliku dnia. Smoke wejścia na `/stats` zostaje.

**Zmiana względem:** F-3 bez smoke `/stats`. Obowiązuje dopuszczalny smoke wejścia na `/stats` obok ścieżki krytycznej — wg `docs/testy.md`.

F-4. Frontend **nie** wymaga osobnego suite unit/component w v1.

F-5. Brak obowiązkowego progu % coverage w CI v1.

F-6. Istniejące testy **nie** są usuwane ani przepisywane hurtowo przy dodawaniu nowych; wyjątek: zmiana wymuszona zmianą kontraktu / API.

F-7. Testy workera / syncu w CI nie zależą od żywego Google API — mock / stub `SheetsPort`.

F-8. **Sesja UI — anty-pętla redirectów** (wg `docs/testy.md`, `SPEC-BEZPIECZENSTWO.md` F-11, `SPEC-FRONTEND.md` F-20):

| Scenariusz | Kryterium |
|------------|-----------|
| Obecny / nieważny `tt_refresh` (odnowienie fail) albo martwa sesja | Lądowanie na `/` (login) **bez** `ERR_TOO_MANY_REDIRECTS` / łańcucha przekierowań; cookies `tt_access`, `tt_refresh`, `tt_refresh_bounce` wyczyszczone |
| Wygasły access + **ważny** refresh | Odnowienie BFF → wejście do `(app)` / `/home` **bez** pętli |

Warstwa: E2E Playwright i/lub test BFF/layout — byle asercja pokrywała clear + brak pętli oraz happy path odnowienia.

**Zmiana względem:** brak egzekwowalnego kryterium anty-pętli sesji UI w SPEC-TESTY. Obowiązuje F-8 wg zaktualizowanego `docs/testy.md`.

## Norma implementacji

### Wzorce i decyzje

- Piramide: dużo unitów reguł sesji; integracja na granicach HTTP+DB; wąski E2E na ścieżce krytycznej.
- BFF nie testujemy osobną „biznesową” logiką — proxy; krytyczne asercje domenowe w api / shared / E2E UI.
- Envelope błędu i 403 aktywnej sesji: integracja lub E2E, nie tylko unit z mockiem HTTP.

### Wolno

- Memory driver kolejki w integracji i unitach.
- Mock `SheetsPort` w workerze i w E2E (brak asercji prawdziwego arkusza).
- Smoke CRUD projektu w Playwright obok ścieżki trackingu.
- Scenariusz Playwright modalu „Zadania” na `/projects`: dodanie zadania do istniejącego projektu, zmiana nazwy zapisanego zadania, usunięcie zadania z potwierdzeniem; regresja: brak sekcji zadań w modalu edycji projektu. Smoke CRUD projektu pozostaje bez zmian.
- Smoke paneli `/home` (collapse + treść po stopie) w Playwright obok ścieżki krytycznej.
- Smoke wejścia na `/stats` z raila obok ścieżki krytycznej.
- Dokładanie plików `*.spec.ts` / katalogu e2e Playwright bez ruszania zielonych testów.

### Nie wolno

- Usuwać zielonych testów „bo będzie Playwright”.
- Wymagać żywego OAuth Google w domyślnym CI E2E v1.
- Przenosić reguł trackingu do testów wyłącznie frontu (pomijając shared/api).
- Ustawiać failującego coverage threshold w v1 bez aktualizacji `docs/testy.md` i tego SPEC.
- Traktować odczyt Sheets jako asercję podsumowania w E2E.

### Zatwierdzony stack (obszar)

- **Jest** + ts-jest — unit / integracja (stan wyjściowy monorepo).
- **Playwright** — E2E web ([dokumentacja Playwright](https://playwright.dev)).
- TypeScript + ESLint — bramki statyczne obok testów.

## Kryteria akceptacji

- [ ] `pnpm test` (shared+api+worker) przechodzi; nowe unity nie łamią tej komendy bez powodu.
- [ ] Integracja API pokrywa co najmniej: login/cookies, tracking + 403 drugiej sesji, kształt błędu JSON.
- [ ] Przy wdrożonym zakresie: integracja pokrywa create manual / 403 aktywna sesja / overlap / delete ostatniego vs nieostatniego / delete otwartego → 400 + brak regresji timer/`/summary`.
- [ ] Przy wdrożonym zakresie kluczy API (F-2a): create/list/delete cookie; brak sekretów w list; po create `keyHash` bez `$scrypt$` / `ln=`; Bearer per-user; limit 3; unique `keyName`; Bearer nie na `/api-keys*`.
- [ ] Suite Playwright istnieje (lub jawny plan w toku do) z trzema krokami ścieżki krytycznej.
- [ ] CI / skrypty E2E nie wołają produkcyjnego Google Sheets.
- [ ] Brak gate’a coverage % w konfiguracji v1.
- [ ] Przy wdrożonym zakresie bramek sesji (F-8): fail refresh / martwa sesja → login bez pętli + cookies wyczyszczone; happy path wygasły access + ważny refresh → wejście do appki bez pętli.
- [ ] Przy wdrożonym zakresie `/stats` (F-2b): integracja `GET /statistics/stats` (happy path bez tabel i bez `kpi` Fazy 41; cięcie doby, heatmapa godzin, godziny dni zakresu z `work` i `pause`, pięć KPI, kubełki pracodawcy, porównanie, `isSynced`; grupy ogólne i ich niezależność od query; 401, izolacja, filtr, wykluczenie otwartego interwału; `day` / `summary` bez regresji); UI nie sumuje metryk `/stats`.
- [ ] Przy wdrożonym zakresie `/stats`: smoke E2E wejścia z raila nie zastępuje ścieżki krytycznej i nie wymaga nowej roli. Zakres `/stats` bez nowej bramki E2E resetu; integracja payloadu bez zmian z tego powodu.
- [ ] Przy wdrożonym zakresie `/admin` (F-2c): integracja pokrywa admin → 200 z licznikami i `workMs`; inny użytkownik → 403; brak sesji i Bearer → 401; brak zmiennej → 403 i `isAdmin: false`; register adresu admina → 409; zera bez projektów; soft-deleted poza `projectCount` i w `workMs`; `pause` i otwarty interwał poza `workMs`; `lastActivityAt` i `openSessionStartedAt` wg wierszy F-2c.
- [ ] Cięcie doby w `GET /statistics/day` (F-2d): północ dla `work` i `pause`, odcinek dłuższy niż doba, odcinek w całości w dobie.

## Poza zakresem

- Contract tests zewnętrznego MCP.
- Visual regression.
- E2E pełnego OAuth Sheets w CI.
- Próg coverage.
