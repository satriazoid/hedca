const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "../mods/board");
const source =
  fs.readFileSync(path.join(root, "logic.js"), "utf8").replace(/^export /gm, "") +
  "\nglobalThis.__api = { emptyBoard, normalize, nextId, cardsIn, addCard, updateCard, removeCard, moveCard, wipExceeded, filterCards, dueLabel, promptFor };\n";
const ctx = {};
vm.createContext(ctx);
vm.runInContext(source, ctx);
const api = ctx.__api;
const plain = (v) => JSON.parse(JSON.stringify(v));

test("emptyBoard makes a column per title", () => {
  assert.deepEqual(plain(api.emptyBoard(["Todo", "Done"])), { columns: [{ id: "c0", title: "Todo" }, { id: "c1", title: "Done" }], cards: [] });
});

test("normalize fills missing card fields and rescues cards from dropped columns", () => {
  const board = api.normalize({ columns: [{ id: "c0", title: "Todo" }, { id: "c1", title: "Done" }, { title: "bad" }],
    cards: [{ id: "k1", column: "gone", title: "One" }, { id: "k2", column: "c1", title: "Two", labels: ["x", 3, ""], seq: 4 }, null, { id: "k3" }] }, ["Todo"]);
  assert.equal(board.columns.length, 2);
  assert.equal(board.cards.length, 2);
  assert.deepEqual(plain(board.cards[0]), { id: "k1", column: "c0", title: "One", notes: "", labels: [], due: "", seq: 0, agent: "", terminal: "" });
  assert.equal(board.cards[1].seq, 4);
  assert.deepEqual(plain(board.cards[1].labels), ["x"]);
  assert.deepEqual(plain(api.normalize(null, ["Todo", "Done"])), plain(api.emptyBoard(["Todo", "Done"])));
  assert.deepEqual(plain(api.normalize({ columns: [], cards: [] }, ["Todo"])), plain(api.emptyBoard(["Todo"])));
  assert.deepEqual(plain(api.normalize({ columns: [{ id: "c0", title: "Only" }], cards: [] }, ["X"])), { columns: [{ id: "c0", title: "Only" }], cards: [] });
});

test("nextId skips ids already in use", () => {
  assert.equal(api.nextId("k", []), "k1");
  assert.equal(api.nextId("k", [{ id: "k1" }, { id: "k2" }]), "k3");
  assert.equal(api.nextId("k", [{ id: "k1" }]), "k2");
});

test("addCard trims, rejects blank titles, and returns the new board and card", () => {
  const b = api.emptyBoard(["Todo", "Done"]);
  assert.equal(api.addCard(b, "c0", "   "), null);
  const r = api.addCard(b, "c0", "  First  ");
  assert.equal(r.card.title, "First");
  assert.equal(r.card.id, "k1");
  assert.equal(r.card.seq, 0);
  assert.equal(r.board.cards.length, 1);
  assert.equal(b.cards.length, 0);
  const r2 = api.addCard(r.board, "c1", "Second");
  assert.equal(r2.card.id, "k2");
  assert.equal(r2.card.seq, 1);
  assert.equal(r2.card.labels.length, 0);
});

test("updateCard and removeCard leave the input board alone", () => {
  let b = api.addCard(api.emptyBoard(["Todo"]), "c0", "A").board;
  b = api.updateCard(b, "k1", { notes: "hello", labels: ["ui"] });
  assert.equal(b.cards[0].notes, "hello");
  assert.deepEqual(plain(b.cards[0].labels), ["ui"]);
  assert.equal(api.updateCard(b, "nope", { notes: "x" }).cards[0].notes, "hello");
  const gone = api.removeCard(b, "k1");
  assert.equal(gone.cards.length, 0);
  assert.equal(b.cards.length, 1);
});

test("cardsIn sorts by seq", () => {
  const b = { columns: [{ id: "c0", title: "Todo" }], cards: [
    { id: "k1", column: "c0", title: "b", notes: "", labels: [], due: "", seq: 5, agent: "", terminal: "" },
    { id: "k2", column: "c0", title: "a", notes: "", labels: [], due: "", seq: 1, agent: "", terminal: "" },
    { id: "k3", column: "c1", title: "c", notes: "", labels: [], due: "", seq: 0, agent: "", terminal: "" },
  ] };
  assert.deepEqual(plain(api.cardsIn(b, "c0").map((c) => c.id)), ["k2", "k1"]);
});

test("moveCard places a card at the top, middle and end", () => {
  let b = api.emptyBoard(["Todo", "Done"]);
  for (const t of ["A", "B", "C"]) b = api.addCard(b, "c0", t).board;
  b = api.moveCard(b, "k3", "c1");
  assert.equal(b.cards.find((c) => c.id === "k3").column, "c1");
  b = api.moveCard(b, "k1", "c1", "k3");
  assert.equal(b.cards.find((c) => c.id === "k1").seq, b.cards.find((c) => c.id === "k3").seq - 1);
  assert.deepEqual(plain(api.cardsIn(b, "c1").map((c) => c.id)), ["k1", "k3"]);
  b = api.moveCard(b, "k2", "c1", "k3");
  const seqs = api.cardsIn(b, "c1").map((c) => c.id);
  assert.deepEqual(plain(seqs), ["k1", "k2", "k3"]);
  b = api.moveCard(b, "k1", "c1", null);
  assert.deepEqual(plain(api.cardsIn(b, "c1").map((c) => c.id)), ["k2", "k3", "k1"]);
  assert.equal(api.moveCard(b, "nope", "c1"), b);
  assert.equal(api.moveCard(b, "k1", "ghost"), b);
});

test("wipExceeded only trips above a positive limit", () => {
  assert.equal(api.wipExceeded(5, 0), false);
  assert.equal(api.wipExceeded(3, 3), false);
  assert.equal(api.wipExceeded(4, 3), true);
});

test("filterCards needs every word in title, notes or labels", () => {
  const cards = [
    { id: "k1", title: "Fix login", notes: "OAuth redirect", labels: ["bug"] },
    { id: "k2", title: "Add hover", notes: "", labels: ["ui", "polish"] },
  ];
  assert.equal(api.filterCards(cards, "").length, 2);
  assert.deepEqual(plain(api.filterCards(cards, "oauth").map((c) => c.id)), ["k1"]);
  assert.deepEqual(plain(api.filterCards(cards, "polish UI").map((c) => c.id)), ["k2"]);
  assert.deepEqual(plain(api.filterCards(cards, "fix polish")), []);
});

test("dueLabel and promptFor", () => {
  assert.equal(api.dueLabel("", "2027-01-01"), "");
  assert.equal(api.dueLabel("2027-01-01", "2027-01-01"), "Today");
  assert.equal(api.dueLabel("2026-12-30", "2027-01-01"), "2026-12-30");
  assert.equal(api.dueLabel("2027-01-05", "2027-01-01"), "2027-01-05");
  assert.equal(api.promptFor({ title: "Fix login", notes: "" }, "Todo"), "Board card: Fix login\nColumn: Todo");
  assert.equal(api.promptFor({ title: "Fix login", notes: "Details" }, "In progress"), "Board card: Fix login\n\nDetails\nColumn: In progress");
});

test("DEFAULT_SETTINGS in main.js matches the schema defaults", () => {
  const main = fs.readFileSync(path.join(root, "main.js"), "utf8");
  const at = main.indexOf("const DEFAULT_SETTINGS = {");
  assert.ok(at >= 0);
  const end = main.indexOf("};", at);
  const defaults = Function(`return (${main.slice(main.indexOf("{", at), end + 1)})`)();
  const schema = JSON.parse(fs.readFileSync(path.join(root, "mod.schema.json"), "utf8"));
  const propsDefaults = Object.fromEntries(Object.entries(schema.properties.settings.properties).map(([k, v]) => [k, v.default]));
  assert.deepEqual(plain(defaults), propsDefaults);
});
