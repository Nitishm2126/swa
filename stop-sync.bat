@echo off
title SWA Auto-Sync Stopper
echo Stopping SWA GitHub Auto-Sync...

powershell.exe -NoProfile -ExecutionPolicy Bypass -Command ^
  "$pidFile = Join-Path $env:LOCALAPPDATA 'SWA-AutoSync\auto-sync.pid'; " ^
  "$stopped = $false; " ^
  "if (Test-Path $pidFile) { " ^
  "  $p = (Get-Content $pidFile -ErrorAction SilentlyContinue).Trim(); " ^
  "  if ($p -match '^\d+$') { " ^
  "    $proc = Get-Process -Id ([int]$p) -ErrorAction SilentlyContinue; " ^
  "    if ($proc) { Stop-Process -Id $proc.Id -Force; Write-Host \"Stopped process PID $($proc.Id).\" -ForegroundColor Green; $stopped = $true } " ^
  "  } " ^
  "  Remove-Item $pidFile -Force -ErrorAction SilentlyContinue; " ^
  "} " ^
  "Get-CimInstance Win32_Process -Filter \"Name='powershell.exe'\" | Where-Object { $_.CommandLine -like '*auto-sync.ps1*' } | ForEach-Object { " ^
  "  Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue; " ^
  "  Write-Host \"Stopped process PID $($_.ProcessId).\" -ForegroundColor Green; " ^
  "  $stopped = $true; " ^
  "}; " ^
  "if (-not $stopped) { Write-Host 'No running auto-sync process found.' -ForegroundColor Yellow }"

echo.
pause
