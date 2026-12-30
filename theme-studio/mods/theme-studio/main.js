// Theme Studio: CRUD for ~/.config/herdr-app/themes/*.json, opened as a dialog.
import { View, div } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { theme, props, closeOverlay, appHome, themes, settings, run, notify, readTextFile, writeTextFile } from "herdr";
import * as fs from "fs/promises";

const HEX = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const NAME = /^[a-z0-9][a-z0-9_-]*$/;
const BASE = ["background", "foreground", "selection", "cursor"];
const DEFAULTS = {
  background: "#21252b",
  foreground: "#abb2bf",
  selection: "#323844",
  ansi: [
    "#454c59", "#e06c75", "#98c379", "#e5c07b", "#61afef", "#c678dd", "#56b6c2", "#abb2bf",
    "#767676", "#e06c75", "#98c379", "#e5c07b", "#61afef", "#c678dd", "#56b6c2", "#abb2bf"
  ]
};

export default class ThemeStudio extends View {
  init(_props, cx) {
    this.list = [];
    this.selected = null;
    this.doc = null;
    this.raw = null;
    this.isFile = false;
    this.f = {};
    this.ansi = [];
    this.confirming = false;
    this.busy = false;
    this.fnew = InputState.new({ placeholder: "my-theme" });
    this.fnew.on("change", (_e, cx) => cx.notify());
    cx.spawn(async (cx) => {
      const dir = appHome() + "/themes";
      let files = [];
      try { files = await fs.readdir(dir); } catch { files = []; }
      const metas = themes();
      const seen = new Set();
      this.list = metas.map((m) => {
        seen.add(m.name);
        return { name: m.name, light: m.light, colors: m.colors, isFile: files.includes(m.name + ".json"), path: dir + "/" + m.name + ".json" };
      });
      for (const f of files) {
        if (!f.endsWith(".json")) continue;
        const n = f.slice(0, -5);
        if (!seen.has(n)) this.list.push({ name: n, light: null, colors: null, isFile: true, path: dir + "/" + f });
      }
      if (this.list.length) this.select(this.list[0], cx);
      cx.notify();
    });
  }

  close() { closeOverlay(props()?.overlay); }

  field(placeholder) {
    const s = InputState.new({ placeholder });
    s.on("change", (_e, cx) => cx.notify());
    return s;
  }

  select(entry, cx) {
    this.selected = entry.name;
    this.isFile = entry.isFile;
    this.confirming = false;
    this.doc = null;
    this.raw = null;
    this.f = {};
    this.ansi = [];
    const self = this;
    const apply = (doc) => {
      self.doc = doc;
      for (const k of BASE) if (k in doc) { const s = self.field("#rrggbb"); s.set_value(doc[k]); self.f[k] = s; }
      if (doc.ansi) for (const v of doc.ansi) { const s = self.field("#rrggbb"); s.set_value(v); self.ansi.push(s); }
      if (doc.colors) for (const k of Object.keys(doc.colors)) { const s = self.field("#rrggbb"); s.set_value(doc.colors[k]); self.f["colors." + k] = s; }
    };
    const fromFlat = (c) => {
      const doc = {};
      for (const k of BASE) if (typeof c[k] === "string") doc[k] = c[k];
      doc.ansi = [];
      for (let i = 0; i < 16; i++) doc.ansi.push(c["ansi" + i] ?? DEFAULTS.ansi[i]);
      return doc;
    };
    if (!entry.isFile) { apply(fromFlat(entry.colors ?? {})); cx.notify(); return; }
    cx.spawn(async (cx) => {
      const raw = await readTextFile(entry.path).catch(() => null);
      if (raw === null) { self.doc = null; return cx.notify(); }
      self.raw = raw;
      let doc;
      try { doc = JSON.parse(raw); } catch { doc = null; }
      if (doc === null || typeof doc !== "object") {
        self.doc = null;
        return notify({ title: "Theme is not valid JSON", body: `${entry.name}.json could not be parsed; the file is kept as-is.`, level: "error", timeout: 6000 });
      }
      apply(doc);
      cx.notify();
    });
  }
  validate(out) {
    for (const [k, s] of Object.entries(this.f)) {
      const v = s.value().trim();
      if (!HEX.test(v)) return `"${k}" must be #rrggbb or #rrggbbaa (got "${v}").`;
      out[k.startsWith("colors.") ? "colors" : k] = v;
    }
    const ansi = this.ansi.map((s) => s.value().trim());
    if (ansi.length !== 16) return `"ansi" needs exactly 16 colors (has ${ansi.length}).`;
    for (const v of ansi) if (!HEX.test(v)) return `an "ansi" color must be #rrggbb (got "${v}").`;
    out.ansi = ansi;
    if (out.colors && !this.doc.colors) delete out.colors;
    return null;
  }

  buildDoc() {
    const out = {};
    const err = this.validate(out);
    return { out, err };
  }

  save(cx) {
    if (!this.isFile) return;
    const self = this;
    const { out, err } = this.buildDoc();
    if (err) return notify({ title: "Not saved", body: err, level: "error", timeout: 6000 });
    const text = JSON.stringify(out, null, 2) + "\n";
    const expected = this.raw;
    cx.spawn(async (cx) => {
      self.busy = true;
      cx.notify();
      try {
        await writeTextFile(this._path(), text, expected);
        self.raw = text;
        notify({ title: "Theme saved", body: `${self.selected}.json updated; it applies everywhere it is used.`, timeout: 4000 });
      } catch (e) {
        notify({ title: "Not saved", body: String(e?.message ?? e), level: "error", timeout: 8000 });
      } finally {
        self.busy = false;
        cx.notify();
      }
    });
  }

  create(cx) {
    const self = this;
    const name = this.fnew.value().trim();
    if (!NAME.test(name)) return notify({ title: "Bad theme name", body: "Use a-f, 0-9, '-' or '_', starting with a letter or digit.", level: "error", timeout: 6000 });
    const dir = appHome() + "/themes";
    const path = dir + "/" + name + ".json";
    cx.spawn(async (cx) => {
      const exists = await readTextFile(path).catch(() => null);
      if (exists !== null) return notify({ title: "Name taken", body: `${name}.json already exists.`, level: "error", timeout: 6000 });
      const src = this.doc && Object.keys(this.doc).length ? this.doc : DEFAULTS;
      const doc = { background: src.background ?? DEFAULTS.background, foreground: src.foreground ?? DEFAULTS.foreground, selection: src.selection ?? DEFAULTS.selection };
      if (src.cursor) doc.cursor = src.cursor;
      doc.ansi = [...(src.ansi ?? DEFAULTS.ansi)];
      if (src.colors) doc.colors = { ...src.colors };
      const text = JSON.stringify(doc, null, 2) + "\n";
      try {
        await writeTextFile(path, text, null);
        this.fnew.set_value("");
        const entry = { name, light: null, colors: doc, isFile: true, path };
        this.list.push(entry);
        this.select(entry, cx);
        notify({ title: "Theme created", body: `${name}.json written to ${dir}.`, timeout: 4000 });
      } catch (e) {
        notify({ title: "Not created", body: String(e?.message ?? e), level: "error", timeout: 8000 });
      }
    });
  }

  remove(cx) {
    const self = this;
    const name = this.selected;
    if (!this.isFile) return;
    if (!this.confirming) { this.confirming = true; return cx.notify(); }
    const path = this._path();
    cx.spawn(async (cx) => {
      try {
        await fs.unlink(path);
        self.list = self.list.filter((e) => e.name !== name);
        const next = self.list[0] ?? null;
        if (next) self.select(next, cx);
        else { self.selected = null; self.doc = null; self.f = {}; self.ansi = []; }
        notify({ title: "Theme deleted", body: `${name}.json removed${name === "win98" ? " (the win98 layout no longer offers it)" : ""}.`, timeout: 4000 });
      } catch (e) {
        notify({ title: "Not deleted", body: `herdr refused to remove ${path} (${String(e?.message ?? e)}); delete the file manually.`, level: "error", timeout: 8000 });
      }
      self.confirming = false;
      cx.notify();
    });
  }

  apply() {
    if (!this.selected) return;
    run("app.theme", { name: this.selected });
  }

  _path() {
    const e = this.list.find((x) => x.name === this.selected);
    return e ? e.path : appHome() + "/themes/" + this.selected + ".json";
  }
  swatch(t, value) {
    return div().size(20).flex_none().rounded(5).border_1().border_color(t.border).bg(value || t.raised);
  }

  button(t, id, text, onClick, solid, disabled) {
    const b = h_flex().id(id).h(34).px(14).flex_none().items_center().rounded(8).text_size(13).font_medium().border_1().cursor_pointer()
      .bg(solid ? t.foreground : t.raised).border_color(solid ? t.foreground : t.border)
      .text_color(solid ? t.background : t.foreground).hover((s) => s.opacity(0.88))
      .on_click((_e, cx) => { if (!disabled) onClick(cx); });
    return disabled ? b.opacity(0.45) : b;
  }

  danger(t, id, text, onClick, disabled) {
    return h_flex().id(id).h(34).px(14).flex_none().items_center().rounded(8).text_size(13).font_medium().border_1().cursor_pointer()
      .border_color(t.blocked).bg(t.background).text_color(t.blocked).hover((s) => s.opacity(0.88))
      .on_click((_e, cx) => { if (!disabled) onClick(cx); });
  }

  section(t, title) {
    return div().pt(18).pb(6).text_size(11.5).font_semibold().text_color(t.dim).child(title);
  }

  colorRow(t, label, state, w) {
    const v = state.value().trim();
    return h_flex().py(6).gap(12).items_center().border_b(1).border_color(t.border)
      .child(v_flex().w(150).flex_none().child(div().text_size(13).text_color(t.foreground).child(label)))
      .child(this.swatch(t, v))
      .child(div().flex_1().min_w(0).child(div().id(`ts-in-${label}`).h(30).px(10).flex().items_center().rounded(7).border_1().border_color(t.input).bg(t.background)
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        .child(Input.new(state).w_full().h_full().text_size(13).font_family("JetBrains Mono").text_color(t.foreground))));
  }

  ansiGrid(t) {
    const rows = [];
    for (let r = 0; r < 4; r++) {
      const cells = [];
      for (let c = 0; c < 4; c++) {
        const i = r * 4 + c;
        const s = this.ansi[i];
        if (!s) continue;
        const v = s.value().trim();
        cells.push(h_flex().flex_1().gap(6).items_center()
          .child(div().w(16).flex_none().text_size(10.5).text_color(t.dim).child(String(i)))
          .child(this.swatch(t, v))
          .child(div().flex_1().min_w(0).child(div().id(`ts-ansi-${i}`).h(30).px(8).flex().items_center().rounded(7).border_1().border_color(t.input).bg(t.background)
            .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
            .child(Input.new(s).w_full().h_full().text_size(12.5).font_family("JetBrains Mono").text_color(t.foreground)))));
      }
      rows.push(h_flex().gap(8).children(cells));
    }
    return v_flex().gap(6).children(rows);
  }

  render() {
    const t = theme();
    const st = settings();
    const active = typeof st?.theme === "string" ? st.theme : null;
    const sel = this.list.find((e) => e.name === this.selected) ?? null;
    const rows = this.list.map((e) => {
      const isSel = e.name === this.selected;
      const row = h_flex().id(`ts-row-${e.name}`).px(10).py(7).flex_none().items_center().gap(8).rounded(7).cursor_pointer()
        .bg(isSel ? t.selected : t.background)
        .hover((s) => s.bg(isSel ? t.selected : t.hover))
        .on_click((_e, cx) => { if (e.name !== this.selected) { this.select(e, cx); cx.notify(); } });
      if (e.name === active) row.child(div().size(7).flex_none().rounded(3).bg(t.accent));
      row.child(div().flex_1().min_w(0).truncate().text_size(13).text_color(isSel ? t.foreground : t.muted).child(e.name));
      row.child(div().text_size(10.5).text_color(t.dim).child(e.isFile ? "file" : "preset"));
      return row;
    });
    const form = !sel || !this.doc
      ? div().text_size(13).text_color(t.muted).child(this.list.length ? "Pick a theme on the left." : "Loading themes…")
      : v_flex()
        .child(h_flex().items_center().gap(10)
          .child(div().text_size(16).font_semibold().child(sel.name))
          .child(div().px(8).py(2).rounded(6).bg(t.raised).text_size(11).text_color(t.muted).child(sel.isFile ? "themes/" + sel.name + ".json" : "preset"))
          .when(sel.light !== null, (el) => el.child(div().px(8).py(2).rounded(6).bg(t.raised).text_size(11).text_color(t.muted).child(sel.light ? "light" : "dark")))
          .when(sel.name === active, (el) => el.child(div().px(8).py(2).rounded(6).bg(t.selected).text_size(11).text_color(t.foreground).child("active")))
          .when(Boolean(active), (el) => el.child(div().flex_1())))
        .child(this.section(t, "BASE COLORS"))
        .child(v_flex().children(BASE.filter((k) => k in this.doc).map((k) => this.colorRow(t, k, this.f[k]))))
        .child(this.section(t, "ANSI 0–15"))
        .child(this.ansiGrid(t))
        .when(Boolean(this.doc.colors), (el) => el
          .child(this.section(t, "PANEL COLORS"))
          .child(v_flex().children(Object.keys(this.doc.colors).map((k) => this.colorRow(t, k, this.f["colors." + k])))))
        .child(this.section(t, "NEW THEME"))
        .child(h_flex().gap(8).items_center()
          .child(div().flex_1().min_w(0).child(div().id("ts-new").h(34).px(10).flex().items_center().rounded(8).border_1().border_color(t.input).bg(t.background)
            .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
            .child(Input.new(this.fnew).w_full().h_full().text_size(13).font_family("JetBrains Mono").text_color(t.foreground))))
          .child(this.button(t, "ts-create", "Create from selected", (cx) => this.create(cx), false, this.busy)))
        .when(this.isFile, (el) => el
          .child(this.section(t, "DELETE"))
          .child(h_flex().gap(8).items_center()
            .child(div().flex_1().text_size(12).text_color(t.dim).child(this.confirming ? "This removes themes/" + this.selected + ".json. Click again to confirm." : "Removes the theme file; the app keeps the last good version on disk until then."))
            .child(this.confirming ? h_flex().gap(8)
              .child(this.danger(t, "ts-del-yes", "Delete " + this.selected, (cx) => this.remove(cx), this.busy))
              .child(this.button(t, "ts-del-no", "Cancel", (cx) => { this.confirming = false; cx.notify(); }, false, this.busy))
            : this.danger(t, "ts-del", "Delete theme…", (cx) => this.remove(cx), this.busy))))
    const list = v_flex().w(230).flex_none().p(8).gap(2).overflow_y_scroll().border_r(1).border_color(t.border).bg(t.background)
      .child(div().px(10).py(6).text_size(11.5).font_semibold().text_color(t.dim).child("THEMES"))
      .child(v_flex().gap(2).children(rows.length ? rows : [div().px(10).py(6).text_size(12).text_color(t.muted).child("Loading…")]));
    return v_flex().id("theme-studio").size_full().bg(t.popover).text_size(13).text_color(t.foreground)
      .child(h_flex().h(52).flex_none().px(20).items_center().border_b(1).border_color(t.border)
        .child(div().flex_1().text_size(16).font_semibold().child("Theme Studio"))
        .child(div().text_size(11.5).text_color(t.dim).child("Esc")))
      .child(h_flex().flex_1().min_h(0).child(list).child(div().flex_1().min_w(0).overflow_y_scrollbar().px(20).py(12).child(form)))
      .child(h_flex().h(60).flex_none().px(20).gap(8).items_center().justify_end().border_t(1).border_color(t.border)
        .child(div().flex_1().text_size(11.5).text_color(t.dim).child("Colors are #rrggbb; saved files apply live wherever the theme is used."))
        .child(this.button(t, "ts-apply", "Apply", () => this.apply(), false, !sel || this.busy))
        .when(this.isFile, (el) => el.child(this.button(t, "ts-save", "Save", (cx) => this.save(cx), true, !sel || this.busy || this.doc === null))));
  }
}

