# Time Tracking App — major plan implementacji

**Źródła:** `docs/` (zwłaszcza `dokumentacja_koncepcyjna.md`, `architektura.md`, `data_flow.md`, `dokumentacja_komunikacji.md`, `frontend_ux.md`, `sheets_integracja.md`, `auth_security.md`, `brand_types.md`, `testy.md`, `deployment.md`) oraz `spec/SPEC-*.md`.

**Cel planu:** domknięcie **pierwszej kompletnej wersji** produktu od działającego stanu wyjściowego monorepo (auth, tracking, CRUD, mock Sheets) — nie „demo od zera”.

**Poza planem v1** (zgodnie z `docs/dokumentacja_koncepcyjna.md`): Dashboard Grafana; deploy przez Jenkins na VPS; implementacja serwera/modułu MCP (osobne repo); multi-tenancy SaaS / RBAC jako system ról; Google Sheets jako źródło prawdy. **Wyjątek (Faza 47):** jeden administrator instancji i widok `/admin` z agregatami — bez ról, wielu adminów i zarządzania użytkownikami.

**Statusy (fazy / kroki):** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY` | `ODŁOŻONA` / `ODŁOŻONY`  
**Milestone:** domyślnie bez statusu; po spełnieniu DoD → wyłącznie `OSIĄGNIĘTY`

---

## Faza 1 — Fundament monorepo i kontraktów

**Status:** `WYKONANY`

**Opis:** Przygotowanie gruntu pod domenę, API, Sheets i UI bez reworku później: docelowy układ katalogów (ewolucja), brandowane ID, reguły sesji w shared, model persistence (intervale, jedna aktywna sesja, flagi sync), uzgodniony kontrakt I/O (envelope, joby, port Sheets — mock nadal OK) oraz fundament DX (config, logowanie, metryki). Zgodnie z `docs/architektura.md`, `docs/brand_types.md`, `docs/architektura_katalogi_pliki.md`, `SPEC-GRANICE.md`, `SPEC-PERSISTENCE.md`, `SPEC-KOMUNIKACJA.md`.

**DoD (faza):**

- Brandowane ID i reguły sesji są uzgodnione z docs i gotowe do użycia w warstwie domenowej / API.
- Model persistence obejmuje log intervali `work`/`pause`, gwarancję jednej aktywnej sesji oraz flagi dostarczenia syncu.
- Kontrakt I/O (envelope błędów, nazwy jobów Sheets, port Sheets) jest spójny z docs komunikacji / data_flow — bez wymogu prawdziwego Google.
- Fundament config / logowania / metryk pozwala bezpiecznie budować Fazę 2.

### Krok 1.1 — Układ katalogów i pakietów pod docelowy kształt

**Status:** `WYKONANY`

**Opis:** Ewolucja drzewa monorepo w stronę układu z `docs/architektura_katalogi_pliki.md` i `SPEC-GRANICE.md` — bez równoległego „drugiego drzewa”.

**DoD (krok):**

- Docelowe obszary katalogowe (api cross-cutting, shared ids/session/sheets, frontend features) są widoczne lub mają jasną ścieżkę ewolucji bez blokady kolejnych faz.
- Zależności workspace pozostają zgodne z granicami procesów z docs.

### Krok 1.2 — Brandowane ID encji

**Status:** `WYKONANY`

**Opis:** Wprowadzenie brandów ID z `docs/brand_types.md` / `SPEC-GRANICE.md` (UserId, EmployerId, ProjectId, SheetId, TrackingId, TrackingIntervalId) w sygnaturach domenowych.

**DoD (krok):**

- Lista brandów v1 jest stosowana tam, gdzie docs wymagają ID encji.
- Cast na granicy zaufania jest zasadą przyjętą; brak „brandowania na zapas” typów poza listą v1.

### Krok 1.3 — Reguły sesji / przejść w shared + gotowość pod API

**Status:** `WYKONANY`

**Opis:** Centralne reguły lifecycle trackingu i segmentów zgodnie z `docs/data_flow.md` i `docs/architektura.md` — SSOT poza BFF/UI.

**DoD (krok):**

- Dozwolone i niedozwolone przejścia sesji są opisane i egzekwowalne poza warstwą prezentacji.
- Gotowość pod serwis tracking w Fazie 2 bez przenoszenia reguł do BFF.

### Krok 1.4 — Persistence: intervale, jedna aktywna sesja, flagi sync

**Status:** `WYKONANY`

**Opis:** Domknięcie modelu danych pod pierwszą kompletną wersję wg `SPEC-PERSISTENCE.md` i koncepcji (encje, `work`/`pause`, constraint jednej aktywnej sesji, `isSynced` po stopie).

**DoD (krok):**

- Log sesji da się odtworzyć z intervali z typem `work` | `pause`.
- Nie da się utrzymać dwóch aktywnych trackingów dla użytkownika na poziomie gwarancji persistence.
- Stan stopu i flaga niedostarczonego syncu są rozróżnialne (pod Fazę 3).

### Krok 1.5 — Kontrakt I/O: envelope, joby Sheets, port (mock OK)

**Status:** `WYKONANY`

**Opis:** Ujednolicenie kontraktu z otoczeniem wg `docs/dokumentacja_komunikacji.md` i `SPEC-KOMUNIKACJA.md` / `SPEC-SHEETS.md`: envelope błędów, trzy joby Sheets, port — bez wymogu żywego Google.

**DoD (krok):**

- Błędy HTTP mają jeden uzgodniony kształt (`statusCode`, `message`, opcjonalnie `code`).
- Nazwy jobów i semantyka portu Sheets są zgodne z docs; mock wystarcza do Faz 1–2.

### Krok 1.6 — Fundament DX: config, logowanie, metryki

**Status:** `WYKONANY`

**Opis:** Gotowość operacyjna api i workera opisana w `docs/observability.md` i `SPEC-GRANICE.md` (wydzielone logowanie, config, ekspozycja metryk) — bez Grafany.

**DoD (krok):**

- Logowanie i config nie są „luźnym” stanem wyjściowym blokującym późniejsze fazy.
- `/metrics` (oraz health bez auth) jest w zasięgu obu procesów Nest zgodnie z docs.

---

## MILESTONE A — Fundament i kontrakty gotowe pod domenę i integracje

**Status:** `OSIĄGNIĘTY`

**Opis:** Bramka po Fazie 1. Duży skok: projekt ma brand ID, model persistence pod intervale/sync, reguły sesji, kontrakt I/O i fundament DX — wolno budować rdzeń API bez cofania fundamentu.

**DoD (milestone):**

- Faza 1 ma status `WYKONANY` (DoD fazy i kroków spełnione).
- Persistence i reguły sesji pozwalają na ścieżkę start → pause → resume → stop z logiem intervali.
- Kontrakt błędów, jobów i portu Sheets jest uzgodniony; prawdziwy Google nie jest jeszcze wymagany.
- Brandowane ID są w użyciu domenowym zgodnie z `docs/brand_types.md`.
- Prowadzący prace akceptuje start Fazy 2.

---

## Faza 2 — Rdzeń API produktu (auth, tracking, CRUD, odczyty)

**Status:** `WYKONANY`

**Opis:** Domknięcie powierzchni HTTP potrzebnej UI i przyszłemu klientowi MCP: auth cookies, dual auth (cookie + Bearer API key), pełny lifecycle trackingu, `GET /intervals` z filtrami i paginacją, CRUD employers/projects z enqueue create/delete arkusza (adapter mock OK). Źródła: `docs/dokumentacja_komunikacji.md`, `docs/auth_security.md`, `docs/data_flow.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-BEZPIECZENSTWO.md`.

**DoD (faza):**

- Użytkownik (przez API) prowadzi sesję start → pause → resume → stop; w DB powstaje ciąg intervali `work`/`pause`.
- Drugi start przy aktywnej sesji kończy się 403 i envelope z komunikatem; zamknięcie klienta nie kończy sesji w DB.
- `GET /intervals` filtruje i paginuje historię pod widok podsumowania.
- API chronione działa na cookie UI **albo** Bearer API key (gotowość MCP bez serwera MCP w tym repo).
- Create/delete projektu publikuje odpowiednie joby Sheets (mock wystarczy).

### Krok 2.1 — Auth UI: login / refresh / logout

**Status:** `WYKONANY`

**Opis:** Sesja przeglądarki zgodnie z `docs/auth_security.md` (cookies `tt_access` / `tt_refresh`, TTL, logout).

**DoD (krok):**

- Login ustawia cookies sesyjne; refresh odnawia sesję; logout czyści cookies.
- Zachowanie spójne z kontraktem ścieżek `/auth/*`.

### Krok 2.2 — Dual auth: cookie UI + Bearer API key

**Status:** `WYKONANY`

**Opis:** Te same zasoby chronione dostępne przez sesję UI albo `Authorization: Bearer` z API key z env — zgodnie z docs (bez implementacji MCP).

**DoD (krok):**

- Poprawny Bearer przechodzi na chroniony zasób bez cookies.
- Zły / brak credentials → 401 i envelope; health/metrics bez auth.

### Krok 2.3 — Tracking: lifecycle i 403 drugiej sesji

**Status:** `WYKONANY`

**Opis:** Operacje start / pause / resume / stop oraz odczyt aktywnej sesji; SSOT w DB; UI nie jest właścicielem czasu sesji.

**DoD (krok):**

- Pełna ścieżka lifecycle zapisuje poprawny log intervali.
- Przy aktywnej sesji kolejny start → 403 + komunikat zrozumiały dla klienta.
- Stop ustawia stan zatrzymania i niedostarczony sync (pod Fazę 3), bez wymogu żywego Google.

### Krok 2.4 — GET /intervals: filtry + paginacja

**Status:** `WYKONANY`

**Opis:** Odczyt historii intervali z DB (nie z Sheets) z filtrami i paginacją pod `/summary` — `SPEC-KOMUNIKACJA.md`, `docs/frontend_ux.md`.

**DoD (krok):**

- Filtry: projekt, pracodawca, typ, zakres dat (UTC) działają zgodnie z kontraktem.
- Paginacja `page` / `pageSize` zwraca stronę i meta; niedozwolony rozmiar strony jest odrzucany.

### Krok 2.5 — CRUD employers / projects + enqueue arkusza

**Status:** `WYKONANY`

**Opis:** CRUD zgodny z komunikacją; create/delete projektu → joby create/delete spreadsheet (mock OK).

**DoD (krok):**

- CRUD employers i projects jest używalny przez API.
- Sukces create/delete projektu skutkuje enqueue zgodnym z docs; stan projektu w DB pozostaje SSOT przy fail-soft Sheets.

---

## MILESTONE B — Powierzchnia API v1 używalna (UI + przyszły klient MCP)

**Status:** `OSIĄGNIĘTY`

**Opis:** Bramka po Fazie 2. Duży skok: API spełnia rdzeń produktowy pierwszej kompletnej wersji po stronie serwera — tracking, historia, auth dual, CRUD z efektami ubocznymi w kolejce.

**DoD (milestone):**

- Faza 2 ma status `WYKONANY`.
- Spełnione (po stronie API/DB): sesja start → pause → resume → stop z logiem intervali; 403 przy drugiej aktywnej sesji; sesja przeżywa zamknięcie klienta UI.
- `GET /intervals` z filtrami i paginacją gotowe pod podsumowanie.
- API key w nagłówku Bearer umożliwia te same chronione operacje co sesja UI (bez serwera MCP w tym repo).
- Prowadzący prace akceptuje start Fazy 3 (prawdziwe Sheets).

---

## Faza 3 — Prawdziwe Google Sheets end-to-end

**Status:** `WYKONANY`

**Opis:** Zamiana efektu ubocznego z mocka na prawdziwy Google: OAuth Sheets (≠ login UI), adapter Google za portem, sync wiersza po stop (tylko wynik pracy), create/delete arkusza ze szablonem, retry + sweeper, fail-soft. Źródła: `docs/sheets_integracja.md`, `docs/data_flow.md`, `docs/auth_security.md`, `SPEC-SHEETS.md`, `SPEC-KOMUNIKACJA.md`.

**DoD (faza):**

- Po stop wiersz trafia do prawdziwego arkusza Google projektu (OAuth Sheets działa end-to-end w środowisku z credentials).
- Create projektu zakłada arkusz z nagłówkami; delete usuwa arkusz (asynchronicznie, fail-soft).
- Niepowodzenie Google nie cofa zatrzymanej sesji w DB; `isSynced` / sweeper opisują dostarczenie.
- Pauzy nie tworzą osobnych wierszy rozliczeniowych w arkuszu.

### Krok 3.1 — OAuth Sheets (oddzielony od auth UI)

**Status:** `WYKONANY`

**Opis:** Flow pod `/integrations/sheets/*`; tokeny v1 w `.env`; właściciel arkuszy = użytkownik aplikacji.

**DoD (krok):**

- OAuth Sheets nie loguje do UI i nie miesza tokenów z cookies `tt_*`.
- Po powiązaniu konta credentials są dostępne dla workera przy adapterze Google.

### Krok 3.2 — Adapter Google za SheetsPort; mock|google

**Status:** `WYKONANY`

**Opis:** Implementacja Google w workerze; przełącznik env; mock zostaje do testów/CI.

**DoD (krok):**

- Przy `google` worker woła Google wyłącznie przez port/adapter w workerze.
- Przy `mock` ścieżki testowe / lokalne działają bez sieci Google.
- Api / BFF / UI nie wołają Google API.

### Krok 3.3 — Sync wiersza, create/delete arkusza ze szablonem

**Status:** `WYKONANY`

**Opis:** Semantyka `appendSessionRow` (projekt, pracodawca, start/stop lokalne, czas pracy) oraz szablon nagłówków bez wykresów v1.

**DoD (krok):**

- Po udanym syncu wiersz zawiera uzgodnione kolumny; `isSynced=true`.
- Nowy arkusz ma wiersz nagłówków pod te kolumny; brak wykresów jako wymogu v1.

### Krok 3.4 — Retry + sweeper; fail-soft względem stopu

**Status:** `WYKONANY`

**Opis:** Retry jobów oraz odzysk utraconych synców; stop w DB zawsze przed / niezależnie od sukcesu Google.

**DoD (krok):**

- Błąd adaptera / joba nie usuwa `stoppedAt` ani nie unieważnia sesji.
- Trackingi ze `isSynced=false` po stopie są odzyskiwalne przez sweeper / ponowne dostarczenie.

---

## MILESTONE C — Sheets jako efekt uboczny działa E2E

**Status:** `OSIĄGNIĘTY`

**Opis:** Bramka po Fazie 3. Duży skok: prawdziwy arkusz + OAuth; baza pozostaje SSOT; sync jest asynchroniczny i fail-soft.

**DoD (milestone):**

- Faza 3 ma status `WYKONANY`.
- Kryterium sukcesu z docs: po stop wiersz trafia do prawdziwego arkusza projektu przy działającym OAuth Sheets.
- Fail-soft i sweeper są obserwowalne (sesja w DB nie zależy od sukcesu Google).
- Prowadzący prace akceptuje start Fazy 4 (UI v1).

---

## Faza 4 — Frontend / UX pierwszej kompletnej wersji

**Status:** `WYKONANY`

**Opis:** Obowiązkowa zmiana layoutu i domknięcie UX: shell, design system, dark mode, licznik segmentowy na `/home`, CRUD employers/projects, `/summary` z filtrami i paginacją, cienki BFF, organizacja `features/`. Źródła: `docs/frontend_ux.md`, `SPEC-FRONTEND.md`, `docs/dokumentacja_komunikacji.md`.

**DoD (faza):**

- Zalogowany użytkownik nawiguje `/home` ↔ `/employers` ↔ `/projects` ↔ `/summary` w nowym layoutcie zgodnym z DS v1.
- Licznik na `/home` jest segmentowy (reset przy pause/resume); komunikat przy 403 aktywnej sesji.
- `/summary` filtruje i paginuje historię z API (nie z Sheets).
- BFF pozostaje proxy + walidacja — bez reguł domenowych trackingu / syncu.

### Krok 4.1 — Shell, layout, design system, dark mode

**Status:** `WYKONANY`

**Opis:** Nowy shell aplikacji, typografia i tokeny z `docs/frontend_ux.md`, toggle light/dark.

**DoD (krok):**

- Layout odbiega od stanu wyjściowego UI w sposób kompletny dla v1 (nie kosmetyka jednego ekranu).
- Toggle motywu przełącza tokeny; DS (Sora / Source Sans 3, neutralny tool) jest stosowany w shellu i widokach.

### Krok 4.2 — /home: licznik segmentowy + błędy sesji

**Status:** `WYKONANY`

**Opis:** Tracking w UI zgodnie z regułą jednego timera segmentowego z docs koncepcyjnych / UX.

**DoD (krok):**

- Pause/resume resetuje widoczny licznik segmentu (nie suma sesji jako główny timer).
- 403 drugiej sesji mapuje się na czytelny komunikat z envelope API.

### Krok 4.3 — /employers i /projects

**Status:** `WYKONANY`

**Opis:** Widoki katalogu i CRUD pracodawców oraz projektów przez BFF.

**DoD (krok):**

- Użytkownik zarządza pracodawcami i projektami z UI.
- Ścieżka idzie wyłącznie BFF → API.

### Krok 4.4 — /summary: filtry + paginacja

**Status:** `WYKONANY`

**Opis:** Tabela podsumowania z filtrami (projekt, pracodawca, typ, data) oraz wyborem `pageSize` / stron.

**DoD (krok):**

- Filtry i zmiana strony / rozmiaru strony mają widoczny efekt na liście.
- Dane pochodzą z `GET /intervals` (przez BFF), nie z Google Sheets.

### Krok 4.5 — BFF cienki; kod w features/

**Status:** `WYKONANY`

**Opis:** Utrzymanie granic BFF i docelowej organizacji UI z `architektura_katalogi_pliki.md` / `SPEC-FRONTEND.md`.

**DoD (krok):**

- BFF nie zawiera max-1-sesji ani enqueue Sheets.
- Obszary UI są w `features/<obszar>/` (lub jawna dokończona ewolucja bez regresji granic).

---

## MILESTONE D — UI v1 spełnia kryteria produktu

**Status:** `OSIĄGNIĘTY`

**Opis:** Bramka po Fazie 4. Duży skok: pierwsza kompletna wersja jest używalna w przeglądarce zgodnie z kryteriami sukcesu docs (layout, tracking, summary), przy API i Sheets już domkniętych wcześniej.

**DoD (milestone):**

- Faza 4 ma status `WYKONANY`.
- Spełnione łącznie z wcześniejszymi fazami (obserwowalnie w produkcie): ścieżka UI start → pause → resume → stop z licznikiem segmentowym; podsumowanie z filtrami; sesja w tle niezależna od otwartego UI; 403 drugiej sesji widoczne w UI.
- Layout i DS v1 są przyjęte jako stan produktu (nie stan wyjściowy demo).
- Prowadzący prace akceptuje start Fazy 5 (jakość / E2E / weryfikacja v1).

---

## Faza 5 — Jakość i domknięcie pierwszej kompletnej wersji

**Status:** `WYKONANY`

**Opis:** Domknięcie poprzeczki jakości z docs: utrzymanie unit/integracji, **priorytetowo E2E Playwright** na ścieżce krytycznej, weryfikacja kryteriów sukcesu pierwszej kompletnej wersji. Compose split (`docker-compose.dev.yml` / `docker-compose.yml`) jest już na miejscu — bez zmian w tej fazie. Źródła: `docs/testy.md`, `SPEC-TESTY.md`, `docs/dokumentacja_koncepcyjna.md` (kryteria sukcesu), `docs/deployment.md`.

**DoD (faza):**

- Suite obejmuje typy, lint, unit, integrację API oraz E2E na krytycznej ścieżce (login → tracking → summary).
- Kryteria sukcesu pierwszej kompletnej wersji z `docs/dokumentacja_koncepcyjna.md` są spełnione łącznie (w tym Sheets E2E poza obowiązkowym CI, jeśli docs tak rozróżniają — CI E2E bez żywego Google).
- Istniejące testy nie zostały hurtowo usunięte „pod Playwright”.

### Krok 5.1 — Utrzymanie / rozszerzenie unit + integracji

**Status:** `WYKONANY`

**Opis:** Dokładanie przypadków obok istniejącego Jest (shared/api/worker + integracja API), bez przepisywania suite dla estetyki.

**DoD (krok):**

- Unit/integracja pokrywają co najmniej auth cookies, tracking + 403, envelope błędu — zgodnie z `SPEC-TESTY.md`.
- Zielone testy wyjściowe nie zostały usunięte bez wymuszenia zmianą kontraktu.

### Krok 5.2 — E2E Playwright: login → tracking → summary

**Status:** `WYKONANY`

**Opis:** **Priorytet Fazy 5.** Krytyczna ścieżka UI end-to-end; bez wymogu żywego OAuth Google w domyślnym CI.

**DoD (krok):**

- Suite Playwright istnieje i przechodzi ścieżkę: login → start/pause/resume/stop → podsumowanie.
- E2E nie zależy od produkcyjnego Google Sheets (mock / brak asercji arkusza w CI).

### Krok 5.3 — Compose: docker-compose.dev.yml vs docker-compose.yml

**Status:** `WYKONANY`

**Opis:** Split compose deweloperski (ze seed) vs produkcyjny/docelowy (bez seed) zgodnie z `docs/deployment.md` i `SPEC-GRANICE.md`.

**Nota decyzji:** W momencie tworzenia major planu pliki `docker-compose.dev.yml` oraz `docker-compose.yml` już istnieją i są wykorzystywane; w planie v1 **nie przewiduje się zmian** tych plików. Krok uznany za wykonany z góry na życzenie właściciela planu.

**DoD (krok):**

- Dev compose i prod/docelowy compose są rozróżnione i używane zgodnie z docs (dev ze seed; prod bez seed).
- Skrypty / praktyka lokalna opierają się o istniejący split — bez dalszej pracy w tym major planie.

### Krok 5.4 — Weryfikacja kryteriów sukcesu pierwszej kompletnej wersji

**Status:** `WYKONANY`

**Opis:** Jawne przejście listy z `docs/dokumentacja_koncepcyjna.md` § „Kryteria sukcesu pierwszej kompletnej wersji” po Fazach 1–4 i krokach 5.1–5.2.

**DoD (krok):**

- Każdy punkt kryteriów sukcesu ma obserwowalny dowód (produkt / test / ręczny smoke Sheets tam, gdzie CI świadomie pomija żywe Google).
- Świadome poza zakresem z docs pozostaje poza — bez cichego rozszerzania planu.

---

## Faza 6 — Create katalogu w modalu (`/employers`, `/projects`)

**Status:** `WYKONANY`

**Opis:** Refaktor UX create katalogu względem Fazy 4 / Kroku 4.3 (WYKONANY). Formularz create employers/projects przenosi się do modala (Dialog shadcn) wg zaktualizowanego `docs/frontend_ux.md` i `SPEC-FRONTEND.md` (F-8). Mockupy w `docs/mockups/` pozostają wzorem startowym / podpowiedzią — bez wymogu ich edycji. API / BFF / I/O bez zmian.

**DoD (faza):**

- Na `/employers` i `/projects` create działa wyłącznie przez modal (symetrycznie).
- Zachowania Dodaj / Zapisz / message / close spełniają kanon docs i SPEC-FRONTEND.
- Historia Fazy 4 / Milestone D nietknięta; brak regresji CRUD poza patternem create.

### Krok 6.1 — Modal create na `/employers` i `/projects`

**Status:** `WYKONANY`

**Opis:** Nad listą button **Dodaj** (toggle modala); formularz create w Dialog; submit **Zapisz**. Sukces: message pod inputem → pauza 0,5–0,7 s → zamknięcie + refresh stanu widoku. Błąd: message pod inputem, modal otwarty. Zamknięcie bez create: **×** oraz klik w overlay; reset formularza przy zamknięciu.

**DoD (krok):**

- Obserwowalne zachowania modala na obu trasach zgodne z `docs/frontend_ux.md` / F-8.
- Brak inline create na stronie.

### Krok 6.2 — Spójność z design systemem

**Status:** `WYKONANY`

**Opis:** Dialog i kontrolki z istniejącego zestawu shadcn (`components/ui`), tokeny DS v1; bez nowego zestawu kontrolek i bez edycji `docs/mockups/`.

**DoD (krok):**

- Create używa Dialog shadcn + tokenów z `docs/frontend_ux.md`.
- Brak równoległego zestawu UI pod ten flow.

---

## Faza 7 — Rejestracja użytkowników (production)

**Status:** `WYKONANY`

**Opis:** Rozszerzenie auth/UI o rejestrację pierwszego (i jedynego) użytkownika w production: e-mail + hasło + powtórzone hasło, bez potwierdzenia mailowego, bez sesji po register. Odniesienie: Faza 2 / Krok 2.1 — Auth UI login/refresh/logout (`WYKONANY`) oraz Faza 4 — Frontend/UX auth (`WYKONANY`); ta faza **nie** przepisuje ich historii. Kontrakt: `docs/auth_security.md`, `docs/frontend_ux.md`, `SPEC-BEZPIECZENSTWO.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-FRONTEND.md`.

**DoD (faza):**

- W production działa `POST /auth/register` (hash, limit 1, bez cookies na sukcesie); poza production niedostępny.
- BFF odrzuca mismatch haseł przed API; UI po sukcesie wraca na `/` i wymaga osobnego logowania.
- Non-production: seed / login bez zmian; UI rejestracji nieaktywne.

### Krok 7.1 — API: `POST /auth/register`

**Status:** `WYKONANY`

**Opis:** Endpoint rejestracji: body e-mail + hasło; `PasswordHasher` przed DB; max 1 użytkownik (konflikt przy kolejnej); gate `NODE_ENV=production`; sukces bez cookies sesji.

**DoD (krok):**

- Obserwowalne: register w production tworzy konto z hashem; druga próba → konflikt; poza production endpoint niedostępny; odpowiedź sukcesu bez `Set-Cookie` sesji.

### Krok 7.2 — BFF: walidacja powtórzonego hasła + proxy

**Status:** `WYKONANY`

**Opis:** Route BFF rejestracji: Zod sprawdza równość hasło / powtórzone hasło; przy mismatch odrzucenie bez wywołania API; proxy przekazuje tylko e-mail + hasło.

**DoD (krok):**

- Mismatch haseł nie trafia do API; zgodne hasła → proxy do Nest.

### Krok 7.3 — Frontend: aktywacja formularza w production

**Status:** `WYKONANY`

**Opis:** Formularz rejestracji (e-mail, hasło, powtórzone hasło) aktywny w production; po sukcesie przejście na `/` i wymóg logowania. W non-production UI rejestracji nieaktywne / niedostępne.

**DoD (krok):**

- W production użytkownik może zarejestrować pierwsze konto i musi zalogować się osobno; w non-production flow register nie jest aktywny.

---

## Faza 8 — Lifecycle Sheet: archive + `/sheets`

**Status:** `WYKONANY`

**Opis:** Zmiana lifecycle względem Faza 2 / Krok 2.5 oraz Faza 3 / Krok 3.3 (`WYKONANY`): delete projektu **nie** usuwa Spreadsheet w Google — Sheet → `archived` (orphan). Nowa powierzchnia zarządzania arkuszami (`/sheets`: lista ze statusem, delete wg `active`/`archived`). Kontrakt: `docs/sheets_integracja.md`, `docs/data_flow.md`, `docs/frontend_ux.md`, `SPEC-SHEETS.md`, `SPEC-PERSISTENCE.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-FRONTEND.md`.

**DoD (faza):**

- Delete projektu ustawia Sheet `archived` i nie enqueue’uje `sheets.delete-spreadsheet`.
- UI/API `/sheets`: lista ze statusem; delete `active` = odpięcie + Google + metadane (projekt/trackingi zostają); delete `archived` = tylko Google + metadane, bez weryfikacji projektu w DB.

### Krok 8.1 — Archive przy delete projektu

**Status:** `WYKONANY`

**Opis:** Model i API: po `DELETE /projects/:id` Sheet → `archived` (orphan); brak joba delete spreadsheet. Odniesienie: Faza 2 / Krok 2.5, Faza 3 / Krok 3.3 (`WYKONANY`).

**DoD (krok):**

- Obserwowalne: po delete projektu Spreadsheet Google nadal istnieje; metadane Sheet mają status `archived`.

### Krok 8.2 — Powierzchnia listy i statusów `/sheets`

**Status:** `WYKONANY`

**Opis:** `GET /sheets` + UI `/sheets` z listą i statusami `active` / `archived`; nav w shellu obejmuje nową trasę.

**DoD (krok):**

- Zalogowany user widzi listę arkuszy ze statusem; BFF lustrzanie proxy bez reguł domenowych.

### Krok 8.3 — Delete z `/sheets` (active vs archived)

**Status:** `WYKONANY`

**Opis:** `DELETE /sheets/:sheetId` + job `sheets.delete-spreadsheet` wyłącznie z tej ścieżki. Gałąź `active`: odpięcie od projektu + usunięcie Spreadsheet + usunięcie metadanych. Gałąź `archived`: bez lookupu projektu — tylko Spreadsheet + metadane.

**DoD (krok):**

- Obserwowalne: obie gałęzie usuwają Spreadsheet i znikanie z listy; przy `active` projekt/trackingi pozostają w DB.

---

## Faza 9 — Mutacje Tracking + sync wierszy Sheets + `/summary`

**Status:** `ODŁOŻONA`

**Opis:** Edit/delete sesji Tracking z `/summary` oraz update/delete wiersza w Sheets po ukrytym `Tracking.id`. Odniesienie: Faza 2 / Krok 2.4, Faza 3 / Krok 3.3, Faza 4 / Krok 4.4 (`WYKONANY`) — rozszerzenie, bez przepisywania historii. Kontrakt: `docs/dokumentacja_komunikacji.md`, `docs/sheets_integracja.md`, `docs/frontend_ux.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-SHEETS.md`, `SPEC-FRONTEND.md`.

**Uwaga po Fazie 20.6:** faza **pozostaje** `ODŁOŻONA` — UI `/summary` oraz `PATCH`/`DELETE /tracking` nietknięte. Joby/port `sheets.update-row` / `sheets.delete-row` + ukryte `Tracking.id` (zakres Kroku 9.2) zaspokojone **wariantem A** w Fazie 20.6; Krok 9.2 nie wraca do osobnej implementacji.

**DoD (faza):**

- API `PATCH`/`DELETE /tracking/:trackingId` mutuje DB, potem enqueue update/delete-row; fail-soft jak przy sync po stop.
- Port/szablon wspierają ukryte `Tracking.id`; UI `/summary` eksponuje edycję (`startedAt`/`stoppedAt`) i delete sesji.

### Krok 9.1 — API mutacji Tracking

**Status:** `NIE_ROZPOCZĘTY`

**Opis:** Endpointy edycji i usuwania sesji; pola edycji `startedAt`/`stoppedAt` → przeliczenie czasu pracy; bez zmiany projektu sesji; commit DB przed enqueue.

**DoD (krok):**

- Mutacja widoczna w DB; błąd Google nie cofa commitów; BFF mirror ścieżek.

### Krok 9.2 — Joby i port: update + delete wiersza

**Status:** `WYKONANY`

**Opis:** `sheets.update-row` / `sheets.delete-row`; operacje portu `updateSessionRow` / `deleteSessionRow`; szablon z niewidocznym `Tracking.id` dla lookupu. Odniesienie: Faza 3 / Krok 3.3 (`WYKONANY`). **Dostarczone wariantem A w Fazie 20.6** (bez osobnej sesji Fazy 9); faza nadal `ODŁOŻONA` z powodu Kroku 9.1 / 9.3.

**DoD (krok):**

- Worker po `trackingId` aktualizuje/usuwa właściwy wiersz; mock przechodzi bez sieci Google.

### Krok 9.3 — UI edit/delete na `/summary`

**Status:** `NIE_ROZPOCZĘTY`

**Opis:** Operacje edycja + delete na poziomie sesji Tracking w widoku `/summary` (nie zastępuje feedu `/home`). Odniesienie: Faza 4 / Krok 4.4 (`WYKONANY`).

**DoD (krok):**

- Użytkownik edytuje czasy sesji / usuwa sesję z UI; lista `/summary` odświeża się po sukcesie.

---

## Faza 10 — Feed dnia + SSE na `/home`

**Status:** `WYKONANY`

**Opis:** Lista interwałów bieżącej doby lokalnej (wszystkie projekty) na `/home`, transport SSE, newest-first. Odniesienie: Faza 4 / Krok 4.2 (`WYKONANY`) — rozszerzenie `/home`, nie przepisanie historii. Kontrakt: `docs/frontend_ux.md`, `docs/data_flow.md`, `docs/dokumentacja_komunikacji.md`, `SPEC-FRONTEND.md`, `SPEC-KOMUNIKACJA.md`.

**DoD (faza):**

- UI pod selectem Projekt pokazuje feed dnia; nowa doba = pusta lista; brak pollingu jako kanonu.

### Krok 10.1 — Kontrakt SSE feedu dnia

**Status:** `WYKONANY`

**Opis:** `GET /events/day-feed` (SSE); emisja m.in. po stopie / mutacjach dnia bieżącego; zakres = bieżąca doba lokalna, wszystkie projekty.

**DoD (krok):**

- Klient EventSource otrzymuje zdarzenia zgodne z kontraktem; auth jak pozostałe zasoby chronione.

### Krok 10.2 — UI lista newest-first na `/home`

**Status:** `WYKONANY`

**Opis:** Feed pod selectem Projekt; kolejność najnowszy zakończony na górze; select Projekt nie filtruje feedu (tylko start trackingu). Odniesienie: Faza 4 / Krok 4.2 (`WYKONANY`).

**DoD (krok):**

- Po stopie / mutacji dnia wpis pojawia się / znika zgodnie z SSE; po zmianie doby lokalnej lista startuje pusta.

---

## Faza 11 — Eksport `.xlsx` (`/export`)

**Status:** `WYKONANY`

**Opis:** Ręczny fallback eksportu z DB: endpoint + UI `/export`; tylko `.xlsx`; on-demand; filtry łączone projekt / pracodawca / zakres dat. Nowa powierzchnia (bez refaktorowania historii Fazy 1–7). Kontrakt: `docs/frontend_ux.md`, `docs/dokumentacja_komunikacji.md`, `docs/data_flow.md`, `SPEC-FRONTEND.md`, `SPEC-KOMUNIKACJA.md`.

**DoD (faza):**

- `GET /export` zwraca `.xlsx` bez trwałego magazynu; UI pozwala wybrać filtry i pobrać plik; inne formaty poza zakresem.

### Krok 11.1 — Endpoint eksportu `.xlsx`

**Status:** `WYKONANY`

**Opis:** `GET /export` z filtrami łączonymi `projectId` / `employerId` / `from` / `to`; generowanie on-demand z DB; bez wołania Google Sheets.

**DoD (krok):**

- Odpowiedź to plik `.xlsx`; brak filtrów = eksport zgodny z kontraktem (pełny zakres albo walidacja — jak w docs); BFF proxy.

### Krok 11.2 — UI `/export`

**Status:** `WYKONANY`

**Opis:** Widok filtrów + ręczne generowanie / pobranie `.xlsx`; link w nav shellu.

**DoD (krok):**

- Użytkownik wybiera filtry i pobiera plik; stany loading/error jawne.

---

## Faza 12 — Multi-user: rejestracja bez limitu + izolacja per `userId`

**Status:** `WYKONANY`

**Opis:** Odwołanie limitu jednego konta względem **Faza 7 / Kroki 7.1–7.3 (`WYKONANY`)**: rejestracja wielu kont w production; listy i mutacje API/UI izolowane per `userId`. Ta faza **nie** przepisuje historii Fazy 7. Kontrakt: `docs/dokumentacja_koncepcyjna.md`, `docs/auth_security.md`, `docs/dokumentacja_komunikacji.md`, `docs/frontend_ux.md`, `SPEC-BEZPIECZENSTWO.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-FRONTEND.md`.

**DoD (faza):**

- W production kolejna rejestracja z unikalnym e-mailem tworzy kolejne konto; konflikt tylko przy kolizji unikalności.
- Chronione zasoby (employers, projects, tracking, intervals, sheets, export, day-feed, OAuth start) nie ujawniają danych innych użytkowników.
- UI nie traktuje drugiego konta jako „tylko pierwsze konto”.

### Krok 12.1 — API register bez limitu 1

**Status:** `WYKONANY`

**Opis:** `POST /auth/register` bez max 1; gate `NODE_ENV=production` i brak cookies po sukcesie bez zmian względem intencji Fazy 7. Odniesienie: Faza 7 / Krok 7.1 (`WYKONANY`).

**DoD (krok):**

- Obserwowalne: drugie unikalne konto w production powstaje; kolizja e-mail/login → 409; poza production endpoint niedostępny.

### Krok 12.2 — Izolacja list i mutacji per `userId`

**Status:** `WYKONANY`

**Opis:** Odczyty i mutacje employers / projects / tracking / intervals / sheets / export / day-feed scoped do właściciela sesji (lub równoważnego subject). Odniesienie: Faza 2 / Faza 7 (`WYKONANY`) — rozszerzenie kontraktu izolacji, bez przepisywania historii.

**DoD (krok):**

- Request usera A nie zwraca / nie mutuje zasobów usera B; test lub przegląd ścieżek potwierdza filtr `userId`.

### Krok 12.3 — UI bez „tylko pierwsze konto”

**Status:** `WYKONANY`

**Opis:** Formularz register w production pozostaje aktywny dla kolejnych osób; copy/UX bez założenia limitu 1. Odniesienie: Faza 7 / Krok 7.3 (`WYKONANY`).

**DoD (krok):**

- Kolejny użytkownik może zarejestrować konto w production i zalogować się osobno; non-production bez zmian (seed).

---

## Faza 13 — Credentials Sheets: `User.googleRefreshToken` zamiast `.env.google`

**Status:** `WYKONANY`

**Opis:** Podmiana SoT refresh tokena Sheets względem **Faza 3** (OAuth / credentials / worker Google — kroki `WYKONANY`): kolumna `User.googleRefreshToken` (szyfrowana at-rest); porzucenie `.env.google` jako SoT; brak migracji — wymagany ponowny OAuth. App secrets OAuth nadal w `.env`. Ta faza **nie** przepisuje historii Fazy 3. Kontrakt: `docs/auth_security.md`, `docs/data_flow.md`, `docs/sheets_integracja.md`, `SPEC-BEZPIECZENSTWO.md`, `SPEC-PERSISTENCE.md`, `SPEC-SHEETS.md`.

**DoD (faza):**

- Po OAuth callback zaszyfrowany refresh token trafia do `User.googleRefreshToken` właściciela sesji.
- Worker resolve właściciela zasobu joba i używa wyłącznie jego tokena; brak credentiala = błąd operacji bez fallbacku globalnego / cudzego tokena.
- `.env.google` nie jest SoT runtime.

### Krok 13.1 — Persistence: kolumna `googleRefreshToken`

**Status:** `WYKONANY`

**Opis:** Migracja / model User: nullable `googleRefreshToken` (ciphertext); klucz szyfrowania w env. Odniesienie: Faza 1 / persistence (`WYKONANY`) oraz Faza 3 (`WYKONANY`) — rozszerzenie modelu, nie przepisanie historii.

**DoD (krok):**

- Schemat w `packages/db` zawiera pole; semantyka ≠ `passwordHash`.

### Krok 13.2 — OAuth callback → zapis na User

**Status:** `WYKONANY`

**Opis:** Callback `/integrations/sheets/*` zapisuje zaszyfrowany refresh token na rekordzie użytkownika sesji UI; bez upsertu `.env.google`. Odniesienie: Faza 3 / Krok 3.1 (`WYKONANY`).

**DoD (krok):**

- Po udanym OAuth wartość w DB; brak SoT plikowego dla refresh tokena.

### Krok 13.3 — Worker: resolve właściciela + odczyt tokena

**Status:** `WYKONANY`

**Opis:** Handlery jobów Sheets ładują właściciela zasobu → deszyfracja jego `googleRefreshToken` → `setCredentials`; zakaz fallbacku do env / innego usera. App client secrets nadal z `.env`. Odniesienie: Faza 3 / Kroki 3.2–3.4 (`WYKONANY`).

**DoD (krok):**

- Job bez tokena właściciela kończy się błędem konfiguracji; z tokenem — Google jak dotychczasowy port, innym źródłem credentiala.

---

## Faza 14 — Polityka hasła przy rejestracji

**Status:** `WYKONANY`

**Opis:** Rozszerzenie kontraktu hasła względem **Faza 7 / Kroki 7.1–7.3 (`WYKONANY`)** oraz **Faza 12 (`WYKONANY`)**: przy `POST /auth/register` egzekucja polityki złożoności (długość **12–32**; ≥1 cyfra `0-9`; ≥1 `A-Z`; ≥1 znak z listy ``!@#$%^&*()_+-=[]{}|;:,.<>?``; ASCII; bez wymogu małej litery). API = SoT; BFF/UI spójne. `POST /auth/login` **bez** rewalidacji złożoności; istniejące konta bez forced reset. Ta faza **nie** przepisuje historii Fazy 7 / 12. Kontrakt: `docs/auth_security.md`, `docs/frontend_ux.md`, `docs/dokumentacja_komunikacji.md`, `SPEC-BEZPIECZENSTWO.md` F-8, `SPEC-FRONTEND.md` F-9, `SPEC-KOMUNIKACJA.md`.

**DoD (faza):**

- Register z hasłem poniżej polityki → odrzucenie walidacji przed hashem/zapisem; 409 nadal tylko kolizja e-mail/login.
- UI/BFF register w production komunikują / lustrzają reguły; login bez nowych reguł złożoności.
- Istniejące konta ze słabszym hasłem nadal logują się jak dziś.

### Krok 14.1 — API: walidacja hasła na `POST /auth/register`

**Status:** `WYKONANY`

**Opis:** DTO / walidacja na register wg `SPEC-BEZPIECZENSTWO.md` F-8; naruszenie → envelope walidacji przed `PasswordHasher` / DB. Odniesienie: Faza 7 / Krok 7.1 oraz Faza 12 / Krok 12.1 (`WYKONANY`) — rozszerzenie kontraktu, nie przepisanie historii.

**DoD (krok):**

- Obserwowalne: hasło poniżej polityki → błąd walidacji; hasło zgodne + unikalny e-mail → sukces jak dziś (bez cookies); gate production bez zmian.

### Krok 14.2 — BFF/UI: lustrzana walidacja / komunikaty na formularzu register

**Status:** `WYKONANY`

**Opis:** Formularz register (production) hint + walidacja / feedback zgodne z polityką; BFF może lustrzać (jak mismatch). Odniesienie: Faza 7 / Krok 7.3 oraz Faza 12 / Krok 12.3 (`WYKONANY`).

**DoD (krok):**

- Submit niespełniający polityki nie udaje sukcesu; non-production UI register nadal nieaktywne.

### Krok 14.3 — Login: brak walidacji złożoności + regresja

**Status:** `WYKONANY`

**Opis:** Potwierdzenie, że `POST /auth/login` i login UI **nie** dostały reguł F-8; ścieżka login (seed / istniejące konta) bez regresji. Odniesienie: Faza 7 (`WYKONANY`) — login nietknięty poza świadomym wyłączeniem.

**DoD (krok):**

- Login ze słabszym hasłem istniejącego konta działa; DTO login bez reguł złożoności register.

---

## Faza 14.5 — Toast UI + widoczność hasła (frontend)

**Status:** `WYKONANY`

**Opis:** Refaktor UX feedbacku względem **Faza 4 / 6 / 7 / 14 (`WYKONANY`)** — wyłącznie frontend: ephemeralne komunikaty sukcesu/błędu → **toast Sonner** (shadcn); przełącznik show/hide na polach haseł auth (login + register + powtórz hasło). **Bez** zmian API / BFF / persistence. Ta faza **nie** przepisuje historii Fazy 4 / 6 / 7 / 14. Kontrakt: zaktualizowane `docs/frontend_ux.md`, `SPEC-FRONTEND.md` (F-8, F-15, F-16).

**DoD (faza):**

- Ephemeralny feedback (auth, tracking, katalog, summary, export, sheets) idzie przez toast Sonner; loading/empty i hint polityki hasła zostają lokalnie.
- Create katalogu: toast → pauza 0,5–0,7 s → close → refresh; błąd: toast, modal otwarty (bez message pod inputem jako kanonu).
- Trzy pola haseł na `/` mają działający toggle widoczności; brak regresji treści polityki hasła / flow register.

### Krok 14.5.1 — Sonner / `Toaster` + kanon wywołań toast

**Status:** `WYKONANY`

**Opis:** Dodać Sonner (shadcn) / `Toaster` w shellu lub root layout; zamienić ephemeralne komunikaty sukcesu/błędu w panelach i formularzach na toast zamiast stałego tekstu pod inputem / w panelu. Odniesienie: Faza 4 / 6 (`WYKONANY`) — refaktor kanału feedbacku UI, nie przepisanie historii.

**DoD (krok):**

- `Toaster` zamontowany; typowe sukcesy/błędy paneli idą przez toast; loading/empty bez zmian semantycznych.

### Krok 14.5.2 — Create katalogu: toast + rytm pauzy (F-8)

**Status:** `WYKONANY`

**Opis:** Dialog create employers/projects: sukces → toast → pauza 0,5–0,7 s → close → refresh; błąd → toast, modal otwarty. Bez message pod inputem. Odniesienie: Faza 6 (`WYKONANY`) — zmiana kanału feedbacku względem starego F-8.

**DoD (krok):**

- Obserwowalne: sukces create z toastem i pauzą przed close; błąd z toastem bez close; ×/overlay bez zmian.

### Krok 14.5.3 — Auth: przełącznik widoczności hasła

**Status:** `WYKONANY`

**Opis:** Na `/` pola hasło (login), hasło (register) i powtórz hasło: toggle `password` ↔ `text` (Input + Button lub Input Group; ikony DS). Hint polityki hasła nadal inline; naruszenia → toast. Odniesienie: Faza 7 / 14 (`WYKONANY`) — UX pola hasła, bez zmiany kontraktu API/BFF.

**DoD (krok):**

- Trzy pola z działającym show/hide; domyślnie ukryte; polityka hasła / register bez regresji treści.

---

## Faza 15 — Google login UI + sesja + conditional Sheets

**Status:** `WYKONANY`

**Opis:** Rozszerzenie auth UI względem **Faza 2** (auth cookies — `WYKONANY`), **Faza 7** (register — `WYKONANY`) oraz **Faza 12–13** (multi-user / `User.googleRefreshToken` — istniejące w majorze): w **production** Google OAuth login (`GET /auth/google`, `GET /auth/google/callback`) → cookies `tt_access` / `tt_refresh`; auto-create / find `User` po e-mailu (`passwordHash` nullable); przy Google path jeden consent identity + Sheets → zapis `User.googleRefreshToken`. Konta hasłowe bez zmian (login/register + Connect Sheets `/integrations/sheets/*`). Non-production: bez Google login (seed / login hasłem). Ta faza **nie** przepisuje historii Fazy 2 / 7 / 12 / 13. Kontrakt: `docs/auth_security.md`, `docs/dokumentacja_komunikacji.md`, `docs/data_flow.md`, `docs/frontend_ux.md`, `docs/sheets_integracja.md`, `SPEC-BEZPIECZENSTWO.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-FRONTEND.md`, `SPEC-SHEETS.md`, `SPEC-PERSISTENCE.md`.

**DoD (faza):**

- W production start/callback Google login ustawiają te same cookies `tt_*` co `POST /auth/login`; poza production ścieżki niedostępne.
- Pierwszy Google login z nowym e-mailem tworzy `User` (`passwordHash` może być `null`); istniejący e-mail → logowanie do tego konta (bez drugiego rekordu).
- Po Google login path w `User.googleRefreshToken` jest zaszyfrowany refresh token (scope Sheets w tym samym consent); konta hasłowe nadal używają `/integrations/sheets/*`.
- UI `/` w production: CTA „Zaloguj z Google” + fallback formularz login/register; non-production bez CTA Google i bez regresji seed/login.

### Krok 15.1 — Endpointy `/auth/google*` (production-only) + cookies

**Status:** `WYKONANY`

**Opis:** `GET /auth/google` (start) + `GET /auth/google/callback`; sukces → `tt_access` / `tt_refresh` jak po loginie hasłem; gate wyłącznie `NODE_ENV=production`. Env: `GOOGLE_LOGIN_REDIRECT_URI` (obok istniejących app secrets). Odniesienie: Faza 2 (`WYKONANY`) — rozszerzenie powierzchni auth, nie przepisanie historii.

**DoD (krok):**

- Production: udany callback ustawia cookies sesji UI; non-production: ścieżki niedostępne / bez regresji login hasłem.

### Krok 15.2 — Persistence: `passwordHash` nullable + upsert/find po e-mailu

**Status:** `WYKONANY`

**Opis:** Model/User: konta Google-only z `passwordHash = null`; Google login z e-mailem w DB loguje istniejące konto (bez drugiego rekordu); register na zajęty e-mail nadal 409. Odniesienie: Faza 12 / Faza 13 (`WYKONANY`) oraz Faza 7 (`WYKONANY`) — rozszerzenie modelu, nie przepisanie historii.

**DoD (krok):**

- Obserwowalne: nowy e-mail Google → nowy User bez hasła; ten sam e-mail → sesja istniejącego User; unikalność e-mail zachowana.

### Krok 15.3 — Conditional Sheets: consent przy Google login vs Connect Sheets

**Status:** `WYKONANY`

**Opis:** Przy Google login (production) scope identity + Sheets → zapis ciphertext do `User.googleRefreshToken` (ten sam SoT co Faza 13). `/integrations/sheets/*` bez regresji dla kont hasłowych. Cookies `tt_*` ≠ token Sheets. Odniesienie: Faza 13 (`WYKONANY`) — drugie źródło zapisu tokena, nie zmiana SoT.

**DoD (krok):**

- Po Google login path credential w DB; konto hasłowe bez Google login nadal łączy Sheets przez Connect; brak mieszania tokena z cookies.

### Krok 15.4 — UI `/` production: CTA Google + fallback formularz

**Status:** `WYKONANY`

**Opis:** Na `/` w production CTA „Zaloguj z Google” obok login e-mail+hasło i register; Google nie jest jedyną opcją. Odniesienie: Faza 7 / Faza 12 (`WYKONANY`) — rozszerzenie ekranu auth, nie przepisanie historii.

**DoD (krok):**

- Production: widoczne CTA Google + formularze; non-production: bez CTA Google.

### Krok 15.5 — Non-production: brak regresji seed / login hasłem

**Status:** `WYKONANY`

**Opis:** Dev/test bez Google login UI i bez zmian ścieżki seed / `POST /auth/login`. Odniesienie: Faza 2 / Faza 7 (`WYKONANY`).

**DoD (krok):**

- Seed i login hasłem w non-production działają jak przed Fazą 15; brak wymogu Google.

---

## Faza 16 — Shell: klikalne logo + menu użytkownika

**Status:** `WYKONANY`

**Opis:** Rozszerzenie UX shella względem **Faza 4** (shell / top bar — `WYKONANY`): klikalne logo (reguła `/home` vs poza) oraz dropdown **menu użytkownika** zamiast osobnych buttonów Wyloguj / Połącz z Sheets w top barze; pozycja **Klucze API** obecna, ale **disabled** (bez modala i bez kontraktu zarządzania kluczami). Toggle motywu pozostaje poza menu. Semantyka Connect Sheets / logout bez zmian. Aby etykieta triggera miała login/e-mail: **`GET /auth/me`** w API (+ cienki BFF) → `{ user: { id, login } }`. Ta faza **nie** przepisuje historii Fazy 4 / 14.5 / 15. Kontrakt: `docs/frontend_ux.md`, `docs/dokumentacja_komunikacji.md`, `docs/auth_security.md`, `SPEC-FRONTEND.md` (F-13, F-17, F-18), `SPEC-KOMUNIKACJA.md`, `SPEC-BEZPIECZENSTWO.md`.

**DoD (faza):**

- `GET /auth/me` (sesja cookie lub Bearer) zwraca `{ user: { id, login } }` bez sekretów; BFF proxy pod UI.
- Logo poza `/home` prowadzi do `/home`; na `/home` widoczne bez nawigacji.
- Top bar bez osobnych buttonów Wyloguj / Połącz z Sheets; dropdown z kolejnością: Klucze API (disabled), Połącz z Sheets, Wyloguj; trigger pokazuje login z `/auth/me`.
- Połącz z Sheets i Wyloguj działają jak wcześniej; toggle motywu poza menu.

### Krok 16.1 — API + BFF: `GET /auth/me`

**Status:** `WYKONANY`

**Opis:** Endpoint Nest `GET /auth/me` (AuthGuard: cookie lub Bearer) → `{ user: { id, login } }` bez haseł/tokenów; lustrzany route BFF dla layoutu / shella. Odniesienie: Faza 2 (`WYKONANY`) — rozszerzenie powierzchni auth odczytem tożsamości, nie przepisanie historii login/logout.

**DoD (krok):**

- Obserwowalne: ważna sesja → `id` + `login`; bez sesji → 401 + envelope; BFF proxy działa dla UI.

### Krok 16.2 — Logo na widokach app (reguła `/home`)

**Status:** `WYKONANY`

**Opis:** Logo brand w slim top barze na widokach zalogowanych: poza `/home` → nawigacja do `/home`; na `/home` widoczne bez nawigacji. Odniesienie: Faza 4 / Krok 4.1 (`WYKONANY`) — rozszerzenie UX brandu w shellu, nie przepisanie historii.

**DoD (krok):**

- Obserwowalne: klik logo poza `/home` → `/home`; na `/home` logo bez nawigacji.

### Krok 16.3 — Trigger + dropdown menu użytkownika

**Status:** `WYKONANY`

**Opis:** Trigger = ikona użytkownika (iconify) + login/e-mail z `/auth/me` + animowana strzałka (otwarty/zamknięty); dropdown z trzema pozycjami. Odniesienie: Faza 4 (`WYKONANY`) — nowy kontener kontrolek użytkownika w top barze.

**DoD (krok):**

- Trigger i dropdown widoczne z loginem; kolejność pozycji: Klucze API, Połącz z Sheets, Wyloguj.

### Krok 16.4 — Przeniesienie Sheets / Wyloguj; Klucze API disabled

**Status:** `WYKONANY`

**Opis:** Usunąć osobne buttony Wyloguj i Połącz z Sheets z top bara; te same akcje w dropdownie bez zmiany semantyki. Pozycja Klucze API widoczna i **disabled** (bez modala). Toggle motywu poza menu. Odniesienie: Faza 4 (`WYKONANY`) — lokalizacja kontrolek, nie zmiana kontraktu auth/Sheets.

**DoD (krok):**

- Top bar bez osobnych buttonów Wyloguj/Sheets; Klucze API nieaktywne; Sheets/logout jak wcześniej; theme poza menu.

---

## Faza 17 — Create projektu: opcjonalne `githubUrl`

**Status:** `WYKONANY`

**Opis:** Domknięcie create katalogu projektów o opcjonalne pole **`githubUrl`** w modalu `/projects` oraz spójność typów / BFF z już istniejącym API i modelem Prisma (`Project.githubUrl`). **Bez** migracji DB, **bez** UI edycji projektu i **bez** wymogu wyświetlania linku na liście. Odniesienie: Faza 6 / Krok 6.1 oraz Faza 4 / Krok 4.3 (`WYKONANY`) — rozszerzenie pól create, nie przepisanie historii. Kontrakt: `docs/dictionary.md`, `docs/frontend_ux.md`, `docs/dokumentacja_komunikacji.md`, `SPEC-PERSISTENCE.md`, `SPEC-FRONTEND.md`, `SPEC-KOMUNIKACJA.md`.

**DoD (faza):**

- Modal create `/projects` ma opcjonalne `githubUrl` (obok opcjonalnego `stack`); puste nie blokuje create; niepuste idzie w `POST`.
- Typy katalogu / BFF Zod lustrzane względem API (opcjonalny URL; bez limitu domeny `github.com`).
- Brak regresji create bez URL oraz create z samym `stack`; brak wymogu migracji schematu.

### Krok 17.1 — UI modal: pole `githubUrl` + submit gdy niepuste

**Status:** `WYKONANY`

**Opis:** W Dialog create `/projects` dodać opcjonalne pole URL repozytorium (`githubUrl`) obok opcjonalnego `stack`. Submit wysyła `githubUrl` tylko gdy niepuste. Rytm Dodaj / Zapisz / toast / close bez zmian. Odniesienie: Faza 6 / Krok 6.1 (`WYKONANY`).

**DoD (krok):**

- Pole widoczne w modalu; puste nie blokuje create; niepuste trafia do body create.

### Krok 17.2 — Typy katalogu / BFF Zod lustrzane względem API

**Status:** `WYKONANY`

**Opis:** Typy frontu i walidacja Zod BFF dla create projektu obejmują opcjonalne `githubUrl` (poprawny URL; bez wymogu domeny) spójnie z Nest DTO / `ProjectView`. Odniesienie: Faza 4 / Krok 4.3 (`WYKONANY`) — rozszerzenie kontraktu create, nie nowy endpoint.

**DoD (krok):**

- BFF/typy przyjmują opcjonalny URL; niepoprawny URL → błąd walidacji; brak limitu `github.com`.

### Krok 17.3 — Brak regresji create bez URL / z samym `stack`

**Status:** `WYKONANY`

**Opis:** Create projektu działa jak dotychczas przy samym `stack`, bez URL oraz z oboma polami opcjonalnymi pustymi (wymagane: nazwa + employer).

**DoD (krok):**

- Scenariusze create bez `githubUrl` i z samym `stack` przechodzą bez regresji rytmu F-8.

---

## Faza 18 — Create projektu: opcjonalny pracodawca + projekt własny (`self`)

**Status:** `WYKONANY`

**Opis:** Rozszerzenie create katalogu projektów o **nieobowiązkowego pracodawcę** (`employerId` nullable) oraz systemowy Employer **`self`** z przełącznikiem „projekt własny” w UI — bez ręcznego CRUD kategorii pod side-projecty. **Bez** nowej semantyki `PATCH` projektu (`self` / null) w tej fazie; **bez** automatycznej migracji historycznych employerów o nazwie „self”. Odniesienie: Faza 6 / Krok 6.1 (`WYKONANY`), Faza 4 / Krok 4.3 (`WYKONANY`) oraz Faza 17 (create `/projects`) — **rozszerzenie** kontraktu create i prezentacji, nie przepisanie historii `WYKONANY` ani treści Fazy 17. Kontrakt: `docs/dictionary.md`, `docs/dokumentacja_koncepcyjna.md`, `docs/dokumentacja_komunikacji.md`, `docs/frontend_ux.md`, `docs/sheets_integracja.md`, `SPEC-PERSISTENCE.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-FRONTEND.md`, `SPEC-SHEETS.md`.

**DoD (faza):**

- Migracja: `Project.employerId` nullable bez utraty / przepisywania istniejących FK; systemowy `self` per `userId` poza CRUD `/employers`.
- `POST /projects` + BFF: opcjonalne `employerId`, flaga `self`; przy `self: true` API wiąże systemowy `self`; brak employerа → `null`.
- UI create: switch „projekt własny”; select z pozycją „bez pracodawcy” na końcu; etykieta **„projekt własny”** we widokach produktu; Sheets spójne z tą etykietą / pustym przy `null`.
- `PATCH /projects` bez nowej semantyki `self` / null w tej fazie.

### Krok 18.1 — Persistence: nullable `employerId` + systemowy `self`

**Status:** `WYKONANY`

**Opis:** Migracja bezpieczna dla produkcji: tylko nullable `Project.employerId` (istniejące wartości bez zmian). Model / serwis: jeden systemowy Employer `self` per `userId` (lazy przy pierwszym create z `self: true`); poza CRUD użytkownika. Odniesienie: Faza 1 / Krok 1.4 (`WYKONANY`) — rozszerzenie modelu, nie przepisanie historii.

**DoD (krok):**

- Schemat pozwala na `employerId = null`; migracja nie backfilluje ani nie kasuje FK; systemowy `self` tworzony przez system, nie przez `/employers`.

### Krok 18.2 — API / BFF create: opcjonalny employer + flaga `self`

**Status:** `WYKONANY`

**Opis:** `POST /projects`: nazwa wymagana; `employerId` opcjonalne; `self` (boolean). Przy `self: true` API resolve / tworzy systemowy `self` i wiąże projekt; zbędny / obcy `employerId` odrzucany lub ignorowany wg SPEC. BFF: cienkie mapowanie switch → `self: true` (bez resolve ID). `PATCH` bez nowej semantyki w tej fazie. Odniesienie: Faza 4 / Krok 4.3 (`WYKONANY`) oraz Faza 17 — rozszerzenie body create.

**DoD (krok):**

- Create ze zwykłym employerem, bez employerа (`null`) oraz z `self: true` działa zgodnie z kontraktem; BFF nie resolve’uje ID `self`.

### Krok 18.3 — UI create: switch, „bez pracodawcy”, etykieta „projekt własny”

**Status:** `WYKONANY`

**Opis:** Modal create `/projects`: switch „projekt własny”; select pracodawcy opcjonalny z pozycją UI „bez pracodawcy” na końcu listy; przy switch = true select ukryty/wyłączony. Prezentacja systemowego `self` → **„projekt własny”** w katalogu, summary, feed, sheets UI itd.; `null` → puste / „—”. Odniesienie: Faza 6 / Krok 6.1 (`WYKONANY`) oraz Faza 17 — rozszerzenie UX create i etykiet.

**DoD (krok):**

- Trzy stany create widoczne w UI; etykieta „projekt własny” spójna we widokach; brak wymogu pracodawcy przy create.

### Krok 18.4 — Sheets: prezentacja nazwy pracodawcy

**Status:** `WYKONANY`

**Opis:** Przy syncu / update wiersza: systemowy `self` → wartość **„projekt własny”**; brak employerа (`null`) → puste / brak nazwy. Odniesienie: Faza 3 (`WYKONANY`) — rozszerzenie mapowania kolumny, nie przepisanie jobów.

**DoD (krok):**

- Wiersz Sheets nie myli `null` z „projekt własny”; systemowy `self` ma stałą etykietę prezentacyjną.

## Faza 19 — Document title widoków `(app)`

**Status:** `WYKONANY`

**Opis:** Ustawienie tytułu zakładki przeglądarki (`metadata.title`) dla sześciu tras po zalogowaniu wg kanonu `docs/frontend_ux.md` / `SPEC-FRONTEND.md` F-19. Szablon `{Widok} = Tracking App`; wyjątek `/home` → `Tracking - Tracking App`. **Bez** zmiany widocznych `<h1>` ani etykiet nav. Odniesienie: Faza 4 (Frontend/UX) oraz Faza 16 (shell) — **rozszerzenie** normy UX, nie przepisanie historii `WYKONANY`. Trasa `/` poza zakresem tej fazy.

**DoD (faza):**

- Tytuły zakładek dla `/home`, `/employers`, `/projects`, `/summary`, `/export`, `/sheets` zgodne z kanonem (w tym wyjątek `/home`).
- `<h1>` paneli i etykiety nawigacji bez wymogu zmian w tej fazie.

### Krok 19.1 — Baza / segment metadata pod tytuły produktowe

**Status:** `WYKONANY`

**Opis:** Ustalenie miejsca ustawiania `metadata` (layout segmentu `(app)` / root title template) tak, by per-page title mógł domykać kanon produktowy. Odniesienie: Faza 4 — rozszerzenie kontraktu UX, nie rewrite layoutu shella.

**DoD (krok):**

- Mechanizm Metadata Next.js pozwala nadpisać tytuł per trasa `(app)` bez kolizji z istniejącym shellem.

### Krok 19.2 — Tytuły per page (wyjątek `/home` + pięć tras PL)

**Status:** `WYKONANY`

**Opis:** Ustawienie `metadata.title` 1:1 z kanonem: `/home` → `Tracking - Tracking App`; `/employers` → `Pracodawcy = Tracking App`; `/projects` → `Projekty = Tracking App`; `/summary` → `Podsumowanie = Tracking App`; `/export` → `Eksport = Tracking App`; `/sheets` → `Arkusze = Tracking App`.

**DoD (krok):**

- Sześć tras ma obserwowalne tytuły zakładki zgodne z F-19; `/` nietknięty tą fazą.

---

## Faza 20 — Motyw w menu użytkownika + wyrównanie dropdown

**Status:** `WYKONANY`

**Opis:** Rozszerzenie UX shella względem **Faza 4 / Krok 4.1** oraz **Faza 16** (`WYKONANY`): przeniesienie zmiany motywu (light/dark) do dropdownu menu użytkownika jako **switch** nad „Klucze API” (etykieta wartości `dark`/`light` pod switchem; bez labela „Motyw”); usunięcie osobnego toggle z top bara; wyrównanie pozycji menu (w tym bloku motywu) do **prawej** krawędzi panelu. Semantyka Klucze API (disabled) / Połącz z Sheets / Wyloguj bez zmian poza lokalizacją i alignmentem. Persystencja motywu bez zmian (`tt-theme` / class `dark` na `html`). Ta faza **nie** przepisuje historii Fazy 4 / 16. Kontrakt: `docs/frontend_ux.md`, `SPEC-FRONTEND.md` (F-5, F-13, F-18).

**DoD (faza):**

- Motyw zmieniany wyłącznie switchem w menu użytkownika; brak osobnego toggle w top barze.
- Kolejność dropdown: switch motywu → Klucze API (disabled) → Połącz z Sheets → Wyloguj; pozycje wyrównane do prawej.
- Semantyka switcha: off = `dark`, on = `light`; tekst wartości pod switchem; persystencja jak dotychczas.
- Brak regresji Klucze API (disabled) / Sheets / Wyloguj.

### Krok 20.1 — Switch motywu w dropdownie (semantyka off/on + etykieta)

**Status:** `WYKONANY`

**Opis:** W menu użytkownika dodać switch (shadcn) nad „Klucze API”: off = `dark`, on = `light`; pod switchem drobny tekst `dark`/`light`; bez labela „Motyw”. Odniesienie: Faza 16 / Krok 16.3–16.4 (`WYKONANY`) — rozszerzenie pozycji dropdown, nie przepisanie historii.

**DoD (krok):**

- Switch w dropdownie przełącza motyw; etykieta wartości widoczna pod switchem; kolejność: switch → Klucze API → Sheets → Wyloguj.

### Krok 20.2 — Usunięcie osobnego toggle motywu z top bara

**Status:** `WYKONANY`

**Opis:** Usunąć osobny toggle / kontrolkę motywu z slim top bara; jedyna ścieżka zmiany motywu = switch w menu (Krok 20.1). Odniesienie: Faza 4 / Krok 4.1 (`WYKONANY`) — lokalizacja kontroli motywu, nie zmiana mechanizmu persystencji.

**DoD (krok):**

- Top bar bez osobnego toggle motywu; motyw działa wyłącznie z menu.

### Krok 20.3 — Wyrównanie pozycji menu do prawej krawędzi panelu

**Status:** `WYKONANY`

**Opis:** Pozycje w dropdownie (w tym blok motywu) wyrównane do prawej krawędzi panelu. Odniesienie: Faza 16 (`WYKONANY`) — doprecyzowanie layoutu menu.

**DoD (krok):**

- Zawartość dropdown wyrównana do prawej; brak regresji triggera / otwierania menu.

### Krok 20.4 — Brak regresji Klucze API / Sheets / Wyloguj

**Status:** `WYKONANY`

**Opis:** Po przeniesieniu motywu: Klucze API nadal disabled; Połącz z Sheets i Wyloguj działają jak wcześniej. Persystencja `tt-theme` / class `dark` bez zmian kontraktu.

**DoD (krok):**

- Klucze API nieaktywne; Sheets/logout jak wcześniej; motyw po przełączeniu persystuje jak dotychczas.

---

## Faza 20.5 — Statystyki dzienne na `/home`

**Status:** `WYKONANY`

**Opis:** Rozszerzenie `/home` względem **Faza 10** (feed SSE — `WYKONANY`, bez przepisywania historii): zwijany blok „Statystyki dzienne” między selectem Projekt/(Task) a listą interwałów, z odczytem gotowego agregatu z nowego modułu API **`statistics`** (`GET /statistics/day`). Semantyka bieżącej doby lokalnej i SSE feedu bez zmian — po zdarzeniu SSE UI ponawia odczyt agregatu przez BFF. Kontrakt po legalizacji docs/SPEC: `docs/dokumentacja_koncepcyjna.md`, `docs/frontend_ux.md`, `docs/dokumentacja_komunikacji.md`, `docs/data_flow.md`, `docs/dictionary.md`, `docs/architektura.md`, `SPEC-KOMUNIKACJA.md` (F-1, F-14), `SPEC-FRONTEND.md` (F-1, F-10).

**DoD (faza):**

- Endpoint dzienny w module `statistics` (`GET /statistics/day`): suma `work` / `pause` + per projekt tylko `work`; auth + izolacja `userId`; agregacja z istniejących interwałów — **bez** migracji DB / nowych tabel.
- BFF: cienkie proxy odczytu dziennego.
- UI `/home`: blok zwijany (domyślnie zwinięty); ukryty przy pustej dobie; refetch po zdarzeniu SSE; **bez** lokalnego sumowania feedu.
- **Bez** trasy `/stats` w tej fazie.

### Krok 20.5.1 — API: moduł `statistics` + `GET /statistics/day`

**Status:** `WYKONANY`

**Opis:** Moduł Nest `statistics` z `GET /statistics/day` — agregat bieżącej doby lokalnej zalogowanego użytkownika (ta sama semantyka doby co feed dnia). Odpowiedź: suma czasu `work`, suma czasu `pause`, lista per projekt (nazwa + suma `work`); bez liczby interwałów. Agregacja z istniejących interwałów w DB. Odniesienie: Faza 10 (`WYKONANY`) — nowy odczyt agregatu, nie przepisanie feedu/SSE.

**DoD (krok):**

- Endpoint chroniony (cookie/Bearer), izolacja per `userId`; odpowiedź zawiera wymagane metryki; brak nowych tabel / migracji.

### Krok 20.5.2 — BFF: cienkie proxy odczytu dziennego

**Status:** `WYKONANY`

**Opis:** Lustrzana ścieżka BFF → `GET /statistics/day` (Zod + proxy; bez reguł domenowych). Odniesienie: istniejący wzorzec BFF (`WYKONANY` we wcześniejszych fazach) — nowa ścieżka odczytu.

**DoD (krok):**

- UI może odczytać agregat przez BFF; BFF nie sumuje ani nie filtruje domenowo.

### Krok 20.5.3 — UI `/home`: zwijany blok + ukrycie pustej doby + refetch po SSE

**Status:** `WYKONANY`

**Opis:** Na `/home` układ: timer → select Projekt/(Task) → blok „Statystyki dzienne” → feed. Blok domyślnie zwinięty (nagłówek + strzałka); treść metryk po rozwinięciu. Ukrycie całego bloku przy braku interwałów bieżącej doby lokalnej. Dane z BFF/`GET /statistics/day`; po zdarzeniu SSE feedu dnia — ponowny odczyt agregatu. Odniesienie: Faza 10 (`WYKONANY`) — rozszerzenie layoutu `/home`, nie przepisanie historii feedu.

**DoD (krok):**

- Blok widoczny tylko przy ≥1 interwale doby; domyślnie zwinięty; metryki z API; refetch po SSE; brak trasy `/stats`.

---

## Faza 20.6 — Ręczne dodawanie / usuwanie interwałów dnia na `/home`

**Status:** `WYKONANY`

**Opis:** Uzupełnienie zapomnianego czasu pracy w bieżącej dobie lokalnej (zamknięty Tracking + jeden zamknięty Interval `work`) oraz usuwanie interwału z feedu „Interwały dobowe” z sync Sheets i odświeżeniem statystyk dnia — **bez** Task w formularzu create (Task = Faza 21). Ta faza **rozszerza** historię `WYKONANY` — **bez** przepisywania: Faza 9 (mutacje Tracking / wiersze Sheets), Faza 10 (feed / SSE), Faza 20.5 (stats). Kolejność przed Fazą 21: bezpieczniejszy zakres przy aktywnym użyciu produktu w ciągu dnia, zanim wejdą Taski. Kontrakt: `docs/` (koncepcja, frontend_ux, komunikacja, data_flow, dictionary, sheets_integracja) oraz `SPEC-KOMUNIKACJA.md`, `SPEC-FRONTEND.md`, `SPEC-PERSISTENCE.md`, `SPEC-SHEETS.md`.

**DoD (faza):**

- Użytkownik dodaje i usuwa wpisy dnia z `/home` (Dodaj + Usuń przy „Interwały dobowe”).
- Sheets i agregat dnia zachowują się jak dla sesji systemowych (`sync-row` / `update-row` / `delete-row`; refetch stats po SSE).
- Aktywna sesja i overlap zakresów są odrzucane; czasy tylko w bieżącej dobie lokalnej (`from`/`to` od klienta); `start < end`; delete **tylko** zamkniętego Interval.
- **Bez** `taskId` / Task w tym zakresie; **bez** add/delete na `/summary` (tam zostaje mutacja poziomu Tracking).

### Krok 20.6.1 — API: create zamkniętej sesji pracy + guardy + sync + day-feed

**Status:** `WYKONANY`

**Opis:** `POST /tracking/manual` — body `projectId` + `startedAt` / `stoppedAt` + **`from` / `to`** (granice doby lokalnej klienta); commit Tracking zatrzymany + jeden zamknięty `work`; guardy: `from < to`, czasy ∈ `[from, to]`, `start < end`, aktywna sesja → 403, overlap → walidacja; **bez** `taskId`; enqueue `sheets.sync-row`; emisja day-feed. Odniesienie: Faza 2 / lifecycle Tracking (`WYKONANY`), Faza 10 (`WYKONANY`) — rozszerzenie, nie przepisanie historii.

**DoD (krok):**

- Create OK zapisuje zamkniętą sesję; 403 przy aktywnej sesji; overlap / `from >= to` / poza oknem doby / `start >= end` odrzucone; po sukcesie job sync + zdarzenie feedu.

### Krok 20.6.2 — API: delete Interval + reguła ostatni / przeliczenie + day-feed

**Status:** `WYKONANY`

**Opis:** `DELETE /intervals/:intervalId` — ownership `userId`; **otwarty** Interval (`endedAt == null`) → odrzucenie walidacyjne; ostatni zamknięty → delete Tracking + `sheets.delete-row`; inaczej przeliczenie `startedAt` / `stoppedAt` / czasu pracy + `sheets.update-row`; brak Sheet → DB OK bez joba; emisja day-feed. Odniesienie: Faza 9 (mutacje wierszy Sheets — `WYKONANY` / istniejący kontrakt jobów) — rozszerzenie triggerów, nie nowe kolejki.

**DoD (krok):**

- Delete ostatniego usuwa Tracking i enqueue delete-row; delete nieostatniego przelicza sesję i enqueue update-row; otwarty / cudzy Interval → odrzucenie; brak Sheet → bez enqueue.

### Krok 20.6.3 — BFF: cienkie proxy + Zod

**Status:** `WYKONANY`

**Opis:** Lustrzane ścieżki BFF dla `POST /tracking/manual` i `DELETE /intervals/:intervalId` (Zod + proxy; body manual z `from`/`to`; **bez** reguł syncu Sheets / domeny overlap poza walidacją kształtu). Odniesienie: istniejący wzorzec BFF (`WYKONANY` we wcześniejszych fazach).

**DoD (krok):**

- UI woła create/delete przez BFF; BFF nie enqueue’uje Sheets i nie egzekwuje reguł sesji poza Zod.

### Krok 20.6.4 — UI `/home`: modal Dodaj

**Status:** `WYKONANY`

**Opis:** W bloku „Interwały dobowe”: button Dodaj → Dialog; select projekt (must); data dnia lokalnego informacyjna, nieedytowalna; timepickery start/end; podgląd czasu; walidacja `start < end` + kompletność godzin; toast + rytm zamknięcia jak katalog; **bez** Task. Odniesienie: Faza 10 / 20.5 (`WYKONANY`) — rozszerzenie UX feedu, nie przepisanie layoutu stats.

**DoD (krok):**

- Modal blokuje niepoprawne godziny; sukces → toast → close; błąd → toast, modal zostaje; brak pola Task.

### Krok 20.6.5 — UI `/home`: Usuń na wierszu + confirm

**Status:** `WYKONANY`

**Opis:** Button Usuń tylko na wierszu **zamkniętego** interwału → modal potwierdzenia (wzorzec `/sheets`); otwarty odcinek bez Usuń (API i tak odrzuca — krok 20.6.2); sukces → toast; lista / stats przez SSE + refetch. Odniesienie: wzorzec delete sheets (`WYKONANY`) + Faza 10 feed.

**DoD (krok):**

- Usuń tylko zamknięty; usunięcie wymaga potwierdzenia; po sukcesie lista i stats odzwierciedlają zmianę bez lokalnego sumowania feedu.

### Krok 20.6.6 — Spójność stats / SSE / brak regresji timer i `/summary`

**Status:** `WYKONANY`

**Opis:** Po create/delete — istniejący refetch `GET /statistics/day` po zdarzeniu feedu; brak regresji lifecycle timer (start/pause/resume/stop) ani mutacji Tracking na `/summary`. Odniesienie: Faza 20.5 (`WYKONANY`) — ten sam kanał odświeżenia agregatu.

**DoD (krok):**

- Stats i feed spójne po ręcznych mutacjach; timer i `/summary` działają jak przed fazą.

---

## Faza 20.7 — Usuń Interval z tabeli `/summary`

**Status:** `WYKONANY`

**Opis:** Powierzchnia UI **Usuń** zamkniętego Interval na `/summary` (modal potwierdzenia, toast, refresh listy `GET /intervals` + refetch bloku „Statystyki” `GET /statistics/summary`) — **reuse** istniejącego `DELETE /intervals/:intervalId` (BFF + Nest z Fazy 20.6); **bez** nowego endpointu; **bez** edit/delete Tracking. **Odniesienie:** Faza 20.6 (`WYKONANY`) — rozszerzenie powierzchni UI / triggera, nie przepisanie API delete Interval ani historii Kroku 20.6.5; Faza 9 (`ODŁOŻONA`) — mutacje Tracking **nie** są częścią 20.7; Faza 22 / kontrakt Statystyk — refetch po delete, bez przepisywania historii bloku. Kontrakt: `docs/` (frontend_ux, koncepcja, dictionary, data_flow, komunikacja) oraz `SPEC-FRONTEND.md`, `SPEC-KOMUNIKACJA.md`.

**DoD (faza):**

- Na `/summary` Usuń widoczny tylko na zamkniętym Interval; otwarty bez Usuń; modal + toast jak `/home` / `/sheets`.
- Po sukcesie: lista i „Statystyki” spójne (refresh + refetch); **bez** lokalnego sumowania tabeli.
- Brak nowego API; brak regresji Usuń na `/home` / timer / Statystyki; Faza 9 nadal `ODŁOŻONA` (treść nietknięta).

### Krok 20.7.1 — UI `/summary`: Usuń + modal (tylko zamknięte)

**Status:** `WYKONANY`

**Opis:** Button Usuń na wierszu zamkniętego Interval w tabeli `/summary` → modal potwierdzenia; otwarty wiersz bez Usuń; wywołanie BFF → `DELETE /intervals/:intervalId`. Odniesienie: Faza 20.6 / Krok 20.6.5 (`WYKONANY`) — ten sam wzorzec UX, inna trasa.

**DoD (krok):**

- Usuń tylko zamknięty; potwierdzenie wymagane; błąd → toast, lista bez cichego blanku.

### Krok 20.7.2 — Po sukcesie: refresh listy + refetch Statystyk

**Status:** `WYKONANY`

**Opis:** Po udanym delete: toast → odświeżenie `GET /intervals` (bieżące filtry/paginacja) + refetch `GET /statistics/summary` dla bloku „Statystyki”. Odniesienie: Faza 22 (`WYKONANY` / kontrakt Statystyk) — ten sam endpoint agregatu; bez zmiany semantyki zakresu.

**DoD (krok):**

- Lista i Statystyki odzwierciedlają usunięcie bez lokalnego sumowania tabeli.

### Krok 20.7.3 — Brak regresji `/home` / timer / Statystyki

**Status:** `WYKONANY`

**Opis:** Smoke: Usuń na „Interwały dobowe”, lifecycle timer, blok „Statystyki” / „Statystyki dzienne” działają jak przed fazą. Odniesienie: Faza 20.6 / Krok 20.6.6 (`WYKONANY`).

**DoD (krok):**

- Brak regresji Usuń na `/home`, timera i obu bloków agregatu.

---

## Faza 20.8 — Zapis nowego wiersza Sheets przez update (ukryta kolumna A)

**Status:** `WYKONANY`

**Opis:** Refaktor adaptera Google: `appendSessionRow` = odczyt końca zajętej listy + `values.update` na jawny zakres wiersza (kolumna A = `Tracking.id` + kolumny prezentacyjne); **zakaz** `spreadsheets.values.append` przy ukrytej kolumnie A. Nazwa portu shared `appendSessionRow`, joby (`sheets.sync-row`) i szablon kolumn **bez** zmian (poza zachowaniem A = id). **Bez** auto-migracji / heal już przesuniętych wierszy; **bez** kolumny Task (Faza 21). **Odniesienie:** Faza 3 (Sheets e2e, `WYKONANY`), Faza 20.6 (wiersze update/delete + ukryte id, zakres dostarczony) — rozszerzenie / korekta HOW zapisu **nowego** wiersza, **nie** przepisanie historii. Kontrakt: `docs/sheets_integracja.md`, `docs/data_flow.md`, `docs/dokumentacja_komunikacji.md`, `docs/testy.md`, `SPEC-SHEETS.md` (F-4a).

**DoD (faza):**

- Norma docs/SPEC obowiązuje; nowy sync nie przesuwa kolumn (UUID w A, nazwa projektu w kolumnie prezentacyjnej).
- Lookup po A działa dla nowych wierszy; brak rename kolejek / portu.
- Unit adaptera: asercja `values.update` + brak `values.append` przy nowym wierszu.
- Faza 21 nietknięta treścią; Faza 3 / 20.6 / 20.7 bez przepisywania `WYKONANY`.

### Krok 20.8.1 — Adapter Google: zapis nowego wiersza przez update na wyliczony indeks

**Status:** `WYKONANY`

**Opis:** W `appendSessionRow` (adapter Google): odczyt końca listy → `values.update` na jawny zakres od kolumny A; **bez** `values.append` przy ukrytej A. Odniesienie: Faza 3 / sync wiersza (`WYKONANY`) — korekta HOW zapisu, nie rename portu.

**DoD (krok):**

- Nowy wiersz ląduje z UUID w A; brak wywołania `append` API przy ukrytej A.

### Krok 20.8.2 — Testy unit adaptera (update + brak append; regresja shifta)

**Status:** `WYKONANY`

**Opis:** Unit / mock `googleapis`: asercja `values.update` na zakres zaczynający się od A oraz brak `values.append` przy zapisie nowego wiersza. Odniesienie: `docs/testy.md`, `SPEC-SHEETS.md` F-4a.

**DoD (krok):**

- Testy padają przy regressji do `append`; przechodzą przy update na wyliczony indeks.

### Krok 20.8.3 — Spójność z `updateSessionRow` / `deleteSessionRow`

**Status:** `WYKONANY`

**Opis:** Lookup po kolumnie A bez zmian; fallback „brak wiersza” (jeśli używany) też bez szkodliwego `append` API — ten sam bezpieczny zapis na jawny zakres. Odniesienie: Faza 20.6 / ukryte id (`WYKONANY` w zakresie dostarczonym).

**DoD (krok):**

- Update/delete po A działają jak przed fazą; ścieżki fallback nie wołają `values.append` przy ukrytej A.

---

## Faza 21 — Task + edycja projektu + kolumna Task w Sheets

**Status:** `WYKONANY`

**Opis:** Rozszerzenie produktu o encję **Task**, opcjonalny wybór taska przy starcie trackingu, dziedziczenie `taskId` przy resume, soft delete tasków z zachowaniem historii intervali w DB, UI **Edytuj** projektu (ten sam Dialog co create) z zarządzaniem taskami na `/projects`, kolumnę **Task (`taskName`)** w wierszu sesji Google Sheets oraz **aktualizację tytułu** Spreadsheet przy zmianie nazwy projektu (Sheet `active`). Ta faza **rozszerza** historię `WYKONANY` — **bez** przepisywania: Faza 2 (CRUD/tracking), Faza 3 (Sheets / `appendSessionRow` / szablon), Faza 4 / Krok 4.3, Faza 6 (modal create), Faza 9 (update **wiersza** sesji — nadal odłożona; **nie** jest wymagana do tytułu arkusza), Faza 18 (`PATCH` / create projektu). Kontrakt: `docs/` (słownik, koncepcja, architektura, data_flow, komunikacja, sheets, frontend_ux) oraz `SPEC-PERSISTENCE.md`, `SPEC-GRANICE.md` (`TaskId`), `SPEC-KOMUNIKACJA.md`, `SPEC-SHEETS.md`, `SPEC-FRONTEND.md`.

**DoD (faza):**

- Model Task + soft delete + opcjonalne `taskId` na Interval; soft delete / delete projektu nie niszczy historii powiązań w DB.
- API/BFF: `POST /tracking/start` z opcjonalnym `taskId`; resume z dziedziczeniem; nested taski w `POST`/`PATCH /projects`; PATCH z pełną semantyką create (w tym `self` / employer); przy zmianie `name` + Sheet `active` → enqueue tytułu Spreadsheet.
- UI `/projects`: Edytuj + taski w modalu (usunięcie = soft delete); `/home`: opcjonalny select aktywnych tasków przy starcie; resume bez UI taska.
- Sheets: szablon + `append`/`update` z kolumną task (nazwa) obok projektu, pracodawcy, start, stop, czasu pracy; brak taska → pusta komórka; soft-deleted → nazwa z DB; tytuł Spreadsheet śledzi nazwę projektu po rename.
- Bez osobnych endpointów CRUD Task; bez automatycznej migracji istniejących Spreadsheet; bez obowiązkowego filtra Task w `/summary` / feed / export; **bez** rewrite kolumny nazwy projektu w już zapisanych wierszach (świadome odłożenie).

### Krok 21.1 — Persistence: Task + soft delete + `taskId` na Interval

**Status:** `WYKONANY`

**Opis:** Model Task (`taskId`, `taskName`, opcjonalne `taskDescription`); Project 1:N Task; Interval opcjonalnie N:1 Task (`taskId` nullable); soft delete (np. `deletedAt`); brand `TaskId`. Delete projektu soft-delete’uje taski; intervale i `taskId` zostają. Odniesienie: Faza 1 / Krok 1.4 oraz Faza 2 (`WYKONANY`) — rozszerzenie modelu, nie przepisanie historii.

**DoD (krok):**

- Schemat egzekwuje F-3d z `SPEC-PERSISTENCE.md`; soft delete nie nulluje `taskId` na intervalach.

### Krok 21.2 — API / BFF: start z `taskId`, resume z dziedziczeniem, nested taski, PATCH pełny

**Status:** `WYKONANY`

**Opis:** `POST /tracking/start`: opcjonalne `taskId` (walidacja: projekt + nie soft-deleted). Resume: dziedziczenie `taskId` z ostatniego zamkniętego `work` sesji. `POST`/`PATCH /projects`: nested `tasks[]`; PATCH z semantyką `self`/employer jak create; usunięcie z listy = soft delete. Odniesienie: Faza 2 (`WYKONANY`), Faza 18 / Krok 18.2 (`WYKONANY`) — rozszerzenie kontraktu, nie nadpisanie historii.

**DoD (krok):**

- Start z/bez taska; resume dziedziczy; PATCH projektu zarządza taskami i `self`; brak osobnych endpointów Task.

### Krok 21.3 — UI `/projects`: Edytuj + taski w modalu

**Status:** `WYKONANY`

**Opis:** Button **Edytuj** → ten sam Dialog co create, prefill; Zapisz → PATCH; Anuluj/×/overlay bez zapisu; rytm toast jak create. Sekcja tasków w create i edit; usunięcie = soft delete w UI. Odniesienie: Faza 6 / Krok 6.1 oraz Faza 18 / Krok 18.3 (`WYKONANY`) — rozszerzenie UX, nie przepisanie historii.

**DoD (krok):**

- Edycja projektu działa w modalu create; taski dodawane/usuwane (soft); bez osobnego ekranu edit.

### Krok 21.4 — UI `/home`: opcjonalny select aktywnych tasków przy starcie

**Status:** `WYKONANY`

**Opis:** Przy starcie — opcjonalny select aktywnych (nie soft-deleted) tasków wybranego projektu; brak wyboru nie blokuje startu. Resume bez UI wyboru taska. Bez obowiązkowej kolumny/filtra Task w feedzie. Odniesienie: Faza 4 (`WYKONANY`) — rozszerzenie panelu trackingu.

**DoD (krok):**

- Select taska widoczny przy starcie gdy projekt ma aktywne taski; resume bez wyboru; start bez taska możliwy.

### Krok 21.5 — Sheets: szablon + append/update z kolumną Task (nazwa)

**Status:** `WYKONANY`

**Opis:** Szablon `createSpreadsheet` i `appendSessionRow` / `updateSessionRow`: kolumny ukryte `Tracking.id`, nazwa projektu, nazwa pracodawcy, **task (`taskName`)**, start, stop, czas pracy. Brak taska → pusta komórka; soft-deleted → nazwa z DB. Bez migracji istniejących Spreadsheet. Odniesienie: Faza 3 oraz Faza 9 (`WYKONANY`) — rozszerzenie mapowania wiersza / szablonu, nie przepisanie jobów. **Uwaga:** `updateSessionRow` nadal należy do Fazy 9 (`ODŁOŻONA`); w feature planie FAZA 2 ten krok może domknąć tylko append/szablon.

**DoD (krok):**

- Nowy arkusz ma nagłówek Task; sync/update zapisuje nazwę taska sesji gdy arkusz podłączony; brak automatycznego backfillu starych arkuszy.

### Krok 21.6 — Sheets: tytuł Spreadsheet przy zmianie nazwy projektu

**Status:** `WYKONANY`

**Opis:** Po `PATCH /projects/:id` ze **zmianą** `name` i Sheet `active` — enqueue `sheets.update-spreadsheet-title` `{ projectId }`; worker przez `SheetsPort.updateSpreadsheetTitle` ustawia tytuł Google = nazwa z DB. Fail-soft (brak credentiala / błąd Google nie cofa PATCH). **Świadome odłożenie:** bez rewrite kolumny nazwy projektu w istniejących wierszach; bez ożywiania Fazy 9. Odniesienie: Faza 3 / create tytułu (`WYKONANY`), Faza 18 / PATCH (`WYKONANY`) — nowy efekt uboczny, nie mutacja Tracking.

**DoD (krok):**

- Rename projektu ze Sheet `active` aktualizuje tytuł Spreadsheet (mock + ścieżka Google); bez Sheet `active` / bez zmiany nazwy → brak joba; wiersze sesji w arkuszu **nie** są przepisywane w tym kroku.

---

## Faza 22 — Statystyki na `/summary`

**Status:** `WYKONANY`

**Opis:** Rozszerzenie powierzchni `statistics` i UX agregatów względem **Faza 20.5** (`WYKONANY` — bez przepisywania historii dziennego bloku na `/home`): zwijany blok **„Statystyki”** na `/summary` (pod filtrami) z odczytem `GET /statistics/summary` (agregat **całej** historii użytkownika, wszystkie projekty; kształt jak day; niezależny od filtrów listy). Kontrakt po legalizacji: `docs/frontend_ux.md`, `docs/dokumentacja_komunikacji.md`, `docs/data_flow.md`, `docs/dictionary.md`, `docs/dokumentacja_koncepcyjna.md`, `docs/architektura.md`, `SPEC-KOMUNIKACJA.md` (F-1, F-15), `SPEC-FRONTEND.md` (F-1, F-4).

**DoD (faza):**

- `GET /statistics/summary` w module `statistics`: suma `work` / `pause` + per projekt tylko `work`; cała historia; auth + izolacja `userId`; bez migracji / nowych tabel; bez regresji `GET /statistics/day`.
- BFF: cienkie proxy odczytu summary.
- UI `/summary`: blok pod filtrami, nagłówek „Statystyki”, hide empty, niezależność od filtrów listy; **bez** lokalnego sumowania tabeli.
- **Bez** trasy `/stats` w tej fazie; brak regresji bloku „Statystyki dzienne” na `/home`.

### Krok 22.1 — API: `GET /statistics/summary`

**Status:** `WYKONANY`

**Opis:** W istniejącym module Nest `statistics` dodać `GET /statistics/summary` — agregat całej historii zalogowanego użytkownika (bez query zakresu). Odpowiedź jak day: suma `work`, suma `pause`, lista per projekt (nazwa + suma `work`); bez liczby interwałów. Odniesienie: Faza 20.5 (`WYKONANY`) — nowy odczyt w tym samym module, nie przepisanie `GET /statistics/day`.

**DoD (krok):**

- Endpoint chroniony (cookie/Bearer), izolacja per `userId`; zakres = cała historia; brak nowych tabel; `day` bez regresji.

### Krok 22.2 — BFF: cienkie proxy odczytu summary

**Status:** `WYKONANY`

**Opis:** Lustrzana ścieżka BFF → `GET /statistics/summary` (Zod + proxy; bez reguł domenowych). Odniesienie: Krok 20.5.2 (`WYKONANY`) — ten sam wzorzec proxy dla nowego odczytu.

**DoD (krok):**

- UI może odczytać agregat summary przez BFF; BFF nie sumuje ani nie filtruje domenowo.

### Krok 22.3 — UI `/summary`: zwijany blok „Statystyki”

**Status:** `WYKONANY`

**Opis:** Na `/summary` układ: filtry → blok „Statystyki” → tabela / paginacja. Blok domyślnie zwinięty (nagłówek + strzałka); etykiety jak dzienne; ukrycie przy pustej historii; dane z BFF/`GET /statistics/summary`; agregat niezależny od filtrów / paginacji listy. Odniesienie: Faza 20.5 / Krok 20.5.3 (`WYKONANY`) — ten sam wzorzec collapse/etykiet na innej trasie; **nie** przepisanie historii `/home`.

**DoD (krok):**

- Blok widoczny przy ≥1 interwale historii; domyślnie zwinięty; metryki z API; bez sumowania tabeli; bez zależności od filtrów; brak trasy `/stats`; brak regresji „Statystyk dziennych”.

---

## Faza 23 — Linia kontekstu pod licznikiem: opcjonalna nazwa taska

**Status:** `WYKONANY`

**Opis:** UI `/home` — w boxie timera, pod cyframi licznika segmentowego, opcjonalny blok nazwy taska w linii kontekstu: bez taska `projekt · status {status}` (lub samo `status {status}`); z wybranym `taskId` w stanie panelu `projekt · task · status {status}` (także gdy select ukryty przy running/paused). **Bez** zmian API / BFF / persistence / Sheets; **bez** feedu, summary, truncate „na zapas”; **bez** zmiany `segmentLabel` nad licznikiem. **Odniesienie:** Faza 21 / Krok 21.4 (`WYKONANY`) — rozszerzenie prezentacji kontekstu przy już istniejącym opcjonalnym selectcie taska; **nie** przepisanie historii Fazy 21 / 21.4. Kontrakt: `docs/frontend_ux.md`, `SPEC-FRONTEND.md` (F-3).

**DoD (faza):**

- Linia pod licznikiem pokazuje opcjonalną nazwę taska wg kontraktu docs/SPEC (z/bez `taskId` w stanie panelu).
- Brak regresji selectu taska przy starcie (21.4) oraz brzmienia statusu / separatora.
- Zero zmian API / BFF / Sheets w tej fazie.

### Krok 23.1 — UI `/home`: opcjonalny blok taska w linii pod licznikiem

**Status:** `WYKONANY`

**Opis:** W panelu trackingu na `/home` rozszerzyć treść linii kontekstu pod licznikiem o nazwę aktywnego taska, gdy w stanie panelu jest wybrany `taskId`; bez taska zachować dotychczasowy układ. Źródło = stan panelu (nie payload sesji). Odniesienie: Faza 21 / Krok 21.4 (`WYKONANY`) — prezentacja, nie nowy wybór taska.

**DoD (krok):**

- Obserwowalne: bez taska / z taskiem (w tym running/paused przy zachowanym `taskId`); separator ` · `; status bez zmiany brzmienia.

---

## Faza 24 — Modal „Zadania” na `/projects` (rozdzielenie od Edytuj)

**Status:** `WYKONANY`

**Opis:** Rozdzielenie dwóch czynności na widoku `/projects`: zadania startowe zostają w modalu **nowego** projektu; zarządzanie zadaniami istniejącego projektu przenosi się do osobnego Dialogu **„Zadania”** (zapis natychmiastowy per wiersz przez istniejący `PATCH /projects/:id` z samym `tasks[]`). Modal **Edytuj** traci sekcję zadań i nie wysyła `tasks` w `PATCH`. **Odniesienie:** Faza 21 („Task + edycja projektu + kolumna Task w Sheets”, `WYKONANY`) — refaktor powierzchni UI zarządzania taskami na `/projects`, **nie** przepisanie historii Fazy 21; Faza 6 („Create katalogu w modalu”, `WYKONANY`) — rytm toast → pauza → auto-zamknięcie pozostaje dla create/Edytuj/usuń, z jawnym wyjątkiem dla modalu „Zadania”. **Bez** nowych endpointów HTTP; **bez** zmian wspólnego komponentu Dialogu (układ przez klasy z zewnątrz). Kontrakt: `docs/frontend_ux.md`, `docs/dokumentacja_komunikacji.md`, `SPEC-FRONTEND.md` (F-8 / F-8a), `SPEC-KOMUNIKACJA.md`, `SPEC-TESTY.md`.

**DoD (faza):**

- Create `/projects`: sekcja zadań startowych z przewijaniem i widoczną stopką; Enter / pusty wiersz wg kontraktu docs/SPEC.
- Modal Edytuj bez sekcji zadań; `PATCH` bez `tasks`.
- Modal „Zadania”: trigger z licznikiem na wierszu listy; zapis per wiersz; modal zostaje otwarty po zapisie; newest-first; soft delete z potwierdzeniem.
- Regresja E2E obejmuje nową powierzchnię oraz brak zadań w Edytuj; smoke CRUD projektu bez regresji.
- Żaden element `WYKONANY` / `OSIĄGNIĘTY` wcześniejszych faz nie został przepisany.

### Krok 24.1 — UI create `/projects`: przewijanie, Enter, pusty wiersz

**Status:** `WYKONANY`

**Opis:** W modalu nowego projektu utrzymać sekcję zadań startowych; lista we własnym obszarze przewijania ze stopką zawsze widoczną; Enter w otwartej sekcji dodaje wiersz i fokus; pusty wiersz przy zapisie odrzucany po cichu. Odniesienie: Faza 21 / Krok 21.3 oraz Faza 6 (`WYKONANY`) — doprecyzowanie UX create, nie przepisanie historii.

**DoD (krok):**

- Create zachowuje nested `tasks[]`; przewijanie + stopka, Enter i pusty wiersz zgodne z docs/SPEC.

### Krok 24.2 — Modal „Zadania” + zapis natychmiastowy

**Status:** `WYKONANY`

**Opis:** Osobny Dialog „Zadania”: zapis per wiersz (`PATCH` z samym `tasks[]`); modal otwarty po zapisie; newest-first; nowy wiersz na górze; przyciski wiersza (Usuń stale / Zapisz przy dirty); edycja nazwy i opisu; usunięcie z potwierdzeniem + soft delete. Modal Edytuj bez sekcji zadań. Odniesienie: Faza 21 / Krok 21.3 (`WYKONANY`) — przeniesienie zarządzania taskami z Edytuj do osobnego Dialogu.

**DoD (krok):**

- Zarządzanie zadaniami istniejącego projektu wyłącznie w „Zadania”; Edytuj bez `tasks` w body.

### Krok 24.3 — Przycisk z licznikiem na wierszu listy

**Status:** `WYKONANY`

**Opis:** Na wierszu listy `/projects` przycisk z licznikiem aktywnych zadań otwiera modal „Zadania”; dane z istniejącej odpowiedzi listy. Odniesienie: Faza 21 (`WYKONANY`) — nowy trigger UI bez nowych endpointów listy.

**DoD (krok):**

- Licznik widoczny i otwiera Dialog; bez osobnej trasy.

### Krok 24.4 — Regresja E2E modalu „Zadania”

**Status:** `WYKONANY`

**Opis:** Playwright: dodanie zadania, zmiana nazwy zapisanego, usunięcie z potwierdzeniem; regresja braku sekcji zadań w Edytuj. Smoke CRUD projektu bez zmian zakresu. Odniesienie: `SPEC-TESTY.md`; Faza 21 (`WYKONANY`) — rozszerzenie pokrycia UI, nie przepisanie smoke CRUD.

**DoD (krok):**

- Scenariusz „Zadania” w suite; brak regresji create/Edytuj metadanych.

---

## Faza 25 — Paginacja listy arkuszy (`/sheets`)

**Status:** `WYKONANY`

**Opis:** Opcjonalna paginacja backendowa istniejącego `GET /sheets` (dual-mode: brak query → pełna tablica; `page`+`pageSize` → `{ items, meta }`) oraz sterowanie nią z UI `/sheets` (select `pageSize` domyślnie 25; wybór strony przy `totalPages > 1`). BFF = cienkie proxy z forwardingiem query. **Bez** nowego endpointu. Semantyka opcjonalności parametrów jest **inna** niż obowiązkowa paginacja `GET /intervals`. **Odniesienie:** Faza 2 / Krok 2.4 (`WYKONANY`) — wzorzec `page`/`pageSize` + meta; Faza 4 / Krok 4.4 (`WYKONANY`) — wzorzec UX selectów na `/summary`; Faza 8 (`WYKONANY`) — powierzchnia `/sheets` list/delete — rozszerzenie, **bez** przepisywania historii. Kontrakt: `docs/dokumentacja_komunikacji.md`, `docs/frontend_ux.md`, `SPEC-KOMUNIKACJA.md` (F-16), `SPEC-FRONTEND.md` (F-12).

**DoD (faza):**

- Bez query API zwraca pełną tablicę; z poprawnymi `page`+`pageSize` — stronę + meta; tylko jeden parametr / niedozwolony `pageSize` → błąd walidacji.
- UI `/sheets` zmienia stronę / `pageSize` z widocznym efektem na liście; zawsze wysyła query; po Usuń refresh z regułą pustej strony (`page > 1` → zejście o 1).
- BFF forwarduje `page`/`pageSize` bez logiki biznesowej; delete `active`/`archived` bez regresji semantyki.
- Żaden element `WYKONANY` / `OSIĄGNIĘTY` wcześniejszych faz nie został przepisany.

### Krok 25.1 — API `GET /sheets` dual-mode

**Status:** `WYKONANY`

**Opis:** Walidacja query `page`/`pageSize`; tryb pełnej listy vs `{ items, meta }`; allowlista `10`/`25`/`50`/`100`; izolacja per `userId`. Odniesienie: Faza 2 / Krok 2.4 (`WYKONANY`) — wzorzec paginacji; Faza 8 / Krok 8.2 (`WYKONANY`) — rozszerzenie `GET /sheets`, nie przepisanie historii.

**DoD (krok):**

- Dual-mode i walidacja zgodne z `SPEC-KOMUNIKACJA.md` F-16 / docs komunikacji.

### Krok 25.2 — BFF forwarding query sheets

**Status:** `WYKONANY`

**Opis:** Lustrzana ścieżka sheets: forward `page`/`pageSize` na `GET /sheets` bez reguł biznesowych paginacji w BFF. Odniesienie: Faza 4 / Krok 4.5 (`WYKONANY`) — cienki BFF.

**DoD (krok):**

- Query dociera do api; BFF bez logiki „biznes” paginacji sheets.

### Krok 25.3 — UI `/sheets`: select `pageSize` + strony

**Status:** `WYKONANY`

**Opis:** Select `pageSize` (domyślnie 25); wybór strony przy wielu stronach (select numeru; prev/next jak `/summary` dozwolone); zawsze query; po Usuń refresh bieżącej strony, przy pustej stronie i `page > 1` → zejście o 1. Odniesienie: Faza 4 / Krok 4.4 (`WYKONANY`) — wzorzec UX; Faza 8 (`WYKONANY`) — rozszerzenie `/sheets`.

**DoD (krok):**

- Kontrolki i refresh po Usuń zgodne z `SPEC-FRONTEND.md` F-12 / `docs/frontend_ux.md`.

### Krok 25.4 — Regresja lista/delete sheets

**Status:** `WYKONANY`

**Opis:** Bez query odpowiedź nadal pełna tablica dla klienta bez parametrów; delete `active`/`archived` bez regresji semantyki. Odniesienie: Faza 8 (`WYKONANY`) — regresja powierzchni list/delete.

**DoD (krok):**

- Tryb bez query i semantyka delete bez regresji względem Fazy 8.

---

## Faza 26 — Klucze API per użytkownik

**Status:** `WYKONANY`

**Opis:** Generowanie i zarządzanie kluczami API przez użytkownika (max 3; hash w DB; `keyName` globalnie unikalny), zastąpienie Bearer z env kluczami użytkownika oraz aktywny modal „Klucze API” w menu. **Odniesienia (bez przepisywania historii `WYKONANY`):** Faza 2 / Krok 2.2 (dual auth cookie + Bearer env) — zastąpienie env key kluczami użytkownika; Faza 16 / 20 (pozycja „Klucze API” disabled w menu) — aktywacja pozycji i modal. Kontrakt: `docs/auth_security.md`, `docs/dokumentacja_komunikacji.md`, `docs/frontend_ux.md`, `docs/dictionary.md`, `docs/brand_types.md`, `docs/data_flow.md`, `SPEC-BEZPIECZENSTWO.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-PERSISTENCE.md`, `SPEC-FRONTEND.md`, `SPEC-GRANICE.md`.

**Poza DoD tej fazy:** opcjonalna ekspozycja Nest przez nginx reverse proxy (klienci Bearer / MCP spoza hosta) — ops / hosting; UI i CRUD kluczy przez BFF **nie** wymagają tego kroku.

**DoD (faza):**

- Model `ApiKeys` + HTTP/BFF `/api-keys` + guard Bearer (lookup hasha → `userId`) + UI modal zgodne z zaktualizowanym docs/SPEC; cookie auth bez regresji.
- Brak API key w env / walidacji konfiguracji startowej; plaintext tylko jednorazowo przy create.
- Żaden element `WYKONANY` / `OSIĄGNIĘTY` wcześniejszych faz nie został przepisany.
- DoD **nie** wymaga zmiany nginx / subdomeny API.

### Krok 26.1 — Model / migracja `ApiKeys`

**Status:** `WYKONANY`

**Opis:** Tabela `ApiKeys`: `keyId` (`ApiKeyId`), `keyName` (unique globalnie), `keyHash`, `userId`, `createdAt`; max 3 rekordy na `userId` egzekwowane w API / domenie; zakaz plaintextu w DB. Odniesienie: Faza 1 persistence (`WYKONANY`) — rozszerzenie modelu, nie przepisanie historii.

**DoD (krok):**

- Schemat i brand `ApiKeyId` zgodne z `SPEC-PERSISTENCE.md` F-11 / `SPEC-GRANICE.md` / `docs/brand_types.md`.

### Krok 26.2 — HTTP + BFF `/api-keys`

**Status:** `WYKONANY`

**Opis:** `GET` / `POST` / `DELETE /api-keys/:keyId` — tylko cookie; create body `{ keyName }` → meta + jednorazowy plaintext; list bez sekretów; BFF = cienkie proxy. Odniesienie: Faza 2 (`WYKONANY`) — rozszerzenie powierzchni HTTP, nie przepisanie historii.

**DoD (krok):**

- Kontrakt zgodny z `SPEC-KOMUNIKACJA.md` F-17 / docs komunikacji; limit 3 i unique `keyName` egzekwowalne.

### Krok 26.3 — Guard Bearer: lookup hasha → `userId`; usunięcie env API key

**Status:** `WYKONANY`

**Opis:** Bearer = plaintext klucza użytkownika; weryfikacja `keyHash` → subject `userId`; usunięcie API key z `.env` i walidacji konfiguracji startowej. Odniesienie: Faza 2 / Krok 2.2 (`WYKONANY`) — zastąpienie mechanizmu env, bez przepisywania historii kroku.

**DoD (krok):**

- Poprawny Bearer użytkownika chroni zasoby; zły → 401; brak env machine key w kontrakcie startowym (`SPEC-BEZPIECZENSTWO.md` F-3).

### Krok 26.4 — Hash kluczy: `PasswordHasher` z osobną polityką

**Status:** `WYKONANY`

**Opis:** Hash sekretu klucza przez `PasswordHasher` (`@nestjs/authentication`) z **osobnymi** parametrami względem haseł UI; polityka haseł auth bez zmian. Odniesienie: Faza 2 auth (`WYKONANY`) — osobna polityka parametrów dla kluczy, nie zmiana F-8 haseł.

**DoD (krok):**

- Hash w DB; plaintext poza create nie wraca; brak logowania sekretów.

### Krok 26.5 — UI: aktywne „Klucze API” + modal

**Status:** `WYKONANY`

**Opis:** Pozycja menu **aktywna** → modal: lista + Usuń; Wygeneruj → formularz nazwy; po create jednorazowy plaintext + Kopiuj; przy limicie 3 — Wygeneruj disabled + komunikat. Odniesienie: Faza 16 / 20 (`WYKONANY`) — aktywacja disabled placeholder, bez przepisywania historii.

**DoD (krok):**

- Flow zgodny z `SPEC-FRONTEND.md` F-18 / `docs/frontend_ux.md`; dane przez BFF cookie.

---

## Faza 27 — `ApiKeys.keyHash` bez polityki scrypt w DB

**Status:** `WYKONANY`

**Opis:** Kolumna `ApiKeys.keyHash` przechowuje wyłącznie materiał weryfikacji (`salt` + digest); parametry polityki scrypt (`ln` / `r` / `p`, `$scrypt$`) pozostają tylko w konfiguracji hashera aplikacji. Bearer / lookup po `keyId` bez regresji. **Refaktor względem:** Faza 26 / Krok 26.4 (`WYKONANY`) — zawężenie formatu persistence `keyHash`, bez przepisywania historii 26.x. Kontrakt: `docs/auth_security.md`, `docs/dictionary.md`, `SPEC-BEZPIECZENSTWO.md` F-3a, `SPEC-PERSISTENCE.md` F-11, `SPEC-TESTY.md` F-2a.

**DoD (faza):**

- Zapis `keyHash` = materiał compact bez parametrów polityki w DB; weryfikacja Bearer nadal O(1) po `keyId` + verify.
- Pokrycie wymogu testowego F-2a (brak `$scrypt$` / `ln=` w persistence po create).
- Żaden element Fazy 26 (`WYKONANY`) nie został przepisany.

### Krok 27.1 — Persist: `keyHash` jako materiał compact

**Status:** `WYKONANY`

**Opis:** Przy create/zapisie klucza `keyHash` = `salt$digest` (lub równoważny materiał bez metadanych polityki); polityka scrypt wyłącznie w konfiguracji `PasswordHasher` dla kluczy. Odniesienie: Faza 26 / Krok 26.4 (`WYKONANY`).

**DoD (krok):**

- Wiersz `ApiKeys` po create nie zawiera w `keyHash` identyfikatorów polityki scrypt; brak nowej kolumny / zmiany typu.

### Krok 27.2 — Verify / regresja Bearer + F-2a

**Status:** `WYKONANY`

**Opis:** Weryfikacja Bearer nadal: lookup po `keyId` + verify hasha; cookie auth bez regresji. Scenariusz testowy zgodny z `SPEC-TESTY.md` F-2a (brak `$scrypt$` / `ln=` w persistence). Odniesienie: Faza 26 / Kroki 26.3–26.4 (`WYKONANY`).

**DoD (krok):**

- Poprawny Bearer chroni zasoby; zły → 401; asercja formatu `keyHash` po create przechodzi wg F-2a.

---

## Faza 28 — ConfigService zamiast ad-hoc `process.env` (api / worker)

**Status:** `WYKONANY`

**Opis:** Po legalizacji w docs/SPEC: odczyt skonfigurowanych zmiennych runtime przez `ConfigService` (po istniejącym `ConfigModule` + walidacji) w uzgodnionym zestawie plików Nest; `QUEUE_DRIVER` w `validateApiEnv` / `.env.example`; OAuth state helpers — wariant A (parametr `jwtSecret`); wyjątek `NODE_ENV` przez `process.env`; shared crypto poza zakresem. **Odniesienie / drift:** Faza 1 / fundament config (`WYKONANY`) — `ConfigModule` jest, ale providerzy nadal czytają ad-hoc `process.env`. Kontrakt: `docs/architektura.md`, `docs/deployment.md`, `SPEC-GRANICE.md` F-14, `SPEC-BEZPIECZENSTWO.md` F-10.

**Poza DoD tej fazy:** feature plan (osobno); `packages/shared` crypto default env; `resolve-owner-refresh-token.ts` / inne pliki poza listą.

**DoD (faza):**

- `QUEUE_DRIVER` w `ApiEnv` + `.env.example`; objęte serwisy/kontrolery i factory Sheets używają ConfigService; oauth-state (login + Sheets) pure z `jwtSecret`; `NODE_ENV` nadal z `process.env`; shared crypto nietknięte.
- Żaden element `WYKONANY` / `OSIĄGNIĘTY` wcześniejszych faz nie został przepisany.

### Krok 28.1 — `ApiEnv` + `.env.example`: `QUEUE_DRIVER`

**Status:** `WYKONANY`

**Opis:** Dopisać `QUEUE_DRIVER` do walidacji api (`validateApiEnv` / `ApiEnv`) oraz do `.env.example` (`memory` vs domyślne pg-boss). Odniesienie: Faza 1 config (`WYKONANY`) — rozszerzenie schematu env, nie przepisanie historii.

**DoD (krok):**

- Walidacja api zna `QUEUE_DRIVER`; przykład w `.env.example` bez sekretów.

### Krok 28.2 — ConfigService w serwisach / kontrolerach api

**Status:** `WYKONANY`

**Opis:** Wstrzyknięcie `ConfigService` i odczyt skonfigurowanych zmiennych w: `auth.service`, `google-login.service`, `sheets-oauth.service`, `sheets-oauth.controller`, `queue.service` — bez ad-hoc `process.env` dla zmiennych z walidacji (poza `NODE_ENV`). Odniesienie: Faza 1 / config (`WYKONANY`) — uzupełnienie odczytu po starcie.

**DoD (krok):**

- Wymienione pliki czytają env przez ConfigService; gate’y `NODE_ENV` mogą zostać na `process.env`.

### Krok 28.3 — OAuth state helpers: wariant A (`jwtSecret`)

**Status:** `WYKONANY`

**Opis:** `google-login-oauth-state.ts` oraz `oauth-state.ts` (Sheets) jako pure functions z parametrem `jwtSecret`; caller przekazuje sekret z ConfigService. Odniesienie: Faza 2 auth / Sheets OAuth (`WYKONANY`) — refaktor źródła sekretu w helperze, bez przepisywania historii faz.

**DoD (krok):**

- Helpery bez `process.env.JWT_SECRET`; unity mogą podawać jawny sekret.

### Krok 28.4 — Worker: `sheets-adapter.factory` + `useFactory` / `inject`

**Status:** `WYKONANY`

**Opis:** Wybór `SHEETS_ADAPTER` w factory z wartości ConfigService; rejestracja przez Nest `useFactory` + `inject` (nie constructor DI w free function). Odniesienie: Faza 1 / Sheets adapter path (`WYKONANY`) — ten sam wybór mock|google, inne źródło konfiguracji.

**DoD (krok):**

- Factory nie czyta ad-hoc `process.env.SHEETS_ADAPTER`; ConfigService wstrzyknięty w `useFactory`.

### Krok 28.5 — Wyjątki zakresu

**Status:** `WYKONANY`

**Opis:** Zachować `process.env.NODE_ENV` w gate’ach; **nie** zmieniać defaultu env w shared crypto; nie rozszerzać listy plików poza uzgodniony zestaw. Odniesienie: świadome wyjątki z docs/SPEC Fazy legalizacji.

**DoD (krok):**

- Review: `NODE_ENV` i shared crypto zgodne z poza-zakresem; brak driftu poza listę plików fazy.

---

## Faza 29 — Bramki sesji UI / anty-pętla redirectów (BFF)

**Status:** `WYKONANY`

**Opis:** Po legalizacji w docs/SPEC: BFF waliduje / odnawia sesję **zanim** uzna użytkownika za zalogowanego i wpuści na `/home` / do `(app)`. Obecność cookie `tt_*` ≠ sesja ważna. Przy martwej sesji / fail refresh BFF czyści `tt_access`, `tt_refresh`, `tt_refresh_bounce`, potem login na `/`. Cele redirect v1: sesja ważna → `/home`, nieważna → `/` (bez zapamiętywania ścieżki). **Odniesienie:** Faza 2 / Krok 2.1 (auth cookies — `WYKONANY`), Faza 4 / Krok 4.5 (BFF — `WYKONANY`), Faza 16 (shell / layout + odczyt tożsamości `/auth/me` — `WYKONANY`) — ta faza **nie** przepisuje ich historii; uzupełnia bramki i clear przy fail. Kontrakt: `docs/auth_security.md`, `docs/frontend_ux.md`, `docs/testy.md`, `SPEC-BEZPIECZENSTWO.md` F-11, `SPEC-FRONTEND.md` F-20, `SPEC-TESTY.md` F-8.

**Poza DoD tej fazy:** feature plan (osobno); zmiana TTL JWT / nazw cookies / kontraktu Nest `/auth/*`; middleware Next jako wymóg; zapamiętywanie `next` poza `/home`.

**DoD (faza):**

- Obserwowalnie brak pętli redirectów przy martwym / nieważnym refresh (`ERR_TOO_MANY_REDIRECTS` nie występuje).
- Happy path: wygasły access + ważny refresh → odnowienie → wejście do `(app)` / `/home`.
- Po fail odnowienia: brak `tt_refresh` pchającego z `/` na `/home`; cookies sesji wyczyszczone; użytkownik na loginie.
- Żaden element `WYKONANY` / `OSIĄGNIĘTY` wcześniejszych faz nie został przepisany.

### Krok 29.1 — BFF: clear + `refresh-redirect` przy samym `tt_refresh`

**Status:** `WYKONANY`

**Opis:** Przy samym `tt_refresh` (lub access 401 + refresh) BFF odnawia sesję (`/api/auth/refresh-redirect` → Nest `/auth/refresh` + `Set-Cookie`); dopiero po sukcesie uznaje sesję za ważną. Przy fail / martwej sesji — clear `tt_access`, `tt_refresh`, `tt_refresh_bounce`. `tt_refresh_bounce` pozostaje one-shot anty-pętli **tylko** wraz z clear — nie zamiast clear. Odniesienie: Faza 2 / 2.1 (`WYKONANY`) — rozszerzenie polityki BFF wokół istniejących cookies, nie przepisanie historii auth API.

**DoD (krok):**

- Sam `tt_refresh` nie otwiera appki bez udanego odnowienia.
- Fail → cookies sesji UI wyczyszczone przed loginem.

### Krok 29.2 — Gate `/` i `(app)` zgodnie z docs/SPEC

**Status:** `WYKONANY`

**Opis:** `page.tsx` (`/`) i layout `(app)` dzielą tę samą definicję sesji ważnej / martwej: brak cookies → login; me OK → `/home` / shell; sam refresh → odnowienie, po sukcesie `/home`; fail → clear → `/`. Cele: ważne → `/home`, nieważne → `/`. Zakaz pętli `/` ↔ `(app)` ↔ refresh. Odniesienie: Faza 4 / 4.5 i Faza 16 (`WYKONANY`) — uzupełnienie bramek layoutu, nie przepisanie shella / menu.

**DoD (krok):**

- Gate `/` i `(app)` zachowują się wg tabeli w `docs/frontend_ux.md` / `SPEC-FRONTEND.md` F-20.
- Brak auto-`/home` na samym `has(tt_refresh)`.

### Krok 29.3 — Regresja testowa anty-pętli

**Status:** `WYKONANY`

**Opis:** Scenariusze wg `SPEC-TESTY.md` F-8 / `docs/testy.md`: (1) nieważny refresh / martwa sesja → login bez pętli + cookies wyczyszczone; (2) wygasły access + ważny refresh → wejście bez pętli. Warstwa: E2E Playwright i/lub test BFF/layout.

**DoD (krok):**

- Oba scenariusze mają pokrycie testowe lub jawny smoke w zakresie fazy; asercje obejmują clear i brak łańcucha redirectów.

---

## Faza 30 — Pływający box interwału (poza `/home`)

**Status:** `WYKONANY`

**Opis:** Powierzchnia UI **pływającego boxa interwału** na trasach `(app)` poza `/home`: info o segmencie + sterowanie trackingiem (Start / Pause / Resume / Stop + selecty), bez nowych endpointów i bez zmiany lifecycle. **Brak** boxa na `/` i `/home` (na `/home` zostaje timer-first). **Odniesienie:** Faza 4 / Krok 4.2 (`WYKONANY`) — rozszerzenie powierzchni trackingu poza `/home`, **bez** przepisywania historii panelu `/home`; Faza 16 (shell — `WYKONANY`) — box w shellu / layoutcie app, nie przepisanie top baru. Kontrakt: `docs/frontend_ux.md`, `docs/dokumentacja_koncepcyjna.md`, `docs/dictionary.md`, `SPEC-FRONTEND.md` (F-21).

**Poza DoD tej fazy:** feature plan (osobno); nowe endpointy API; feed dnia / Statystyki dzienne / Dodaj–Usuń interwału w boxie; trwała pamięć poza `sessionStorage`.

**DoD (faza):**

- Box widoczny na trasach `(app)` poza `/home`; **brak** na `/` i `/home`.
- Stany otwarty / zminimalizowany + toggle; timer = czas bieżącego segmentu; sterowanie i `disabled` 1:1 z `/home`.
- Pamięć expand/collapse w `sessionStorage`; default: desktop otwarty, mobile zminimalizowany (breakpoint shell / DS v1).
- Brak wymogu nowego API w DoD; Faza 4 / 16 nietknięte treścią `WYKONANY`.

### Krok 30.1 — Shell / montaż boxa (widoczność tras)

**Status:** `WYKONANY`

**Opis:** Zamontować box w shellu / layoutcie `(app)` tak, by był widoczny poza `/home` i niewidoczny na `/home` oraz poza appą (`/`). Odniesienie: Faza 16 (`WYKONANY`) — montaż w shellu, nie przepisanie top baru.

**DoD (krok):**

- Obserwowalnie: box na np. `/projects` / `/summary`; brak na `/home` i `/`.

### Krok 30.2 — UI: stany otwarty / zminimalizowany + `sessionStorage`

**Status:** `WYKONANY`

**Opis:** Dwa stany UI; treść informacyjna wg docs (otwarty: projekt, opcjonalny task, typ, czas segmentu; zminimalizowany: projekt, typ, czas); pamięć w `sessionStorage`; defaulty desktop/mobile przy pierwszym wejściu. Odniesienie: `SPEC-FRONTEND.md` F-21 / `docs/frontend_ux.md`.

**DoD (krok):**

- Toggle minimize/expand działa; po odświeżeniu w tej samej sesji przeglądarki stan UI wraca z `sessionStorage`; bez zapisu — default wg breakpointu.

### Krok 30.3 — Sterowanie 1:1 z `/home`

**Status:** `WYKONANY`

**Opis:** Selecty Projekt/(Task) + Start / Pause / Resume / Stop; w zminimalizowanym wszystkie buttony widoczne z `disabled` jak na `/home`; selecty mogą stać obok siebie. Te same komendy BFF → API co panel `/home`. Odniesienie: Faza 4 / Krok 4.2 (`WYKONANY`) — ta sama semantyka, inna powierzchnia.

**DoD (krok):**

- Idle → Start z innych widoków działa; pause/resume/stop i disabled zgodne z `/home`; brak nowych endpointów.

### Krok 30.4 — DoD obserwowalne / regresja

**Status:** `WYKONANY`

**Opis:** Smoke: brak boxa na `/` i `/home`; obecność poza; timer segmentowy; persistence UI w sesji przeglądarki; brak regresji panelu `/home`.

**DoD (krok):**

- Kryteria DoD fazy spełnione obserwowalnie; panel `/home` bez regresji.

---

## Faza 31 — Design system + shell (rail, PageHead, menu) pod mockup 1

**Status:** `WYKONANY`

**Opis:** Redesign względem **Fazy 4** / **Fazy 16** (`WYKONANY`) — nowe tokeny (teal, Space Grotesk / Inter, niski radius) i **rail** boczny zamiast kanonu slim top bara; wspólny **PageHead**; menu użytkownika w railu. **Bez** przepisywania treści faz WYKONANY. Referencja: `mockups/1/`, `docs/frontend_ux.md`, `SPEC-FRONTEND.md` (F-6, F-3a, F-13, F-17, F-18).

**DoD (faza):**

- Tokeny / theme zgodne z DS mockupu 1; terracotta / Sora nie obowiązują jako accent / display.
- App shell = rail (otwarty/zwinięty) + PageHead na trasach produktowych; nawigacja sześciu widoków bez regresji.
- Fazy 4 / 16 / 30 nietknięte treścią `WYKONANY`.

### Krok 31.1 — Tokeny / theme mockup 1

**Status:** `WYKONANY`

**Opis:** Wdrożyć CSS variables / Tailwind mapowanie na tokeny z `docs/frontend_ux.md` (accent teal light/dark, fonty Space Grotesk + Inter, niski radius).

**DoD (krok):**

- Primary / tła / typografia obserwowalnie zgodne z tabelą DS; brak terracotta jako obowiązującego accentu.

### Krok 31.2 — App shell: rail + brand

**Status:** `WYKONANY`

**Opis:** Zamienić kanon slim top bara na rail boczny (stany otwarty/zwinięty, pamięć `localStorage`); brand F-17 w railu; nav do sześciu tras.

**DoD (krok):**

- Rail działa desktop/mobile (scrim); nawigacja między trasami bez regresji.

### Krok 31.3 — PageHead wspólny + menu w railu

**Status:** `WYKONANY`

**Opis:** Wspólny PageHead (tytuł / lead / readouty); przenieść menu użytkownika (F-18) do raila — semantyka switch / Klucze API / Połącz z Sheets / Wyloguj bez zmian kontraktu.

**DoD (krok):**

- PageHead na kluczowych trasach; menu w railu; motyw wyłącznie w menu.

### Krok 31.4 — Regresja nawigacji / shell

**Status:** `WYKONANY`

**Opis:** Smoke nawigacji, bramek sesji, pływającego boxa (Faza 30 — semantyka bez zmian).

**DoD (krok):**

- Brak regresji F-20 / F-21; Fazy 4/16/30 nietknięte treścią.

---

## Faza 32 — `/home`: Ribbon, spine, connected controls, stats chart

**Status:** `WYKONANY`

**Opis:** Rozszerzenie UX `/home` względem **Fazy 10** / **22** / **23** (`WYKONANY`) — Ribbon (oś doby), spine w feedzie, connected timer controls, bar chart w statystykach. Spójność z pływającym boxem (**Faza 30**, `WYKONANY`) bez zmiany semantyki boxa. Kontrakt: `docs/frontend_ux.md`, `SPEC-FRONTEND.md` (F-3, F-10).

**DoD (faza):**

- `/home` ma PageHead + connected controls + Ribbon + spine + bar chart w „Statystykach dziennych”.
- Semantyka Fazy 30 (box) bez zmian; Fazy 10/22/23 nietknięte treścią `WYKONANY`.

### Krok 32.1 — Connected controls + PageHead `/home`

**Status:** `WYKONANY`

**Opis:** Listwa Start/Pause/Resume/Stop; readouty PageHead z `GET /statistics/day`.

**DoD (krok):**

- Controls jako jedna listwa; readouty z DB/API bez Google.

### Krok 32.2 — Ribbon (oś doby)

**Status:** `WYKONANY`

**Opis:** Sekcja „Przebieg dnia” z Ribbon — odcinki dnia na wspólnej skali godzinowej.

**DoD (krok):**

- Ribbon renderuje odcinki z danych dnia; bez live Google.

### Krok 32.3 — Spine feed + bar chart stats

**Status:** `WYKONANY`

**Opis:** „Interwały dobowe” w układzie spine; „Statystyki dzienne” z bar chart per projekt (work).

**DoD (krok):**

- Spine + bar chart obserwowalne; SSE / refetch bez regresji; Dodaj/Usuń bez regresji.

### Krok 32.4 — Spójność z boxem (Faza 30)

**Status:** `WYKONANY`

**Opis:** Wizualne dopasowanie boxa do DS; semantyka F-21 bez unieważnienia.

**DoD (krok):**

- Box poza `/home` działa 1:1; brak boxa na `/home`.

---

## Faza 33 — Katalog: `Employer.note` + prezentacja stack/GitHub (+ API/BFF)

**Status:** `WYKONANY`

**Opis:** Migracja opcjonalnego `Employer.note` (nullable; bez wymaganego backfillu); kontrakt API/BFF create/update/list; UI `/employers` (lista + dialog); prezentacja `stack` / GitHub na liście `/projects` zgodnie z docs/SPEC. Kontrakt: `docs/dictionary.md`, `docs/frontend_ux.md`, `SPEC-PERSISTENCE.md` (F-3c′), `SPEC-KOMUNIKACJA.md`, `SPEC-FRONTEND.md` (F-8).

**DoD (faza):**

- `note` opcjonalne end-to-end (DB → API → BFF → FE); brak wartości ≠ błąd.
- Lista `/projects` pokazuje stack / ikonę GitHub gdy obecne.

### Krok 33.1 — Migracja + model `note`

**Status:** `WYKONANY`

**Opis:** Nullable `note` na Employer; migracja bezpieczna.

**DoD (krok):**

- Schema + migracja; brak wymaganego backfillu.

### Krok 33.2 — API / BFF employers `note`

**Status:** `WYKONANY`

**Opis:** Body/view create/update/list z opcjonalnym `note`; BFF cienkie proxy.

**DoD (krok):**

- Kontrakt HTTP pokrywa `note`; BFF bez logiki domenowej.

### Krok 33.3 — UI `/employers` + lista `/projects`

**Status:** `WYKONANY`

**Opis:** Pole notatki w dialogu; prezentacja na liście employers; meta wiersza projektów ze stack/GitHub.

**DoD (krok):**

- Obserwowalne zgodnie z mockupem 1 / docs; brak regresji CRUD.

---

## Faza 34 — `/summary` UX + `/sheets` tabela, meta DB, empty Google

**Status:** `WYKONANY`

**Opis:** UX summary („Wyczyść filtry”, „Skocz do strony”); `/sheets` kolumny + „Wiersze” (`active` = count `isSynced`, `archived` = „—”); `meta.totalActive`; `hasSheetsCredential` w `/auth/me` + empty states; toast `sheets_oauth`. Odniesienie do **Fazy 25** / **8** (`WYKONANY`) — nowy zakres, nie edycja starych kroków. Kontrakt: `docs/frontend_ux.md`, `docs/sheets_integracja.md`, `docs/dokumentacja_komunikacji.md`, `docs/auth_security.md`, `SPEC-FRONTEND.md` (F-4, F-12), `SPEC-KOMUNIKACJA.md` (F-1, F-16), `SPEC-BEZPIECZENSTWO.md`, `SPEC-PERSISTENCE.md` (F-7a).

**DoD (faza):**

- Summary ma UX filtrów/paginacji z mockupu 1.
- `/sheets`: PageHead Aktywne/Wszystkie; tabela z „Wiersze”; empty bez credentiala vs pusta lista; bez live Google przy liście.
- Fazy 8 / 25 nietknięte treścią `WYKONANY`.

### Krok 34.1 — `/summary`: Wyczyść filtry + Skocz do strony

**Status:** `WYKONANY`

**Opis:** Akcje UX zgodne z `SPEC-FRONTEND.md` F-4 / mockupem 1.

**DoD (krok):**

- Reset filtrów i skok strony obserwowalne; brak regresji Usuń / Statystyki.

### Krok 34.2 — API: `totalActive`, synced count, `hasSheetsCredential`

**Status:** `WYKONANY`

**Opis:** Rozszerzyć `GET /sheets` (meta + pole wierszy) oraz `GET /auth/me` (`hasSheetsCredential`); BFF forward; bez ekspozycji sekretów.

**DoD (krok):**

- Kontrakt spełnia SPEC; archived → null/pominięcie licznika; brak Google przy GET list.

### Krok 34.3 — UI `/sheets`: tabela + empty states + toast OAuth

**Status:** `WYKONANY`

**Opis:** Tabela Arkusz/Projekt/Status/Wiersze/Utworzony; empty wg credentiala; CTA „Połącz z Sheets”; toast `?sheets_oauth=`.

**DoD (krok):**

- Empty bez pustej tabeli; Wiersze archived = „—”; paginacja bez regresji Fazy 25.

### Krok 34.4 — Regresja sheets / auth-me

**Status:** `WYKONANY`

**Opis:** Smoke delete `active`/`archived`; menu Połącz z Sheets; brak sekretów w `/auth/me`.

**DoD (krok):**

- DoD fazy spełnione; Fazy 8/25 nietknięte treścią.

---

## Faza 35 — Ribbon: szczegóły odcinka + Task w feedzie / manual

**Status:** `WYKONANY`

**Opis:** Rozszerzenie względem **Fazy 32** (Ribbon — `WYKONANY`), **Fazy 21** (Task — `WYKONANY`), **Fazy 10** (day-feed — `WYKONANY`) oraz **Fazy 20.6** (manual bez Task — `WYKONANY`): klikalne odcinki taśmy na `/home` → Dialog szczegółów (Projekt, Pracodawca, Task, Stan); legenda z hintem; ekspozycja opcjonalnego `taskId`/`taskName` w day-feed / `GET /intervals` / SSE upsert; opcjonalne `taskId` w `POST /tracking/manual` + select Task w Dialogu „Dodaj”. **Bez** nowego endpointu „details”. Historia faz źródłowych **nietknięta**. Kontrakt: `docs/frontend_ux.md`, `docs/dokumentacja_komunikacji.md`, `docs/data_flow.md`, `docs/dictionary.md`, `SPEC-FRONTEND.md` (F-10), `SPEC-KOMUNIKACJA.md` (F-1, F-11, F-12).

**DoD (faza):**

- Klik odcinka Ribbon otwiera Dialog zgodny z mockupem 1 (w tym Task gdy znany; „—” gdy brak).
- Feed / lista / SSE niosą opcjonalne `taskId`/`taskName`; manual przyjmuje opcjonalne `taskId`; UI Dodaj ma opcjonalny select Task.
- Brak osobnego HTTP „details”; Fazy 32 / 21 / 10 / 20.6 nietknięte treścią `WYKONANY`.

### Krok 35.1 — Shared + API: Task w day-feed / intervals / manual

**Status:** `WYKONANY`

**Opis:** `DayFeedInterval` + upsert SSE oraz pozycje `GET /intervals`: opcjonalne `taskId`/`taskName`; `POST /tracking/manual` z opcjonalnym `taskId` (walidacja jak `start`); BFF Zod + proxy; bez endpointu details.

**DoD (krok):**

- Kontrakt I/O zgodny ze SPEC-KOMUNIKACJA; brak regresji guardów manual (sesja / overlap / okno doby).

### Krok 35.2 — Frontend: Ribbon click + Dialog + Dodaj z Taskiem

**Status:** `WYKONANY`

**Opis:** Odcinki Ribbon jako kontrolki klikalne; Dialog szczegółów; hint w legendzie; Dialog Dodaj — opcjonalny select Task (aktywne taski projektu).

**DoD (krok):**

- Obserwowalne zgodnie z `SPEC-FRONTEND.md` F-10 / mockupem 1; dane dialogu z feedu + panelu trackingu.

---

## MILESTONE — UI zgodne z mockupem 1 (zalegalizowany DS + brakujące powierzchnie)

**Status:** `OSIĄGNIĘTY`

**Opis:** Bramka po Fazach 31–34. DS mockupu 1 + rail/PageHead + powierzchnie `/home` / katalog / summary / sheets z decyzji legalizacji — wdrożone.

---

## MILESTONE — Ribbon: szczegóły odcinka + Task w feedzie / manual

**Status:** `OSIĄGNIĘTY`

**Opis:** Bramka po **Fazie 35** (`WYKONANY`). Odniesienie do milestone’u **UI zgodne z mockupem 1** (`OSIĄGNIĘTY`, Fazy 31–34) — nowy zakres (klikalne odcinki Ribbon → Dialog; `taskId`/`taskName` w feedzie/liście; opcjonalny Task w manual / Dodaj), bez przepisywania historii milestone’u 31–34.

---

## Faza 36 — i18n frontendu (PL / EN, next-intl)

**Status:** `WYKONANY`

**Opis:** Rozszerzenie względem **Fazy 31** (menu użytkownika / rail — `WYKONANY`): switcher języka w dropdownie (kolejność: motyw → język → Klucze API → Sheets → Wyloguj), bez przepisywania kroków 31.x. Dwujęzyczny chrome UI (`pl` / `en`) z `next-intl`, katalogiem `apps/frontend/locale`, routingiem `as-needed`, preferencją przeglądarki + fallback `en`, cookie (bez pola języka w profilu API). Milestone mockup 1 (`OSIĄGNIĘTY`) — **bez zmian**. Kontrakt: `docs/frontend_ux.md`, `docs/architektura_katalogi_pliki.md`, `docs/dictionary.md`, `docs/dokumentacja_koncepcyjna.md`, `SPEC-FRONTEND.md` (F-22 / F-18), `SPEC-GRANICE.md`.

**DoD (faza):**

- `pl` bez prefixu URL; `en` z `/en`; switcher w menu działa (cookie).
- Copy UI + login w `pl.json` / `en.json`; treść użytkownika nietłumaczona.
- Znane envelope `code` mapowane na klucze i18n; Faza 31 / milestone mockup 1 nietknięte treścią `WYKONANY` / `OSIĄGNIĘTY`.

### Krok 36.1 — Katalog locale + wiring next-intl

**Status:** `WYKONANY`

**Opis:** `apps/frontend/locale` + `next-intl`: routing `as-needed`, preferencja przeglądarki, fallback `en`, cookie.

**DoD (krok):**

- Locale `pl`/`en` działa wg SPEC-FRONTEND F-22; brak pola języka w profilu API.

### Krok 36.2 — Migracja copy UI do katalogu

**Status:** `WYKONANY`

**Opis:** Migracja tekstów aplikacji (chrome, etykiety, toasty UI, login `/`, `metadata.title`) do `pl.json` / `en.json` — **bez** treści użytkownika.

**DoD (krok):**

- Po migracji brak hardcodu copy UI poza katalogiem; treść użytkownika nietłumaczona.

### Krok 36.3 — Switcher języka w menu użytkownika

**Status:** `WYKONANY`

**Opis:** Switcher w dropdownie menu użytkownika (kolejność jak w kontrakcie). Odniesienie do **Fazy 31** (`WYKONANY`) — rozszerzenie menu, bez przepisywania 31.x.

**DoD (krok):**

- Obserwowalne: zmiana języka przez menu + cookie; kolejność motyw → język → Klucze API → Sheets → Wyloguj.

### Krok 36.4 — Mapowanie envelope `code` → i18n

**Status:** `WYKONANY`

**Opis:** Znane `code` z envelope API mapowane na klucze i18n po stronie UI; surowy message API poza kanonem tłumaczenia.

**DoD (krok):**

- Typowe błędy/sukcesy z znanym `code` pokazują tekst z katalogu, nie surowy message API jako SoT.

---

## Faza 37 — `/home` UX: Łącznie, paski work/pause, paginacja; mobile Usuń na `/summary`

**Status:** `WYKONANY`

**Opis:** Rozszerzenie powierzchni `/home` (Statystyki dzienne + Interwały dobowe) oraz alignmentu mobilnego Usuń na `/summary` — bez przepisywania Faz **20.5** / **20.7** / **32** / **34** / **36** (`WYKONANY` / istniejące kroki). API: rozszerzenie `GET /statistics/day` + typów `DayStatistics*` o `pauseDurationMs` per projekt i uporządkowane segmenty (typ + ms) — baza = kontrakt statistics z Fazy **20.5**. UI `/home`: metryka **„Łącznie”**; paski projektów jak Ribbon (13px; łącznie na końcu; praca/przerwy pod pracodawcą); paginacja client-side Interwałów (10); listwa do lewej i metryki 2×2 na `&lt; md` — odniesienie do Faz **32** / **20.5** oraz katalogu i18n z Fazy **36**. UI `/summary` mobile: Usuń do prawej — odniesienie do powierzchni summary (Fazy **20.7** / **34**). **Bez** parity pasków summary vs home; **bez** zmian API feedu / `GET /statistics/summary`. Kontrakt: `docs/frontend_ux.md`, `docs/dictionary.md`, `docs/data_flow.md` (6a′), `docs/dokumentacja_komunikacji.md`, `SPEC-FRONTEND.md` (F-4 / F-6a / F-10 / F-22), `SPEC-KOMUNIKACJA.md` (F-14 / F-15).

**DoD (faza):**

- Day zwraca pause + segmenty per projekt; UI `/home` czyta agregat (nie sumuje feedu).
- Statystyki dzienne: Łącznie → Czas pracy → Przerwy → Udział przerw; paski 13px wg kontraktu; Interwały: paginacja 10 + clamp strony.
- Mobile `&lt; md`: listwa do lewej + metryki 2×2 na `/home`; Usuń do prawej na `/summary`.
- Nowe etykiety w katalogu PL/EN; summary bars bez cichej parity z home.
- Żadnego nadpisania treści kroków `WYKONANY` z Faz 20.5 / 32 / 34 / 36.

### Krok 37.1 — API / shared: rozszerzenie `GET /statistics/day`

**Status:** `WYKONANY`

**Opis:** Rozszerzenie odpowiedzi day i typów `DayStatistics*` o sumę `pause` per projekt oraz uporządkowane segmenty (typ `work`\|`pause` + ms). Odniesienie do **Fazy 20.5** (`WYKONANY`) jako bazy kontraktu statistics — **bez** przepisywania kroków 20.5.x. `GET /statistics/summary` bez tych samych segmentów w tej fazie.

**DoD (krok):**

- Kontrakt day zgodny z `data_flow` 6a′ / `SPEC-KOMUNIKACJA` F-14; BFF cienkie proxy; F-15 bez cichego rozszerzenia.

### Krok 37.2 — UI `/home`: Łącznie, paski, paginacja, alignment mobile

**Status:** `WYKONANY`

**Opis:** Statystyki dzienne (Łącznie; paski 13px work+pause; łącznie na końcu; praca/przerwy pod pracodawcą; metryki 2×2 na `&lt; md`); Interwały dobowe — paginacja client-side 10 + clamp; listwa sterowania do lewej na `&lt; md`. Odniesienie do Faz **32** / **20.5** (`WYKONANY`) oraz założenie katalogu i18n z Fazy **36** — bez przepisywania ich kroków.

**DoD (krok):**

- Obserwowalne wg `SPEC-FRONTEND` F-10 / F-6a / F-22; UI nie buduje sum/segmentów z feedu.

### Krok 37.3 — UI `/summary` mobile: Usuń do prawej

**Status:** `WYKONANY`

**Opis:** Viewport `&lt; md`: buttony Usuń w wierszach tabeli wyrównane do prawej; desktop bez zmian. Odniesienie do powierzchni summary (Fazy **20.7** / **34**) — bez przepisywania `WYKONANY`; bez zmiany wzorca paska „Statystyki” na summary.

**DoD (krok):**

- Alignment Usuń zgodny z `SPEC-FRONTEND` F-4 / F-6a; drift pasków summary vs home pozostaje jawny.

---

## MILESTONE — `/home` UX: Łącznie, paski work/pause, paginacja (+ mobile Usuń `/summary`)

**Status:** `OSIĄGNIĘTY`

**Opis:** Bramka po **Fazie 37** (`WYKONANY`). Domknięcie powierzchni UX `/home` (Łącznie, paski, paginacja Interwałów, alignment mobile) oraz Usuń do prawej na `/summary` mobile — bez parity pasków summary.

---

## Faza 38 — `/summary`: filter-aware Statystyki + wyróżniki wierszy

**Status:** `WYKONANY`

**Opis:** Rozszerzenie względem **Fazy 22** (`WYKONANY` — bazowy endpoint i blok „Statystyki”), **Fazy 20.7** (`WYKONANY` — refetch po Usuń) oraz **Fazy 34** / kroku **4.4** (`WYKONANY` — filtry/paginacja) — **bez** przepisywania treści tych faz. API + BFF: opcjonalne query filtrów treściowych (`projectId`, `employerId`, `type`, `from`, `to`) na `GET /statistics/summary`; brak filtrów = pełna historia zamkniętych; `page`/`pageSize` bez wpływu. UI `/summary`: blok „Statystyki” pod filtrami treściowymi; refetch przy zmianie filtrów oraz po Usuń; separatory okresów (miesiąc / tydzień ISO + etykieta; zawsze ON) oraz gradient tła wiersza L→P per projekt (OFF przy filtrze `projectId`). **Bez** sticky nagłówków okresów; **bez** parity pasków z `/home`; **bez** zmian kształtu odpowiedzi o segmenty day. Kontrakt: `docs/frontend_ux.md`, `docs/data_flow.md` (6a″), `docs/dokumentacja_komunikacji.md`, `docs/dictionary.md`, `SPEC-KOMUNIKACJA.md` (F-15), `SPEC-FRONTEND.md` (F-4).

**DoD (faza):**

- Summary przyjmuje te same filtry treściowe co lista; bez filtrów = pełna historia; paginacja bez wpływu na agregat.
- UI nie sumuje tabeli; stats refetch przy filtrach treściowych i po Usuń.
- Separatory okresów zawsze ON; gradient OFF przy aktywnym `projectId`.
- Historia `WYKONANY` Faz 22 / 20.7 / 34 / 4.4 nietknięta.

### Krok 38.1 — API / BFF: query filtrów na `GET /statistics/summary`

**Status:** `WYKONANY`

**Opis:** Opcjonalne `projectId` / `employerId` / `type` / `from` / `to` na summary; brak = pełna historia zamkniętych interwałów użytkownika; izolacja `userId`; BFF cienkie proxy (forward filtrów). Odniesienie do **Fazy 22** (`WYKONANY`) — rozszerzenie semantyki, bez przepisywania 22.x. **Bez** `page`/`pageSize`; **bez** segmentów day na summary.

**DoD (krok):**

- Kontrakt zgodny z `SPEC-KOMUNIKACJA` F-15 / `data_flow` 6a″; UI/BFF nie sumują stron tabeli.

### Krok 38.2 — UI `/summary`: Stats pod filtrami treściowymi

**Status:** `WYKONANY`

**Opis:** Blok „Statystyki” woła summary z bieżącymi filtrami treściowymi; ukrycie przy pustym agregacie w zakresie; refetch przy zmianie filtrów oraz po Usuń (kanał revision jak **Faza 20.7**). Odniesienie do Faz **22** / **20.7** / **34** — bez przepisywania `WYKONANY`.

**DoD (krok):**

- Obserwowalne wg `SPEC-FRONTEND` F-4; `page`/`pageSize` bez wpływu na wartości bloku.

### Krok 38.3 — UI `/summary`: separatory okresów + gradient projektu

**Status:** `WYKONANY`

**Opis:** Separatory między sąsiadami bieżącej strony (granica miesiąca / tygodnia ISO; etykieta; miesiąc zastępuje tydzień przy zbiegu). Gradient L→P per `projectId`; macierz: linie zawsze ON; gradient OFF gdy aktywny filtr projektu. Odniesienie do powierzchni tabeli z Faz **34** / **4.4** — bez przepisywania historii.

**DoD (krok):**

- Macierz wyróżników zgodna z `SPEC-FRONTEND` F-4 / `docs/frontend_ux.md`; bez sticky / pickerów kolorów / parity home.

---

## MILESTONE — `/summary`: filter-aware Statystyki + wyróżniki

**Status:** `OSIĄGNIĘTY`

**Opis:** Bramka po **Fazie 38**. Domknięcie filter-aware summary oraz wyróżników wierszy — bez przepisywania Faz 22 / 20.7 / 34.

---

## Faza 39 — `/home`: duration `HH:MM:SS` w daily stats / interwałach / Ribbon details

**Status:** `WYKONANY`

**Opis:** Korekta prezentacji względem **Fazy 37** (`WYKONANY` — `/home` UX stats + paginacja), **Fazy 32** (`WYKONANY` — Ribbon) oraz **Fazy 20.5** / feed (`WYKONANY` — day stats + interwały) — **tylko** display duration, **bez** zmiany API / agregatów / day-feed / intervals. Powierzchnie: Statystyki dzienne (metryki + etykiety per projekt / „Łącznie”), Interwały dobowe (spine — otwarty i zamknięty), Ribbon details (czas trwania w Dialogu). Format **`HH:MM:SS`** (`floor` ms→s, jak `formatDuration` / PageHead / timer); wycofanie human-minut (`formatHumanDuration*`) z tych call-site’ów. **Bez** sekund w zakresach zegarowych spine (`formatClock`); **Bez** zmian Sheets / export / szerokości pasków. Kontrakt: `docs/frontend_ux.md`, `docs/dictionary.md`, `SPEC-FRONTEND.md` (F-10).

**DoD (faza):**

- Trzy powierzchnie pokazują `HH:MM:SS`; brak human-minut na tych widokach.
- Payload day / feed / intervals bez zmian (nadal ms).
- Zakres zegarowy spine bez wymogu sekund; historia `WYKONANY` Faz 37 / 32 / 20.5 nietknięta.

### Krok 39.1 — UI: wspólny `formatDuration` na daily stats / spine / Ribbon details

**Status:** `WYKONANY`

**Opis:** Call-site’y Statystyk dziennych, Interwałów dobowych (open+closed) i Dialogu Ribbon details → `formatDuration` (lub równoważny `HH:MM:SS` z `floor` ms→s). Wycofanie `formatHumanDuration` / `formatHumanDurationI18n` z tych powierzchni. Odniesienie do Faz **37** / **32** / **20.5** — bez przepisywania ich kroków; bez zmian `formatClock` / Sheets / export.

**DoD (krok):**

- Checklistą `SPEC-FRONTEND` F-10: widoczne sekundy na trzech powierzchniach; zakres zegarowy spine bez obowiązku sekund.

---

## MILESTONE — `/home`: duration z sekundami (daily stats / interwały / Ribbon)

**Status:** `OSIĄGNIĘTY`

**Opis:** Bramka po **Fazie 39**. Domknięcie prezentacji `HH:MM:SS` na `/home` — bez zmian kontraktu API.

---

## Faza 40 — Widok `/stats` i `GET /statistics/stats`

**Status:** `WYKONANY`

**Opis:** Dom implementacyjny nowej powierzchni analitycznej `/stats` po legalizacji docs/SPEC (kontrakt już w `docs/` i `spec/` przy tej legalizacji). Odniesienie: Fazy daily/summary stats (**20.5**, **22**, **37**, **38** — `WYKONANY`) **nie** są przepisywane — `/stats` jest nową powierzchnią obok bloków `/home` i `/summary`. Kontrakt: `docs/dokumentacja_koncepcyjna.md`, `docs/frontend_ux.md`, `docs/dokumentacja_komunikacji.md`, `docs/data_flow.md`, `docs/dictionary.md`, `docs/architektura.md`, `docs/testy.md`, `SPEC-KOMUNIKACJA.md` (F-1, F-18), `SPEC-FRONTEND.md` (F-1, F-13, F-23), `SPEC-TESTY.md` (F-2b, F-3), `SPEC-GRANICE.md` (F-15).

**DoD (faza):**

- Widok `/stats` w menu we właściwej pozycji (między Sheets a Summary).
- Dane wyłącznie z `GET /statistics/stats` (BFF proxy); UI nie składa metryk z listy interwałów.
- Kontrakt `GET /statistics/day` i `GET /statistics/summary` bez regresji.
- Brak mutacji na `/stats`.

### Krok 40.1 — Kontrakt shared + `GET /statistics/stats`

**Status:** `WYKONANY`

**Opis:** W istniejącym module `statistics` (shared + api): `GET /statistics/stats` — agregacja, filtry, ziarna `daily` / `weekly` / `monthly` / `all`, strefa `Europe/Warsaw`, tylko zamknięte interwały. Kontrakt `day` / `summary` bez zmian. Odniesienie: Fazy **20.5** / **22** (`WYKONANY`) — nowy odczyt w tym samym module, nie przepisanie day/summary.

**DoD (krok):**

- Endpoint zgodny z `SPEC-KOMUNIKACJA.md` F-18; izolacja `userId`; bez nowej tabeli.

### Krok 40.2 — BFF proxy `/api/statistics/stats`

**Status:** `WYKONANY`

**Opis:** Cienkie proxy lustrzanej ścieżki (Zod + forward query). Zero reguł domenowych. Odniesienie: Krok 20.5.2 / 22.2 (`WYKONANY`) — ten sam wzorzec proxy.

**DoD (krok):**

- BFF bez agregacji i bez defaultu miesiąca jako reguły domenowej (default zakresu po stronie UI).

### Krok 40.3 — Trasa `/stats`, rail, i18n etykiet, read-only UI

**Status:** `WYKONANY`

**Opis:** Trasa `/stats`, pozycja w railu, etykiety z katalogu PL/EN, UI analityczne tylko do odczytu z payloadu. Odniesienie: `SPEC-FRONTEND.md` F-23 / F-13; bloki daily/summary **nie** są przenoszone ani zastępowane.

**DoD (krok):**

- Obserwowalne wg F-23: filtry, default miesiąca, ziarna, empty/błąd, pływający box, duration `HH:MM:SS`; brak mutacji.

### Krok 40.4 — Testy integracyjne + smoke

**Status:** `WYKONANY`

**Opis:** Integracja kontraktu `GET /statistics/stats` oraz smoke wejścia na `/stats` z raila obok ścieżki krytycznej — bez zastępowania login → tracking → summary. Odniesienie: `SPEC-TESTY.md` F-2b / F-3.

**DoD (krok):**

- 401, izolacja, filtr, wykluczenie otwartego interwału; smoke raila nie zastępuje ścieżki krytycznej.

---

## MILESTONE — Widok `/stats` i `GET /statistics/stats`

**Status:** `OSIĄGNIĘTY`

**Opis:** Bramka po **Fazie 40**. Domknięcie analitycznego widoku `/stats` i odczytu `GET /statistics/stats` — bez przepisywania Faz daily/summary stats i bez mutacji na `/stats`.

---

## Faza 41 — Przebudowa `/stats` na pełny rdzeń analityczny

**Status:** `WYKONANY`

**Opis:** Refaktor względem Fazy 40 (`WYKONANY`) i jej milestone `OSIĄGNIĘTY` — **bez** przepisywania kroków 40.x. Zastępuje też niezrealizowany kanon Fazy 41 po pierwszej legalizacji (węższy `kpi`, brak tabeli sesji, rankingi, heatmapa godziny startu, interwał po `startedAt`). Powierzchnia `/stats` i kontrakt `GET /statistics/stats`: widok analityczny pełnego rdzenia — pięć KPI (**„Czas pracy”**, **„Klienci / projekt własny / bez pracodawcy”**, **„Mediana odcinka pracy”**, **„Dni z pracą”**, **„Praca bez taska”**) oraz bloki **„Dla kogo”**, **„Przepływ czasu”**, **„Kiedy pracuję”**, **„Regularność”**, **„Kształt dnia”**, **„Skupienie”**, **„Przełączanie projektów”**, **„Życie projektów”**, **„Porównanie okresów”**, **„Gotowość rozliczenia”**. Nachodzenie interwału na zakres i cięcie doby w `Europe/Warsaw`; heatmapa `work` na wszystkie godziny odcinka; `isSynced` z DB, bez live Sheets. Query i ścieżka endpointu bez zmian nazw. Kontrakt: `docs/frontend_ux.md`, `docs/dokumentacja_komunikacji.md`, `docs/dokumentacja_koncepcyjna.md`, `docs/dictionary.md`, `docs/data_flow.md`, `docs/architektura.md`, `docs/testy.md`, `SPEC-FRONTEND.md` F-23, `SPEC-KOMUNIKACJA.md` F-18, `SPEC-TESTY.md` F-2b.

**DoD (faza):**

- Obserwowalne pięć KPI i dziesięć bloków z kontraktu docs/SPEC.
- Brak tabel jako treści `/stats`; brak starego zestawu rankingów / trendu / tygodnia jako wymogu.
- Filtry działają na cały widok; widok read-only.
- Kontrakt `GET /statistics/day` i `GET /statistics/summary` bez regresji.

### Krok 41.1 — Kontrakt shared/API nowego payloadu i reguł cięcia

**Status:** `WYKONANY`

**Opis:** W istniejącym module `statistics`: payload `GET /statistics/stats` gotowy pod pięć KPI i bloki analityczne; nachodzenie na `[from, to]`, przycięcie czasu, cięcie północy na doby `Europe/Warsaw`; heatmapa godzin odcinka; trzy kubełki pracodawcy; porównanie okresu i liczniki `isSynced` z DB. Query, auth, `day` / `summary` bez zmian nazw. Odniesienie: Krok 40.1 (`WYKONANY`) — refaktor tego kontraktu, nie nowy endpoint.

**DoD (krok):**

- Payload zgodny z `SPEC-KOMUNIKACJA.md` F-18 po legalizacji; bez nowego endpointu.

### Krok 41.2 — BFF lustro `/api/statistics/stats` bez zmiany ścieżki

**Status:** `WYKONANY`

**Opis:** Cienkie proxy lustrzanej ścieżki (Zod + forward query). Zero reguł domenowych. Ścieżka BFF bez zmian. Odniesienie: Krok 40.2 (`WYKONANY`).

**DoD (krok):**

- BFF bez agregacji i bez defaultu miesiąca jako reguły domenowej.

### Krok 41.3 — UI `/stats`: pięć KPI i dziesięć bloków, brak starego układu

**Status:** `WYKONANY`

**Opis:** Układ `/stats` wg F-23 po legalizacji: pięć KPI i bloki od „Dla kogo” do „Gotowość rozliczenia”; brak tabel jako treści; brak starego zestawu rankingów / trendu / tygodnia. Filtry, empty/błąd, duration `HH:MM:SS`, pływający box, read-only bez zmiany semantyki. Odniesienie: Krok 40.3 (`WYKONANY`) — refaktor tej powierzchni, nie nowa trasa.

**DoD (krok):**

- Obserwowalne wg zaktualizowanego F-23; historia sesji zostaje na `/summary`.

### Krok 41.4 — Testy kontraktu, cięcia doby, `isSynced` i brak regresji `day` / `summary`

**Status:** `WYKONANY`

**Opis:** Integracja `GET /statistics/stats`: happy path nowego payloadu; asercje cięcia doby, heatmapy godzin, pięciu KPI, kubełków pracodawcy, porównania okresu i `isSynced` z DB; dotychczasowe 401, izolacja, zamknięte interwały, filtry, kubełki bez FK zostają. Smoke wejścia na `/stats` z raila bez zmiany roli. Kontrakt `day` / `summary` bez regresji. Odniesienie: Krok 40.4 (`WYKONANY`).

**DoD (krok):**

- Happy path nie wymaga tabel ani `kpi` Fazy 41; `day` / `summary` bez regresji; smoke raila nie zastępuje ścieżki krytycznej.

---

## MILESTONE — Przebudowa `/stats` na pełny rdzeń analityczny

**Status:** `OSIĄGNIĘTY`

**Opis:** Bramka po **Fazie 41**. Domknięcie przebudowy `/stats` i payloadu `GET /statistics/stats` na pięć KPI i bloki analityczne względem Fazy 40 — bez mutacji na `/stats`, bez tabel jako treści i bez regresji `day` / `summary`. Milestone Fazy 40 zostaje `OSIĄGNIĘTY`.

---

## Faza 42 — Zwijane sekcje wykresów na `/stats`

**Status:** `WYKONANY`

**Opis:** Refaktor układu `/stats` względem Fazy 41 (`WYKONANY`) i jej milestone `OSIĄGNIĘTY` — **bez** przepisywania kroków 40.x i 41.x. Trzy zwijane sekcje wykresów wg zaktualizowanego `docs/frontend_ux.md` i `SPEC-FRONTEND.md` F-23: **„Statystyki czasu”**, **„Charakterystyka pracy”**, **„Statystyki porównawcze”**. PageHead, filtry i KPI zostają nad sekcjami. API / BFF `GET /statistics/stats` bez zmian. Kontrakt: `docs/frontend_ux.md`, `docs/dictionary.md`, `docs/dokumentacja_koncepcyjna.md`, `docs/data_flow.md`, `docs/dokumentacja_komunikacji.md`, `SPEC-FRONTEND.md` F-23, `SPEC-KOMUNIKACJA.md` F-18.

**DoD (faza):**

- Na `/stats` z danymi obserwowalne trzy zwijane sekcje w kanonicznej kolejności i składzie; start z otwartą tylko **„Statystyki czasu”**.
- Otwarcie jednej sekcji zamyka pozostałe; stan sekcji nie jest zapisywany.
- PageHead, filtry i KPI zawsze widoczne; filtry nadal obowiązują cały widok.
- Kontrakt `GET /statistics/stats`, `day` i `summary` bez zmian; brak mutacji na `/stats`.

### Krok 42.1 — UI zwijanych sekcji `/stats`

**Status:** `WYKONANY`

**Opis:** Układ `/stats`: po KPI trzy sekcje ze zwijaniem nagłówek + strzałka (ten sam rodzaj co bloki `/home` i `/summary`); skład i kolejność bloków wewnątrz sekcji wg F-23. Stan startowy, wyłączność otwartej sekcji, brak pamięci stanu. Empty bez sekcji wykresów; porównanie okresów nadal ukryte bez `from`/`to`. Odniesienie: Krok 41.3 (`WYKONANY`) — refaktor prezentacji tej powierzchni, nie nowa trasa.

**DoD (krok):**

- Obserwowalne wg zaktualizowanego F-23 na widoku z danymi: start, wyłączność, skład sekcji.

### Krok 42.2 — i18n etykiet sekcji

**Status:** `WYKONANY`

**Opis:** Etykiety trzech sekcji z katalogu PL/EN: **„Statystyki czasu”** / **„Time statistics”**, **„Charakterystyka pracy”** / **„Work characteristics”**, **„Statystyki porównawcze”** / **„Comparative statistics”**. Nazwy bloków wykresów bez zmian. Odniesienie: Krok 40.3 / Faza 36 (`WYKONANY`) — rozszerzenie katalogu, nie nowy mechanizm i18n.

**DoD (krok):**

- Chrome `/stats` pokazuje etykiety sekcji z katalogu w `pl` i `en`.

### Krok 42.3 — Brak zmian kontraktu `GET /statistics/stats`

**Status:** `WYKONANY`

**Opis:** Query, auth, BFF `/api/statistics/stats` i payload bez nowych pól stanu sekcji. Zwijanie i ziarno „Podział czasu pracy” zostają lokalne w UI. Odniesienie: Kroki 41.1 / 41.2 (`WYKONANY`) — kontrakt bez ruszania.

**DoD (krok):**

- F-18 bez nowego pola i bez nowego endpointu.

### Krok 42.4 — Smoke i regresja bez nowego obowiązku E2E

**Status:** `WYKONANY`

**Opis:** Integracja `GET /statistics/stats` bez nowych asercji payloadu. Smoke wejścia na `/stats` z raila zostaje opcjonalny i nie zastępuje ścieżki krytycznej. Brak nowego obowiązku E2E rozwijania sekcji. Odniesienie: Krok 41.4 (`WYKONANY`).

**DoD (krok):**

- `day` / `summary` bez regresji; smoke raila nie zastępuje ścieżki krytycznej.

---

## MILESTONE — Zwijane sekcje wykresów na `/stats`

**Status:** `OSIĄGNIĘTY`

**Opis:** Bramka po **Fazie 42**. Na `/stats` z danymi: PageHead, filtry i KPI nad trzema zwijanymi sekcjami; start z otwartą tylko **„Statystyki czasu”**; otwarcie jednej zamyka pozostałe; brak zapisu stanu sekcji. Payload `GET /statistics/stats` bez zmian. Milestone’y Faz 40 i 41 zostają `OSIĄGNIĘTY`.

---

## Faza 43 — Sekcja „Statystyki ogólne” na `/stats`

**Status:** `WYKONANY`

**Opis:** Refaktor powierzchni `/stats` i payloadu `GET /statistics/stats` względem Fazy 42 (`WYKONANY`) i jej milestone `OSIĄGNIĘTY` — **bez** przepisywania kroków 40.x–42.x. Po legalizacji docs/SPEC: cztery zwijane sekcje, trzy wykresy **„Statystyki ogólne”**, rozszerzony payload, start accordion z otwartą tylko **„Statystyki ogólne”**, empty wg kontraktu. KPI i sekcje 2–4 bez zmiany semantyki poza przesunięciem startu. Kontrakt: `docs/frontend_ux.md`, `docs/dictionary.md`, `docs/dokumentacja_koncepcyjna.md`, `docs/data_flow.md`, `docs/dokumentacja_komunikacji.md`, `docs/architektura.md`, `docs/testy.md`, `SPEC-FRONTEND.md` F-23, `SPEC-KOMUNIKACJA.md` F-18, `SPEC-TESTY.md` F-2b, `SPEC-GRANICE.md` F-15.

**DoD (faza):**

- Na `/stats` obserwowalne cztery zwijane sekcje; start z otwartą tylko **„Statystyki ogólne”**.
- Trzy wykresy ogólne z payloadu `GET /statistics/stats`; UI nie sumuje listy ani katalogu.
- Brak mutacji na `/stats`.

### Krok 43.1 — Kontrakt shared + rozszerzenie `GET /statistics/stats`

**Status:** `WYKONANY`

**Opis:** W istniejącym module `statistics`: grupy ogólne w `GET /statistics/stats`; query nazw bez zmian; `day` / `summary` bez zmian. Odniesienie: Kroki 41.1 / 42.3 (`WYKONANY`) — rozszerzenie kontraktu, nie nowy endpoint.

**DoD (krok):**

- Payload niesie grupy pod trzy wykresy **„Statystyki ogólne”**; query widoku nie zawęża tych grup.
- `GET /statistics/day` i `GET /statistics/summary` bez zmian.

### Krok 43.2 — BFF lustro `/api/statistics/stats` bez zmiany ścieżki

**Status:** `WYKONANY`

**Opis:** BFF nadal cienkie proxy `/api/statistics/stats` (Zod + forward query); bez zmiany ścieżki i bez reguł domenowych. Odniesienie: Krok 41.2 (`WYKONANY`).

**DoD (krok):**

- Ścieżka BFF bez zmian; UI czyta rozszerzony payload przez to samo lustro.

### Krok 43.3 — UI `/stats`: cztery sekcje, wykresy ogólne, i18n etykiet, empty i accordion

**Status:** `WYKONANY`

**Opis:** Układ `/stats`: cztery sekcje, wykresy **„Statystyki ogólne”**, etykiety PL/EN, empty i accordion wg F-23. Odniesienie: Kroki 41.3 / 42.1 / 42.2 (`WYKONANY`) — refaktor prezentacji tej powierzchni, nie nowa trasa.

**DoD (krok):**

- Start: otwarta tylko **„Statystyki ogólne”**; trzy wykresy ogólne z payloadu.
- Empty i accordion zgodne z F-23; UI nie liczy wykresów ogólnych z katalogu ani listy.

### Krok 43.4 — Integracja payloadu + brak regresji `day` / `summary`

**Status:** `WYKONANY`

**Opis:** Integracja `GET /statistics/stats`: asercje grup ogólnych i niezależności od query; dotychczasowe asercje zostają. Kontrakt `day` / `summary` bez regresji. Odniesienie: Krok 42.4 (`WYKONANY`).

**DoD (krok):**

- Happy path wymaga grup ogólnych; stary payload bez tych grup nie spełnia asercji.
- `day` / `summary` bez regresji.

---

## MILESTONE — Sekcja „Statystyki ogólne” na `/stats`

**Status:** `OSIĄGNIĘTY`

**Opis:** Bramka po **Fazie 43**. Na `/stats`: PageHead, filtry i KPI nad czterema zwijanymi sekcjami; start z otwartą tylko **„Statystyki ogólne”**; payload `GET /statistics/stats` niesie grupy ogólne. Milestone’y Faz 40–42 zostają `OSIĄGNIĘTY`.

---

## Faza 44 — Drill-down dnia na „Kiedy pracuję” (`/stats`)

**Status:** `WYKONANY`

**Opis:** Refaktor powierzchni **„Kiedy pracuję”** / **„Regularność”** i payloadu `GET /statistics/stats` względem Faz 41–43 (`WYKONANY`) i ich milestone’ów `OSIĄGNIĘTY` — **bez** przepisywania kroków 40.x–43.x. Po legalizacji docs/SPEC: heatmapa tygodnia zostaje stanem startowym; klik dnia z pracą w **„Regularność”** pokazuje dwa wiersze godzin **„Praca”** / **„Przerwa”** na tej samej siatce 0–23; payload niesie godziny dni zakresu. Query i ścieżka endpointu bez zmian nazw. Kontrakt: `docs/frontend_ux.md`, `docs/dictionary.md`, `docs/dokumentacja_koncepcyjna.md`, `docs/data_flow.md`, `docs/dokumentacja_komunikacji.md`, `docs/architektura.md`, `docs/testy.md`, `SPEC-FRONTEND.md` F-23, `SPEC-KOMUNIKACJA.md` F-18, `SPEC-TESTY.md` F-2b, `SPEC-GRANICE.md` F-15.

**DoD (faza):**

- Na `/stats` obserwowalny drill-down dnia z **„Regularność”** na siatkę **„Kiedy pracuję”**; dane z jednego odczytu `GET /statistics/stats`.
- Brak mutacji na `/stats`; brak taśmy doby / Ribbon z `/home` jako wizualizacji tego drill-downu.

### Krok 44.1 — Kontrakt shared + rozszerzenie `GET /statistics/stats` o godziny dni

**Status:** `WYKONANY`

**Opis:** W istniejącym module `statistics`: payload `GET /statistics/stats` niesie godziny dni zakresu (`work` / `pause`) obok heatmapy tygodnia i kalendarza; query i ścieżka bez zmian; `day` / `summary` bez zmian. Odniesienie: Kroki 41.1 / 43.1 (`WYKONANY`) — rozszerzenie kontraktu, nie nowy endpoint.

**DoD (krok):**

- Payload wystarcza do narysowania widoku dnia bez drugiego odczytu.
- Nazwy query, `heatmap` i `calendar` bez zmian; `GET /statistics/day` i `GET /statistics/summary` bez zmian.

### Krok 44.2 — BFF lustro `/api/statistics/stats` bez zmiany ścieżki

**Status:** `WYKONANY`

**Opis:** BFF nadal cienkie proxy `/api/statistics/stats` (Zod + forward query); bez zmiany ścieżki i bez reguł domenowych. Odniesienie: Krok 43.2 (`WYKONANY`).

**DoD (krok):**

- Ścieżka BFF bez zmian; UI czyta rozszerzony payload przez to samo lustro.

### Krok 44.3 — UI `/stats`: klik dni z pracą, dwa wiersze dnia, powrót, filtry, i18n

**Status:** `WYKONANY`

**Opis:** Układ `/stats`: klik dni z pracą w **„Regularność”**, dwa wiersze dnia, powrót do heatmapy tygodnia, zachowanie filtrów i etykiety PL/EN wg F-23. Bez Ribbon. Odniesienie: Kroki 41.3 / 43.3 (`WYKONANY`) — refaktor prezentacji tej powierzchni, nie nowa trasa.

**DoD (krok):**

- Klik dnia z pracą pokazuje widok dnia; ponowny klik wraca do tygodnia; dni bez pracy nieklikalne.
- Filtry dat bez zmian; wejście na `/stats` = heatmapa tygodnia; brak zapisu wyboru w `localStorage`.

### Krok 44.4 — Integracja payloadu + brak regresji `day` / `summary`

**Status:** `WYKONANY`

**Opis:** Integracja `GET /statistics/stats`: asercje godzin dni zakresu (`work` / `pause`); dotychczasowe asercje heatmapy tygodnia, kalendarza, KPI i grup ogólnych zostają. Kontrakt `day` / `summary` bez regresji. Odniesienie: Krok 43.4 (`WYKONANY`).

**DoD (krok):**

- Happy path wymaga godzin dni zakresu; payload bez tej grupy nie spełnia asercji.
- `day` / `summary` bez regresji.

---

## MILESTONE — Drill-down dnia na „Kiedy pracuję”

**Status:** `OSIĄGNIĘTY`

**Opis:** Bramka po **Fazie 44**. Na `/stats` klik dnia z pracą w **„Regularność”** pokazuje godziny tego dnia na siatce **„Kiedy pracuję”**; payload `GET /statistics/stats` niesie godziny dni. Milestone’y Faz 40–43 zostają `OSIĄGNIĘTY`.

---

## Faza 45 — Kontrast kolorów etykiet i serii wykresów `/stats`

**Status:** `WYKONANY`

**Opis:** Refaktor kolorów etykiet i serii wykresów **„Kształt dnia”**, **„Podział czasu pracy”**, **„Gotowość rozliczenia”** (tytuł UI **„Arkusze - synchronizacja”**), **„Pracodawca — godziny pracy”** i **„Projekt — godziny pracy”** względem Faz 41–43 (`WYKONANY`) i ich milestone’ów `OSIĄGNIĘTY` — **bez** przepisywania kroków 40.x–43.x i bez ruszania planowanej Fazy 44 poza kolejnością w pliku. Po legalizacji docs/SPEC: znacznik, etykieta i fill albo stroke tej samej serii mają ten sam kolor; hue z accentu teal i palety projektów. Payload `GET /statistics/stats` bez zmian. Kontrakt: `docs/frontend_ux.md`, `SPEC-FRONTEND.md` F-23 / F-6a.

**DoD (faza):**

- Obserwowalny kontrast etykiet i serii na wykresach z tej fazy, w tym na liniach godzin.
- Brak mutacji na `/stats`; brak nowego endpointu.

### Krok 45.1 — UI `/stats`: kolory znacznika, etykiety i serii

**Status:** `WYKONANY`

**Opis:** Układ `/stats`: znacznik, etykieta i fill albo stroke serii według kanonu hue w `docs/frontend_ux.md`; light i dark; WCAG 2.2 AA; bez zmiany payloadu. Odniesienie: Kroki 41.3 / 43.3 (`WYKONANY`) — refaktor prezentacji tej powierzchni, nie nowa trasa.

**DoD (krok):**

- Na wymienionych wykresach znacznik, tekst etykiety i seria mają ten sam kolor; sąsiednie serie rozróżnialne.
- Tokeny chrome `--primary` / `--chart-2` / `--muted-foreground` bez przebudowy pod te wykresy; payload bez zmian.

### Krok 45.2 — Smoke / obserwacja `/stats`: serie rozróżnialne

**Status:** `WYKONANY`

**Opis:** Smoke / obserwacja `/stats`: serie każdego z tych wykresów rozróżnialne; **„Pracodawca — liczba projektów”** i pozostałe wykresy bez regresji kolorów. Odniesienie: Krok 43.4 (`WYKONANY`) — bez nowej roli smoke trasy.

**DoD (krok):**

- Serie wykresów z Kroku 45.1 da się rozróżnić na `/stats`.
- Pozostałe wykresy `/stats` bez regresji kolorów.

---

## MILESTONE — Kontrast kolorów wykresów `/stats`

**Status:** `OSIĄGNIĘTY`

**Opis:** Bramka po **Fazie 45**. Na `/stats` etykiety i serie wykresów **„Kształt dnia”**, **„Podział czasu pracy”**, **„Gotowość rozliczenia”** / **„Arkusze - synchronizacja”**, **„Pracodawca — godziny pracy”** i **„Projekt — godziny pracy”** mają rozdzielone hue palety projektu. Milestone’y Faz 40–43 zostają `OSIĄGNIĘTY`. Milestone Fazy 44 bez zmiany treści.

---

## Faza 46 — Reset widoku „Kiedy pracuję” (`/stats`)

**Status:** `WYKONANY`

**Opis:** Refaktor powierzchni **„Kiedy pracuję”** / **„Regularność”** względem Fazy 44 (`WYKONANY`) i jej milestone’u `OSIĄGNIĘTY` — **bez** przepisywania kroków 44.x ani Fazy 45. Po legalizacji docs/SPEC: button resetu przy nagłówku **„Kiedy pracuję”**; widoczność tylko po kliku etykiety dnia w **„Regularność”**; powrót buttonem do heatmapy tygodnia bieżących filtrów; ponowny klik tego samego dnia nie resetuje widoku; payload bez zmian. Kontrakt: `docs/frontend_ux.md`, `docs/dictionary.md`, `docs/dokumentacja_koncepcyjna.md`, `docs/data_flow.md`, `docs/testy.md`, `SPEC-FRONTEND.md` F-23, `SPEC-TESTY.md`.

**DoD (faza):**

- Na `/stats` po wyborze dnia z **„Regularność”** button resetu przy **„Kiedy pracuję”** przywraca heatmapę tygodnia bieżących filtrów.
- Sama zmiana filtrów buttonu nie pokazuje; ponowny klik tego samego dnia nie resetuje widoku.
- Brak mutacji na `/stats`; payload `GET /statistics/stats` bez zmian; brak nowego endpointu.

### Krok 46.1 — UI `/stats`: button resetu, widoczność, powrót, i18n nazwy dostępności, filtry

**Status:** `WYKONANY`

**Opis:** Układ `/stats`: button resetu przy nagłówku **„Kiedy pracuję”**, widoczność, powrót buttonem, i18n nazwy dostępności i zachowanie filtrów wg F-23. Odniesienie: Krok 44.3 (`WYKONANY`) — refaktor prezentacji tej powierzchni.

**DoD (krok):**

- Button ukryty przy wejściu i przy samej zmianie filtrów; po kliku dnia z pracą w **„Regularność”** widoczny.
- Klik buttonu wraca do heatmapy tygodnia bieżących filtrów; ponowny klik tego samego dnia zostaje w widoku dnia.
- Dostępna nazwa PL/EN buttonu z katalogu; filtry bez resetu przez ten button.

### Krok 46.2 — Smoke / obserwacja `/stats`: button po wyborze dnia

**Status:** `WYKONANY`

**Opis:** Smoke / obserwacja `/stats`: button po wyborze dnia; brak buttonu przy samej zmianie filtrów; payload bez regresji. Odniesienie: Krok 44.4 (`WYKONANY`) — bez nowej roli smoke trasy i bez nowej asercji integracji z powodu resetu.

**DoD (krok):**

- Po wyborze dnia obserwowalny button resetu; przy samej zmianie filtrów button nie pojawia się.
- Smoke wejścia na `/stats` bez zmiany roli; integracja `GET /statistics/stats` bez nowej asercji z powodu resetu.

---

## MILESTONE — Reset widoku „Kiedy pracuję”

**Status:** `OSIĄGNIĘTY`

**Opis:** Bramka po **Fazie 46**. Na `/stats` po wyborze dnia z **„Regularność”** button resetu przywraca heatmapę tygodnia. Milestone’y Faz 40–45 zostają `OSIĄGNIĘTY`.

---

## Faza 47 — Widok „Admin” i `GET /statistics/admin`

**Status:** `WYKONANY`

**Opis:** Po Fazach 40–41 (`GET /statistics/stats` **bez zmian**) oraz Fazach 12–13 (multi-user, izolacja `userId`). **Wyjątek** od nagłówka **„Poza planem v1: … RBAC”** i od izolacji per `userId`: jeden administrator instancji (`User.login` dokładnie równy `ADMIN_EMAIL_ADDRESS`, porównanie z wielkością liter), bez systemu ról. Brak / pusta zmienna → nikt nie jest adminem; start aplikacji normalny. `GET /auth/me` zwraca `isAdmin`; wartość zmiennej nie idzie do frontendu. Register adresu admina → 409 jak zajęty adres. `GET /statistics/admin` tylko cookie: brak sesji lub Bearer → 401; nie-admin → 403. Trasa `/admin` (`/en/admin`), menu **„Admin”**; nie-admin → 404. Tabela: wszyscy użytkownicy od najnowszej rejestracji; kolumny login, liczba nieusuniętych projektów, godziny zamkniętego `work` z całej historii (także soft-deleted projektów; API ms, UI 1 miejsce po przecinku), data rejestracji (dzień `Europe/Warsaw`). Odpowiedź `{ users: [{ userId, email, projectCount, workMs, registeredAt }] }`. Kontrakt: `docs/dokumentacja_koncepcyjna.md`, `docs/auth_security.md`, `docs/dokumentacja_komunikacji.md`, `docs/data_flow.md`, `docs/frontend_ux.md`, `docs/deployment.md`, `SPEC-BEZPIECZENSTWO.md` F-12, `SPEC-KOMUNIKACJA.md` F-19, `SPEC-FRONTEND.md` F-24, `SPEC-GRANICE.md` F-14 / F-15, `SPEC-TESTY.md` F-2c. Fazy 40–46 i ich milestone’y `OSIĄGNIĘTY` bez zmian treści.

**DoD (faza):**

- Admin widzi `/admin` z tabelą; pozostali nie mają pozycji w railu i przy wejściu dostają 404.
- API: cookie admina → 200 z poprawnym payloadem; nie-admin → 403; brak sesji lub Bearer → 401; brak zmiennej → nikt nie jest adminem, `isAdmin: false`.
- `GET /statistics/day`, `/summary`, `/stats` bez zmian kontraktu.
- `.env.example` ma `ADMIN_EMAIL_ADDRESS` z przykładową wartością `admin@example.com`; compose przekazuje zmienną do `api`.

### Krok 47.1 — Typy w `packages/shared`

**Status:** `WYKONANY`

**Opis:** Typy odpowiedzi `GET /statistics/admin` (`users[]`: `userId`, `email`, `projectCount`, `workMs`, `registeredAt`) w `packages/shared`, zgodnie z F-19 / F-15. Bez Zod w shared.

**DoD (krok):**

- Shared eksportuje kształt odpowiedzi admin; api i frontend mogą go użyć bez dublowania pól.

### Krok 47.2 — API: zmienna w walidacji env, `isAdmin`, blokada rejestracji

**Status:** `WYKONANY`

**Opis:** `ADMIN_EMAIL_ADDRESS` w `validateApiEnv` (opcjonalna) i odczyt przez `ConfigService`. `GET /auth/me` liczy `isAdmin`. `POST /auth/register` odrzuca adres admina odpowiedzią 409. Porównanie dokładne, z wielkością liter. Wartość zmiennej poza odpowiedziami HTTP i logami.

**DoD (krok):**

- Brak / pusta zmienna → start OK, `isAdmin: false`.
- Zgodny `login` → `isAdmin: true`.
- Register adresu admina → 409.

### Krok 47.3 — API: endpoint w module `statistics` i testy integracyjne F-2c

**Status:** `WYKONANY`

**Opis:** `GET /statistics/admin` w `apps/api/src/statistics/`: cookie-only; 401 / 403 wg F-19; agregaty wg decyzji kontraktu. Testy integracyjne jak `SPEC-TESTY.md` F-2c (admin 200 z licznikami i `workMs`; inny użytkownik 403; brak sesji i Bearer 401; brak zmiennej 403 i `isAdmin: false`; register 409; zera bez projektów; soft-deleted poza `projectCount` i w `workMs`; `pause` i otwarty interwał poza sumą). `day` / `summary` / `stats` bez zmian.

**DoD (krok):**

- Endpoint spełnia F-19; scenariusze F-2c mają oczekiwany wynik.

### Krok 47.4 — BFF i UI `/admin`, menu, i18n

**Status:** `WYKONANY`

**Opis:** BFF `/api/statistics/admin` (proxy cookie). Trasa `/admin` i `/en/admin`; PageHead **„Admin”**; tabela z kolumnami F-24; godziny z 1 miejscem po przecinku; dzień rejestracji `Europe/Warsaw`; stany ładowanie / pusty / błąd. Pozycja raila tylko przy `isAdmin`; wejście nie-admina → 404. Klucze i18n PL/EN. `metadata.title` `Admin - Tracking App`.

**DoD (krok):**

- Admin widzi tabelę; nie-admin nie widzi pozycji i dostaje 404 na trasie.
- UI nie składa tabeli z innych list ani z `GET /statistics/stats`.

### Krok 47.5 — `.env.example` i przekazanie zmiennej do `api` w compose

**Status:** `WYKONANY`

**Opis:** `.env.example` zawiera `ADMIN_EMAIL_ADDRESS` z przykładową wartością `admin@example.com` (nie prawdziwy adres). Pliki compose przekazują zmienną do procesu `api`. Operator ustawia zmienną dopiero po sprawdzeniu, że konto należy do administratora albo nie istnieje (`docs/deployment.md`).

**DoD (krok):**

- W repo nie ma prawdziwego adresu admina.
- Compose dev i prod przekazują `ADMIN_EMAIL_ADDRESS` do `api`.

---

## MILESTONE — Widok Admin

**Status:** `OSIĄGNIĘTY`

**Opis:** Bramka po **Fazie 47**. Admin widzi tabelę użytkowników na `/admin`; pozostali nie mają dostępu w UI (brak pozycji, 404) ani w API (403 / 401). Milestone’y Faz 40–46 zostają bez zmiany statusu.

---

## Faza 48 — Aktywność użytkowników w widoku Admin

**Status:** `WYKONANY`

**Opis:** Rozszerzenie względem **Fazy 47** (`WYKONANY`): odpowiedź `GET /statistics/admin` i tabela `/admin`. Nowe pola `lastActivityAt` i `openSessionStartedAt`, kolumna „Ostatnia aktywność” / „Last activity”, nagłówek „Praca łącznie (h)” / „Total work (h)”. Normy: `SPEC-KOMUNIKACJA.md` F-19, `SPEC-FRONTEND.md` F-24, `SPEC-BEZPIECZENSTWO.md` F-12, `SPEC-GRANICE.md` F-15, `SPEC-TESTY.md` F-2c. Bez zmian schematu bazy, sortowania, filtrów i mutacji.

**DoD (faza):**

- Admin widzi pięć kolumn; komórka aktywności pokazuje otwartą sesję, w przeciwnym razie dzień ostatniej pracy, w przeciwnym razie „—”.
- `GET /statistics/admin` zwraca oba pola wg F-19; autoryzacja bez zmian; `workMs` i kolejność wierszy bez zmian.
- Scenariusze F-2c mają oczekiwany wynik.

### Krok 48.1 — Typy w `packages/shared`

**Status:** `WYKONANY`

**Opis:** `lastActivityAt` i `openSessionStartedAt` (`string | null`, ISO-8601 UTC) w typie użytkownika odpowiedzi admin (F-19).

**DoD (krok):**

- api i frontend używają pól z shared bez dublowania typu.

### Krok 48.2 — API: agregacja i testy integracyjne

**Status:** `WYKONANY`

**Opis:** W module `statistics` koniec ostatniego zamkniętego `work` i start otwartej sesji każdego konta. Testy integracyjne wg F-2c.

**DoD (krok):**

- Endpoint spełnia F-19, a scenariusze F-2c przechodzą.

### Krok 48.3 — Frontend: parser, tabela, i18n

**Status:** `WYKONANY`

**Opis:** Walidacja nowych pól w odpowiedzi, kolumna `colLastActivity`, nowa wartość `colHours`, teksty `pl` / `en` wg F-24.

**DoD (krok):**

- Trzy stany komórki i oba języki są zgodne z F-24.

---

## MILESTONE — Aktywność użytkowników w widoku Admin

**Status:** `OSIĄGNIĘTY`

**Opis:** Bramka po **Fazie 48**. Admin widzi na `/admin` ostatnią aktywność i otwarte sesje; pozostali nadal nie mają dostępu.

---

## Faza 49 — Cięcie doby w `GET /statistics/day`

**Status:** `WYKONANY`

**Opis:** Refaktor agregacji statystyk dziennych względem **Fazy 20.5** i **Fazy 37** (bez ich przepisywania): z każdego zamkniętego odcinka `work` i `pause` liczy się tylko część w `[from, to]` (`SPEC-KOMUNIKACJA.md` F-14). Kształt odpowiedzi, feed dnia, `/summary` i `/stats` bez zmian.

**DoD (faza):**

- Odczyty „Czas pracy dziś” i „Przerwy dziś” oraz blok „Statystyki dzienne” nie zawierają czasu spoza doby.
- Scenariusze F-2d mają oczekiwany wynik.

### Krok 49.1 — Przycinanie odcinków i testy integracyjne

**Status:** `WYKONANY`

**Opis:** Przycinanie do granic doby w module `statistics` (sumy doby, sumy per projekt, czasy segmentów). Testy integracyjne wg `SPEC-TESTY.md` F-2d.

**DoD (krok):**

- Scenariusze F-2d przechodzą; izolacja per `userId` bez regresji.

---

## MILESTONE — Cięcie doby w statystykach dziennych

**Status:** `OSIĄGNIĘTY`

**Opis:** Bramka po **Fazie 49**. Statystyki dzienne liczą wyłącznie czas w granicach doby.

---

## Mapa odwołań (lekka)

| Obszar | Docs | SPEC |
|--------|------|------|
| Zakres / sukces v1 | `dokumentacja_koncepcyjna.md` | — |
| Granice / katalogi / brand (w tym `TaskId`, `ApiKeyId`) / obs / compose | `architektura.md`, `architektura_katalogi_pliki.md`, `brand_types.md`, `observability.md`, `deployment.md` | `SPEC-GRANICE.md` |
| Persistence (Task + soft delete; nullable employer / systemowy `self`; ApiKeys) | `architektura.md`, koncepcja, `dictionary.md`, `sheets_integracja.md`, `auth_security.md` | `SPEC-PERSISTENCE.md` |
| I/O / przepływy (start/`taskId`, resume, nested taski, PATCH pełny, tytuł arkusza, `GET /statistics/day`, `GET /statistics/summary`, `GET /statistics/stats`, `/api-keys`) | `dokumentacja_komunikacji.md`, `data_flow.md` | `SPEC-KOMUNIKACJA.md` |
| Auth (login/hasło, Google login production, `GET /auth/me`, Sheets credentials, Bearer per-user) | `auth_security.md` | `SPEC-BEZPIECZENSTWO.md` |
| Sheets (kolumna Task / etykieta pracodawcy / tytuł po rename) | `sheets_integracja.md`, `data_flow.md` | `SPEC-SHEETS.md` |
| Frontend (Edytuj projekt + taski; select taska przy starcie; linia kontekstu pod licznikiem z opcjonalnym taskiem; statystyki dzienne na `/home`; Statystyki na `/summary`; widok `/stats`; modal Klucze API) | `frontend_ux.md` | `SPEC-FRONTEND.md` |
| Statystyki dzienne (`statistics`, blok na `/home`) | `architektura.md`, `dictionary.md`, komunikacja, data_flow, frontend_ux | `SPEC-KOMUNIKACJA.md`, `SPEC-FRONTEND.md` |
| Statystyki na `/summary` (`GET /statistics/summary`) | frontend_ux, komunikacja, data_flow, dictionary, koncepcja, architektura | `SPEC-KOMUNIKACJA.md`, `SPEC-FRONTEND.md` |
| Widok `/stats` + `GET /statistics/stats` (Faza 40 — pierwsze wdrożenie; Faza 41 — przebudowa na pełny rdzeń analityczny: nowy payload, cięcie doby, bloki od „Dla kogo” do „Gotowość rozliczenia”; Faza 42 — zwijane sekcje UI; payload F-18 bez zmian; Faza 43 — sekcja ogólna, grupy payloadu, cztery sekcje; Faza 44 — drill-down dnia na „Kiedy pracuję”; payload godzin dni; bez nowego endpointu; Faza 45 — kontrast kolorów etykiet i serii wykresów; bez nowego endpointu; Faza 46 — reset widoku dnia; bez nowego endpointu; nie obejmuje daily/summary stats) | `frontend_ux.md`, `dokumentacja_komunikacji.md`, `data_flow.md`, `dictionary.md`, koncepcja, `architektura.md`, `testy.md` | `SPEC-KOMUNIKACJA.md` F-18, `SPEC-FRONTEND.md` F-23, `SPEC-TESTY.md`, `SPEC-GRANICE.md` F-15 |
| Widok `/admin` + `GET /statistics/admin` (Faza 47; cookie-only; `isAdmin`; wyjątek od izolacji `userId` i od RBAC jako systemu ról; Fazy 40–41 / `GET /statistics/stats` bez zmian) | `dokumentacja_koncepcyjna.md`, `auth_security.md`, `dokumentacja_komunikacji.md`, `data_flow.md`, `frontend_ux.md`, `deployment.md` | `SPEC-BEZPIECZENSTWO.md` F-12, `SPEC-KOMUNIKACJA.md` F-19, `SPEC-FRONTEND.md` F-24, `SPEC-GRANICE.md` F-14 / F-15, `SPEC-TESTY.md` F-2c |
| Aktywność użytkowników w `/admin` (Faza 48; rozszerzenie Fazy 47; `lastActivityAt`, `openSessionStartedAt`) | `dokumentacja_koncepcyjna.md`, `auth_security.md`, `dokumentacja_komunikacji.md`, `data_flow.md`, `frontend_ux.md` | `SPEC-BEZPIECZENSTWO.md` F-12, `SPEC-KOMUNIKACJA.md` F-19, `SPEC-FRONTEND.md` F-24, `SPEC-GRANICE.md` F-15, `SPEC-TESTY.md` F-2c |
| Cięcie doby w `GET /statistics/day` (Faza 49; baza 20.5 / 37) | `dokumentacja_komunikacji.md`, `data_flow.md`, `dictionary.md`, `testy.md` | `SPEC-KOMUNIKACJA.md` F-14, `SPEC-TESTY.md` F-2d |
| Ręczne interwały dnia (`/home`, Faza 20.6) | koncepcja, frontend_ux, komunikacja, data_flow, dictionary, sheets_integracja | `SPEC-KOMUNIKACJA.md`, `SPEC-FRONTEND.md`, `SPEC-PERSISTENCE.md`, `SPEC-SHEETS.md` |
| Usuń Interval z `/summary` (`DELETE /intervals/:intervalId`, Faza 20.7) | frontend_ux, koncepcja, dictionary, data_flow, komunikacja | `SPEC-FRONTEND.md`, `SPEC-KOMUNIKACJA.md` |
| Zapis nowego wiersza Sheets przez update (Faza 20.8) | `sheets_integracja.md`, `data_flow.md`, `dokumentacja_komunikacji.md`, `testy.md` | `SPEC-SHEETS.md` |
| Mutacje Tracking z `/summary` (Faza 9, `ODŁOŻONA`) | frontend_ux, komunikacja, sheets_integracja | `SPEC-FRONTEND.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-SHEETS.md` |
| Paginacja listy `/sheets` (Faza 25; dual-mode `GET /sheets`) | `dokumentacja_komunikacji.md`, `frontend_ux.md` | `SPEC-KOMUNIKACJA.md`, `SPEC-FRONTEND.md` |
| Klucze API per użytkownik (Faza 26) | `auth_security.md`, `dokumentacja_komunikacji.md`, `frontend_ux.md`, `dictionary.md`, `brand_types.md`, `data_flow.md` | `SPEC-BEZPIECZENSTWO.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-PERSISTENCE.md`, `SPEC-FRONTEND.md`, `SPEC-GRANICE.md` |
| `keyHash` bez polityki scrypt w DB (Faza 27) | `auth_security.md`, `dictionary.md` | `SPEC-BEZPIECZENSTWO.md`, `SPEC-PERSISTENCE.md`, `SPEC-TESTY.md` |
| ConfigService / `QUEUE_DRIVER` (Faza 28) | `architektura.md`, `architektura_katalogi_pliki.md`, `deployment.md` | `SPEC-GRANICE.md` F-14, `SPEC-BEZPIECZENSTWO.md` F-10 |
| Bramki sesji UI / anty-pętla (Faza 29) | `auth_security.md`, `frontend_ux.md`, `testy.md` | `SPEC-BEZPIECZENSTWO.md` F-11, `SPEC-FRONTEND.md` F-20, `SPEC-TESTY.md` F-8 |
| Pływający box interwału (Faza 30) | `frontend_ux.md`, `dokumentacja_koncepcyjna.md`, `dictionary.md` | `SPEC-FRONTEND.md` F-21 |
| DS + rail + PageHead (Faza 31; mockup 1) | `frontend_ux.md`, `mockups/1/` | `SPEC-FRONTEND.md` F-6 / F-3a / F-13 / F-17 / F-18 |
| `/home` Ribbon / spine / controls / chart (Faza 32) | `frontend_ux.md`, `mockups/1/` | `SPEC-FRONTEND.md` F-3 / F-10 |
| `Employer.note` + stack/GitHub UI (Faza 33) | `dictionary.md`, `frontend_ux.md`, koncepcja | `SPEC-PERSISTENCE.md` F-3c′, `SPEC-KOMUNIKACJA.md`, `SPEC-FRONTEND.md` F-8 |
| Summary UX + sheets meta/empty Google (Faza 34) | `frontend_ux.md`, `sheets_integracja.md`, komunikacja, `auth_security.md` | `SPEC-FRONTEND.md` F-4 / F-12, `SPEC-KOMUNIKACJA.md` F-16, `SPEC-BEZPIECZENSTWO.md`, `SPEC-PERSISTENCE.md` F-7a |
| Ribbon szczegóły odcinka + Task feed/manual (Faza 35) | `frontend_ux.md`, komunikacja, `data_flow.md`, `dictionary.md` | `SPEC-FRONTEND.md` F-10, `SPEC-KOMUNIKACJA.md` F-1 / F-11 / F-12 |
| i18n UI PL/EN (Faza 36; rozszerzenie Fazy 31) | `frontend_ux.md`, `architektura_katalogi_pliki.md`, `dictionary.md`, koncepcja | `SPEC-FRONTEND.md` F-22 / F-18, `SPEC-GRANICE.md` |
| `/home` UX Łącznie / paski / paginacja + mobile Usuń `/summary` (Faza 37; baza 20.5 / 32 / 34 / 36) | `frontend_ux.md`, `dictionary.md`, `data_flow.md`, komunikacja | `SPEC-FRONTEND.md` F-4 / F-6a / F-10 / F-22, `SPEC-KOMUNIKACJA.md` F-14 / F-15 |
| `/summary` filter-aware stats + wyróżniki (Faza 38; baza 22 / 20.7 / 34 / 4.4) | `frontend_ux.md`, `data_flow.md`, komunikacja, `dictionary.md` | `SPEC-KOMUNIKACJA.md` F-15, `SPEC-FRONTEND.md` F-4 |
| `/home` duration `HH:MM:SS` (Faza 39; baza 37 / 32 / 20.5) | `frontend_ux.md`, `dictionary.md` | `SPEC-FRONTEND.md` F-10 |
| Testy | `testy.md` | `SPEC-TESTY.md` |
