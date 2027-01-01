// The ⋮ menu beside the right panel toggle: one row per toolbar button the
// Better Tabs block declares, each click showing that button or hiding it.
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { theme, shared, setShared, layout } from "herdr";
import { Icon, TEXT } from "./ui.js";

export const PANEL_MENU_WIDTH = 200;
const ROW_HEIGHT = 32;
const PREFERENCES_KEY = "better-tabs.toolbar";
const menuHeight = (count) => Math.max(1, count) * (ROW_HEIGHT + 2) + 8;

// The toolbar buttons a Better Tabs block declares in the layout's own props.
export function panelItems(root) {
  const items = [];
  const walk = (node) => {
    if (!node) return;
    const buttons = node.content?.mod === "better-tabs" ? node.content.props?.buttons : null;
    if (Array.isArray(buttons)) {
      for (const button of buttons) {
        if (!button?.id) continue;
        items.push({ id: button.id, label: button.label ?? button.id });
      }
    }
    for (const child of node.children ?? []) walk(child);
  };
  walk(root);
  return items;
}

// Better Tabs saves its toolbar per this key; follow its default scope.
export function toolbarScope(root) {
  const walk = (node) => {
    if (!node) return null;
    if (node.content?.mod === "better-tabs" && node.content.props?.toolbarScope)
      return node.content.props.toolbarScope;
    for (const child of node.children ?? []) {
      const found = walk(child);
      if (found) return found;
    }
    return null;
  };
  return walk(root) ?? JSON.stringify([shared("layout") ?? "default", "main"]);
}

function hiddenButtons(scope) {
  const prefs = shared(PREFERENCES_KEY)?.[scope];
  return Array.isArray(prefs?.hidden) ? prefs.hidden.filter((id) => typeof id === "string") : [];
}

export class PanelMenu {
  init() {}

  render() {
    const t = theme();
    const scope = toolbarScope(layout());
    const hidden = hiddenButtons(scope);
    const items = panelItems(layout());
    const list = v_flex()
      .id("panel-menu-list")
      .gap(2)
      .children(items.map((item) => this.row(item, t, hidden)));
    return v_flex()
      .id("panel-menu")
      .w(PANEL_MENU_WIDTH)
      .h(menuHeight(items.length))
      .p(5)
      .text_color(t.foreground)
      .bg(t.popover)
      .child(list);
  }

  row(item, t, hidden) {
    const shown = !hidden.includes(item.id);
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
      .on_click((_e, cx) => {
        cx.stop_propagation();
        const scope = toolbarScope(layout());
        const list = hiddenButtons(scope);
        const next = list.includes(item.id)
          ? list.filter((id) => id !== item.id)
          : [...list, item.id];
        const all = shared(PREFERENCES_KEY) ?? {};
        all[scope] = { ...(all[scope] ?? {}), hidden: next };
        setShared(PREFERENCES_KEY, all);
      })
      .child(div().flex_1().min_w(0).truncate().child(item.label))
      .when(shown, (el) => el.child(Icon("check", 14).text_color(t.dim)));
  }
}
