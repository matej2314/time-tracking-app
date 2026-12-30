---
wersja: 11
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-30
---

# Strategia testów — Time Tracking App

Jak weryfikujemy produkt. Kontrakty i przepływy: `dokumentacja_komunikacji.md`, `data_flow.md`. Norma: `spec/SPEC-TESTY.md`.

## Zasada ewolucji

**Istniejące testy w repozytorium zostają** (Jest unit shared/api/worker, integracja API). Strategia v1 **dodaje** warstwy i przypadki (zwłaszcza E2E) — bez przepisywania działającego suite „dla estetyki”.

## Warstwy

| Warstwa | Narzędzie | Gdzie | Cel |
|---------|-----------|--------|-----|
| **Unit** | Jest | `packages/shared`, `apps/api`, `apps/worker` | Reguły sesji/przejść, serwisy z mockami, handlery z mock `SheetsPort` |
| **Integracja API** | Jest + DB | `apps/api` (`test:integration`) | HTTP + Prisma; kolejka w trybie memory |
| **E2E** | Playwright | frontend (+ stack lokalny) | Krytyczna ścieżka UI end-to-end |
| **Statyczne** | TypeScript + ESLint | monorepo | Typy i lint jako bramka jakości obok testów |

**Frontend v1:** bez osobnego suite unit/component — pokrycie przez E2E + lint/types.

## Krytyczna ścieżka E2E (v1)

1. Login UI.
2. Tracking: start → pause → resume → stop.
3. Widok podsumowania (dane z API / intervali, nie Sheets).

Opcjonalnie w tym samym zakresie produktowym: smoke CRUD projektu; smoke paneli `/home` (zwijane „Statystyki dzienne” + „Interwały dobowe” po zamknięciu interwału); smoke wejścia na `/stats` z raila (pozycja między Sheets a Summary) — gdy nie rozdyma suite. Smoke `/stats` **nie** zastępuje ścieżki krytycznej login → tracking → summary. Bez obowiązku E2E rozwijania sekcji `/stats`. Bez obowiązku E2E kliku dnia ani resetu. Reset **„Kiedy pracuję”** jest zachowaniem UI; obserwacja buttonu nie wchodzi do ścieżki krytycznej.
**Świadomie nie w E2E v1:** pełne UI wszystkich ekranów; prawdziwy Google OAuth/Sheets (w E2E: mock / test double adaptera po stronie workera lub pominięcie asercji arkusza).

**Zmiana względem:** brak wzmianki o resecie widoku dnia. Obowiązuje: payload bez zmian; obserwacja buttonu nie wchodzi do ścieżki krytycznej.

### Sesja UI — anty-pętla redirectów

Kontrakt: `auth_security.md`, `frontend_ux.md`.

| Scenariusz | Oczekiwanie |
|------------|-------------|
| Obecny / nieważny `tt_refresh` (odnowienie fail) albo martwa sesja | Lądowanie na `/` (login) **bez** łańcucha przekierowań (`ERR_TOO_MANY_REDIRECTS`); cookies sesji UI (`tt_access`, `tt_refresh`, `tt_refresh_bounce`) wyczyszczone |
| Wygasły access + **ważny** refresh | Odnowienie BFF → wejście do `(app)` / `/home` **bez** pętli redirectów |

Warstwa: E2E Playwright i/lub test BFF/layout — byle asercja pokrywała clear + brak pętli oraz happy path odnowienia.

## Integracja i worker

- Integracja API: auth cookies, tracking (w tym 403 przy drugiej aktywnej sesji), CRUD, envelope błędu.
- Integracja API — kontrakt `GET /statistics/stats`: happy path **nie** wymaga tabel ani starego `kpi` Fazy 41; asercje payloadu: nachodzenie na zakres, cięcie północy, heatmapa rozłożona na godziny, godziny dni zakresu z `work` i `pause` rozłożone na godziny odcinka, pięć KPI, trzy kubełki pracodawcy, udział pracy bez taska, porównanie okresu, liczniki `isSynced` z DB; grupy ogólne (katalog per pracodawca, narastający zamknięty `work` per pracodawca i per projekt, doby `Europe/Warsaw`). Query zakresu/treści **nie** zmienia grup ogólnych; nadal zmienia dotychczasowe KPI i bloki. Zostają: auth 401 bez sesji; izolacja per `userId`; tylko zamknięte interwały (otwarty odcinek aktywnej sesji poza agregatem); filtry treściowe; kubełki bez FK (projekty bez pracodawcy, interwały bez taska); dotychczasowe asercje heatmapy tygodnia, kalendarza, KPI i grup ogólnych. UI **nie** jest źródłem sum `/stats` i **nie** liczy defaultu zakresu w UI z listy interwałów ani katalogu. Kontrakt `GET /statistics/day` i `GET /statistics/summary` bez regresji.
  - **Zmiana względem:** happy path Fazy 41 (tabele / stary `kpi` / heatmapa godziny startu / interwał po `startedAt`). Obowiązuje nowy payload i reguły cięcia.
  - **Zmiana względem:** happy path bez grup ogólnych. Obowiązuje asercja trzech grup **„Statystyki ogólne”** i niezależności tych grup od query.
  - **Zmiana względem:** happy path bez godzin jednego dnia. Obowiązuje asercja godzin dni zakresu (`work` i `pause`) w payloadzie `GET /statistics/stats`.
  - Reset **„Kiedy pracuję”** jest zachowaniem UI; integracja `GET /statistics/stats` bez nowej asercji z tego powodu. Payload bez zmian.
- Integracja API — cięcie doby w `GET /statistics/day`: `work` 23:00–01:00 daje po 1 h w każdej z dwóch dób; odcinek dłuższy niż doba daje w środkowym dniu nie więcej niż długość doby; `pause` przez północ jest przycinana tak samo; odcinek w całości w dobie liczy się bez zmian.
  - **Zmiana względem:** brak scenariuszy granic doby dla `GET /statistics/day`.
- Worker: unit/handler z **mockiem** `SheetsPort`; sweeper bez żywego Google.
- Adapter Google (unit / mock `googleapis`): zapis nowego wiersza przez `values.update` na zakres od kolumny A; ścieżka sync **nie** woła `values.append` przy ukrytej A (regresja shifta — `sheets_integracja.md`).
- Sync Sheets „na żywo”: poza obowiązkowym CI E2E v1 (osobny / ręczny smoke przy OAuth).

## Coverage i CI

- **Bez progu % coverage** jako gate w v1.
- Root: unit shared+api+worker; osobno integracja; E2E jako dodany skrypt/job gdy Playwright wejdzie do repo.
- Nowe testy dokładasz obok istniejących konwencji Jest; Playwright = nowy obszar narzędziowy.

## Poza zakresem v1 (testy)

- Visual regression / Percy.
- Contract tests osobnego serwera MCP.
- Mutacyjne / chaos.
- Twarde coverage thresholds.
