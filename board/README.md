# Board

A kanban board for [Herdr Desktop](https://herdr.dev/): columns of cards you drag between columns, cards with notes, labels and a due date, and a one-click handoff of a card to an agent.

## Quick start

1. Install with the prompt below, then open the Board row in the sidebar (the sidebar-nav mod).
2. Type in a column's bottom input and press Enter to add a card.
3. Drag a card to another column, or click it to open its editor and use Move to.
4. In the editor, pick an agent and press Send to agent: the card's title and notes become the agent's task.

## Install

Copy this prompt into your Herdr agent:

> Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/munza/herdr-mods/tree/main/board

Follow [RECIPE.md](RECIPE.md). The mod has no block of its own: it opens as a dialog from the sidebar, through the sidebar-nav mod's Board row.

No requirements. The mod runs no programs and reaches no network. It keeps the board in Herdr's shared state and hands a card to an agent through Herdr's own `tab.new`.

## Use

- **Columns** start as Todo, In progress and Done. Click a column's name to rename it, the + beside the count to add a column, and Delete in the column dialog to drop a column and its cards (never the last column).
- **Cards** carry a title, notes, labels and an optional due date. The input at a column's bottom adds a card there; clicking a card opens its editor.
- **Drag a card** to another column to move it. A click without a drag opens the editor; Move to in the editor does the same without the mouse.
- **Labels** are free text, comma-separated in the editor, shown as colored chips on the card.
- **Due dates** show on the card and turn red once past. A due date equal to today shows as Today.
- **WIP limit** turns a column's count pill red once the column holds more cards than the limit. `0` turns the check off.
- **Send to agent** opens a new tab running the picked agent with the card as its task: the card's title, notes and column name become the prompt. The card keeps the agent, and a status dot on the card follows the agent's live status while a tab with that agent and the card's title runs.
- **Search** in the header filters cards by title, notes and labels; every word must match.

## Settings

[Better Config](../better-config/README.md) shows these with what each one does, and changes, checks and resets them for you. By hand, add a `settings` block to the installed `~/.config/herdr-app/mods/board/mod.json` with only what you change. `mod.schema.json` beside it describes every setting, so an editor that reads `$schema`, such as VS Code or Zed, checks the block as you type.

| Key | Default | What it does |
| --- | --- | --- |
| `defaultColumns` | `["Todo","In progress","Done"]` | The columns a board starts with when none exists yet. |
| `wipLimit` | `0` | The most cards a column may hold before its count turns red. `0` turns the check off. |
| `columnWidth` | `260` | The width of a column, in px. At least 80. |

## Update

Copy `mods/board/` into `~/.config/herdr-app/mods/` again, or ask your agent to. This replaces `mod.json`, so copy your `settings` block forward, or let [Better Config](../better-config/README.md) notice the reset and offer to restore each value. The board itself lives in Herdr's shared state, not the mod folder, so it stays.

## For developers

In `mods/board/`:

- `main.js`: the Board dialog. Columns, cards, drag and drop, search.
- `logic.js`: the board operations, pure functions on a plain board object.
- `popup.js`: the card editor and the column dialog, opened as popups over the dialog.
- `settings.js`: shared with the other mods.

Beside it:

- `sync.sh`: copies the mod into Herdr, which reloads it.
- `tests/board.test.cjs`: the tests.

```sh
node --test tests/*.test.cjs
herdr-app check "$PWD/mods/board"
```

See [LICENSE](../LICENSE) and [NOTICE](../NOTICE) for attribution.
