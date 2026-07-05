#!/bin/sh
set -eu

PORT="${PORT:-5173}"
DIR="$(CDPATH= cd -- "$(dirname "$0")" && pwd)"

echo ""
echo "=== iPhone で開くためのチェック ==="
echo ""

IP=""
for IFACE in en0 en1 en5; do
  CAND="$(ipconfig getifaddr "$IFACE" 2>/dev/null || true)"
  if [ -n "$CAND" ]; then
    IP="$CAND"
    break
  fi
done

if [ -z "$IP" ]; then
  echo "Wi-Fi IP が見つかりません。Mac を Wi-Fi に接続してください。"
  exit 1
fi

URL="http://${IP}:${PORT}/"
echo "iPhone の Safari / Chrome で次を開いてください:"
echo ""
echo "  $URL"
echo ""
echo "注意:"
echo "  - localhost は iPhone では使えません"
echo "  - https ではなく http です"
echo "  - Mac と iPhone は同じ Wi-Fi に接続してください"
echo "  - ゲスト Wi-Fi だと端末同士が見えないことがあります"
echo ""

if ! lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "サーバーが止まっているので起動します..."
  exec "$DIR/start.sh"
fi

echo "サーバーは起動中です。"
echo ""
echo "それでも開けない場合:"
echo "  1. Mac: システム設定 → ネットワーク → ファイアウォール"
echo "     Python の受信を許可する（または一時的にファイアウォールOFF）"
echo "  2. iPhone: VPN / iCloudプライベートリレーを OFF"
echo "  3. ルーターの「端末間通信禁止/AP isolation」を OFF"
echo ""
echo "公開URLで確認したい場合は README の GitHub Pages 手順が確実です。"
echo ""
