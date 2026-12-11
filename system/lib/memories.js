// Memories for Pictures and the Photos widget, made from when photos were taken:
//  - onThisDay: photos from this date (±3 days) in earlier years, one memory per year;
//  - trip: a run of photos across 2+ days (no gap over 36 hours) with at least 10 photos;
//  - day: a single day with at least 8 photos.
// photos: [{ key, taken (ms) }]. Returns [{ id, kind, start, end, yearsAgo?, cover, photos: [key] }],
// "on this day" first (most recent year first), then trips and days, newest first.
const DAY = 24 * 60 * 60 * 1000;
const NEAR_DAYS = 3, GAP = 36 * 60 * 60 * 1000, TRIP_MIN = 10, DAY_MIN = 8, KEEP = 60, MAX_MEMORIES = 12;

const dayOfYear = d => Math.round((Date.UTC(2001, d.getMonth(), d.getDate()) - Date.UTC(2001, 0, 1)) / DAY); // 2001: no leap day
const startOfDay = ms => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };

// An even sample, so a long trip is told from start to end.
function sample(list) {
  if (list.length <= KEEP) return list;
  return Array.from({ length: KEEP }, (_, i) => list[Math.floor(i * list.length / KEEP)]);
}

function memory(kind, list, extra = {}) {
  const keys = sample(list).map(p => p.key);
  return {
    id: `${kind}-${new Date(list[0].taken).toISOString().slice(0, 10)}${extra.yearsAgo ? "-" + extra.yearsAgo : ""}`,
    kind, start: list[0].taken, end: list[list.length - 1].taken,
    cover: keys[Math.floor(keys.length / 2)], photos: keys, ...extra
  };
}

function buildMemories(photos, now = Date.now()) {
  const sorted = (photos || []).filter(p => p && p.key && Number.isFinite(p.taken)).sort((a, b) => a.taken - b.taken);
  const today = new Date(now), todayDoy = dayOfYear(today);

  const byYear = new Map();
  for (const p of sorted) {
    const d = new Date(p.taken);
    if (d.getFullYear() >= today.getFullYear()) continue;
    const diff = Math.abs(dayOfYear(d) - todayDoy);
    if (Math.min(diff, 365 - diff) > NEAR_DAYS) continue;
    if (!byYear.has(d.getFullYear())) byYear.set(d.getFullYear(), []);
    byYear.get(d.getFullYear()).push(p);
  }
  const onThisDay = [...byYear].filter(([, list]) => list.length >= 2).sort((a, b) => b[0] - a[0])
    .map(([year, list]) => memory("onThisDay", list, { yearsAgo: today.getFullYear() - year }));

  const runs = [];
  let run = [];
  for (const p of sorted) {
    if (run.length && p.taken - run[run.length - 1].taken > GAP) { runs.push(run); run = []; }
    run.push(p);
  }
  if (run.length) runs.push(run);
  const events = [];
  for (const r of runs) {
    const days = Math.round((startOfDay(r[r.length - 1].taken) - startOfDay(r[0].taken)) / DAY) + 1;
    if (days >= 2 && r.length >= TRIP_MIN) events.push(memory("trip", r));
    else if (days === 1 && r.length >= DAY_MIN) events.push(memory("day", r));
    else if (days >= 2) {
      // A run with no trip in it may still hold one busy day.
      const perDay = new Map();
      r.forEach(p => { const k = startOfDay(p.taken); perDay.set(k, [...(perDay.get(k) || []), p]); });
      perDay.forEach(list => { if (list.length >= DAY_MIN) events.push(memory("day", list)); });
    }
  }
  events.sort((a, b) => b.start - a.start);
  return [...onThisDay, ...events].slice(0, MAX_MEMORIES);
}

module.exports = { buildMemories };
