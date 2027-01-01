// Toolbar action buttons, with a hide button on the one whose panel is open.
import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { theme, run } from "herdr";
import { isActive } from "../actions/engine.js";
import { TEXT, Icon, DropLine } from "./ui.js";

export const menuMethods = {
  actionButton(entry) {
    const t = theme();
    const drag = this.actionDrag();
    const active = isActive(entry.action);
    const label = entry.label ?? entry.id;
    const tooltip = entry.tooltip ?? label;
    const dropHere = drag?.active && drag.target?.kind === "toolbar" && drag.target.id === entry.id;
    const button = h_flex()
      .id(`action-${entry.id}`)
      .relative()
      .h(26)
      .px(8)
      .gap(5)
      .flex_none()
      .items_center()
      .rounded(6)
      .text_size(TEXT.button)
      .bg(active ? t.selected : t.chrome)
      .text_color(active ? t.foreground : t.muted)
      .tooltip(tooltip)
      .accessibility_label(label)
      .cursor_pointer()
      .hover((s) => s.bg(t.hover))
      .when(drag?.active && drag.id === entry.id, (el) => el.opacity(0.35))
      .when(Boolean(entry.icon), (el) => el.child(Icon(entry.icon)))
      .child(div().child(label))
      .when(dropHere, (el) => el.child(DropLine(drag.target.after)))
      .when(active && entry.action?.type === "panel", (el) => el.child(this.hideButton(entry)));
    return this.withActionEvents(button, entry);
  },

  withActionEvents(button, entry) {
    return button
      .on_mouse_down("left", (event, cx) => this.beginActionDrag(entry, event, cx))
      .on_mouse_move((event, cx) => this.hoverAction(entry, event, cx))
      .on_mouse_up("left", (_event, cx) => {
        cx.stop_propagation();
        this.finishActionDrag(cx);
      })
      .on_click((_e, cx) => {
        cx.stop_propagation();
        // A click can arrive without the release handler above having run, and a
        // drag left open would then stick to the pointer.
        this.finishActionDrag(cx);
        if (Date.now() < this.ignoreClickUntil) return;
        this.act(entry.action);
      });
  },

  // A small × on an open panel's button, as a tab's close button.
  hideButton(entry) {
    return this.simple(`hide-${entry.id}`, Icon("close", 12), `Hide ${entry.label ?? entry.id}`, () =>
      run("layout.hide", { id: entry.action.container }),
    ).on_mouse_up("left", (_e, cx) => cx.stop_propagation());
  },
};
