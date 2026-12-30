import { View, div } from "gpui-kit";
import { v_flex } from "gpui-base";
import { props } from "herdr";

export default class Probe extends View {
  render() {
    const p = props();
    return v_flex().size_full().p(16).gap(6).text_size(14)
      .child("typeof: " + typeof p)
      .child("keys: " + (p && typeof p === "object" ? Object.keys(p).join(",") : "-"))
      .child("file: " + String(p && p.file))
      .child("raw: " + String(p));
  }
}
