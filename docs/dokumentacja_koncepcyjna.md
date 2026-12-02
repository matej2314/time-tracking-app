---
wersja: 3
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-02
---

# Dokumentacja koncepcyjna — Time Tracking App

## Cel produktu

**Time Tracking App** to prywatna aplikacja do śledzenia czasu pracy nad projektami realizowanymi na własne potrzeby albo na rzecz pracodawcy. Użytkownik identyfikuje pracę przez **nazwę projektu** i **zleceniodawcę** (`self` albo nazwa firmy).

Najważniejsza wartość:

- **Sesja w tle** — zamknięcie frontendu nie kończy trackingu; źródłem prawdy jest wyłącznie baza danych.
- **Jedno API** dla warstwy UI oraz przyszłego klienta MCP (narzędzia AI / IDE), bez logiki biznesowej w cienkim BFF.
- **Arkusz Google per projekt** jako efekt uboczny po zakończeniu sesji — uproszczenie rozliczeń i analityki, bez zastępowania bazy.

Stan wyjściowy repozytorium to działający monorepo (api, worker, frontend, PostgreSQL) z auth, trackingiem, CRUD oraz mockowanym adapterem Sheets. Docelowa wersja produktu domyka pełną funkcjonalność według założeń poniżej — nie „domknięcie demo”.

## Dla kogo jest system

| Segment | Potrzeba |
|---------|----------|
| **Właściciel instancji (jedyny użytkownik)** | Start/pauza/wznowienie/stop pracy nad projektem; zarządzanie projektami i pracodawcami; podgląd historii intervali i podsumowań. |
| **Warstwa UI (Next.js + BFF)** | Cienki klient HTTP do API: walidacja wejścia, proxy, licznik segmentowy, widoki zarządzania i podsumowania. |
| **Przyszły klient MCP (osobne repozytorium)** | Te same operacje trackingu i CRUD oraz odczyt kontekstu z bazy — przez API z unikalnym kluczem w nagłówku. |
| **Integracja Google Sheets** | Automatyczny arkusz przy projekcie; wiersz z wynikiem sesji po stop; właścicielem arkuszy jest zalogowany użytkownik (OAuth Sheets ≠ login UI). |

Instancja jest **jednoużytkownikowa**: brak multi-tenancy i multi-user UX. Model `user` istnieje pod auth — max **1** konto. W **production** pierwszy (i jedyny) użytkownik powstaje przez rejestrację e-mail + hasło; w **dev** bootstrap bez zmian (seed).

## Zakres produktu (pierwsza kompletna wersja)

### Rdzeń domenowy

- Auth UI: login + hasło, sesja JWT w cookie projektowym, refresh token; w production — jednorazowa rejestracja pierwszego użytkownika (e-mail + hasło, bez sesji po register).
- Tracking: `start` / `stop` / `pause` / `resume`; maksymalnie jedna aktywna sesja (kolejny start → 403 + komunikat w UI).
- Czas pracy sesji = suma intervali pracy; czasy w DB w ISO-8601 UTC; UI i arkusze — formatowanie prezentacyjne.
- Encje i relacje: użytkownik, pracodawca, projekt, arkusz (sheet), tracking, tracking interval.
- Interwały z typem **`work` | `pause`**: tabela intervali jest logiem sesji (praca–przerwa–praca…); typ zapisywany wraz z rekordem.
- Widok podsumowania pracy: tabela (projekt, pracodawca, typ interwału, czas, data) z filtrami (projekt, pracodawca, typ, dzień lub przedział dat).
- Obowiązkowa zmiana layoutu aplikacji względem stanu wyjściowego UI.
- CRUD projektów i pracodawców; arkusz tworzony przy dodaniu projektu, usuwany przy usunięciu projektu.

### Integracje i jakość w zakresie

- **Prawdziwy Google Sheets + OAuth Sheets** — port/adapter; synchronizacja po stop obejmuje wyłącznie segmenty / wynik pracy (nie pauzy jako osobne wiersze rozliczeniowe, o ile kontrakt syncu tego nie wymaga inaczej w detalach technicznych).
- **API gotowe pod MCP** — kontrakt HTTP używalny przez zewnętrzny klient z kluczem w nagłówku; implementacja modułu MCP **nie** jest częścią tego repozytorium.
- **Testy E2E** jako element poprzeczki jakości produktu.
- Utrzymanie monorepo (pnpm workspaces, bez turbo): procesy **api**, **worker**, **frontend**; wspólne typy/logika w `packages/` bez Zod i class-validator.
- Docker per proces + compose + skrypty lokalnego stacku z możliwością seedu.

### Założenia jakości / DX przy dojściu do kompletnego produktu

Bez osobnych „feature’ów produktowych”, ale jako oczekiwany stan kodu:

- wydzielony moduł logowania (zamiast luźnego pliku loggera w api),
- ConfigModule w api,
- na froncie: grupowanie stanu, logika w hookach, typy w `*.types.ts` (współdzielone w shared procesu),
- przegląd delete / powiązań sheet–project, guardy z `APP_GUARD`, poprawny refresh sesji, wspólny obiekt błędu.

## Poza zakresem (świadomie później lub poza tym repo)

| Temat | Status |
|-------|--------|
| Dashboard Grafana | Później (pino + `/metrics` pozostają w zakresie observability bazowej) |
| Logowanie Google w UI | Później |
| Deploy tej aplikacji przez istniejący pipeline Jenkins na VPS | Później (pipeline istnieje; dopięcie poza pierwszą kompletną wersją w tym dokumencie) |
| Implementacja serwera / modułu MCP | Osobne repozytorium |
| Multi-user / multi-tenancy | Poza produktem |
| Google Sheets jako źródło prawdy | Poza produktem |

## Główne założenia

1. **Baza danych = jedyne źródło prawdy** — Sheets i UI są konsumentami / adapterami.
2. **Trzy procesy aplikacyjne** — api (HTTP + komendy trackingu i CRUD), worker (async: create/delete arkusza, sync wierszy, retry), frontend (BFF → api; bez reguł biznesowych poza podstawową walidacją).
3. **Tracking w tle** — lifecycle sesji nie zależy od otwartego UI.
4. **Jeden timer w UI** — przy pauzie reset i odliczanie pauzy; przy resume reset i odliczanie **bieżącego segmentu pracy**, nie sumy sesji (suma zostaje regułą domenową / DB / sync).
5. **OAuth Sheets ≠ auth UI** — osobny mechanizm; właścicielem arkuszy jest użytkownik aplikacji.
6. **Fail-soft na efekcie ubocznym Sheets** — niepowodzenie syncu nie unieważnia zatrzymanej sesji w DB; dostarczenie jest asynchroniczne (kolejka + odzyskiwanie).

## Słownik skrótowy

| Pojęcie | Znaczenie |
|---------|-----------|
| Tracking | Sesja pracy nad jednym projektem (od start do stop) |
| Interval | Odcinek `work` lub `pause` w ramach trackingu |
| Employer | Zleceniodawca: `self` albo nazwa firmy |
| Sheet | Metadane arkusza Google powiązanego 1:1 z projektem |
| BFF | Cienka warstwa Next.js proxy/walidacja przed API |
| MCP | Zewnętrzny klient AI/IDE korzystający z API |

Szczegóły pojęć: `dictionary.md`. Struktura systemu: `architektura.md`. Auth: `auth_security.md`. Sheets: `sheets_integracja.md`. UI: `frontend_ux.md`. Spis: `README.md`.

## Kryteria sukcesu pierwszej kompletnej wersji

- Użytkownik prowadzi sesję start → pause → resume → stop; w DB powstaje ciąg intervali `work`/`pause`; UI pokazuje licznik segmentowy zgodnie z regułami.
- Po stop wiersz trafia do prawdziwego arkusza Google projektu (OAuth Sheets działa end-to-end).
- Widok podsumowania filtruje historię po projekcie, pracodawcy, typie interwału i dacie.
- API pozwala wykonać tracking i CRUD w sposób używalny dla przyszłego klienta MCP (klucz w nagłówku).
- Zamknięcie przeglądarki nie kończy aktywnej sesji; drugi start przy aktywnej sesji kończy się 403.
- Suite obejmuje m.in. typy, lint, unit, integrację API oraz E2E na krytycznej ścieżce.
