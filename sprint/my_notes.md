## Time Tracking APP ##

Aplikacja do śledzenia czasu pracy nad poszczególnymi projektami realizowanymi na własne potrzeby lub na potrzeby pracodawcy. Aplikacja ma wykorzystywać istniejący serwer MCP, aby możliwe było zarządzanie trackingiem z poziomu narzędzi takich, jak Claude Code lub Cursor IDE.

Ponadto istotna jest integracja z Google Sheets API w celu zapisywania informacji o przepracowanych godzinach do arkusza dedykowanego danemu projektowi (tworzenie nowych arkuszy i aktualizacja istniejących). 

# Założenia i koncepcja #
Aplikacja standalone służąca do śledzenia czasu pracy z identyfikacją nazwy projektu i zleceniodawcy dla którego realizowane jest zlecenie (własne potrzeby lub nazwa pracodawcy).

Aplikacja ma udostępniać API, z którego bezpośrednio będzie korzystać warstwa frontendowa i serwer MCP.

Śledzenie czasu pracy nad konkretnym projektem ma być realizowane w tle (zamknięcie frontendu != zakończenie trackingu).

Żródłem prawdy jest wyłącznie baza danych projektu.

Z projektem i API, które wystawia będzie zintegrowany nowy moduł istniejącego serwera MCP. Dzięki tej integracji ma być możliwe:

- zarządzanie trackingiem z poziomu narzędzi takich, jak Claude Code lub Cursor IDE,

- dodawanie i usuwanie projektóœ i pracodawców zapisanych w bazie danych projektu.

- pobieranie informacji z bazy do kontekstu agenta AI.

W projekcie konieczna jest integracja z Google Sheets API. Zakończona sesja trackingu ma wylądować w wierszu w dedykowanym arkuszu Google. Integracja realizowana w celach analitycznych i dla uproszczenia rozliczeń z potencjalnym pracodawcą (udostępnienie arkusza Google zamiast przesyłania plików). Google sheets API nie jest źródłem prawdy, a jedynie adapterem integracyjnym. 

Projekt wyłącznie do użytku prywatnego, jeden user w instancji. Z aplikacji nie będzie korzystać wielu użytkowników.

# Stack #

Repo: pnpm workspaces monorepo bez turbo

Baza danych: PostgreSql

Frontend: Next.js + warstwa BFF, shadcn, iconify/react, zod, tailwindcss

Backend i async worker: Nestjs, prisma, PasswordHasher z @nestjs/authentication, pg-boss, pino,uuid, google-auth-library, googleapis, class-transformer, class-validator, zod

# Procesy #

1. api - główny proces backendowy projektu, komendy start/stop/pause/resume + CRUD

2. worker - zadania asynchroniczne(tworzenie arkusza, usuwanie arkusza, dodawanie wierszy do arkuszy, retry)

3. frontend - cienka warstwa frontendowa komunikująca się wyłącznie z API za pomocą cienkiej warstwy BFF (proxy do api, bez reguł biznesowych poza podstawową walidacją danych)

# API #

metody auth + zarządzanie trackingiem + crud + endpointy health i /metrics dla prometheus

# AUTH #

login + hasło, sesja: jwt w cookie projektowym, refresh token, do rozważenia "Logowanie z google", właścicielem google sheets będzie zalogowany użytkownik. OAuth Google jest osobnym mechanizmem nie powiązanym z auth do UI.

# MCP #

Nowy moduł serwera: https://github.com/matej2314/mateo2314_mcp_server. Komunikacja z MCP z wykorzystaniem unikalnego klucza w nagłówku. Więcej detali przy tworzeniu dedykowanego modułu w osobnym repozytorium.

# Encje i relacje#

1. user -

2. tracking

3. employer - wartości: self lub nazwa firmy 

4. project - wartości: nazwa projektu, stack, pracodawca, opcjonalny link do githuba

5. sheet (spreadsheetId, spreadsheetUrl) - tworzony przy dodawaniu projektu

6. tracking_interval (child entity względem tracking)

Relacje:

1. Jeden user => wiele projektów.
2. Jeden projekt => jeden employer
3. jeden employer => wiele projektów
4. jeden sheet => jeden projekt
5. jeden user => wiele employer
6. jeden tracking => jeden projekt
7. jeden tracking => wiele tracking_intervals

## Walidacja danych ##

1. Podstawowa walidacja w BFF

2. W api i workerze class-validator i class-transformer na granicy HTTP (Nest DTO). 

# Frontend #

nextjs, shadcn, warstwa bff, walidacja na froncie

obowiązkowo licznik czasu pracy/pauzy w adekwatnym widoku; jeden timer zmieniający stan w zależności od stanu sesji; bazowo czas pracy => rozpoczęcie pauzy = reset licznika, zmiana stanu i odliczanie czasu pauzy; po resume powrót do interfejsu "praca" ze zresetowanym do 0 licznikiem (liczymy czas nowego segmentu pracy)

# Reguły trackingu #

1. tylko jedna aktywna sesja w tym samym czasie, przy kolejnym requeście tego samego usera -> 403 + komunikat na froncie

2. start/stop/pause/resume z poziomu UI i MCP (pause/resume to operacje na sesji, nie osobne encje API)

3. czasy w DB i MCP w  ISO-8601 UTC, UI/adapter Sheets - formatowanie prezentacyjne (DD-MM-RRRR)

4. czas pracy sesji = suma tracking_interval (endedAt - startedAt); otwarty interval (endedAt = null) liczony do now przy statusie; max jeden otwarty interval na tracking

5. start => tracking + pierwszy interval; pause => domknięcie otwartego interval; resume => nowy interval; stop => domknięcie otwartego interval + stoppedAt na tracking

# SHEETS #

1. Arkusz powstaje automatycznie po dodaniu projektu i usuwany jest w momencie kiedy z poziomu API usuwany jest projekt. Arkusze na start są jedynym mechanizmem raportowania czasu pracy.

2. Zapis do arkusza jest efektem ubocznym. W momencie zatrzymania trackingu => sync z sheets.

3. Model tabeli sheet: kolumny id (uuid wiersza w bazie), projectId, spreadsheetId, spreadsheetUrl, syncedAt, createdAt, updatedAt

## TRACKING ##

Rekord tabeli tracking (trackingItem): id (uuid rekordu/wpisu), projectId, startedAt, stoppedAt, isSynced (true/false), updatedAt, createdAt.

## TRACKING_INTERVAL ##

Rekord tabeli tracking_interval (odcinek pracy, child tracking): id (uuid rekordu), trackingId, startedAt, endedAt (nullable = trwa praca). Cascade przy usunięciu tracking. Brak syncu intervali do Sheets — do arkusza trafia wynik sesji po stop.


## Employer ##

Tabela z kolumnami: id (uuid wiersza), name, updatedAt, createdAt.

# Observability #

pino + metryki prometheus na endoincie /metrics + dashboard grafana

# Deployment #

Dockerfile per proces + docker-compose.yml w root,

deployment z wykorzystaniem istniejącego pipeline jenkins (github webhook) na zewnętrznym serwerze VPS

# Development #

skrypty dev:stack:up i dev:stack down (w root package.json) stawiajace projekt w kontenerach docker z dedykowaną bazą danych (opcjonalny seed)

# Architektura #

1. Procesy: worker, api, frontend

2. frontend komunikuje się wyłącznie z api

3. api komunikuje się z workerem i frontendem

4. root_repo/packages zawiera elementy wspólne dla wszystkich aplikacji: definicje typów, współdzieloną logikę bez walidacji zod i class-validator

# Proces developmentu #

1. Start od skilli sprint-* do momentu utworzenia PoC z mockowanym adapterem Google Sheets (proste demo). Granica kolejnych iteracji będzie ustalana po prześciu na "owner workflow".

2. Po stworzeniu stabilnego PoC => przejście na skille "owner workflow"