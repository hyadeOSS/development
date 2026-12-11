# Sidebar Browser — design

Date: 2026-11-23 · Status: waiting for approval

## Intent

Rebuild the hyadeOS Browser (`popup2` in `system/desktop/com.hyadeos.desktop.html`) in the style of the
Arc browser: copy its look and its way of organizing tabs. The user likes both the look and the
organization, and asked for the design to be copied closely, with blurred (glass) sidebars.
Arc's name and logo are not used; the browser stays "Browser" inside hyadeOS.

## Goals

- **Layout like Arc.** A sidebar on the left with everything in it; the page in a rounded card on the right,
  inset a few pixels from the window edge, with only back / forward / reload above it.
- **Glass sidebar.** The window behind the card is frosted glass (the same blur every hyadeOS window already
  uses), tinted with the current space's color. The page card stays solid.
- **Favorites.** A grid of site icons (3 per row) at the top of the sidebar. Shared by every space, saved.
- **Spaces.** A pill at the top ("Work ▾") switches between spaces. Each space has its own name, color,
  pinned tabs and open tabs. Create, rename, recolor and delete spaces from that menu.
- **Pinned tabs.** Per space, above a divider; saved, and they come back after a restart.
- **Today's tabs.** Below the divider, then a "+ New Tab" row. Also saved and restored after a restart.
- **Nothing lost.** Everything the browser does today keeps working: history and suggestions, find in page,
  zoom, extensions, search engine choice, clear browsing data, keyboard shortcuts, the media/dynamic-island
  hookup, links from other apps opening in a new tab.

## Non-goals

- Arc's automatic archiving of old tabs, split view, Boosts, Easels, Little Arc, command bar redesign,
  syncing between devices, folders inside pinned tabs. (Each could come later.)
- A "classic" tabs-on-top layout. Approach A replaces it (see Approaches).
- Changes to how pages load, the browser's saved logins/cookies, or extensions.

## Anti-goals (failure even if it works)

- Saved favorites or pinned tabs loading every page at startup (slow boot, high memory). Saved tabs load
  only when clicked.
- One user seeing another user's favorites, spaces or tabs.
- Losing the user's open tabs or saved items because of a bad save file: unreadable data falls back to an
  empty browser, never a broken window.

## Constraints

- Pages are Electron `<webview>`s in the shell, in partition `persist:hyadeos-browser`, so the browser must
  stay inside the desktop shell, not become an iframe app.
- Settings are per account: storage keys go through `window.hyadeOSUserKey`.
- Power-saver and Lab performance mode already turn every blur off; the sidebar must still be readable then
  (solid tinted fallback).
- Text is English in code with `hyadeOSI18n.t(...)`; Italian goes in `locales/it.json`; the locale checker
  must not gain errors.

## Approaches

- **A. Replace the current layout — chosen.** One browser: new outer layout and tab list, the page engine
  underneath reused as is. Chosen because the user wants the browser to *be* this, and keeping two layouts
  doubles the work on every future browser change.
- B. Add it as a second, switchable layout next to the tabs-on-top one. Rejected: both layouts have to keep
  working forever.
- C. A separate app in its own frame. Rejected: pages would lose the shell's saved logins and extensions.

## Layout

```
┌──────────────────────┬──────────────────────────────────────────────┐
│ ● ● ●        ⇤       │ ┌──────────────────────────────────────────┐ │
│ [ example.com      ] │ │ ‹  ›  ⟳                    🧩 🧩   ⋯     │ │
│ [Work ▾]             │ │──────────────────────────────────────────│ │
│ ┌────┬────┬────┐     │ │                                          │ │
│ │ M  │ N  │ ◐  │     │ │                                          │ │
│ ├────┼────┼────┤     │ │                page                      │ │
│ │ 31 │ ♫  │ 🐙 │     │ │                                          │ │
│ └────┴────┴────┘     │ │                                          │ │
│ ▣ Vista Photo Studio │ │                                          │ │
│ ─────────────────    │ │                                          │ │
│ 💬 Event Photogr…    │ │                                          │ │
│ ＋ New Tab           │ │                                          │ │
│                      │ └──────────────────────────────────────────┘ │
└──────────────────────┴──────────────────────────────────────────────┘
  glass, tinted by space      solid rounded card, 8px inset
```

- **Sidebar (≈ 250px, resizable 200–360px by dragging its edge — my call).** Top row: the hyadeOS window
  buttons (minimize / maximize / close, same functions as every other window) and a collapse button.
  The empty space in the top row drags the window, like the current header does.
- **Address pill** under the top row shows the current site's domain; clicking it turns it into the full
  address field with the existing suggestions list dropping down under it (Arc keeps it here — my call,
  since the screenshot crops it).
- **Space pill** ("Work ▾") opens the spaces menu.
- **Favorites grid**, then **pinned tabs**, a divider (with a "Clear" button on hover that closes today's
  tabs, like Arc), **today's tabs**, and "+ New Tab".
- **Page card**: white-backed, 10px corners, a thin top bar with back / forward / reload on the left and
  extension buttons, zoom badge and a ⋯ menu on the right. The ⋯ menu holds what the current ⋮ menu has
  (find, zoom, extensions, search engine, clear data) minus themes, which spaces replace.
- **Collapsed sidebar** (button or Ctrl+Shift+B — my call): the card fills the window; moving the pointer to
  the left edge slides the sidebar in over the page until the pointer leaves.

## Look

- Copied closely from Arc: rounded rows (8px), the active tab as a raised light row, favorites as soft tiles
  with a centered icon, small muted section text, no borders except the card's shadow.
- **Light or dark glass — my call:** a "Light / Dark" switch in the ⋯ menu, **light by default** to match
  the screenshot. Light: white-tinted glass, dark text. Dark: the hyadeOS dark glass, light text.
- **Space color** tints the glass (about 25% over the blur) and the active-row highlight. 8 preset colors
  (the current theme swatches) plus a custom color.

## Behavior

- **Favorites.** Add: right-click a tab → "Add to Favorites", or drag a tab onto the grid. Remove: right-click
  → "Remove". Reorder by dragging. Clicking a favorite opens its page in a tab that belongs to the favorite
  (it doesn't show in today's list); the tile shows as selected. A favorite remembers its original address;
  right-click → "Go back to saved page".
- **Pinned tabs.** Right-click a today tab → "Pin"; right-click a pinned tab → "Unpin". Drag between the two
  sections to pin/unpin and to reorder. Closing a pinned tab (× or Ctrl+W) unloads it but keeps it in the
  list; right-click → "Remove" deletes it.
- **Today's tabs.** Work like tabs do now. Middle-click closes. New tabs go to the top of today's list
  (Arc order — my call).
- **Spaces.** Switching space swaps which pinned/today tabs show; tabs in other spaces stay loaded if they
  were loaded (switching back is instant). New space: name + color. Deleting a space closes its tabs after
  a confirm dialog (`mDialog.confirm`). There is always at least one space; the first one is "Personal".
- **Shortcuts.** Existing ones keep working; Ctrl+Tab / Ctrl+Shift+Tab cycle the current space's pinned +
  today tabs; Ctrl+1…9 open favorite 1…9 (my call); Ctrl+Shift+B toggles the sidebar.
- **Links from other apps** open as a new today tab in the current space.

## Saving

- One JSON value in `localStorage`, key `hyadeOSUserKey('browserSidebar')`:
  `{ version: 1, favorites: [{url, title, favicon}], spaces: [{id, name, color, pinned: [...], today: [...]}],
  currentSpace, sidebarWidth, collapsed, appearance }`.
- Saved when anything in it changes (debounced ~500ms) and on window close.
- Restored at the Browser's first open: tabs come back as rows only; a page loads when its row is clicked.
- The old `browserTheme` value seeds the first space's color, so returning users keep their color.
- Unreadable or missing data → one "Personal" space with no tabs.

## Left to the builder

- Exact sizes, spacing and animation timings within the look above.
- How the current tab code is split between "tab engine" (webview, events, errors, zoom) and the new
  sidebar rows; reuse `createBrowserTab`, `selectBrowserTab`, `closeBrowserTab`, `attachBrowserTabEvents`
  rather than rewriting them.
- Favicon caching for saved items (use the favicon URL the page reported; fall back to the globe icon).
- Italian translations for the new strings.

## Testing

- In the browser pane against a throwaway copy of `system/` (as done for the rebrand): layout, glass in
  light and dark, power-saver fallback, spaces/favorites/pinned add-remove-reorder, restart restores rows
  without loading pages, per-user separation, corrupt save data.
- Webview behavior (pages actually loading inside the card) needs the real Electron app; the user checks
  that part.
