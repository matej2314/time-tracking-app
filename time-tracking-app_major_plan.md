# Time Tracking App — major plan implementacji

**Źródła:** `docs/` (zwłaszcza `dokumentacja_koncepcyjna.md`, `architektura.md`, `data_flow.md`, `dokumentacja_komunikacji.md`, `frontend_ux.md`, `sheets_integracja.md`, `auth_security.md`, `brand_types.md`, `testy.md`, `deployment.md`) oraz `spec/SPEC-*.md`.

**Cel planu:** domknięcie **pierwszej kompletnej wersji** produktu od działającego stanu wyjściowego monorepo (auth, tracking, CRUD, mock Sheets) — nie „demo od zera”.

**Poza planem v1** (zgodnie z `docs/dokumentacja_koncepcyjna.md`): Dashboard Grafana; logowanie Google w UI; deploy przez Jenkins na VPS; implementacja serwera/modułu MCP (osobne repo); multi-user / multi-tenancy; Google Sheets jako źródło prawdy.

**Statusy (fazy / kroki):** `NIE_ROZPOCZĘTY` | `W_TRAKCIE` | `WYKONANY`  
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

**Status:** `NIE_ROZPOCZĘTY`

**Opis:** Rozszerzenie auth/UI o rejestrację pierwszego (i jedynego) użytkownika w production: e-mail + hasło + powtórzone hasło, bez potwierdzenia mailowego, bez sesji po register. Odniesienie: Faza 2 / Krok 2.1 — Auth UI login/refresh/logout (`WYKONANY`) oraz Faza 4 — Frontend/UX auth (`WYKONANY`); ta faza **nie** przepisuje ich historii. Kontrakt: `docs/auth_security.md`, `docs/frontend_ux.md`, `SPEC-BEZPIECZENSTWO.md`, `SPEC-KOMUNIKACJA.md`, `SPEC-FRONTEND.md`.

**DoD (faza):**

- W production działa `POST /auth/register` (hash, limit 1, bez cookies na sukcesie); poza production niedostępny.
- BFF odrzuca mismatch haseł przed API; UI po sukcesie wraca na `/` i wymaga osobnego logowania.
- Non-production: seed / login bez zmian; UI rejestracji nieaktywne.

### Krok 7.1 — API: `POST /auth/register`

**Status:** `NIE_ROZPOCZĘTY`

**Opis:** Endpoint rejestracji: body e-mail + hasło; `PasswordHasher` przed DB; max 1 użytkownik (konflikt przy kolejnej); gate `NODE_ENV=production`; sukces bez cookies sesji.

**DoD (krok):**

- Obserwowalne: register w production tworzy konto z hashem; druga próba → konflikt; poza production endpoint niedostępny; odpowiedź sukcesu bez `Set-Cookie` sesji.

### Krok 7.2 — BFF: walidacja powtórzonego hasła + proxy

**Status:** `NIE_ROZPOCZĘTY`

**Opis:** Route BFF rejestracji: Zod sprawdza równość hasło / powtórzone hasło; przy mismatch odrzucenie bez wywołania API; proxy przekazuje tylko e-mail + hasło.

**DoD (krok):**

- Mismatch haseł nie trafia do API; zgodne hasła → proxy do Nest.

### Krok 7.3 — Frontend: aktywacja formularza w production

**Status:** `NIE_ROZPOCZĘTY`

**Opis:** Formularz rejestracji (e-mail, hasło, powtórzone hasło) aktywny w production; po sukcesie przejście na `/` i wymóg logowania. W non-production UI rejestracji nieaktywne / niedostępne.

**DoD (krok):**

- W production użytkownik może zarejestrować pierwsze konto i musi zalogować się osobno; w non-production flow register nie jest aktywny.

---

## Mapa odwołań (lekka)

| Obszar | Docs | SPEC |
|--------|------|------|
| Zakres / sukces v1 | `dokumentacja_koncepcyjna.md` | — |
| Granice / katalogi / brand / obs / compose | `architektura.md`, `architektura_katalogi_pliki.md`, `brand_types.md`, `observability.md`, `deployment.md` | `SPEC-GRANICE.md` |
| Persistence | `architektura.md`, koncepcja | `SPEC-PERSISTENCE.md` |
| I/O / przepływy | `dokumentacja_komunikacji.md`, `data_flow.md` | `SPEC-KOMUNIKACJA.md` |
| Auth | `auth_security.md` | `SPEC-BEZPIECZENSTWO.md` |
| Sheets | `sheets_integracja.md`, `data_flow.md` | `SPEC-SHEETS.md` |
| Frontend | `frontend_ux.md` | `SPEC-FRONTEND.md` |
| Testy | `testy.md` | `SPEC-TESTY.md` |
