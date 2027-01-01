// The ⋮ menu beside the right panel toggle: one row per panel button the
// Better Tabs block declares in the layout, one click hides the open one or
// shows a hidden one.
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { theme, run, layout, closeOverlay, props } from "herdr";
import { findNode } from "./find-node.js";
import { Icon, TEXT, SIZE } from "./ui.js";

export const PANEL_MENU_WIDTH = 200;
const ROW_HEIGHT = 32;
const menuHeight = (count) => Math.max(1, count) * (ROW_HEIGHT + 2) + 8;

// The panel buttons a Better Tabs block declares in the layout's own props.
export function panelItems(root) {
  const items = [];
  const walk = (node) => {
    if (!node) return;
    const buttons = node.content?.mod === "better-tabs" ? node.content.props?.buttons : null;
    if (Array.isArray(buttons)) {
      for (const button of buttons) {
        const action = button?.action;
        if (action?.type !== "panel" || !action.container || !action.stack || !action.target) continue;
        items.push({ id: button.id, label: button.label ?? button.id, action });
      }
    }
    for (const child of node.children ?? []) walk(child);
  };
  walk(root);
  return items;
}

function isShown(action, root) {
  const panel = findNode(root, action.container);
  const stack = findNode(root, action.stack);
  return Boolean(panel && !panel.hidden && stack?.active === action.target);
}

export class PanelMenu {
  init() {}

  render() {
    const t = theme();
    const root = layout();
    const items = panelItems(root);
    const list = v_flex().id("panel-menu-list").gap(2).children(items.map((item) => this.row(item, t)));
    return v_flex()
      .id("panel-menu")
      .w(PANEL_MENU_WIDTH)
      .h(menuHeight(items.length))
      .p(5)
      .text_color(t.foreground)
      .bg(t.popover)
      .child(list);
  }

  row(item, t) {
    const action = item.action;
    const shown = isShown(action, layout());
    return h_flex()
      .id(`panel-menu-${item.id}`)
      .h(ROW_HEIGHT)
      .flex_none()
      .w_full()
      .px(8)
      .gap(8)
      .items_center()
      .rounded(7)
      .text_size(TEXT.menu)
      .cursor_pointer()
      .accessibility_label(`${shown ? "Hide" : "Show"} ${item.label}`)
      .hover((s) => s.bg(t.hover))
      .on_click((_e, cx) => {
        cx.stop_propagation();
        if (shown) run("layout.hide", { id: action.container });
        else {
          run("layout.select", { stack: action.stack, child: action.target });
          run("layout.show", { id: action.container });
        }
        closeOverlay(props().overlay);
      })
      .child(div().flex_1().min_w(0).truncate().child(item.label))
      .when(shown, (el) => el.child(Icon("check", 14).text_color(t.dim)));
  }
}
