// Run: node --test system/tests/
const test = require("node:test");
const assert = require("node:assert/strict");
const { buildMemories } = require("../lib/memories.js");

const at = (y, m, d, h = 12) => new Date(y, m - 1, d, h).getTime();
const photo = (key, taken) => ({ key, taken });
const NOW = at(2026, 12, 2);

test("on-this-day-groups-past-years", () => {
  const photos = [
    photo("a", at(2024, 12, 1)), photo("b", at(2024, 12, 3)),   // 2 years ago, within 3 days
    photo("c", at(2025, 12, 2)), photo("d", at(2025, 12, 2, 18)), // last year
    photo("e", at(2025, 11, 20)),                                 // too far from today
    photo("f", at(2026, 12, 2))                                   // this year: not a memory
  ];
  const days = buildMemories(photos, NOW).filter(m => m.kind === "onThisDay");
  assert.deepEqual(days.map(m => [m.yearsAgo, m.photos]), [[1, ["c", "d"]], [2, ["a", "b"]]]);
});

test("a-single-photo-is-not-a-memory", () => {
  assert.deepEqual(buildMemories([photo("a", at(2025, 12, 2))], NOW), []);
});

test("busy-day-and-trip", () => {
  const day = Array.from({ length: 8 }, (_, i) => photo("d" + i, at(2026, 5, 10, 9 + i)));
  const trip = Array.from({ length: 12 }, (_, i) => photo("t" + i, at(2026, 8, 1 + Math.floor(i / 4), 10 + (i % 4))));
  const quiet = [photo("q1", at(2026, 3, 1)), photo("q2", at(2026, 3, 9))];
  const found = buildMemories([...day, ...trip, ...quiet], NOW);
  const t = found.find(m => m.kind === "trip"), d = found.find(m => m.kind === "day");
  assert.equal(t.photos.length, 12);
  assert.equal(new Date(t.start).getDate(), 1);
  assert.equal(new Date(t.end).getDate(), 3);
  assert.equal(d.photos.length, 8);
  assert.equal(found.indexOf(t) < found.indexOf(d), true); // newest first
  assert.equal(found.some(m => m.photos.includes("q1")), false);
});

test("covers-and-limits", () => {
  const many = Array.from({ length: 200 }, (_, i) => photo("p" + i, at(2026, 6, 1, 0) + i * 60000));
  const [m] = buildMemories(many, NOW);
  assert.equal(m.photos.length, 60);           // a memory keeps a sample, not everything
  assert.ok(m.photos.includes(m.cover));
  assert.equal(typeof m.id, "string");
});
