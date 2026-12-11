# Browser Round 2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Arc command-bar new tab, Arc empty space, customization, sidebar profile, first-run setup and performance work for the hyadeOS Browser.

**Architecture:** Saved preferences and two-colour spaces live in the tested state module; the Browser (`desktop/apps/browser/browser.js|css`) renders them; the new-tab page receives the space's tabs/favorites/prefs by `executeJavaScript` and asks to switch tabs by navigating to `https://hyadeos.invalid/switch?item=<id>`, which the desktop intercepts in `will-navigate`.

**Tech Stack:** Plain JS/CSS, Electron `<webview>`, localStorage, `node --test`.

**Spec:** `docs/superpowers/specs/2026-11-29-browser-round-2-design.md`

## Global Constraints

- `prefs` defaults: `{ glass: 60, compact: false, side: "left", homeClock: true, homeShortcuts: true, homeCredit: true, setupDone: false }`; glass clamped 0-100; side "left" | "right".
- Space `color2`: `#rrggbb` or null.
- Sleep after 20 minutes in the background, never while playing audio or in front.
- Switch hand-off host: `hyadeos.invalid` (reserved TLD, never resolves).
- All new strings via `hyadeOSI18n.t` with Italian in `it.json`; locale checker stays at 160 errors.

## Review Focus

1. Old saved data without `prefs`/`color2` → defaults, nothing lost (Task 1 test `old-save-gets-default-prefs`).
2. A forged switch URL with an unknown id → ignored, new tab stays (Task 4 check).
3. Sleeping the tab in front or one playing audio → never (Task 6: `browserSleepCandidates` excludes them).
4. Setup skipped halfway → `setupDone` true, nothing half-applied (Task 5).
5. Sidebar on the right + collapsed → peek from the right edge (Task 3).

---

### Task 1: State module — prefs and gradients
- Modify `system/desktop/assets/browser-sidebar-state.js`: `prefs` in default/load (clamped, typed), `cleanPrefs(raw) → Prefs`, `updatePrefs(state, changes)`; space `color2` (HEX or null) in `cleanSpace`/`makeSpace`, `updateSpace` accepts `color2` (null clears).
- Tests in `system/tests/browser-sidebar-state.test.js`: `default-prefs`, `old-save-gets-default-prefs`, `prefs-clamped-and-typed`, `space-gradient-color2`.

### Task 2: Optimized sidebar + saves
- `renderBrowserSidebar` reuses row elements keyed by item id (update title/icon/classes in place; create/remove only what changed; order fixed with `append` of existing nodes).
- `saveBrowserState` skips the write when the serialized state equals the last written string.

### Task 3: Customization + space themes
- ⋯ menu "Customize…" opens `#browserCustomize` panel: glass slider, compact switch, left/right, start page switches. Applied live through CSS variables/classes on `#popup2` (`--bs-glass-alpha`, `.bsb-compact`, `.bsb-right`).
- Spaces menu: "Gradient" second-colour swatches + custom + "None". Glass, pill and empty screen use `linear-gradient(color, color2)` when set.

### Task 4: Start pages
- `browser-home.html`: Arc palette (sections, filtering, keys), reads `window.__hyadeHome = { tabs, favorites, prefs, tint, tint2 }` + `hyadehome` event; clock/shortcuts/credit obey prefs.
- `browser.js`: `feedBrowserHome(tab)` on dom-ready and when tabs change. Switching: the page logs `hyade:switch:<id>` and the desktop listens on the webview's `console-message` (a `<webview>` `will-navigate` can't be cancelled in Electron 44); only from our new-tab page, only known ids → open it, close the new tab.
- `#browserEmpty`: Arc empty space (gradient, mark, name, New tab).

### Task 5: Profile + first-run setup
- Sidebar footer `#browserProfile` (avatar + name from `/api/users/me`, `/api/users/avatar/<id>`); menu: Account settings (`openPopup('popup1')` → you), Customize, Run setup again.
- `#browserSetup` overlay, 4 steps (welcome, engine, favorites, look), Skip/Back/Next/Done; sets `prefs.setupDone`.

### Task 6: Sleeping tabs
- Track `tab.lastActive`; every minute unload background tabs idle ≥ 20 min, not playing media (`mediaSessions.has('tab:'+id)`); row gets `.sleeping`; clicking reloads (existing `openBrowserItem`).

### Task 7: Strings + checks
- Italian strings; locale checker; `node --test`; preview run of each feature.
