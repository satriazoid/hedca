# My Orca

A brief: enough to rebuild the [my-orca](layouts/my-orca.json) layout from an empty folder. The files next to it are one build of it.

## What you see

A column filling the window, no title bar, `canvas` behind, terminals padded 14px and 12px.

**Sidebar, 268px** (min 44, max 480, not resizable), on a `chrome` background:

- `workspace-chrome` brand block, 46px, window-draggable.
- `sidebar-nav`, 101px.
- Better Sidebar's spaces and agents as two stacked blocks, weight 1 each, agents hidden by default, min 90px.
- Better Sidebar's footer at 69px.

**Work area, the rest.**

- The tab row, 42px: `my-tabs` filling, then `t3-actions` at 108px, Better Sidebar's 36px panel toggle, and the [worktrees-panel](../worktrees-panel/) 40px toggle.
- Below: the active tab's terminals, with a 30px `my-pane` header, in a 368px panel on the right, hidden by default (min 280, max 900). The panel is a stack of one view at a time: Herdr's shipped `files-open-with`, [better-changes](https://github.com/munza/herdr-mods/tree/main/better-changes) and the [worktrees panel](../worktrees-panel/), active on Files.
- The status row, 28px: `usage-limits` (weight 2, remaining shown), `my-status`'s commands part (weight 1, includes the branch's pull request state), `resources` at 150px, `live-ports` at 64px, and `my-status`'s machine part at 120px.

Zero-size blocks carry `desktop-notifications` and `hibernate`. The layout's `terminal_menu` is [my-menu](../my-menu/).

## Installing it

**`mods/` here holds pointers, not mods: don't copy it.** Copy only `layouts/my-orca.json`, then add each mod with its pointer's prompt. The repo mods are [better-sidebar](mods/better-sidebar/RECIPE.md), [better-changes](mods/better-changes/RECIPE.md), [my-tabs](mods/my-tabs/RECIPE.md), [my-pane](mods/my-pane/RECIPE.md), [my-status](mods/my-status/RECIPE.md), [my-menu](mods/my-menu/RECIPE.md) and [worktrees-panel](../worktrees-panel/). The rest ship with Herdr: `workspace-chrome`, `sidebar-nav`, `t3-actions`, `files-open-with`, `usage-limits`, `resources`, `live-ports`, `desktop-notifications`, `hibernate`.

Where a mod is already installed, update it instead. Skip any step in a mod's recipe that places it in a layout, because My Orca already does.

Then `herdr-app check` each mod and `layout.switch {"name": "my-orca"}`.

## Built from

Built and tested against Herdr 0.1.13. `layouts/my-orca.json`, with `cloned_from` Herdr's `orca` v0.1.21.

## Watch out

Never overwrite a mod or layout already there under the same name. The panel is 368px because the mods are drawn for that width.

## Done when

- `herdr-app check` passes for each mod, and the layout shows with the tab row, the right panel and all four status blocks.
- The panel toggle and the worktrees toggle each open and close their panel.
- Closing the last tab of a worktree space asks, then removes the worktree.
