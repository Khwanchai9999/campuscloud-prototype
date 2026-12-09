@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist node_modules (
  echo Installing dependencies... first run only
  call npm install
)
echo Starting CampusCloud at http://localhost:5173
start "" http://localhost:5173
call npm run dev -- --host 127.0.0.1 --port 5173
pause
