// Run: node --test system/tests/
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { readSotaState } = require("../lib/sota-state.js");

const tmpFile = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), "hyadeos-sota-")), "sota-installed.json");
const latest = { desktop: "1.2.0", store: "1.2.0" };

test("missing-record-starts-from-the-latest-and-is-saved", () => {
  // Installs that never had the record (it is local state, not shipped with updates).
  const file = tmpFile();
  assert.deepEqual(readSotaState(file, latest), latest);
  assert.deepEqual(JSON.parse(fs.readFileSync(file, "utf8")), latest);
});

test("existing-record-wins", () => {
  const file = tmpFile();
  fs.writeFileSync(file, JSON.stringify({ desktop: "1.1.0", store: "1.1.0" }));
  assert.deepEqual(readSotaState(file, latest), { desktop: "1.1.0", store: "1.1.0" });
});

test("broken-record-still-throws", () => {
  const file = tmpFile();
  fs.writeFileSync(file, "{ not json");
  assert.throws(() => readSotaState(file, latest));
});
