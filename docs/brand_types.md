---
wersja: 3
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-11
---

# Brand types — Time Tracking App

## Cel

Utrwalenie konwencji **nominalnych typów ID** w TypeScript, żeby nie mylić identyfikatorów encji między warstwami. Szerszy kontekst pakietów: `architektura.md`, drzewo: `architektura_katalogi_pliki.md`.

## Zakres v1

Brandowane są **wyłącznie ID encji**:

| Typ | Encja |
|-----|--------|
| `UserId` | użytkownik |
| `EmployerId` | pracodawca |
| `ProjectId` | projekt |
| `TaskId` | zadanie (Task) w projekcie |
| `SheetId` | metadane arkusza (wiersz DB) |
| `TrackingId` | sesja trackingu |
| `TrackingIntervalId` | interwał pracy/pauzy |
| `ApiKeyId` | klucz API użytkownika (`ApiKeys`) |

**Zmiana względem:** lista brandów bez `TaskId`. Obowiązuje: `TaskId` na równi z pozostałymi ID encji v1.

**Zmiana względem:** lista brandów bez `ApiKeyId`. Obowiązuje: `ApiKeyId` na równi z pozostałymi ID encji v1.

**Poza brandami v1:** czasy ISO-8601 jako `string`, czas trwania jako `number` (ms), `IntervalType` jako union `'work' | 'pause'` — bez osobnego brandu.

## Gdzie żyją

- Definicje i `as*` — `packages/shared/src/ids/` (eksport przez barrel `packages/shared`).
- Api / worker / shared logika sesji używają brandów w sygnaturach domenowych.
- DTO HTTP i Zod BFF mogą przyjmować `string`; **cast do brandu** dopiero po walidacji na granicy.

## Reguły castu

1. `asUserId` / `asProjectId` / `asTaskId` / … wolno **tylko na granicy zaufania**: sparsowane DTO → domena, wiersz Prisma → model aplikacyjny, wejście joba → handler.
2. **Zakaz** castu „dla wygody” w środku serwisu, gdy wartość już powinna być brandem.
3. Brand nie zastępuje walidacji formatu UUID — walidacja wejścia zostaje na DTO/Zod; brand to bezpieczeństwo typów w kompilacji.

## Anty-przykłady

- `function start(projectId: string)` w serwisie trackingu, gdy kontrakt domenowy wymaga `ProjectId`.
- `asTrackingId(randomLabel)` bez walidacji na wejściu HTTP.
- Brandowanie `Milliseconds` / dat w v1 „na zapas”.

Norma egzekwowalna: `spec/SPEC-GRANICE.md`.
