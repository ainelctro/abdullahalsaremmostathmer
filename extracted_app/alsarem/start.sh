#!/usr/bin/env bash
# تشغيل نظام عبدالله الصارم الاستثمارية محلياً (مع حفظ دائم للبيانات)
cd "$(dirname "$0")"
PORT="${1:-8080}"
URL="http://localhost:$PORT/index.html"
echo "▸ تشغيل النظام على $URL"
( sleep 1.5; (command -v xdg-open >/dev/null && xdg-open "$URL") || (command -v open >/dev/null && open "$URL") ) >/dev/null 2>&1 &
if command -v python3 >/dev/null; then python3 -m http.server "$PORT";
elif command -v python >/dev/null; then python -m SimpleHTTPServer "$PORT";
else npx --yes serve -l "$PORT" .; fi
