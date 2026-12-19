# Changelog

Version numbers were corrected on 2026-12-14: pages built earlier say 1.0.0 (meaning 0.1.0) or 1.1.0 (meaning 0.1.1). Frozen releases keep their original text.

## Unreleased · 1.0 stabilization

- **Environment controls are mandatory.** Day / Night sits beside Light Level in the DM header, and Clear, Rain, Snow and Thunderstorm are always in the Environment tab, in every dungeon and on every floor. They used to disappear when no floor declared `sky`. Standard dungeon tests and `scripts/environment-regression.mjs` now fail if any of them is missing.
- Windows and open doors facing away from the sun or moon now let in soft light. A door between two indoor rooms no longer lets in sun. Snow only dusts objects drawn over the ground. Rain, lightning and time changes cost nothing while no open sky or opening can be seen.
- **`tavernCounter` and `swingDoor` repainted.** The counter is a panelled bar with a polished top, brass foot rail and stocked service ledge; its corner module now follows `w` and the new `d`, with patrons on the outside of the L. The door is a thick ironbound leaf in a full stone and timber doorway with a threshold, for a 96-unit gap with 60 units clear. Its hinge moved from 26 to 30 units left of centre, and the jamb now blocks light and sight at its piers. Maps that place either asset need their positions checked.

- **Environmental destruction & physical materials (`engine/env.js`):** Integrated the canonical 37-material registry (`library/materials.json`) and 257 asset defaults (`library/asset-materials.json`, gated by `scripts/check-materials.mjs`), build-time lazy damage-state sprites (`room.lazySprites` and modular `lazy: true` sprites with bounded GPU residency and idle eviction), explicit `componentMasks` for composite fireproof materials, unreachable-state pruning, `indestructible`/`warded`/`puzzle` protections, `BDB_SPELLS` integration (`ENV.previewSpell`/`applySpell`), `DM_ACTIONS` context menu actions, and unified chronological `BDB_UNDO` across spells, destruction, linked state, and room visibility.

- The eight-layer compositor adds floor-scoped spell geometry, reversible placement and timed or persistent effects. The layer draws into the existing scene buffer and shares the existing lighting and occlusion infrastructure. The DM targeting preview uses the existing map overview.

- Modular adventures use a lightweight floor and connection index, per-room logic, notes, and bounded artwork files. Incremental baking reuses unchanged fixed chunks and sprites while packaging the existing continuous scene as one offline page. Monolithic sources retain their existing build path.

- **Build-time artwork compilation (default for production):** `scripts/build.mjs` compiles procedural painters into embedded prepared artwork (`PREPARED_ART`) by default via `scripts/bake.mjs`; pass `--unbaked` for fast unbaked development builds. Floor and tile colour maps use WebP q85; material maps, opacity masks, and interactive sprites use verified lossless encoding (lossless WebP with automatic PNG fallback). Runtime static procedural painting is eliminated (`PREPARED_STATE.paintCalls === 0`). Background scene preparation staggers colour and material image decodes across animation frames (`yieldBetween`) to halve peak main-thread decode stalls on 3840×2160 floors.
- **Canonical artwork library (257 assets):** Consolidated all accepted procedural assets into a single catalog (`library/manifest.json` + offline `library/gallery.html`), including 7 reusable asset promotions (`furPelt`, `marketStall`, `hippedRoof`, `conicalRoof`, `portalDoorway`, `arcaneFracture`, `astralVessel`). Optional `artwork.json` lists camelCase asset IDs or functional module IDs; legacy asset spellings resolve to the same canonical registrations.
- Catalog parameters distinguish finite choices, positive scale values and bounded numeric ranges. Valid sizes reach the painter. Invalid input reports an authoring diagnostic and uses the documented default without changing the player UI.
- Artwork persists in IndexedDB where available (used by unbaked builds and detail-tile caches). A bundled-source revision invalidates older artwork records. Reusable canvases, prepared scenes, detail tiles and persistent records have separate budgets. The engine prepares a neighboring floor during idle periods, pins the active floor, and suspends inactive rendering.
- The DM sections accept `dmStatus`, `dmNotes` and `dmHandouts` as HTML strings or room callbacks. Imported notes keep their authored order and area IDs stay in adventure data.
- The master runner includes asset and resource regressions and retains complete logs. Isolated dungeon tests write auxiliary builds and screenshots to their own run directories. Explicit artifact cleanup preserves recent, latest and incomplete runs.

## 0.1.8 (2026-12-15)
Entire Map
- Entire Map in the DM window, on any floor of more than one room. It shows the whole current floor with the fog lifted, concealed rooms and secret passages included. Revealed rooms are bright with a solid green outline; concealed rooms are dimmed and hatched, with a dashed orange outline. Each is labelled.
- Click a room on the Entire Map to reveal or conceal it; the player screen changes at once. Opening or using it never moves the player camera. It follows the floor chosen with the existing floor buttons and uses the existing artwork, room shapes and fog. It redraws only when what it shows changes.
- Single-room dungeons have no Entire Map button (checked in every dungeon's standard tests).

Corrections (independent code audit)
- Fog covers a concealed room completely, including where it shares a wall with a revealed one. Objects in concealed rooms cannot be hovered or clicked.
- A "Could not save progress" warning appears when the browser refuses to store the dungeon.
- Resetting one room cancels only that room's pending timers.
- Each floor starts at its own light level.
- The release script refuses a build that has not passed its browser tests, or whose source changed since. Tests leave a `.bdb-tested` record, which git ignores.
- Rooms that are only scenery, with no secrets, pass the standard tests.

Static-first rendering
- The player renderer uses a 1080p backing buffer without depth or multisampling. Static floors keep their lit floor and shadows and reuse them until something that lights them changes.
- Stationary torches, braziers, candles and lamps (`environmentLights`) share one baked flicker. Puzzle and cue lights (`lights`) are shaded live while a mechanism moves, then join the bake as steady light once it settles; hover changes refresh it.
- A room declares `animating()` while something it authored is still moving; otherwise the page draws only when something changes. Decorative flames, glows, motes and ambient ripples (`atmosphere`) draw at about 30 frames per second, and only while in view. Interaction asks for a frame at once, expired particles stop waking the renderer, and a hidden player window stops drawing.
- Clear weather is still, snow is stationary outdoor cover, and storms keep outdoor rain and lightning. Fog keeps its feathered reveal edges with a stationary veil.
- Memory in this release: changing floors released the previous floor's artwork and transient buffers. Prepared scene residency in the unreleased engine supersedes that artwork lifetime. Effect masks share one empty material texture. The Entire Map stays at or below the player map's resolution.
- The maintained examples and synthetic scenes follow these rules. At rest each draws at about 30 frames per second instead of 60 and shades its floor only when its lighting changes. Their artwork, mechanics and puzzles are unchanged; torch light keeps its flicker through the shared bake, and slow pulses on puzzle lights are steady.
- Tidewell: a beam that has reached its end counts as at rest, so a well solved by the players no longer keeps drawing at full rate.
- Standard tests, on every floor of every dungeon: each room that moves declares `animating()`; once settled, the page paints at most 36 times a second and does not shade the floor again. `d.idle()` checks the same after a solve. The skill's instructions, API reference and sample room teach these rules.
- Golden regression: the rebuilt Shadow Temple's lit frame is compared using the golden page's own flickering light rig, since the example now bakes its torches. Map, sprites and engine lighting must still match exactly.
- Frozen releases keep their original builds.

Large floors
- A floor may set `size:[w,h]`. Up to the area of 1920 x 1080 it is painted whole, exactly as before; larger floors are tiled automatically, with no settings. The golden regression and every existing dungeon are unchanged.
- A tiled floor is painted once at low resolution (at most 2048 pixels across) for the fitted view and the DM's Entire Map, and the walls are recorded in that pass. Closer in, it is drawn from 512-pixel tiles at the resolution the zoom needs; tiles in view are painted first, once the view has been still for 120 ms, the ring around the view is painted ahead in spare moments, and the least recently seen are freed once tile memory reaches one and a half times what the window can show. Tiles on screen are never freed.
- Tiles repaint identically and join without seams: `region()` lets a tile skip what it cannot see while the random numbers carry on as if it had painted it, and each tile is painted on the processor with 128 units of ground around it so blurred shadows are complete. The library's ground painters, `art()` and paint code that follows the Large floors rules in `engine-api.md` work unchanged.
- The canvases of a tiled floor fill the window but, as on standard floors, hold no more pixels than 1920 x 1080. A hidden player page paints no tiles. A light whose radius grows where it stands gets a new shadow area.
- On a tiled floor lighting, shadows, fog, sky, weather, grid, effects and clicks follow the view. Only lights that reach the view count, and when more than 32 do, those reaching revealed rooms nearest the middle are kept. Shadow masks are cached per light.
- Finished tiles are also kept in system memory as lossless images (WebP, or PNG where WebP is not exact), up to 128 MB, about 400 tiles. Returning to a place decodes and uploads them off the main thread instead of painting them again: a view fills in about 0.3 s instead of 12 s. Colour and material come back exactly, in Chrome and Firefox.
- A tile's pixels are read straight from the canvas it was painted on, instead of being copied through a GPU canvas; this also lowered Chrome's own GPU memory on a 64-chamber floor from about 690 to 385 MB.
- Rooms, fog, doors and puzzles never depend on which tiles are loaded; a lever can light a seal at the far end of an unloaded floor.
- `scripts/tiles-regression.mjs` (run by `all.mjs`) and `scripts/scale-benchmark.mjs`, on generated 4- to 64-chamber floors (`scripts/fixtures/scale.mjs`). Design and measurements: `references/large-floors.md`.

Reusable artwork
- Repeated scenery is painted once as a few high-quality variants and reused: rocks and boulders, rubble, bones, flagstones, cobbles, wall blocks, mushrooms, trees, ferns, bushes, flowers, stumps, logs, barrels, crates, sacks, urns, stools, chairs, papers, candles and torches. Meadow and leaf-litter detail become seamless ground textures anchored to the world. Each kind has a fixed number of variants (3 to 10); placement turns, mirrors and scales them. Colour, material and lighting are kept.
- A kind's variants are made only when a floor first uses it, so a dungeon makes nothing it does not show. On the 64-chamber test floor: 127 variants, 16 MB; on the woodland: 49 variants and 2 textures, 28 MB.
- Cast shadows are kept apart from the sprites and always fall the same way, so a turned or mirrored rock keeps consistent light.
- On by default on tiled floors; `reuse:true` turns it on for a whole floor, and `place(...,{unique:true})` paints one piece on its own. Whole floors without the flag paint exactly as before, so the golden regression and every existing dungeon are unchanged. Room shapes, centrepieces, mechanisms and bespoke art stay procedural.
- A tile at full detail now takes 60 ms in Chrome and 91 ms in Firefox on the 64-chamber floor, instead of about 440 ms; a view fills in 1.5-1.7 s in Chrome and 3.6-4.7 s in Firefox, instead of 12-16 s. The woodland went from 1.2 s a tile to 87-129 ms. Full measurements: `references/large-floors.md`.
- `scripts/reuse-regression.mjs` (run by `all.mjs`): nothing is made on whole floors, the library stays bounded, results do not depend on painting order, shadows stay consistent, and reuse is at least three times faster than painting. `scale-benchmark.mjs --wild` and `--painted`.

Map and adventure import
- `scripts/trace-map.mjs` traces a battle-map image into a dungeon's geometry: cave outline, water, coloured floors and sand as smoothed loops in map units, and, from one seed point per area label, each area as whole squares for a room's `shape`, reaching into the rock around it. It writes an overlay of the result on the image for checking. The image itself never goes into the page.
- `scripts/read-adventure.mjs` reads a Beholden adventure export into an authoring record: the notes by area and the adventure-wide notes, with encounters and treasure named only. Statistics, treasure values and combat stay in Beholden.
- A dungeon's `data/` folder is built into the page as `DATA`; builds without one are unchanged.
- `scale-benchmark.mjs --dungeon <folder>` measures a real dungeon.

Test driver
- The standard DM-button check clicked in map units, which missed the button on a large floor; it now clicks in window pixels (`tapScreen`). The DM Fit check compares the camera itself, since a tiled floor moves its camera without a CSS transform.

Housekeeping
- The golden Shadow Temple page moved from `examples/` to `scripts/fixtures/golden/`, beside the regression test that uses it. Examples hold only current dungeons that follow the current rendering rules.
- Frozen releases are history and regression material only: the skill's instructions and library guide say never to read or copy them for new work.
- Superseded prototypes, earlier comparison builds and temporary diagnostics were removed.

## 0.1.7 (2026-12-14)
- Weather for every place under the open sky: Clear, Rain, Snow, Thunderstorm. One row in the DM window below Day / Night, shown only where there is sky; it changes the player screen at once and is saved with the dungeon. Reset Dungeon returns to the starting weather.
- Rain and snow are drawn in the world, lit by the sun, moon and lightning, and fall only under open sky; with `sky.cover` they land on a roof while it is on. Rain wets and darkens the ground with a sheen; snow settles in drifts; both fade after. Clouds dim the sun and moon; indoor lighting is unchanged.
- Thunderstorms: wind-driven rain and lightning flashes every few seconds that light the land and reach indoors through windows and open doors.
- Optional `sky:{cover, weather}`. Dungeons without `sky` are unchanged; the golden regression still matches.
- Day / Night is now one button, labelled with the current time.
- Start-up: the map appears the moment it is painted, with no delay or fade. Every shader is compiled in parallel while the art is painted, instead of each one blocking the first frame that uses it.
- Removed the DM buttons for doors the players open on the map; "Secret door found" stays.

## 0.1.6 (2026-12-14)
- Everything comes back after closing the browser, with no Save or Load: rooms' state (doors, secret doors, puzzles), current room and floor, fog, the DM log, day or night, light levels, grid visibility, zoom and map position. Saved on every change under the dungeon's own key.
- Reset Dungeon in every DM window: asks first (Yes / Cancel), then restores the authored state, including time of day, light, grid and view. Per-room and per-floor Reset stay.
- Tests: `restartBrowser()` closes and restarts the real browser on the same profile; `open(file)` visits another dungeon in the same browser. Every dungeon's standard tests check that Reset Dungeon asks first.

## 0.1.5 (2026-12-14)
- Day and night: floors or rooms under the open sky set `sky:{indoors,windows}`. One DM switch, Day / Night, for the whole dungeon, kept through a refresh.
- Sun and moon are directional lights in the material shader, with skylight, out of doors. Indoors stays lit as by day (assumed lamps and fittings, set by the DM's light level); sun or moon also falls in through windows and open doors, clipped by walls. Not a brightness change or overlay.
- No loading title: the page is plain dark for the moment the map takes to paint (errors still show there).
- DM window: "Hide clue" appears only while a clue is shown. The cottage's DM window keeps only the roof; players use the door and hearth on the map.
- `lampLit(x,y)`: ordinary lamps out of doors go out by day and light at night. Hearths, magic and puzzle lights are unaffected.
- `{sky:1}` on a sprite (roofs) takes the open sky and ignores wall shading beneath it.
- Underground floors and dungeons without `sky` are unchanged; the golden regression still matches.
- Day and night were tested on a cottage with indoor hearth light and outdoor fireflies after dark.

## 0.1.4 (2026-12-14)
- Fog of war: floors with `fog:true` cover each unrevealed room with a dark, drifting veil. The DM window gives every room Reveal/Conceal, effective on the player screen at once and kept through a refresh. Clicks in the fog do nothing.
- Light and sight occlusion: floors with `occlusion:true` stop light at walls and closed doors (one mask per light, redrawn only when a light or door moves). Rooms declare `doors()`; an open door lets light through, and opening it reveals the whole room beyond.
- Secret doors: walls can be painted without blocking (`occlude:false`) and their blocking lines recorded with a gap (`occludeRun`), so a secret door is indistinguishable from the wall until the DM marks it found. New `wallSlab` for the sliding stone.
- Floors without `fog` or `occlusion` are unchanged; the golden regression still matches.

## 0.1.3 (2026-12-14)
- Ordinary indoor and outdoor places. New `library/countryside.js`: grass, forest floor, dirt paths, wattle fences, garden beds and crops, broadleaf and fir trees, ferns, flowers, stumps, logs; timber-framed cottage walls, windows with glowing glass, an open hearth with coals, a chimney, a thatched roof sprite that can be lifted, a dresser, woodpile, water butt and lantern.
- New effect: `smoke`.
- No title screen: the page opens straight onto the map (the title shows only while the map is painted). A DM button at the bottom left opens the DM window; Shift+D still works. Both button groups appear when the mouse moves.
- Otherwise the engine, the DM window and the runtime are unchanged; the golden regression still matches.

## 0.1.2 (2026-12-14)
- Floors: `floors:[...]` and `room.floor`. The rooms of a floor share one map and are painted, lit, drawn and played together; each keeps its own state, animation, artwork and hover. Underground floors have `level` below 0.
- Across rooms: `roomState(id)` and `inRoom(id,fn)`; timers and clicks run as their own room.
- Navigation: another floor, or a separate room, appears at once, with no fade. DM window: floor buttons, each chamber's own controls and Reset, Reset this floor, and a light level per floor. Single rooms show none of these.
- Removed from the DM window at the user's request: zoom, pan, the square-size readout, the player screen size and 1-inch squares. Fit map stays, beside Grid. Wheel zoom and right-drag on the player screen stay.
- Rooms without `floors` work exactly as before; the golden regression still matches.
- The build names a page after the dungeon's id, not the first room's.
- Example of the Phase 2 acceptance test: `dungeons/sunken-shrine`.

## 0.1.1 (2026-12-14)
Built on the restored 0.1.0. Painting, lighting, effects and interactions are unchanged; `scripts/regression.mjs` still matches the original.
- Consistent physical scale: one 5-ft square is 60 units everywhere, and "1-inch squares" shows it at one inch on the player screen. The DM enters that screen's size once per computer.
- Pan and zoom: mouse wheel at the pointer, right-drag, arrow keys, + and -. The left button stays with the dungeon.
- Fit map: `0`, a button on the player screen and in the DM window. Fit is the default and looks exactly as before.
- Grid toggle as before (G, player button, DM window).
- DM window: one row of view controls and the screen-size box. Its zoom, pan, fit and grid act on the player screen at once; the tests prove it.
- Messages, clue cards and fades are not zoomed with the map.
- Test screenshots go to the system temp folder and are replaced on every run; test builds and stale test browsers are removed automatically.

## 0.1.0 (2026-12-14)
- Engine extracted from Shadow Temple Room 1. `scripts/regression.mjs` checks that the map, sprites and lit frame still match the original.
- Added: sprite rotation and transparency, masked effects (water, lava, portal, shield, rays, caustics), lightning, ripples, motes, image import, several rooms per file, a title screen naming Shift+D, and a private DM log.
- Library: ground, walls at any angle, stairs, furniture and dressing, puzzle mechanisms, glyphs.
- References: Shadow Temple v1.0 (frozen original) and v1.1 (damage visible only to the DM), and The Tidewell.
