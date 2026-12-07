#!/usr/bin/env bash
# Builds fixtures, launches the built app with a throwaway profile and test-only RPC hooks, runs the smoke test.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP=$(mktemp -d); export FX_DIR="$TMP/fx" CDP_PORT=${CDP_PORT:-9223}
python3 scripts/make-fixtures.py "$FX_DIR"
SANCTUARY_E2E=1 npx electron . --remote-debugging-port=$CDP_PORT --user-data-dir="$TMP/profile" >"$TMP/electron.log" 2>&1 &
PID=$!; trap 'kill $PID 2>/dev/null || true; rm -rf "$TMP"' EXIT
sleep 8
node scripts/e2e-smoke.mjs
