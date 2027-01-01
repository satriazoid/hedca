// logic.js: the board's model, with no Herdr imports. A board is
// { columns: [{ id, title }], cards: [{ id, column, title, notes, labels, due, seq, agent, terminal }] }.

export function emptyBoard(columns) {
  return { columns: columns.map((title, i) => ({ id: `c${i}`, title })), cards: [] };
}

// Bring a stored board up to date: missing fields, cards whose column is gone moved to the first one.
export function normalize(board, columns) {
  if (!board || !Array.isArray(board.columns) || !board.columns.length) return emptyBoard(columns);
  const cols = board.columns.filter((c) => c && c.id && c.title);
  if (!cols.length) return emptyBoard(columns);
  const ids = new Set(cols.map((c) => c.id));
  const cards = (board.cards ?? []).filter((c) => c && c.id && c.title).map((c, i) => ({
    id: c.id, column: ids.has(c.column) ? c.column : cols[0].id, title: c.title,
    notes: c.notes ?? "", labels: Array.isArray(c.labels) ? c.labels.filter((l) => typeof l === "string" && l) : [],
    due: c.due ?? "", seq: Number.isFinite(c.seq) ? c.seq : i, agent: c.agent ?? "", terminal: c.terminal ?? "",
  }));
  return { columns: cols.map((c) => ({ id: c.id, title: String(c.title) })), cards };
}

export function nextId(prefix, items) {
  const used = new Set(items.map((x) => x.id));
  let n = items.length + 1;
  while (used.has(`${prefix}${n}`)) n++;
  return `${prefix}${n}`;
}

export function cardsIn(board, columnId) {
  return board.cards.filter((c) => c.column === columnId).sort((a, b) => a.seq - b.seq);
}

export function addCard(board, columnId, title) {
  const text = title.trim();
  if (!text) return null;
  const card = {
    id: nextId("k", board.cards), column: columnId, title: text, notes: "", labels: [], due: "",
    seq: board.cards.reduce((m, c) => Math.max(m, c.seq), -1) + 1, agent: "", terminal: "",
  };
  return { board: { ...board, cards: [...board.cards, card] }, card };
}

export function updateCard(board, id, patch) {
  return { ...board, cards: board.cards.map((c) => (c.id === id ? { ...c, ...patch } : c)) };
}

export function removeCard(board, id) {
  return { ...board, cards: board.cards.filter((c) => c.id !== id) };
}

// Move a card to a column, before card `beforeId` (or to the end when absent).
export function moveCard(board, id, columnId, beforeId = null) {
  const card = board.cards.find((c) => c.id === id);
  if (!card || !board.columns.some((c) => c.id === columnId)) return board;
  const rest = board.cards.filter((c) => c.id !== id && c.column === columnId).sort((a, b) => a.seq - b.seq);
  let seq;
  const at = rest.findIndex((c) => c.id === beforeId);
  if (at < 0) seq = rest.reduce((m, c) => Math.max(m, c.seq), -1) + 1;
  else seq = at === 0 ? rest[0].seq - 1 : (rest[at - 1].seq + rest[at].seq) / 2;
  return { ...board, cards: board.cards.map((c) => (c.id === id ? { ...c, column: columnId, seq } : c)) };
}

export function wipExceeded(count, limit) {
  return limit > 0 && count > limit;
}

// Cards shown for a search text: every word must appear in the title, notes or a label.
export function filterCards(cards, query) {
  const words = String(query ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return cards;
  return cards.filter((c) => {
    const hay = `${c.title} ${c.notes} ${c.labels.join(" ")}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

// "today", "tomorrow", "overdue", or the date itself for anything else.
export function dueLabel(due, today) {
  if (!due) return "";
  if (due === today) return "Today";
  if (due < today) return due;
  return due;
}

export function promptFor(card, columnTitle) {
  const parts = [card.title];
  if (card.notes) parts.push("", card.notes);
  return `Board card: ${parts.join("\n")}\nColumn: ${columnTitle}`;
}
