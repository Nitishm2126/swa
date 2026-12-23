param(
    [string]$RepoPath = $PSScriptRoot,
    [string]$Branch = "main",
    [string]$Remote = "origin",
    [int]$IntervalSeconds = 30,
    [switch]$Once
)

# ============================================================
# Skill Wings Academy - Automated GitHub Synchronization
# Safe, non-destructive fast-forward sync from origin/main
# ============================================================

$ErrorActionPreference = "Continue"

$StateDir = Join-Path $env:LOCALAPPDATA "SWA-AutoSync"
if (-not (Test-Path $StateDir)) {
    New-Item -ItemType Directory -Path $StateDir -Force | Out-Null
}

$LogFile   = Join-Path $StateDir "auto-sync.log"
$PidFile   = Join-Path $StateDir "auto-sync.pid"
$StateFile = Join-Path $StateDir "state.json"

function Write-Log {
    param(
        [string]$Message,
        [ValidateSet("INFO", "WARN", "ERROR", "SYNC")]
        [string]$Level = "INFO"
    )
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $line = "[$timestamp] [$Level] $Message"
    try {
        if ((Test-Path $LogFile) -and (Get-Item $LogFile).Length -gt 2MB) {
            $backup = "$LogFile.old"
            if (Test-Path $backup) { Remove-Item $backup -Force }
            Move-Item $LogFile $backup -Force
        }
        Add-Content -Path $LogFile -Value $line -Encoding UTF8
    } catch {
        # Ignore log write errors
    }
    if ($Once -or $Host.Name -eq "ConsoleHost") {
        $color = switch ($Level) {
            "SYNC"  { "Green" }
            "WARN"  { "Yellow" }
            "ERROR" { "Red" }
            default { "Gray" }
        }
        Write-Host $line -ForegroundColor $color
    }
}

function Show-Notification {
    param(
        [string]$Title,
        [string]$Message
    )
    try {
        [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
        [Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] | Out-Null

        $escapedTitle = [System.Security.SecurityElement]::Escape($Title)
        $escapedMsg   = [System.Security.SecurityElement]::Escape($Message)

        $template = @"
<toast>
  <visual>
    <binding template="ToastGeneric">
      <text>$escapedTitle</text>
      <text>$escapedMsg</text>
    </binding>
  </visual>
</toast>
"@
        $xml = New-Object Windows.Data.Xml.Dom.XmlDocument
        $xml.LoadXml($template)
        $toast = [Windows.UI.Notifications.ToastNotification]::new($xml)
        $appId = "{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe"
        [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($appId).Show($toast)
    } catch {
        # Fallback: log only if toast API is unavailable
        Write-Log "Notification (toast unavailable): $Title - $Message" "INFO"
    }
}

function Save-State {
    param(
        [string]$Status,
        [string]$Details,
        [string]$LastCommit = "",
        [int]$ConsecutiveErrors = 0
    )
    $state = [ordered]@{
        Status            = $Status
        Details           = $Details
        RepoPath          = $RepoPath
        Branch            = $Branch
        Remote            = $Remote
        IntervalSeconds   = $IntervalSeconds
        Pid               = $PID
        LastCheck         = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
        LastCommit        = $LastCommit
        ConsecutiveErrors = $ConsecutiveErrors
    }
    try {
        $state | ConvertTo-Json -Depth 3 | Set-Content -Path $StateFile -Encoding UTF8
    } catch {
        # Ignore state write errors
    }
}

# Prevent duplicate background instances (skip mutex if running -Once)
$mutex = $null
$ownsMutex = $false
if (-not $Once) {
    $mutexName = "Local\SWA_AutoSync_Mutex"
    $createdNew = $false
    $mutex = New-Object System.Threading.Mutex($true, $mutexName, [ref]$createdNew)
    if (-not $createdNew) {
        Write-Log "Another instance of auto-sync is already running. Exiting." "WARN"
        exit 0
    }
    $ownsMutex = $true
    Set-Content -Path $PidFile -Value $PID -Encoding ASCII
}

$lastNotifiedKey = ""
$consecutiveErrors = 0

function Invoke-SyncCycle {
    if (-not (Test-Path (Join-Path $RepoPath ".git"))) {
        Write-Log "Not a git repository: $RepoPath" "ERROR"
        Save-State -Status "ERROR" -Details "Not a git repository" -ConsecutiveErrors (++$script:consecutiveErrors)
        return
    }

    Push-Location $RepoPath
    try {
        # Verify current branch
        $currentBranch = (& git rev-parse --abbrev-ref HEAD 2>$null).Trim()
        if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($currentBranch)) {
            Write-Log "Failed to determine current branch." "ERROR"
            Save-State -Status "ERROR" -Details "Could not determine current branch" -ConsecutiveErrors (++$script:consecutiveErrors)
            return
        }
        if ($currentBranch -ne $Branch) {
            $msg = "Current branch is '$currentBranch' (expected '$Branch'). Skipping auto-sync."
            Write-Log $msg "WARN"
            Save-State -Status "PAUSED" -Details $msg -ConsecutiveErrors 0
            return
        }

        # Fetch latest from remote
        $fetchOutput = & git fetch $Remote $Branch --quiet 2>&1
        if ($LASTEXITCODE -ne 0) {
            $script:consecutiveErrors++
            $errText = ($fetchOutput | Out-String).Trim()
            Write-Log "Network/fetch failed (attempt #$($script:consecutiveErrors)): $errText" "WARN"
            Save-State -Status "RETRYING" -Details "Fetch failed; will retry in ${IntervalSeconds}s" -ConsecutiveErrors $script:consecutiveErrors
            return
        }

        # Reset error count after successful fetch
        if ($script:consecutiveErrors -gt 0) {
            Write-Log "Network connection recovered after $($script:consecutiveErrors) failed attempt(s)." "INFO"
            $script:consecutiveErrors = 0
        }

        # Compare local HEAD and remote branch
        $localHead  = (& git rev-parse HEAD 2>$null).Trim()
        $remoteHead = (& git rev-parse "$Remote/$Branch" 2>$null).Trim()

        if ([string]::IsNullOrWhiteSpace($localHead) -or [string]::IsNullOrWhiteSpace($remoteHead)) {
            Write-Log "Unable to resolve HEAD or $Remote/$Branch." "ERROR"
            Save-State -Status "ERROR" -Details "Unable to resolve commit hashes" -ConsecutiveErrors (++$script:consecutiveErrors)
            return
        }

        $latestCommitInfo = (& git log -1 --pretty=format:"%h - %s (%an)" 2>$null).Trim()

        if ($localHead -eq $remoteHead) {
            # Up to date - avoid unnecessary Git operations
            Save-State -Status "UP_TO_DATE" -Details "No new commits on $Remote/$Branch" -LastCommit $latestCommitInfo -ConsecutiveErrors 0
            $script:lastNotifiedKey = ""
            return
        }

        # Count ahead / behind commits
        $behind = [int](& git rev-list --count "HEAD..$Remote/$Branch" 2>$null).Trim()
        $ahead  = [int](& git rev-list --count "$Remote/$Branch..HEAD" 2>$null).Trim()

        if ($behind -eq 0 -and $ahead -gt 0) {
            # Local is ahead; never auto-push
            Save-State -Status "AHEAD" -Details "Local branch is $ahead commit(s) ahead of $Remote/$Branch" -LastCommit $latestCommitInfo -ConsecutiveErrors 0
            return
        }

        # Remote has new commits ($behind -gt 0)
        # Check for uncommitted local changes (staged, unstaged, or untracked)
        $dirty = & git status --porcelain 2>$null
        if ($dirty) {
            $notifyKey = "DIRTY:$remoteHead"
            $msg = "$behind new commit(s) available on $Remote/$Branch, but local uncommitted changes exist. Skipping sync."
            Write-Log $msg "WARN"
            Save-State -Status "BLOCKED_LOCAL_CHANGES" -Details $msg -LastCommit $latestCommitInfo -ConsecutiveErrors 0
            if ($script:lastNotifiedKey -ne $notifyKey) {
                Show-Notification -Title "SWA Auto-Sync Paused" -Message "New GitHub updates are waiting, but you have uncommitted local changes."
                $script:lastNotifiedKey = $notifyKey
            }
            return
        }

        # If local and remote have diverged, do NOT auto-merge or force reset
        if ($ahead -gt 0 -and $behind -gt 0) {
            $notifyKey = "DIVERGED:${localHead}:${remoteHead}"
            $msg = "Branch diverged ($ahead ahead, $behind behind). Manual merge/pull required to prevent conflicts."
            Write-Log $msg "WARN"
            Save-State -Status "CONFLICT_DIVERGED" -Details $msg -LastCommit $latestCommitInfo -ConsecutiveErrors 0
            if ($script:lastNotifiedKey -ne $notifyKey) {
                Show-Notification -Title "SWA Auto-Sync Conflict" -Message "Local and GitHub branches have diverged. Please merge manually."
                $script:lastNotifiedKey = $notifyKey
            }
            return
        }

        # Safe fast-forward merge
        $mergeOutput = & git merge --ff-only "$Remote/$Branch" 2>&1
        if ($LASTEXITCODE -ne 0) {
            $errText = ($mergeOutput | Out-String).Trim()
            $notifyKey = "MERGE_FAIL:$remoteHead"
            Write-Log "Fast-forward sync failed: $errText" "ERROR"
            Save-State -Status "ERROR" -Details "Fast-forward failed: $errText" -LastCommit $latestCommitInfo -ConsecutiveErrors 0
            if ($script:lastNotifiedKey -ne $notifyKey) {
                Show-Notification -Title "SWA Auto-Sync Failed" -Message "Could not fast-forward $Branch. Check sync log for details."
                $script:lastNotifiedKey = $notifyKey
            }
            return
        }

        # Sync succeeded!
        $newCommitMsg    = (& git log -1 --pretty=format:"%s" 2>$null).Trim()
        $newCommitAuthor = (& git log -1 --pretty=format:"%an" 2>$null).Trim()
        $newCommitHash   = (& git log -1 --pretty=format:"%h" 2>$null).Trim()
        $summary         = "$newCommitHash - $newCommitMsg ($newCommitAuthor)"

        Write-Log "Synchronized $behind new commit(s) from $Remote/$Branch. Latest: $summary" "SYNC"
        Save-State -Status "SYNCED" -Details "Updated to $newCommitHash ($behind commit(s))" -LastCommit $summary -ConsecutiveErrors 0
        Show-Notification -Title "SWA Website Updated" -Message "$newCommitMsg`nBy: $newCommitAuthor"
        $script:lastNotifiedKey = ""
    } catch {
        $script:consecutiveErrors++
        Write-Log "Unexpected error during sync cycle: $_" "ERROR"
        Save-State -Status "ERROR" -Details $_.Exception.Message -ConsecutiveErrors $script:consecutiveErrors
    } finally {
        Pop-Location
    }
}

try {
    Write-Log "Auto-sync started (Repo: $RepoPath, Branch: $Branch, Interval: ${IntervalSeconds}s, PID: $PID)." "INFO"
    if ($Once) {
        Invoke-SyncCycle
        exit 0
    }

    while ($true) {
        Invoke-SyncCycle
        Start-Sleep -Seconds $IntervalSeconds
    }
} finally {
    if ($ownsMutex) {
        if (Test-Path $PidFile) {
            Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
        }
        $mutex.ReleaseMutex()
        $mutex.Dispose()
    }
    Write-Log "Auto-sync stopped (PID: $PID)." "INFO"
}
