// Recent folders: a compact clock row in the sidebar. Clicking it opens a
// dialog listing folders you have opened; clicking one of those confirms
// before opening a space, so you can reopen a place without typing a path.
import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import {
  spaces,
  run,
  readTextFile,
  theme,
  layout,
  appHome,
  openOverlay,
  props,
  shared,
  setShared,
} from "herdr";

const KEY = "recent-files";
const MAX = 60;
const FOLD = "sidebar-nav.folded";
const NAV_PX = 108;

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function basename(folder) {
  const clean = folder.replace(/[/\\]+$/, "");
  const seg = clean.match(/[^/\\]+$/)?.[0];
  return seg || folder;
}

export default class RecentFiles extends View {
  init(_props, cx) {
    this.rows = load();
    this.refresh(cx);
    cx.timer.every(5000, (cx) => this.refresh(cx));
  }

  async refresh(cx) {
    const seen = new Map();
    for (const s of spaces()) {
      if (s.folder) seen.set(s.folder, { name: s.name, folder: s.folder, at: Date.now() });
    }
    try {
      const txt = await readTextFile(`${appHome()}/view.json`);
      if (txt) {
        const view = JSON.parse(txt);
        if (Array.isArray(view.recent)) {
          for (const r of view.recent) {
            if (r.folder && !seen.has(r.folder))
              seen.set(r.folder, {
                name: r.name || basename(r.folder),
                folder: r.folder,
                at: 0,
              });
          }
        }
      }
    } catch {
      /* No recent list yet. */
    }
    for (const row of this.rows) {
      if (row.folder && !seen.has(row.folder)) seen.set(row.folder, row);
    }
    const rows = [...seen.values()].slice(0, MAX);
    if (JSON.stringify(rows) !== JSON.stringify(this.rows)) {
      this.rows = rows;
      try {
        localStorage.setItem(KEY, JSON.stringify(rows));
      } catch {
        /* Memory-only fallback. */
      }
      cx.notify();
    }
  }

  sidebarWidth() {
    let w = null;
    const walk = (n) => {
      if (!n) return;
      if (n.id === "sidebar" && n.size && n.size.px) {
        w = n.size.px;
        return;
      }
      for (const c of n.children ?? []) walk(c);
    };
    try {
      walk(layout());
    } catch {
      /* Layout unreadable. */
    }
    return w ?? Infinity;
  }

  render() {
    const t = theme();
    if (props()?.dialog) return this.renderDialog(t);
    return this.renderSidebar(t);
  }

  renderSidebar(t) {
    const collapsed = this.sidebarWidth() < 160;
    if (shared(FOLD) === true) {
      return h_flex()
        .id("recent-files")
        .size_full()
        .flex_none()
        .px(8)
        .bg(t.chrome)
        .child(
          h_flex()
            .id("recent-unfold")
            .h(22)
            .w_full()
            .flex_none()
            .items_center()
            .justify_center()
            .rounded(7)
            .cursor_pointer()
            .text_color(t.muted)
            .hover((s) => s.bg(t.hover).text_color(t.foreground))
            .role("button")
            .accessibility_label("Show the nav rows")
            .tooltip("Show the nav rows")
            .on_click(() => {
              setShared(FOLD, false);
              run("layout.resize", { id: "sidebar-nav", px: NAV_PX });
            })
            .child(svg("mods/recent-files/chevron-down.svg").size(14).flex_none()),
        );
    }
    return v_flex()
      .id("recent-files")
      .size_full()
      .flex_none()
      .px(8)
      .pt(2)
      .gap(2)
      .bg(t.chrome)
      .child(
        h_flex()
          .id("recent-open")
          .h(30)
          .w_full()
          .flex_none()
          .px(8)
          .gap(10)
          .items_center()
          .rounded(7)
          .cursor_pointer()
          .when(collapsed, (el) => el.justify_center().px(0))
          .text_color(t.muted)
          .hover((s) => s.bg(t.hover).text_color(t.foreground))
          .role("button")
          .accessibility_label("Recently opened folders")
          .tooltip("Recently opened folders")
          .on_click(() =>
            openOverlay({
              mod: "recent-files",
              kind: "dialog",
              width: 460,
              height: 460,
              props: { dialog: true },
            }),
          )
          .child(svg("mods/recent-files/clock.svg").size(16).flex_none().text_color(t.accent))
          .when(!collapsed, (el) =>
            el.child(div().flex_1().min_w(0).truncate().text_size(13).child("Recent")),
          ),
      )
      .child(
        h_flex()
          .id("recent-fold")
          .h(16)
          .w_full()
          .flex_none()
          .items_center()
          .justify_center()
          .rounded(5)
          .cursor_pointer()
          .text_color(t.muted)
          .hover((s) => s.bg(t.hover).text_color(t.foreground))
          .role("button")
          .accessibility_label("Hide the nav rows")
          .tooltip("Hide the nav rows")
          .on_click(() => {
            setShared(FOLD, true);
            run("layout.resize", { id: "sidebar-nav", px: 0 });
          })
          .child(svg("mods/recent-files/chevron-up.svg").size(13).flex_none()),
      );
  }

  renderDialog(t) {
    const header = h_flex()
      .h(38)
      .flex_none()
      .px(14)
      .items_center()
      .gap(9)
      .border_1()
      .border_color(t.border)
      .text_size(13)
      .text_color(t.foreground)
      .child(svg("mods/recent-files/clock.svg").size(16).flex_none().text_color(t.accent))
      .child(div().child("Recently opened"))
      .child(div().flex_1())
      .child(div().text_size(11).text_color(t.dim).child("Esc to close"));
    if (!this.rows.length) {
      return v_flex()
        .id("recent-dialog")
        .size_full()
        .min_h(0)
        .bg(t.popover)
        .rounded(8)
        .child(header)
        .child(
          div().flex_1().px(14).py(20).text_size(13).text_color(t.muted).child(
            "No recent folders yet.",
          ),
        );
    }
    return v_flex()
      .id("recent-dialog")
      .size_full()
      .min_h(0)
      .bg(t.popover)
      .rounded(8)
      .child(header)
      .child(
        v_flex()
          .flex_1()
          .min_h(0)
          .overflow_y_scrollbar()
          .p(8)
          .gap(1)
          .text_size(13)
          .children(
            this.rows.map((r) =>
              h_flex()
                .id(`recent-row-${r.folder}`)
                .h(34)
                .flex_none()
                .px(10)
                .gap(10)
                .items_center()
                .rounded(7)
                .cursor_pointer()
                .text_color(t.foreground)
                .hover((s) => s.bg(t.hover))
                .role("button")
                .accessibility_label(`Open ${r.name}`)
                .tooltip(`${r.folder}\nClick to confirm and open a space here`)
                .on_click(() =>
                  openOverlay({
                    mod: "confirm",
                    kind: "dialog",
                    width: 460,
                    props: {
                      title: "Open folder?",
                      detail: `${r.name}\n${r.folder}`,
                      command: { name: "space.new", args: { folder: r.folder } },
                    },
                  }),
                )
                .child(svg("mods/recent-files/folder.svg").size(16).flex_none().text_color(t.accent))
                .child(div().flex_1().min_w(0).truncate().child(r.name))
                .child(div().max_w(150).min_w(0).truncate().text_size(11).text_color(t.dim).child(r.folder)),
            ),
          ),
      );
  }
}
