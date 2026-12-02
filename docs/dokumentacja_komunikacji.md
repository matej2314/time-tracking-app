---
wersja: 4
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-02
---

# Dokumentacja komunikacji — Time Tracking App

## Cel i powierzchnie

Normatywny kontrakt I/O systemu z otoczeniem. Architektura *dlaczego* — w `architektura.md`. Auth: `auth_security.md`. Podsumowanie UI: `frontend_ux.md`. Sheets: `sheets_integracja.md`. Norma: `spec/SPEC-KOMUNIKACJA.md`.

| Powierzchnia | Zakres | Świadomie poza |
|--------------|--------|----------------|
| **HTTP API (Nest)** | Auth, tracking, CRUD, intervals, OAuth Sheets, health, metrics; klienci: BFF + MCP | Osobne API „tylko MCP” |
| **BFF (Next `app/api`)** | Proxy + walidacja Zod → API | Reguły domenowe |
| **Kolejka pg-boss** | Joby Sheets api → worker | Publiczny broker dla trzecich stron |
| **Google Sheets API** | Adapter worker → Google | SSOT; sync pauz jako wierszy rozliczeniowych |

Brak: webhooki przychodzące, CLI.

---

## 1. HTTP API (Nest)

### Wspólne

- Czasy w request/response i DB: **ISO-8601 UTC**; UI/Sheets mogą formatować prezentacyjnie.
- Auth UI: cookie httpOnly **`tt_access`**, **`tt_refresh`** (path `/`).
- Auth klienta MCP / API: nagłówek **`Authorization: Bearer <token>`** (ten sam kontrakt zasobów co UI, inny mechanizm wejścia).
- **`GET /health`**, **`GET /metrics`** — **bez** auth.

### Envelope błędu

Wszystkie błędy HTTP API w jednym kształcie:

```json
{
  "statusCode": 403,
  "message": "Active tracking session already exists",
  "code": "ACTIVE_SESSION_EXISTS"
}
```

| Pole | Wymagane | Opis |
|------|----------|------|
| `statusCode` | tak | HTTP status |
| `message` | tak | czytelny komunikat |
| `code` | nie | stabilny kod maszynowy, gdy ma sens dla klienta |

### Auth

| Metoda | Ścieżka | Auth | Opis |
|--------|---------|------|------|
| `POST` | `/auth/register` | nie | body: e-mail + hasło; **bez** cookies; tylko `NODE_ENV=production`; konflikt (409) gdy użytkownik już istnieje (limit 1) |
| `POST` | `/auth/login` | nie | body: login + hasło → ustawia cookies |
| `POST` | `/auth/refresh` | refresh cookie | nowe cookies |
| `POST` | `/auth/logout` | sesja | czyści cookies |

`POST /auth/register` poza production jest niedostępny. OAuth Google **Sheets** nie należy do `/auth/*` (patrz integracje).

### Tracking

| Metoda | Ścieżka | Opis |
|--------|---------|------|
| `POST` | `/tracking/start` | body: `projectId`; 403 gdy aktywna sesja |
| `POST` | `/tracking/pause` | domyka interval `work`, otwiera `pause` |
| `POST` | `/tracking/resume` | domyka `pause`, otwiera `work` |
| `POST` | `/tracking/stop` | domyka otwarty interval + `stoppedAt`; enqueue sync |
| `GET` | `/tracking/active` | aktywna sesja lub pusty wynik |

Pause/resume to operacje na sesji, nie osobne zasoby REST.

### Interwały / podsumowanie

| Metoda | Ścieżka | Opis |
|--------|---------|------|
| `GET` | `/intervals` | log intervali z filtrami, **paginacją** i wyborem rozmiaru strony |

**Query (filtry):**

| Parametr | Opis |
|----------|------|
| `projectId` | opcjonalnie |
| `employerId` | opcjonalnie |
| `type` | `work` \| `pause` (opcjonalnie) |
| `from` | początek zakresu dat (UTC), opcjonalnie |
| `to` | koniec zakresu dat (UTC), opcjonalnie |

**Query (paginacja):**

| Parametr | Opis |
|----------|------|
| `page` | numer strony (od 1); domyślnie `1` |
| `pageSize` | liczba wierszy na stronę; dozwolone wartości ustalone w API (np. 10 / 25 / 50); wybór także w UI `/summary` |

**Odpowiedź (semantyka):** lista elementów strony + meta paginacji (`page`, `pageSize`, `totalItems` / `totalPages` lub równoważne).  
**Element listy:** nazwa projektu, nazwa pracodawcy, typ interwału, czas trwania, data — spójnie z widokiem podsumowania.

### Employers / projects

Standardowy CRUD:

- `GET/POST /employers`, `GET/PATCH/DELETE /employers/:id`
- `GET/POST /projects`, `GET/PATCH/DELETE /projects/:id`

Create projektu → efekt uboczny: enqueue **create spreadsheet**.  
Delete projektu → enqueue **delete spreadsheet** (zgodnie z regułami delete w domenie).

### Integracja Sheets (OAuth)

| Metoda | Ścieżka (kształt) | Opis |
|--------|-------------------|------|
| `GET`/`POST` | `/integrations/sheets/...` | start OAuth i callback; **nie** login UI |

Szczegóły ścieżek start/callback doprecyzowuje implementacja przy zachowaniu prefiksu `/integrations/sheets`.

### Operacje

| Metoda | Ścieżka | Auth | Opis |
|--------|---------|------|------|
| `GET` | `/health` | nie | m.in. ping DB |
| `GET` | `/metrics` | nie | Prometheus text |

---

## 2. BFF (Next.js)

- Lokalizacja: `apps/frontend/src/app/api/**`.
- Rola: przekazać cookie / odpowiedź z Nest; **podstawowa walidacja Zod** wejścia.
- Przy rejestracji: BFF sprawdza zgodność hasło / powtórzone hasło przed proxy; API dostaje tylko e-mail + hasło (bez pola confirm).
- **Nie** implementuje reguł trackingu, max 1 sesji ani syncu Sheets.
- Ścieżki lustrzane względem API (auth, tracking, employers, projects, intervals, …).

---

## 3. Kolejka pg-boss (wewnętrzna)

Publikacja z api; konsumpcja w workerze. Nazwy i retry ze shared:

| Kolejka | Trigger | Payload (rdzeń) |
|---------|---------|-----------------|
| `sheets.sync-row` | stop trackingu | `{ trackingId }` |
| `sheets.create-spreadsheet` | create projektu | `{ projectId }` |
| `sheets.delete-spreadsheet` | delete projektu | `{ projectId, spreadsheetId }` |

Retry: limit / delay / backoff jak w kontrakcie shared (`SHEETS_JOB_RETRY`).  
Odzyskiwanie utraconych synców: sweeper workera (nie osobna kolejka publiczna).

---

## 4. Google Sheets (adapter)

Worker woła port:

| Operacja | Sens |
|----------|------|
| `createSpreadsheet` | arkusz per projekt |
| `deleteSpreadsheet` | przy usunięciu projektu |
| `appendSessionRow` | wiersz po stop (czas **pracy** sesji) |

Sheets ≠ źródło prawdy. Niepowodzenie syncu nie cofa `stoppedAt` w DB; `isSynced` / sweeper opisują dostarczenie.

---

## Założenia dla klientów

1. UI polega na cookie sesyjnych przez BFF; MCP na `Authorization: Bearer`.
2. Drugi `start` przy aktywnej sesji → **403** + envelope z komunikatem.
3. Podsumowanie UI czyta **`GET /intervals`**, nie Sheets.
4. Format dat w arkuszach może być prezentacyjny; kontrakt API pozostaje UTC ISO-8601.
