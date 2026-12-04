#!/usr/bin/env bash
# عبدالله الصارم الاستثمارية — مشغل سطح المكتب (Mac / Linux)

DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
APP_FILE="file://$DIR/app.html"

echo "تشغيل تطبيق عبدالله الصارم الاستثمارية..."

if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS
    if [ -d "/Applications/Google Chrome.app" ]; then
        open -na "Google Chrome" --args --app="$APP_FILE" --window-size=1300,850
    elif [ -d "/Applications/Microsoft Edge.app" ]; then
        open -na "Microsoft Edge" --args --app="$APP_FILE" --window-size=1300,850
    else
        open "$APP_FILE"
    fi
else
    # Linux
    if command -v google-chrome &> /dev/null; then
        google-chrome --app="$APP_FILE" --window-size=1300,850 &
    elif command -v chromium &> /dev/null; then
        chromium --app="$APP_FILE" --window-size=1300,850 &
    else
        xdg-open "$APP_FILE" &
    fi
fi
