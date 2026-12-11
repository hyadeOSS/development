// Run: node --test system/tests/
const test = require("node:test");
const assert = require("node:assert/strict");
const { canPublishApps } = require("../lib/store-access.js");

const acode = { appId: "acode", repoUrl: "https://github.com/hyadeOSS/acode.git" };

test("needs-developer-options-and-acode", () => {
  assert.equal(canPublishApps({ developer: true, installedApps: [acode] }), true);
});

test("off-without-either", () => {
  assert.equal(canPublishApps({ developer: true, installedApps: [] }), false);
  assert.equal(canPublishApps({ developer: false, installedApps: [acode] }), false);
  assert.equal(canPublishApps({ installedApps: [acode] }), false); // never switched on
  assert.equal(canPublishApps({ developer: "true", installedApps: [acode] }), false);
  assert.equal(canPublishApps({ developer: true }), false);
  assert.equal(canPublishApps(null), false);
});
