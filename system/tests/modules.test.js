// Run: node --test system/tests/
const test = require("node:test");
const assert = require("node:assert/strict");
const { validateManifest, resolveLoadOrder, CORE_ID, BASE_ID } = require("../lib/modules.js");

const mod = (id, extra = {}) => ({ id, name: id, author: "x", description: "", version: "1.0.0", requires: [], ...extra });

test("manifest-is-cleaned", () => {
  const m = validateManifest({ id: "dark-dock", name: " Dark dock ", author: "tiff", version: "1.2.0", main: "main.js", style: "css/dock.css", requires: ["other"], extra: 1 });
  assert.deepEqual(m, { id: "dark-dock", name: "Dark dock", author: "tiff", description: "", version: "1.2.0", main: "main.js", style: "css/dock.css", requires: ["other"] });
});

test("manifest-rejects-bad-ids-and-paths", () => {
  assert.throws(() => validateManifest({ id: "Bad Id", name: "x" }), /id/);
  assert.throws(() => validateManifest({ id: "ok", name: "x", main: "../server.js" }), /main/);
  assert.throws(() => validateManifest({ id: "ok", name: "x", main: "/abs.js" }), /main/);
  assert.throws(() => validateManifest({ id: "ok", name: "x", style: "a.js" }), /style/);
  assert.throws(() => validateManifest({ id: "ok" }), /name/);
  assert.throws(() => validateManifest(null), /manifest/);
});

test("core-always-loads-first-and-base-before-others", () => {
  const mods = [mod("theme"), mod(BASE_ID), mod(CORE_ID)];
  const r = resolveLoadOrder(mods, { [CORE_ID]: false, theme: true });
  assert.deepEqual(r.load, [CORE_ID, BASE_ID, "theme"]);
});

test("everything-else-needs-the-base-module", () => {
  const mods = [mod(CORE_ID), mod(BASE_ID), mod("theme"), mod("perf")];
  const r = resolveLoadOrder(mods, { [BASE_ID]: false, theme: true, perf: false });
  assert.deepEqual(r.load, [CORE_ID]);
  assert.match(r.blocked.theme, /Miscellaneous bugfixes/);
  assert.equal(r.blocked.perf, undefined); // switched off, not blocked
});

test("requirements-load-first-and-missing-ones-block", () => {
  const mods = [mod(CORE_ID), mod(BASE_ID), mod("b", { requires: ["a"] }), mod("a"), mod("c", { requires: ["ghost"] })];
  const r = resolveLoadOrder(mods, { a: true, b: true, c: true });
  assert.deepEqual(r.load, [CORE_ID, BASE_ID, "a", "b"]);
  assert.match(r.blocked.c, /ghost/);
});

test("disabled-requirement-blocks-and-cycles-block", () => {
  const mods = [mod(CORE_ID), mod(BASE_ID), mod("a", { requires: ["b"] }), mod("b", { requires: ["a"] }), mod("d", { requires: ["off"] }), mod("off")];
  const r = resolveLoadOrder(mods, { a: true, b: true, d: true, off: false });
  assert.deepEqual(r.load, [CORE_ID, BASE_ID]);
  assert.ok(r.blocked.a && r.blocked.b && r.blocked.d);
});
