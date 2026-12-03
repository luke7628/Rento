@echo off
title Rento
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Download it from https://nodejs.org and run this again.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Installing dependencies, first run only...
  call npm install
  if errorlevel 1 (
    echo npm install failed.
    pause
    exit /b 1
  )
)

echo.
echo   1. App   ^(real data, Supabase login^)
echo   2. Demo  ^(sample data, no login^)
echo.
choice /c 12 /n /m "Choose 1 or 2: "
if errorlevel 2 (set SCRIPT=dev:demo) else (set SCRIPT=dev)

echo.
echo Starting at http://localhost:3000  -  close this window to stop.
call npm run %SCRIPT% -- --open
pause
