// Run: node --test system/tests/
const test = require("node:test");
const assert = require("node:assert/strict");
const { cleanDeviceName, hostnameFor, DEFAULT_HOSTNAME } = require("../lib/device-name.js");

test("device-name-is-trimmed-and-collapsed", () => {
  assert.equal(cleanDeviceName("  Ada's   PC  "), "Ada's PC");
  assert.equal(cleanDeviceName("Studio\u0000\u0007 PC"), "Studio PC");
});

test("device-name-rejects-empty-long-and-non-strings", () => {
  assert.equal(cleanDeviceName(""), null);
  assert.equal(cleanDeviceName("   "), null);
  assert.equal(cleanDeviceName("x".repeat(41)), null);
  assert.equal(cleanDeviceName("x".repeat(40)), "x".repeat(40));
  assert.equal(cleanDeviceName(42), null);
  assert.equal(cleanDeviceName(null), null);
});

test("hostname-is-a-safe-slug", () => {
  assert.equal(hostnameFor("Ada's PC"), "adas-pc");
  assert.equal(hostnameFor("Café  Workstation #2"), "cafe-workstation-2");
  assert.equal(hostnameFor("<b>x</b>"), "b-x-b");
  assert.equal(hostnameFor("a".repeat(80)).length, 32);
});

test("hostname-falls-back-when-nothing-is-left", () => {
  assert.equal(DEFAULT_HOSTNAME, "hyadeos");
  assert.equal(hostnameFor(undefined), "hyadeos");
  assert.equal(hostnameFor("小米"), "hyadeos");
  assert.equal(hostnameFor("---"), "hyadeos");
});
