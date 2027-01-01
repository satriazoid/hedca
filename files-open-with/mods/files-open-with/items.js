// The right-click menu, top to bottom. Edit this list to make it yours.
//
//   label  what the menu shows
//   icon   menu-<icon>.svg in this folder: square-pen, file-text, search, folder, files
//   app    a macOS app name: runs `open -a <app> <path>`; hidden when the app isn't installed
//   argv   or your own command: (path) => [program, ...args], run on this Mac without a shell
//   when   "file" or "dir" to show it for only one kind (default: both)
//   local  true: hidden for files on another machine (the command needs the file on this Mac).
//          App items are always local.
//
// More apps, for example:
//   { label: "Open in Zed", icon: "square-pen", app: "Zed" },
//   { label: "Open in Cursor", icon: "square-pen", app: "Cursor" },
//   { label: "Open in Xcode", icon: "square-pen", app: "Xcode", when: "file" },
//   { label: "Open with QuickMD", icon: "file-text", app: "QuickMD", when: "file" },
//   { label: "Open in Terminal", icon: "folder", app: "Terminal", when: "dir" },

import { exec, window } from "herdr";

export const ITEMS = [
  { label: "Open in Micro", icon: "square-pen", argv: p => ["micro", p], when: "file", local: true },
  { label: "New file here", icon: "file-text", action: "new-file", local: true },
  { label: "Move to Recycle Bin", icon: "files", action: "delete", local: true },
  { label: "Reveal in Explorer", icon: "folder", argv: p => ["explorer", `/select,${p}`], local: true, platforms: ["windows"] },
  { label: "Open in VS Code", icon: "square-pen", app: "Visual Studio Code" },
  { label: "Open in Preview", icon: "file-text", app: "Preview", when: "file" },
  { label: "Quick Look", icon: "search", argv: p => ["qlmanage", "-p", p], when: "file", local: true },
  { label: "Open with default app", icon: "file-text", argv: p => ["open", p], local: true },
  { label: "Reveal in Finder", icon: "folder", argv: p => ["open", "-R", p], local: true },
  { label: "Copy path", icon: "files", argv: p => window()?.platform === "windows"
    ? ["powershell", "-NoProfile", "-Command", `Set-Clipboard -Value '${p.replaceAll("'", "''")}'`]
    : ["sh", "-c", 'printf %s "$1" | pbcopy', "copy-path", p] },
];

export function argvOf(item, path) {
  return item.app ? ["open", "-a", item.app, path] : item.argv(path);
}

// Create an untitled file in a folder and print its path, without a shell of the caller's own.
export function newFileCmd(dir, platform) {
  if (platform === "windows") {
    const script = `& { param($d) $n = 1; $name = 'untitled.txt'; while (Test-Path -LiteralPath (Join-Path $d $name)) { $n++; $name = "untitled-$n.txt" }; $p = Join-Path $d $name; New-Item -ItemType File -Path $p | Out-Null; Write-Output $p } '${dir.replaceAll("'", "''")}'`;
    return ["powershell", "-NoProfile", "-NonInteractive", "-Command", script];
  }
  const script = 'n=1; name=untitled.txt; while [ -e "$1/$name" ]; do n=$((n+1)); name="untitled-$n.txt"; done; touch "$1/$name"; printf %s "$1/$name"';
  return ["sh", "-c", script, "new-file", dir];
}

// Send a file or folder to the recycle bin or trash, never a permanent delete.
export function deleteCmd(path, isDir, platform) {
  if (platform === "windows") {
    const script = `& { param($p, $d) Add-Type -AssemblyName Microsoft.VisualBasic; if ($d -eq '1') { [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteDirectory($p, 'OnlyErrorDialogs', 'SendToRecycleBin') } else { [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile($p, 'OnlyErrorDialogs', 'SendToRecycleBin') } } '${path.replaceAll("'", "''")}' '${isDir ? 1 : 0}'`;
    return ["powershell", "-NoProfile", "-NonInteractive", "-Command", script];
  }
  const script = 'Trash="$HOME/.Trash"; mkdir -p "$Trash"; dest="$Trash/$(basename "$1")"; if [ -e "$dest" ]; then dest="$dest.$(date +%s)"; fi; mv "$1" "$dest"';
  return ["sh", "-c", script, "delete", path];
}

// Popup height for n items: padding, the file name line, 31px rows.
export function menuHeight(n) {
  return 10 + 26 + n * 31 + 4;
}

// Which apps are installed, asked at most once a minute.
const APP_DIRS = ["/Applications", "/Applications/Utilities", "/System/Applications", "/System/Applications/Utilities", "~/Applications", "/Applications/Setapp"];
const FIND = `for a in "$@"; do
  for d in ${APP_DIRS.map(d => (d.startsWith("~") ? `"$HOME${d.slice(1)}"` : `"${d}"`)).join(" ")}; do
    if [ -d "$d/$a.app" ]; then echo "$a"; continue 2; fi
  done
  q="kMDItemContentType == 'com.apple.application-bundle' && kMDItemFSName == '$a.app'"
  [ -n "$(mdfind "$q" 2>/dev/null | head -n 1)" ] && echo "$a"
done; true`;
let installed = null, checked = 0;

async function installedApps() {
  if (installed && Date.now() - checked < 60000) return installed;
  const apps = [...new Set(ITEMS.filter(it => it.app).map(it => it.app))];
  const r = await exec("sh", ["-c", FIND, "find-apps", ...apps]).catch(() => null);
  installed = new Set((r?.stdout ?? "").split("\n").filter(Boolean));
  checked = Date.now();
  return installed;
}

// Indexes into ITEMS that apply to this target ({ path, dir, on }).
export async function available(target) {
  const apps = await installedApps();
  const platform = window()?.platform;
  return ITEMS.map((it, i) => [it, i])
    .filter(([it]) => !it.when || it.when === (target.dir ? "dir" : "file"))
    .filter(([it]) => !it.platforms || it.platforms.includes(platform))
    .filter(([it]) => !(target.on && (it.local || it.app)))
    .filter(([it]) => !it.app || apps.has(it.app))
    .map(([, i]) => i);
}
