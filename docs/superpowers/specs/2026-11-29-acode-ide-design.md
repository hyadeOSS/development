# Acode IDE: design

Date: 2026-11-29 · Status: draft, waiting on approval

## Intent

Turn Acode, hyadeOS's app for building hyadeOS apps, into a real IDE. It should have CLion's
structure and workflow, drawn in hyadeOS's own visual language: dark glass, soft motion, Arc and
HarmonyOS feel, no CLion look or branding. The user's words: "make it IDENTICAL (but use our own
UI language) to CLion but keep the project structure the same when creating one".

Success means you can open Acode, land on a home screen, open or create a project, and then
write, run, debug, fix errors in and commit the app without leaving the IDE.

## What exists today (findings)

- `system/desktop/apps/acode/` is a git clone of the store app `mariowOS/acode` (v1, one 877-line
  `index.html`). Projects live in the browser's `localStorage` (`mariowOS_fs`), not on disk.
- The shell side was already built for a newer Acode (v2) that is no longer on disk:
  - The Terminal's `acode` command (`apps/terminal/commands.js`, from about line 1477) loads
    `/desktop/apps/acode/pipeline.js` and expects `window.ACodePipeline` with `CHANNEL`,
    `TEMPLATES`, `createProject`, `listProjects`, `loadProject`, `check`, `build`,
    `openPreview`, `isPreviewOpen`, `locate`, `resourceLine`, `desktopWindow`, `appId` and
    `appTitle`.
  - The Terminal has an embedded mode (`apps/terminal/index.html?mode=acode&project=&cwd=`).
    In it, `build`, `run`, `check` and `install` are aliases for `acode …`, and it takes
    `acode-project` and `acode-run-command` messages and sends `acode-close-terminal` back.
  - `server.js` serves `/acode-preview/<project>/…` from `~/ACode`. It injects
    `acode-preview-reporter.js`, which posts runtime errors on the `acode-runtime`
    BroadcastChannel.
  - `~/ACode/UpPc` and `~/ACode/dist/UpPc.zip` exist, made by v2's "app" template
    (`index.html`, `style.css`, `app.js`).
- `config.json` lists Acode with `repoUrl: https://github.com/mariowOS/acode.git`.
  `TRUSTED_APP_OWNERS` in `server.js` is `hyadeoss` and `mariowstech`, so today Acode counts as a
  third-party app. It runs isolated on the apps origin and can't use the file API, the
  preview, the Terminal pipeline or the desktop.
- `system/` has git 2.56 available. The Electron bridge (`preload.js` → `hyadeOSElectron`)
  only accepts calls from the shell's top frame (`isTrustedRendererEvent`).

## Goals

1. **Startup splash**, then a **home screen**: recent projects, New project, Open project, and
   importing old v1 (`localStorage`) projects. Opening a project goes into the IDE.
2. **CLion-shaped IDE** in hyadeOS style:
   - left: the Project tool window (file tree);
   - centre: editor tabs with a breadcrumb;
   - top: a toolbar with a run/debug configuration picker, Run, Debug, Stop, Build and the Git
     branch;
   - bottom: tool windows for Terminal, Run, Debug, Problems and Git;
   - a status bar (branch, line/column, errors and warnings, language);
   - tool-window stripes on the edges to show and hide panels.
3. **New projects keep Acode's project structure exactly**: the same templates v2 had (blank,
   app, system) on disk at `~/ACode/<project>/`. "app" gives `index.html`, `style.css` and
   `app.js`, the way UpPc is set up.
4. **The IDE's Terminal tool window** is the real Terminal app in `?mode=acode`, so `build` and
   `run` work without a prefix. The desktop Terminal keeps needing `acode build` / `acode run`.
5. **Error recognition**:
   - Monaco's own JS and CSS diagnostics, plus `check` (HTML structure, broken local
     references), and build and runtime errors from the preview reporter;
   - everything goes into the Problems list and shows in the editor as squiggles and gutter
     markers;
   - clicking a problem jumps to it; the status bar shows the counts.
6. **Live debugging** of the app's JavaScript (the only code Acode builds): line breakpoints
   (including conditional ones), continue, pause, step over/into/out, the call stack, variables
   by scope (expandable), watches, a debug console that evaluates in the paused frame, and the
   current line highlighted in the editor.
8. **Navigation and settings (decided by the user: "the core four")**:
   - **Search Everywhere** (double Shift): files, symbols in open files, and actions. It has a
     Go to File view (Ctrl+Shift+N).
   - **Find in Files** (Ctrl+Shift+F): project-wide text or regex search, and a replace
     preview. Results show in a Find tool window.
   - **Settings dialog** (Ctrl+Alt+S): editor font and size, tab size, word wrap, minimap,
     keymap preset, and accent. Stored per viewer in localStorage `acode.settings`.
   - **Recent Files / Recent Locations** popup (Ctrl+E / Ctrl+Shift+E).
   - Monaco gives these for free: completion, in-file rename, find/replace and go to
     definition.
   - Out of scope: cross-file refactors and multiple IDE windows.
7. **Git**: status (changed files in the tree and the Git window), diff (Monaco diff editor),
   stage/unstage, commit, branches (list, create, switch), log, push/pull/fetch, and init for a
   project that isn't a repo.

## Non-goals

- Languages other than HTML, CSS and JS. CLion's C/C++ toolchain isn't ported; Acode builds web
  apps.
- Debugging outside the hyadeOS Electron app. Logged in from an ordinary browser, Run works and
  Debug is shown as unavailable.
- Merge-conflict resolution UI, rebase, stash UI, and hunk-level staging. Conflicts are shown as
  problems; the fix is made in the editor plus "stage".
- A Git credential UI. Push/pull use the host's git credential helper; failures are shown.

## Anti-goals

- Looking like CLion or JetBrains: no Darcula, no JetBrains icons, no names like "CLion".
- Breaking the Terminal's existing `acode` commands or the UpPc project.
- Freezing the shell. A paused debugger must only pause the app being debugged, never the
  desktop or the IDE.
- Running git outside `~/ACode/<project>`, or letting a project path escape it.

## Constraints

- **Where the code lives (decided by the user): Acode stays a store app.** The IDE is written into
  the `mariowOS/acode` clone (`system/desktop/apps/acode/`), which the user publishes. Running
  "get upgrade" before it's pushed would overwrite it, so don't run one.
- The hyadeOS repo needs these changes:
  - `mariowos` added to `TRUSTED_APP_OWNERS`;
  - server routes for Git;
  - an Electron debugger bridge in `preload.js` and `launcher.js`;
  - any Terminal fixes the new pipeline needs.
- Repo conventions:
  - every UI string goes through `hyadeOSI18n.t("acode.…", "English")` or `data-i18n`, with
    Italian in `desktop/assets/locales/it.json`;
  - `node tools/check-locales.js` stays at 160 errors;
  - `node --test tests/` passes.
- The shell CSS sets `outline:none` and `border:0` on everything (`!important`), so use
  box-shadow for lines and focus rings. Shell files are often CRLF.
- Monaco 0.36.1 comes from cdnjs, as today, and the CSP already allows it.
- Test in a throwaway copy of `system/`. Commit nothing unless asked.

## Approaches considered

**Where Acode lives**
1. Built into hyadeOS, in the main repo, like the Browser. This was rejected by the user.
2. **Store app in `mariowOS/acode`, trusted** (chosen by the user). It keeps its own release
   cycle.

**Live debugging**
1. **Electron's Chrome DevTools Protocol** (chosen by the user):
   - The preview runs in a `<webview>` in a shell-level popup, so it gets its own renderer
     process.
   - `launcher.js` attaches `webContents.debugger` to that webview and passes CDP commands
     and events (Debugger, Runtime) back and forth.
   - Gives real breakpoints, stepping, scopes and async stacks. Electron only.
2. Server-side instrumentation (acorn rewrites the JS, sync XHR pauses). This works in any
   browser but is slow and approximate. Rejected.

**Git**
1. **The system `git` CLI through server routes** (my call). git 2.56 is present, and it gives the
   real behaviour, including credentials.
2. isomorphic-git in the browser. It's a new dependency, has weak push auth, and the CLI is already
   there. Rejected.

## The design

### Files (Acode repo)

```
apps/acode/
  index.html        shell: splash, home, IDE layout, script/style tags
  acode.css         visual language (tokens, glass, motion)
  pipeline.js       window.ACodePipeline: projects on disk, templates, check, build, preview
  ide/
    app.js          boot, splash → home → IDE state machine, persistence
    home.js         welcome screen, recent projects, new/open/import dialogs
    project.js      Project tool window (tree, context menu, file ops, git colours)
    editor.js       Monaco, tabs, breadcrumb, diagnostics → markers, breakpoints gutter
    toolwindows.js  bottom/side panel framework (stripes, resize, show/hide, remember)
    runconfig.js    run/debug configurations + toolbar
    terminal.js     embeds apps/terminal/index.html?mode=acode
    problems.js     Problems window (aggregates sources, click to jump)
    run.js          Run window (preview lifecycle, runtime log from acode-runtime channel)
    debug.js        Debug window + CDP client via shell bridge
    git.js          Git window (changes, diff, commit, branches, log, push/pull)
  README.md, icon.png
```

The split follows the Browser app folder. No build step: plain scripts.

### Visual language

- Dark glass panels on a near-black base (the Terminal's acode mode uses `#0b0e15`), with an
  accent blue.
- Rounded 10–14px surfaces. Thin lines are drawn with box-shadow.
- Material Symbols icons, as the rest of the shell uses.
- Motion:
  - tool windows slide and fade in about 180ms;
  - tabs animate in;
  - the splash shows the Acode mark with a soft glow and a progress shimmer.
- Respects `prefers-reduced-motion`.

### Startup and home

- **Splash** (about 1s, or until Monaco and the pipeline are ready). It then crossfades to Home,
  or straight into the IDE if a project was requested (an `acode.open` localStorage key from
  `acode open`, the same contract as today).
- **Home** (left rail plus content):
  - recent projects (name, path, last opened, Git branch), with a search box;
  - New Project: a dialog with name and template (blank, app, system), using
    `ACodePipeline.createProject`;
  - Open: a picker of `~/ACode/*`;
  - Import v1 projects: shown only if `mariowOS_fs` exists; writes them to disk with the same
    files.
- **Recents**: stored in localStorage `acode.recent` (per-viewer convenience) and backed by the
  folder listing.

### Projects and pipeline

- `pipeline.js` rebuilds the v2 contract the Terminal already calls (the list above), on top of
  `/api/system/files*` under `/home/ACode`.
- `TEMPLATES.app` reproduces UpPc's files exactly: the welcome comment, `index.html`,
  `style.css` and `app.js`. `blank` is a single `index.html`, and `system` is an app that uses
  the system APIs. These two are reconstructed, see "Left to the builder".
- `build` runs `check`, then zips the project to `~/ACode/dist/<project>.zip` (JSZip, as today).

### Run configurations

- One configuration per HTML entry point in the project, defaulting to `index.html`. Each has a
  name, entry and query string, stored in `<project>/.acode/run.json`. The `.acode/` folder is
  excluded from build output.
- The toolbar: a configuration picker, Run (Ctrl+Enter / Shift+F10), Debug (Shift+F9), Stop
  (Ctrl+F2) and Build (Ctrl+F9).

### Terminal tool window

- An iframe of `/desktop/apps/terminal/index.html?mode=acode&project=<p>&cwd=/home/ACode/<p>`.
- Acode sends `acode-project` when the project changes and `acode-run-command` when a toolbar
  button wants the command shown in the terminal. It closes the panel on `acode-close-terminal`.
- No Terminal changes are expected beyond fixes that testing turns up.

### Error recognition

The Problems store has these sources, each with a severity, file, line, column, message and
origin:
- Monaco's JS/TS worker diagnostics (checkJs on) and CSS diagnostics, live as you type;
- `pipeline.check`: HTML structure and missing local `src`/`href`, on save and on build;
- runtime reports from `acode-runtime`, mapped with `pipeline.locate`;
- Git conflict markers.

How they show:
- Monaco markers give the squiggles and the overview ruler.
- Gutter glyphs show errors and warnings.
- The Problems window groups problems by file, and clicking one opens and reveals the line.
- The status bar shows the counts, and so does a badge on the Problems stripe.
- Runtime errors are cleared on the next run.

### Live debugging (Electron)

**Preview host**
- Run and Debug open a shell-level popup, created in the desktop document as the v1 preview
  was. The popup holds a `<webview>` pointing to `/acode-preview/<project>/<entry>`.
- In a non-Electron session, Run uses an `<iframe>` instead, and Debug is disabled with a
  tooltip.

**Bridge** (hyadeOS repo)
- In `preload.js`, `hyadeOSElectron.acodeDebug`:
  - `attach(webContentsId)`
  - `send(webContentsId, method, params)`
  - `detach(webContentsId)`
  - `onEvent(callback)`
- In `launcher.js`, `ipcMain.handle('hyadeos:acode-debug-*')`:
  - every call needs `isTrustedRendererEvent`;
  - `webContents.fromId(id)` must be a `webview` whose URL path starts with `/acode-preview/`
    on the server's own origin;
  - only methods in the `Debugger.*` and `Runtime.*` domains are allowed (and `Page.reload`);
  - events come back with `mainWindow.webContents.send('acode:debug-event', …)`;
  - it detaches when the webview is destroyed.
- Acode is a same-origin iframe, so it reaches the bridge through
  `window.parent.hyadeOSElectron`. The call then comes from the shell's main frame and passes
  the check.

**Acode side** (`debug.js`)
- On Debug: attach, `Debugger.enable`, `Runtime.enable`, and set breakpoints with
  `Debugger.setBreakpointByUrl` (preview URL plus line, plus a condition).
- Then reload the webview so breakpoints on startup code hit.
- On `Debugger.paused`:
  - show the call frames (mapped to project files with `locate`);
  - load scopes with `Runtime.getProperties`, expanding lazily;
  - re-evaluate watches with `Debugger.evaluateOnCallFrame`;
  - highlight the line, and open the file if needed.
- Step, continue and pause commands go to CDP.
- Breakpoints persist per project in `.acode/breakpoints.json`.
- Only the webview's renderer pauses. The shell and the IDE stay live.

### Git

Server routes are added to `server.js`, under `/api/acode/git/*`:
- They need a session, and only work on `/home/ACode/<project>`, resolved with
  `resolveVirtualPath` and refused if read-only or outside it.
- They run `execFile('git', args, { cwd })` with a fixed list of subcommands and validated
  arguments. Ref names are checked with `git check-ref-format`. Nothing goes through a shell.
- Endpoints:
  - `status` (porcelain v2, branch info)
  - `diff` (a file's HEAD content plus working content, for Monaco's diff editor)
  - `stage`, `unstage`
  - `commit` (message, which needs an author from git config or else a clear error)
  - `branches`, `checkout`, `branch-create`
  - `log` (paged)
  - `fetch`, `pull` (ff-only), `push` (current branch to upstream, or `-u origin <branch>`)
  - `init`

On the Acode side:
- The Git window has Changes (staged and unstaged lists, a commit box, and amend off), Log and
  Branches.
- The toolbar shows a branch widget.
- The tree is coloured by status: modified, new, ignored.
- Status refreshes on save, focus and after commands.
- Long operations (push/pull) show progress and print their output in the Run window.

### i18n

- All Acode strings are `acode.*` keys with Italian in `it.json`.
- Acode loads `/desktop/assets/i18n-data.js` and `/desktop/assets/i18n.js`, like the Terminal.
- Server error messages are returned as stable codes, and Acode translates them.

### Testing

- `node --test tests/` covers:
  - the Git route guards (path escape, unknown subcommand, bad ref);
  - the trusted-owner change;
  - the debug bridge's URL and method allowlist, as a pure function.
- Manual check in a scratch copy, in the preview browser:
  - splash → home → new project → IDE → edit → Problems;
  - Terminal `build`/`run`, and desktop Terminal `acode build`;
  - the Git flow.
- The Electron debugger can't run in the preview browser, so it's covered by the
  bridge-validation tests, and the user tries it in the real app.

## Calls made after the builder check (mine, check them)

- **Trust only the repo, not the owner.**
  - The allowlist names the repo `mariowOS/acode`, not the whole `mariowos` owner.
  - Reason: other repos under that owner shouldn't get same-origin shell access.
  - The trusted-owner tests become trusted-repo tests.
- **Git safety:**
  - Every git call runs with hooks and host-side execution turned off:
    `-c core.hooksPath=<empty dir> -c core.fsmonitor=false -c core.sshCommand=ssh -c protocol.ext.allow=never`.
  - Reason: `.git/` is writable through the file API, and running git on it shouldn't run code
    on the host.
  - fetch, pull and push are allowed for admin/owner accounts only, because they use the
    host's credentials. Standard accounts get the local Git features.
- **Older hyadeOS:**
  - At boot, Acode checks that it runs on the shell origin and that `/api/acode/git/status`
    exists.
  - If not, the splash ends on a clear "this Acode needs a newer hyadeOS" screen rather than a
    half-working IDE.
  - If only the debug bridge is missing (not Electron, or an older launcher), Debug is disabled
    with a tooltip.
- **v1 import dropped.**
  - v1's `localStorage` lives on the isolated apps origin, which the trusted Acode can't read.
  - UpPc and every v2 project are already on disk, so nothing current is lost.
  - It can come back later as a small bridge page if wanted.
- **Debug webview:** it's exempted from the launcher's browser shortcut and mouse-navigation
  injection.

## Left to the builder

- The exact `blank` and `system` template contents. v2's sources are gone, so they're rebuilt
  in the spirit of `app`. `app` must match UpPc exactly.
- The breakpoint-to-URL mapping details and the scope-tree rendering.
- Keyboard shortcuts beyond the ones listed (CLion-like where they don't clash with the shell).
- Panel sizes and the animation details within the visual language.
