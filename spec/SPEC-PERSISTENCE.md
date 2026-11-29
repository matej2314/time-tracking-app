---
wersja: 1
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-11-29
---

# SPEC — Persistence

## Cel / zakres względem dokumentacji

Norma magazynu stanu, właściciela schematu i użycia Prisma w monorepo. Kontekst: `docs/architektura.md`, `docs/dokumentacja_koncepcyjna.md`. Model domenowy (encje, intervale `work`/`pause`) opisany koncepcyjnie w docs — tu egzekwowalne reguły implementacji DB.

## Wymagania

F-1. Jedynym źródłem prawdy stanu aplikacji jest **PostgreSQL** dostępny przez **Prisma**.

F-2. Właściciel schematu i migracji to pakiet **`packages/db`** (jeden `schema.prisma`, jeden katalog migracji). Procesy api i worker **nie** utrzymują osobnych schematów.

F-3. Encje minimalne: user, employer, project, sheet, tracking, tracking_interval — z relacjami zgodnymi z koncepcją (m.in. 1 projekt ↔ 1 sheet; tracking → wiele intervali; cascade zgodnie z modelem).

F-4. Intervale mają typ **`work` | `pause`** utrwalony w wierszu; log sesji jest odtwarzalny z tabeli intervali.

F-5. Czasy utrwalane w DB w **UTC** (reprezentacja ISO-8601 na granicach API).

F-6. Gwarancja **co najwyżej jednej aktywnej sesji trackingu na użytkownika** jest egzekwowana także na poziomie DB (np. partial unique), nie tylko w aplikacji.

## Norma implementacji

### Wzorce i decyzje

- Migracje Prisma (`migrate`) oraz `generate` klienta prowadzone z `packages/db`; aplikacje konsumują wygenerowany klient / wrapper z tego pakietu.
- Zmiany modelu = migracja w `packages/db`, nigdy „ręczne” DDL tylko w jednym procesie.
- Google Sheets oraz UI **nie** są magazynem stanu; flagi sync (`isSynced` itd.) opisują efekt uboczny względem DB.
- Indeksy / constraint’y niewyrażalne w DSL Prisma (np. partial unique) wolno dodać w SQL migracji z komentarzem w schemacie.

### Wolno

- Współdzielić jednego `PrismaClient` (lub wrapper Nest `PrismaService`) per proces api/worker.
- Używać transakcji Prisma przy atomowych zmianach sesji (start/pause/resume/stop + intervale).
- Trzymać seed demo w `packages/db` lub skryptach wywoływanych ze stacku deweloperskiego.

### Nie wolno

- Traktować arkusza Google jako SSOT ani czytać go zwrotnie do „naprawy” stanu sesji.
- Duplikować `schema.prisma` w `apps/api` lub `apps/worker`.
- Omijać migracje przez ciche `db push` jako ścieżkę produkcyjną / kanoniczną (dev awaryjnie tylko ze świadomą decyzją poza normą v1).
- Usuwać historię intervali „dla porządku” przy stop — intervale są logiem sesji.
- Wprowadzać drugiego ORM / raw SQL jako domyślnej warstwy dostępu bez aktualizacji tego SPEC i `docs/architektura.md`.

### Zatwierdzony stack (obszar)

- PostgreSQL.
- Prisma ORM + Prisma Migrate (wersja z workspace, obecnie linia 6.x).
- Pakiet `@time-tracking/db` jako granica importu dla aplikacji.

## Kryteria akceptacji

- [ ] Jedna lokalizacja schematu i migracji: `packages/db`.
- [ ] Api i worker startują na tym samym wygenerowanym kliencie / schemacie.
- [ ] Migracja zawiera model intervali z typem `work`/`pause` (gdy zakres produktu jest wdrożony) oraz constraint jednej aktywnej sesji na usera.
- [ ] Test integracyjny: równoległy drugi `start` przy aktywnej sesji kończy się konfliktem / 403 zgodnym z API — DB nie utrzymuje dwóch aktywnych trackingów.
- [ ] Brak ścieżki produkcyjnej zapisującej stan sesji wyłącznie w Sheets.

## Poza zakresem

- Retencja / archiwizacja starych trackingów.
- Read-replica, sharding, multi-tenant DB.
- Szczegóły OAuth i mapowania wierszy Sheets (adapter worker; kontrakt I/O osobno).
