const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "../mods/pomodoro");
const source =
  fs.readFileSync(path.join(root, "logic.js"), "utf8").replace(/^export /gm, "") +
  "\nglobalThis.__api = { dayKey, recentDays, summarize, remainingMs, formatClock, appendSession };\n";
const ctx = {};
vm.createContext(ctx);
vm.runInContext(source, ctx);
const { dayKey, recentDays, summarize, remainingMs, formatClock, appendSession } = ctx.__api;

test("dayKey formats local calendar days", () => {
  assert.equal(dayKey(new Date(2027, 0, 5, 9, 30).getTime()), "2027-01-05");
});

test("summarize totals focus minutes today and buckets the last seven days", () => {
  const now = new Date(2027, 0, 8, 12, 0).getTime();
  const at = (day, minutes) => ({ start: day, end: day, minutes, cwd: "/work" });
  const sessions = [
    at(new Date(2027, 0, 8, 9).getTime(), 25),
    at(new Date(2027, 0, 8, 10).getTime(), 25),
    at(new Date(2027, 0, 6, 9).getTime(), 50),
    at(new Date(2026, 11, 1, 9).getTime(), 25),
  ];
  const s = summarize(sessions, now);
  assert.equal(s.todayMinutes, 50);
  assert.equal(s.todaySessions, 2);
  assert.equal(s.days.length, 7);
  assert.equal(s.days[0].day, "2027-01-02");
  const sixth = s.days.find((d) => d.day === "2027-01-06");
  assert.equal(sixth.minutes, 50);
  assert.equal(s.days.at(-1).minutes, 50);
});

test("remainingMs counts down, respects pause, and clamps at zero", () => {
  const start = 1000000;
  assert.equal(remainingMs({ mode: "focus", startedAt: start, durationMs: 1500000 }, start + 60000), 1440000);
  assert.equal(remainingMs({ mode: "focus", paused: true, remainingMs: 123000 }, start), 123000);
  assert.equal(remainingMs({ mode: "focus", startedAt: start, durationMs: 1000 }, start + 99999), 0);
  assert.equal(remainingMs({ mode: "idle" }, start), 0);
});

test("formatClock and appendSession cap", () => {
  assert.equal(formatClock(1500000), "25:00");
  assert.equal(formatClock(61000), "1:01");
  assert.equal(formatClock(0), "0:00");
  const list = appendSession([{ minutes: 1 }, { minutes: 2 }], { minutes: 3 }, 2);
  assert.equal(list.length, 2);
  assert.equal(list[1].minutes, 3);
  assert.equal(recentDays(new Date(2027, 0, 8).getTime()).join(","), "2027-01-02,2027-01-03,2027-01-04,2027-01-05,2027-01-06,2027-01-07,2027-01-08");
});
