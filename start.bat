@echo off
echo ====================================
echo  Mai-UIUX - Bearing Search App
echo ====================================
echo.
echo Starting Backend (Flask :5566)...
start "Flask Backend" cmd /c "cd /d %~dp0backend && python app.py"
echo Starting Frontend (Vite)...
timeout /t 2 /nobreak >nul
start "Vite Frontend" cmd /c "cd /d %~dp0 && npx vite --open"
echo.
echo Both servers starting. Frontend will open in browser.
echo Close this window to keep servers running.
pause
