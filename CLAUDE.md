# Aurelia: notes for Claude

Disc golf course builder and game for Flightline DG (Demon Digital Media). Owner: Damion.
See README.md for the layout, build and test commands.

## How Damion works
- No em dashes anywhere (code comments, copy, commits).
- Direct answers, reasoned calls, minimal clarifying questions. Ask before big rewrites.
- He tests on an Android tablet (Wacom MovinkPad Pro 14), an Android phone and a desktop browser. Check phone portrait, tablet portrait and landscape.
- Visual results go to him as a phone-friendly HTML page or the live site, not inline canvases.

## Ground rules
- Pages stay single self-contained HTML files built by build.py and build_builder.py.
- `--site` builds are for GitHub Pages, no flag is the Claude artifact version, `--local` is offline testing.
- Engine frame: metres, x right, y downrange, z up; three.js gets (x, z, -y).
- Run all four tests in tests/ before pushing. The Pages workflow runs them too.
- Physics engines in engines/ are shared with Putt League. Change calibration only on purpose and say so.

## Next up (planned, not started)
1. Installable app (PWA): manifest, icons, service worker for offline play, local three.min.js in the site build, Install button on the landing page and in the builder library, navigator.storage.persist().
2. Performance:
   - Static shadow map: shadowMap.autoUpdate false, update on load and tree edits; disc gets a blob shadow instead of casting.
   - Chunk the instanced trees, tufts and flowers into ~64 m cells with their own bounding spheres so frustum culling works (proxy geometries share attributes).
   - Skip the bloom composer in day mode; keep it for glow.
   - Adaptive pixel ratio from frame time (0.7 to min(dpr, 1.75)).
   - Aim solver: coarser physics step (CAL.stepHz around 150) and memoize per lie, disc and target. The real throw stays at 400 Hz.
   - Benchmark before and after (ms per frame, draw calls, solver ms).
3. Physics: done in v1.7 (Dec 2026, Damion signed off). Recalibrated for real arm speeds, design speed is now about 36.6 + 2.03 x speed mph, two-sided stall, wobble caps, lift loss after hard knocks. Putt League got the same engine. Waiting on Damion's play testing; tune from his notes.
4. Flight Sandbox (sandbox/sandbox.html, built by build_sandbox.py into dist/flight-sandbox.html, branch flight-sandbox; published as the "Flightline Flight Sandbox" artifact). One looping stage: flight from above (default) and side, form side, back, front, top, with a jog dial shuttle. Controls change the loop live. Damion signed off on the layout (phone and tablet portrait, Dec 2026).
   Tap to target (Dec 2026): in the Above view, tap the field to set a spot. engines/flightline-target.js finds the least-arm-speed throw that stops (or lands) there, trying hyzer, flat and anhyzer lines and solving arm speed and aim together (search at 150 Hz, the shown answer verified at full detail). The card offers Easiest, Hyzer, Flat and Anny lines and Throw it, which sets the controls. Re-solves when the disc or conditions change. Test: tests/target.test.js.
   Phone layout (Dec 2026, up to 900 px wide): app screen. One-line title with Settings, Results and Guide icons; the view is 85% of the height with the readout and playback overlaid (drawings keep clear via INS insets); one results bar under it. Controls open as a panel over the left third of the grid (toggle on the grid's top left or the header icon); the throw keeps looping and redraws in the right two thirds (INS.l), so changes show live; results and tips open full screen. Rows: number left, minus and plus right; only a sideways drag changes a bar, taps and vertical swipes never do. Desktop keeps the sidebar.
   Next phase: free camera placement and comparing his own throw video to the app's form (load clip locally, mark release to sync, overlay or side by side; later in-browser pose detection for joint angles).

