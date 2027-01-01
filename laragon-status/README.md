# Laragon Status

A status-bar button for the Laragon stack: a dot per installed service in the button, and a popup with Start, Stop and Restart per service. The service work itself is the Laragon Controller VS Code extension's `services.js`; this mod runs it through `node`, so detection and start/stop behaviour stay exactly the extension's.

## Install

Copy this prompt into your Herdr agent:

> Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/munza/herdr-mods/tree/main/laragon-status

Follow [RECIPE.md](RECIPE.md). The agent copies `mods/laragon-status/` into the app configuration and places the block in the layout's status row.

## Use

The button shows how many services are running. Click it for the popup: Apache, MySQL, PostgreSQL, Nginx, Redis and Memcached, each only when its binary is installed under the Laragon path, with Start, Stop and Restart buttons. A clicked action flips the dot at once and names the action in its row until the service is confirmed, so several services can be started or stopped together. Status refreshes every 5 seconds and again right after each action.

## Settings

| Key | Default | What it does |
| --- | --- | --- |
| `laragonPath` | `C:/laragon` | The Laragon installation folder. |
| `servicesPath` | `C:/System/Code/3-Satriazoid/aide/Vscode/laragon-controller/out/services.js` | The Laragon Controller extension's compiled `services.js`. |

Settings go in the mod's `mod.json` under `settings`, as `mod.schema.json` describes. Node must be on PATH.
