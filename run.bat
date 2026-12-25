@echo off
title TaskFlow Pro
echo ===================================================
echo              Starting TaskFlow Pro
echo ===================================================
echo.

cd /d "%~dp0"
echo Opening TaskFlow Pro in your default browser...
npm run dev -- --open

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo An error occurred while starting the application.
    pause
)
