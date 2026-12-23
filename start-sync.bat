@echo off
title SWA Auto-Sync Starter
set "SCRIPT_DIR=%~dp0"
set "SYNC_SCRIPT=%SCRIPT_DIR%auto-sync.ps1"

if not exist "%SYNC_SCRIPT%" (
    echo [ERROR] auto-sync.ps1 not found in %SCRIPT_DIR%
    pause
    exit /b 1
)

echo Starting SWA GitHub Auto-Sync in background...
powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command "Start-Process powershell.exe -ArgumentList '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File ""%SYNC_SCRIPT%""' -WindowStyle Hidden"
timeout /t 2 /nobreak >nul
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT_DIR%sync-status.ps1"
echo.
pause
