@echo off
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo [ERROR] Node.js 18+ is not installed on this machine.
  echo Please download and install Node.js LTS from: https://nodejs.org/
  echo.
  pause
  exit /b 1
)

echo Starting AI Skill Hub...
node src\server.js --open
if errorlevel 1 (
  echo.
  echo [ERROR] Failed to start AI Skill Hub.
  pause
)
