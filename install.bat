@echo off
echo.
echo  ============================================
echo   InterviewVerse AI - Install All Dependencies
echo  ============================================
echo.

echo  Installing server dependencies...
cd /d %~dp0server
npm install

echo.
echo  Installing client dependencies...
cd /d %~dp0client
npm install

echo.
echo  ============================================
echo   Installation complete!
echo   Run start-dev.bat to launch the app.
echo  ============================================
echo.
pause
