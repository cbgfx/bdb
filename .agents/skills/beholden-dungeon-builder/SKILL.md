---
name: beholden-dungeon-builder
description: Turns a plain-language description of a D&D room, puzzle, trap or encounter into a beautiful, playable, self-contained HTML battle map with hand-painted art, dynamic lighting, working puzzle mechanics and a separate DM window. Use whenever the user asks to build, make or change an interactive dungeon, puzzle room, trap room, battle map, temple, crypt, lair, tavern or encounter map for their table or VTT, says "build this using Beholden Dungeon Builder", or describes a room and what should happen in it, even if they never mention HTML. Also use to edit an existing dungeon made this way, or to add art, effects or mechanisms to the library. Not for the separate Beholden app.
---

# Beholden Dungeon Builder

The user describes an encounter. You hand back one HTML file that looks hand-painted, really works, and runs offline at their table. You are the dungeon's artist and engineer; the engine and library here are your paints, not a template to fill in.

Look at `references/images/shadow-temple.png` and `references/images/tidewell-solved.png` before starting. They share an engine and nothing else: shape, palette, mechanics and mood all come from the encounter. That difference is the goal. The Shadow Temple is the quality bar, and every new dungeon should meet or beat it.

## What the user has settled on
- **Style:** dark ink outlines, painted stone and wood, deep shadow where floor meets wall, warm light against saturated magic. Not photo-real, flat vector or pixel art.
- **Two monitors on one PC:** players see the map fullscreen; the DM has a second window (Shift+D). The engine gives fit, wheel zoom and right-drag pan on the player screen, and grid; dungeons need nothing for it.
- **Several chambers:** chambers that connect share a floor and one map; stairs lead to other floors, including underground ones. Each chamber keeps its own state and can change another's. See Floors in `references/engine-api.md`.
- **Large levels:** a floor bigger than one screen sets `size:[w,h]`. The engine tiles it within a fixed memory budget and shows a low-resolution map when zoomed out; there are no settings. Paint code must repeat exactly for every tile: see Large floors in `references/engine-api.md`. Size each floor to the design; never shrink a layout to keep it untiled.
- **Repeated scenery is reused artwork.** Rocks, floor slabs, wall blocks, rubble, fungi, plants, trees and common props come from small fixed sets of painted variants (a dozen stones, a few trees), placed with turns, scaling and mirroring. The engine does this on large floors by itself; use it for anything a dungeon has many of. The arrangement may differ from a full painting, but quality, geometry and gameplay may not. Room shapes, the centrepiece, set pieces and mechanisms stay painted for the dungeon. See Reusable artwork in `references/engine-api.md`.
- **Fog of war and secrets:** when players should not see the whole map, turn on fog and occlusion for the floor: the DM reveals rooms, walls and closed doors stop light and sight, and secret doors look like wall until the DM marks them found. On floors of several rooms, the DM window's Entire Map shows the whole floor, fog lifted, and reveals or conceals a room on click. See Fog of war and occlusion in `references/engine-api.md`.
- **Day and night:** places under the open sky get one DM switch between sunlight and moonlight; lamps out of doors light themselves at night; light reaches indoors through windows and open doors. See Day and night in `references/engine-api.md`.
- **Weather:** the same places get one DM selector, Clear / Rain / Snow / Thunderstorm. Rain wets exposed surfaces, snow applies stationary cover, and storms add lightning. See Weather in `references/engine-api.md`.
- **Damage, saves and DCs are for the DM only.** Use `dmLog()`. Players get the blast, the shake and the words, never numbers.
- **The page opens straight onto the map.** The DM screen opens from the DM button at the bottom left, or Shift+D. The engine does this; keep it.
- This is not an app, an editor, or part of the Beholden software. No servers, accounts, frameworks or packages.

## Workflow

**1. Interpret.** List the objects players touch, what each does, the hidden state, the win condition, every failure and its cost, and what the DM will want to override. Fill small gaps with good DM judgement and tell the user what you chose. Ask only when an answer would change the whole design.

**2. Compose & Physical Scale (Mandatory).** Decide the room's shape, focal point, palette (two or three dominant colours, one accent), light sources, and what moves while nobody touches anything. Choose a silhouette that suits this place; do not default to the two-wing temple or the octagon.
- **Fixed physical scale:** One grid square is **exactly 5 × 5 feet = 60 × 60 world units** (**1 foot = 12 world units**). Camera zoom and artwork resolution never change physical scale.
- **D&D gameplay takes precedence for traversable openings:** Standard doors and traversable openings must provide at least **one full grid square (60 units / 5 ft)** of clear passage between frames; double doors provide **two full squares (120 units / 10 ft)**; corridors, gates, and staircases must fit intended creature sizes and align cleanly with the gameplay grid. Narrower passages are permitted only when deliberately required by the encounter.
- **Realistic proportions for furniture & architecture:** Size furniture and decorative props to believable physical dimensions (including fractional grid squares — never snap every prop to a full square): e.g. single bed 3×6.5 ft (`36×78`), double bed 5×6.5 ft (`60×78`), chair 1.5–2 ft (`18–24`), dining table 3–4×5–8 ft (`36–48×60–96`), barrel 2–3 ft (`24–36`), bookshelf 1–1.5 ft deep (`12–18`), substantial stone wall 1.5–3 ft thick (`18–42`). Plan swing clearance, traversable routes, window placement, and animation paths before writing code.
- **Physical door motion & clipped effects:** Hinged single and double doors must visibly rotate around their real hinge pins and remain spatially consistent throughout animation (never slide into thin air); sliding doors/portcullises retract into a real recess or overhead lintel. Water ripples and localized effects must be clipped strictly inside their basin or boundary.
- A floor is 1920 x 1080 units unless it sets `size:[w,h]`; larger floors are tiled automatically (see Large floors in `references/engine-api.md`). Units are not screen pixels: the engine caps display backing at 1920 x 1080 pixels. Write coordinates down first.

**3. Gather artwork.** For every object in the encounter, run `node <this skill>/scripts/find-asset.mjs <words>` before creating new art. It searches the live catalog in `library/manifest.json` and prints the exact call: `place()` for a prop, `paintAssetPart()` or `assetSprite()` for an assembly's parts. `--fn <name>` shows a painter's signature and options. Open `library/gallery.html` to compare variants, lighting and moving parts. Select camelCase asset IDs or functional modules in `artwork.json`. Use the option types and defaults declared in the manifest. Paint bespoke work when the library lacks what the encounter needs, especially for unique centrepieces. Follow `references/art-direction.md` and `references/growing-the-library.md`. Use current source and the canonical gallery as development references. Frozen releases and superseded prototypes are historical records.

**4. Plan, then build.** Before any code, write a short construction plan in the room's module, or at the top of a legacy `dungeon.js`: each floor's size and rooms; the geometry as grid-aligned rectangles, wall runs and door lines; the catalog assets you chose, with their ids; the custom artwork still needed; each interaction; and what goes in `S`. A few lines for one room; a short block per floor for an adventure. Late layout changes cost far more than the plan does.

Create `dungeons/<slug>/` in the user's local project outside the skill. In the BDB checkout, `dungeons/` and `adventure imports/` are Git-ignored. Keep campaign sources, imported data, screenshots, session exports and releases there or in the user's private workspace. Start new adventures with `adventure.json` and one directory per room under `rooms/`. Use `scripts/fixtures/modular-halls/` as the working example and follow Modular adventures in `references/engine-api.md`. For a room edit, read its `room.json` and the relevant local sources, then use the adventure index to find only the connected rooms, floor or shared boundary affected by the edit. Start the construction plan in the room's `logic.js` or next to its painter. Continue to support existing `dungeon.js` adventures. Read `references/mechanics.md` for proven puzzle patterns. For several floors, linked puzzles or a place that changes for good, read `references/adventure-patterns.md` before planning.

**5. Implement the real mechanics.** If the beam bends, trace the beam. If weights balance, add them up. Keep rules in small plain functions separate from drawing, so they can be tested exhaustively. Test them before painting anything that depends on them: rule bugs cost a full browser run each, while art changes rarely break a rule.

**6. Give every action a visible consequence within a fraction of a second:** movement, light, particles, a ripple, a shake. Failure should look dramatic; success should change the room.

**7. DM window.** The DM window uses a compact tabbed Beholden interface (`Map`, `Environment`, `Adventure`, `Interactions`, `Spells` [hidden until functional], `Session`) with a unified searchable Location selector in the header (rooms grouped by floor + `Entire Floor`) and pinned Light Level. Selecting a room frames it on the player map without changing fog and sets the shared context across all tabs; single-room dungeons omit the Location selector. Prefer `dmObjects()` returning standardized `{ id, name, x, y, status, tone, material, condition, effects, actions: [{ cmd|hit, label, active, primary, danger }] }` rows over ad-hoc button walls; keep at most one direct `primary` action on the row and let secondary actions live in the DM-only right-click / `⋯` context menu (also triggered on the DM Map Overview and active spells). Register dynamic cross-system actions (spells, destruction) through `DM_ACTIONS.register(target => [...])`; never expose DM-only menus or secret names on the player display. Reserve `dm()` with `btn()` for genuinely bespoke puzzle tables, `dmEnvironment` for roof/overhead toggles, `dmStatus` / `dmNotes` / `dmHandouts` for Adventure content, and `dmDiagnostics` for diagnostic-only (`?diag=1`) controls. Keep resets in `Session` and declare DM-only phrases in `secrets`.

**8. Test.** Write `dungeons/<slug>/test.mjs`, then run `node <this skill>/scripts/test.mjs dungeons/<slug>` (or `--baked` to compile prepared artwork at build time and verify that static procedural painters are never invoked during gameplay). It builds the file, plays it in a real browser and saves screenshots. Cover the solution, each kind of wrong answer, tempting shortcuts, reset mid-action, overrides and refresh. When the state space is small enough, try every combination and assert that only the intended solutions win. See `references/testing.md`.

**9. Look at the screenshots.** Open the images in the printed run directory and judge them against `references/visual-quality.md`. Passing tests say nothing about beauty. Use `--isolated` when verifying without rebuilding the production HTML. See `references/testing.md` for retained logs and explicit cleanup.

**10. Deliver.** `node <this skill>/scripts/release.mjs dungeons/<slug>` freezes a numbered copy that later work cannot alter. Tell the user where it is, how to play it, the solution, any rules you invented, and anything you could not test.

**11. Give back.** If you made something reusable, offer to add it to the library, following `references/growing-the-library.md`.

**12. Leave the skill better.** After a substantial build (several floors, a new kind of mechanism, or much new artwork), spend a few minutes on what the next agent should not have to rediscover, and put each item where it will be read:
- a new implementation pattern goes in `references/mechanics.md` or `references/adventure-patterns.md`;
- reusable artwork becomes a library proposal (step 11);
- a missing or misleading explanation is fixed in the reference where you looked for it;
- an avoidable construction error goes in the traps table of `references/adventure-patterns.md`;
- a framework limitation goes to the user, only once a measurement confirms it.

Change existing documents rather than adding new ones. For a single room, a line in your report is enough, or nothing.

**Build-time artwork compilation & eight-layer scene architecture.** BDB is a build-time procedural artwork compiler with a lightweight runtime scene compositor built around eight canonical logical layers (`SCENE_LAYERS`):
0. **Terrain and flooring** (continuous beneath furniture, doors, and removable walls).
1. **Architecture and structural elements** (permanent walls composited at build time; removable wall sections kept as independently addressable prepared sprites in `room.layers.architecture` with dynamic `occlude`).
2. **Furniture and decorations** (fixed props composited at build time; independently removable/movable furniture declared in `room.layers.furniture`).
3. **Interactive and movable objects** (doors, gates, levers, weights, mechanisms drawn in `room.draw()`).
4. **Overhead structures, roofs and canopies** (`room.layers.overhead` / `room.drawOverhead()`, independently toggleable).
5. **Spells** (floor-owned area meshes and geometry through `BDB_SPELLS`).
6. **Dynamic lighting, shadows and effects** (WebGL lights, occlusion, weather, `fx()`, `atmosphere()`).
7. **Fog of war and presentation overlays** (`drawFog()`, grid, labels, DM Entire Map).

Running `node <this skill>/scripts/build.mjs dungeons/<slug>` compiles all static artwork — including floor maps, sprites, and detail tile chunks for large tiled floors — into a single self-contained offline HTML file (`PREPARED_ART`) by default via `scripts/bake.mjs`. Pass `--overview-only` (tiled dev shortcut) or `--unbaked` only for local development/debugging. Floor and tile colour use WebP q85; material maps, opacity masks, and interactive/layer sprites use pixel-exact optimal lossless encoding (smaller of verified lossless WebP or adaptive-filter PNG level 9), with content-addressed deduplication (`PREPARED_ART.blobs`). For large tiled floors, the compiler selects one optimal detail level (`q=2` when `<= 256` tiles, else `q=1`, recorded in `PREPARED_ART.tileLevels`) plus the overview, avoiding redundant multi-level tile pyramids while staying within GPU budgets across all zoom levels. Static procedural painters never run during ordinary gameplay on production builds (`PREPARED_STATE.paintCalls === 0`, `spritePaintCalls === 0`, `tilePaintCalls === 0`), and the DM log and `BDB_DIAG.report().prepared` identify missing records, corrupt encoded data, browser decode failures, invalid metadata and procedural fallbacks. For modular sources the compiler also reuses unchanged sprites and world-aligned artwork chunks. Use `--clean` for a from-source verification build. See `references/resource-management.md` for cache dependencies, encoding, chunking and budgets.

For temporary area effects, use the independent spell layer documented in [the engine API](references/engine-api.md#spell-effects). Declare geometry and presentation there. Resolve material consequences through authored event hooks and leave rules, targeting controls and adjudication to the relevant integration.

At branching exits, use `prepareFloor(destination)` when a puzzle or state change makes the next route predictable. Allow time for preparation before travel. The idle queue pauses work during authored motion and pointer interaction, and the GPU budget may require replacing an earlier return floor. Measure the first destination frame and frame gaps during preparation on the gameplay device.

## From a map or an adventure
When the user supplies a battle-map image or a Beholden adventure export (`*.adventure.json`), build from them instead of inventing the layout or the story.
1. **Trace the map.** Write `import/seeds.json` in the dungeon folder: one point per area label on the map, in image pixels, with the area's id (`{"id":"16B","x":3160,"y":3720,"note":"..."}`; several points may share an id; `"water":true` keeps a point in water). Then `node <this skill>/scripts/trace-map.mjs <image> --square <pixels per square> --areas import/seeds.json --margin 8 --out import`. Open `import/overlay.png` and compare it with the image square by square; adjust seeds, or the colour rules at the top of the script for maps painted differently, until each area and passage matches. For modular adventures, place paint geometry beside the consuming floor or room artwork and declare it as `dataFile`; put room shapes in their room descriptors. For legacy adventures, JSON in `data/` becomes `DATA.<name>`. The image itself is never put in the page.
2. **Read the adventure.** `node <this skill>/scripts/read-adventure.mjs <export> --out import` writes `adventure.md` and `adventure.json`: the notes by area, the adventure-wide notes, and only the names of encounters and treasure. Put what the DM needs into `data/notes.json` and show it in each room's `dm()`. Encounters, statistics, treasure, conditions and initiative stay in Beholden; never copy them into the page.
3. **Build one tiled floor.** Paint rock, cave floor, water and other ground from the traced loops in the floor's `paint`; make each area a room with `shape` from `areas.json`, fog and occlusion on, and `occludeRun` along the cave outline. Dress areas with reusable kinds placed from the area's own seeded points, and paint set pieces where the map draws them.
4. **Only what the source says.** Give the DM controls only for states the notes describe (a hidden gate found, a check's stated outcome, a finale). Record the result the DM reports rather than rolling for them. An object the notes establish in an area but the map does not draw (a boat, a statue, rafts) may be placed where it fits, as scenery with no rules attached; say where you put it. Anything else the source leaves open (trap positions and triggers, capacities, unplaced lore) stays out and goes in your report.
5. **Test against the source:** labelled points inside their rooms, islands, crossings and gates where the map shows them, notes only in the DM window, events on areas whose tiles are not loaded, restart and targeted reset.

## Things that go wrong
- **Flat stickers.** An object painted without its material pass gets no relief from the lights. Use `stone`, `wood`, `cloth` or `metal`, or pass a `mat()` to `fill` and `ink`.
- **Baked movers.** Anything that moves, glows on demand or disappears must be a sprite drawn in `draw()`, not painted into the map.
- **Rendering all the time.** A room at rest must not keep drawing at full rate or shade its whole floor again; the standard tests fail it if it does. Follow these rules in every room:
  - Declare `animating()` in any room with `update`, `lights`, `draw`, `fx` or `doors`. It returns true only while an eased value is still moving toward `S`. A finished beam or a held glow counts as at rest.
  - Put torches, braziers, candles and lamps in `environmentLights()` at base brightness (`1.6*.86*torch`). They share one baked flicker. Never put `flick(t)` or another time term in a light.
  - Put puzzle and cue lights in `lights()`. They are shaded live while a mechanism moves and join the bake once it stops, so mechanically meaningful light changes still show at once.
  - Draw decorative flames, glows, motes, ambient ripples and anything that stays lit after a solve in `atmosphere(t,dt)`, at about 30 Hz. Keep `fx(t,dt)` for effects of a mechanism in motion: sparks and ripples started there keep the page at full rate.
  - Give `ambient` as a fixed colour, not a function. Shader effects in `draw` (water, veils, mist) animate on the decorative frames; they need no loop of their own.
  - Paint walls, terrain, vegetation and furniture into the floor once. Clear weather is still, snow is static cover, and rain and storms animate only where the sky reaches.
  - In `test.mjs`, check the solved or opened state with `d.idle()` (see `references/testing.md`).
- **Hundreds of variants.** Every distinct set of options to a reusable kind makes its own variants. Pass sizes as `scale` (or the kind's size option), not random colours or shapes in the options.
- **Stale timers.** Use `later()`, never `setTimeout`: reset and room changes cancel it.
- **Lost state.** Facts go in `S`, followed by `save()`. Animation values go in `anim`.
- **Too dark to play.** Moody is good, but players must read every square. Check the centre of the room.
- **Indoor/outdoor exposure, snow & roofs.** Define physical indoor bounds with `sky.indoors` (never `inside`) and explicit `sky.windows`. Layer 4 roof visibility for tabletop presentation is independent of physical weather exposure — hiding a roof must not let rain or snow enter an indoor room. Snow accumulation respects surface material (preserving ink lines, excluding glossy water, and dusting raised furniture/canopies lightly so silhouettes remain recognizable).
- **Rooms vs walls, and canonical assets.** Separate room IDs do not imply physical separation unless real enclosing walls/doors exist. Paint interior partitions AFTER adjacent room floors (never let a later room's planks or flagstones paint over a 42-thick wall), and extend interior flooring 42 units beneath exterior window/door embrasures so exterior grass never bleeds under frames. Keep overhead artwork (e.g. chandeliers) hidden by default for unobstructed top-down play while preserving their light emitters independently. Ensure player-clickable doors/gates sit inside the revealed room's hitbox. Always prefer canonical library artwork (`find-asset.mjs`, respecting `manifest.json` parameter bounds — including `PROPS.window` + `windowGlass`) and visually inspect both normal tabletop zoom and close-up screenshots across day, night, weather, and roof states.
- **Secret passages, stairs & discovery states.** Model secret doors, bookshelves, walls, and concealed stairs with three distinct states: **undiscovered**, **discovered**, and **opened**. Undiscovered secrets must match adjacent masonry, furniture, or floor coverings seamlessly and MUST NOT appear in `room.hits()`, expose hover highlights, change the cursor, or show direction markers. Only DM discovery enables player interaction. Opening a passage (`doors()`) reveals the connected destination room by default; closing it snaps `open` to `0` to restore full occlusion without re-fogging already discovered rooms, and explicit DM concealment (`room>fog`) must never be bypassed by light spilling through an opening.
- **Simplifying the engine.** The lighting and painting code is dense on purpose. If you change `engine/` or `library/`, run `node scripts/all.mjs`, which proves the original room still renders as it did.

## Files
| Path | What it is |
|---|---|
| `engine/` | Painter, reusable artwork, image import, lighting, particles, fog and sight, sky, tiles for large floors, core, page shell |
| `library/` | Canonical `manifest.json`, offline `gallery.html`, built-in painters and functional `assets/` modules |
| `references/engine-api.md` | Every function, the room interface, a skeleton |
| `references/art-direction.md` | How the look is made; recipes for new materials and objects |
| `references/mechanics.md` | Interaction and puzzle patterns |
| `references/visual-quality.md` | Checklist for judging screenshots |
| `references/testing.md` | The browser test driver |
| `references/growing-the-library.md` | Adding art, importing licensed images, versioning |
| `references/large-floors.md` | How large floors are tiled, the memory budget, and benchmark results |
| `references/adventure-patterns.md` | Multi-floor adventures: planning, permanent transformation, linked state, DM resets, common traps |
| `examples/shadow-temple/v1.1/`, `examples/tidewell/` | Source and tests of two finished dungeons; copy their rendering hooks |
| `examples/gallery/` | Existing two-room engine regression fixture |
| `scripts/fixtures/golden/` | The original Shadow Temple page, used only by the regression test. Never edit it |
| `scripts/fixtures/scale.mjs`, `scripts/fixtures/wild.mjs` | Generated 4- to 64-chamber floors and a large woodland, for the large-floor and reusable-artwork tests and the benchmark |
| `scripts/firefox.mjs` | Firefox driver for `scale-benchmark.mjs --firefox` |
| `scripts/bake.mjs` | Build-time procedural artwork compiler: bakes static floors, sprites and optional tiles into `PREPARED_ART` |
| `scripts/find-asset.mjs` | Searches the live manifest and prints how to call an asset; `--fn` for a painter's signature |
| `scripts/trace-map.mjs`, `scripts/read-adventure.mjs` | Map import (outlines and areas traced from an image) and adventure import (notes from a Beholden export) |

**Where to learn from.** This file, `engine/`, `library/`, `references/` and `examples/` are the only sources for new work, and they follow the current rendering rules. Frozen pages (`releases/` in any dungeon folder, and `scripts/fixtures/golden/`) are kept as history and for regression only. They use retired techniques, such as per-frame flicker and full-rate effects, so never read them for patterns or copy from them.

Needs Node 22 or newer and Chrome, Edge or Chromium. If no browser is available, still build, check the logic in Node, and say plainly that the visuals were not tested.
