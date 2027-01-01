# Pomodoro

A Pomodoro timer in the sidebar, above Recent. The button shows the countdown; its dialog has the timer controls, today's focus totals, today's commits and changed files from the active checkout, and the last seven days. Finished sessions are recorded in Herdr's shared storage, so the daily totals persist and every copy of the mod reads the same numbers.

## Install

Copy this prompt into your Herdr agent:

> Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/munza/herdr-mods/tree/main/pomodoro

Follow [RECIPE.md](RECIPE.md). The agent copies `mods/pomodoro/` into the app configuration and places the block above Recent in the sidebar.

## Use

Click the button to open the dialog. Start focus (25 minutes) or a break (5), pause and resume, or stop and save: a stopped session of at least a minute is recorded too, with the folder it ran in. The dialog also reads the active checkout: its branch, commits made today, and files currently changed. The last-seven-days list sums recorded focus minutes and sessions per day.

## Settings

| Key | Default | What it does |
| --- | --- | --- |
| `focusMinutes` | `25` | The length of a focus session, in minutes. |
| `breakMinutes` | `5` | The length of a break, in minutes. |

Settings go in the mod's `mod.json` under `settings`, as `mod.schema.json` describes.
