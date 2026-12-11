# Window motion: wobbly drag, magic lamp, softer springs — design

Date: 2026-11-25 · Status: waiting for approval

## Intent

The user finds the current window animations too harsh and wants, in the spirit of HarmonyOS NEXT's smooth motion:
- **Wobbly windows while dragging**, like the GNOME/Compiz "wobbly windows" extension: the window bends, the
  corners lag behind the grab point and jiggle, then settle.
- **Magic lamp** (macOS genie) when a window is minimized into its dock icon and when it comes back out.
- **Softer motion** overall, and better performance.

## Goals

- Real mesh deformation for both effects (chosen approach A): the window is drawn as a picture on a bendable grid.
- Minimize: the window pours into its dock icon along the lamp curve. Restore from the dock: the reverse.
- Drag: wobble while moving, settle with a few soft jiggles after release.
- Close: a soft spring shrink-and-fade instead of the current 0.16 s snap. Maximize/restore button: softer,
  slightly longer spring.
- Smoother than today: during the effects the GPU moves one picture instead of re-blurring the glass every frame.

## Non-goals

- Wobble or lamp outside the Electron app (plain browser): the current motion stays there.
- Wobble while resizing, wobble on snap/tile moves, lamp for windows that aren't minimized (opening an app
  the first time keeps the current grow-out-of-the-icon spring).
- A settings toggle (it follows the existing motion switches, see Constraints).

## Anti-goals

- A frozen or wrong picture left on screen: the live window must always come back.
- Stutter at the start of a drag: the window keeps moving normally until the picture is ready.
- Any way for a page or app to take screenshots through the new capture call.

## Constraints

- Off (current behavior) when: reduced motion, Lab "Performance", Lab "New Animations", power saver, tablet mode,
  dialogs — the same switches `deskMotionOn` already honours.
- Windows are glass (`backdrop-filter: blur(40px)`) with 16px corners (0 when maximized).
- The capture call must only answer the desktop shell itself (`isTrustedRendererEvent`, like every other call).

## Approaches (chosen: A)

- **A. Snapshot + WebGL mesh — chosen.** Electron grabs the window's rectangle; a WebGL canvas draws it on a
  bendable grid. Real lamp curve and real wobble, GPU-smooth. Trade-offs the user accepted: the content is
  frozen while the effect plays; a short capture delay; Electron only.
- B. CSS shear/stretch on the live window. Live content, but no real bending. Rejected: bending is the point.
- C. A for the lamp, B for dragging. Rejected for the same reason.

## How it works

**Capture.** New bridge call `hyadeOSElectron.captureRect({x, y, width, height})` → `mainWindow.webContents.capturePage(rect)`
→ JPEG (quality 92) bytes back to the shell, decoded off-thread with `createImageBitmap`. The rect is clamped to
the window. The picture includes what is behind the glass, which is fine: the effect only runs while the window moves.

**Renderer.** One full-screen `<canvas>` (WebGL, `pointer-events: none`), created on first use, shown only while
an effect plays, above windows and below the taskbar. A grid mesh textured with the picture; the fragment shader
cuts the window's rounded corners (radius from the window) and applies the effect's opacity. The live window is
hidden (`visibility: hidden`) while its picture stands in; the canvas stops drawing (no rAF) when idle.

**Magic lamp.** Progress `t` 0→1 over ~620 ms on a soft ease-in-out. Two overlapping phases, like macOS:
the sides near the bottom pinch toward the icon first (squeeze), then the rows slide down and through the icon
(slide). For a vertex at row `v`: `y = lerp(windowRow(v), iconRow(v), slide(t))`; its horizontal span is pulled
from the window's edges toward the icon's edges by `squeeze(t) · smoothstep(k)` where `k` is how far that row is
along the path to the icon. Opacity fades only in the last ~15%. Restore plays the same with `t` 1→0 from the picture
saved when the window was minimized; without a saved picture, the current spring open is used.

**Wobbly drag.** A 4×4 grid of control points, each a mass on a spring toward its place in the rigid window at the
current drag position. The control point nearest the grab point is pinned to the pointer; stiffness falls off with
distance from it, so far corners lag and overshoot. The mesh (24×24) follows the control points through a smooth
(Catmull-Rom) surface. While dragging, the real window position still updates (snap zones, tiling keep working).
On release the springs settle; when every point is within 0.3 px and nearly still, the canvas hides and the live
window shows at its final place. A drop onto a snap zone or tile skips the settle and hands over at once.

**Softer springs.** Close: spring shrink to 0.94 + fade, ~300 ms. Maximize/restore: the shared spring (`TV_EASE`)
at ~420 ms instead of a 280 ms cubic. Opening keeps its spring.

**Fallbacks.** Capture fails or is slow (> 250 ms): the effect is skipped for that move (minimize uses the current
spring; drag stays rigid). WebGL unavailable: same.

## Left to the builder

Exact durations and spring constants within the feel above; grid densities; where the code lives (a new
`desktop/assets/window-fx.js` is expected, with a small hook in the desktop and in `launcher.js` / `preload.js`).

## Testing

- Unit tests (Node) for the pure math: lamp vertex positions at t = 0 / 0.5 / 1, spring settle, Catmull-Rom surface.
- Browser preview: canvas rendering with a stand-in picture (the preview has no Electron capture).
- The user checks the real effects in the Electron app (capture with the Browser's webview content included).
