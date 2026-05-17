@echo off
echo ========================================
echo   MyBlog Startup Script
echo ========================================
echo.

echo [1/2] Starting Backend (Port 3001)...
start "Backend" cmd /k "cd /d %~dp0backend && npm install && npm start"

timeout /t 3 /nobreak >nul

echo [2/2] Starting Frontend (Port 5173)...
start "Frontend" cmd /k "cd /d %~dp0frontend && npm install && npm run dev"

echo.
echo ========================================
echo   Services Starting...
echo   Backend: http://localhost:3001
echo   Frontend: http://localhost:5173
echo ========================================
echo.
pause
