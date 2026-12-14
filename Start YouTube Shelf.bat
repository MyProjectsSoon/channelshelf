@echo off
title YouTube Shelf
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Opening https://nodejs.org - install the LTS version, then run this again.
  start https://nodejs.org
  pause
  exit /b 1
)
if not exist node_modules (
  echo First run: installing dependencies, this takes a minute...
  call npm install
  if errorlevel 1 ( pause & exit /b 1 )
)
echo Starting YouTube Shelf. Keep this window open while you use the app; close it to stop.
call npm run dev -- --open
pause
