---
wersja: 5
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-07
---

# Słownik — Time Tracking App

Pojęcia używane w docs i w kodzie. Koncepcja produktu: `dokumentacja_koncepcyjna.md`. Identyfikatory typowane: `brand_types.md`.

## Domenowe

| Pojęcie | Znaczenie |
|---------|-----------|
| **Użytkownik (User)** | Konto na współdzielonej instancji; model pod auth. Ma własne dane domenowe (employer, project, tracking, sheet) izolowane per `userId`. Wielu użytkowników na jednej instancji — bez multi-tenancy SaaS. |
| **googleRefreshToken** | Pole na User: **zaszyfrowany** (odwracalnie) refresh token OAuth Google Sheets; nullable do podłączenia OAuth. **Nie** jest hashem hasła (`passwordHash`) ani loginem Google do UI. |
| **Sesja (auth)** | Stan runtime zalogowania (JWT / cookie). Istnieje, gdy użytkownik jest zalogowany — **nie** mylić z trackingiem. |
| **Tracking / sesja trackingu** | Encja sesji pracy nad jednym projektem: od `start` do `stop`, z ciągami intervali `work` / `pause`. |
| **Interval** | Trwały rekord w DB: odcinek `work` albo `pause` w ramach jednego trackingu. Log sesji (praca–przerwa–praca…). |
| **Segment** | Bieżący odcinek licznika **w UI** (praca lub pauza). Resetuje się przy pause/resume; **nie** jest osobną encją DB. |
| **IntervalType** | `'work' \| 'pause'` — typ intervala (i prezentacji segmentu). |
| **Employer (pracodawca / zleceniodawca)** | Encja opisująca, **dla kogo** idzie projekt. Dwa rodzaje: (1) **zwykły rekord** — CRUD użytkownika przez `/employers`; (2) **systemowy `self`** — jeden rekord per `userId`, tworzony przez system (np. lazy przy pierwszym create z flagą `self`); użytkownik **nie** tworzy / nie usuwa / nie edytuje go przez CRUD. W UI i Sheets systemowy `self` ma stałą etykietę **„projekt własny”**. **Zmiana względem:** „`self` = zwykły rekord CRUD / konwencja nazwy”. |
| **Project** | Projekt pracy; należy do użytkownika. Powiązanie z employerem jest **opcjonalne** (`employerId` nullable): zwykły employer, brak pracodawcy (`null`) albo FK do systemowego `self` (projekt własny). Gdy Sheet `active` — arkusz 1:1. Opcjonalne atrybuty katalogowe: **`stack`** (tekst) oraz **`githubUrl`** (URL repozytorium; puste = brak). Bez osobnej encji „repo” i bez wymogu domeny `github.com`. |
| **Sheet** | Metadane arkusza Google w DB (nie treść Spreadsheet API). Status: **`active`** (powiązany projekt istnieje) albo **`archived`** (orphan po delete projektu — Spreadsheet Google zostaje). |
| **Spreadsheet Google** | Zasób zewnętrzny za portem; lifecycle usuwania tylko ze ścieżki zarządzania arkuszami (`/sheets`), nie przy delete projektu. |
| **Aktywna sesja trackingu** | Tracking bez `stoppedAt` (otwarty). Co najwyżej jedna na użytkownika; kolejny `start` → 403. |
| **Czas pracy sesji** | Suma zamkniętych (i domkniętego przy stop) intervali typu `work`; pauzy nie wchodzą do sumy rozliczeniowej. |
| **isSynced** | Flaga na trackingu po stop: czy wynik sesji został dostarczony do Sheets. `false` → kolejka / sweeper. |
| **Feed dnia** | Lista interwałów **bieżącej doby lokalnej** na `/home` (wszystkie projekty); kolejność: najnowszy zakończony na górze. |
| **Eksport `.xlsx`** | Ręczne, on-demand generowanie pliku z DB (filtry łączone); **nie** jest automatycznym syncem Sheets. |

## Techniczne / integracje

| Pojęcie | Znaczenie |
|---------|-----------|
| **SSOT** | Jedyna prawda stanu: PostgreSQL. Sheets i UI są konsumentami. |
| **BFF** | Cienkie route’y Next.js (`app/api`): Zod + proxy do API; bez reguł domenowych. |
| **API** | Proces Nest HTTP — auth, tracking, CRUD, health, metrics, export, SSE, zarządzanie arkuszami; klientami są BFF i przyszły MCP. |
| **Worker** | Proces Nest konsumujący joby pg-boss (Sheets create / sync / update / delete wiersza / delete spreadsheet) + sweeper. |
| **pg-boss** | Kolejka jobów w PostgreSQL między api a workerem. |
| **SheetsPort** | Port (kontrakt) operacji na arkuszach w `packages/shared`; adapter Google (lub mock) w workerze. |
| **Job Sheets — sync** | Po `stop`: zapis wyniku sesji (efekt pracy) do arkusza projektu; payload z `trackingId`. |
| **Job Sheets — create** | Po utworzeniu projektu: utworzenie arkusza Google + zapis metadanych Sheet (`active`). |
| **Job Sheets — update-row** | Po edycji sesji Tracking: aktualizacja wiersza w Spreadsheet po ukrytym `Tracking.id`. |
| **Job Sheets — delete-row** | Po usunięciu sesji Tracking: usunięcie wiersza w Spreadsheet po ukrytym `Tracking.id`. |
| **Job Sheets — delete** | Usunięcie Spreadsheet Google — **wyłącznie** ze ścieżki zarządzania arkuszami (`/sheets`), nie przy delete projektu. |
| **SSE** | Server-Sent Events — transport zdarzeń feedu dnia dla `/home` (bez pollingu jako kanonu). |
| **Sweeper** | Okresowe odzyskiwanie trackingów ze `isSynced = false` bez skutecznego enqueue (retry / ponowna publikacja). |
| **MCP** | Zewnętrzny klient AI/IDE (osobne repo) wołający to samo HTTP API z `Authorization: Bearer`; implementacja serwera MCP **nie** jest w tym monorepo. |
| **OAuth Sheets** | Autoryzacja Google pod dostęp do arkuszy użytkownika; **osobna** od loginu UI (hasło + JWT). |
| **Brand ID** | Nominalne typy ID encji (`UserId`, `ProjectId`, …) — patrz `brand_types.md`. |

## Anty-synonimy (łatwo pomylić)

| Nie mylić | Z |
|-----------|---|
| Sesja (auth) | Tracking / sesja trackingu |
| Segment (UI) | Interval (DB) |
| Sheet (encja DB, status `active`/`archived`) | Spreadsheet Google (zasób zewnętrzny za portem) |
| Archive Sheet (delete projektu) | Delete Spreadsheet (ścieżka `/sheets`) |
| Eksport `.xlsx` (ręczny, on-demand) | Automatyczny sync wiersza Sheets |
| OAuth Sheets | Auth UI (login/hasło) |
| `googleRefreshToken` (ciphertext refresh tokena Sheets) | `passwordHash` (hash hasła loginu) |
| BFF | API (miejsce reguł domenowych) |
| SSE (feed dnia) | Polling / WebSocket |
