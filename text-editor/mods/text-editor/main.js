import { View, div } from "gpui-kit";
import { h_flex, v_flex, Editor, EditorState } from "gpui-base";
import {
  appHome,
  checking,
  closeOverlay,
  exec,
  nextCommand,
  notify,
  pickFiles,
  props,
  readTextFile,
  theme,
  writeTextFile,
} from "herdr";

const EXT_LANG = {
  js: "js", mjs: "js", cjs: "js", jsx: "jsx",
  ts: "ts", mts: "ts", cts: "ts", tsx: "tsx",
  py: "py", rb: "rb", go: "go", rs: "rs", java: "java",
  c: "c", h: "c", cpp: "cpp", hpp: "cpp", cs: "csharp",
  sh: "sh", bash: "sh", zsh: "sh", ps1: "powershell", bat: "batch",
  html: "html", htm: "html", css: "css", scss: "scss", less: "less",
  json: "jsonc", jsonc: "jsonc", yml: "yaml", yaml: "yaml", toml: "toml", ini: "ini",
  md: "markdown", markdown: "markdown", txt: "txt", sql: "sql",
  xml: "xml", svg: "xml", vue: "vue", svelte: "svelte",
};

const langFor = (path) => {
  const name = String(path).replace(/\\/g, "/").split("/").pop() ?? "";
  const lower = name.toLowerCase();
  if (lower === "dockerfile") return "dockerfile";
  if (lower === "makefile") return "makefile";
  const dot = lower.lastIndexOf(".");
  return dot > 0 ? EXT_LANG[lower.slice(dot + 1)] ?? "txt" : "txt";
};

const norm = (p) => String(p).replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
const isInside = (path, root) => norm(path).startsWith(norm(root) + "/");
const psQuote = (s) => String(s).replace(/'/g, "''");
const errText = (e) => (e && e.message ? e.message : String(e));

const readProps = () => {
  const raw = props();
  if (typeof raw !== "string") return raw ?? {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (_badJson) {
    return {};
  }
};

export default class TextEditor extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.state = null;
    this.path = null;
    this.original = null;
    this.dirty = false;
    this.message = "";
    this.error = "";
    this.busy = false;

    if (checking()) return;

    cx.spawn(async (cx2) => {
      for (;;) {
        let command;
        try {
          command = await nextCommand();
        } catch {
          return;
        }
        if (command === "save") await this.save(cx2);
        else if (command === "open") await this.openClick(cx2);
        else if (command === "close") closeOverlay(readProps().overlay);
      }
    });

    const start = readProps().file;
    this.debugStart = "start=" + String(start);
    if (start) cx.spawn(async (cx2) => { await this.load(start, cx2); });
  }

  makeState(path, text) {
    const t = theme();
    const state = EditorState.new({
      language: langFor(path),
      value: text,
      syntax: {
        keyword: t.ansi5,
        string: t.ansi2,
        comment: t.dim,
        function: t.ansi4,
        type: t.ansi3,
        number: t.ansi1,
        constant: t.ansi6,
        boolean: t.ansi6,
        operator: t.ansi6,
        "string.escape": t.ansi6,
      },
    });
    state.on("change", (_event, cx) => {
      this.dirty = true;
      cx.notify();
    });
    return state;
  }

  async load(path, cx) {
    this.busy = true;
    this.error = "";
    cx.notify();
    try {
      const text = await readTextFile(path);
      if (text === null) {
        this.error = "Cannot read " + path;
      } else {
        if (this.state) this.state.release();
        this.path = path;
        this.original = text;
        this.dirty = false;
        this.state = this.makeState(path, text);
        this.message = "Opened";
        this.state.focus();
      }
    } catch (e) {
      this.error = "Open failed: " + errText(e);
    }
    this.busy = false;
    cx.notify();
  }

  async openClick(cx) {
    if (this.dirty) {
      this.message = "Unsaved changes — save before opening another file";
      cx.notify();
      return;
    }
    let picked;
    try {
      picked = await pickFiles({ prompt: "Open" });
    } catch (e) {
      this.error = "Picker failed: " + errText(e);
      cx.notify();
      return;
    }
    if (picked && picked.length) await this.load(picked[0], cx);
  }

  async save(cx) {
    if (!this.state || !this.path) return;
    const path = this.path;
    const text = this.state.value();
    const expected = this.original;
    this.busy = true;
    this.error = "";
    cx.notify();
    try {
      if (isInside(path, appHome())) {
        await writeTextFile(path, text, expected);
      } else {
        const onDisk = await readTextFile(path);
        if (onDisk !== expected) throw new Error("file changed on disk since it was opened");
        const tmp = appHome() + "/data/text-editor/stage-" + Date.now() + ".txt";
        await writeTextFile(tmp, text, null);
        const copy = `Copy-Item -LiteralPath '${psQuote(tmp)}' -Destination '${psQuote(path)}' -Force`;
        const result = await exec("powershell", ["-NoProfile", "-NonInteractive", "-Command", copy]);
        if (result.code !== 0) throw new Error((result.stderr || result.stdout || "copy failed").trim());
        try {
          const fs = await import("fs/promises");
          await fs.unlink(tmp);
        } catch (_cleanupError) {
          this.message = "Staged copy left at " + tmp;
        }
      }
      this.original = text;
      this.dirty = false;
      this.message = "Saved " + path;
      notify({ title: "Saved", body: path, level: "success", timeout: 1800 });
    } catch (e) {
      this.error = "Save failed: " + errText(e);
    }
    this.busy = false;
    cx.notify();
  }

  onKey(event, cx) {
    if (event.keystroke === "cmd-s") {
      cx.stop_propagation();
      cx.spawn(async (cx2) => { await this.save(cx2); });
    } else if (event.keystroke === "cmd-o") {
      cx.stop_propagation();
      cx.spawn(async (cx2) => { await this.openClick(cx2); });
    }
  }

  button(id, label, enabled, onClick) {
    const t = theme();
    const base = h_flex()
      .id(id)
      .h(28)
      .px(10)
      .items_center()
      .rounded(6)
      .border_1()
      .border_color(t.input)
      .bg(t.raised)
      .text_color(enabled ? t.foreground : t.dim)
      .text_size(12)
      .hover((s) => s.opacity(0.88))
      .child(label);
    if (!enabled) return base.opacity(0.45);
    return base.cursor_pointer().on_click((_event, cx) => onClick(cx));
  }

  render(cx) {
    const t = theme();
    const canSave = Boolean(this.state) && Boolean(this.path) && !this.busy;

    const bar = h_flex()
      .id("te-bar")
      .h(42)
      .px(12)
      .gap(8)
      .items_center()
      .border_b_1()
      .border_color(t.border)
      .bg(t.surface)
      .child(
        div()
          .flex_1()
          .min_w(0)
          .truncate()
          .text_size(12)
          .text_color(this.path ? t.foreground : t.muted)
          .child(this.path ?? "No file open")
      )
      .when(this.dirty, (el) =>
        el.child(div().text_size(11).text_color(t.ansi3).child("● unsaved"))
      )
      .child(this.button("te-open", "Open…", !this.busy, (cx) => cx.spawn(async (cx2) => { await this.openClick(cx2); })))
      .child(this.button("te-save", this.busy ? "Working…" : "Save", canSave, (cx) => cx.spawn(async (cx2) => { await this.save(cx2); })))
      .child(this.button("te-close", "Close", true, () => closeOverlay(readProps().overlay)));

    const note = this.error
      ? div().px(12).py(6).text_size(12).text_color(t.ansi1).border_b_1().border_color(t.border).child(this.error)
      : this.message
        ? div().px(12).py(6).text_size(12).text_color(t.dim).border_b_1().border_color(t.border).child(this.message)
        : null;

    const body = this.state
      ? v_flex().flex_1().min_h(0).child(Editor.new(this.state).flex_1().min_h(0))
      : v_flex()
          .flex_1()
          .min_h(0)
          .items_center()
          .justify_center()
          .gap(10)
          .child(div().text_size(13).text_color(t.muted).child("Open a text file to edit it here."))
          .child(div().text_size(11).text_color(t.dim).child(this.debugStart ?? ""))
          .child(this.button("te-open-empty", "Open file…", !this.busy, (cx) => cx.spawn(async (cx2) => { await this.openClick(cx2); })));

    return v_flex()
      .id("text-editor")
      .track_focus(this.handle)
      .on_key_down((event, cx) => this.onKey(event, cx))
      .size_full()
      .min_h(0)
      .bg(t.background)
      .text_color(t.foreground)
      .child(bar)
      .when(Boolean(note), (el) => el.child(note))
      .child(body);
  }

  async close(cx) {
    if (this.state) this.state.release();
    this.state = null;
  }
}
