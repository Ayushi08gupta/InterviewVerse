@echo off
echo.
echo  ============================================
echo   InterviewVerse AI - Development Server
echo  ============================================
echo.
echo  Starting Backend on http://localhost:5000
echo  Starting Frontend on http://localhost:5173
echo.

start "InterviewVerse - Backend" cmd /k "cd /d %~dp0server && npm run dev"
timeout /t 3 /nobreak >nul
start "InterviewVerse - Frontend" cmd /k "cd /d %~dp0client && npm run dev"

echo  Both servers starting...
echo  Open: http://localhost:5173
echo.
