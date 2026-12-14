#!/usr/bin/env bash
set -euo pipefail
node mock/server.cjs &
mock_pid=$!
trap 'kill "$mock_pid" 2>/dev/null || true; wait "$mock_pid" 2>/dev/null || true' EXIT
for ((attempt = 0; attempt < 40; attempt++)); do
  kill -0 "$mock_pid"
  if curl --silent --fail http://127.0.0.1:3210/health >/dev/null; then
    "$@"
    exit
  fi
  sleep 0.25
done
echo 'Mock API did not become ready on port 3210.' >&2
exit 1
