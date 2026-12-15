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
- **Fog of war and secrets:** when players should not see the whole map, turn on fog and occlusion for the floor: the DM reveals rooms, walls and closed doors stop light and sight, and secret doors look like wall until the DM marks them found. On floors of several rooms, the DM window's Entire Map shows the whole floor, fog lifted, and reveals or conceals a room on click. See Fog of war and occlusion in `references/engine-api.md`.
- **Day and night:** places under the open sky get one DM switch between sunlight and moonlight; lamps out of doors light themselves at night; light reaches indoors through windows and open doors. See Day and night in `references/engine-api.md`.
- **Weather:** the same places get one DM selector, Clear / Rain / Snow / Thunderstorm. Rain wets exposed surfaces, snow applies stationary cover, and storms add lightning. See Weather in `references/engine-api.md`.
- **Damage, saves and DCs are for the DM only.** Use `dmLog()`. Players get the blast, the shake and the words, never numbers.
- **The page opens straight onto the map.** The DM screen opens from the DM button at the bottom left, or Shift+D. The engine does this; keep it.
- This is not an app, an editor, or part of the Beholden software. No servers, accounts, frameworks or packages.

## Workflow

**1. Interpret.** List the objects players touch, what each does, the hidden state, the win condition, every failure and its cost, and what the DM will want to override. Fill small gaps with good DM judgement and tell the user what you chose. Ask only when an answer would change the whole design.

**2. Compose.** Decide the room's shape, focal point, palette (two or three dominant colours, one accent), light sources, and what moves while nobody touches anything. Choose a silhouette that suits this place; do not default to the two-wing temple or the octagon. The canvas is 1920 x 1080, with 60 units per 5-ft square. Write the coordinates down first.

**3. Gather artwork.** Open `library/gallery-props.png`, `library/gallery-mechanisms.png` and `library/gallery-countryside.png` to see what exists. Read `references/art-direction.md` for how the look is made. Expect to paint new pieces: each dungeon should have a few objects drawn only for it, above all its centrepiece.

**4. Build.** Create `dungeons/<slug>/` in the user's project (not inside this skill) with `dungeon.js`, and optionally `dungeon.css`, `library.js` (new drawing code) and `assets/` (images). `references/engine-api.md` has the full interface and a starting skeleton. Read `examples/tidewell/dungeon.js` for a compact complete example, and `references/mechanics.md` for proven puzzle patterns.

**5. Implement the real mechanics.** If the beam bends, trace the beam. If weights balance, add them up. Keep rules in small plain functions separate from drawing, so they can be tested exhaustively.

**6. Give every action a visible consequence within a fraction of a second:** movement, light, particles, a ripple, a shake. Failure should look dramatic; success should change the room.

**7. DM window.** Show the solution, live state, a control for every puzzle element, solve and undo, and the clues. List phrases unique to the solution in `secrets`, so the tests can prove they never reach the player page.

**8. Test.** Write `dungeons/<slug>/test.mjs`, then run `node <this skill>/scripts/test.mjs dungeons/<slug>`. It builds the file, plays it in a real browser and saves screenshots. Cover the solution, each kind of wrong answer, tempting shortcuts, reset mid-action, overrides and refresh. When the state space is small enough, try every combination and assert that only the intended solutions win. See `references/testing.md`.

**9. Look at the screenshots.** Open every image in the folder the test names at the end (`<temp>/bdb-shots/<slug>/`) and judge it against `references/visual-quality.md`. Passing tests say nothing about beauty. Both reference dungeons needed visual fixes after their first render, so expect to find some and correct them.

**10. Deliver.** `node <this skill>/scripts/release.mjs dungeons/<slug>` freezes a numbered copy that later work cannot alter. Tell the user where it is, how to play it, the solution, any rules you invented, and anything you could not test.

**11. Give back.** If you made something reusable, offer to add it to the library, following `references/growing-the-library.md`.

## Things that go wrong
- **Flat stickers.** An object painted without its material pass gets no relief from the lights. Use `stone`, `wood`, `cloth` or `metal`, or pass a `mat()` to `fill` and `ink`.
- **Baked movers.** Anything that moves, glows on demand or disappears must be a sprite drawn in `draw()`, not painted into the map.
- **Decorative flicker.** Author stationary torch and candle illumination at its base brightness in `environmentLights(t)`. Eligible floors bake the shared pulse and composite it independently of flame motion. Keep cue-driven or moving lights in `lights(t)` and moving flame or particle artwork in `fx(t,dt)`. Paint architecture and stationary furniture once into the floor's color and material textures. See Lights in `references/engine-api.md`.
- **Static by default.** Paint walls, terrain, vegetation, furniture and their material relief into the reusable floor. Use the lower-cadence `atmosphere(t,dt)` hook for localized ambient flames when they add to the scene. Keep immediate mechanisms and encounter effects on the regular animation hooks, and use `animating()` for a mechanism that comes to rest. Author particles for a purpose and let them expire. Clear weather is still, snow is static outdoor cover, and rain and storms animate only where the sky reaches.
- **Stale timers.** Use `later()`, never `setTimeout`: reset and room changes cancel it.
- **Lost state.** Facts go in `S`, followed by `save()`. Animation values go in `anim`.
- **Too dark to play.** Moody is good, but players must read every square. Check the centre of the room.
- **Simplifying the engine.** The lighting and painting code is dense on purpose. If you change `engine/` or `library/`, run `node scripts/all.mjs`, which proves the original room still renders as it did.

## Files
| Path | What it is |
|---|---|
| `engine/` | Painter, image import, lighting, particles, core, page shell |
| `library/` | Architecture, props, mechanisms, glyphs, countryside (outdoors and cottages); gallery images |
| `references/engine-api.md` | Every function, the room interface, a skeleton |
| `references/art-direction.md` | How the look is made; recipes for new materials and objects |
| `references/mechanics.md` | Interaction and puzzle patterns |
| `references/visual-quality.md` | Checklist for judging screenshots |
| `references/testing.md` | The browser test driver |
| `references/growing-the-library.md` | Adding art, importing licensed images, versioning |
| `examples/shadow-temple/v1.0-golden/` | The original room. Never edit it |
| `examples/shadow-temple/v1.1/`, `examples/tidewell/` | Source and tests of two finished dungeons |
| `examples/gallery/` | Source of the gallery images; also shows a two-room dungeon |

Needs Node 22 or newer and Chrome, Edge or Chromium. If no browser is available, still build, check the logic in Node, and say plainly that the visuals were not tested.
