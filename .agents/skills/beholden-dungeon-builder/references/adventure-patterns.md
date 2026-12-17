# Building a large adventure

Patterns and traps from multi-floor adventures (first written after Dalamere: four floors, two linked puzzles, a permanent collapse and a town). Read this before starting anything with more than one floor, a puzzle shared between rooms, or a place that changes for good. Puzzle basics are in `mechanics.md`; the API is in `engine-api.md`.

Contents: Plan before painting · Permanent transformation · Shared and linked puzzle state · Drawing techniques · Settlements · DM controls and resets · Traps that cost a test cycle · Testing a long adventure

## Plan before painting
Most lost time comes from decisions made late. Settle these on paper first:
- **Floor sizes.** Size each floor to the design. Larger floors are tiled automatically and that is meant to be invisible: Dalamere's temple floors were measured both ways (1560 x 1260 painted whole, 1920 x 1260 tiled) and passed the same 126-check test at the same frame rate. Do not shrink or reshape a layout to stay untiled; see Large floors in `engine-api.md` for the few rules tiled paint code follows.
- **The 60-unit grid.** Put walls, door lines, tracks and puzzle positions on multiples of 60 (or 30) before writing code. Moving a wall later means moving its doors, occluders, room shapes and hits.
- **Room shapes.** Each room's `shape` is what Reveal uncovers. Write shapes, door gaps and corridors as named rectangles at the top of `dungeon.js` and derive everything else from them.
- **Mirrored halves.** Draw one half, then derive the other: `const mx=x=>FW-x`. A wall run must also be reversed, because walls keep the room on the right: `const mirrorRun=run=>run.map(([x,y])=>[FW-x,y]).reverse()`.
- **Artwork list.** Run `node <skill>/scripts/find-asset.mjs <words>` for every object on the list before painting anything bespoke. It reads the live manifest and prints the exact call, so you know which ids are props (`place`) and which are assemblies (`paintAssetPart`, `assetSprite`).

## Permanent transformation
To change a place for good (a collapse, a flood, a merge) while keeping what the players did, make the changed place **a second floor painted in advance**, not a repaint of the first.

1. Paint both versions as separate floors (`temple`, `merged`). Give the second its own rooms (`mSanctum`...) whose `draw` reads the first's state with `roomState()`. Solved stays solved because there is only one source of truth.
2. Keep the change itself as a saved fact in the room that causes it: `S.collapsed=true;save()`, readable everywhere as `const collapsed=()=>!!roomState('sanctum').collapsed`.
3. Play the transition in the old floor (shakes, bursts, surge), then move: `later(4000,()=>{arriving=true;goTo('mSanctum')})`. `arriving` is a plain variable, not state: it only tells the arrival room to play its flash once.
4. **Redirect stale entrances.** In the old floor's first room, `enter(){ if(collapsed()&&!arriving){ later(30,()=>goTo(twin[ALL.room]||'mStart')); return } ... }`. Every way back (portal, stairs, DM floor buttons, a refresh, a restart) lands in the new version. Route doors with `goTo(collapsed()?'mOpposites':'opposites')` as well, so nobody sees the redirect.
5. **Warm the next floor.** `prepareFloor('merged')` in the old floor's `enter` paints the second floor in the background, so the move after the transition is instant. Check it in the test: `d.ev("SCENE_ART.entries.has('merged')")`.
6. Give the DM `restore` (clear the flag, go back) and `collapse` (skip the sequence) on both floors.

The old floor stays in the file, unreachable to players, so restoring costs nothing.

## Shared and linked puzzle state
- **Mirrored twins:** store one value and derive both: West position `p`, East `-p`. A drag on either moves the same `S.pos[i]`, so they can never disagree.
- **Counterparts by index:** with eight objects in two sets of four, the counterpart of `id` is `id^4` and its element is `id%4`. Echo effects come free: `echoGoal=id=>S.held.includes(id^4)&&!S.held.includes(id)?1:0`.
- **Ownership by order:** when one object exists in two places but only the first use counts, stamp each placement with a counter (`S.ord[v+c]=++S.n`) and derive ownership: the earlier stamp wins. Removing it deletes the stamp. No "owner" field can go stale.
- **Gauges from a pure function:** a gate, needle or water level eases toward `goal(S)`, a plain function of the state (`gateGoal(S,'W')`). `enter`, `update` and `animating` all call the same function, and the test can call it in `d.ev`.
- **Judging after a delay:** keep the timer handle (`judging=later(900,judge)`), `cancel` it in resets and overrides, and in `enter()` re-start any judgement a refresh interrupted (three items placed, no verdict yet).
- **Damage the DM can trust:** roll the dice in the rule, log `roll('2d12')` to `dmLog` and a short history in `S.log`, and show what the next failure will cost. Escalating dice from a failure count are a table (`[1,2,4][min(n,3)-1]`d6), not a formula, so the cap is obvious.

## Drawing techniques
- **A doubled or unstable object:** draw the same sprite two or three times in `draw(t)` at offsets that drift with `Math.sin(t*k)`, alpha .6 to .8. Time-based motion in `draw` runs on the decorative frames and does not keep the page at full rate.
- **Ghost or weightless version:** make a second sprite by drawing the first, then `globalCompositeOperation='source-atop'` and a translucent grey-violet fill. `'saturation'` and similar modes also paint the transparent area and give a box.
- **Hanging chain or rope:** stack short `put()` segments along the line with `rot`. `draw(sprite,x,y,w,h)` stretches the image instead of turning it.
- **Translucent barrier:** leave a slot in the wall with no occluder and draw a veil effect across it in `draw`. Players see through and cannot walk through; the DM opens it by state.
- **Ships, boats, floating rocks:** sprites in `draw` with a slow bob (`Math.sin(t*.6+i)*3`); `animating()` can stay false.
- **Fixture flames:** `assetFixturePoints('wallTorch','flames',x,y,{rot})` gives the flame points for `atmosphere`; put one `environmentLights` light per fixture. `wallTorch` rot is 0 on a top wall, `-TAU/4` on a left wall, `TAU/4` on a right wall.

## Settlements
A town reads as a town from above when it has: cobbled streets wider than two squares, roofs (not floor plans) for most buildings, one open square with a focal object (well, fountain, statue), market stalls along an edge, and edge-of-map context (pier, wall, cliff). Keep the people to the DM. Order: ground, streets, building footprints with drop shadows, roofs, street furniture (benches, notice board, lanterns), then sprites that move. Lanterns are lights: plan their count against the 32-light limit with the other floors' lights.

## DM controls and resets
- The engine's per-room **Reset** restores `state()` and **re-fogs** the room, and fogged rooms drop out of `allHits()`. For a puzzle the players have already found, add a `resetPuzzle` command that does `Object.assign(S,room.state());save()` and leaves fog alone.
- **Reset Dungeon** restores every room but does not move the players' view; follow it with a floor button.
- DM buttons on a floor with **more than one room** are addressed `room>command`; on a single-room floor just `command`. Floor buttons are `floor:i`.
- Overrides must cancel pending judgements and drags (`cancel(timer); anim.drag=null`).

## Traps that cost a test cycle
| Symptom | Cause | Fix |
|---|---|---|
| `No prop called masonryArch` | assemblies are not props | `paintAssetPart(L,id,part,x,y,{variant,rot})`, `assetSprite(id,part)`; `find-asset.mjs` prints the call |
| crash in `meadow` on `tone[2]` | needs three tones | `tone:[a,b,c]` |
| `Identifier 'KEY' has already been declared` | reserved name | check Reserved names in `engine-api.md` before naming constants |
| `No DM button room>cmd` | single-room floor has no prefix | `d.dm('cmd')` |
| hits vanish after a DM Reset | Reset re-fogs | `resetPuzzle` that keeps the reveal |
| a sprite looks stretched | `draw` stretches | `put` with `rot`, or a sprite drawn at the angle |
| a ghost sprite becomes a box | blend mode fills transparency | `source-atop` |
| a wall is invisible or inside out | run drawn anticlockwise | room on the right; reverse mirrored runs |
| a log check passes for the wrong reason | `ALL.log` holds unrelated entries | filter by a word only your rule writes |
| a fixed-size helper overlaps its neighbour | can't pass `scale` | `at(L,x,y,()=>helper(L,0,0,{...}),0,.8)`, dividing its unit options by .8 |

## Testing a long adventure
- Write rule checks first and exhaustively, in Node or `d.ev`: every combination of a 4-of-8 or 3-of-6 choice is a few hundred cases and catches more than playthroughs.
- Then one playthrough in order, with each failure, a refresh in the middle of a judgement, a reset in the middle of a judgement, the overrides, a browser restart, backtracking through every entrance after a permanent change, and `d.idle()` on each settled floor.
- Run `--isolated` while iterating; the non-isolated run writes the page and the test proof, so make it last.
- Open every screenshot: each Dalamere floor needed two or three visual rounds (unreadable pelts, flat roofs, a faint doorway, overlapping tracks, a hedge-like path) that no check catches.
- **Gauntlet authoring traps (now enforced where possible):** use `sky.indoors` (never `inside`) and explicit `sky.windows`; extend interior floors 42 units beneath exterior window frames; paint 42-thick interior partitions *after* adjacent rooms' floors so planks never overwrite walls; use `hingeDoorLeaf` + `swingDoubleDoor` for hinged doors and `carvedStaircase` for readable `UP`/`DN` stairs; hide overhead chandeliers by default while keeping light emitters active; gate secret doors, walls, and hidden stairs behind 3 states (`undiscovered` / `discovered` / `opened`) with zero `hits()` before discovery; bump `stateVersion` whenever default `S` fields change; pass a CSS colour string and optional `clip: [cx, cy, r]` to `ripple()`.
