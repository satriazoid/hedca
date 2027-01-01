# Automations

Install the mod. It has no block in the layout: it opens as a dialog, from the sidebar.

0. Install the `herdr-automations` CLI first: download the release asset for the platform from https://github.com/DnzzL/herdr-automations/releases, keep the `.exe` name on Windows, put it in `~/.local/bin`, and check `herdr-automations version`. The mod runs it from PATH or `~/.local/bin`.
1. Copy `mods/automations/` into `~/.config/herdr-app/mods/automations/`.
2. Open it from the sidebar-nav mod's Automations row (that mod runs `mod.open` for it); the size and frame come from the mod's `mod.json` overlay.
3. Check with `herdr-app check mods/automations`.
4. Run `herdr-automations service install` once so the scheduler runs at login; without it the panel shows a Scheduler stopped banner.
