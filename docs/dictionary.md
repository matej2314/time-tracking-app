---
wersja: 1
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-11-29
---

# Słownik — Time Tracking App

Pojęcia używane w docs i w kodzie. Koncepcja produktu: `dokumentacja_koncepcyjna.md`. Identyfikatory typowane: `brand_types.md`.

## Domenowe

| Pojęcie | Znaczenie |
|---------|-----------|
| **Użytkownik (User)** | Właściciel instancji; model pod auth. Produkt v1 jest jednoużytkownikowy. |
| **Sesja (auth)** | Stan runtime zalogowania (JWT / cookie). Istnieje, gdy użytkownik jest zalogowany — **nie** mylić z trackingiem. |
| **Tracking / sesja trackingu** | Encja sesji pracy nad jednym projektem: od `start` do `stop`, z ciągami intervali `work` / `pause`. |
| **Interval** | Trwały rekord w DB: odcinek `work` albo `pause` w ramach jednego trackingu. Log sesji (praca–przerwa–praca…). |
| **Segment** | Bieżący odcinek licznika **w UI** (praca lub pauza). Resetuje się przy pause/resume; **nie** jest osobną encją DB. |
| **IntervalType** | `'work' \| 'pause'` — typ intervala (i prezentacji segmentu). |
| **Employer (pracodawca / zleceniodawca)** | Encja opisująca, **dla kogo** idzie projekt. W v1: **zwykły rekord** w DB (CRUD jak każdy employer). Rekord o konwencji „dla siebie” (np. nazwa `self`) służy do side-projectów / pracy własnej przy pełnym trackingu — bez osobnej ścieżki produktowej. |
| **Project** | Projekt pracy; należy do użytkownika i jest powiązany z employerem oraz arkuszem 1:1. |
| **Sheet** | Metadane arkusza Google w DB (nie treść Spreadsheet API). Powiązanie 1:1 z projektem. |
| **Aktywna sesja trackingu** | Tracking bez `stoppedAt` (otwarty). Co najwyżej jedna na użytkownika; kolejny `start` → 403. |
| **Czas pracy sesji** | Suma zamkniętych (i domkniętego przy stop) intervali typu `work`; pauzy nie wchodzą do sumy rozliczeniowej. |
| **isSynced** | Flaga na trackingu po stop: czy wynik sesji został dostarczony do Sheets. `false` → kolejka / sweeper. |

## Techniczne / integracje

| Pojęcie | Znaczenie |
|---------|-----------|
| **SSOT** | Jedyna prawda stanu: PostgreSQL. Sheets i UI są konsumentami. |
| **BFF** | Cienkie route’y Next.js (`app/api`): Zod + proxy do API; bez reguł domenowych. |
| **API** | Proces Nest HTTP — auth, tracking, CRUD, health, metrics; klientami są BFF i przyszły MCP. |
| **Worker** | Proces Nest konsumujący joby pg-boss (Sheets create/delete/sync) + sweeper. |
| **pg-boss** | Kolejka jobów w PostgreSQL między api a workerem. |
| **SheetsPort** | Port (kontrakt) operacji na arkuszach w `packages/shared`; adapter Google (lub mock) w workerze. |
| **Job Sheets — sync** | Po `stop`: zapis wyniku sesji (efekt pracy) do arkusza projektu; payload z `trackingId`. |
| **Job Sheets — create** | Po utworzeniu projektu: utworzenie arkusza Google + zapis metadanych Sheet. |
| **Job Sheets — delete** | Po usunięciu projektu: usunięcie arkusza Google. |
| **Sweeper** | Okresowe odzyskiwanie trackingów ze `isSynced = false` bez skutecznego enqueue (retry / ponowna publikacja). |
| **MCP** | Zewnętrzny klient AI/IDE (osobne repo) wołający to samo HTTP API z `Authorization: Bearer`; implementacja serwera MCP **nie** jest w tym monorepo. |
| **OAuth Sheets** | Autoryzacja Google pod dostęp do arkuszy użytkownika; **osobna** od loginu UI (hasło + JWT). |
| **Brand ID** | Nominalne typy ID encji (`UserId`, `ProjectId`, …) — patrz `brand_types.md`. |

## Anty-synonimy (łatwo pomylić)

| Nie mylić | Z |
|-----------|---|
| Sesja (auth) | Tracking / sesja trackingu |
| Segment (UI) | Interval (DB) |
| Sheet (encja DB) | Spreadsheet Google (zasób zewnętrzny za portem) |
| OAuth Sheets | Auth UI (login/hasło) |
| BFF | API (miejsce reguł domenowych) |
