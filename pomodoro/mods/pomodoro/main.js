// Pomodoro: a sidebar button above Recent with the countdown, opening a
// dialog with the timer controls, today's focus totals and the last seven
// days. Sessions are kept in shared storage (Herdr's database for mods), so
// the button and the dialog always agree, and the daily totals survive
// restarts. Git numbers come from the active checkout at open time.
import { View, div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import {
  theme,
  props,
  exec,
  shared,
  setShared,
  spaces,
  panes,
  focused,
  openOverlay,
  notify,
} from "herdr";
import { loadSettings } from "./settings.js";
import { summarize, remainingMs, formatClock, appendSession } from "./logic.js";

const STATE_KEY = "pomodoro.state";
const SESSIONS_KEY = "pomodoro.sessions";
const DEFAULT_SETTINGS = { focusMinutes: 25, breakMinutes: 5 };

const state = () => shared(STATE_KEY) ?? { mode: "idle" };
const sessions = () => shared(SESSIONS_KEY) ?? [];
const icon = (size = 14) => svg("mods/pomodoro/timer.svg").size(size).flex_none();

function activeFolder() {
  const space = spaces().find((s) => s.active);
  const tab = space?.tabs?.find((t) => t.active)?.id;
  const pane = panes().find((p) => p.tab === tab && p.cwd && p.focused) ?? panes().find((p) => p.tab === tab && p.cwd);
  return pane?.cwd ?? focused()?.cwd ?? space?.folder ?? null;
}

export default class Pomodoro extends View {
  init(_props, cx) {
    this.width = Infinity;
    this.panel = props()?.view === "panel" || Boolean(props()?.overlay);
    this.settings = DEFAULT_SETTINGS;
    this.git = null;
    cx.spawn(async (cx) => {
      const { settings: loaded } = await loadSettings("pomodoro", DEFAULT_SETTINGS);
      this.settings = loaded;
      if (this.panel) this.loadGit(cx);
      cx.notify();
    });
    cx.timer.every(1000, (cx) => this.tick(cx));
    if (this.panel) this.loadGit(cx);
  }

  tick(cx) {
    const s = state();
    if (s.mode === "focus" && !s.paused && Date.now() >= (s.startedAt ?? 0) + (s.durationMs ?? 0)) {
      this.complete(cx, true);
      return;
    }
    cx.notify();
  }

  start(mode, cx) {
    const minutes = mode === "break" ? this.settings.breakMinutes : this.settings.focusMinutes;
    setShared(STATE_KEY, {
      mode,
      startedAt: Date.now(),
      durationMs: minutes * 60000,
      remainingMs: minutes * 60000,
      paused: false,
      cwd: activeFolder(),
    });
    cx.notify();
  }

  togglePause(cx) {
    const s = state();
    if (s.mode === "idle") return;
    if (s.paused) {
      setShared(STATE_KEY, { ...s, startedAt: Date.now() - ((s.durationMs ?? 0) - (s.remainingMs ?? 0)), paused: false });
    } else {
      setShared(STATE_KEY, { ...s, remainingMs: remainingMs(s, Date.now()), paused: true });
    }
    cx.notify();
  }

  complete(cx, finished) {
    const s = state();
    if (s.mode !== "focus") {
      setShared(STATE_KEY, { mode: "idle" });
      cx.notify();
      return;
    }
    const elapsed = s.paused ? (s.durationMs ?? 0) - (s.remainingMs ?? 0) : (s.durationMs ?? 0);
    const minutes = Math.max(1, Math.round(elapsed / 60000));
    if (finished || elapsed >= 60000) {
      setShared(SESSIONS_KEY, appendSession(sessions(), {
        start: s.startedAt ?? Date.now(),
        end: Date.now(),
        minutes,
        cwd: s.cwd ?? activeFolder(),
      }));
    }
    setShared(STATE_KEY, { mode: "idle" });
    if (finished) notify({ title: "Pomodoro", body: `Focus session done: ${minutes} minutes recorded.` });
    cx.notify();
  }

  loadGit(cx) {
    const cwd = activeFolder();
    if (!cwd) return;
    cx.spawn(async (cx) => {
      try {
        const today = new Date();
        const since = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}T00:00:00`;
        const branch = await exec("git", ["branch", "--show-current"], { cwd }).catch(() => null);
        const log = await exec("git", ["log", `--since=${since}`, "--oneline"], { cwd }).catch(() => null);
        const status = await exec("git", ["status", "--porcelain=v1", "--untracked-files=normal"], { cwd }).catch(() => null);
        this.git = {
          folder: cwd,
          branch: branch?.code === 0 ? branch.stdout.trim() : "",
          commitsToday: log?.code === 0 ? log.stdout.split("\n").filter(Boolean).length : null,
          filesChanged: status?.code === 0 ? status.stdout.split("\n").filter(Boolean).length : null,
        };
      } catch {
        this.git = { folder: cwd, branch: "", commitsToday: null, filesChanged: null };
      }
      cx.notify();
    });
  }

  openPanel() {
    openOverlay({ mod: "pomodoro", kind: "dialog", props: { view: "panel" } });
  }

  render() {
    return this.panel ? this.renderPanel() : this.renderButton();
  }

  renderButton() {
    const t = theme();
    const s = state();
    const collapsed = this.width < 160;
    const left = formatClock(remainingMs(s, Date.now()));
    const label = s.mode === "idle" ? "Pomodoro" : `${s.mode === "break" ? "Break" : "Focus"} ${left}`;
    return v_flex()
      .id("pomodoro")
      .size_full()
      .px(8)
      .pt(1)
      .bg(t.chrome)
      .text_size(13)
      .on_size_change((size, cx) => { if (size.width !== this.width) { this.width = size.width; cx.notify(); } })
      .child(
        h_flex()
          .id("pomodoro-button")
          .h(34)
          .w_full()
          .flex_none()
          .px(8)
          .gap(10)
          .items_center()
          .rounded(7)
          .cursor_pointer()
          .text_color(s.mode === "idle" ? t.muted : t.foreground)
          .hover((st) => st.bg(t.hover).text_color(t.foreground))
          .when(collapsed, (el) => el.justify_center().px(0))
          .role("button")
          .accessibility_label("Open Pomodoro")
          .tooltip("Open Pomodoro")
          .on_click(() => this.openPanel())
          .child(icon(16).flex_none().text_color(t.accent))
          .when(!collapsed, (el) => el.child(div().flex_1().min_w(0).truncate().child(label))),
      );
  }

  control(label, id, action, primary, t) {
    return div()
      .id(id)
      .h(28)
      .px(10)
      .flex()
      .items_center()
      .rounded(6)
      .text_size(12.5)
      .bg(primary ? t.selected : t.chrome)
      .text_color(primary ? t.foreground : t.muted)
      .border(1)
      .border_color(primary ? t.accent : t.border)
      .cursor_pointer()
      .hover((s) => s.bg(t.hover))
      .on_click((_e, cx) => action(cx))
      .child(label);
  }

  renderPanel() {
    const t = theme();
    const s = state();
    const now = Date.now();
    const summary = summarize(sessions(), now);
    const left = formatClock(remainingMs(s, now));
    const stat = (label, value) =>
      v_flex()
        .flex_1()
        .gap(2)
        .child(div().text_size(20).font_medium().child(String(value)))
        .child(div().text_size(11).text_color(t.dim).child(label));
    return v_flex()
      .id("pomodoro-panel")
      .size_full()
      .bg(t.chrome)
      .text_color(t.foreground)
      .text_size(13)
      .child(
        h_flex()
          .h(44)
          .flex_none()
          .px(14)
          .gap(8)
          .items_center()
          .border_b(1)
          .border_color(t.border)
          .child(icon(16))
          .child(div().font_medium().child("Pomodoro"))
          .child(div().flex_1())
          .child(
            div()
              .text_size(12)
              .text_color(t.dim)
              .truncate()
              .child(this.git ? `${this.git.branch || "checkout"} · ${this.git.folder}` : "no active folder"),
          ),
      )
      .child(
        v_flex()
          .flex_1()
          .min_h(0)
          .px(14)
          .py(12)
          .gap(14)
          .overflow_y_scrollbar()
          .child(
            v_flex()
              .items_center()
              .gap(4)
              .child(div().text_size(40).font_medium().child(s.mode === "idle" ? `${this.settings.focusMinutes}:00` : left))
              .child(
                div()
                  .text_size(12)
                  .text_color(t.dim)
                  .child(s.mode === "idle" ? "Ready when you are" : `${s.mode}${s.paused ? " (paused)" : ""}`),
              ),
          )
          .child(
            h_flex()
              .gap(8)
              .child(this.control("Start focus", "pomodoro-start-focus", (cx) => this.start("focus", cx), true, t))
              .child(this.control("Break", "pomodoro-start-break", (cx) => this.start("break", cx), false, t))
              .child(this.control(s.paused ? "Resume" : "Pause", "pomodoro-pause", (cx) => this.togglePause(cx), false, t))
              .child(this.control("Stop & save", "pomodoro-stop", (cx) => this.complete(cx, false), false, t)),
          )
          .child(div().h(1).bg(t.border))
          .child(
            h_flex()
              .gap(10)
              .child(stat("focus minutes today", summary.todayMinutes))
              .child(stat("sessions today", summary.todaySessions))
              .child(stat("commits today", this.git?.commitsToday ?? "-"))
              .child(stat("files changed", this.git?.filesChanged ?? "-")),
          )
          .child(div().font_medium().child("Last 7 days"))
          .children(
            summary.days.slice().reverse().map((d) =>
              h_flex()
                .h(26)
                .gap(8)
                .items_center()
                .text_size(12.5)
                .child(div().flex_1().child(d.day))
                .child(div().text_color(t.dim).child(`${d.minutes} min`))
                .child(div().text_color(t.dim).child(`${d.sessions} sessions`)),
            ),
          ),
      );
  }
}
