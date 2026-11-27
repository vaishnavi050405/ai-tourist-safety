@echo off
setlocal
cd /d "%~dp0"
echo Starting backend in development mode on port 5001...
set "PORT=5001"
npm run dev
endlocal
