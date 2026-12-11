// Run: node --test system/tests/
// hyadeOS 3.0: no mariowOS names may ship, apart from the items kept on purpose.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const REPO = path.join(__dirname, "..", "..");
const SKIP_DIRS = new Set(["node_modules", ".git", "docs", ".superpowers", ".claude", "vendor"]);
const SKIP_PATHS = [path.join("system", "desktop", "home")]; // the user's own files
// Not shipped text: changelog.md is history (it says what was removed); config.json is this
// machine's settings (your account, installed apps); the store catalogs and the Tiles desktop are
// downloads from the hyadeOSS/store-catalog repo (overwritten by the Store), so they are fixed there.
const SKIP_FILES = new Set(["changelog.md", path.join("system", "config.json"),
  path.join("system", "store-catalog.json"), path.join("system", "store-catalog-insiders.json"),
  path.join("system", "desktop", "com.hyadeos.twm.html")]);
const TEXT_EXT = new Set([".js", ".json", ".html", ".css", ".md", ".txt", ".vbs", ".bat", ".sh", ".command", ".example", ".webmanifest", ""]);
// Kept on purpose (see docs/superpowers/specs/2026-12-02-hyadeos-3-cleanup-design.md).
const ALLOWED = [/mariowstech/gi, /mariowos-mail\.mariowos\.workers\.dev/gi, /dsc\.gg\/mariowOS/gi, /from mariow\b/gi,
  /mariowos\\\/acode/gi]; // the 3.0 ACode link rewrite in lib/app-trust.js

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(REPO, full);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || SKIP_PATHS.includes(rel)) continue;
      yield* walk(full);
    } else {
      yield rel;
    }
  }
}

const files = [...walk(REPO)];

test("no-file-names-use-the-old-name", () => {
  const bad = files.filter(f => /mariow/i.test(path.basename(f)) && !f.endsWith(".log"));
  assert.deepEqual(bad, []);
});

test("no-old-name-text-outside-the-allowlist", () => {
  const bad = [];
  for (const rel of files) {
    if (!TEXT_EXT.has(path.extname(rel)) || rel.endsWith(".log") || SKIP_FILES.has(rel) || rel === path.relative(REPO, __filename)) continue;
    const lines = fs.readFileSync(path.join(REPO, rel), "utf8").split("\n");
    lines.forEach((line, i) => {
      let rest = line;
      for (const re of ALLOWED) rest = rest.replace(re, "");
      if (/mariow/i.test(rest)) bad.push(`${rel}:${i + 1}`);
    });
  }
  assert.deepEqual(bad, []);
});
