# Changelog

Version numbers were corrected on 2026-12-14: pages built earlier say 1.0.0 (meaning 0.1.0) or 1.1.0 (meaning 0.1.1). Frozen releases keep their original text.

## Unreleased
- The player renderer uses a 1080p backing buffer without depth or multisampling. Static floors reuse their material-aware illumination and shadow caches. Ordinary stationary lights share a baked pulse, and encounter lighting remains independently controlled.
- Decorative effects render at about 30 frames per second. Interaction requests an immediate frame, temporary particles stop waking the renderer after expiry, and hidden player windows suspend continuous drawing. Entire Map refreshes when its inputs change.
- Clear weather is still, snow is stationary outdoor cover, and storms retain outdoor rain and lightning. Fog keeps its feathered reveal edges with a stationary veil.
- Validated in Hidden Shrine and Woodland Cottage. Frozen releases retain their original builds.

## 0.1.8 (2026-12-14)
- Entire Map in the DM window, on any floor of more than one room. It shows the whole current floor with the fog lifted, concealed rooms and secret passages included. Revealed rooms are bright with a solid green outline; concealed rooms are dimmed and hatched, with a dashed orange outline. Each is labelled.
- Click a room on the Entire Map to reveal or conceal it; the player screen changes at once. Opening or using it never moves the player camera. It follows the floor chosen with the existing floor buttons and uses the existing artwork, room shapes and fog.
- Single-room dungeons have no Entire Map button (checked in every dungeon's standard tests).
- Acceptance test: `dungeons/hidden-shrine`.

## 0.1.7 (2026-12-14)
- Weather for every place under the open sky: Clear, Rain, Snow, Thunderstorm. One row in the DM window below Day / Night, shown only where there is sky; it changes the player screen at once and is saved with the dungeon. Reset Dungeon returns to the starting weather.
- Rain and snow are drawn in the world, lit by the sun, moon and lightning, and fall only under open sky; with `sky.cover` they land on a roof while it is on. Rain wets and darkens the ground with a sheen; snow settles in drifts; both fade after. Clouds dim the sun and moon; indoor lighting is unchanged.
- Thunderstorms: wind-driven rain and lightning flashes every few seconds that light the land and reach indoors through windows and open doors.
- Optional `sky:{cover, weather}`. Dungeons without `sky` are unchanged; the golden regression still matches.
- Acceptance test: `dungeons/woodland-cottage`; the Phase 6 cottage is frozen as `releases/woodland-cottage-v3.html`.
- Day / Night is now one button, labelled with the current time.
- Start-up: the map appears the moment it is painted, with no delay or fade. Every shader is compiled in parallel while the art is painted, instead of each one blocking the first frame that uses it.
- Hidden Shrine: removed the DM buttons for doors the players open on the map; "Secret door found" stays.

## 0.1.6 (2026-12-14)
- Everything comes back after closing the browser, with no Save or Load: rooms' state (doors, secret doors, puzzles), current room and floor, fog, the DM log, day or night, light levels, grid visibility, zoom and map position. Saved on every change under the dungeon's own key.
- Reset Dungeon in every DM window: asks first (Yes / Cancel), then restores the authored state, including time of day, light, grid and view. Per-room and per-floor Reset stay.
- Tests: `restartBrowser()` closes and restarts the real browser on the same profile; `open(file)` visits another dungeon in the same browser. Every dungeon's standard tests check that Reset Dungeon asks first.
- Acceptance test: `dungeons/hidden-shrine`.

## 0.1.5 (2026-12-14)
- Day and night: floors or rooms under the open sky set `sky:{indoors,windows}`. One DM switch, Day / Night, for the whole dungeon, kept through a refresh.
- Sun and moon are directional lights in the material shader, with skylight, out of doors. Indoors stays lit as by day (assumed lamps and fittings, set by the DM's light level); sun or moon also falls in through windows and open doors, clipped by walls. Not a brightness change or overlay.
- No loading title: the page is plain dark for the moment the map takes to paint (errors still show there).
- DM window: "Hide clue" appears only while a clue is shown. The cottage's DM window keeps only the roof; players use the door and hearth on the map.
- `lampLit(x,y)`: ordinary lamps out of doors go out by day and light at night. Hearths, magic and puzzle lights are unaffected.
- `{sky:1}` on a sprite (roofs) takes the open sky and ignores wall shading beneath it.
- Underground floors and dungeons without `sky` are unchanged; the golden regression still matches.
- Acceptance test: `dungeons/woodland-cottage` now has day and night, the hearth light kept inside its walls, and fireflies only after dark. The approved original is frozen as `releases/woodland-cottage-v1.html`; this version is v2.

## 0.1.4 (2026-12-14)
- Fog of war: floors with `fog:true` cover each unrevealed room with a dark, drifting veil. The DM window gives every room Reveal/Conceal, effective on the player screen at once and kept through a refresh. Clicks in the fog do nothing.
- Light and sight occlusion: floors with `occlusion:true` stop light at walls and closed doors (one mask per light, redrawn only when a light or door moves). Rooms declare `doors()`; an open door lets light through, and opening it reveals the whole room beyond.
- Secret doors: walls can be painted without blocking (`occlude:false`) and their blocking lines recorded with a gap (`occludeRun`), so a secret door is indistinguishable from the wall until the DM marks it found. New `wallSlab` for the sliding stone.
- Floors without `fog` or `occlusion` are unchanged; the golden regression still matches.
- Example of the Phase 4 acceptance test: `dungeons/hidden-shrine`.

## 0.1.3 (2026-12-14)
- Ordinary indoor and outdoor places. New `library/countryside.js`: grass, forest floor, dirt paths, wattle fences, garden beds and crops, broadleaf and fir trees, ferns, flowers, stumps, logs; timber-framed cottage walls, windows with glowing glass, an open hearth with coals, a chimney, a thatched roof sprite that can be lifted, a dresser, woodpile, water butt and lantern.
- New effect: `smoke`.
- No title screen: the page opens straight onto the map (the title shows only while the map is painted). A DM button at the bottom left opens the DM window; Shift+D still works. Both button groups appear when the mouse moves.
- Otherwise the engine, the DM window and the runtime are unchanged; the golden regression still matches.
- Example of the Phase 3 acceptance test: `dungeons/woodland-cottage`.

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
