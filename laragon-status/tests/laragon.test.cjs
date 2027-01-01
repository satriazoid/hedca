const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "../mods/laragon-status");
const source = fs
  .readFileSync(path.join(root, "logic.js"), "utf8")
  .replace(/^export /gm, "") +
  "\nglobalThis.__api = { statusScript, actionScript, parseStatus, runningCount };\n";
const ctx = {};
vm.createContext(ctx);
vm.runInContext(source, ctx);
const { statusScript, actionScript, parseStatus, runningCount } = ctx.__api;

test("status script asks the extension for every service and prints JSON", () => {
  const script = statusScript("C:/ext/services.js", "C:/laragon");
  assert.match(script, /require\("C:\/ext\/services\.js"\)/);
  assert.match(script, /getStatus\("C:\/laragon"\)/);
  assert.match(script, /launchFor\("C:\/laragon", id\)/);
});

test("action script is limited to start, stop and restart of known services", () => {
  assert.match(actionScript("C:/ext/services.js", "C:/laragon", "restart", "mysql"), /s\.restart\("C:\/laragon", "mysql"\)/);
  assert.throws(() => actionScript("s.js", "C:/laragon", "drop", "mysql"), /unknown action/);
  assert.throws(() => actionScript("s.js", "C:/laragon", "start", "iis"), /unknown service/);
});

test("parseStatus keeps installed services in dashboard order", () => {
  const out = JSON.stringify({
    mysql: { label: "MySQL", state: "running", installed: true },
    apache: { label: "Apache", state: "stopped", installed: true },
    postgres: { label: "PostgreSQL", state: "stopped", installed: false },
    nginx: { label: "Nginx", state: "running", installed: true },
  });
  const services = parseStatus(out);
  assert.equal(services.map((s) => s.id).join(","), "apache,mysql,nginx");
  assert.equal(runningCount(services), 2);
  assert.equal(parseStatus("not json").length, 0);
});
