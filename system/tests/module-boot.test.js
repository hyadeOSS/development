// Run: node --test system/tests/
const test = require("node:test");
const assert = require("node:assert/strict");
const { recordBoot, STRIKES } = require("../lib/module-boot.js");

const start = (s, load) => recordBoot(s, { phase: "start", load });
const ok = (s, failed = []) => recordBoot(s, { phase: "ok", failed });

test("a-good-startup-clears-everything", () => {
  const s = {};
  start(s, ["chamomile", "misc-bugfixes", "theme"]);
  assert.equal(s.boot.pending, true);
  ok(s, ["theme"]);
  assert.equal(s.boot.pending, false);
  assert.equal(s.boot.crashes, 0);
  assert.deepEqual(s.boot.failed, ["theme"]);
  assert.equal(s.safeMode, undefined);
});

test("startups-that-never-finish-turn-on-safe-mode", () => {
  const s = {};
  assert.equal(start(s, ["chamomile", "misc-bugfixes", "theme"]).problem, false);
  assert.equal(start(s, ["chamomile", "misc-bugfixes", "theme"]).problem, false); // one broken startup: could be a refresh
  const r = start(s, ["chamomile", "misc-bugfixes", "theme"]); // the second broken one in a row
  assert.equal(STRIKES, 2);
  assert.equal(r.problem, true);
  assert.equal(s.safeMode, true);
  assert.deepEqual(s.problem.modules, ["theme"]);
  assert.equal(typeof s.problem.at, "number");
});

test("only-third-party-modules-count", () => {
  const s = {};
  start(s, ["chamomile", "misc-bugfixes"]);
  start(s, ["chamomile", "misc-bugfixes"]);
  const r = start(s, ["chamomile", "misc-bugfixes"]);
  assert.equal(r.problem, false);
  assert.equal(s.safeMode, undefined);
});

test("a-finished-startup-resets-the-count", () => {
  const s = {};
  start(s, ["chamomile", "misc-bugfixes", "theme"]);
  start(s, ["chamomile", "misc-bugfixes", "theme"]);   // one broken startup so far
  ok(s);
  assert.equal(start(s, ["chamomile", "misc-bugfixes", "theme"]).problem, false);
});

test("bad-input-is-ignored", () => {
  const s = {};
  recordBoot(s, { phase: "nope" });
  recordBoot(s, null);
  assert.deepEqual(s, {});
});
