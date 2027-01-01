# Automations

A side panel for scheduled agent prompts, on top of the herdr-automations CLI: the list of automations, the runs it has done, and a form to create and edit one.

## What you see

A header with the pause-all switch, and a list with two parts: an inbox of finished runs (new first, with mark-all-read) and the automations themselves, each with a state dot (running, done, failed, paused), its human schedule and next run, its agent or template and its workspace. Clicking an automation opens its detail: its schedule, next run, repository, workspace, prompt, its last thirty runs, and buttons to run it now, pause or resume it, edit it and delete it (with confirm). The + button in the header opens the form: name, schedule (five presets plus raw cron), repository, where it runs (a new worktree, the repo root or an existing space), the agent (or a template, with the installed agents offered), model, the prompt itself, a timeout and an optional MCP config. Saving shows the next few runs the scheduler will pick.

## How it works

Everything goes through the `herdr-automations` CLI with `--json`: the mod never reads or writes `automations.yaml` or `history.jsonl` itself, and only watches those folders to know when to ask again. A run that failed or was missed since the panel opened gets a toast, and a run in a live terminal can be focused from it.

## Install

Copy this prompt into your Herdr agent:

> Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/munza/herdr-mods/tree/main/automations

Follow [RECIPE.md](RECIPE.md). The mod has no block of its own: it opens as a dialog from the sidebar, through the sidebar-nav mod's Automations row.

## Use

Click the Automations row in the sidebar (the sidebar-nav mod) to open the panel. Read the inbox to see what has finished, run an automation now, or create a new one from the form. No settings.
