# hyadeOS 3.0 — mariowOS removal and usrland desktop

**Intent:** 3.0 starts with a clean break from the mariowOS name. Every mariowOS name, link and executable goes, except the few items listed under "Kept". The current desktop gets the name **usrland** (no "e").

## Approaches
- **Rename the current desktop to usrland (chosen).** Same desktop, new name and file. Cheap, and it doesn't hold up the cleanup.
- Brand-new usrland desktop built from scratch: rejected for now. It would be a separate project.
- Copy of the current desktop, redesigned over time: rejected. The user wants a rename.

## Decisions (user)
- Keep `mariowstech` as author/developer/copyright. Remove the other mariowOS items, apart from the temporary exceptions below.
- Temporary exceptions: the mail relay URL (`mariowos-mail.mariowos.workers.dev`) and `dsc.gg/mariowOS` stay until replacements exist.
- Code identifiers become `hyadeOS*` / `HYADEOS_` / `hyadeos_*`.
- Links move to `github.com/hyadeOSS/...` and `hyadeoss.github.io`.
- Delete `system/.rollback/`.
- Remove the old-name migration code (MARIOWOS_ env vars, mariowos* localStorage keys, the browser partition).

## Changes
- Delete the stale `com.mariowos.*.html` files (desktop, fallback desktop, twm, lockscreen, loginui) and the unused `mariowify.png`.
- `com.hyadeos.desktop.html` → `com.hyadeos.usrland.html` (the fallback desktop too). Update every path to it.
- `mariowos-dialogs.js` → `hyadeos-dialogs.js`, `mariowos.log` → `hyadeos.log`.
- Docs: README, a changelog entry, the legal spec mention of the old confirmation email.

## Builder's calls
- The window manager file `com.hyadeos.twm.html` keeps its name.
- The user's account email in config.json is user data, so it is not touched.

## Done when
A case-insensitive search for "mariow" (excluding node_modules, .git and nested app repos) finds only the kept items. The tests pass. The app boots to usrland.
