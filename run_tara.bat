@echo off
echo ========================================================
echo Starting TARA AI Assistant Ecosystem (Next.js + FastAPI)
echo ========================================================

:: 1. Launch FastAPI Backend
echo Booting FastAPI Backend Server...
start "TARA Backend Server" cmd /k "cd backend && .\venv\Scripts\python -m uvicorn app.main:app --host 127.0.0.1 --port 8000"

:: 2. Launch Next.js Frontend
echo Booting Next.js Frontend Web Client...
start "TARA Frontend Client" cmd /k "npm run dev"

echo Ecosystem startup completed! Check opened terminal shells.
echo Press any key to stop.
pause
