# Recent Files

A compact clock row for the sidebar that opens a dialog of the folders you have opened. Clicking a folder confirms, then opens a space there, so you can get back to a place without typing a path.

The list is kept in `localStorage` under `recent-files`, capped at 60 folders, and refreshed every 5 seconds.

The chevron at the row's right end folds the sidebar's nav rows (Automations, Issues, Mod settings) and this row away; the strip it leaves behind unfolds them again. The fold lives in the shared key `sidebar-nav.folded`, so it survives a reload.

## Install

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/munza/herdr-mods/tree/main/recent-files
```

## Use

Place it as a small block in the sidebar column:

```json
{ "id": "recent-files", "type": "block", "size": { "px": 34 }, "content": { "mod": "recent-files" } }
```

No settings.
