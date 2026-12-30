// Worktrees: every git worktree checkout of the focused space's repo, with
// branch, dirty count and its changed files listed under it (collapsible).
// The toggle view (props.view === "toggle") draws the tab-bar button.
import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { spaces, panes, run, theme, exec, checking, window, layout, props } from "herdr";

const GIT_TIMEOUT_MS = 10000;
const POLL_MS = 15000;
const CONTAINER = "panel";
const STACK = "panel-body";
const CHILD = "worktrees";
const ICON = "mods/new-worktree/icons/git-branch.svg";
const FILE_LIMIT = 200;
const CONFLICTS = new Set(["DD", "AU", "UD", "UA", "DU", "AA", "UU"]);

function findNode(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = findNode(child, id);
    if (found) return found;
  }
  return null;
}

// The repo folder: the focused space's first terminal's live cwd, else its made-in folder.
function repoFolder(space, paneList) {
  const tabs = new Set((space.tabs ?? []).map((t) => t.id));
  return paneList.find((p) => tabs.has(p.tab) && p.cwd)?.cwd ?? space.folder ?? null;
}

// `git worktree list --porcelain`: blocks separated by blank lines; `branch refs/heads/x`
// is absent when the checkout is detached.
async function checkouts(repo, on) {
  const r = await exec("git", ["worktree", "list", "--porcelain"], { cwd: repo, on, timeout: GIT_TIMEOUT_MS });
  if (r.code !== 0) return null;
  const out = [];
  for (const block of r.stdout.split(/\n\n+/)) {
    const lines = block.split("\n");
    const path = lines.find((l) => l.startsWith("worktree "))?.slice(9);
    if (!path || lines.some((l) => l === "bare" || l.startsWith("prunable"))) continue;
    const branch = lines.find((l) => l.startsWith("branch "))?.slice(7).replace(/^refs\/heads\//, "");
    out.push({ path, branch: branch ?? null, main: out.length === 0, detached: !branch });
  }
  return out;
}

// The checkout's changed files: porcelain status for the list, numstat for +/− counts.
async function changedFiles(cwd, on) {
  const status = await exec("git", ["status", "--porcelain=v1", "-z", "--no-renames", "--untracked-files=all"], { cwd, on, timeout: GIT_TIMEOUT_MS });
  if (status.code !== 0) return null;
  const staged = await exec("git", ["diff", "--cached", "--numstat", "-z", "--no-renames", "--no-ext-diff", "--no-textconv"], { cwd, on, timeout: GIT_TIMEOUT_MS });
  const unstaged = await exec("git", ["diff", "--numstat", "-z", "--no-renames", "--no-ext-diff", "--no-textconv"], { cwd, on, timeout: GIT_TIMEOUT_MS });
  const stats = new Map();
  const readStats = (out) => {
    for (const entry of out.split("\0")) {
      const parts = entry.split("\t");
      if (parts.length < 3) continue;
      const add = parts[0] === "-" ? 0 : Number(parts[0]) || 0;
      const del = parts[1] === "-" ? 0 : Number(parts[1]) || 0;
      const path = parts.slice(2).join("\t");
      const prev = stats.get(path) ?? { add: 0, del: 0 };
      stats.set(path, { add: prev.add + add, del: prev.del + del });
    }
  };
  if (staged.code === 0) readStats(staged.stdout);
  if (unstaged.code === 0) readStats(unstaged.stdout);

  const files = [];
  for (const entry of status.stdout.split("\0")) {
    if (entry.length < 4) continue;
    const xy = entry.slice(0, 2);
    const path = entry.slice(3);
    const stat = stats.get(path) ?? { add: 0, del: 0 };
    let letter = xy[0] !== " " ? xy[0] : xy[1];
    if (xy === "??") letter = "A";
    if (CONFLICTS.has(xy)) letter = "U";
    files.push({ path, letter, conflict: CONFLICTS.has(xy), ...stat });
  }
  return files.slice(0, FILE_LIMIT);
}

async function dirtyCount(cwd, on) {
  const r = await exec("git", ["status", "--porcelain"], { cwd, on, timeout: GIT_TIMEOUT_MS });
  if (r.code !== 0) return 0;
  return r.stdout ? r.stdout.trim().split("\n").length : 0;
}

export default class WorktreesPanel extends View {
  init(_props, cx) {
    this.checkouts = null;
    this.repo = null;
    this.loading = false;
    this.error = null;
    this.collapsed = new Set();
    this.files = new Map();
    if (checking() || this.toggleView()) return;
    this.refresh(cx);
    cx.timer.every(POLL_MS, (c) => this.refresh(c));
  }

  toggleView() {
    return props()?.view === "toggle";
  }

  target() {
    const space = spaces().find((s) => s.active) ?? spaces()[0];
    if (!space) return null;
    return { space, folder: repoFolder(space, panes()) };
  }

  refresh(cx) {
    const target = this.target();
    if (!target?.folder || this.loading) {
      cx.notify();
      return;
    }
    this.loading = true;
    cx.spawn(async (c) => {
      try {
        const on = target.space.machine;
        const list = await checkouts(target.folder, on);
        if (!list?.length) {
          this.error = null;
          this.repo = null;
          this.checkouts = null;
        } else {
          this.error = null;
          this.repo = list[0].path;
          this.checkouts = await Promise.all(
            list.map(async (co) => {
              const dirty = await dirtyCount(co.path, on);
              const files = dirty === 0 ? [] : this.collapsed.has(co.path) ? this.files.get(co.path) ?? null : await changedFiles(co.path, on);
              if (!this.collapsed.has(co.path)) this.files.set(co.path, files);
              return { ...co, dirty, files };
            }),
          );
        }
      } catch (e) {
        const msg = String(e?.message ?? e);
        this.error = msg.includes("not a git repository") ? null : msg;
        if (this.error) this.checkouts = null;
      }
      this.loading = false;
      if (window()?.visible !== false) c.notify();
    });
  }

  // Collapse or expand a checkout's file list; the poll keeps an open list fresh.
  toggle(path, cx) {
    if (this.collapsed.has(path)) {
      this.collapsed.delete(path);
      const target = this.target();
      if (target) {
        cx.spawn(async (c) => {
          const files = await changedFiles(path, target.space.machine);
          this.files.set(path, files);
          if (window()?.visible !== false) c.notify();
        });
      }
    } else {
      this.collapsed.add(path);
      this.files.delete(path);
    }
    cx.notify();
  }

  panelActive() {
    const root = layout();
    const panel = findNode(root, CONTAINER);
    const stack = findNode(root, STACK);
    return Boolean(panel && !panel.hidden && stack?.active === CHILD);
  }

  togglePanel() {
    if (this.panelActive()) run("layout.hide", { id: CONTAINER });
    else {
      run("layout.select", { stack: STACK, child: CHILD });
      run("layout.show", { id: CONTAINER });
    }
  }

  repoName() {
    const repo = this.repo ?? this.target()?.folder;
    if (!repo) return "Worktrees";
    return repo.replace(/[\\/]+$/, "").split(/[\\/]/).pop() || "Worktrees";
  }

  // The space whose checkout is this worktree: same machine, and the worktree path
  // is the space's folder or inside it.
  spaceFor(path, on) {
    const norm = path.replace(/\\/g, "/");
    const inside = (p, d) => p === d || p.startsWith(d + "/");
    return spaces().find((s) => {
      if ((s.machine ?? null) !== (on ?? null)) return false;
      const folder = repoFolder(s, panes())?.replace(/\\/g, "/");
      return folder ? inside(norm, folder) : false;
    });
  }

  open(co, on) {
    const match = this.spaceFor(co.path, on);
    if (match) run("space.select", { id: match.id });
    else run("space.new", { folder: co.path });
  }

  statusColor(letter, t) {
    return letter === "A" ? t.ansi2 : letter === "D" || letter === "U" ? t.ansi1 : t.blocked;
  }

  fileRow(file, t) {
    const parts = file.path.split("/");
    const name = parts.pop();
    return h_flex()
      .id(`wtf-${file.path.replace(/[^A-Za-z0-9]+/g, "-")}`)
      .flex_none()
      .pl(30)
      .pr(8)
      .py(4)
      .gap(7)
      .items_center()
      .text_size(11.5)
      .hover((s) => s.bg(t.hover))
      .child(div().w(12).flex_none().text_center().text_color(this.statusColor(file.letter, t)).child(file.letter))
      .child(
        h_flex()
          .flex_1()
          .min_w(0)
          .gap(6)
          .items_center()
          .child(div().max_w(150).flex_none().truncate().text_color(t.foreground).child(name))
          .when(parts.length > 0, (el) =>
            el.child(div().flex_1().min_w(0).truncate().text_size(10.5).text_color(t.dim).child(parts.join("/"))),
          ),
      )
      .child(
        h_flex()
          .flex_none()
          .gap(5)
          .text_size(10.5)
          .when(file.add > 0, (el) => el.child(div().text_color(t.ansi2).child(`+${file.add}`)))
          .when(file.del > 0, (el) => el.child(div().text_color(t.ansi1).child(`−${file.del}`))),
      );
  }

  // The right-hand button: select the matching space, or open this checkout as a new space.
  openButton(match, co, on, t) {
    if (match) {
      return div()
        .id("wt-open")
        .size(16)
        .flex_none()
        .flex()
        .items_center()
        .justify_center()
        .rounded(4)
        .cursor_pointer()
        .tooltip("Open in Herdr")
        .hover((s) => s.bg(t.raised))
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        .on_click((_e, cx) => {
          cx.stop_propagation();
          this.open(co, on);
        })
        .child(div().size(6).rounded(3).bg(t.accent));
    }
    return div()
      .id("wt-open")
      .size(16)
      .flex_none()
      .flex()
      .items_center()
      .justify_center()
      .rounded(4)
      .text_size(11)
      .text_color(t.dim)
      .cursor_pointer()
      .tooltip("Open as a new space")
      .hover((s) => s.bg(t.raised).text_color(t.foreground))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((_e, cx) => {
        cx.stop_propagation();
        this.open(co, on);
      })
      .child("+");
  }

  row(co, on, t) {
    const match = this.spaceFor(co.path, on);
    const short = co.path.replace(/[\\/]+$/, "").split(/[\\/]/).pop() || co.path;
    const open = !this.collapsed.has(co.path);
    const files = this.files.get(co.path);
    const wrap = v_flex().flex_none();
    wrap.child(
      h_flex()
        .id(`wt-${co.path.replace(/[^A-Za-z0-9]+/g, "-")}`)
        .px(8)
        .py(6)
        .gap(7)
        .items_center()
        .rounded(6)
        .cursor_pointer()
        .hover((s) => s.bg(t.hover))
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        .on_click((_e, cx) => this.toggle(co.path, cx))
        .child(div().size(12).flex_none().text_size(11).text_color(t.dim).child(open ? "▾" : "▸"))
        .child(svg(ICON).size(13).flex_none().text_color(t.muted))
        .child(
          v_flex()
            .flex_1()
            .min_w(0)
            .gap(1)
            .child(div().text_size(12.5).truncate().text_color(t.foreground).child(co.main ? this.repoName() : short))
            .when(Boolean(co.branch), (el) => el.child(div().text_size(11.5).truncate().text_color(t.dim).child(co.branch))),
        )
        .when(co.dirty > 0, (el) =>
          el.child(
            div()
              .flex_none()
              .px(5)
              .py(1)
              .rounded(4)
              .text_size(11)
              .text_color(t.foreground)
              .bg(t.raised)
              .tooltip(`${co.dirty} changed file${co.dirty === 1 ? "" : "s"}`)
              .child(String(co.dirty)),
          ),
        )
        .child(this.openButton(match, co, on, t)),
    );
    if (open) {
      const list = files ?? [];
      wrap.child(
        v_flex().flex_none().children(
          list.length
            ? list.map((f) => this.fileRow(f, t))
            : [div().pl(30).py(4).text_size(11.5).text_color(t.dim).child(files ? "No changes" : "Reading changes...")],
        ),
      );
    }
    return wrap;
  }

  render() {
    const t = theme();
    if (this.toggleView()) return this.renderToggle(t);
    const list = this.checkouts;
    const rows = list ? list.map((co) => this.row(co, this.target()?.space?.machine, t)) : [];
    return v_flex()
      .id("worktrees-panel-root")
      .size_full()
      .min_h(0)
      .bg(t.chrome)
      .text_size(12.5)
      .child(
        h_flex()
          .h(31)
          .pl(12)
          .pr(8)
          .items_center()
          .justify_between()
          .flex_none()
          .border_b(1)
          .border_color(t.border)
          .child(div().text_size(11.5).text_color(t.dim).child(this.repoName()))
          .child(div().text_size(11.5).text_color(t.dim).child(`${list?.length ?? 0} checkouts`)),
      )
      .child(
        v_flex()
          .flex_1()
          .min_h(0)
          .px(6)
          .py(6)
          .gap(2)
          .overflow_y_scrollbar()
          .children(
            rows.length
              ? rows
              : [
                  div()
                    .text_size(12)
                    .text_color(t.dim)
                    .p(10)
                    .child(this.error ? `Couldn't read git: ${this.error}` : this.loading ? "Reading worktrees..." : "Open a folder in a git repository to see its worktrees."),
                ],
          ),
      );
  }

  renderToggle(t) {
    const bar = h_flex()
      .id("worktrees-toggle-bar")
      .size_full()
      .pr(10)
      .items_center()
      .justify_end()
      .bg(t.chrome)
      .border_b(1)
      .border_color(t.border);
    if (!findNode(layout(), CHILD)) return bar;
    const on = this.panelActive();
    return bar.child(
      div()
        .id("worktrees-toggle")
        .size(26)
        .flex_none()
        .flex()
        .items_center()
        .justify_center()
        .rounded(6)
        .bg(on ? t.selected : t.chrome)
        .text_color(on ? t.foreground : t.dim)
        .cursor_pointer()
        .accessibility_label("Worktrees panel")
        .tooltip(on ? "Hide worktrees" : "Show worktrees")
        .hover((s) => s.bg(t.hover).text_color(t.foreground))
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        .on_click((_e, cx) => {
          cx.stop_propagation();
          this.togglePanel();
        })
        .child(svg(ICON).size(15).flex_none()),
    );
  }
}
