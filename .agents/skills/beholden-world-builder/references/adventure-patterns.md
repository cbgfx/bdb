# Building a large adventure

First decide what is one place. Each place is its own `.bwb` and the story between them is a `.bwa` ([runtime.md](runtime.md), Adventures). What follows is for one map with several floors.

Patterns and traps from multi-floor adventures. Read this before starting anything with more than one floor, a puzzle shared between rooms, or a place that changes for good. Puzzle basics are in `mechanics.md`; the API is in `engine-api.md`.

Contents: Plan before painting · Permanent transformation · Shared and linked puzzle state · Drawing techniques · Settlements · DM controls and resets · Traps that cost a test cycle · Testing a long adventure

## Plan before painting
Most lost time comes from decisions made late. Settle these on paper first:
- **Floor sizes.** Size each floor to the design. Larger floors are tiled automatically and that is meant to be invisible: Test floors were measured both ways (1560 x 1260 painted whole, 1920 x 1260 tiled) and passed the same 126-check test at the same frame rate. Do not shrink or reshape a layout to stay untiled; see Large floors in `engine-api.md` for the few rules tiled paint code follows.
- **The 60-unit grid.** Put walls, door lines, tracks and puzzle positions on multiples of 60 (or 30) before writing code. Moving a wall later means moving its doors, occluders, room shapes and hits.
- **Room shapes.** Each room's `shape` is what Reveal uncovers. Write shapes, door gaps and corridors as named rectangles at the top of `dungeon.js` and derive everything else from them.
- **Mirrored halves.** Draw one half, then derive the other: `const mx=x=>FW-x`. A wall run must also be reversed, because walls keep the room on the right: `const mirrorRun=run=>run.map(([x,y])=>[FW-x,y]).reverse()`.
- **Artwork list.** Run `node <skill>/scripts/find-asset.mjs <words>` for every object on the list before painting anything bespoke. It reads the live manifest and prints the exact call, so you know which ids are props (`place`) and which are assemblies (`paintAssetPart`, `assetSprite`).

## Permanent transformation
To change a place for good (a collapse, a flood, a merge) while keeping what the players did, make the changed place **a second floor painted in advance**, not a repaint of the first.

1. Paint both versions as separate floors (`before`, `after`). Give the second its own rooms (`afterHall`) whose `draw` reads the first's state with `roomState()`. Solved stays solved because there is only one source of truth.
2. Keep the change itself as a saved fact in the room that causes it: `S.collapsed=true;save()`, readable everywhere as `const collapsed=()=>!!roomState('triggerRoom').collapsed`.
3. Play the transition in the old floor (shakes, bursts, surge), then move: `later(4000,()=>{arriving=true;goTo('afterHall')})`. `arriving` is a plain variable, not state: it only tells the arrival room to play its flash once.
4. **Redirect stale entrances.** In the old floor's first room, `enter(){ if(collapsed()&&!arriving){ later(30,()=>goTo(twin[ALL.room]||'afterEntry')); return } ... }`. Every way back (portal, stairs, DM floor buttons, a refresh, a restart) lands in the new version. Route doors with `goTo(collapsed()?'afterEntry':'beforeEntry')` as well, so nobody sees the redirect.
5. **Warm the next floor.** `prepareFloor('after')` in the old floor's `enter` paints the second floor in the background, so the move after the transition is instant. Check it in the test: `d.ev("SCENE_ART.entries.has('after')")`.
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
- **Fixture flames:** paint the fixture and add a lamp where it burns: `"lamps":[{"x":400,"y":320,"flame":true}]`. The flame of a `wallTorch` is 20 units from its centre, away from the wall. `wallTorch` rot is 0 on a top wall, `-TAU/4` on a left wall, `TAU/4` on a right wall.

## Settlements
A town reads as a town from above when it has: lanes that feet and carts have worn, **outskirts building roofs framing the edges of the map with clear lanes left between them** (so the town continues off-screen), one open square with a focal object (well, fountain, statue), market stalls (**always paint crates, barrels and produce baskets *before* `marketStall` so the striped awning overhangs them rather than sitting underneath**), and edge-of-map context (pier, wall, cliff). For harbours and ports, use **real D&D ship dimensions** (`PROPS.astralVessel` is 100 × 25 ft = `1200 × 300` units at `scale: 1` for a full sailing ship; `scale: 0.6` for a 60-ft cutter/tender) and size piers and floor bounds to fit them generously. Keep the people to the DM. Order: ground, streets, building footprints with drop shadows, outskirts & non-enterable roofs, wares/crates, market stalls, street furniture (benches, notice board, lanterns), then sprites that move. Lanterns are lights: plan their count against the 32-light limit with the other floors' lights.

**It grew; nobody planned it.** A neat grid under wall-to-wall cobbles looks like a new housing estate.
- Only the buildings players enter stand on the grid. **All other houses come from `streetHouses`**, which follows the bends of the street and varies size, gap, colour and angle a little. Make the streets bend; the houses follow. Never set or turn a house by hand:
  ```js
  // library.js
  const STREETS=[{pts:[[-60,700],[600,660],[1300,720],[2220,640]],w:150,surface:'cobbles'},{pts:[[980,680],[1010,380],[930,-60]],w:96}];
  const TOWN={seed:3,keep:[[1200,760,400,300]],grass:LAWN};      // keep: the inn, the square, the town wall
  // floors/ground/ground.js:  street(L,STREETS,TOWN);      floors/ground/walls.js:  streetHouses(L,STREETS,TOWN);
  ```
  `hippedRoof` must be in `artwork.json`. A square is a street with `surface:'none'` along its edge, for the houses that face it. Another `seed` gives another town; `houses:'left'` or `'none'` leaves a side open.
- Ground, from the bottom: bare rock or soil, trodden earth (`caveGround`), turf where nobody walks (`meadow` in uneven patches), then `dirtPath` lanes that bend round what was there first. Pave only where someone would have paid for it: before the inn, at the head of a pier, old worn slabs round the well. Give paving a ragged outline.
- Pitch stalls at odd angles with their wares beside them, turned with them (`marketStall` takes `rot` and `goods`). Cargo lies where it was dropped. The focal object stands a little off the middle.
- Roads stay clear from end to end. Compute it instead of judging by eye: `dirtPath` runs through `chaikin(points,4)`, so the real line cuts inside every corner you list. The distance from each prop's edge, wall, roof corner and lamp to that line must be more than half of `w`, plus about 10 units for the grass. A first layout here had 27 things on three roads, though only a few were obvious. Boxes on a pier count too.
- Bushes keep to walls and corners, trees to the turf, flowers to edges.
- Then measure from every entrance, landmark steps included, to the edge of each prop near it: 15 ft clear in a square or street, 10 ft elsewhere. A sign or a barrel against the wall beside the door is fine. Pieces that arrived together (a ruin and a stall, two crates) need a visible gap unless they are stacked on purpose.

## Inns, and any building of two floors
What good inn maps share: one big common room with the bar along the kitchen wall (bottle shelves, a clear square, the counter, stools); the kitchen behind it with its own back door and pantry; a second, quieter hall round a great hearth with long tables; a private dining room; a low platform for a bard; a terrace in the corner of an L; privy, well, kitchen garden, stable. Upstairs: a corridor with a small lounge, a bunk room, rooms of different sizes, one suite with a bath, the innkeeper's room.
- **Lay both floors on one grid.** Put the ground outside, the wall and stair painters and their numbers in `library.js`, and call them from both floors. Stairs, chimneys and outer walls must stand at the same coordinates upstairs and down.
- **Upstairs the outside is still there:** paint the same yard, a little darker, with the roofs of the lower wings, the stable and the privy, and the furniture of an open terrace. Give it a room of its own, `revealed:true`.
- **The stair that climbs north downstairs ends at the north upstairs.** Leave a passage beside it to come back, and a rail round the opening. Lighter treads with dark edges: planks on planks cannot be told apart.
- **The room where a stair arrives is `revealed:true`.** `goTo` changes the floor and reveals nothing: without it the party stands in the dark and no door there can be clicked.
- **Room shapes meet on the grid lines, one unit apart**, so that a door between two rooms lies in neither. The outside is everything but the buildings, or their plan shows from the road. An open arch has nothing that reveals the hall behind it: make both one room with a `shape` of several rectangles.
- **Walls run down the middle of a grid line** (21 units each side). `timberWalls` takes those middle lines as they are; for `walls` and `wallPath` offset the line by 21 and record the middle with `occludeRun`.
- **Paint all walls of a floor in one call.** Called wall by wall, each one throws its shadow over those before it (some turn grey, others stay pale), ends in its own post and overlaps its neighbour instead of joining. Never use `cottageWalls` for partitions: its fieldstone footing belongs outside.
- **Timber partitions in a stone house:** the stone first, then `timberWalls` inside a `clipTo` of the inner face, so the partitions butt against the stone and do not darken it.
- **The door frame matches the wall:** `timberDoorway` in timber, the `jamb` of `swingDoor` in stone.
- **Look at every corner and wall end close up** before showing a building, not only at the whole floor.
- **Small lanes first, the main road last:** each end disappears under the next. An end in the open needs `fade`.
- **Measure the doors by script:** a clear square on both sides, two in front of the entrance.

## Furnishing a room
- **Declare furniture in `room.json`** (`objects`, or `placements` for what cannot burn). Furniture painted in a script cannot catch fire, cannot be moved by the DM and cannot be checked.
- **Ask who uses it.** A desk needs a chair and room to sit; a counter needs a clear square behind it and customers in front; a chest stands by a wall. A clerk's desk and a bar are two different places: never push one against the other to fill a corner.
- **Run `node scripts/check-layout.mjs <folder>`** while you work; it takes a second. It reads `room.json` and the art scripts, and names every piece in the way of a door, stair or road, in a wall or in another piece, every house out of line, and every torch nobody can put out. Every map test runs it, and each finding fails the test.
- **Look at each room close up** before handing it over: every door shut and open, every stair from both floors.

## Shops
- **Back to front:** wall shelves, a clear square for the shopkeeper, the counter, then display tables with a square to walk round each, a free aisle from the door to the counter. Storeroom and office open behind the counter; the storeroom has its own loading door on a cart lane; the strongbox stands in the office, not in the shop.
- **Upstairs is the home:** bedrooms, a living room with the hearth, a workroom for the trade.
- **Tall pieces cover windows.** Put the windows where no shelf stands, usually to the street, with low goods under them. Outside: awning over the window, a goods table in front of it, the sign on the other side of the door so that the two do not overlap.
- **Light the counter:** a torch on the wall behind it, or the most important spot of the shop is its darkest.
- One trade per shelf (`goods`), three or four trades in a general store, one or two in any other shop.

## Prisons and throne rooms (and later, castles)
- **A prison is read from its guards:** one front door, a registry desk, one door on to the cell block, the turnkey's desk where it sees the corridor, the lever and the stairs down beside it. Guards' room, gaoler's office and the store of taken belongings lie before the cells, never behind them.
- **Barred cells belong to the room of their corridor:** you see through bars. The bars block no sight, the stone between two cells does. Only a cell with a solid door is a room of its own.
- **Cell gates are mechanisms,** `locked:true`, no `passage`. They slide, never swing: `slide` by the gate's width plus 8 along the longer row of bars, the gate and its painted rail 17 px out on the corridor face, so that an open gate stands in front of the bars and blocks no floor. One lever unlocks and opens them all, and shuts and locks them again; the DM can unlock one alone in Interactions.
- **Give every prison a way out** that somebody has to find: loosened stones (`kind:"wall"`, breached), a drain behind a `secretDoor`. Turn a secret door by `Math.PI` where the wall is painted with the room below it, or its large stones lie on the wrong side.
- **A throne room is one axis:** double doors, carpet, velvet ropes, dais, throne, on one line. Columns and fire bowls in two rows, courtiers' benches along the walls, clear of every side door. A waiting hall lies before it; council, chancellor and the sovereign's own door open beside the dais.
- **Double doors:** two `door` objects hinged at the outer sides, and in `logic.js` one hit over both that opens them together.
- **A castle's rooms stand in a castle.** Outside a throne hall lies the ward, never a lawn with house roofs: packed earth (`caveGround`, one brown tone), one paved way, `castleWall` round it, a `castleTower` on each corner, `castlePier`s beside every gap where a way leads on. Along the walls: well, firewood, training dummies, weapon racks, stores. Earth, not paving, over most of the ward, or it is all one grey.
- **For a castle, build each part as its own map** with an exit towards the next (gate, court, throne hall, gaol) and join them in a `.bwa`.

## The Astral Sea
- It is violet and blue mist with silver veils and stars, never water: no ripples, foam or shoreline. Use the `astral` liquid, `liquidGround` for a still picture and `liquidSurface('astral',...)` where it should drift.
- Land is a broken asteroid, not a quay. Draw one jagged edge line and push it outwards for two or three ledges that step down into the void, each a darker violet than the one above and lying wholly outside it. Leave gaps in any man-made edging. Add drifting rocks of very different sizes, some under the piers, and a few small crystals.
- Plants are pink, magenta, violet and lilac instead of green: `tree` and `bush` take `color`, `flowers` takes `colors`, `meadow` takes `tone`, `dirtPath` takes `grass`. Mix three or more hues; a few plants grow on the drifting rocks.
- When a painter and a mask must agree on an outline, compute it from a small hash of the point's number, never from `R()` or `rr()`, whose results depend on what was painted before.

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
| a hearth looks right and ignores clicks | `place(L,'hearth')` is masonry only | `assemblies:[hearthAssembly({...})]` |
| firelight stays on the floor after the fire is out | a light that eases was put in `environmentLights`, which is baked at the first frame | an assembly, or `lights(t)` with `animating()` |
| a check on light passes, the player sees no change | calling `frame()` in a test skips the baked lighting | measure a screenshot (`brightness()` in `scripts/firefox.mjs`) |
| chimney or smoke never shows | it lies under fog, outside the revealed room and its walls | move it onto the wall |
| hits vanish after a DM Reset | Reset re-fogs | `resetPuzzle` that keeps the reveal |
| an adventure takes seconds to open | its script works something out at every start; `isPointInPath` on a traced outline of thousands of corners is slow in a real Firefox window, though quick headless | test points against edges sorted into rows, or put the result in `data/` |
| a window sits outside its wall as a dark box | it was placed in the middle of the wall, like a door | place `window` on the inner wall line; only `windowGlass` goes in the middle |
| a building turned or moved, its light did not | lights, hits and `sky.windows` hold their own coordinates | search every file of the room for the old numbers |
| a sprite looks stretched | `draw` stretches | `put` with `rot`, or a sprite drawn at the angle |
| a ghost sprite becomes a box | blend mode fills transparency | `source-atop` |
| a wall is invisible or inside out | run drawn anticlockwise | room on the right; reverse mirrored runs |
| a log check passes for the wrong reason | `ALL.log` holds unrelated entries | filter by a word only your rule writes |
| a fixed-size helper overlaps its neighbour | can't pass `scale` | `at(L,x,y,()=>helper(L,0,0,{...}),0,.8)`, dividing its unit options by .8 |
| walls overlap, double up or leave a notch where rooms meet | each room painted its own walls | all walls of a floor in **one** `walls()` or `timberWalls()` call, on shared middle lines; break a line only at a doorway |
| crates or props rotate between zoomed-out overview and detail tiles | `R()` called inside `if (inView(...))` or unseeded loops on a tiled floor | keep RNG draws unconditional and `reseed(id)` before props on tiled floors |
| `marketStall` canopy looks clipped or crates sit on top of awning | reusable stamp box clipped wide stall, or wares painted after stall | paint baskets/crates/barrels *before* `marketStall` and pass `{unique:true}` |
| a door stands beside its opening, or its click area does | leaf, frame, opening and hit typed in as separate numbers | declare it as an object with `kind:"door"`: one position gives all four, and it opens from either side the players have seen. For a gate with rules of its own use one constant for all of them, `door:true` on the hit, and the point in the middle of the wall |
| `Cannot read properties of undefined (reading 'canvas')` on modular mask sprite | modular sprite file returned `maskOf(...)` (a factory) instead of `{a}` | return `{a}` directly or invoke `maskOf(...)()` |
| `Room X uses an assembly: declare its sprites` in modular build | `hearthAssembly()` added in `logic.js` instead of `room.json` | declare `"assemblies":[{type:'hearth',...}]` in `room.json` |
| `d.idle()` fails right after a solve burst/flash | `burst()`/`ripple()` default to 60 Hz (`from:'fx'`) or `anim.flash` lingers | pass `from:'atmo'` on celebratory bursts and decay + snap `anim.flash` to `0` in `update()` |
| stairs cannot be seen or clicked | `stairs()` is a dark way out of the map and draws away from its point; turned round it lands in the wall | `stairRun` between floors, the same call on both, with the click area on its middle |
| upgrading one room's puzzle wipes unrelated saved dungeon progress | bumped `stateVersion` globally | validate a room-local `puzzleSchema` tag in `enter()` to migrate only that room's `S` |

## DM window authoring conventions

- **Unified location context:** Multi-room dungeons expose a single searchable Location selector in the DM header (rooms grouped by floor plus `Entire Floor` per floor). Selecting a room switches floors if needed, frames the room on the player map without changing fog, and updates the active room across `Adventure`, `Interactions`, `Environment`, and `Session`. Do not add duplicate per-tab room selectors or floor buttons; single-room dungeons omit the selector.
- **Standardized object rows & DM context menus (`dmObjects`, `DM_ACTIONS`):** Return `{ id, hitId|hitIds, name, x, y, status, tone, material, condition, effects, actions }` from `room.dmObjects()` so every object renders as `Name — Status — Primary Action / ⋯`. Keep at most one `primary` direct action button on the row (e.g. `Open` / `Close`, `Extinguish` / `Light`, `Discover`); secondary actions (`Move`, `Rotate`, `Remove`, `Colour`, `Intensity`) open via right-click or the discreet `⋯` button, and right-clicking rooms or objects with `(x, y)` on the DM Map Overview opens the same Beholden context menu (distinguishing stationary right-click from right-drag). Cross-system features (spells, environmental destruction) register dynamic actions via `DM_ACTIONS.register(target => [...])` rather than hardcoding DM buttons. DM-only context menus and secret names must never appear on the player display.
- **Canonical asset & architectural assembly reuse:** Always search `find-asset.mjs` before writing custom artwork. Prefer visually approved canonical assets and complete architectural assemblies (such as `hearthAssembly()`, placed with `room.assemblies`, combining `PROPS.hearth`, `coals()`, `chimneyTop()`, smoke, firelight, window glow, and Light/Extinguish contextual actions) over simplified bespoke substitutes. Promote superior dungeon-specific artwork into the canonical library rather than duplicating inferior versions, preserving build-time baking and independently animated fire/lighting/particle effects.
- **Bespoke puzzles (`dm`):** Use `dm()` only for genuinely custom puzzle layouts (e.g. alignment tables). Never duplicate objects already declared in `dmObjects()`.
- **Environment & diagnostics:** Put roof/canopy/overhead toggles in `dmEnvironment()`. Put stress-test or layer-isolation controls in `dmDiagnostics()` so they appear only in diagnostic mode (`?diag=1` or `localStorage.bwb_diag='1'`). Keep all resets in the `Session` tab.

## Testing a long adventure
- Write rule checks first and exhaustively, in Node or `d.ev`: every combination of a 4-of-8 or 3-of-6 choice is a few hundred cases and catches more than playthroughs.
- Then one playthrough in order, with each failure, a refresh in the middle of a judgement, a reset in the middle of a judgement, the overrides, a browser restart, backtracking through every entrance after a permanent change, and `d.idle()` on each settled floor.
- `scripts/test.mjs <folder>` plays the compiled package in the runtime and writes nothing to the folder. `--isolated` skips compiling the artwork, which is quicker while the rules are still changing.
- Open every screenshot: each floor in a previous adventure needed two or three visual rounds (unreadable pelts, flat roofs, a faint doorway, overlapping tracks, a hedge-like path) that no check catches.
- **Gauntlet authoring traps (now enforced where possible):** give every floor with open sky or windows a `sky` block, or the Day / Night and weather buttons have nothing to act on there; keep each door's centre inside (or within 26 units of) a revealed room's shape, or players cannot click it; use `sky.indoors` (never `inside`) and explicit `sky.windows`; extend interior floors 42 units beneath exterior window frames; paint 42-thick interior partitions *after* adjacent rooms' floors so planks never overwrite walls; use `hingeDoorLeaf` + `swingDoubleDoor` for hinged doors and `carvedStaircase` for readable `UP`/`DN` stairs; hide overhead fixtures by default while keeping light emitters active; gate secret doors, walls, and hidden stairs behind 3 states (`undiscovered` / `discovered` / `opened`) with zero `hits()` before discovery; bump `stateVersion` whenever default `S` fields change; pass a CSS colour string and optional `clip: [cx, cy, r]` to `ripple()`.

## Framework roadmap and acceptance gates

The engine already composes a continuous floor from several logical rooms with a shared 60-unit grid, per-room state, stable authored IDs, cross-floor interactions, shared sight geometry and eight logical layers. The compiler packages an offline HTML file with prepared maps, chunks and sprites. IndexedDB caches reconstructible artwork by bundled-source revision. The cache and blob deduplication operate independently of dependency-aware builds. The DM window, local session storage, tile residency, hidden-tab suspension and staged scene preparation are the starting points for subsequent phases.

Obtain approval before starting each successive phase. Use synthetic fixtures for public tests and keep campaign and release verification local.

| Phase | Start from | Acceptance gate |
| --- | --- | --- |
| 1. Repository privacy | Canonical skill, visual golden, maintained examples and generated fixtures | Build and test from a source snapshot with no personal content or Git history. Verify private source and releases byte for byte and review reachable Git history before choosing a distribution method. |
| 2. Room modules and incremental compilation | Existing room and floor IDs, room state, scale, visibility, tile keys and prepared artwork | Editing one room changes only dependent records. A shared-wall edit invalidates both sides, while unrelated bytes and compatible saves survive. Test adding and removing rooms, same-floor movement without a transition, and linked puzzles across floors. |
| 3. Eight logical layers | Prepared removable layers and existing world-space lighting | Verify spell ordering and cross-room geometry, zero static runtime painting, persistent and expiring effects, and existing GPU budgets. |
| 4. Gameplay materials | Canonical asset options and graphical material maps | Test inherited physical defaults, instance overrides and a composite object while preserving identical graphical material-map bytes. |
| 5. Fireball Mode | Prepared variants, state, dynamic occlusion and DM controls | Damage, repair and optional bounded propagation affect eligible objects only. Test persistent restoration, a genuine opening for light and sight, and settled render cost. |
| 6. Spell effects | Spell slot, physical materials, occlusion, lights and bounded reactions | Test grid-scaled areas, ruleset-gated effects, independent obscuration, save and reload, manual removal and expiration with no continuing render demand. |
| 7. Evolving environments | Room modules, reusable assets and persisted damage or spell state | Add and upgrade facilities while keeping unrelated artwork, compatible state and camera-scale continuity. |
| 8. AI access and distribution | Canonical skill, isolated source snapshots and offline build and test tools | Validate a conversational build and revision against the same private source, then open the artifact offline. Compare tool exposure options before adding infrastructure or accepting contributions. |

Run the framework suite, relevant baked browser acceptance and visual inspection at each gate. Recheck frozen-release checksums and the playable fallback. For changes that affect rendering or resource use, collect cold startup, transition, frame pacing and residency measurements in Firefox on the Intel i7-6700T with HD Graphics 530 and 16 GB RAM. Development-desktop results verify functionality and provide a comparison point.
