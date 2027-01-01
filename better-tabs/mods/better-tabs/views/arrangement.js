// Which toolbar actions show, and in what order, saved per layout and toolbar.
import { shared, setShared } from "herdr";
import { toolbarPreferences, toolbarActions, placeToolbarAction } from "../actions/toolbar.js";

const PREFERENCES_KEY = "better-tabs.toolbar";

export const arrangementMethods = {
  toolbarScope() {
    return this.config().toolbarScope ?? JSON.stringify([shared("layout") ?? "default", "main"]);
  },

  preferences() {
    return toolbarPreferences(shared(PREFERENCES_KEY)?.[this.toolbarScope()]);
  },

  savePreferences(value) {
    setShared(PREFERENCES_KEY, {
      ...(shared(PREFERENCES_KEY) ?? {}),
      [this.toolbarScope()]: value,
    });
  },

  toolbar() {
    const limit = Math.max(0, Math.floor(((this.width ?? 1200) - 350) / 100));
    return toolbarActions(this.entries(), this.preferences(), limit);
  },

  pinAction(entry, target = null, after = false) {
    this.savePreferences(placeToolbarAction(this.entries(), this.preferences(), entry.id, target, after));
  },
};
