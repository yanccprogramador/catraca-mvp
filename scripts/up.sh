#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose -p catraca up -d --build
for _ in $(seq 1 60); do
  if curl -sf http://localhost:3080/health >/dev/null && curl -sf http://localhost:5173 >/dev/null; then
    echo "Catraca no ar: http://localhost:5173 e http://localhost:3080"
    exit 0
  fi
  sleep 2
done
echo "A Catraca não respondeu a tempo" >&2
docker compose -p catraca logs
exit 1
