#!/usr/bin/env bash
# Launches the built app with a throwaway profile and runs the Virtual Pulpit end-to-end check (real Qwen + Piper).
set -euo pipefail
cd "$(dirname "$0")/.."
TMP=$(mktemp -d); export CDP_PORT=${CDP_PORT:-9224}
SANCTUARY_E2E=1 npx electron . --remote-debugging-port=$CDP_PORT --user-data-dir="$TMP/profile" >"$TMP/electron.log" 2>&1 &
PID=$!; trap 'kill $PID 2>/dev/null || true; rm -rf "$TMP"' EXIT
sleep 8
node scripts/e2e-pulpit.mjs
