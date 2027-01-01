// Quick Notes: a scratchpad that follows the active checkout. The text lives
// in <folder>/.herdr/notes.md, written through a stage file in the app folder
// (writeTextFile only writes there), then copied over. The folder is added to
// the checkout's .gitignore on the first save, so notes never get committed.
import { div } from "gpui-kit";
import { h_flex, v_flex, Editor, EditorState } from "gpui-base";
import {
  theme,
  spaces,
  panes,
  focused,
  readTextFile,
  writeTextFile,
  appHome,
  exec,
  window,
  notify,
} from "herdr";
import { TEXT } from "./ui.js";

const trimSlash = (p) => p.replace(/[/\\]+$/, "").replaceAll("\\", "/");

export function notesFolder() {
  const space = spaces().find((s) => s.active);
  const tab = space?.tabs?.find((t) => t.active)?.id;
  const pane =
    panes().find((p) => p.tab === tab && p.cwd && p.focused) ??
    panes().find((p) => p.tab === tab && p.cwd);
  const folder = pane?.cwd ?? focused()?.cwd ?? space?.folder;
  return folder ? trimSlash(folder) : null;
}

export function notesPath(folder) {
  return `${trimSlash(folder)}/.herdr/notes.md`;
}

const psQuote = (v) => `'${String(v).replaceAll("'", "''")}'`;

async function copyOver(stage, dest) {
  if (window()?.platform === "windows") {
    const dir = dest.slice(0, dest.lastIndexOf("/"));
    const script = `New-Item -ItemType Directory -Force -Path ${psQuote(dir)} | Out-Null; Copy-Item -LiteralPath ${psQuote(stage)} -Destination ${psQuote(dest)} -Force`;
    const r = await exec("powershell", ["-NoProfile", "-NonInteractive", "-Command", script]);
    if (r.code !== 0) throw new Error((r.stderr || r.stdout || "copy failed").trim());
    return;
  }
  const dir = dest.slice(0, dest.lastIndexOf("/"));
  const r = await exec("sh", ["-c", 'mkdir -p "$1" && cp "$2" "$3"', "notes", dir, stage, dest]);
  if (r.code !== 0) throw new Error((r.stderr || r.stdout || "copy failed").trim());
}

export class Notes {
  init(_given, cx) {
    this.folder = notesFolder();
    this.path = this.folder ? notesPath(this.folder) : null;
    this.state = null;
    this.original = "";
    this.dirty = false;
    this.busy = false;
    this.message = "";
    this.error = "";
    if (!this.path) {
      this.error = "No active folder for notes.";
      return;
    }
    cx.spawn(async (cx2) => {
      try {
        const text = (await readTextFile(this.path)) ?? "";
        const t = theme();
        this.original = text;
        this.state = EditorState.new({
          language: "markdown",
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
        this.state.on("change", (_e, cx) => {
          this.dirty = true;
          this.message = "";
          cx.notify();
        });
      } catch (e) {
        this.error = `Cannot read notes: ${e}`;
      }
      cx2.notify();
    });
  }

  close() {
    this.state?.release();
    this.state = null;
  }

  async save(cx) {
    if (!this.state || !this.path || this.busy) return;
    const text = this.state.value();
    this.busy = true;
    this.error = "";
    cx.notify();
    try {
      const onDisk = (await readTextFile(this.path)) ?? "";
      if (onDisk !== this.original) throw new Error("notes.md changed on disk since it was opened");
      const stage = `${appHome()}/data/better-sidebar/notes-${Date.now()}.md`;
      await writeTextFile(stage, text, null);
      await copyOver(stage, this.path);
      await this.ignoreNotesFolder();
      this.original = text;
      this.dirty = false;
      this.message = "Saved";
    } catch (e) {
      this.error = `Save failed: ${e}`;
      notify({ title: "Notes", body: String(e), level: "error" });
    } finally {
      this.busy = false;
      cx.notify();
    }
  }

  // Best effort: keep .herdr/ out of the checkout's commits.
  async ignoreNotesFolder() {
    try {
      const top = await exec("git", ["rev-parse", "--show-toplevel"], { cwd: this.folder });
      if (top.code !== 0) return;
      const gitignore = `${trimSlash(top.stdout.trim())}/.gitignore`;
      const current = await readTextFile(gitignore);
      if (current === null || /(^|\n)\.herdr\/?\s*($|\n)/.test(current)) return;
      const stage = `${appHome()}/data/better-sidebar/notes-gitignore-${Date.now()}`;
      await writeTextFile(stage, `${current.replace(/\s*$/, "\n")}.herdr/\n`, null);
      await copyOver(stage, gitignore);
    } catch {
      // Notes are saved either way; the .gitignore line is a courtesy.
    }
  }

  render() {
    const t = theme();
    return v_flex()
      .id("notes")
      .size_full()
      .min_h(0)
      .bg(t.chrome)
      .text_color(t.foreground)
      .text_size(TEXT.body)
      .child(
        h_flex()
          .h(40)
          .flex_none()
          .px(12)
          .gap(8)
          .items_center()
          .border_b(1)
          .border_color(t.border)
          .child(div().flex_1().min_w(0).truncate().text_size(12).text_color(t.dim).child(this.path ?? "Notes"))
          .child(
            div()
              .id("notes-save")
              .h(26)
              .px(10)
              .flex()
              .items_center()
              .rounded(6)
              .text_size(12)
              .bg(this.dirty ? t.selected : t.chrome)
              .text_color(this.dirty ? t.foreground : t.muted)
              .border(1)
              .border_color(t.border)
              .cursor_pointer()
              .hover((s) => s.bg(t.hover))
              .on_click((_e, cx) => this.save(cx))
              .child(this.busy ? "Saving…" : this.dirty ? "Save" : "Saved"),
          ),
      )
      .when(Boolean(this.state), (el) => el.child(Editor.new(this.state).flex_1().min_h(0)))
      .when(!this.state, (el) =>
        el.child(div().p(16).text_color(t.dim).child(this.error || "Loading notes…")),
      )
      .when(Boolean(this.message || this.error), (el) =>
        el.child(
          div()
            .h(28)
            .flex_none()
            .px(12)
            .flex()
            .items_center()
            .text_size(12)
            .text_color(this.error ? t.blocked : t.dim)
            .child(this.error || this.message),
        ),
      );
  }
}
