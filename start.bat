@echo off
echo ============================================
echo   LogiSense AI - Supply Chain Intelligence
echo ============================================
echo.

cd /d "%~dp0"

echo [1/3] Installing backend dependencies...
cd backend
pip install -r requirements.txt
if errorlevel 1 (echo BACKEND INSTALL FAILED & pause & exit /b 1)
echo Backend dependencies installed.
echo.

echo [2/3] Starting backend (port 8000)...
start "LogiSense Backend" cmd /k "python -m uvicorn main:app --reload --port 8000"
timeout /t 3 /nobreak >nul

echo [3/3] Installing and starting frontend (port 5173)...
cd ..\frontend
call npm install
if errorlevel 1 (echo FRONTEND INSTALL FAILED & pause & exit /b 1)
start "LogiSense Frontend" cmd /k "npm run dev"

echo.
echo ============================================
echo   Backend:  http://localhost:8000
echo   Frontend: http://localhost:5173
echo   API Docs: http://localhost:8000/docs
echo ============================================
echo.
echo Opening browser in 5 seconds...
timeout /t 5 /nobreak >nul
start http://localhost:5173
