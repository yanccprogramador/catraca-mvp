#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if ! curl -sf http://localhost:3080/health >/dev/null; then
  ./scripts/up.sh
fi
(cd api && npm test)
(cd web && npm test)
