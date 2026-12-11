// Run: node --test system/tests/
const test = require("node:test");
const assert = require("node:assert/strict");
const { isThirdPartyApp, moveAcodeToHyadeOSS } = require("../lib/app-trust.js");

test("pre-3.0-acode-link-is-rewritten-once", () => {
  const oldOrg = ["mar", "iowOS"].join("");
  const apps = [
    { appId: "acode", repoUrl: `https://github.com/${oldOrg}/acode.git` },
    { appId: "acode2", repoUrl: `https://github.com/${oldOrg}/acode` },
    { appId: "other", repoUrl: `https://github.com/${oldOrg}/other.git` },
    { appId: "evil", repoUrl: `https://github.com/${oldOrg}/acode/../../attacker/evil.git` }
  ];
  assert.equal(moveAcodeToHyadeOSS(apps), true);
  assert.equal(apps[0].repoUrl, "https://github.com/hyadeOSS/acode.git");
  assert.equal(apps[1].repoUrl, "https://github.com/hyadeOSS/acode.git");
  assert.equal(apps[2].repoUrl, `https://github.com/${oldOrg}/other.git`);
  assert.equal(isThirdPartyApp(apps[3]), true);
  assert.equal(moveAcodeToHyadeOSS(apps), false); // already done: nothing to save
  assert.equal(moveAcodeToHyadeOSS(undefined), false);
});

test("acode-repo-is-trusted", () => {
  assert.equal(isThirdPartyApp({ repoUrl: "https://github.com/hyadeOSS/acode.git" }), false);
  assert.equal(isThirdPartyApp({ repoUrl: "https://github.com/hyadeOSS/acode" }), false);
  assert.equal(isThirdPartyApp({ repoUrl: "https://raw.githubusercontent.com/hyadeOSS/acode/refs/heads/main/icon.png" }), false);
});

test("old-org-is-no-longer-trusted", () => {
  // hyadeOS 3.0: the pre-rebrand org is an ordinary third party now.
  const oldOrg = ["mar", "iowOS"].join("");
  assert.equal(isThirdPartyApp({ repoUrl: `https://github.com/${oldOrg}/acode.git` }), true);
  assert.equal(isThirdPartyApp({ repoUrl: `https://github.com/${oldOrg}/other.git` }), true);
});

test("trusted-owners-and-builtins", () => {
  assert.equal(isThirdPartyApp({ repoUrl: "https://github.com/hyadeOSS/x.git" }), false);
  assert.equal(isThirdPartyApp({ repoUrl: "https://github.com/mariowstech/y" }), false);
  assert.equal(isThirdPartyApp({}), false);
  assert.equal(isThirdPartyApp(null), false);
});

test("dot-segments-cannot-borrow-trust", () => {
  // Review I1: the real path of these is /attacker/evil.git.
  for (const url of [
    "https://github.com/hyadeOSS/acode/../../attacker/evil.git",
    "https://github.com/hyadeOSS/acode/%2e%2e/%2e%2e/attacker/evil.git",
    "https://github.com/hyadeOSS/x/../../attacker/evil.git",
    "https://github.com/hyadeOSS%2facode.git",
    "https://github.com/hyadeOSS\\acode.git"
  ]) assert.equal(isThirdPartyApp({ repoUrl: url }), true, url);
});

test("foreign-hosts-are-third-party", () => {
  assert.equal(isThirdPartyApp({ repoUrl: "https://evil.com/hyadeOSS/acode.git" }), true);
  assert.equal(isThirdPartyApp({ repoUrl: "https://github.com.evil.com/hyadeOSS/acode.git" }), true);
});
