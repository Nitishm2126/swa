# Skill Wings Academy — Automated GitHub Synchronization

This folder includes a safe, background PowerShell synchronization system for the Skill Wings Academy website repository (`https://github.com/Nitishm2126/swa`, branch `main`).

## Files Included

| File | Purpose |
|---|---|
| `auto-sync.ps1` | Background monitor that fetches `origin/main` every 30 seconds and performs safe fast-forward pulls only. |
| `start-sync.bat` | Starts `auto-sync.ps1` in the background (hidden window) and shows its status. |
| `stop-sync.bat` | Stops any running `auto-sync.ps1` background process cleanly. |
| `sync-status.ps1` | Shows whether auto-sync is running, startup task status, last check time, latest commit, and recent log entries. |
| `README-AUTO-SYNC.md` | This guide. |

Logs and state files are stored outside the repository so your Git working tree stays clean:
- `%LOCALAPPDATA%\SWA-AutoSync\auto-sync.log`
- `%LOCALAPPDATA%\SWA-AutoSync\state.json`
- `%LOCALAPPDATA%\SWA-AutoSync\auto-sync.pid`

## How It Works

1. Every **30 seconds**, `auto-sync.ps1` runs `git fetch origin main --quiet`.
2. If there are **no new commits**, it does nothing.
3. If there **are new commits**:
   - Checks `git status --porcelain`. If you have **any uncommitted local changes** or untracked files, it **pauses syncing** and shows a notification so your work is never overwritten.
   - If your local branch and GitHub have **diverged**, it notifies you to merge manually.
   - If your working tree is clean and a **fast-forward** is possible, it runs `git merge --ff-only origin/main`, logs the update, and shows a Windows toast notification with the commit message and author.
4. It **never** runs `git reset --hard`, `git clean -fd`, force push, or automatic push.
5. Temporary network failures are logged and automatically retried on the next 30-second cycle.
6. A local mutex prevents multiple background instances from running at the same time.

## Setup for the Second Developer (Friend)

On the second Windows 11 computer:

1. Clone the repository (or open your existing cloned folder) and make sure you are signed in to Git (`git config --list` / Git Credential Manager).
2. Double-click `start-sync.bat` to start background syncing immediately.
3. (Optional) Register it to run automatically at Windows logon using PowerShell:

```powershell
$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$(Join-Path (Get-Location) 'auto-sync.ps1')`""
$trigger = New-ScheduledTaskTrigger -AtLogOn
Register-ScheduledTask -TaskName "SWA-GitHub-AutoSync" -Action $action -Trigger $trigger -Description "Auto-sync Skill Wings Academy repo from GitHub" -Force
```

## Useful Commands

- **Check status:** Right-click `sync-status.ps1` → *Run with PowerShell*, or run:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\sync-status.ps1
  ```
- **Run a single check manually:**
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\auto-sync.ps1 -Once
  ```
- **Start / Stop background sync:** Double-click `start-sync.bat` or `stop-sync.bat`.
- **View full log:** Open `%LOCALAPPDATA%\SWA-AutoSync\auto-sync.log` in Notepad.
