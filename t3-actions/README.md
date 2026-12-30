# T3 Actions

One-click commands, as T3 Code's run button. A bar draws the last-run action and a menu arrow; the menu lists your saved actions, and the editor (the mod opened as a dialog) adds, edits and removes them. Actions live in the shared key `t3-actions`, so they survive a reload.

Each action runs its command in a new terminal (`sh -c`), in the focused terminal's folder when the action sets no `cwd` of its own. Adapted from t3-actions in JinJieBeWater/herdr-t3 (Apache-2.0), modified here.

## Install

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/munza/herdr-mods/tree/main/t3-actions
```

## Use

Place it as a small block in a bar:

```json
{ "id": "t3-actions", "type": "block", "size": { "px": 34 }, "content": { "mod": "t3-actions" } }
```

No settings.
