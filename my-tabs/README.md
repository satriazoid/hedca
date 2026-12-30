# My Tabs

A personal clone of Herdr's shipped `tabs` mod (v0.1.13), kept for the [my-orca](../my-orca/) layout. Tabs drag and name themselves after what runs in them, and the window buttons (close, maximize, minimize, restore) sit in the bar.

The change from the shipped mod: closing the last tab of a linked git-worktree space removes the worktree instead of leaving an empty space, after the worktree dialog checks first.

## Install

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/munza/herdr-mods/tree/main/my-tabs
```

Place it as the tab bar block: `{ "mod": "my-tabs" }`. `tests/check.test.cjs` checks the mod's files.
