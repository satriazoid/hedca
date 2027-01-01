# Pomodoro

A sidebar block for a person's focus timer: a 36px row above Recent in the left sidebar showing the countdown, opening a 440px dialog with the timer, today's numbers and the last seven days.

## What you see

The button row holds a timer icon and either "Pomodoro" or the running mode with its remaining time. The dialog header names the active checkout (branch and folder). The body has a large countdown, Start focus / Break / Pause / Stop & save controls, four stat boxes (focus minutes today, sessions today, commits today, files changed), and one row per day for the last seven days.

## How it behaves

Timer state lives in `shared("pomodoro.state")` and finished sessions in `shared("pomodoro.sessions")`, Herdr's persisted mod storage, so the button and the dialog agree and the totals survive restarts. Either copy ticks once a second; a focus timer that reaches zero records the session and notifies. Stop & save records any session that ran at least a minute, with the folder it started in. Commits today and files changed are read with `git log --since` and `git status --porcelain` in the active space's folder when the dialog opens.

## Built from

- `main.js`: the button, the dialog, ticking and git reads.
- `logic.js`: day buckets, totals, the countdown math, with no Herdr imports.
- `settings.js`: the shared settings loader.

## Install

1. Copy `mods/pomodoro/` into `~/.config/herdr-app/mods/pomodoro/`.
2. Place the block in the sidebar column, above Recent: `{ "id": "pomodoro", "type": "block", "content": { "mod": "pomodoro" }, "size": { "px": 36 } }`.
3. Check with `herdr-app check mods/pomodoro`, then reload the layout.
