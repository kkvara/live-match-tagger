@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Per avviare l'app sul PC installa Node.js 22.12 o successivo.
  pause
  exit /b 1
)
echo Apri http://127.0.0.1:4173 nel browser. Per chiudere il server premi Ctrl+C.
start "" "http://127.0.0.1:4173"
node scripts\serve.mjs
pause