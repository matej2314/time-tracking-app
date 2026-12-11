---
wersja: 29
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-11
---

# SPEC — Frontend / UX

## Cel / zakres względem dokumentacji

Norma implementacji UI wg `docs/frontend_ux.md` (design system + zachowania UX). Pliki w `docs/mockups/` to wzór startowy / podpowiedź historyczna — nie bramka akceptacji układu. Kontrakt BFF/API: `dokumentacja_komunikacji.md`, `SPEC-KOMUNIKACJA.md`. Bez reguł Sheets w UI (`SPEC-SHEETS.md`).

## Wymagania

F-1. Trasy App Router: `/` (login), `/home` (tracking + zwijane „Statystyki dzienne” + zwijane „Interwały dobowe”), `/employers`, `/projects`, `/summary` (filtry + zwijane „Statystyki” + tabela / paginacja + **Usuń** zamkniętego Interval), `/export`, `/sheets`.

Zmiana względem: wcześniejsze F-1 z zestawem `/`, `/home`, `/employers`, `/projects`, `/summary` bez `/export` i `/sheets` oraz bez feedu/mutacji na tych trasach.

**Zmiana względem:** F-1 z `/home` = tracking + feed bez bloku statystyk. Obowiązuje zwijane „Statystyki dzienne” na `/home` wg `docs/frontend_ux.md` (bez trasy `/stats` w tym etapie).

**Zmiana względem:** F-1 z `/summary` bez bloku agregatu. Obowiązuje zwijane „Statystyki” pod filtrami wg F-4 / `docs/frontend_ux.md`.

**Zmiana względem:** F-1 z `/summary` = mutacje Tracking jako wymóg bieżącego etapu dla delete. Obowiązuje Usuń Interval (F-4); edit/delete Tracking — Faza 9.

F-2. BFF wyłącznie w `app/api`: Zod + proxy; **zero** reguł domenowych trackingu / syncu.

F-3. Licznik na `/home` jest **segmentowy** (reset przy pause/resume); suma sesji nie jest głównym timerem; układ **timer-first** jak w DS v1 (`docs/frontend_ux.md`). W tym samym boxie timera, **pod** cyframi segmentu, linia kontekstu: separator ` · `; status = prefix `status` + stan sesji (`idle` / `running` / `paused` / `stopped`). Bez wybranego taska: `nazwa projektu · status {status}` albo samo `status {status}` (brak projektu). Z wybranym aktywnym taskiem (`taskId` w selectcie / stanie panelu): `nazwa projektu · nazwa taska · status {status}`. Źródło bloku taska = `taskId` w stanie panelu (także gdy select ukryty przy running/paused). **Bez** wymogu odczytu nazwy taska z payloadu sesji / intervali. Etykieta segmentu nad licznikiem bez zmian w tym wymaganiu.

**Zmiana względem:** F-3 / linia pod licznikiem = projekt · status (albo samo status), bez opcjonalnego bloku taska. Obowiązuje wariant z opcjonalną nazwą taska między projektem a statusem wg `docs/frontend_ux.md`.

F-4. `/summary`: układ **filtry → zwijany blok „Statystyki” → tabela / paginacja**. Lista z `GET /intervals` (filtry + `page` / `pageSize` z wyborem rozmiaru strony w UI). **Usuń Interval:** button **Usuń** tylko na wierszu **zamkniętego** Interval → modal potwierdzenia (wzorzec `/home` / `/sheets`); otwarty wiersz **bez** Usuń; ten sam `DELETE /intervals/:intervalId` co F-10 (inna powierzchnia). Sukces → toast → refresh listy + refetch „Statystyk” (`GET /statistics/summary`); błąd → toast, lista bez cichego blanku. **Edycja** i **delete** sesji Tracking (`PATCH`/`DELETE /tracking/:trackingId`) **nie** wchodzą do DoD tego etapu (Faza 9). **Statystyki:** domyślnie **zwinięte** (nagłówek + strzałka); etykiety **„Czas pracy”** / **„Przerwy”** / **„Projekty”** (per projekt tylko `work`); dane z BFF → `GET /statistics/summary`; UI **nie** sumuje wierszy listy ani stron; agregat **niezależny** od filtrów / paginacji; cały blok **ukryty** przy pustej historii użytkownika (≥1 interwał ⇒ blok dostępny). **Nie** mylić z F-10 („Statystyki dzienne” na `/home`); **bez** wymogu trasy `/stats`.

**Zmiana względem:** F-4 z „edycja i delete sesji Tracking” jako wymóg bieżącego etapu dla delete na `/summary`. Obowiązuje Usuń Interval; edit/delete Tracking — Faza 9.

**Zmiana względem:** F-4 = tylko filtry + tabela / mutacje bez bloku agregatu; F-10 wyłącznie na `/home`. Obowiązuje zwijane „Statystyki” na `/summary` wg `docs/frontend_ux.md`.

F-5. Dark mode (light/dark) przez **switch w menu użytkownika** (F-18) — nie osobnym toggle w top barze; tokeny CSS spójne dla obu motywów; persystencja bez zmian: `localStorage` (`tt-theme`) + class `dark` na `html`.

**Zmiana względem:** F-5 z „toggle w shellu” poza menu. Obowiązuje switch w dropdownie menu użytkownika wg `docs/frontend_ux.md`.

F-6. Design system v1: Sora (display) + Source Sans 3 (body); **ciepły tool** z accentem terracotta i tokenami z `docs/frontend_ux.md`; gęstość comfortable; slim top bar; shadcn + Tailwind + iconify.

Zmiana względem: wcześniejsze F-6 „neutralny tool” / zakaz cream+terracotta, potem bramka „układ = mockup c jako SoT”. Obowiązuje DS i zachowania z `docs/frontend_ux.md`; mockupy nie są bramką akceptacji układu.

F-7. Docelowo kod UI obszarowy w `features/<obszar>/` zgodnie z `architektura_katalogi_pliki.md`.

F-8. Create / **edit** na `/employers` i `/projects`: nad listą button **Dodaj** (toggle modala); formularz wyłącznie w Dialog (shadcn); submit **Zapisz**. Sukces (create / Edytuj / usuwanie projektu): **toast** (Sonner) → pauza 0,5–0,7 s → zamknięcie modala → refresh stanu widoku. Błąd: toast, modal otwarty. Zamknięcie bez zapisu: **Anuluj** / **×** / klik w overlay; reset formularza przy zamknięciu. Na `/projects`: button **Edytuj** → **ten sam** Dialog co create, **wypełniony** (metadane); Zapisz → `PATCH` **bez** pola `tasks`; Anuluj/×/overlay → bez zapisu; rytm toast jak create. Modal create/edit **`/projects`** (metadane): nazwa (wymagana); switch **„projekt własny”**; select pracodawcy (**opcjonalny**) z pozycją systemową UI **„bez pracodawcy”** na końcu listy; **stack (opcjonalnie)**; **`githubUrl` (opcjonalnie)** — URL repozytorium; puste nie blokuje submit. **Sekcja zadań startowych** — wyłącznie w modalu **create** (nested `tasks[]` w `POST`); lista we własnym obszarze przewijania; stopka modala zawsze widoczna. Enter w otwartej sekcji zadań: dodaje wiersz i ustawia fokus; sekcja zwinięta / Enter poza sekcją: zapis formularza. Pusty wiersz zadania przy zapisie create: odrzucany po cichu. Modal **Edytuj** **nie** zawiera sekcji zadań. Przy switch = true: select ukryty lub wyłączony; submit → BFF z `self: true`. Prezentacja: systemowy `self` → etykieta **„projekt własny”** we wszystkich widokach produktu z F-1 / powiązanych listach; `null` → puste / „—”. Bez osobnego ekranu edit poza modalem; bez wymogu wyświetlania `githubUrl` na wierszu listy poza modalem.

**F-8a. Modal „Zadania” na `/projects`:** osobny Dialog z `components/ui` (nie osobna trasa ani ekran). Trigger: przycisk z **licznikiem aktywnych zadań** na wierszu listy (dane z istniejącej odpowiedzi listy). Zarządzanie zadaniami istniejącego projektu wyłącznie tu. Zapis natychmiastowy per wiersz: `PATCH /projects/:id` z samym `tasks[]` (pełna docelowa lista). Po zapisie modal **zostaje otwarty** (wyjątek od rytmu toast → pauza → auto-zamknięcie). Newest-first (odwrócenie w UI; kolejność API bez zmian). Nowy wiersz na górze; „Usuń” na niezapisanym = odrzut lokalny bez API. Przyciski wiersza: „Usuń” stale w tej samej pozycji; „Zapisz” tylko przy niezapisanych zmianach. Zapisane zadanie: nazwa i opis edytowalne w wierszu. Usunięcie zapisanego: potwierdzenie toastem (wzorzec usuwania projektu), potem soft delete; bez licznika powiązanych wpisów czasu i bez cofania. Wspólny komponent Dialogu **nietknięty** — różnice układu przez klasy z zewnątrz.

**Zmiana względem:** F-8 z „message pod inputem” przy sukcesie/błędzie create. Obowiązuje toast Sonner + ta sama pauza przed close dla create / Edytuj / usuń (wg `docs/frontend_ux.md`).

**Zmiana względem:** F-8 bez wymienionych pól katalogu create `/projects`. Obowiązuje create z możliwością podania opcjonalnego `githubUrl` (i `stack`) wg `docs/frontend_ux.md`.

**Zmiana względem:** pracodawca wymagany w modalu. Obowiązuje: pracodawca nieobowiązkowy + switch „projekt własny” + etykieta prezentacji wg `docs/frontend_ux.md`.

**Zmiana względem:** „bez ekranu edit w tej iteracji” / create-only. Obowiązuje Edytuj w tym samym modalu (metadane) wg `docs/frontend_ux.md`.

**Zmiana względem:** „sekcja tasków — dodawanie w create i edit”. Obowiązuje: zadania startowe tylko w create; zarządzanie zadaniami istniejącego projektu w modalu „Zadania” (F-8a); Edytuj bez sekcji zadań i bez `tasks` w `PATCH`.

**Zmiana względem:** rytm „toast → pauza → auto-zamknięcie” jako reguła bez wyjątków. Obowiązuje ten rytm dla create / Edytuj / usuwania projektu; wyjątek — modal „Zadania” zostaje otwarty po zapisie wiersza.

F-9. Formularz rejestracji (e-mail, hasło, powtórzone hasło) **aktywny w production**; po sukcesie UI na `/` bez sesji (wymóg osobnego logowania — hasłem lub Google). W non-production rejestracja nieaktywna / niedostępna. UI register **komunikuje i egzekwuje** politykę hasła z `docs/auth_security.md` / `SPEC-BEZPIECZENSTWO.md` F-8 (12–32, cyfra, `A-Z`, specjalny z listy); hint polityki zostaje **statyczny inline**; naruszenia / mismatch / błąd API → toast (F-15), nie zastępują hintu; submit niespełniający polityki nie udaje sukcesu. Formularz login: **bez** nowych reguł złożoności.

Zmiana względem: wcześniejsze „Wolno: zakładka rejestracji wyłącznie wizualnie…” oraz „Poza zakresem: … działająca rejestracja”. Obowiązuje aktywny flow register w production wg `docs/frontend_ux.md`.

Zmiana względem: F-9 bez reguł złożoności hasła w UI. Obowiązuje hint / walidacja polityki wyłącznie na register; login UX bez tej normy.

F-14. Na `/` w **production**: CTA **„Zaloguj z Google”** obok formularza login e-mail+hasło (i register). Google jest pierwszorzędną opcją, **nie** jedyną. W **non-production** UI **bez** Google login.

**Zmiana względem:** „Poza zakresem: Google login UI” oraz zakaz traktowania Google jako loginu w v1. Obowiązuje CTA Google w production wg `docs/frontend_ux.md`.

F-10. `/home`: układ **timer → select Projekt/(Task) → blok „Statystyki dzienne” → blok „Interwały dobowe”**. Select Projekt steruje startem; przy starcie — **opcjonalny** select aktywnych (nie soft-deleted) tasków wybranego projektu (brak wyboru nie blokuje startu). Resume **bez** UI wyboru taska. **Statystyki dzienne:** domyślnie **zwinięte** (nagłówek + strzałka; treść po rozwinięciu); etykiety UI: **„Czas pracy”** (suma `work`), **„Przerwy”** (suma `pause`), **„Projekty”** (per projekt tylko suma `work`); odczyt przez BFF z `GET /statistics/day` — UI **nie** sumuje listy feedu; po zdarzeniu SSE feedu dnia → ponowny odczyt agregatu. Cały blok **ukryty** przy pustej bieżącej dobie lokalnej (≥1 interwał ⇒ blok dostępny). **Interwały dobowe:** domyślnie **zwinięte** (ten sam wzorzec collapse); po rozwinięciu — lista interwałów bieżącej doby lokalnej (wszystkie projekty), kolejność newest-first, transport **SSE**; nowa doba = pusta lista. Polling **nie** jest kanonem tej listy. Select Projekt / Task nie filtrują listy. Bez obowiązkowej kolumny / filtra Task w liście, `/summary` ani `/export`. **Dodaj:** button w bloku → Dialog; select **projekt** (must); data dnia lokalnego **tylko informacyjna, nieedytowalna**; timepickery **start** i **end** (oba obowiązkowe); podgląd wyliczonego czasu; submit blokowany przy pustych godzinach albo `start >= end`; **bez** pola Task w formularzu. Rytm create: toast → pauza 0,5–0,7 s → close (jak katalog); błąd (aktywna sesja / overlap) → toast z envelope, modal zostaje. **Usuń:** tylko na wierszu **zamkniętego** interwału → modal potwierdzenia (wzorzec `/sheets`); otwarty odcinek bez Usuń (API i tak odrzuca); sukces → toast; lista / stats przez SSE + refetch — **bez** lokalnego sumowania feedu.

**Zmiana względem:** F-10 Usuń bez rozróżnienia otwarty/zamknięty. Obowiązuje Usuń wyłącznie zamkniętego Interval wg `docs/frontend_ux.md` / `SPEC-KOMUNIKACJA.md`.

**Zmiana względem:** F-10 bez selectu taska przy starcie. Obowiązuje opcjonalny select aktywnych tasków + resume bez UI taska wg `docs/frontend_ux.md`.

**Zmiana względem:** F-10 z `/home` = tylko timer + feed (bez bloku statystyk). Obowiązuje zwijane „Statystyki dzienne” między selectem a feedem, ukrycie przy pustej dobie, źródło = `GET /statistics/day` + refetch po SSE — wg `docs/frontend_ux.md`.

**Zmiana względem:** F-10 z feedem zawsze rozwiniętym pod tytułem „Dzisiaj”. Obowiązuje zwijany blok „Interwały dobowe” oraz etykiety „Czas pracy” / „Przerwy” / „Projekty” — wg `docs/frontend_ux.md`.

**Zmiana względem:** F-10 z feedem / listą dnia tylko do odczytu, bez mutacji z `/home`. Obowiązuje Dodaj + Usuń przy „Interwały dobowe” wg `docs/frontend_ux.md`.

F-11. `/export`: UI filtrów łączonych (`projectId` / `employerId` / zakres dat) + ręczne generowanie wyłącznie **`.xlsx`**.

F-12. `/sheets`: lista ze statusem `active`/`archived` z **paginacją**. UI zawsze woła BFF → `GET /sheets` z query `page` + `pageSize` (tryb paginacji; nie pełna lista bez query). Select `pageSize`: `10` / `25` / `50` / `100`, **domyślnie 25**. Przy `totalPages > 1` — wybór konkretnej strony (select numeru; prev/next jak na `/summary` dozwolone). Delete zgodny z semantyką docs (`active` vs `archived`) — bez zmian. Po Usuń: refresh bieżącej strony z tymi samymi `page`/`pageSize`; jeśli strona pusta a `page > 1` → zejście o 1 stronę i ponowny odczyt.

**Zmiana względem:** F-12 = lista + delete bez kontrolek paginacji / bez wymogu query. Obowiązuje select `pageSize` + nawigacja stron i zawsze tryb paginacji z UI — wg `docs/frontend_ux.md`.

F-13. Shell/nav obejmuje linki do `/home`, `/employers`, `/projects`, `/summary`, `/export`, `/sheets` + **menu użytkownika** (F-17 / F-18). Motyw wyłącznie przez menu (F-5 / F-18) — **bez** osobnego toggle w top barze.

**Zmiana względem:** F-13 z samym „nav + toggle motywu” bez menu użytkownika. Obowiązuje top bar z logo i dropdownem zamiast osobnych buttonów Wyloguj / Połącz z Sheets.

**Zmiana względem:** F-13 z „nav + toggle motywu + menu”. Obowiązuje nav + menu; toggle motywu poza menu usunięty z kanonu.

F-15. Ephemeralne komunikaty sukcesu/błędu w UI (auth login/register, tracking w tym 403, katalog, summary, export, sheets, **ręczne Dodaj / Usuń interwału** z `/home` **oraz** Usuń Interval z `/summary`) idą przez **Sonner** (shadcn; `Toaster` w shellu / root layout). Loading / empty list / etykiety pól oraz statyczny hint polityki hasła pozostają lokalnie w widoku — nie są toastami.

**Zmiana względem:** kanon stałego tekstu pod inputem / w panelu dla ephemeralnego feedbacku (w tym create F-8). Obowiązuje toast wg `docs/frontend_ux.md`.

F-16. Na `/` pola **hasło (login)**, **hasło (register)** i **powtórz hasło** mają przełącznik widoczności (`password` ↔ `text`); domyślnie ukryte. Komponenty: Input + Button (lub Input Group shadcn); ikony zgodne z DS. Bez zmian kontraktu API/BFF.

F-17. Logo w shellu app (po zalogowaniu): poza `/home` → nawigacja do `/home`; na `/home` logo widoczne **bez** nawigacji (nie link do innej trasy).

F-18. Menu użytkownika w slim top barze: trigger = ikona użytkownika (iconify) + login/e-mail zalogowanego (z **`GET /auth/me`** przez BFF / layout) + animowana strzałka (otwarty/zamknięty). Dropdown w kolejności: **switch motywu** (off = `dark`, on = `light`; pod switchem tekst `dark` / `light`; **bez** labela „Motyw”) → **Klucze API** (**aktywne** — otwiera modal zarządzania) → **Połącz z Sheets** → **Wyloguj**. Pozycje (w tym blok motywu) wyrównane do **prawej** krawędzi panelu dropdown. Semantyka Sheets / logout bez zmian względem obecnego produktu — tylko lokalizacja i wyrównanie. Motyw wyłącznie w tym menu (F-5) — **bez** osobnego toggle w top barze.

**Modal „Klucze API”:** trzy stany (zgodne z `docs/frontend_ux.md`; BFF → `GET`/`POST`/`DELETE /api-keys`, tylko cookie — `SPEC-KOMUNIKACJA.md` F-17):

1. **Lista (start):** własne klucze (`keyName`, `createdAt`) + **Usuń** per wiersz **albo** **„Brak kluczy API”**; nad listą **„Dodaj”** (prawo, outline/sm jak **Usuń**); stopka **„Zamknij”**. Przy limicie **3**: bez **Dodaj**, komunikat limitu.
2. **Tworzenie (po „Dodaj”):** pusty input `keyName`; stopka **„Wygeneruj klucz”** (disabled przy pustej nazwie).
3. **Po create:** lista + jednorazowy plaintext + **„Kopiuj do schowka”**; **bez** inputu / **Dodaj** / **Wygeneruj**; stopka **„Zapisz”** zamyka modal.

**Zmiana względem:** wcześniejszy opis shella z theme/logout i osobnymi buttonami Wyloguj / Połącz z Sheets w top barze. Obowiązuje menu użytkownika wg `docs/frontend_ux.md`.

**Zmiana względem:** F-18 bez wskazania źródła loginu. Obowiązuje odczyt z `GET /auth/me` (`SPEC-KOMUNIKACJA.md`).

**Zmiana względem:** F-18 z toggle motywu poza menu oraz kolejnością bez switcha. Obowiązuje switch w dropdownie (nad Klucze API) + alignment do prawej wg `docs/frontend_ux.md`.

**Zmiana względem:** F-18 „Klucze API” disabled / bez modala. Obowiązuje aktywny modal z limitem 3.

**Zmiana względem:** F-18 z formularzem nazwy + „Wygeneruj klucz” widocznymi od otwarcia oraz inputem po create. Obowiązuje trzy stany: lista (**Dodaj** / **Zamknij**) → create (input + **Wygeneruj klucz**) → reveal (plaintext + **Kopiuj** + **Zapisz** bez formularza).

F-19. Document title (`metadata.title`) dla tras `(app)` z F-1 (po zalogowaniu): `/home` → `Tracking - Tracking App`; `/employers` → `Pracodawcy = Tracking App`; `/projects` → `Projekty = Tracking App`; `/summary` → `Podsumowanie = Tracking App`; `/export` → `Eksport = Tracking App`; `/sheets` → `Arkusze = Tracking App`. Szablon `{Widok} = Tracking App`; wyjątek `/home` jak wyżej. Trasa `/` **poza** tym wymaganiem. Norma dotyczy wyłącznie tytułu zakładki — **bez** wymogu zmiany widocznych `<h1>` ani etykiet nav.

**Zmiana względem:** brak wymogu document title w SPEC-FRONTEND. Obowiązuje kanon z `docs/frontend_ux.md`.

F-20. **Bramki sesji UI** (`/` i layout `(app)`) — ta sama polityka co `SPEC-BEZPIECZENSTWO.md` F-11 / `docs/frontend_ux.md` / `docs/auth_security.md`:

| Stan | Gate `/` | Gate `(app)` |
|------|----------|--------------|
| Brak cookies sesji | Formularz logowania | Redirect na `/` |
| Żywy access (`GET /auth/me` OK) | Redirect na `/home` (bez zbędnego refresh) | Wejście do shellu |
| Sam `tt_refresh` (lub access nieważny + refresh) | BFF odnawia (`/api/auth/refresh-redirect`); **dopiero po sukcesie** `/home` | Ta sama ścieżka odnowienia |
| Fail / martwa sesja | Clear `tt_*` (+ bounce) → login na `/` | Clear → redirect na `/` |

- **Cele redirect (v1):** sesja ważna → zawsze `/home`; nieważna → zawsze `/`. Bez zapamiętywania ścieżki powrotu.
- **Zakaz pętli** `/` ↔ `(app)` ↔ `refresh-redirect` na samym „jest cookie”. Obecność `tt_refresh` **nie** wystarcza do natychmiastowego `/home`.

**Zmiana względem:** brzmienie pozwalające (implicit) wejść do apki / `/home` po samym `has(tt_access|tt_refresh)`. Obowiązuje walidacja / odnowienie + clear przy fail.

F-21. **Pływający box interwału** na trasach `(app)` **poza** `/home`: powierzchnia `position: fixed` w **prawym dolnym** rogu viewportu — info o segmencie + sterowanie trackingiem. **Brak** boxa na `/` oraz na `/home` (także w idle). Panel timer-first na `/home` (F-3 / F-10) **bez zmian**.

- **Stany UI:** **otwarty** / **zminimalizowany**. Toggle minimize/expand = osobna kontrolka boxa — **nie** pause/resume.
- **Otwarty:** treść = projekt; task (opcjonalnie, gdy wybrany); typ interwału; czas **bieżącego segmentu** (jak F-3). Sterowanie 1:1 z `/home`: select Projekt/(Task) + Start / Pause / Resume / Stop; selecty Projekt i Task **mogą** stać **obok siebie**.
- **Zminimalizowany:** widoczne: nazwa projektu, typ interwału, czas segmentu; **wszystkie** buttony sterowania widoczne; `disabled` wg sesji **1:1** z `/home`.
- **Pamięć expand/collapse:** `sessionStorage`; przy braku zapisu / pierwszym wejściu: **desktop = otwarty**, **mobile = zminimalizowany**. Breakpoint = ten sam co shell / DS v1 (Tailwind `md` w shellu).
- **API / BFF:** te same komendy co `/home`; **bez** nowych endpointów; F-2 bez zmian sensu (zero reguł domenowych w BFF).

**Zmiana względem:** norma, że tracking UI jest wyłącznie panelem na `/home` (F-3 / F-10). Obowiązuje dodatkowy box na pozostałych trasach `(app)` wg `docs/frontend_ux.md`.

## Norma implementacji

### Wzorce i decyzje

- Hooki do stanu i wywołań BFF; typy w `*.types.ts`.
- Shell: slim top bar z nav do sześciu widoków + menu użytkownika (logo F-17, dropdown F-18 z switchem motywu i aktywnym modalem kluczy API; DS v1); bez osobnego toggle motywu w top barze; na trasach `(app)` poza `/home` — pływający box interwału (F-21).
- Pływający box (F-21): montaż w shellu / layoutcie app; widoczność wg trasy; `sessionStorage` expand/collapse; te same komendy BFF co panel `/home`.
- Bramki `/` i `(app)`: wspólna definicja sesji ważnej / martwej; clear przy fail; cele `/home` vs `/` (F-20).
- Komunikat błędu aktywnej sesji mapowany z envelope API (403).
- Układ i tokeny kolorów **zgodne** z DS w `docs/frontend_ux.md` — nie równoległy zestaw barw „na oko”.
- Create / edit katalogu: Dialog z `components/ui`; bez inline create/edit na stronie; `/projects` Edytuj = ten sam modal co create (prefill metadanych); zadania istniejącego projektu = osobny Dialog „Zadania” (F-8a).
- Interwały dobowe (feed dnia): EventSource / SSE zgodnie z `SPEC-KOMUNIKACJA.md`; collapse lokalny w sesji widoku; bez pollingu jako kanonu; Dodaj = Dialog + timepickery; Usuń = confirm jak `/sheets`.
- Statystyki dzienne: odczyt agregatu przez BFF; collapse lokalny w sesji widoku; refetch po zdarzeniu SSE (także po ręcznym create/delete).
- Statystyki na `/summary`: odczyt `GET /statistics/summary` przez BFF; collapse lokalny; niezależne od filtrów listy; ukrycie przy pustej historii; refetch po Usuń Interval (F-4).
- Usuń Interval na `/summary`: ten sam endpoint co F-10; modal + toast; refresh listy — bez wymogu `DELETE /tracking`.
- Start trackingu: opcjonalny select aktywnych tasków; resume bez wyboru taska.
- Linia kontekstu pod licznikiem (F-3): opcjonalny blok nazwy taska z `taskId` stanu panelu; bez odczytu taska z payloadu sesji.

### Wolno

- Persystować preferencję dark mode w `localStorage` (lub równoważne).
- Używać wspólnych komponentów shadcn w `components/ui` (w tym Dialog do create katalogu oraz Sonner / `Toaster` w layout).
- Stopniowo przenosić panele ze stanu wyjściowego do `features/*`.
- Traktować `docs/mockups/` jako podpowiedź historyczną przy implementacji DS — bez wymogu 1:1 z plikami mockupów.
- Pozostawić UI rejestracji i Google login nieaktywne w non-production (spójnie z F-9 / F-14 / decyzją production-only).

### Nie wolno

- Wołać Nest, Prisma, workera ani Google bezpośrednio z klienta przeglądarki z pominięciem BFF (wyjątek techniczny: podłączenie SSE do API przy zachowaniu auth cookie — bez reguł domenowych w kliencie).
- Implementować przejść sesji trackingu wyłącznie w React jako SSOT.
- Pomijać paginacji na `/summary` albo hardcodować nieskończoną listę bez `page`/`pageSize`.
- Hardcodować nieskończoną listę na `/sheets` bez `page`/`pageSize` (F-12 wymaga trybu paginacji z UI).
- Wprowadzać drugiego zestawu fontów/kolorów poza tokenami DS bez aktualizacji `frontend_ux.md`.
- Wymagać zgodności układu z plikami w `docs/mockups/` jako SoT / bramki akceptacji.
- Wymagać unit testów komponentów jako bramki v1 (`docs/testy.md`).
- Wdrażać fioletowego gradientu AI ani drugiego accentu konkurującego z terracotta v1.
- Trzymać formularz create employers/projects jako inline na stronie zamiast w modalu (F-8).
- Zmieniać wspólny komponent Dialogu w `components/ui` wyłącznie pod układ modalu „Zadania” / create `/projects` (różnice tylko klasami przekazanymi z zewnątrz — F-8a).
- Zarządzać zadaniami istniejącego projektu poza Dialogiem „Zadania” (osobna trasa, ekran lub sekcja w modalu Edytuj — F-8 / F-8a).
- Wracać do message pod inputem jako kanonu create katalogu ani ephemeralnego feedbacku sukcesu/błędu po F-8 / F-15.
- Traktować disabled submit rejestracji jako kanon produktu w production (F-9).
- Ustawiać sesję / cookies po samym sukcesie rejestracji — wymagane osobne logowanie.
- Uznawać polling za kanon feedu dnia na `/home`.
- Sumować feed dnia lokalnie zamiast odczytu `GET /statistics/day` dla bloku „Statystyki dzienne”.
- Sumować wiersze tabeli `/summary` / strony paginacji zamiast odczytu `GET /statistics/summary` dla bloku „Statystyki”.
- Wymagać `DELETE /tracking/:trackingId` do spełnienia Usuń na wierszu tabeli `/summary` (F-4 = Usuń Interval).
- Sumować lokalnie Statystyki po Usuń Interval zamiast refetch `GET /statistics/summary`.
- Wprowadzać trasę `/stats` jako wymóg tego etapu (F-10 = blok dzienny na `/home`; F-4 = blok „Statystyki” na `/summary`).
- Oferować eksport w formatach innych niż `.xlsx` jako część v1.
- Traktować Google login jako jedyny sposób logowania w production (F-14 wymaga fallbacku formularza).
- Pokazywać CTA Google login w non-production.
- Trzymać osobne buttony **Wyloguj** i **Połącz z Sheets** w top barze jako kanon (zamiast pozycji w menu użytkownika — F-18).
- Trzymać osobny toggle motywu w top barze jako kanon (motyw wyłącznie w menu — F-5 / F-18).
- Traktować pozycję **Klucze API** jako disabled placeholder bez modala (F-18: aktywny flow wymagany).
- Pokazywać plaintext klucza poza jednorazowym podglądem po create albo omijać komunikat limitu 3.
- Pokazywać input nazwy / **„Wygeneruj klucz”** na starcie modala albo po create (obok boxa plaintext) zamiast flow **Dodaj** → create → reveal + **Zapisz** (F-18).
- Redirectować na `/home` wyłącznie na podstawie obecności `tt_refresh` / `tt_access` bez me OK lub udanego odnowienia (F-20).
- Dopuszczać pętlę redirectów `/` ↔ `(app)` ↔ refresh przy martwej sesji / fail refresh (F-20).
- Zapamiętywać ścieżkę powrotu poza `/home` jako wymóg v1 (F-20: cele proste `/home` vs `/`).
- Montować pływający box interwału na `/` lub `/home` (F-21: brak na tych trasach).
- Traktować minimize/expand boxa jako pause/resume trackingu (F-21).
- Wprowadzać nowych endpointów trackingu wyłącznie pod box (F-21 / F-2).

### Zatwierdzony stack (obszar)

- Next.js (App Router), React, Tailwind, shadcn/ui (w tym Sonner), iconify/react, Zod.
- Fonty: Sora, Source Sans 3 via `next/font`.
- Palette / layout: tabela tokenów i DS w `docs/frontend_ux.md` (mockupy = wzór startowy, nie SoT).
- SSE (EventSource) dla feedu dnia.

## Kryteria akceptacji

- [ ] Zalogowany user nawiguje `/home` ↔ `/employers` ↔ `/projects` ↔ `/summary` ↔ `/export` ↔ `/sheets`.
- [ ] Pause/resume resetuje widoczny licznik segmentu; `/home` ma dominantę timera wg DS v1, zwijany blok „Statystyki dzienne” (ukryty przy pustej dobie; metryki z BFF/`GET /statistics/day`; refetch po SSE) oraz zwijany blok „Interwały dobowe” (SSE, newest-first, wszystkie projekty bieżącej doby; domyślnie zwinięty).
- [ ] `/summary` zmienia stronę i `pageSize` z widocznym efektem na liście (API paginuje); Usuń widoczny na zamkniętym Interval, brak na otwartym; Usuń → modal → toast; po sukcesie lista i „Statystyki” spójne (refresh + refetch); brak regresji Usuń na `/home`; pod filtrami zwijany blok „Statystyki” (domyślnie zwinięty; ukryty przy pustej historii; metryki z BFF/`GET /statistics/summary`; bez sumowania tabeli; niezależny od filtrów); etykiety „Czas pracy” / „Przerwy” / „Projekty”.
- [ ] `/export` generuje `.xlsx` z wybranymi filtrami; `/sheets` pokazuje statusy i delete; zmiana `pageSize` / strony ma widoczny efekt na liście (API paginuje); UI zawsze wysyła `page`+`pageSize`; po Usuń refresh z regułą pustej strony (`page > 1` → zejście o 1).
- [ ] Switch motywu w menu użytkownika przełącza tokeny na `html` / root (w tym primary terracotta light/dark); off = `dark`, on = `light`; etykieta wartości pod switchem.
- [ ] BFF nie zawiera logiki max-1-sesji ani enqueue Sheets.
- [ ] Tokeny primary / tła są zgodne z tabelą w `docs/frontend_ux.md`, nie z domyślnym szablonem shadcn „purple”.
- [ ] Na `/employers` i `/projects`: **Dodaj** otwiera/zamyka modal; create/edit tylko w Dialog; **Zapisz**; sukces (create / Edytuj / usuń): toast + pauza 0,5–0,7 s + close + refresh; błąd: toast, modal otwarty; Anuluj/×/overlay zamyka bez zapisu i resetuje formularz.
- [ ] `/projects`: **Edytuj** otwiera ten sam Dialog wypełniony (metadane); Zapisz → PATCH bez `tasks`; zamknięcie bez zapisu; **brak** sekcji zadań w modalu Edytuj.
- [ ] Modal create `/projects`: opcjonalne `stack` / `githubUrl`; puste `githubUrl` nie blokuje submit; sekcja zadań startowych z przewijaniem i widoczną stopką; Enter w sekcji dodaje wiersz; pusty wiersz przy zapisie odrzucany po cichu.
- [ ] Modal create/edit `/projects`: switch „projekt własny”; select z „bez pracodawcy” na końcu; pracodawca nieobowiązkowy; etykieta „projekt własny” dla systemowego `self`.
- [ ] `/projects`: przycisk z licznikiem aktywnych zadań na wierszu otwiera Dialog „Zadania”; zapis per wiersz (`PATCH` z samym `tasks[]`); modal zostaje otwarty po zapisie; newest-first; nowy wiersz na górze; „Zapisz” tylko przy dirty; usunięcie zapisanego z potwierdzeniem toastem + soft delete.
- [ ] `/home`: opcjonalny select aktywnych tasków przy starcie (nie blokuje startu bez wyboru); resume bez UI taska; układ timer → select → statystyki → interwały dobowe; oba bloki domyślnie zwinięte.
- [ ] Linia kontekstu pod licznikiem: bez taska → `projekt · status {status}` (lub samo `status {status}`); z wybranym `taskId` → `projekt · task · status {status}`; przy running/paused nazwa taska nadal z `taskId` stanu panelu (bez odczytu z payloadu sesji).
- [ ] Blok „Interwały dobowe”: Dodaj → Dialog (projekt must, data informacyjna, timepickery, podgląd czasu); walidacja blokuje `start >= end` / puste godziny; bez Task w formularzu; Usuń tylko zamknięty → confirm jak sheets; po sukcesie lista i stats odzwierciedlają zmianę bez lokalnego sumowania feedu.
- [ ] Blok „Statystyki dzienne” nie sumuje feedu lokalnie; przy braku interwałów doby jest ukryty; etykiety „Czas pracy” / „Przerwy” / „Projekty”; brak regresji względem bloku „Statystyki” na `/summary`.
- [ ] Blok „Statystyki” na `/summary` nie sumuje listy lokalnie; przy braku interwałów w historii jest ukryty; nie zależy od filtrów tabeli.
- [ ] Typowe sukcesy/błędy paneli (auth, tracking, katalog, summary, export, sheets, ręczne Dodaj/Usuń dnia, Usuń Interval z `/summary`) idą przez toast Sonner; loading/empty pozostają lokalne.
- [ ] W production formularz rejestracji (e-mail, hasło, powtórzone hasło) jest aktywny; komunikuje politykę hasła (12–32 + klasy); po sukcesie UI na `/` bez sesji.
- [ ] Submit register z hasłem poniżej polityki nie udaje sukcesu (toast / odrzucenie); hint polityki pozostaje inline.
- [ ] Na `/` trzy pola haseł (login, register, powtórz hasło) mają działający toggle show/hide; domyślnie ukryte.
- [ ] Login UI bez nowych reguł złożoności hasła.
- [ ] W non-production rejestracja nieaktywna / niedostępna; brak CTA Google login.
- [ ] W production na `/` widoczne CTA „Zaloguj z Google” oraz formularz login/register (fallback).
- [ ] Logo: poza `/home` prowadzi do `/home`; na `/home` widoczne bez nawigacji.
- [ ] Top bar bez osobnych buttonów Wyloguj / Połącz z Sheets i bez osobnego toggle motywu; menu użytkownika z kolejnością: switch motywu → Klucze API (aktywne → modal) → Połącz z Sheets → Wyloguj; pozycje wyrównane do prawej krawędzi panelu.
- [ ] Modal „Klucze API”: start = lista / „Brak kluczy API” + Dodaj + Zamknij; po Dodaj = input + Wygeneruj klucz; po create = lista + plaintext + Kopiuj + Zapisz (bez formularza); przy 3 kluczach bez Dodaj + komunikat limitu.
- [ ] Sześć tras `(app)` ma `metadata.title` zgodny z F-19 / `docs/frontend_ux.md` (w tym wyjątek `/home`).
- [ ] Gate `/`: żywy access → `/home`; sam refresh → odnowienie, dopiero po sukcesie `/home`; fail → clear + login; brak auto-`/home` na samym `tt_refresh` (F-20).
- [ ] Gate `(app)` spójny z F-20 / F-11: martwa sesja → clear → `/`; brak pętli redirectów.
- [ ] Pływający box interwału: widoczny na trasach `(app)` poza `/home`; **brak** na `/` i `/home`; prawy dolny róg; stany otwarty/zminimalizowany + toggle; timer = czas segmentu; disabled buttonów 1:1 z `/home`; `sessionStorage` + default desktop otwarty / mobile zminimalizowany (breakpoint shell / DS v1) (F-21).

## Poza zakresem

- i18n, osobny brand book, RBAC.
- Visual regression / Storybook jako wymóg v1.
- Edycja plików w `docs/mockups/` jako warunek zmiany układu.
- Formaty eksportu inne niż `.xlsx`; polling / WebSocket jako kanon feedu `/home`.
- Alert Dialog jako zamiennik toastów; drugi system powiadomień poza Sonner.
- Obowiązkowa kolumna / filtr Task w UI `/summary`, feedzie `/home` lub `/export`.
- Osobny ekran edit projektu poza modalem Dialog.
- Trasa `/stats`, wykresy i zaawansowane filtry historii w tym etapie.
