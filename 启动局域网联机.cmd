@echo off
setlocal
cd /d "%~dp0"
where.exe npm.cmd >nul 2>nul
if errorlevel 1 (
  echo Please install Node.js 22.12 or newer, then try again.
  pause
  exit /b 1
)
if not exist "node_modules\ws\package.json" goto install
if exist "node_modules\.bin\vite.cmd" goto start
:install
call npm.cmd install --no-audit --no-fund
if errorlevel 1 goto failed
:start
call npm.cmd run lan
if not errorlevel 1 exit /b 0
:failed
pause
exit /b 1
