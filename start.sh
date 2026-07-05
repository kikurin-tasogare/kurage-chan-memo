#!/bin/sh
set -eu

PORT="${PORT:-5173}"
DIR="$(CDPATH= cd -- "$(dirname "$0")" && pwd)"

if command -v lsof >/dev/null 2>&1; then
  OLD_PID="$(lsof -t -iTCP:"$PORT" -sTCP:LISTEN 2>/dev/null || true)"
  if [ -n "$OLD_PID" ]; then
    echo "Stopping old server on port $PORT (pid $OLD_PID)..."
    kill "$OLD_PID" 2>/dev/null || true
    sleep 1
  fi
fi

cd "$DIR"

echo ""
echo "クラゲちゃんメモ — local preview"
echo "  PC:     http://localhost:$PORT"
echo ""
echo "  iPhone (同じWi-Fi):"
FOUND_IP=0
if command -v ipconfig >/dev/null 2>&1; then
  for IFACE in en0 en1 en5; do
    IP="$(ipconfig getifaddr "$IFACE" 2>/dev/null || true)"
    if [ -n "$IP" ]; then
      echo "    http://$IP:$PORT"
      FOUND_IP=1
    fi
  done
fi
if [ "$FOUND_IP" -eq 0 ]; then
  echo "    (Wi-Fi IPが見つかりませんでした)"
fi
echo ""
echo "  iPhoneで開けないとき: ./share.sh"
echo ""
echo "Stop with Ctrl+C"
echo ""

exec python3 -m http.server "$PORT" --bind 0.0.0.0
