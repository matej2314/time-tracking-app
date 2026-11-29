---
wersja: 1
data_utworzenia: 2026-11-29
data_modyfikacji: 2026-11-29
---

# Observability — Time Tracking App

Jak system jest obserwowany w pierwszej kompletnej wersji. Wdrożenie środowisk: `deployment.md`. Kontrakt ścieżek health/metrics (api): `dokumentacja_komunikacji.md`. Norma lokalizacji: `spec/SPEC-GRANICE.md`.

## Filary v1

| Filar | W zakresie | Poza v1 |
|-------|------------|---------|
| **Logi** | **pino** w **api i workerze** (JSON na stdout); moduł logowania, nie luźny plik | ELK / Loki, centralny collector |
| **Metryki** | Prometheus text: **`GET /metrics` na api i na workerze** | Dashboard Grafana |
| **Health** | `GET /health` na api (m.in. ping DB) | osobny produktowy status page |
| **Tracing / RUM / profiling** | — | później |
| **Alerting / SLO** | — | wraz z Grafaną / ops |
| **Sentry / APM** | — | później |

## Instrumentacja

### Logi

- Api i worker używają **pino** jako backendu loggera Nest (spójny format JSON).
- Poziomy i kontekst: request/job id opcjonalne; **correlation id nie jest obowiązkowy** w v1.
- **Zakaz** logowania haseł, treści refresh/access tokenów, sekretów OAuth Sheets.

### Metryki

- Format: Prometheus text exposition.
- **Api:** liczniki/HTTP jak w module `metrics` (scrape bez auth).
- **Worker:** własny endpoint `/metrics` (scrape operacyjny; nie UI produktu) — m.in. sygnały procesu / jobów w miarę instrumentacji v1.
- Grafana i reguły alertów: **poza** tą wersją produktu (zostaje ekspozycja pod przyszły scrape).

### Health

- Api: Terminus (lub równoważny) + sprawdzenie DB.
- Worker: health produktowy HTTP **nie** jest wymagany w v1 obok metrics (opcjonalny ping ops poza kontraktem UI).

## Granice względem innych docs

| Dokument | Rola |
|----------|------|
| `dokumentacja_komunikacji.md` | Publiczny kontrakt api: `/health`, `/metrics` bez auth |
| `deployment.md` | Jak procesy i porty wystawiamy w środowiskach |
| `testy.md` | Nie zastępuje telemetrii runtime |
| Koncepcja | Grafana / Jenkins deploy — później |

## Poza zakresem v1

Grafana, Sentry, distributed tracing, obowiązkowy correlation id, alerting, RUM frontendu, centralny log stack.
