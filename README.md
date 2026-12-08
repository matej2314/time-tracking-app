# Time Tracking App

## English

Time Tracking App is a private time tracking application created for everyday use by me and my friend. It is not an open-source project, a starter template, or a reusable product.

The app helps us track work time in a simple, practical flow:

- starting, pausing, resuming, and stopping work sessions,
- assigning tracked time to projects,
- managing the project catalog,
- reviewing daily work activity,
- synchronizing tracked entries with Google Sheets.

Technically, the project is structured as a TypeScript monorepo with a frontend application, API service, background worker, shared contracts, and database package. The application uses a relational database through Prisma, keeps authentication and session handling on the backend side, and separates user-facing tracking flows from asynchronous Google Sheets synchronization. Shared types and identifiers are kept in a common package so the frontend, API, and worker operate on the same domain model.

### Project Architecture

```mermaid
flowchart LR
  user["Daily users"] --> frontend["Frontend app<br/>Next.js / React"]
  frontend --> api["API service<br/>auth, tracking, catalog"]
  api --> db[("PostgreSQL<br/>Prisma")]
  api --> queue["Sheets sync job"]
  queue --> worker["Background worker"]
  worker --> sheets["Google Sheets"]

  frontend -.-> shared["Shared package<br/>types, IDs, contracts"]
  api -.-> shared
  worker -.-> shared
```

### Key Data Flows

```mermaid
sequenceDiagram
  actor User
  participant Frontend
  participant API
  participant Database as PostgreSQL

  User->>Frontend: Start / Pause / Resume / Stop
  Frontend->>API: Send tracking action
  API->>Database: Persist session state and timestamps
  Database-->>API: Return current tracking state
  API-->>Frontend: Respond with updated timer state
  Frontend-->>User: Update the visible timer
```

```mermaid
sequenceDiagram
  actor User
  participant Frontend
  participant API
  participant Queue
  participant Worker
  participant Database as PostgreSQL
  participant Sheets as Google Sheets

  User->>Frontend: Stop work session
  Frontend->>API: Close tracking entry
  API->>Database: Save completed entry
  API->>Queue: Schedule sheets.sync-row job
  Queue->>Worker: Deliver sync job
  Worker->>Database: Load entry and project data
  Worker->>Sheets: Write or update row
  Sheets-->>Worker: Return sync result
  Worker->>Database: Mark entry as synced
```

```mermaid
sequenceDiagram
  actor User
  participant Frontend
  participant API
  participant Database as PostgreSQL

  User->>Frontend: Open the daily view
  Frontend->>API: Request feed and daily stats
  API->>Database: Query entries, pauses, and projects
  Database-->>API: Return day data
  API-->>Frontend: Send feed, totals, and current state
  Frontend-->>User: Render daily overview
```

This repository is available only as an informational preview of the project and its functionality. Forking, copying, redistributing, reusing, or adapting this project or any part of its code is prohibited.

All rights reserved. See [LICENSE](./LICENSE).

## Polski

Time Tracking App to prywatna aplikacja do śledzenia czasu pracy, stworzona na codzienne potrzeby moje i mojego przyjaciela. Nie jest to projekt open-source, szablon startowy ani produkt przeznaczony do ponownego wykorzystania.

Aplikacja pomaga nam prowadzić prosty, praktyczny zapis pracy:

- rozpoczynanie, pauzowanie, wznawianie i kończenie sesji pracy,
- przypisywanie czasu pracy do projektów,
- zarządzanie katalogiem projektów,
- przegląd dziennej aktywności,
- synchronizacja wpisów z Google Sheets.

Technicznie projekt jest zorganizowany jako monorepo TypeScript z aplikacją frontendową, usługą API, workerem do zadań w tle, współdzielonymi kontraktami i pakietem bazy danych. Aplikacja korzysta z relacyjnej bazy danych przez Prismę, obsługuje autoryzację i sesję po stronie backendu oraz oddziela widoczne dla użytkownika śledzenie czasu od asynchronicznej synchronizacji z Google Sheets. Wspólne typy i identyfikatory znajdują się w osobnym pakiecie, dzięki czemu frontend, API i worker pracują na tym samym modelu domenowym.

### Architektura projektu

```mermaid
flowchart LR
  user["Codzienni użytkownicy"] --> frontend["Aplikacja frontendowa<br/>Next.js / React"]
  frontend --> api["Usługa API<br/>auth, tracking, katalog"]
  api --> db[("PostgreSQL<br/>Prisma")]
  api --> queue["Job synchronizacji Sheets"]
  queue --> worker["Worker zadań w tle"]
  worker --> sheets["Google Sheets"]

  frontend -.-> shared["Pakiet współdzielony<br/>typy, ID, kontrakty"]
  api -.-> shared
  worker -.-> shared
```

### Kluczowe przepływy danych

```mermaid
sequenceDiagram
  actor UserPL as Użytkownik
  participant Frontend
  participant API
  participant DatabasePL as PostgreSQL

  UserPL->>Frontend: Start / Pause / Resume / Stop
  Frontend->>API: Wysłanie akcji śledzenia czasu
  API->>DatabasePL: Zapis stanu sesji i znaczników czasu
  DatabasePL-->>API: Zwrot aktualnego stanu śledzenia
  API-->>Frontend: Odpowiedź z aktualnym stanem licznika
  Frontend-->>UserPL: Aktualizacja widocznego licznika
```

```mermaid
sequenceDiagram
  actor UserPL as Użytkownik
  participant Frontend
  participant API
  participant QueuePL as Kolejka
  participant Worker
  participant DatabasePL as PostgreSQL
  participant Sheets as Google Sheets

  UserPL->>Frontend: Zakończenie sesji pracy
  Frontend->>API: Zamknięcie wpisu czasu
  API->>DatabasePL: Zapis ukończonego wpisu
  API->>QueuePL: Zaplanowanie joba sheets.sync-row
  QueuePL->>Worker: Przekazanie joba synchronizacji
  Worker->>DatabasePL: Pobranie wpisu i danych projektu
  Worker->>Sheets: Zapis lub aktualizacja wiersza
  Sheets-->>Worker: Wynik synchronizacji
  Worker->>DatabasePL: Oznaczenie wpisu jako zsynchronizowanego
```

```mermaid
sequenceDiagram
  actor UserPL as Użytkownik
  participant Frontend
  participant API
  participant DatabasePL as PostgreSQL

  UserPL->>Frontend: Otwarcie widoku dziennego
  Frontend->>API: Pobranie feedu i statystyk dnia
  API->>DatabasePL: Odczyt wpisów, pauz i projektów
  DatabasePL-->>API: Zwrot danych dnia
  API-->>Frontend: Feed, sumy i aktualny stan
  Frontend-->>UserPL: Wyświetlenie podsumowania dnia
```

Repozytorium jest dostępne wyłącznie jako informacyjny podgląd projektu i jego funkcjonalności. Forkowanie, kopiowanie, rozpowszechnianie, wykorzystywanie lub adaptowanie tego projektu albo jakiejkolwiek części jego kodu jest zabronione.

Wszelkie prawa zastrzeżone. Szczegóły: [LICENSE](./LICENSE).
