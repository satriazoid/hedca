# Files Open With

Herdr's Files panel with a right-click menu that opens the clicked file or folder in your own apps. One mod, three roles: the panel itself, the right-click popup, and a viewer that shows a file in its own tab. The menu's items are listed in `items.js` — edit that list to make it yours.

Cloned from Herdr's shipped `files` mod (0.1.11); the menu's app items are macOS apps (`open -a`, `qlmanage`, Finder), so adjust them for your platform. On Windows the menu also works: **Open in Micro**, **New file here** (creates an `untitled` file and opens it in Micro), **Move to Recycle Bin** and **Reveal in Explorer** are listed, and the right-click menu itself is no longer macOS-only.

## Install

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/munza/herdr-mods/tree/main/files-open-with
```

## Use

Place it as a panel block:

```json
{ "id": "files", "type": "block", "content": { "mod": "files-open-with" } }
```

## Settings

| Setting | Values | Default | What it does |
| --- | --- | --- | --- |
| `syntax` | `editor`, `terminal`, `off` | `editor` | The viewer's colors: a soft code-editor palette, the theme's ANSI colors, or plain text. |

Settings go in the mod's `mod.json` under `settings`, as `mod.schema.json` describes.
