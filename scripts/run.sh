#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
cd "$PROJECT_DIR"

EXPOSE_PORT=$(awk -F '[ =]+' '/^expose_port/ {gsub(/[^0-9]/, "", $2); print $2; exit}' .preview 2>/dev/null || echo 5000)
EXPOSE_PORT=${EXPOSE_PORT:-5000}

free_port() {
  local port="$1"
  if command -v fuser >/dev/null 2>&1; then
    fuser -k "${port}/tcp" 2>/dev/null || true
  elif command -v ss >/dev/null 2>&1; then
    local pids
    pids=$(ss -ltnpH 2>/dev/null | awk -v p=":${port}" '$4 ~ p"$" {print $0}' | grep -oE 'pid=[0-9]+' | cut -d= -f2 | sort -u || true)
    [ -n "$pids" ] && kill $pids 2>/dev/null || true
  fi
}

free_port "$EXPOSE_PORT"
sleep 1

pnpm import:cases
exec pnpm exec next dev --hostname 0.0.0.0 --port "$EXPOSE_PORT"
