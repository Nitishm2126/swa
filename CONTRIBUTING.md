# Contributing to Skill Wings Academy

Welcome to the Skill Wings Academy repository. Follow this guide to keep `main` always working and collaborate smoothly across our 3–4 developer team.

## 1. Prerequisites

- **Git** (latest 2.x)
- **Node.js** `>= 20` (comes with `npm`)
- **GitHub access** to `Nitishm2126/swa`

> **Windows PowerShell tip:** If `npm` fails with an execution-policy error (`running scripts is disabled`), use `npm.cmd` (or run commands in Git Bash / Command Prompt).

## 2. First-Time Setup

```bash
git clone https://github.com/Nitishm2126/swa.git
cd swa
npm install        # installs dev tools and Husky git hooks automatically
cp .env.example .env.local   # fill local values when Phase 1 app code lands
```

Verify everything works:

```bash
npm run lint
npm run format:check
npm run build
npm test
```

## 3. Branching & Commit Rules

- **`main` is always working.** Never commit or push directly to `main`.
- Use **short-lived branches** named:
  - `feat/<short-name>` — new features (e.g., `feat/qr-attendance`)
  - `fix/<short-name>` — bug fixes (e.g., `fix/receipt-number-gap`)
  - `chore/<short-name>` — docs, config, CI, refactors (e.g., `chore/add-eslint`)
- Use **Conventional Commits** (`type: concise summary`):
  - Allowed types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`
  - Examples:
    - `feat: add dynamic QR token rotation`
    - `fix: prevent duplicate attendance scans`
    - `docs: clarify DPDP parental consent flow`
- Merge pull requests using **Squash and merge** after at least **1 approval** and **passing CI checks**.
- Git hooks run automatically on commit:
  - `pre-commit` — formats and lints staged files via `lint-staged`
  - `commit-msg` — rejects commit messages that don't follow Conventional Commits

## 4. Daily Commands

```bash
# Start a new task from latest main
git checkout main
git pull --ff-only origin main
git checkout -b feat/my-task

# Work, inspect, commit, push
git status
git add <files>
git commit -m "feat: describe change"
git push -u origin feat/my-task

# Open a pull request (GitHub CLI)
gh pr create --fill

# Run local checks before opening a PR
npm run lint && npm run format:check && npm run build && npm test

# Auto-format files
npm run format
```

## 5. Resolving Merge Conflicts

When your PR branch falls behind `main`:

```bash
git checkout main
git pull --ff-only origin main
git checkout feat/my-task
git merge main
```

1. Open every conflicted file and resolve the `<<<<<<<` / `=======` / `>>>>>>>` markers carefully.
2. Re-run checks (`npm run lint && npm run build && npm test`).
3. Stage and commit the merge:

```bash
git add <resolved-files>
git commit
git push
```

> Avoid `git push --force` on shared branches. If you get stuck, ask the team before rewriting history.

## 6. Security & Data Rules

- Never commit `.env`, `.env.local`, API keys, Razorpay live keys, Supabase `service_role` keys, or real student data.
- Check `.env.example` when adding a new environment variable.
- Keep line endings consistent — `.gitattributes` and `.editorconfig` handle LF/CRLF automatically across Windows, macOS, and Linux.

## 7. Team & Admin Reference

- Maintainers: `@Nitishm2126` (owner/admin), `@Praveen5975`, `@Saranesh543`
- Product spec: see [PRD.md](PRD.md) and [docs/PRD-ANALYSIS.md](docs/PRD-ANALYSIS.md)
