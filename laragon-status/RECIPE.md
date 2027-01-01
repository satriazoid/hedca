# Laragon Status

A status-bar block for a person's Laragon stack: a 28px row at the bottom of the window, a dot button showing how many services run, and a 380px popup above it with start, stop and restart per service.

## What you see

The button is a small pill: a dot (green `done` when anything runs, red `blocked` when every installed service is stopped, dim when status is unknown), the word Laragon, and a running count like `2/4`. Clicking opens the popup: one 44px row per installed service with a dot, its label, its state word, and Start, Stop and Restart text buttons.

## How it behaves

Status comes from the Laragon Controller extension's compiled `services.js`, run as `node -e` with a script built in `logic.js`: `getStatus(root)` for the poll every 5 seconds, and `start` / `stop` / `restart(root, id)` for the buttons. Only services whose binary `launchFor` finds under `laragonPath` appear; a missing stack shows the error in the button tooltip and the popup instead of failing silently. The button instance publishes results to `shared("laragon-status.services")`; the popup reads that and never scans itself.

## Built from

- `main.js`: the button, the popup, polling and actions.
- `logic.js`: the node scripts and the status parsing, with no Herdr imports.
- `settings.js`: the shared settings loader.

## Install

1. Copy `mods/laragon-status/` into `~/.config/herdr-app/mods/laragon-status/`.
2. `node --version` must print a version on this machine.
3. Add the block to the layout's status row: `{ "id": "laragon", "type": "block", "content": { "mod": "laragon-status" }, "size": { "px": 170 } }`.
4. Check with `herdr-app check mods/laragon-status`, then reload the layout.
