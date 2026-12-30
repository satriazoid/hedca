# Sidebar Nav

Orca-style links above Spaces that open Automations, Issues and Mod settings as popups. Each row runs `mod.open` for its mod; the popup's size and look live in that mod's `mod.json` `overlay`.

The Recent row's chevron (from the recent-files mod) folds these rows away through the shared key `sidebar-nav.folded`; this mod reads the same key and renders nothing while it is set.

## Install

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/munza/herdr-mods/tree/main/sidebar-nav
```

## Use

Place it as a block at the top of the sidebar column:

```json
{ "id": "sidebar-nav", "type": "block", "size": { "px": 108 }, "content": { "mod": "sidebar-nav" } }
```

No settings.

