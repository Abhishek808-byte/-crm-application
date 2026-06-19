#!/usr/bin/env bash
set -e

REPO_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$REPO_DIR/python-backend"
BACKEND_LOG="/tmp/crm-backend.log"
NGROK_LOG="/tmp/crm-ngrok.log"

# Read port from backend .env or fallback to 8001
PORT_VAL=$(grep -E "^PORT=" "$BACKEND_DIR/.env" | cut -d'=' -f2 | tr -d '\r' | xargs 2>/dev/null)
PORT=${PORT_VAL:-8001}

# ── Kill any stale processes ──────────────────────────────────────────────────
pkill -f "uvicorn main:app --port $PORT" 2>/dev/null || true
pkill -f "uvicorn main:app" 2>/dev/null || true
pkill -f "ngrok http $PORT"  2>/dev/null || true
sleep 1

# ── Start FastAPI backend ─────────────────────────────────────────────────────
echo "Starting backend on port $PORT..."
cd "$BACKEND_DIR"
source venv/bin/activate
nohup uvicorn main:app --host 0.0.0.0 --port $PORT > "$BACKEND_LOG" 2>&1 &
BACKEND_PID=$!

# Wait for backend to be ready
for i in $(seq 1 15); do
  if curl -s http://localhost:$PORT/ > /dev/null 2>&1; then
    echo "  Backend ready (PID $BACKEND_PID)"
    break
  fi
  sleep 1
done

# ── Start ngrok tunnel ────────────────────────────────────────────────────────
echo "Starting ngrok tunnel..."
nohup ngrok http $PORT --log=stdout > "$NGROK_LOG" 2>&1 &
NGROK_PID=$!

# Wait for ngrok API to be ready
for i in $(seq 1 15); do
  URL=$(curl -s http://localhost:4040/api/tunnels 2>/dev/null \
        | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['tunnels'][0]['public_url'])" 2>/dev/null)
  if [ -n "$URL" ]; then
    echo "  Tunnel live: $URL"
    break
  fi
  sleep 1
done

echo ""
echo "Backend log : $BACKEND_LOG"
echo "Ngrok log   : $NGROK_LOG"
echo ""
echo "To stop:"
echo "  pkill -f 'uvicorn main:app --port $PORT' && pkill -f 'ngrok http $PORT'"
