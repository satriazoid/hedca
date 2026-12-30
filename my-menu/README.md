# My Menu

A personal clone of Herdr's shipped `menu` mod (v0.1.13), kept for the [my-orca](../my-orca/) layout. It draws Herdr's context menus as a popup, opened with `props { tab: "pane" | "tab" | "space" | "global", target }`. Arrows move, Enter runs, Esc closes. The change from the shipped mod: a menu item whose command is `worktree` opens the worktree dialog instead of running a command.

## Install

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/munza/herdr-mods/tree/main/my-menu
```

Set it as the layout's `terminal_menu: "my-menu"`.
