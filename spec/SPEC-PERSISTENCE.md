---
wersja: 12
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-13
---

# SPEC — Persistence

## Cel / zakres względem dokumentacji

Norma magazynu stanu, właściciela schematu i użycia Prisma w monorepo. Kontekst: `docs/architektura.md`, `docs/dokumentacja_koncepcyjna.md`, `docs/sheets_integracja.md`, `docs/auth_security.md`. Model domenowy (encje, intervale `work`/`pause`, statusy Sheet) opisany koncepcyjnie w docs — tu egzekwowalne reguły implementacji DB.

## Wymagania

F-1. Jedynym źródłem prawdy stanu aplikacji jest **PostgreSQL** dostępny przez **Prisma**.

F-2. Właściciel schematu i migracji to pakiet **`packages/db`** (jeden `schema.prisma`, jeden katalog migracji). Procesy api i worker **nie** utrzymują osobnych schematów.

F-3. Encje minimalne: user, employer, project, **task**, sheet, tracking, tracking_interval, **ApiKeys** — z relacjami zgodnymi z koncepcją (m.in. Sheet `active` ↔ project 1:1; Project → wiele Task; tracking → wiele intervali; Interval opcjonalnie N:1 Task; User → wiele ApiKeys; cascade zgodnie z modelem). Employer / project / task / tracking (oraz powiązane sheet) oraz ApiKeys są scoped do **`userId`** właściciela (Task przez Project).

**Zmiana względem:** zestaw encji minimalnych bez Task. Obowiązuje Task w modelu wg `docs/dictionary.md` / `docs/dokumentacja_koncepcyjna.md`.

**Zmiana względem:** zestaw encji minimalnych bez ApiKeys. Obowiązuje ApiKeys wg `docs/dictionary.md` / `docs/auth_security.md` (F-11 poniżej).

F-3a. Encja **project** ma opcjonalne atrybuty katalogowe **`stack`** oraz **`githubUrl`** (nullable string; URL jako tekst, bez osobnej tabeli „repo” i bez wymogu domeny `github.com`). Zgodne z `docs/dictionary.md`. Kolumna już w schemacie — ta norma **nie** wymaga migracji „od zera” jako warunku legalizacji. Projekt **bez** tasków jest dozwolony.

F-3b. Relacja **project → employer** jest **opcjonalna**: `Project.employerId` **nullable**. Migracja na produkcji tylko do nullable FK — **bez** backfill / przepisywania / kasowania istniejących wartości `employerId`.

F-3c. Systemowy Employer **`self`**: co najwyżej jeden rekord per `userId`; tworzony przez system (np. lazy przy pierwszym create z flagą `self`); **poza** CRUD użytkownika (`/employers` nie tworzy / nie usuwa / nie edytuje tego rekordu). Projekt własny ma FK do tego rekordu (nie `null`). **Bez** wymogu automatycznej migracji historycznych employerów o nazwie „self” (lub równoważnej).

F-3c′. Zwykły Employer ma opcjonalne pole **`note`** (nullable string). Migracja bezpieczna (nullable; **bez** wymaganego backfillu). Brak wartości ≠ błąd; create/update **nie** wymagają `note`.

**Zmiana względem:** obowiązkowa relacja project→employer oraz traktowanie `self` jak zwykłego rekordu CRUD / konwencji nazwy. Obowiązuje nullable FK + systemowy `self` wg `docs/dictionary.md`.

**Zmiana względem:** Employer bez `note`. Obowiązuje opcjonalne `note` wg `docs/dictionary.md`.

F-3d. Encja **Task**: `taskId`, `taskName` (wymagane), `taskDescription` (opcjonalne, nullable); należy do Project. Soft delete (np. `deletedAt` / równoważne): rekord zostaje w DB. Interval typu `work` ma opcjonalne **`taskId` nullable**. Soft delete taska / delete projektu **nie** hard-delete’uje tasków kosztem historii ani **nie** nulluje `taskId` na intervalach „dla porządku”. Delete projektu → soft delete tasków projektu; intervale zostają.

**Zmiana względem:** model bez soft-delete Task / bez `taskId` na Interval. Obowiązuje soft delete + zachowanie historii powiązań w DB.

F-4. Intervale mają typ **`work` | `pause`** utrwalony w wierszu; log sesji jest odtwarzalny z tabeli intervali (w tym opcjonalne powiązanie z Task).

F-5. Czasy utrwalane w DB w **UTC** (reprezentacja ISO-8601 na granicach API).

F-6. Gwarancja **co najwyżej jednej aktywnej sesji trackingu na użytkownika** jest egzekwowana także na poziomie DB (np. partial unique), nie tylko w aplikacji — limit **per user**, nie globalny na instancję.

F-6a. Ręczne create zamkniętej sesji (`POST /tracking/manual`): w **jednej transakcji** Tracking z ustawionym `stoppedAt` + dokładnie jeden zamknięty Interval `work` (`startedAt` / `endedAt` = podane czasy sesji). **Bez** orphan Interval poza Tracking. Delete Interval (`DELETE /intervals/:intervalId`): **tylko** Interval z ustawionym `endedAt` — otwarty (`endedAt == null`) **nie** jest usuwany tą ścieżką; usunięcie rekordu zamkniętego Interval; jeśli to ostatni w sesji → usunięcie Tracking (cascade intervali wg modelu); jeśli zostają inne → przeliczenie pól sesji (`startedAt` / `stoppedAt` / czas pracy) w tej samej transakcji. Brak osobnego magazynu „manual interval”.

**Zmiana względem:** model bez ścieżki zapisu zamkniętej sesji poza lifecycle start→stop oraz bez delete na poziomie Interval. Obowiązuje F-6a wg `docs/data_flow.md` (3b / 3c) / `docs/dictionary.md`.

**Zmiana względem:** F-6a bez jawnego ograniczenia delete do zamkniętych Interval. Obowiązuje: otwarty Interval poza zakresem `DELETE /intervals/:intervalId`.

F-7. Encja Sheet ma status **`active` | `archived`**. `active` = powiązany projekt istnieje; `archived` = orphan po delete projektu (brak żywego powiązania projektu: **`projectId` null** + zachowane denormalizowane **`projectName`**). Delete projektu: dane trackingu/intervali wg dotychczasowego modelu (intervale i `taskId` zostają); Taski projektu → soft delete; Sheet → **`archived`**; **bez** wymagania usunięcia Spreadsheet Google.

**F-7a. Licznik „Wiersze” (dane, nie UI):** dla Sheet `active` = liczba `Tracking` z **`isSynced=true`** powiązanych z `projectId` arkusza; wyliczenie wyłącznie z DB — **bez** Google. Dla `archived` kontrakt listy może zwracać `null` / pominięcie (UI zawsze „—”).

Zmiana względem: wcześniejszy model zakładający trwałe 1:1 sheet↔project bez statusu archive oraz (w docs) cascade delete spreadsheet przy delete projektu. Obowiązuje archive w DB; delete Spreadsheet tylko ze ścieżki `/sheets` (`SPEC-SHEETS.md`).

**Zmiana względem:** brak jawnej normy liczenia synced sesji pod listę `/sheets`. Obowiązuje F-7a.

F-8. Delete metadanych Sheet z UI: przy `active` — odpięcie od projektu + usunięcie rekordu Sheet; przy `archived` — usunięcie rekordu Sheet **bez** weryfikacji / lookupu projektu w DB. Rekordy projektu / trackingów przy delete `active` **zostają**.

F-9. Model User ma opcjonalne pole **`googleRefreshToken`** (nullable): przechowywany jest **zaszyfrowany** refresh token OAuth Sheets (ciphertext; semantyka ≠ `passwordHash`). Brak plaintext SoT w pliku `.env.google`.

**Zmiana względem:** wcześniejsza norma single-user z tokenem Sheets w env / `.env.google`. Obowiązuje SoT w kolumnie User.

F-10. `passwordHash` jest **nullable**: konta utworzone wyłącznie przez Google login (production) mogą nie mieć hasła. Unikalność e-mail/login obowiązuje — Google login z istniejącym e-mailem **nie** tworzy drugiego konta.

**Zmiana względem:** milczące założenie, że każdy `User` ma hasło. Obowiązuje konta Google-only wg `docs/auth_security.md`.

F-11. Encja / tabela **`ApiKeys`**: pola `keyId` (brand `ApiKeyId`), `keyName` (**unique** globalnie), `keyHash`, `userId`, `createdAt`. Relacja N:1 do User. List / delete izolowane po `userId` właściciela. Limit max **3** rekordów na `userId` egzekwowany po stronie API / reguły domenowej (norma kontraktu — nie HOW konkretnej migracji). **Zakaz** przechowywania plaintextu klucza w DB. Kolumna `keyHash` = wyłącznie materiał weryfikacji (`salt` + digest); **bez** metadanych polityki hashowania (self-describing parametry scrypt / `$scrypt$` / `ln`/`r`/`p`) — bez nowej kolumny i bez zmiany typu.

**Zmiana względem:** model bez `ApiKeys` / Bearer z env. Obowiązuje F-11 wg `docs/dictionary.md` / `docs/auth_security.md`.

**Zmiana względem:** F-11 „tylko `keyHash`” bez granicy formatu. Obowiązuje: `keyHash` bez parametrów polityki scrypt w kolumnie — wg `docs/auth_security.md` / `SPEC-BEZPIECZENSTWO.md` F-3a.

## Norma implementacji

### Wzorce i decyzje

- Migracje Prisma (`migrate`) oraz `generate` klienta prowadzone z `packages/db`; aplikacje konsumują wygenerowany klient / wrapper z tego pakietu.
- Zmiany modelu = migracja w `packages/db`, nigdy „ręczne” DDL tylko w jednym procesie.
- Google Sheets oraz UI **nie** są magazynem stanu; flagi sync (`isSynced` itd.) opisują efekt uboczny względem DB.
- Indeksy / constraint’y niewyrażalne w DSL Prisma (np. partial unique) wolno dodać w SQL migracji z komentarzem w schemacie.
- Status Sheet i opcjonalność relacji project↔sheet po archive muszą być wyrażalne w schemacie (nullable FK / status enum lub równoważne).

### Wolno

- Współdzielić jednego `PrismaClient` (lub wrapper Nest `PrismaService`) per proces api/worker.
- Używać transakcji Prisma przy atomowych zmianach sesji (start/pause/resume/stop / ręczne create / delete Interval + intervale) oraz przy archive / delete Sheet.
- Trzymać seed demo w `packages/db` lub skryptach wywoływanych ze stacku deweloperskiego.

### Nie wolno

- Traktować arkusza Google jako SSOT ani czytać go zwrotnie do „naprawy” stanu sesji.
- Duplikować `schema.prisma` w `apps/api` lub `apps/worker`.
- Omijać migracje przez ciche `db push` jako ścieżkę produkcyjną / kanoniczną (dev awaryjnie tylko ze świadomą decyzją poza normą v1).
- Usuwać historię intervali „dla porządku” przy stop — intervale są logiem sesji.
- Trzymać Interval poza Tracking (orphan) jako ścieżkę „ręcznego wpisu”.
- Wprowadzać osobną tabelę / magazyn „manual interval” poza modelem Tracking/Interval.
- Hard-delete Task albo nullować `taskId` na intervalach wyłącznie „dla porządku” / przy soft delete / delete projektu.
- Wymagać cascade delete Spreadsheet (ani metadanych Sheet) jako obowiązkowego skutku delete projektu.
- Wymagać globalnego pliku `.env.google` jako SoT refresh tokena Sheets.
- Przechowywać plaintext klucza API w DB (F-11: tylko `keyHash`).
- Utrwalać w `ApiKeys.keyHash` metadane polityki hashowania (np. `$scrypt$`, `ln`/`r`/`p`) — F-11.
- Wprowadzać drugiego ORM / raw SQL jako domyślnej warstwy dostępu bez aktualizacji tego SPEC i `docs/architektura.md`.

### Zatwierdzony stack (obszar)

- PostgreSQL.
- Prisma ORM + Prisma Migrate (wersja z workspace, obecnie linia 6.x).
- Pakiet `@time-tracking/db` jako granica importu dla aplikacji.

## Kryteria akceptacji

- [ ] Jedna lokalizacja schematu i migracji: `packages/db`.
- [ ] Api i worker startują na tym samym wygenerowanym kliencie / schemacie.
- [ ] Migracja zawiera model intervali z typem `work`/`pause` (gdy zakres produktu jest wdrożony) oraz constraint jednej aktywnej sesji na usera.
- [ ] Model Sheet zawiera status `active`/`archived` (lub równoważny) zgodny z F-7; `archived` ⇒ `projectId` null + zachowane `projectName`.
- [ ] Licznik „Wiersze” dla `active` = count Tracking `isSynced=true` po `projectId` (F-7a); bez Google.
- [ ] Model User zawiera nullable `googleRefreshToken` (semantyka ciphertext) zgodne z F-9 oraz nullable `passwordHash` zgodne z F-10.
- [ ] Model Project zawiera nullable `stack` oraz nullable `githubUrl` zgodne z F-3a.
- [ ] Model Project ma nullable `employerId` (F-3b); migracja nie nadpisuje istniejących FK.
- [ ] Systemowy Employer `self` per `userId` jest wyrażalny w modelu i poza CRUD użytkownika (F-3c).
- [ ] Zwykły Employer ma opcjonalne nullable `note` (F-3c′); migracja bez wymaganego backfillu.
- [ ] Model Task (F-3d): soft delete; Project 1:N Task; Interval opcjonalnie N:1 Task (`taskId` nullable); soft delete / delete projektu nie nulluje `taskId` ani nie kasuje historii intervali.
- [ ] Test/scenariusz: delete projektu ustawia Sheet `archived`, soft-delete’uje taski i nie wymaga usunięcia Spreadsheet.
- [ ] Test integracyjny: równoległy drugi `start` przy aktywnej sesji kończy się konfliktem / 403 zgodnym z API — DB nie utrzymuje dwóch aktywnych trackingów **tego samego** usera.
- [ ] Ręczne create: transakcja Tracking zatrzymany + jeden zamknięty `work`; delete Interval: ostatni → brak Tracking; nieostatni → sesja przeliczona; brak orphan Interval.
- [ ] Brak ścieżki produkcyjnej zapisującej stan sesji wyłącznie w Sheets.
- [ ] Model `ApiKeys` (F-11): `keyId`, `keyName` unique, `keyHash`, `userId`, `createdAt`; bez plaintextu; `keyHash` bez metadanych polityki hashowania; izolacja list/delete po `userId`; limit 3 / user egzekwowalny w API / domenie.

## Poza zakresem

- Retencja / archiwizacja starych trackingów (poza statusem Sheet `archived`).
- Read-replica, sharding, multi-tenant DB (SaaS).
- Migracja / import istniejącego tokena z `.env.google`.
- Szczegóły OAuth i mapowania wierszy Sheets (adapter worker; kontrakt I/O osobno).
