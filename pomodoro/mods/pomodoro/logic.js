// Pure Pomodoro bookkeeping: session records, today's totals, and the clock.
// A session is { start, end, minutes, cwd } in epoch milliseconds; the list
// lives in Herdr's shared storage, which is the database this mod syncs to.
export function dayKey(ts) {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// The last `days` calendar days ending today, oldest first.
export function recentDays(now, days = 7) {
  const out = [];
  for (let i = days - 1; i >= 0; i--) out.push(dayKey(now - i * 86400000));
  return out;
}

export function summarize(sessions, now) {
  const list = Array.isArray(sessions) ? sessions : [];
  const today = dayKey(now);
  let todayMinutes = 0;
  let todaySessions = 0;
  const byDay = new Map(recentDays(now).map((d) => [d, { day: d, minutes: 0, sessions: 0 }]));
  for (const s of list) {
    const minutes = Math.max(0, Number(s?.minutes) || 0);
    const day = dayKey(Number(s?.end) || Number(s?.start) || 0);
    if (day === today) {
      todayMinutes += minutes;
      todaySessions += 1;
    }
    const bucket = byDay.get(day);
    if (bucket) {
      bucket.minutes += minutes;
      bucket.sessions += 1;
    }
  }
  return { todayMinutes, todaySessions, days: [...byDay.values()] };
}

// Milliseconds left on a running timer started for durationMs at startedAt,
// or the stored remainder while paused.
export function remainingMs(state, now) {
  if (!state || state.mode === "idle") return 0;
  if (state.paused) return Math.max(0, state.remainingMs ?? 0);
  return Math.max(0, (state.startedAt ?? now) + (state.durationMs ?? 0) - now);
}

export function formatClock(ms) {
  const totalSeconds = Math.ceil(Math.max(0, ms) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function appendSession(sessions, session, cap = 500) {
  const list = Array.isArray(sessions) ? sessions.slice() : [];
  list.push(session);
  return list.slice(-cap);
}
