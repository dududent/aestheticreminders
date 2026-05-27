@echo off
echo.
echo  ========================================
echo    AestheticCare - Recall System
echo  ========================================
echo.
echo  Starting API server on  http://localhost:3001
echo  Starting web app on     http://localhost:5173
echo.

start "AestheticCare API" cmd /k "cd /d %~dp0server && npx tsx src/index.ts"
timeout /t 2 /nobreak >nul
start "AestheticCare Web" cmd /k "cd /d %~dp0client && npm run dev"
timeout /t 3 /nobreak >nul

echo  Both servers started.
echo  Open your browser at: http://localhost:5173
echo.
start "" http://localhost:5173
