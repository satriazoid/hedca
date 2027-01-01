// Laragon Status: a status-bar button with a dot per installed service, and a
// popup with start, stop and restart per service. All service work is done by
// the Laragon Controller extension's services.js, run through node; this mod
// only turns its answers into dots and buttons.
import { View, div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { theme, props, exec, shared, setShared, settings, openOverlay, notify } from "herdr";
import { loadSettings } from "./settings.js";
import { statusScript, actionScript, parseStatus, runningCount } from "./logic.js";

const SHARED_KEY = "laragon-status.services";
const POLL_MS = 5000;
const SIZE = { width: 380, head: 40, row: 44, empty: 44 };
const DEFAULT_SETTINGS = {
  laragonPath: "C:/laragon",
  servicesPath:
    "C:/System/Code/3-Satriazoid/aide/Vscode/laragon-controller/out/services.js",
};

const data = () => shared(SHARED_KEY) ?? { services: [], error: null };

function dot(state, t) {
  const color = state === "running" ? t.done : state === "stopped" ? t.blocked : t.dim;
  return div().size(8).rounded_full().bg(color).flex_none();
}

export default class LaragonStatus extends View {
  init(_props, cx) {
    this.popup = props()?.view === "popup" || Boolean(props()?.overlay);
    this.settings = DEFAULT_SETTINGS;
    this.scanning = false;
    this.pending = new Set();
    cx.spawn(async (cx) => {
      const { settings: loaded } = await loadSettings("laragon-status", DEFAULT_SETTINGS);
      this.settings = loaded;
      if (!this.popup) this.scan(cx);
      cx.notify();
    });
    if (this.popup) return;
    this.scan(cx);
    cx.timer.every(POLL_MS, (cx) => this.scan(cx));
  }

  async fetchStatus() {
    const r = await exec("node", ["-e", statusScript(this.settings.servicesPath, this.settings.laragonPath)]);
    if (r.code !== 0) throw new Error((r.stderr || r.stdout || "node failed").trim());
    const services = parseStatus(r.stdout);
    if (!services.length) throw new Error("No Laragon services found under " + this.settings.laragonPath);
    const next = { services, error: null, at: Date.now() };
    if (JSON.stringify(next.services) !== JSON.stringify(data().services)) setShared(SHARED_KEY, next);
  }

  async refresh(cx) {
    try {
      await this.fetchStatus();
    } catch (e) {
      if (!data().error) setShared(SHARED_KEY, { services: data().services, error: String(e), at: Date.now() });
    }
  }

  scan(cx) {
    if (this.scanning || this.popup) return;
    this.scanning = true;
    cx.spawn(async (cx) => {
      await this.refresh(cx);
      this.scanning = false;
      cx.notify();
    });
  }

  act(action, id, cx) {
    const key = `${action}:${id}`;
    if (this.pending.has(key)) return;
    this.pending.add(key);
    const d = data();
    if (!d.error && d.services.length) {
      const state = action === "stop" ? "stopped" : "running";
      const services = d.services.map((s) => (s.id === id ? { ...s, state } : s));
      setShared(SHARED_KEY, { services, error: null, at: Date.now() });
    }
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        const r = await exec("node", ["-e", actionScript(this.settings.servicesPath, this.settings.laragonPath, action, id)]);
        if (r.code !== 0) throw new Error((r.stderr || r.stdout || "node failed").trim());
      } catch (e) {
        notify({ title: "Laragon", body: `${action} ${id} failed: ${e}`, level: "error" });
      }
      await this.refresh(cx);
      this.pending.delete(key);
      cx.notify();
    });
  }

  pendingAction(id) {
    for (const key of this.pending) if (key.endsWith(`:${id}`)) return key.slice(0, key.indexOf(":"));
    return null;
  }

  open() {
    const height = SIZE.head + Math.max(1, data().services.length) * SIZE.row + 10;
    const zoom = settings().zoom ?? 1;
    const b = this.anchor;
    const at = b
      ? { x: Math.max(8, b.x + b.width - SIZE.width * zoom), y: Math.max(8, b.y - height * zoom - 6) }
      : "pointer";
    openOverlay({ mod: "laragon-status", kind: "popup", at, props: { view: "popup" }, width: SIZE.width, height });
  }

  render() {
    return this.popup ? this.renderPopup() : this.renderButton();
  }

  renderButton() {
    const t = theme();
    const d = data();
    const running = runningCount(d.services);
    const label = d.error ? "Laragon unavailable" : `${running}/${d.services.length} running`;
    return h_flex()
      .size_full()
      .px(8)
      .items_center()
      .justify_end()
      .bg(t.chrome)
      .border_t(1)
      .border_color(t.border)
      .child(
        h_flex()
          .id("laragon-button")
          .h(20)
          .px(7)
          .gap(5)
          .items_center()
          .rounded(5)
          .text_size(11.8)
          .text_color(d.error ? t.blocked : running ? t.foreground : t.muted)
          .cursor_pointer()
          .hover((s) => s.bg(t.hover))
          .tooltip(d.error ? `Laragon: ${d.error}` : `Laragon services: ${label}`)
          .on_mouse_move((e) => { this.anchor = e.bounds; })
          .on_mouse_down("left", (e) => { this.anchor = e.bounds ?? this.anchor; })
          .on_click(() => this.open())
          .child(dot(d.error ? "unknown" : running ? "running" : "stopped", t))
          .child("Laragon")
          .child(div().text_color(t.dim).child(`${running}/${d.services.length}`)),
      );
  }

  renderPopup() {
    const t = theme();
    const d = data();
    const rows = d.services.length
      ? d.services.map((s) => this.serviceRow(s, t))
      : [
          div()
            .h(SIZE.empty)
            .flex_none()
            .px(14)
            .flex()
            .items_center()
            .text_size(12)
            .text_color(t.dim)
            .child(d.error ? `Cannot read Laragon status: ${d.error}` : "Checking Laragon services…"),
        ];
    return v_flex()
      .id("laragon-popup")
      .w_full()
      .min_h(0)
      .bg(t.popover)
      .text_color(t.foreground)
      .text_size(13)
      .child(
        h_flex()
          .h(SIZE.head)
          .flex_none()
          .px(14)
          .gap(8)
          .items_center()
          .border_b(1)
          .border_color(t.border)
          .child(div().font_medium().child("Laragon"))
          .child(div().flex_1())
          .child(div().text_size(12).text_color(t.muted).child(d.error ? "unavailable" : `${runningCount(d.services)} running`)),
      )
      .child(v_flex().id("laragon-list").flex_1().min_h(0).overflow_y_scrollbar().pt(5).pb(5).children(rows));
  }

  serviceRow(service, t) {
    const pending = this.pendingAction(service.id);
    const action = (name, label) =>
      div()
        .id(`laragon-${name}-${service.id}`)
        .h(24)
        .px(8)
        .flex_none()
        .flex()
        .items_center()
        .rounded(5)
        .text_size(12)
        .text_color(pending ? t.dim : t.muted)
        .cursor_pointer()
        .hover((s) => s.bg(t.hover).text_color(t.foreground))
        .on_click((_e, cx) => { cx.stop_propagation(); this.act(name, service.id, cx); })
        .child(label);
    return h_flex()
      .id(`laragon-row-${service.id}`)
      .h(SIZE.row)
      .flex_none()
      .px(14)
      .gap(10)
      .items_center()
      .border_b(1)
      .border_color(t.border)
      .child(dot(service.state, t))
      .child(div().flex_1().min_w(0).truncate().child(service.label))
      .child(div().text_size(12).text_color(t.dim).child(pending ? `${pending}…` : service.state))
      .child(action("start", "Start"))
      .child(action("stop", "Stop"))
      .child(action("restart", "Restart"));
  }
}
