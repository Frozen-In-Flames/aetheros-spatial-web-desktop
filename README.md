# AetherOS: The Spatial Web Desktop

A whole desktop operating system in one HTML file you open in a browser, with
no install and no server: a Three.js starfield for depth, a draggable and
resizable glassmorphism window manager, a persistent file system, a text
editor, a file manager, a paint tool, a working terminal, and a notification
center, all running locally. The desktop is a file, not a machine.

Live demo: https://frozen-in-flames.github.io/aetheros-spatial-web-desktop/

## How to run it

Open `index.html` in a browser, or open the live demo link above. There is
no build step, no server, and no account. Your files are stored in this
browser only, under local storage key `aetherOS_filesystem`, and they survive
closing the tab.

## What is inside

- **Window manager**: drag (mouse and touch), eight-direction resize with a
  300x200 minimum, focus ring and z-index, minimize to a taskbar chip,
  maximize and restore, close behind a confirm dialog.
- **Terminal**: `help`, `ls`, `time`, `save`, `clear`, `aether`, `echo`.
  Unknown commands print a red error and the console keeps working.
- **Scribe**: text editor that loads and saves `notes.scribe` in the shared
  file system, with unsaved-changes status.
- **Helix**: file manager with directory navigation and a file preview that
  shows the first 500 characters.
- **Prism Paint**: canvas drawing with a color picker and a 1-50px brush.
  Drawings last for the session only; they are not written into the file
  system in v1.
- **VR-Clip Studio**: a labeled UI mock (preview panel, asset bin, timeline).
  Its "Render to AetherLink" button posts a notification that rendering is
  not implemented in v1. It is a mock, exactly as the source article states.
- **Status bar**: live clock and a "Local only" indicator. AetherOS v1 is
  fully local and offline; the status bar never claims to be online.
- **Notification center**: badge flash, 5-entry cap, per-entry dismiss.
- **Backdrop**: 5,000 stars in a 2000-unit cube, blue to purple gradient,
  slow rotation. If WebGL is unavailable the desktop still loads over the
  plain dark background and posts a notification saying so.

## Dependencies (pinned)

- Tailwind CSS Play CDN 3.4.16
- Three.js 0.160.0 (jsDelivr)
- Lucide icons 0.454.0 (jsDelivr)

If a CDN is unreachable the page shows a plain message naming the missing
library instead of silently rendering a broken desktop.

## Patent-office form

### Claims

1. A desktop OS (window manager, file system, apps, status bar, taskbar)
   can run entirely inside one HTML file in a browser, with no install and
   no server.
2. A window manager in the browser can give windows drag, eight-direction
   resize, focus, minimize, maximize, and close, with the same feel as a
   desktop OS.
3. A file system can persist across sessions using only the browser's local
   storage, with files the apps share (the editor saves, the file manager
   reads).
4. A small app suite (terminal, text editor, file manager, paint, video
   editor mock) can share one window system and one file system without a
   backend.
5. A 3D starfield backdrop can give the desktop spatial depth without
   distracting from the windows on top of it.

### Implications

- If claim 1 holds, the OS is portable by copy: send someone the file and
  they have the desktop.
- If claim 2 holds, the browser stops feeling like a document viewer and
  starts feeling like a workspace.
- If claim 3 holds, work done in the desktop survives closing the tab, with
  no account and no cloud.
- If claim 4 holds, each new app is a window definition plus an init
  function, so the suite grows without re-architecting the OS.
- The UVP follows from all five together: one file, no install, a real
  desktop.

### Methods

One `index.html` with pinned CDN links for Tailwind, Three.js, and Lucide;
a `Window` class (drag, resize, focus, minimize to taskbar, maximize,
close); a localStorage-backed file-system object shared by the apps; five
apps (terminal, Scribe, Helix, Prism Paint, VR-Clip mock); a notification
center; a Three.js 5,000-star backdrop; boot that initializes the file
system, the backdrop, the clock, and launches the terminal.

### Proofs

See `checks/pre-tag-check.py` (run before tagging) and the v1.0.0 release
notes, which carry the measured live-browser verification results,
including the negative controls. Every claim is labeled proven (with the
test or run that proves it) or unproven in the release notes. A claim
without a proof is labeled unproven, never quietly asserted and never
quietly dropped.

- Claim 1: proven by the live GitHub Pages demo loading as a single file
  with no server, verified in the browser (see release notes).
- Claim 2: proven by the live drag, resize, focus, minimize, maximize,
  and close checks in the browser (see release notes).
- Claim 3: proven by the Scribe save, page reload, and Helix cross-app
  read checks in the browser (see release notes).
- Claim 4: proven by all five apps launching from one taskbar and sharing
  one window system and one file system (see release notes).
- Claim 5: proven by the headless run in which the 5,000-star scene
  constructs and renders across animation frames with no errors
  (`checks/webgl-starfield-test.js`), and by the WebGL fallback path
  proven in the smoke run (desktop loads and notifies when WebGL is
  unavailable). A visual screenshot check in a real browser with a GPU
  was not available to this build run; the render path itself is proven
  to execute end to end.

## What v1 does not do

- No real networking or connectivity of any kind. The status bar says
  "Local only" and means it.
- No real video rendering or export. VR-Clip Studio is a labeled mock.
- No file upload or download, and no access to the host file system.
- No account, cloud sync, or multi-user feature.
- No VR, AR, or WebXR mode. "Spatial" here means the 3D starfield backdrop
  behind flat 2D windows.
- No model or AI powers any part of the desktop.
- Prism Paint drawings are session-only and are not saved.
- Local storage holds about 5 MB per origin in most browsers, so the file
  system is small by design.

## Source

Built from Astral Gateway newsletter edition 384, "AetherOS: The Spatial
Web Desktop | UI (Part 1)" (Oct 16, 2025; updated May 18, 2026), read
goals-first. The article's degraded passages were repaired, not carried
over: the CDN links are real and pinned, the drag handler applies the
computed position, minimize is implemented as hide plus a taskbar restore
chip, and the status bar says "Local only" instead of claiming to be
online. The future-dated model name in the article's title tag is removed
everywhere.

## License

Apache-2.0. See LICENSE.
