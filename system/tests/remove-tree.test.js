// Run: node --test system/tests/
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { removeTree } = require("../lib/remove-tree.js");

function makeTree() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "hyadeos-rmtest-"));
  fs.mkdirSync(path.join(root, ".git", "objects", "pack"), { recursive: true });
  const pack = path.join(root, ".git", "objects", "pack", "pack-1.pack");
  fs.writeFileSync(pack, "x");
  fs.chmodSync(pack, 0o444); // git keeps pack files read-only
  return { root, pack };
}

test("removes-a-tree-with-read-only-files", () => {
  const { root } = makeTree();
  removeTree(root);
  assert.equal(fs.existsSync(root), false);
});

test("clears-read-only-and-retries-when-rm-refuses", () => {
  // Some Node versions on Windows refuse read-only files with EPERM: simulate that rm.
  const { root, pack } = makeTree();
  let calls = 0;
  const strictRm = (target, options) => {
    calls++;
    if (!(fs.statSync(pack).mode & 0o200)) throw Object.assign(new Error("Permission denied"), { code: "EPERM" });
    fs.rmSync(target, options);
  };
  removeTree(root, { rm: strictRm });
  assert.equal(calls, 2);
  assert.equal(fs.existsSync(root), false);
});

test("missing-folder-is-fine", () => {
  removeTree(path.join(os.tmpdir(), "hyadeos-rmtest-does-not-exist"));
});

test("other-errors-still-throw", () => {
  const boom = () => { throw Object.assign(new Error("disk on fire"), { code: "EIO" }); };
  assert.throws(() => removeTree(os.tmpdir(), { rm: boom }), /disk on fire/);
});
