// main.js: the Board dialog. Columns of cards, drag a card to another column, or use
// "Move to" in the card's editor. Cards live in shared("board.state") and in the
// card's popup modals (same mod, opened with props.card / props.column / props.newColumn).

import { View, div } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { theme, props, closeOverlay, openOverlay, shared, setShared, terminals } from "herdr";
import { loadSettings } from "./settings.js";
import { normalize, addCard, moveCard, cardsIn, filterCards, wipExceeded, dueLabel } from "./logic.js";
import { CardPopup, ColumnPopup, STATE_KEY, todayIso } from "./popup.js";

const DEFAULT_SETTINGS = { defaultColumns: ["Todo", "In progress", "Done"], wipLimit: 0, columnWidth: 260 };
const STATUS_COLOR = { working: "working", blocked: "blocked", done: "done", idle: "idle" };

export default class Board extends View {
  init(_props, cx) {
    const p = props() ?? {};
    if (p.card) { this.popup = new CardPopup(p.card, p.overlay, cx); return; }
    if (p.column || p.newColumn) { this.popup = new ColumnPopup(p, cx); return; }
    this.overlay = p.overlay;
    this.settings = DEFAULT_SETTINGS;
    this.inputs = {};
    this.syncInputs();
    this.colSize = {};
    this.pointerCol = null;
    this.drag = null;
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.search = InputState.new({ placeholder: "Search cards" });
    this.search.on("change", (_e, cx) => cx.notify());
    cx.spawn(async (cx) => {
      const { settings } = await loadSettings("board", DEFAULT_SETTINGS);
      this.settings = settings;
      this.syncInputs();
      cx.notify();
    });
    cx.timer.every(3000, (cx) => { this.syncInputs(); cx.notify(); }); // live agent status on cards
  }

  board() {
    return normalize(shared(STATE_KEY), this.settings.defaultColumns);
  }

  save(next, cx) {
    setShared(STATE_KEY, next);
    this.syncInputs();
    cx.notify();
  }

  // Input states are made here, never in render: the check refuses a state
  // created while drawing. Columns added elsewhere show up on the next tick.
  syncInputs() {
    for (const col of this.board().columns) {
      if (this.inputs[col.id]) continue;
      const state = InputState.new({ placeholder: "Add a card" });
      const colId = col.id;
      state.on("submit", (_e, cx) => {
        const result = addCard(this.board(), colId, state.value());
        if (!result) return;
        state.set_value("");
        this.save(result.board, cx);
      });
      this.inputs[col.id] = state;
    }
  }

  openCard(id) {
    const card = this.board().cards.find((c) => c.id === id);
    if (!card) return;
    openOverlay({ mod: "board", kind: "popup", width: 380, height: 460, props: { card: { id: card.id } } });
  }

  openColumn(columnId) {
    openOverlay({ mod: "board", kind: "popup", width: 300, height: 110, props: { column: { id: columnId } } });
  }

  addColumn() {
    openOverlay({ mod: "board", kind: "popup", width: 300, height: 110, props: { newColumn: true } });
  }

  drop(cx) {
    const d = this.drag;
    this.drag = null;
    if (!d) return;
    if (d.active) {
      const card = this.board().cards.find((c) => c.id === d.id);
      if (card && this.pointerCol && this.pointerCol !== card.column) {
        this.save(moveCard(this.board(), card.id, this.pointerCol), cx);
        return;
      }
    }
    cx.notify();
  }

  statusOf(card, live) {
    if (!card.agent) return null;
    const t = live.find((x) => x.state === "live" && x.program?.key === card.agent && x.name === card.title);
    return t?.status ?? null;
  }

  render(cx) {
    if (this.popup) return this.popup.render(cx);
    const t = theme();
    const board = this.board();
    const query = this.search.value();
    const live = terminals();
    const today = todayIso();
    const cols = board.columns;
    const strip = h_flex().id("board-cols").flex_1().min_h(0).gap(10).overflow_x_scrollbar().px(12).pb(12);

    const colViews = cols.map((col) => {
      const all = cardsIn(board, col.id);
      const shown = filterCards(all, query);
      const over = wipExceeded(all.length, this.settings.wipLimit);
      const input = this.inputs[col.id];
      const cards = v_flex().id(`cards-${col.id}`).flex_1().min_h(0).gap(8).overflow_y_scrollbar()
        .when(!shown.length, (e) => e.child(div().py(18).w_full().flex().justify_center().text_size(12).text_color(t.dim).child(query ? "No match" : "No cards")));
      for (const card of shown) {
        if (this.drag?.active && this.drag.id === card.id) continue;
        const labels = card.labels ?? [];
        const due = dueLabel(card.due, today);
        const late = Boolean(card.due) && card.due < today;
        const status = this.statusOf(card, live);
        const chips = [];
        if (status) chips.push(h_flex().gap(4).items_center().child(div().size(7).rounded(3).bg(t[STATUS_COLOR[status]] ?? t.muted)).child(div().text_size(10).text_color(t.muted).child(card.agent)));
        if (due) chips.push(div().h(16).px(5).flex().items_center().rounded(3).bg(late ? t.ansi1 : t.hover).text_size(10).text_color(late ? t.background : t.muted).child(due));
        cards.child(
          v_flex().id(`card-${card.id}`).flex_none().gap(6).p(9).rounded(8).bg(t.surface ?? t.background).border_1().border_color(t.border)
            .cursor_pointer().hover((s) => s.border_color(t.accent))
            .on_mouse_down("left", (e, cx) => {
              cx.stop_propagation();
              this.drag = { id: card.id, startX: e.position.x, startY: e.position.y, x: 0, y: 0, active: false };
            })
            .on_click((_e, cx) => { cx.stop_propagation(); this.openCard(card.id); })
            .child(div().text_size(12.5).font_medium().child(card.title))
            .when(labels.length > 0, (e) => e.child(h_flex().flex_wrap().gap(4).children(labels.map((l, i) => {
              const palette = [t.ansi1, t.ansi2, t.ansi3, t.ansi4, t.ansi5, t.ansi6];
              let h = 0; for (let k = 0; k < l.length; k++) h = (h * 31 + l.charCodeAt(k)) >>> 0;
              const c = palette[h % palette.length];
              return div().h(16).px(5).flex().items_center().rounded(3).bg(c).opacity(0.9).text_size(10).text_color(t.background).child(l);
            }))))
            .when(Boolean(card.notes), (e) => e.child(div().text_size(11).text_color(t.muted).truncate().child(card.notes)))
            .when(chips.length > 0, (e) => e.child(h_flex().gap(6).items_center().children(chips)))
        );
      }

      return v_flex().id(`col-${col.id}`).w(this.settings.columnWidth).flex_none().h_full().min_h(0).gap(8).p(8).rounded(10)
        .bg(t.canvas ?? t.surface ?? t.background).border_1().border_color(this.drag?.active && this.pointerCol === col.id ? t.accent : t.border)
        .on_size_change((size) => { this.colSize[col.id] = size; })
        .on_window_mouse_move((e, _cx) => {
          const s = this.colSize[col.id];
          if (!s) return;
          const inside = e.local_position.x >= 0 && e.local_position.x <= s.width && e.local_position.y >= 0 && e.local_position.y <= s.height;
          if (inside) this.pointerCol = col.id;
          else if (this.pointerCol === col.id) this.pointerCol = null;
        })
        .child(h_flex().flex_none().h(28).gap(6).items_center()
          .child(div().flex_1().min_w(0).truncate().text_size(12.5).font_semibold().cursor_pointer().child(col.title)
            .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
            .on_click(() => this.openColumn(col.id)))
          .child(div().h(18).min_w(20).px(6).flex().items_center().justify_center().rounded(9).text_size(10.5)
            .bg(over ? t.ansi1 : t.hover).text_color(over ? t.background : t.muted).child(String(all.length)))
          .child(div().size(22).flex().items_center().justify_center().rounded(6).cursor_pointer().text_color(t.muted)
            .hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click(() => this.addColumn()).child("+"))
        )
        .child(cards)
        .child(div().flex_none().h(30).px(9).flex().items_center().rounded(7).border_1().border_color(t.input).bg(t.surface ?? t.background)
          .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
          .child(Input.new(input).h_full().w_full().text_size(12)));
    });
    strip.children(colViews);

    const ghost = this.drag?.active ? this.makeGhost(t, board, this.drag) : null;

    return v_flex().id("board").relative().size_full().min_h(0).rounded(10).overflow_hidden().bg(t.background).border_1().border_color(t.border)
      .text_color(t.foreground).text_size(13).track_focus(this.handle)
      .on_key_down((e) => { if (e.key === "escape") closeOverlay(this.overlay); })
      .on_window_mouse_move((e, cx) => {
        const d = this.drag;
        if (!d) return;
        if (!d.active) {
          if (Math.abs(e.position.x - d.startX) + Math.abs(e.position.y - d.startY) > 4) d.active = true;
          else return;
        }
        d.x = e.local_position.x;
        d.y = e.local_position.y;
        cx.notify();
      })
      .on_window_mouse_up("left", (_e, cx) => this.drop(cx))
      .child(this.header(t))
      .child(strip)
      .when(Boolean(ghost), (e) => e.child(ghost));
  }

  makeGhost(t, board, d) {
    const card = board.cards.find((c) => c.id === d.id);
    if (!card) return null;
    return div().absolute().left(d.x - 70).top(d.y - 16).w(200).p(9).rounded(8).bg(t.surface ?? t.background).border_1().border_color(t.accent)
      .shadow_lg().opacity(0.85).text_size(12.5).font_medium().child(card.title);
  }

  header(t) {
    return h_flex().flex_none().h(48).px(12).gap(10).items_center()
      .child(div().text_size(15).font_semibold().child("Board"))
      .child(div().flex_1())
      .child(div().w(220).h(30).px(9).flex().items_center().rounded(7).border_1().border_color(t.input).bg(t.surface ?? t.background)
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        .child(Input.new(this.search).h_full().w_full().text_size(12)))
      .child(div().id("board-add-col").h(30).px(10).flex().items_center().rounded(7).border_1().border_color(t.border).bg(t.raised).text_size(12)
        .cursor_pointer().hover((s) => s.opacity(0.85)).on_click(() => this.addColumn()).child("+ Column"))
      .child(div().id("board-close").size(32).flex().items_center().justify_center().rounded(8).cursor_pointer().text_color(t.muted)
        .hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click(() => closeOverlay(this.overlay)).child("×"));
  }
}
