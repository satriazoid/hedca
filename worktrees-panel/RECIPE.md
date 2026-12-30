# Worktrees Panel

Install the mod, then place its two views:

1. Copy `mods/worktrees-panel/` into `~/.config/herdr-app/mods/worktrees-panel/`.
2. In the layout, add the panel block to the panel stack:
   `{ "id": "worktrees", "type": "block", "content": { "mod": "worktrees-panel" } }`
3. Add the toggle to the tab row:
   `{ "id": "worktrees-toggle", "type": "block", "content": { "mod": "worktrees-panel", "props": { "view": "toggle" } }, "size": { "px": 40 } }`
4. Check with `herdr-app check mods/worktrees-panel`, then reload the layout.
