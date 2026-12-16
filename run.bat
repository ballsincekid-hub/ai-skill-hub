@echo off
chcp 65001 >nul
cd /d "%~dp0"

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo.
  echo [ERROR] Node.js is not installed on this machine.
  echo [ERROR] ไม่พบโปรแกรม Node.js ในเครื่อง (ต้องใช้ Node.js 18 ขึ้นไป)
  echo.
  echo Please download and install Node.js LTS from: https://nodejs.org/
  echo กรุณาดาวน์โหลดและติดตั้ง Node.js ได้ที่: https://nodejs.org/
  echo.
  pause
  exit /b 1
)

echo Starting AI Skill Hub...
node src/server.js --open
if %errorlevel% neq 0 (
  echo.
  echo [ERROR] Failed to start AI Skill Hub.
  pause
)
