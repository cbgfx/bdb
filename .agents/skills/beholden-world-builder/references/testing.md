# Testing

A passing run records which bundled HTML and browser tests passed. The release script checks the current bundle against that record before freezing a copy. Run the browser test again after editing source, bundled assets or tests. Declare secret phrases for scenes that contain private information.

`node scripts/test.mjs <dungeon-folder>` compiles the `.bwb`, opens it in a fresh runtime in a real browser, runs the standard checks, then your `test.mjs`. Nothing is written to the folder. For a standalone page: `--html` writes an unbaked page and the proof `release.mjs` needs, `--isolated` and `--baked` work in a directory of their own.

`d.top(code)` reads the runtime page around the adventure. `scripts/rte-regression.mjs` covers packages, switching and runtime updates; `scripts/session-regression.mjs` covers undo across restarts, save files, dropped files, altered packages and the network block.

For a standalone page of an existing dungeon, add `--isolated`. Its output and screenshots go to a unique directory and no release proof is written. When a browser test needs a second dungeon, pass `d.artifactPath('other.html')` as its build output. The `--html` form is for producing a new standalone page and its release proof.

While working, run `node scripts/all.mjs --changed`: only the suites that cover the files changed since the last commit. Before a release run `node scripts/all.mjs --maps`, which adds every adventure in `dungeons/` that has a `test.mjs` (`--maps=a,b` for some), and `--fresh` to paint every picture again.

Run `node scripts/all.mjs` for release verification. It runs every framework regression, the example browser tests and the seven-layer gauntlet fixture (baked). A suite that prints `NOT RUN` (the Firefox interaction suite without Firefox) fails the run, since it proved nothing. It prints each log's path under `<temp>/bwb-shots/managed/`. Check all frozen release hashes as well.

Run `node scripts/cleanup-test-artifacts.mjs` to preview cleanup, then add `--apply` to remove the listed runs. Cleanup covers only completed, marked runs in the managed root that are older than 14 days. It retains the newest run for each test label, and leaves unmarked or active evidence in place.

Standard checks: the page opens straight onto the map; the DM button sits bottom left and opens the DM window; nothing is fetched from the internet; grid toggle; wheel zoom at the pointer, hover while zoomed, left-drag pan, `0` fits again; fullscreen button; DM fit and grid change the player screen at once; no zoom, pan or screen-size controls in the DM window; a single room shows no floor or room buttons; the DM window opens; secrets are all in the DM window and none on the player page; reset gives the starting state; state survives a refresh; 40+ fps on a real graphics card; no console errors or warnings. On every floor, once its mechanisms settle: every room that moves declares `animating()`, the page paints at most at the decorative rate, and the floor is not shaded again.

## Waiting
- `d.rest(max)` goes on as soon as the scene is at rest (mechanisms still, no timer pending, artwork loaded), after `max` ms at the latest. The game clock runs three times as fast meanwhile. Use it after anything that should finish.
- `d.until('expression', max)` waits for one thing to become true.
- `d.sleep(ms)` only to see something half way, something that passes (smoke), or to prove that nothing happens.
- A view or floor change counts from the next frame, which comes late on a busy computer. Never take "nothing is loading" for "it has loaded" before a frame was drawn.
- A check of speed is `d.timed(name, ok)`. If only such checks fail beside other suites, `all.mjs` runs that suite again by itself and that result counts.
- A test that writes its own large fixture passes `cacheAs:'name'` to `bake()`, so that unchanged artwork is not painted on every run.

## Your test.mjs
```js
export default async d=>{
 await d.tap('valve0');                                 // real mouse click on the hits() object with that id
 await d.drag('pillar2',-180,0);                        // press, move, release
 d.check('valve turned',(await d.state()).turns[0]===1);
 await d.rest(1500); await d.shot('02-after-turn');     // saved in the printed test run directory
};
```
| Call | Does |
|---|---|
| `tap(id)`, `tapAt(x,y)`, `drag(id,dx,dy)`, `key('g',shift)` | real input, in world units |
| `tapScreen(x,y)` | real click in window pixels, for the page's own buttons |
| `rightTap(x,y)` | real right-click on the map, in world units |
| `dmTap(selector or [x,y], 'right')` | real click in the DM window; fails when the element is missing, hidden or covered |
| `wheel(x,y,deltaY)`, `viewDrag(x,y,dx,dy,button)` | real wheel and drag (left unless named), in window pixels |
| `state()`, `stateOf(id)` | copy of `S`, or of any room's state on any floor |
| `ev('js')` | runs code in the page; every engine and dungeon name is visible |
| `check(name,ok,info)` | records a result |
| `shot(name)`, `dmShot(name)` | screenshots |
| `artifactPath(filename)` | absolute path for an auxiliary file in this run's output directory |
| `openDM()`, then `dm('command:args')` | clicks the real DM button. On a floor with several rooms the button is `dm('room>command')`; on a single-room floor it has no prefix. Floor buttons are `dm('floor:1')` |
| `playerText()`, `dmText()` | visible text |
| `reload()` | refreshes and re-enters; the DM window closes |
| `restartBrowser()` | closes the whole browser as a person would, starts it again on the same profile and reopens the dungeon: proves the save survives |
| `open(file)` | opens another built dungeon in the same browser (same storage); `open()` returns to this one |
| `sleep(ms)` | waits |
| `idle()` | waits up to 15 s for this floor's mechanisms to settle and, on a tiled floor, its visible tiles to load, then counts one second: `{paints, shading, legacy, moving, still}`. `still` is true when nothing is animating, every moving room declares `animating()`, it painted at most 36 times and shaded the whole floor 0 times |

**Play with the pointer.** `command(...)`, `room.hits()[0].click()`, `element.click()` and `dispatchEvent` skip the pointer, hit-testing, covering elements and menus, so they pass while the DM cannot click anything. Use them only to set up a state, never to prove that a control works.

## Always cover
1. The solution, played with real input.
2. Each distinct kind of failure, and the tempting shortcut.
3. Edge cases: dragging past the end, clicking during an animation.
4. Reset during an animation or pending result. Wait, then check that nothing fires late.
5. Every DM override that matters, and that players see no numbers.
6. Refresh in the middle and after solving (`enter()` is the usual culprit).
7. Every combination, when practical:
```js
const wins=await d.ev(`(()=>{const keep=S;let n=0;for(let i=0;i<64;i++){S={turns:[i&3,i>>2&3,i>>4&3]};if(won())n++}S=keep;return n})()`);
d.check('only the intended solution works',wins===1,wins);
```
8. With fog: only revealed rooms are visible (`visibleAt`), closed doors block (`clearLine`), opening a door reveals the room beyond and a concealed room stays concealed with its door open, Reveal/Conceal from the DM, and an unfound secret door draws nothing and has no hit. With several rooms on a floor: the Entire Map (read its canvas `#ovc` in the DM window) shows concealed rooms' artwork, tells revealed from concealed, toggles a room on click, and leaves `view` untouched.
9. The standard tests check, on every floor, that Light Level, Day / Night and all four weathers are in the DM window. With sky, add: both times of day, lamps out of doors out by day and lit at night, sunlight indoors only through openings (read `SKY.c`), and brightness from the lit frame (`gl.readPixels`), not the page. Each weather: rain and snow out of doors and not inside (draw the weather layer alone), wetness and snow cover, a lightning flash (poll frames for its peak), the choice kept after `restartBrowser()`.
10. Rendering at rest after solving, opening or draining anything that stays lit: `d.check('solved: decorative rate only',(await d.idle()).still)`.
11. Screenshots of the start, mid-action, failure, a clue, solved, and the DM window. Let animations peak or settle before each.

The test browser is headless at 1920 x 1080. It cannot confirm two physical monitors, pop-up blocking or real fullscreen; say so when delivering.

## Firefox, as at the table
`node scripts/interaction-regression.mjs [page.html|adventure.bwb] [--show|--native]` plays a built page, or a package in the runtime, in real Firefox with two windows: the hearth, object menus on the map and the overview, zoom, pan, fullscreen, refresh, and a new browser on the same profile. Without a page it plays `scripts/fixtures/interaction`. Run it on the **delivered** page after any change to input, the DM window or an assembly.

Browsers differ in ways one mode cannot show, so run two of them:
- Default (`--show` for visible windows): WebDriver input. `contextmenu` comes on the press, as in Firefox on Linux. Firefox refuses fullscreen to it, so only `--native` plays fullscreen.
- `--native` (Windows): posted Windows mouse messages in visible windows. `contextmenu` comes after the release. Firefox sometimes sends `mousedown` with no `pointerdown`, when it believes another button is held. Firefox mixes in the real mouse's buttons, so a press waits until none is held; leave the mouse alone while it runs, and run nothing else heavy.

## After changing the engine or library
- `node scripts/regression.mjs` compares the painted map, sprites and lit frame with the untouched original (`scripts/fixtures/golden/`).
- `node scripts/tiles-regression.mjs` plays a 32-chamber large floor (`scripts/fixtures/scale.mjs`): tiles repaint identically and join without seams, tile memory stays within budget while travelling the floor, and fog, doors and a puzzle spanning the floor work whatever is loaded.
- `node scripts/reuse-regression.mjs` checks reusable artwork (`engine/reuse.js`): a floor painted whole makes none; a large floor makes variants only of what it places, a few of each, the same whatever order they are made in; placing one always draws four random numbers; a turned piece keeps its shadow below and to the right; woodland tiles (`scripts/fixtures/wild.mjs`) meet without seams; and a reused tile paints at least three times faster.
- `node scripts/ground-regression.mjs` checks that rock and grass are stored once, that the engine puts tiles back as painted, and where build caches live.
- `node scripts/stamp-regression.mjs` checks that repeated props and wall stones are stored once, that floors put together from them look as painted, and that no picture is cut off or carries a colour profile.
- `node scripts/prepared-art-regression.mjs` checks compiler flags, function-defined layer sprites (including hidden variants), DM failure diagnostics, and baked colour fidelity. The fixture compares lossless source pixels with decoded production tiles and the overview. It checks RGB PSNR and mean 8-by-8 luma SSIM on terrain, furniture, vegetation and architecture, then compares two frames under a moving light through the production shader. Material maps must be half size; their loss is judged through the lit frames. The test saves the source and baked pairs for visual review.
- The floors follow the q78 colour and q82 material encoding. For comparison, the earlier q85 baseline with exact materials in Chrome 159 on Windows measured 34.72 to 39.04 dB across the detail crops, 0.9891 to 0.9949 SSIM, 33.40 dB and 0.9942 SSIM in the overview, and 40.67 to 40.76 dB and 0.9953 to 0.9954 SSIM under moving light. Regression floors round down to whole dB and thousandths of SSIM. The joined edge averaged 2.64 RGB gradient-error levels versus 1.30 to 1.76 at nearby cuts. The test allows one 8-bit level of added mean gradient error over the worst nearby cut, rounding up the observed 0.89-level difference. Review the paired PNGs before revising a baseline after a renderer or encoder change.
- `node scripts/incremental-regression.mjs` measures cold and unchanged builds, room furniture, a shared wall, logic, and adding a connected room. It checks local invalidation, no painting for logic and notes, exact clean-build equivalence, shared sprite deduplication, compatible saved state, seamless same-floor interaction, tiled playback and bounded residency. It writes timings and screenshots to the printed managed artifact directory.
- `node scripts/environment-regression.mjs` plays a house in a yard, a roofed attic, an enclosed vault and a cellar: the controls present on every floor and tab, rain and snow out of doors only (roof lifted, front door open), light through openings only, objects readable under snow, time and weather kept through floors, resets, refresh and a browser restart, and no drawing at all where no sky is in view. Run it after any change to the sky, the DM window or the frame loop.
- `node scripts/spell-regression.mjs` bakes a synthetic two-floor fixture and checks overlapping spell geometry across room and tile boundaries, geometric shadows, fog order, DM-only preview, movement and sight queries, undo, expiration, restart, and budgets.
- `node scripts/adventure-regression.mjs` makes two small maps and a `.bwa` and plays them in Firefox: travel with one DM window, pins, progress, saves, the start page and the editor. The Firefox driver has `d.top(js)` and the target `'top'` for the runtime's own page, `d.inside()` to follow the open map after it changes, `d.setFile(sel,[files],'top')`, `d.type(text,'top')` and `d.windows()`.
- `node scripts/check-layout.mjs <folder>` reads `room.json` and runs the art scripts on a canvas that draws nothing, so it also sees what a script paints. Each `WRONG` line fails the map test. What is truly meant goes into `<folder>/layout.json` with a reason. `node scripts/site.mjs <folder>` prints what it sees.
- `node scripts/look.mjs <folder>` makes only the pictures of the last step from the package in the folder. `looked.json` holds what was seen; `all.mjs` mentions a map nobody looked at, `test.mjs` does not let it pass.
- `node scripts/layout-regression.mjs` proves that each of these faults is caught, and that a town made with `street()` has none.
- `test.mjs` also fails when a row in Interactions runs out of its column.
- Test each map alone, and an adventure in a playthrough of its own (`dungeons/adventures/playthrough.mjs`), which `all.mjs --maps` runs on the installed files.
- `node scripts/interaction-regression.mjs` plays the interaction fixture in Firefox (see above). `all.mjs` includes it and says so when Firefox is missing.
- `node scripts/all.mjs` runs those plus every example. The suite requires only the canonical skill. Suites run up to ten at a time (fewer on a smaller processor), longest first, each with its own browser profile; `BWB_JOBS=1` runs them in turn, for a slow machine or to rule out interference. Give a new suite its usual seconds and the files it covers in `all.mjs`. Add a suite that compiles a source folder another suite also compiles to that suite's `lane`.
- Run `node scripts/test.mjs scripts/fixtures/seven-layer-gauntlet --baked` from the skill directory after changes to scene layers, fog, dynamic occlusion or baked runtime behavior. The synthetic three-floor fixture checks weather, removable objects and roofs, hidden passages and memory residency.
- `node scripts/scale-benchmark.mjs [chambers] [--wild | --dungeon <folder>] [--painted] [--firefox [--show]] [--out file.json]` is a short, targeted check of one large floor (64 chambers by default, `--wild` a 7680 x 4320 woodland, or `--dungeon` a real dungeon's first floor; `--painted` turns reusable artwork off for comparison), each test stopped after 120 seconds with a note of what it was waiting for: cold start (with the reusable artwork it made), the time to generate and upload one whole tile, a six-place trip at full detail (time to fill each view, tiles freed and their textures deleted), and the browser's own memory at start, at peak and settled. `--firefox` runs it in Firefox (`scripts/firefox.mjs`); `--show` gives it a real window, which is how to measure a table machine's own GPU. Long endurance runs belong on the table machine with the final build. Results so far are in `references/large-floors.md`.

### Modular compilation baseline

One Windows development-desktop run of the two-floor modular halls fixture produced the following wall-clock times, including compiler startup when required and final HTML assembly. The scope checks assert exact record invalidation. Timing is reported for comparison and varies with the machine and browser.

| Change | Time | Maps / overview pieces / detail tiles / sprites compiled |
| --- | ---: | --- |
| Cold build | 6.028 s | 2 / 9 / 18 / 1 |
| Unchanged rebuild | 0.043 s | 0 / 0 / 0 / 0 |
| Furniture source | 2.889 s | 1 / 1 / 1 / 0 |
| Shared wall geometry | 3.139 s | 1 / 1 / 4 / 0 |
| Puzzle logic | 0.043 s | 0 / 0 / 0 / 0 |
| New connected room | 3.429 s | 1 / 2 / 4 / 0 |

A separate notes-only edit compiled zero artwork. The final incremental HTML and clean build matched byte for byte. Firefox on the same desktop loaded detail tiles within the existing budget with zero static painters. The inspected material overlap differed by at most 1/255 per channel across the join.

## Tabletop diagnostics (zero-overhead opt-in)
Append `?diag=1` to any adventure's `file://` URL (or set `localStorage.setItem('bwb_diag','1')` and reload) to enable `window.BWB_DIAG`. When disabled, no diagnostic hooks run during gameplay. While enabled, press `Shift+I` or call `BWB_DIAG.report()` in the browser console (Firefox `Ctrl+Shift+K`) to collect `startupMs`, `transitions`, `pacing` (`medianMs`, `p95Ms`, `p99Ms`, `maxMs`, `over50ms`), `prepared` (`hits`, `tileHits`, `decodeMs`, `uploadMs`, `paintCalls`, `spritePaintCalls`, `tilePaintCalls`, `missing`, `errors`, `fallbacks`), `residency`, and WebGL `renderer`.

## Repository privacy checks

Run `git ls-files -- dungeons "adventure imports"` from the repository root. Empty output confirms those folders are absent from the index. Use `git check-ignore` on representative local source, HTML, map and session paths. Run the browser suites against a source-only copy outside the repository to catch private dependencies. Verify local frozen checksums separately and review prior revisions before sharing a Git clone.

## Trusting a result
- Run a map's own test with nothing heavy beside it. The check that a settled scene does not shade its whole floor again measures one second: on a computer that is also building maps, pictures that are still loading fall into that second and fail it. Run it again alone before looking for a fault; if it still fails, it is real.
- To prove that a move or split left a map's look alone, compare what the runtime shows, not the files: how common ground is shared out between tiles depends on the whole map, so stored tiles may differ while the picture is the same. Open both packages in Firefox at the same views with animation stopped; drifting sparks make up to 0.02 % of pixels differ.
- Judge new artwork in a wall or a scene, at the angle and width a map uses, lit and unlit. A piece that looks right alone on the gallery's page can be wrong in place.

## Cleanup
Isolated tests leave dungeon and skill deliverables untouched. Test browsers delete their own profiles on close. Crash leftovers and older unmanaged directories are outside screenshot and log cleanup. The gallery build commands deliberately regenerate their gallery outputs when explicitly invoked.
