@echo off
REM تشغيل نظام عبدالله الصارم الاستثمارية محلياً (مع حفظ دائم للبيانات)
cd /d "%~dp0"
set PORT=8080
start "" "http://localhost:%PORT%/index.html"
where py >nul 2>nul && (py -m http.server %PORT% & goto :eof)
where python >nul 2>nul && (python -m http.server %PORT% & goto :eof)
echo Neither python nor py found. Please install Python or use: npx serve .
pause
