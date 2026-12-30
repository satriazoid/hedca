# My Orca

A personal clone of Herdr's shipped `orca` layout (v0.1.21), kept with the six personal mods it runs on: `my-tabs`, `my-pane`, `my-status`, `my-menu`, `my-worktree` and `my-new-menu`, plus the [worktrees-panel](../worktrees-panel/) mod. Same shape as Orca, with the worktree work in it.

The differences from the shipped layout:

- The tab bar is `my-tabs`: closing the last tab of a worktree space removes the worktree, after a check.
- The pane header is `my-pane`.
- The status row is `my-status` in both parts; the commands part also shows the branch's pull request state.
- The context menu is `my-menu`; its worktree item opens the `my-worktree` dialog.
- The right panel stack gets a third view, `worktrees-panel`, with its own 40px toggle in the tab row.
- The sidebar gains a 101px `sidebar-nav` block under the brand.

## Install

```text
Read ~/.config/herdr-app/AGENTS.md, then add this layout: https://github.com/munza/herdr-mods/tree/main/my-orca
```

See [RECIPE.md](RECIPE.md) for the brief.
