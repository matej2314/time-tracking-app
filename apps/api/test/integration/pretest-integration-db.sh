#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "${SCRIPT_DIR}/../../../.." && pwd)"
COMPOSE_FILE="${SCRIPT_DIR}/docker-compose.integration-db.yml"
DEFAULT_URL="postgresql://postgres:postgres@127.0.0.1:5433/time_tracking_integration"

if [[ -z "${INTEGRATION_DB_URL:-}" && -f "${ROOT}/.env" ]]; then
  INTEGRATION_DB_URL="$(
    grep -E '^[[:space:]]*INTEGRATION_DB_URL=' "${ROOT}/.env" \
      | tail -n1 \
      | cut -d= -f2- \
      | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//' -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//"
  )" || true
fi

INTEGRATION_DB_URL="${INTEGRATION_DB_URL:-${DEFAULT_URL}}"
export DATABASE_URL="${INTEGRATION_DB_URL}"

docker compose -f "${COMPOSE_FILE}" up -d --wait

cd "${ROOT}"
# migrate/seed via exec so exported DATABASE_URL wins (package seed uses
# with-root-env and would overwrite with root .env → :5432).
pnpm --filter @time-tracking/db exec prisma migrate deploy
pnpm --filter @time-tracking/db exec node ./node_modules/tsx/dist/cli.mjs prisma/seed.ts

echo "Integration DB ready: ${INTEGRATION_DB_URL}"
