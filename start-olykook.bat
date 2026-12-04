@echo off
setlocal
title Olykook
cd /d "%~dp0"

echo.
echo   ==============================
echo     Olykook - starting up
echo   ==============================
echo.

rem --- 1. Node.js must be installed (version 22 or newer) ---
where node >nul 2>nul
if errorlevel 1 (
  echo   Node.js is not installed on this computer.
  echo   Opening the download page. Install the "LTS" version,
  echo   then double-click start-olykook.bat again.
  start "" https://nodejs.org/en/download
  echo.
  pause
  exit /b 1
)

for /f "delims=." %%v in ('node -p "process.versions.node"') do set NODE_MAJOR=%%v
if %NODE_MAJOR% LSS 22 (
  echo   Your Node.js is too old. Olykook needs version 22 or newer.
  echo   Opening the download page. Install the "LTS" version,
  echo   then double-click start-olykook.bat again.
  start "" https://nodejs.org/en/download
  echo.
  pause
  exit /b 1
)

rem --- 2. First run only: download the libraries Olykook uses ---
if not exist "node_modules\" (
  echo   First run: installing what Olykook needs. This takes a minute or two...
  echo.
  call npm install
  if errorlevel 1 (
    echo.
    echo   Install failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
  echo.
)

rem --- 3. Settings file (optional API keys go in here) ---
if not exist ".env" (
  copy /y ".env.example" ".env" >nul
  echo   Created the settings file ".env". You can add optional API keys to it later.
  echo.
)

rem --- 4. Start Olykook and open it in the browser ---
echo   Olykook will open in your browser at http://localhost:3000
echo   Keep this window open while you use it. Close this window to stop Olykook.
echo.
rem Wait ~6 seconds for the server, then open the browser (ping is a delay that works in any window).
start "" /b cmd /c "ping -n 7 127.0.0.1 >nul & start http://localhost:3000"
call npm start

echo.
echo   Olykook stopped. If you saw an error about port 3000 being in use,
echo   close the other Olykook window (or change PORT in .env) and try again.
pause
