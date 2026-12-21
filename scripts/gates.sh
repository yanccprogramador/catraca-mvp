#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if ! curl -sf http://localhost:3080/health >/dev/null; then
  ./scripts/up.sh
fi
for dir in api web; do
  if [ ! -d "$dir/node_modules" ]; then
    (cd "$dir" && npm ci)
  fi
done
(cd api && npm test)
(cd web && npm test)
