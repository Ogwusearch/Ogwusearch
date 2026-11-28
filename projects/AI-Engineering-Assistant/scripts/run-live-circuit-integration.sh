#!/usr/bin/env bash
set -Eeuo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
REPO_ROOT="${OGWUSEARCH_REPO_ROOT:-$(cd -- "$PROJECT_DIR/../.." && pwd)}"
API_DIR="$REPO_ROOT/services/engineering-api"
PORT="${OGWUSEARCH_LOCAL_TEST_API_PORT:-38761}"
HOST="127.0.0.1"
BASE_URL="http://${HOST}:${PORT}"
API_LOG="$(mktemp "ogwusearch-api-local-test.XXXXXX.log")"
API_PID=""

cleanup() {
  local status=$?
  trap - EXIT
  if [[ -n "$API_PID" ]] && kill -0 "$API_PID" 2>/dev/null; then
    kill -TERM "$API_PID" 2>/dev/null || true
    wait "$API_PID" 2>/dev/null || true
  fi
  if [[ $status -ne 0 ]]; then
    echo >&2
    echo "Local-test API log (credentials are not logged by the service):" >&2
    cat "$API_LOG" >&2 || true
  fi
  rm -f "$API_LOG"
  exit "$status"
}
trap cleanup EXIT

if [[ ! -d "$REPO_ROOT/.git" ]]; then
  echo "ERROR: repository not found at $REPO_ROOT" >&2
  exit 1
fi
if [[ ! -f "$API_DIR/src/http/server.ts" ]]; then
  echo "ERROR: Engineering API source not found at $API_DIR" >&2
  exit 1
fi
if [[ ! -f "$PROJECT_DIR/pyproject.toml" ]]; then
  echo "ERROR: Python project not found at $PROJECT_DIR" >&2
  exit 1
fi

python3 - "$PORT" <<'PY'
import socket
import sys

port = int(sys.argv[1])
if not 1024 <= port <= 65535:
    raise SystemExit("Local integration port must be between 1024 and 65535.")
with socket.socket() as sock:
    try:
        sock.bind(("127.0.0.1", port))
    except OSError as exc:
        raise SystemExit(f"Local integration port {port} is unavailable: {exc}")
PY

TEST_TOKEN="$(python3 -c 'import secrets; print(secrets.token_urlsafe(48))')"

export NODE_ENV=test
export OGWUSEARCH_ENVIRONMENT=test
export OGWUSEARCH_ENGINEERING_API_MODE=local-test
export OGWUSEARCH_ENGINEERING_API_HOST="$HOST"
export OGWUSEARCH_ENGINEERING_API_PORT="$PORT"
export OGWUSEARCH_ENGINEERING_API_TEST_TOKEN="$TEST_TOKEN"
export OGWUSEARCH_ENGINEERING_API_BASE_URL="$BASE_URL"
export OGWUSEARCH_ENGINEERING_API_TOKEN="$TEST_TOKEN"

echo "[1/4] Building the TypeScript Engineering API..."
cd "$REPO_ROOT"
pnpm --filter @ogwusearch/engineering-api build

echo
echo "[2/4] Starting the loopback-only API with ephemeral test credentials..."
node "$API_DIR/dist/dev/start-local-test.js" >"$API_LOG" 2>&1 &
API_PID=$!

ready=0
for _ in $(seq 1 60); do
  if ! kill -0 "$API_PID" 2>/dev/null; then
    echo "ERROR: local-test API exited before becoming ready." >&2
    exit 1
  fi
  if python3 - "$BASE_URL/health" <<'PY' >/dev/null 2>&1
import sys
from urllib.request import urlopen

with urlopen(sys.argv[1], timeout=0.5) as response:
    if response.status != 200:
        raise SystemExit(1)
PY
  then
    ready=1
    break
  fi
  sleep 0.25
done

if [[ $ready -ne 1 ]]; then
  echo "ERROR: local-test API did not become healthy at $BASE_URL/health" >&2
  exit 1
fi

echo "API health check passed at $BASE_URL/health"

echo
echo "[3/4] Calling the TypeScript circuit engine through Python HTTPX..."
cd "$PROJECT_DIR"
uv run python scripts/live_circuit_smoke.py

echo
echo "[4/4] Integration run completed; stopping the local API..."
echo "The ephemeral token was held in process memory/environment only and was not written to disk."
