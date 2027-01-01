// popup.js: the board's popups. The card editor (title, notes, labels, due, agent,
// move to, send to agent) and the column dialog (rename, delete, add). They read and
// write the same shared("board.state") the Board dialog does, so both stay in step.

import { View, div } from "gpui-kit";
import { v_flex, h_flex, InputState, Input, TextareaState, Textarea } from "gpui-base";
import { theme, closeOverlay, shared, setShared, knownAgents, run, focused, spaces, panes, home, notify } from "herdr";
import { normalize, updateCard, removeCard, moveCard, nextId, promptFor } from "./logic.js";

export const STATE_KEY = "board.state";
const FALLBACK_COLUMNS = ["Todo", "In progress", "Done"];

export function todayIso() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const readBoard = () => normalize(shared(STATE_KEY), FALLBACK_COLUMNS);
const saveBoard = (next) => setShared(STATE_KEY, next);

function label(text, t) {
  return div().pt(4).text_size(10).font_medium().text_color(t.muted).child(text);
}

function field(id, state, t) {
  return div().id(id).h(30).px(9).flex().items_center().rounded(7).border_1().border_color(t.input).bg(t.surface ?? t.background)
    .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    .child(Input.new(state).h_full().w_full().text_size(12));
}

function button(id, text, t, onClick, opts = {}) {
  const { solid = false, danger = false } = opts;
  return h_flex().id(id).h(28).px(10).flex_none().items_center().justify_center().rounded(7).text_size(12)
    .bg(solid ? t.solid : t.raised).text_color(solid ? t.solid_foreground : danger ? t.ansi1 : t.foreground)
    .border_1().border_color(solid ? t.solid : t.border).cursor_pointer().hover((s) => s.opacity(0.85))
    .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    .on_click((_e, cx) => onClick(cx)).child(text);
}

// The folder a new agent tab should start in: the focused terminal's, else the active space's.
function startFolder() {
  const f = focused();
  if (f?.cwd) return f.cwd;
  const space = spaces().find((s) => s.id === f?.space) ?? spaces().find((s) => s.active);
  return space?.folder || home();
}

export class CardPopup {
  constructor(p, overlay, cx) {
    this.overlay = overlay;
    this.id = p.id;
    this.board = readBoard();
    this.card = this.board.cards.find((c) => c.id === this.id) ?? null;
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.agents = [];
    this.agent = this.card?.agent ?? "";
    this.title = InputState.new({ placeholder: "Card title", value: this.card?.title ?? "" });
    this.notes = TextareaState.new({ placeholder: "Notes", value: this.card?.notes ?? "" });
    this.notes.set_auto_grow(3, 8);
    this.labels = InputState.new({ placeholder: "bug, ui", value: (this.card?.labels ?? []).join(", ") });
    this.due = InputState.new({ placeholder: "YYYY-MM-DD", value: this.card?.due ?? "" });
    cx.spawn(async (cx) => {
      const all = await knownAgents().catch(() => []);
      this.agents = all.filter((a) => a.installed && a.agent);
      cx.notify();
    });
  }

  patch(patch, cx) {
    const board = readBoard();
    saveBoard(updateCard(board, this.id, patch));
    cx.notify();
  }

  save(cx) {
    const title = this.title.value().trim();
    if (!title) { this.title.focus(); return; }
    this.patch({
      title,
      notes: this.notes.value().trim(),
      labels: this.labels.value().split(",").map((s) => s.trim()).filter(Boolean),
      due: this.due.value().trim(),
      agent: this.agent,
    }, cx);
    closeOverlay(this.overlay);
  }

  remove(cx) {
    saveBoard(removeCard(readBoard(), this.id));
    cx.notify();
    closeOverlay(this.overlay);
  }

  move(columnId, cx) {
    saveBoard(moveCard(readBoard(), this.id, columnId));
    cx.notify();
    closeOverlay(this.overlay);
  }

  send(cx) {
    const card = readBoard().cards.find((c) => c.id === this.id);
    if (!card) return;
    const program = this.agents.find((a) => a.key === this.agent);
    if (!program) { notify({ title: "Board", body: "Pick an installed agent first.", level: "warning" }); return; }
    const column = readBoard().columns.find((c) => c.id === card.column);
    run("tab.new", { name: card.title, folder: startFolder(), argv: program.run, task: promptFor(card, column?.title ?? "") });
    saveBoard(updateCard(readBoard(), card.id, { agent: this.agent }));
    cx.notify();
    closeOverlay(this.overlay);
  }

  render(cx) {
    const t = theme();
    if (!this.card) return v_flex().id("board-card-popup").size_full().p(12).bg(t.popover).text_color(t.foreground).text_size(13).child("Card gone");
    const board = this.board;
    const agentRow = h_flex().gap(6).flex_wrap()
      .child(this.chip("agent-none", "None", !this.agent, t, () => { this.agent = ""; cx.notify(); }))
      .children(this.agents.map((a) => this.chip(`agent-${a.key}`, a.name, this.agent === a.key, t, () => { this.agent = a.key; cx.notify(); })));
    if (this.agent && !this.agents.some((a) => a.key === this.agent))
      agentRow.child(this.chip("agent-kept", this.agent, true, t, () => {}));
    const moveRow = h_flex().gap(6).flex_wrap().children(board.columns.filter((c) => c.id !== this.card.column)
      .map((c) => this.chip(`move-${c.id}`, c.title, false, t, () => this.move(c.id, cx))));
    return v_flex().id("board-card-popup").size_full().p(12).gap(6).bg(t.popover).text_color(t.foreground).text_size(13)
      .border_1().border_color(t.border).rounded(10).overflow_hidden().track_focus(this.handle)
      .on_key_down((e) => { if (e.key === "escape") closeOverlay(this.overlay); })
      .child(h_flex().items_center().gap(8).child(div().flex_1().text_size(14).font_semibold().truncate().child("Edit card"))
        .child(div().size(24).flex().items_center().justify_center().rounded(6).cursor_pointer().text_color(t.muted)
          .hover((s) => s.bg(t.hover)).on_click(() => closeOverlay(this.overlay)).child("×")))
      .child(label("TITLE", t)).child(field("card-title", this.title, t))
      .child(label("NOTES", t)).child(div().id("card-notes").p(8).rounded(7).border_1().border_color(t.input).bg(t.surface ?? t.background)
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        .child(Textarea.new(this.notes).w_full().text_size(12)))
      .child(h_flex().gap(8).child(v_flex().flex_1().gap(6).child(label("LABELS", t)).child(field("card-labels", this.labels, t)))
        .child(v_flex().w(130).flex_none().gap(6).child(label("DUE", t)).child(field("card-due", this.due, t))))
      .child(label("AGENT", t)).child(agentRow)
      .when(board.columns.length > 1, (e) => e.child(label("MOVE TO", t)).child(moveRow))
      .child(div().flex_1())
      .child(h_flex().gap(8).items_center()
        .child(button("card-delete", "Delete", t, (c) => this.remove(c), { danger: true }))
        .child(div().flex_1())
        .child(button("card-send", "Send to agent", t, (c) => this.send(c), { solid: true }))
        .child(button("card-save", "Save", t, (c) => this.save(c), { solid: true })));
  }

  chip(id, text, active, t, onClick) {
    return h_flex().id(`card-chip-${id}`).h(24).px(8).flex_none().items_center().rounded(6).text_size(11.5).cursor_pointer()
      .bg(active ? t.selected : t.raised).text_color(active ? t.foreground : t.muted).border_1().border_color(active ? t.accent : t.border)
      .hover((s) => s.opacity(0.85))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click(onClick).child(text);
  }
}

export class ColumnPopup {
  constructor(p, cx) {
    this.overlay = p.overlay;
    this.existing = p.column?.id ?? null;
    this.board = readBoard();
    this.column = this.existing ? this.board.columns.find((c) => c.id === this.existing) ?? null : null;
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.name = InputState.new({ placeholder: "Column name", value: this.column?.title ?? "" });
    this.name.on("submit", (_e, c) => this.save(c));
  }

  save(cx) {
    const title = this.name.value().trim();
    if (!title) return;
    const board = readBoard();
    if (this.column) {
      saveBoard({ ...board, columns: board.columns.map((c) => (c.id === this.column.id ? { ...c, title } : c)) });
    } else {
      saveBoard({ ...board, columns: [...board.columns, { id: nextId("c", board.columns), title }] });
    }
    cx.notify();
    closeOverlay(this.overlay);
  }

  remove(cx) {
    const board = readBoard();
    if (!this.column || board.columns.length <= 1) return;
    saveBoard({ columns: board.columns.filter((c) => c.id !== this.column.id), cards: board.cards.filter((c) => c.column !== this.column.id) });
    cx.notify();
    closeOverlay(this.overlay);
  }

  render(cx) {
    const t = theme();
    const count = this.column ? this.board.cards.filter((c) => c.column === this.column.id).length : 0;
    return v_flex().id("board-column-popup").size_full().p(12).gap(8).bg(t.popover).text_color(t.foreground).text_size(13)
      .border_1().border_color(t.border).rounded(10).overflow_hidden().track_focus(this.handle)
      .on_key_down((e) => { if (e.key === "escape") closeOverlay(this.overlay); })
      .child(div().text_size(13.5).font_semibold().child(this.column ? "Rename column" : "New column"))
      .child(field("column-name", this.name, t))
      .child(h_flex().gap(8).items_center()
        .when(Boolean(this.column) && this.board.columns.length > 1, (e) => e.child(button("column-delete", `Delete (${count} cards)`, t, (c) => this.remove(c), { danger: true })))
        .child(div().flex_1())
        .child(button("column-save", this.column ? "Save" : "Add", t, (c) => this.save(c), { solid: true })));
  }
}
