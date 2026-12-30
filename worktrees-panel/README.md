# Worktrees Panel

A panel that lists every git worktree checkout of the focused space's repository, and a tab-bar toggle button for it.

Each row shows the checkout's branch (or `HEAD` when detached) and a dirty-file count; the changed files of a checkout are listed under it, collapsible, with add/delete counts and conflict marks. Clicking a row selects the Herdr space that lives in that checkout, or opens one when there is none. The list polls every 15 seconds and stays quiet while the panel is hidden.

Two views come from one mod:

- `props.view: "panel"` (default) — the panel body, placed in a layout's panel stack.
- `props.view: "toggle"` — a branch-icon button for the tab bar that shows and hides the panel column.

## Install

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/munza/herdr-mods/tree/main/worktrees-panel
```

## Use

Place the panel in a stack and the toggle in the tab row:

```json
{ "id": "worktrees", "type": "block", "content": { "mod": "worktrees-panel" } }
{ "id": "worktrees-toggle", "type": "block", "content": { "mod": "worktrees-panel", "props": { "view": "toggle" } }, "size": { "px": 40 } }
```

The toggle's `panel` action targets the `panel` container's `panel-body` stack, child `worktrees`.

Needs `git` on the machine the space runs on. No settings.
