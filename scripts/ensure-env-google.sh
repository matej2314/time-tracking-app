#!/usr/bin/env bash
# Ensure monorepo-root .env.google is a writable file (OAuth refresh at runtime).
# Prod: named volume at GOOGLE_OAUTH_DIR + symlink to /app/.env.google.
# Dev bind-mount of a host file at /app/.env.google: leave as-is.
set -euo pipefail

OAUTH_DIR="${GOOGLE_OAUTH_DIR:-/app/oauth}"
TARGET="${OAUTH_DIR}/.env.google"
LINK="/app/.env.google"

mkdir -p "${OAUTH_DIR}"

if [[ ! -f "${TARGET}" ]]; then
  install -m 600 /dev/null "${TARGET}"
fi

# Real file from host bind mount (docker-compose.dev.yml) — do not replace.
if [[ -f "${LINK}" && ! -L "${LINK}" ]]; then
  exec "$@"
fi

# Leftover directory from mounting a missing host path as a "file".
if [[ -d "${LINK}" && ! -L "${LINK}" ]]; then
  rm -rf "${LINK}"
fi

ln -sfn "${TARGET}" "${LINK}"
chmod 600 "${TARGET}"

exec "$@"
