# Issues

A GitHub Issues and pull-requests table in the style of Orca, opened as a borderless dialog from the sidebar: a close control and the picked repository on top, three tabs (Issues, PRs, Projects), and one row per item with its number, title, assignees, state and last update.

## What you see

The header shows a GitHub mark and the picked repository, with the machine it runs on. Below it, the tabs: Issues, PRs and Projects. Each tab has a search box (GitHub search syntax), an Open / Assigned to me toggle, a Filters menu and the list. A row has the issue or PR number, the title, author, labels, assignee avatars, a state pill (Open, Draft, Merged, Closed, and close-as-completed or not-planned for issues) and the last update. Clicking a row opens the issue or PR in a viewer; the pills and the row's menu open popups for state, assignees and copy actions.

## How it works

Everything goes through `gh`: the list is `gh issue list` or `gh pr list` for the picked repository, cached on disk per repository, tab and query, so opening the dialog is instant and re-opening within a minute costs nothing. State changes (close, reopen, assign) run `gh` through the mod, and the list rereads after each one. The picked repository, the last tab, the search text and recently picked repositories are remembered in Herdr's shared state, so a new popup picks up where the last one left off. The viewer shows the issue or PR body and its comments, loaded on demand through `gh`.

## Install

Copy this prompt into your Herdr agent:

> Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/munza/herdr-mods/tree/main/issues

Follow [RECIPE.md](RECIPE.md). The mod has no block of its own: it opens as a dialog from the sidebar, through the sidebar-nav mod's Issues row.

## Use

Click the Issues row in the sidebar (the sidebar-nav mod) to open the dialog. Pick a repository, search with GitHub search syntax, and switch between Issues, PRs and Projects. Click a row to read the issue or PR; change its state or assignees from the row's popups. No settings.
