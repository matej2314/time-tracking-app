---
wersja: 3
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-12-02
---

# Przepływy danych — Time Tracking App

Jak dane i komendy przechodzą przez procesy. Kontrakty ścieżek: `dokumentacja_komunikacji.md`. Pojęcia: `dictionary.md`. Sheets: `sheets_integracja.md`. Auth flows: `auth_security.md`. UI trasy: `frontend_ux.md`.

## Mapa procesów (skrót)

```text
UI ──BFF──► API ──enqueue──► Worker ──SheetsPort──► Google Sheets
              │                 │
              └──── PostgreSQL (SSOT) ────┘
```

---

## 1. Login UI

```mermaid
sequenceDiagram
  participant UI
  participant BFF
  participant API
  participant DB
  UI->>BFF: POST /auth/login (login, hasło)
  BFF->>API: proxy + walidacja Zod
  API->>DB: weryfikacja użytkownika
  API-->>BFF: Set-Cookie tt_access, tt_refresh
  BFF-->>UI: cookies w odpowiedzi
```

Sesja auth = stan runtime zalogowania. Refresh / logout idą tą samą ścieżką BFF → API.

**MCP:** bez tego flow — `Authorization: Bearer` prosto na API (te same zasoby chronione).

---

## 1a. Rejestracja (tylko production)

```mermaid
sequenceDiagram
  participant UI
  participant BFF
  participant API
  participant DB
  UI->>BFF: POST register (e-mail, hasło, powtórzone hasło)
  BFF->>BFF: walidacja zgodności haseł (Zod)
  alt mismatch haseł
    BFF-->>UI: odrzucenie (bez wywołania API)
  else zgodne
    BFF->>API: POST /auth/register (e-mail, hasło)
    API->>DB: hash (PasswordHasher) + zapis user (limit 1)
    API-->>BFF: sukces bez Set-Cookie
    BFF-->>UI: sukces
    UI->>UI: przejście na /
  end
```

Na ścieżce register **nie** ma cookies sesji. Po sukcesie użytkownik loguje się osobno (`POST /auth/login`). Poza production endpoint i UI rejestracji niedostępne / nieaktywne.

---

## 2. Tracking: start → pause → resume → stop

Źródło prawdy: DB. UI trzyma tylko **segment** (licznik bieżącego odcinka).

```mermaid
stateDiagram-v2
  [*] --> Work: start (projectId)
  Work --> Pause: pause
  Pause --> Work: resume
  Work --> [*]: stop
  Pause --> [*]: stop
```

| Krok | DB | UI |
|------|----|----|
| `start` | Nowy tracking + otwarty interval `work` | Segment work od zera |
| `pause` | Domknięcie `work`, otwarcie `pause` | Reset → segment pause |
| `resume` | Domknięcie `pause`, otwarcie `work` | Reset → segment work (nie suma sesji) |
| `stop` | Domknięcie otwartego intervala, `stoppedAt`, `isSynced=false` | Koniec licznika |

Drugi `start` przy aktywnej sesji → **403** (bez zapisu). Zamknięcie przeglądarki **nie** kończy trackingu.

---

## 3. Stop → sync Sheets

Kolejność v1 (bez outboxa transakcyjnego):

1. **Commit** w API: stan stop + `isSynced = false`.
2. **Enqueue** `sheets.sync-row` `{ trackingId }`.
3. Worker: `appendSessionRow` (czas **pracy** sesji) → przy sukcesie `isSynced = true`.

```mermaid
sequenceDiagram
  participant API
  participant DB
  participant Q as pg-boss
  participant W as Worker
  participant G as Google Sheets
  API->>DB: stop + isSynced=false (commit)
  API->>Q: enqueue sync-row
  Q->>W: job
  W->>G: appendSessionRow
  W->>DB: isSynced=true
```

Niepowodzenie Google / joba **nie** cofa `stoppedAt`. Utrata enqueue → sweeper.

---

## 4. Sweeper

Worker okresowo znajduje trackingi ze `isSynced = false` (po stopie) bez skutecznego dostarczenia i ponownie publikuje / dokańcza sync. To **wewnętrzna** orkiestracja — nie osobna powierzchnia HTTP.

---

## 5. Projekt → arkusz

| Zdarzenie | Kolejka | Efekt |
|-----------|---------|--------|
| `POST /projects` (sukces w DB) | `sheets.create-spreadsheet` `{ projectId }` | Worker tworzy Spreadsheet + metadane Sheet |
| `DELETE /projects/:id` | `sheets.delete-spreadsheet` `{ projectId, spreadsheetId }` | Worker usuwa arkusz Google |

Fail-soft jak przy sync: stan projektu w DB pozostaje SSOT; dostarczenie asynchroniczne + retry.

---

## 6. Podsumowanie (odczyt)

```text
UI → BFF → GET /intervals?filtry → API → DB → lista intervali
```

**Nie** czyta Google Sheets. Filtry: projekt, pracodawca, typ, zakres dat (UTC).

---

## 7. OAuth Sheets (skrót)

```mermaid
sequenceDiagram
  participant UI
  participant API
  participant Google
  UI->>API: GET/POST /integrations/sheets/... (start)
  API->>Google: redirect OAuth
  Google-->>API: callback z kodem
  API->>API: zapis tokenów Sheets (nie login UI)
  API-->>UI: powiązanie konta arkuszy OK
```

Osobny mechanizm od auth UI (hasło + JWT). Właściciel arkuszy = użytkownik aplikacji.

---

## Świadomie poza tym dokumentem

- Transakcyjny outbox.
- Osobny host / flow „tylko MCP”.
- Sync pauz jako osobnych wierszy rozliczeniowych w Sheets.
- Szczegół kolumn arkusza (poza semantyką wyniku pracy sesji).
