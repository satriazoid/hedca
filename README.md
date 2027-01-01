# Hedca - Herdr Desktop Extensions

> Mods and layouts for Herdr Desktop, built on Herdr's mod API: Git, files, tabs, settings, PRs and issues next to the branch.

[![JavaScript](https://img.shields.io/badge/JavaScript-Node_24-yellow.svg)](https://nodejs.org/)
[![Tests](https://img.shields.io/badge/Tests-node_--test-green.svg)](#)
[![License](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)

## Project

| Folder | Contents |
|---|---|
| `better-changes` | Git panel with staged, unstaged and unpushed files, diffs and history. |
| `better-files` | Read-only file browser with filter, Markdown preview and Git marks. |
| `better-sidebar` | Spaces, worktrees, branches and agents in one sidebar. |
| `better-tabs` | Draggable tabs that wrap and name themselves. |
| `better-config` | All mods' settings in one dialog. |
| `better-icons` | VS Code Material Icon Theme for the other mods. |
| `better-alerts` | System notifications when an agent needs you. |
| `better-search` | One popup that finds any tab, file, command or line. |
| `branch-pr` | GitHub PR panel with merge checks and diffs. |
| `branch-issue` | Linear or GitHub Issues panel following the branch. |
| `recent-files` | Sidebar row of folders you have opened. |
| `estro` | Layout installing all mods in one window. |
| `my-orca` | Personal Orca layout on the my-* mod clones. |
| `my-*`, `p5-*`, other personal mods | Clones of Herdr's shipped mods. |
| `site` | The docs site generator. |

## The mods

### The Better mods

- [Better Changes](better-changes/README.md)
- [Better Files](better-files/README.md)
- [Better Sidebar](better-sidebar/README.md)
- [Better Tabs](better-tabs/README.md)
- [Better Config](better-config/README.md)
- [Better Icons](better-icons/README.md)
- [Better Alerts](better-alerts/README.md)
- [Better Search](better-search/README.md)

### Branch panels

- [Branch PR](branch-pr/README.md)
- [Branch Issue](branch-issue/README.md)

### Board

- [Board](board/README.md)

## 1. Better Changes - 2026

> The Git panel: what changed, what is staged, what is unpushed.

- `mods/better-changes/main.js` - the panel's View; reads `props()` to pick what to draw.
- `mods/better-changes/mod.schema.json` - every setting's title, description, type, default and limits.
- `tests/` - node --test files with Herdr's API stubbed.

### 1.1 Actual Results

| Item | Value |
|---|---|
| Test suite | **537 tests, 528 pass, 7 fail, 2 skipped** (node --test, 2026-12-30) |

Full detail is in `better-changes/README.md`.

**Tools**: JavaScript, node --test, Git

## 2. Better Files - 2026

> The file browser beside your agents.

- `mods/better-files/files/model.js` - the file tree, filter and Markdown preview model.
- `mods/better-files/files/shell/` - platform shell commands behind one seam.
- `tests/` - node --test files, including the glued-scope files and shell tests.

### 2.1 Actual Results

| Item | Value |
|---|---|
| Test suite | **part of the 537-test run; files and shell tests pass except 7 pre-existing failures** (2026-12-30) |

Full detail is in `better-files/README.md`.

**Tools**: JavaScript, node --test, Git, curl

## 3. Branch PR and Branch Issue - 2026

> Your PR and your issues, next to the branch.

- `mods/branch-pr/` - GitHub PR panel: merge checks, files with diffs, merge when ready.
- `mods/branch-issue/` - Linear or GitHub Issues panel following the branch.
- `helper/` - the Go helper each mod builds on your machine at install.

### 3.1 Actual Results

| Item | Value |
|---|---|
| Go helpers | **not executed in this session** (Go 1.23+ required; run `go test ./...` in each `helper/`) |

Full detail is in `branch-pr/README.md` and `branch-issue/README.md`.

**Tools**: JavaScript, Go, gh CLI

## 4. Estro and My Orca layouts - 2026

> Two layouts that install their mods in one prompt.

- `estro/RECIPE.md` - install steps the agent follows to put every mod in one window.
- `my-orca/RECIPE.md` - install steps for the personal Orca layout on the my-* mods.
- `mods/` - the layout's mod clones the recipe installs.

### 4.1 Actual Results

| Item | Value |
|---|---|
| Install | **agent-driven via RECIPE.md**; no metrics recorded |

Full detail is in `estro/RECIPE.md` and `my-orca/RECIPE.md`.

**Tools**: JavaScript, Herdr mod API

## Quick Start

### Prerequisites

- Node.js 24 for the tests and the site
- Go 1.23+ for Branch PR and Branch Issue helpers
- Herdr Desktop to try a mod

### Execution

```powershell
node --test */tests/*.test.cjs site/tests/*.test.cjs
node site/build.cjs
```

Install a mod by pasting the install prompt into your Herdr agent with the mod's folder name.

## Folder Structure

```
hedca/
├── better-changes/     Better mod, with tests/
├── better-files/       Better mod, with tests/
├── better-sidebar/     Better mod, with tests/
├── better-tabs/        Better mod, with tests/
├── better-config/      Better mod, with tests/
├── better-icons/       Better mod, with tests/
├── better-alerts/      Better mod, with helper/ (Swift)
├── better-search/      Better mod, with tests/
├── branch-pr/          Branch panel, with helper/ (Go)
├── branch-issue/       Branch panel, with helper/ (Go)
├── recent-files/       sidebar row mod
├── estro/              layout: RECIPE.md and mods/
├── my-orca/            layout: RECIPE.md and mods/
├── my-*/               personal clones of Herdr's shipped mods
├── p5-*/               personal clones of Herdr's shipped pane mods
├── site/               the docs site generator
├── docs/               gifs and pictures for the READMEs
└── README.md
```

Every mod folder keeps the same shape: `mods/<mod>/` (the code Herdr loads), `tests/` where the mod has them, `README.md` and `RECIPE.md`.

## Notes

- Tests and the site build run on demand; results above are from the 2026-12-30 run.
- Each mod folder has its own README and RECIPE read by the installing agent.
- This project is not investment advice. For education, exploration, and research only.

## Author

satriazoid - Fullstack Developer

## License

This project is licensed under the [Apache-2.0 License](LICENSE).
