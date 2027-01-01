// The button that hides and shows the right panel, in its own small block beside
// the tab bar, with a ⋮ menu that hides or shows each of its panels, and the key
// command that does the same.
import { h_flex } from "gpui-base";
import { theme, run, props, layout, nextCommand, openOverlay } from "herdr";
import { findNode } from "./find-node.js";
import { IconButton } from "./ui.js";
import { panelItems, PANEL_MENU_WIDTH } from "./panel-menu.js";

const MENU_ROW = 34;

export class PanelToggle {
  init(_props, cx) {
    cx.spawn(async () => {
      for (;;) if ((await nextCommand()) === "toggle-panel") this.toggle();
    });
  }

  panel() {
    return findNode(layout(), props()?.target ?? "panel");
  }

  // Hide the container, not its active child, so reopening keeps the selection.
  toggle() {
    const panel = this.panel();
    if (panel) run("layout.toggle", { id: panel.id });
  }

  openPanelMenu() {
    const items = panelItems(layout());
    if (!items.length) return;
    openOverlay({
      mod: "better-sidebar",
      kind: "popup",
      width: PANEL_MENU_WIDTH,
      height: Math.max(1, items.length) * MENU_ROW + 8,
      props: { view: "panel-menu" },
    });
  }

  render() {
    const t = theme();
    const panel = this.panel();
    const bar = h_flex()
      .id("panel-toggle-bar")
      .size_full()
      .pr(10)
      .gap(4)
      .items_center()
      .justify_end()
      .bg(t.chrome)
      .border_b(1)
      .border_color(t.border);
    if (!panel) return bar;
    return bar
      .child(
        IconButton({
          id: "panel-menu",
          icon: "more-vertical",
          label: "Show or hide panels",
          iconSize: 16,
          onClick: () => this.openPanelMenu(),
        }),
      )
      .child(
        IconButton({
          id: "panel-toggle",
          icon: "panel-right",
          label: panel.hidden ? "Show sidebar" : "Hide sidebar",
          iconSize: 16,
          muted: panel.hidden,
          onClick: () => this.toggle(),
        }),
      );
  }
}
