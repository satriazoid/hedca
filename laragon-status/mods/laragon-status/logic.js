// The node script that asks the Laragon Controller extension for its services.
// The extension's compiled services.js does the work (detection, start, stop,
// status); this mod only repeats its answers as JSON lines.
export const SERVICE_ORDER = ["apache", "mysql", "postgres", "nginx", "redis", "memcached"];

export function statusScript(servicesPath, root) {
  const call = `require(${JSON.stringify(servicesPath)})`;
  const body =
    `(async () => { const s = ${call}; const st = await s.getStatus(${JSON.stringify(root)});` +
    ` const out = {}; for (const id of s.SERVICE_IDS) out[id] = { label: s.SERVICE_LABEL[id],` +
    ` state: st[id], installed: Boolean(s.launchFor(${JSON.stringify(root)}, id)) };` +
    ` console.log(JSON.stringify(out)); })()`;
  return `${body}.catch(e => { console.error(String(e && e.message || e)); process.exit(1); });`;
}

export function actionScript(servicesPath, root, action, id) {
  if (!["start", "stop", "restart"].includes(action)) throw new Error(`unknown action ${action}`);
  if (!SERVICE_ORDER.includes(id)) throw new Error(`unknown service ${id}`);
  const body =
    `(async () => { const s = require(${JSON.stringify(servicesPath)});` +
    ` await s.${action}(${JSON.stringify(root)}, ${JSON.stringify(id)}); console.log("ok"); })()`;
  return `${body}.catch(e => { console.error(String(e && e.message || e)); process.exit(1); });`;
}

// The services an installed stack actually has, in dashboard order.
export function parseStatus(stdout) {
  let parsed;
  try {
    parsed = JSON.parse(stdout);
  } catch {
    return [];
  }
  return SERVICE_ORDER.filter((id) => parsed?.[id]?.installed).map((id) => ({
    id,
    label: parsed[id].label ?? id,
    state: parsed[id].state ?? "unknown",
  }));
}

export function runningCount(services) {
  return services.filter((s) => s.state === "running").length;
}
