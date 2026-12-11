# Window Motion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Wobbly window dragging, a magic-lamp minimize/restore, and softer close/maximize springs for the hyadeOS desktop.

**Architecture:** Pure motion math (lamp mesh, spring grid, smooth surface) in a UMD module tested with `node --test`. A renderer module captures the window through a new Electron bridge call, draws the picture on a WebGL mesh in one full-screen canvas, and exposes `minimize / restore / drag*` hooks the desktop calls.

**Tech Stack:** Plain JS, WebGL 1, Electron `webContents.capturePage`, `createImageBitmap`, Node test runner.

**Spec:** `docs/superpowers/specs/2026-11-25-window-motion-design.md`

## Global Constraints

- Effects only when `deskMotionOn(popup)` is true and `window.hyadeOSElectron?.captureRect` and WebGL exist; otherwise today's motion.
- Capture: JPEG quality 92, rect clamped to the window, answered only for `isTrustedRendererEvent`. Give up after 250 ms.
- Lamp: ~620 ms; fade only in the last 15%. Drag mesh 24×24 from a 4×4 control grid. Settle when all points < 0.3 px off and slow.
- Close: spring to scale 0.94 + fade, ~300 ms. Maximize: `TV_EASE`, 420 ms.
- The live window is hidden only with `visibility: hidden` and always restored (finally-blocks / settle callback).

## Review Focus

1. Capture fails / slow → effect skipped, window behaves as today (Task 4: `withTimeout` returns null → caller falls back).
2. Minimize then window closed before restore → saved picture dropped (Task 4: `forget(popup)` on close).
3. Drag released onto a snap zone → immediate hand-over, no settle (Task 5).
4. Restore while the lamp-out is still playing → the current effect is cancelled and the window shown (Task 4: `cancel(popup)`).
5. Maximized window (radius 0) → corners not cut (Task 3 shader radius from the window).

---

### Task 1: Motion math

**Files:** Create `system/desktop/assets/window-fx-math.js` (UMD → `window.WindowFxMath` / `module.exports`); Test `system/tests/window-fx-math.test.js`.

**Produces:**
- `lampMesh(win: Rect, icon: Rect, t: number, cols: number, rows: number) → Float32Array` (x,y per vertex, row-major, (cols+1)*(rows+1) vertices). Rect = `{left, top, width, height}`.
- `catmullRom(p0, p1, p2, p3, s) → number`; `surfacePoint(ctrl: Float32Array /*4x4 xy*/, u, v) → [x, y]`.
- `createWobble(rect: Rect, grabX: number, grabY: number) → Wobble`; `stepWobble(w: Wobble, rect: Rect, pointer: {x,y}|null, dt: number) → void`; `wobbleSettled(w: Wobble, rect: Rect) → boolean`; `wobbleMesh(w, cols, rows) → Float32Array`.

- [ ] Tests: `lamp-t0-is-window` (all vertices on the window rect grid), `lamp-t1-inside-icon` (all vertices within icon rect ±1px), `lamp-bottom-narrows-first` (at t=0.3 bottom row narrower than top row), `catmull-passes-through-points`, `wobble-pinned-point-follows-pointer`, `wobble-settles` (after 3 s of steps with pointer null, `wobbleSettled` true and mesh ≈ rigid rect ±0.5px), `wobble-far-corner-lags` (after a sudden 200px move, far corner moved less than the grabbed one after 1 step).
- [ ] Implement; `node --test system/tests/` → all pass.

### Task 2: Electron capture call

**Files:** Modify `system/launcher.js` (new `ipcMain.handle('hyadeos:capture-rect', ...)`), `system/preload.js` (`captureRect: rect => ipcRenderer.invoke('hyadeos:capture-rect', rect)`).

- [ ] Handler: reject untrusted; sanitize numbers; clamp to `mainWindow.getContentBounds()` size; `capturePage(rect)` → `image.toJPEG(92)`; return `{ data: Buffer, width, height }` or `null` when empty.
- [ ] `node --check` both files.

### Task 3: Renderer (`system/desktop/assets/window-fx.js`)

**Consumes:** Task 1 API, `hyadeOSElectron.captureRect`.
**Produces:** `window.WindowFX = { available(): boolean, capture(popup): Promise<Shot|null>, lamp(popup, shot, icon: Rect, dir: 'in'|'out'): Promise<void>, dragStart(popup, e), dragMove(rect, pointer), dragEnd(snapped: boolean), forget(popup), cancel(popup) }`.

- [ ] One fixed canvas (`#windowFx`, z-index just under the taskbar, `pointer-events: none`), WebGL 1, created lazily; DPR-aware; hidden and no rAF when idle.
- [ ] Shader: textured triangles; `uv` per vertex; rounded-corner cut from `u_radius`/`u_size`; `u_alpha`.
- [ ] `lamp`: animates `t` with ease-in-out over 620 ms; live window `visibility:hidden` during; resolves at end.
- [ ] Drag: on start, capture; when the shot arrives (≤250 ms) swap to mesh; `dragMove` feeds rect/pointer; `dragEnd(snapped)` settles or hands over at once.

### Task 4: Desktop hooks

**Files:** Modify `system/desktop/com.hyadeos.desktop.html` (script include; `minimizePopup`, `openPopup` restore path, `closePopup`, `makeDraggable`, `toggleMaximize`, close keyframes).

- [ ] Minimize: if available → capture, save shot on the popup (`fxShots` WeakMap), hide, `lamp(..,'in')`, then finish the exit; else today's motion.
- [ ] Restore (openPopup of a minimized window with a saved shot): `lamp(..,'out')` then show live window; else today's spring.
- [ ] Close: CSS spring shrink 0.94 + fade 300 ms; `forget(popup)`.
- [ ] Maximize: `animateRect(..., 420, { easing: TV_EASE })`.

### Task 5: Drag hook + checks

- [ ] In `makeDraggable`: `dragStart` on pointerdown (not maximized/snapped/tiled), `dragMove` in `applyDrag`, `dragEnd(!!zone || tiled)` in `closeDrag`.
- [ ] Preview test with a stand-in picture (`WindowFX._debugShot`), throwaway-copy smoke test, `node --test`, `node --check`.
