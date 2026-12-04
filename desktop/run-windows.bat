@echo off
chcp 65001 > nul
title عبدالله الصارم الاستثمارية — تطبيق سطح المكتب

echo ========================================================
echo     عبدالله الصارم الاستثمارية — نظام حسابات المستثمرين
echo     Abdullah Alsarem Investment — Desktop Application
echo ========================================================
echo.
echo جاري تشغيل تطبيق سطح المكتب...

:: Check for Microsoft Edge or Google Chrome to launch in App Mode
set APP_URL="%~dp0app.html"

if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
    start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app="%APP_URL%" --window-size=1300,850
    exit /b
)

if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
    start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" --app="%APP_URL%" --window-size=1300,850
    exit /b
)

if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
    start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app="%APP_URL%" --window-size=1300,850
    exit /b
)

if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" (
    start "" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" --app="%APP_URL%" --window-size=1300,850
    exit /b
)

:: Fallback: Open with default browser
start "" "%APP_URL%"
exit /b
