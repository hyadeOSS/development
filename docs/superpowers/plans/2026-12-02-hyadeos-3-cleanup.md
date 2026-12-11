# hyadeOS 3.0 mariowOS cleanup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the mariowOS names, links and files, and rename the current desktop to usrland (`com.hyadeos.usrland.html`).

**Architecture:** Mostly deletes, renames and path updates. A guard test (`tests/no-mariowos.test.js`) walks the shipped tree and fails on any "mariow" outside an allowlist, so the cleanup can't quietly regress.

**Tech Stack:** Node (express server, Electron launcher), plain HTML/JS desktop, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-02-hyadeos-3-cleanup-design.md`

## Global Constraints
- Kept: `mariowstech` (author), `https://mariowos-mail.mariowos.workers.dev`, `dsc.gg/mariowOS`.
- User data is not touched: `system/config.json` username/email, `system/desktop/home/**`, the `.git` dirs of nested app repos.
- New names: `hyadeOS*` / `HYADEOS_` / `hyadeos_*`; GitHub org `hyadeOSS`; site `hyadeoss.github.io`.
- The desktop is "usrland" (no "e"). File: `com.hyadeos.usrland.html`. Its display name in the terminal DE manager: `usrland`.
- No commits unless the user asks.

## Review Focus
- An existing install whose active-desktop setting or bookmarks still point to `/desktop/com.hyadeos.desktop.html` → it should still reach usrland. Serve a redirect route; covered in Task 2.
- The lockscreen/loginui "safe mode" links → they go to `/desktop/fallback/com.hyadeos.usrland.html`; covered in Task 2 by the guard grep for the old name.
- The terminal DE manager lists desktops by the `com.hyadeos.` prefix → usrland shows up by name, twm still listed.
- Acode trust after the org move: `hyadeOSS/acode` is trusted, and `mariowOS/acode` is now third-party (Task 4 tests).
- The store-catalog twm entry points to a remote file that must exist under the new name (flag it to the user; it can't be checked here).

---

### Task 1: Guard test + delete stale files

**Files:**
- Create: `system/tests/no-mariowos.test.js`
- Delete: `system/desktop/com.mariowos.desktop.html`, `system/desktop/com.mariowos.twm.html`, `system/desktop/fallback/com.mariowos.desktop.html`, `system/lockscreen/com.mariowos.lockscreen.html`, `system/loginui/com.mariowos.loginui.html`, `system/desktop/assets/mariowos-dialogs.js` (`hyadeos-dialogs.js` already exists), `system/desktop/apps/settings/assets/mariowify.png`, `system/mariowos.log`, `system/.rollback/`

- [ ] Test `no mariowOS names outside the allowlist`: walk `system/` and the repo-root text files (skip `node_modules`, `.git`, `desktop/home`, `desktop/apps/*/.git`, binary/vendor files, `*.log`). For each line matching `/mariow/i`, strip the allowed tokens (`mariowstech`, `mariowos-mail.mariowos.workers.dev`, `dsc.gg/mariowOS`) and, for `config.json`, the `username`/`email` lines. Assert that no offending lines are left; the failure message lists `file:line`. Also assert that no file name matches `/mariow/i`.
- [ ] Run `node --test tests/no-mariowos.test.js` from `system/`. Expect FAIL with the list.
- [ ] Delete the files above.

### Task 2: Desktop → usrland

**Files:** rename `system/desktop/com.hyadeos.desktop.html` → `com.hyadeos.usrland.html` and `system/desktop/fallback/com.hyadeos.desktop.html` → `fallback/com.hyadeos.usrland.html`. Update every `com.hyadeos.desktop` reference in: `server.js:724,1491`, `launcher.js:839`, `desktop/com.hyadeos.twm.html`, the usrland file itself, `lockscreen/com.hyadeos.lockscreen.html`, `loginui/com.hyadeos.loginui.html`, `apps/terminal/index.html` (default DE; label `"usrland"`), `apps/settings/assets/wallpaper.html`, `apps/browser/browser.{js,css}` comments, `tests/acode-debug-guard.test.js`. Update user-facing "hyadeOS Desktop" strings where they name this desktop.
- [ ] Add `GET /desktop/com.hyadeos.desktop.html` in server.js, registered before the static handler: a 302 to `/desktop/com.hyadeos.usrland.html` (same for the fallback path), for old bookmarks or saved settings.
- [ ] Verify: grep for `com.hyadeos.desktop` in `system/` finds only the redirect lines. `node --test tests/` passes except the guard.

### Task 3: Remove old-name migrations
- [ ] Delete the MARIOWOS_ env migration (`server.js:38-42`, `launcher.js:10-16`), the `mariowos-browser` partition move (`launcher.js` ~17-25) and the localStorage key migration (`desktop/assets/i18n.js:18-~30`). Leave the surrounding code working (run `node -e "require('./server.js')"`-free syntax check: `node --check server.js launcher.js desktop/assets/i18n.js`).

### Task 4: Links and data to hyadeOSS
- [ ] `lib/app-trust.js`: `TRUSTED_APP_REPOS = new Set(["hyadeoss/acode"])`. In `tests/app-trust.test.js`, change every `mariowOS` to `hyadeOSS` and add `assert.equal(isThirdPartyApp({ repoUrl: "https://github.com/mariowOS/acode.git" }), true)`.
- [ ] `config.json` acode `repoUrl` → `https://github.com/hyadeOSS/acode.git`. `store-catalog.json`: repo/icon URLs → `hyadeOSS`, the twm path → `.../desktops/twm/com.hyadeos.twm.html`, and "mariowOS" in descriptions → "hyadeOS".
- [ ] `desktop/notes-db.json` example note: `mariowos.github.io` → `hyadeoss.github.io`, "Build mariowOS" → "Build hyadeOS".
- [ ] `desktop/apps/acode/README.md` (nested repo): `mariowOS/acode` → `hyadeOSS/acode`. The "Have fun from mariow" sign-off stays (author).
- [ ] Run `node --test tests/app-trust.test.js` and expect PASS.

### Task 5: Docs, changelog, memory
- [ ] `changelog.md`: a 3.0 entry covering usrland, removed mariowOS leftovers, removed migrations (old pre-hyadeOS settings no longer carried over), and the hyadeOSS links.
- [ ] Older specs/plans are history and stay unchanged. The guard test doesn't scan `docs/`.
- [ ] Update memory `hyadeos-rebrand.md` with the new kept list and usrland.

### Task 6: Verify
- [ ] `node --test tests/` in `system/` passes, guard included.
- [ ] Boot the dev server (`.claude/launch.json`), log in, and confirm the page path is `/desktop/com.hyadeos.usrland.html`, there are no console errors, and the old path redirects.
