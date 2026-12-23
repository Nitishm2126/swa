$StateDir  = Join-Path $env:LOCALAPPDATA "SWA-AutoSync"
$LogFile   = Join-Path $StateDir "auto-sync.log"
$PidFile   = Join-Path $StateDir "auto-sync.pid"
$StateFile = Join-Path $StateDir "state.json"

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "   SWA GitHub Auto-Sync Status" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan

# Check running process
$runningProcs = @()
if (Test-Path $PidFile) {
    $savedPid = (Get-Content $PidFile -ErrorAction SilentlyContinue | Select-Object -First 1).Trim()
    if ($savedPid -match '^\d+$') {
        $proc = Get-Process -Id ([int]$savedPid) -ErrorAction SilentlyContinue
        if ($proc -and $proc.ProcessName -eq "powershell") {
            $runningProcs = @($proc)
        }
    }
}

if ($runningProcs.Count -gt 0) {
    $pids = ($runningProcs | ForEach-Object { $_.Id }) -join ", "
    Write-Host "Process Status : RUNNING (PID: $pids)" -ForegroundColor Green
} else {
    Write-Host "Process Status : STOPPED" -ForegroundColor Yellow
}

# Check Task Scheduler entry
$task = Get-ScheduledTask -TaskName "SWA-GitHub-AutoSync" -ErrorAction SilentlyContinue
if ($task) {
    Write-Host "Startup Task   : REGISTERED ($($task.State))" -ForegroundColor Green
} else {
    Write-Host "Startup Task   : NOT REGISTERED" -ForegroundColor Yellow
}

# Check last known state
if (Test-Path $StateFile) {
    try {
        $state = Get-Content $StateFile -Raw | ConvertFrom-Json
        Write-Host "Repository     : $($state.RepoPath)"
        Write-Host "Branch         : $($state.Remote)/$($state.Branch)"
        Write-Host "Interval       : $($state.IntervalSeconds) seconds"
        Write-Host "Last Check     : $($state.LastCheck)"
        Write-Host "Sync Status    : $($state.Status)" -ForegroundColor Cyan
        Write-Host "Details        : $($state.Details)"
        if ($state.LastCommit) {
            Write-Host "Latest Commit  : $($state.LastCommit)"
        }
    } catch {
        Write-Host "State File     : Unreadable" -ForegroundColor Red
    }
} else {
    Write-Host "State File     : Not created yet" -ForegroundColor Gray
}

Write-Host ""
Write-Host "--- Recent Log Entries ---" -ForegroundColor Cyan
if (Test-Path $LogFile) {
    Get-Content $LogFile -Tail 10
} else {
    Write-Host "No log file found at $LogFile" -ForegroundColor Gray
}
Write-Host ""
