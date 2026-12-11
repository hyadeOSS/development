# Sidebar Browser Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the hyadeOS Browser window (`popup2`) as an Arc-style glass sidebar browser with favorites, spaces, pinned and today's tabs, all saved per user.

**Architecture:** A pure, testable state module (`browser-sidebar-state.js`) owns favorites/spaces/items and their saving. The desktop shell keeps its existing tab engine (webviews, events, zoom, find, extensions); a live tab now points at a saved item (`tab.itemId`), and the sidebar is re-rendered from the state instead of per-tab buttons. Webviews are created only when a row is opened.

**Tech Stack:** Plain JS/CSS inside `system/desktop/com.hyadeos.desktop.html`, Electron `<webview>`, `localStorage`, Node's built-in test runner (`node --test`, Node 26).

**Spec:** `docs/superpowers/specs/2026-11-23-sidebar-browser-design.md`

## Global Constraints

- Storage key: `hyadeOSUserKey('browserSidebar')`, value `{ version: 1, favorites, spaces, currentSpace, sidebarWidth, collapsed, appearance }`.
- Sidebar width 200–360px, default 250. Card inset 8px, card radius 10px, row radius 8px.
- Appearance `'light'` (default) or `'dark'`. First space "Personal", color from old `browserTheme` if it was a hex color, else `#4263eb`.
- Saved items never create a webview until clicked. Save debounced 500ms and on window close.
- Every new user-visible string goes through `hyadeOSI18n.t("desktop.browser.<key>", "English")` with Italian in `locales/it.json`; `node tools/check-locales.js` stays at its current error count (160).
- Do not use Arc's name or logo.

## Review Focus

1. Corrupt or old-format saved data (bad JSON, missing fields, unknown version) → empty "Personal" space, never a broken window. (Task 1 test `load-recovers-from-garbage`.)
2. Deleting the current space or the last space → switch to another space; the last space can't be deleted. (Task 1 tests.)
3. Closing a pinned tab or favorite → page unloads, row stays; closing a today tab → row removed. (Task 3 manual check.)
4. Media "open" from the dynamic island for a tab in another space → switches to that space and shows the tab. (Task 3: `selectBrowserTab` switches space.)
5. Power-saver / Lab performance mode (blur off) → sidebar still readable on a solid tinted background. (Task 2 check.)

---

### Task 1: Saved-state module

**Files:**
- Create: `system/desktop/assets/browser-sidebar-state.js` (UMD: `window.BrowserSidebarState` and `module.exports`)
- Create: `system/tests/browser-sidebar-state.test.js`

**Interfaces — Produces:**
- `load(rawJson: string|null, legacyTheme: string|null) → State`
- `serialize(state) → string`
- `currentSpace(state) → Space`
- `addSpace(state, name, color) → Space` · `removeSpace(state, spaceId) → boolean` (false if last) · `updateSpace(state, spaceId, {name?, color?})`
- `addToday(state, spaceId, {url, title, favicon}) → Item` (inserted at index 0)
- `updateItem(state, itemId, {url?, title?, favicon?})`
- `removeItem(state, itemId) → Item|null`
- `findItem(state, itemId) → {item, section: 'favorites'|'pinned'|'today', space: Space|null}|null`
- `moveItem(state, itemId, {section, spaceId, index})` — moves between/within favorites, pinned, today; a favorite gets `savedUrl = url` when it becomes one; leaving favorites drops `savedUrl`.
- `clearToday(state, spaceId) → Item[]` (removed items)
- Item: `{ id: string, url, title, favicon, savedUrl? }`; Space: `{ id, name, color, pinned: Item[], today: Item[] }`.

- [ ] **Step 1: Write failing tests** — `default-state` (load(null,null) → one space "Personal", color `#4263eb`, appearance `'light'`, width 250), `legacy-theme-color` (load(null,'#e64980') → color `#e64980`; load(null,'accent') → `#4263eb`), `load-recovers-from-garbage` (`'{'`, `'[]'`, `'{"version":9}'`, spaces with no array → default state), `roundtrip` (serialize→load equal), `add-today-goes-first`, `move-to-favorites-sets-savedUrl`, `move-out-of-favorites-drops-savedUrl`, `remove-last-space-refused`, `remove-current-space-switches`, `clear-today`, `width-clamped` (load with 900 → 360, 10 → 200).
- [ ] **Step 2:** `node --test system/tests/` → FAIL (module missing).
- [ ] **Step 3:** Implement. Ids: `Date.now().toString(36) + random`. `load` validates every field and drops invalid items (non-http(s) url).
- [ ] **Step 4:** `node --test system/tests/` → all PASS.

### Task 2: Layout and glass styling

**Files:** Modify `system/desktop/com.hyadeos.desktop.html`: CSS block for `#popup2`/`.browser-*` (≈ lines 599–720) and the `#popup2` markup (≈ line 1635); add `<script src="/desktop/assets/browser-sidebar-state.js">` next to the other asset scripts.

- [ ] **Step 1:** New markup: `#popup2` holds `.bsb-sidebar` (contains `.popup-header` as the top row with `.window-actions` + collapse button, the address pill with `#browserUrlIcon`/`#browserUrl`/`#browserSuggest`, `#browserSpaceBtn`, `#browserFavs`, `#browserPinned`, `.bsb-divider` with `#browserClearToday`, `#browserToday`, `#browserNewTab` row, resize handle `.bsb-resize`) and `.bsb-card` (`.browser-toolbar` with back/forward/reload, `#browserExtAdd`, `#browserExtActions`, `#browserZoom`, ⋯ menu button, `#browserProgress`; then `#browserTabContent` with its existing children plus `#browserEmpty` empty state). Keep every existing id the code uses. Add popovers `#browserSpaceMenu` and `#browserRowMenu` (styled like `.browser-menu`).
- [ ] **Step 2:** CSS: `#popup2` background transparent-tinted (light: `color-mix(in srgb, var(--bs-tint) 22%, rgba(248,248,250,.62))`, dark: `color-mix(in srgb, var(--bs-tint) 24%, rgba(20,22,28,.6))`), text color per appearance via `#popup2.bsb-light/.bsb-dark`; `body.power-saver #popup2, body.lab-performance #popup2` use the same mixes at alpha .96. Remove the old tab-strip CSS. Add `isInteractiveHeaderTarget` selector `.bsb-icon-btn`.
- [ ] **Step 3:** Check in the preview: layout matches the spec sketch at 1048×600 and maximized; light/dark; power-saver.

### Task 3: Tabs on top of the saved state

**Files:** Modify the Browser section of `com.hyadeos.desktop.html` (≈ lines 5674–5930, 6330–6420, 4221) and `system/launcher.js` `browserShortcutFor`.

**Interfaces — Consumes:** Task 1 API. **Produces:** `browserState`, `saveBrowserState()`, `renderBrowserSidebar()`, `openBrowserItem(itemId)`, `switchBrowserSpace(spaceId)`; `createBrowserTab(url, itemId?)`.

- [ ] **Step 1:** `browserState = BrowserSidebarState.load(localStorage[key], localStorage.browserTheme)`; `saveBrowserState()` debounced 500ms; flush in `closeBrowserTabs`.
- [ ] **Step 2:** Replace `createBrowserTabButton`/`tab.button` with `renderBrowserSidebar()` (rows from state; live tab gives loading spinner/favicon; active row highlighted). `createBrowserTab(url, itemId)` creates a today item when `itemId` is missing. `updateBrowserTab` writes url/title/favicon to the item (favorites keep `savedUrl`).
- [ ] **Step 3:** `openBrowserItem(itemId)` selects its live tab or creates one with `item.url`. `closeBrowserTab`: today → remove item; pinned/favorite → unload only. No live tab in the space → show `#browserEmpty`. `ensureBrowserTabs` creates a new tab only when the current space has no items.
- [ ] **Step 4:** `selectBrowserTab` switches `currentSpace` when the tab's item is in another space. `switchBrowserSpace` hides the old view, opens the space's last-active item (runtime map) or shows the empty state.
- [ ] **Step 5:** Ctrl+Tab cycles pinned + today of the current space; add `toggle-sidebar` (Ctrl+Shift+B) and `favorite-1`…`favorite-9` (Ctrl+1…9) to `runBrowserShortcut`, the shell keydown handler and `browserShortcutFor` in `launcher.js`.
- [ ] **Step 6:** Check in the preview with a stub `<webview>`: create/close/pin/unpin, space switch, restart restores rows without creating webviews.

### Task 4: Menus, drag and drop, collapse, resize, translations

**Files:** Same Browser section; `system/desktop/assets/locales/it.json`.

- [ ] **Step 1:** Row context menu (`#browserRowMenu`): Pin/Unpin, Add to Favorites/Remove from Favorites, Go back to saved page (favorites), Copy link, Close/Remove. Space menu (`#browserSpaceMenu`): list with check, New space, Rename, Color swatches (old `BROWSER_THEMES` + custom), Delete (`mDialog.confirm`).
- [ ] **Step 2:** Drag and drop rows: onto favorites grid, pinned list, today list (reorder + move) via `moveItem`.
- [ ] **Step 3:** ⋯ menu: drop Theme section, add Light/Dark. Collapse button + left-edge peek; resize handle clamps 200–360; both saved.
- [ ] **Step 4:** Italian strings; `node tools/check-locales.js` → 160 errors.

### Task 5: Full check

- [ ] Throwaway copy of `system/` (no user data), `HYADEOS_PORT=3456`, open the desktop in the browser pane, run through the spec's Testing list; `node --test system/tests/`; `node --check` on changed JS.
