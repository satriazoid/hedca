# My New Menu

A personal clone of Herdr's shipped `new-menu` mod (v0.1.13), kept for the [my-orca](../my-orca/) layout. It draws the new-tab popup: a Terminal row, an Open in VS Code row, the agents installed on the machine, a New project row, a New space row, and New worktree / Open worktree rows that open the `new-worktree` dialog.

Numbers 1-9 launch the corresponding installed agent in the active space. The agent list is cached in the shared key `new-menu.agents` per machine and shown at once while `knownAgents()` checks again.

## Install

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/munza/herdr-mods/tree/main/my-new-menu
```

It opens as an overlay; no layout block is needed.
