# Browser, round 2 — design

Date: 2026-11-29 · Status: waiting for approval · Builds on `2026-11-23-sidebar-browser-design.md`

## Decided with the user

- Start page: **both** an Arc-style command bar for new tabs and an Arc-style calm screen when no tab is open.
- Account: **profile in the sidebar** (no cross-device sync).
- Customization: **sidebar look, space themes, start page content** (the new tab keeps the Bing photo).
- Optimize: **the Browser**.
- Favicons fixed already: fetched once by Electron in the Browser's session, saved as 32×32 PNG data URLs,
  kept across same-site navigation, `/favicon.ico` fallback.

## 1. New tab = Arc command bar (`desktop/browser-home.html`)

A floating palette like Arc's: large search field at the top; below it, grouped results that filter as you type:
**Search / Go to** (first row), **Open tabs** (switch to them), **Favorites**, **Shortcuts**. ↑/↓ + Enter, Esc clears.
Over the Bing photo (unchanged), styled like Arc's palette (bright glass card, larger rows, section labels).

The page runs in the Browser's own session and can't read the desktop's data, so:
- the desktop hands it the current space's open tabs and favorites (title, address, icon) and the start-page
  settings with `executeJavaScript` once it has loaded (like the tint today);
- picking an open tab navigates to `https://hyadeos.invalid/switch?item=<id>`; the desktop catches that in
  `will-navigate`, cancels it, switches to that tab and closes the new tab. (`.invalid` is reserved and never
  resolves, so nothing leaves the computer.)

## 2. No tab open = Arc empty space

`#browserEmpty` becomes a calm screen in the space's colours (its gradient when it has one), the hyadeOS mark,
"Nothing open in <space>", and two buttons: New tab (Ctrl+T) and the space's last closed pinned tab if any.

## 3. Customization (⋯ menu → "Customize")

A panel like the Extensions panel, saved in the Browser's state (`prefs`, validated by the state module):
- **Sidebar look**: glass strength (0–100, default 60), compact rows (on/off), sidebar on the left or right.
- **Space themes**: each space gets an optional second colour → a two-colour gradient on the glass, the space
  pill and the empty screen. Preset gradient pairs plus custom; set in the spaces menu too.
- **Start page content**: show the clock, show shortcuts, show the photo credit (each on/off).

## 4. Profile in the sidebar

Bottom of the sidebar: the hyadeOS account's picture and name (`/api/users/me`, `/api/users/avatar/<id>`).
Click → a small menu: Account settings (opens Settings → you), Customize browser, Run browser setup again.
Each hyadeOS account already has its own favorites, spaces and tabs.

## 5. First-run setup

The first time an account opens the Browser (`prefs.setupDone` false), an overlay walks through 4 short steps:
1. **Welcome**, greeting the account by name with its picture ("Hi, <name>").
2. **Search engine**: Google / DuckDuckGo / Bing.
3. **Favorites**: tick popular sites to start with (YouTube, Wikipedia, GitHub, Gmail, Maps, hyadeOS…), or skip.
4. **Look**: glass strength, compact rows, sidebar side, with a live preview; Done.
Skippable at any step; can be run again from the profile menu.

## 6. Optimization

- **Sleeping tabs**: a tab not in front for 20 minutes (and not playing audio) unloads its page; the row stays
  (slightly dimmed) and the page reloads when clicked. Favorites and pinned tabs included.
- **Faster sidebar**: rows are kept and updated in place by item id instead of rebuilding every row on every
  page event; only changed rows touch the DOM.
- **Fewer writes**: saving skips writes when nothing changed (serialized state compared).
- **Icons**: cached as above, no network on redraw.

## Testing

State module tests (prefs validation, gradients, setupDone, sleep timestamps). Preview: command bar filtering and
the switch-to-tab hand-off, empty screen, customize panel (live), profile menu, setup flow, row reuse (same DOM
nodes after an update), sleeping (with a shortened timer). Real Electron: favicons and the webview hand-off.
