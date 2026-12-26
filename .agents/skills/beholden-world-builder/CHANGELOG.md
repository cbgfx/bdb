# Changelog

Version numbers were corrected on 2026-12-14: pages built earlier say 1.0.0 (meaning 0.1.0) or 1.1.0 (meaning 0.1.1). Frozen releases keep their original text.

## 0.8.0 (in progress) · environments

- **New name: Beholden World Builder (BWB).** Maps are `.bwb`, adventures `.bwa`, the runtime `bwb-runtime.html`, the skill `beholden-world-builder`. Files and saves of the old name no longer open; every picture stayed the same. Entries below keep the old name.
- **Mistakes stop a map instead of being mentioned.** The layout check now also sees what scripts paint, and fails the test for a piece in a door, stair, road, wall or another piece, for houses that overlap or do not follow their street, and for torches nobody can put out. What is truly meant needs a written reason in `layout.json`.
- **Streets:** `street` and `streetHouses` lay out a settlement from its roads; the houses line up by themselves.
- **Every torch by itself:** the DM lights and puts out each torch, brazier and lantern with a click or in Interactions. It is remembered.
- **Nobody delivers a map unseen:** the test ends with close-up pictures of every room, and passes only when each has been looked at and described.
- **`place()` refuses an angle outside its options,** and `hippedRoof` stands at exactly the angle given.
- **Elven halls:** 18 pieces: carved round-cornered walls, leaf door, scrollwork floor and railing, leaf-tiled way and platform, living roots, a throne grown from them, statues, planters, column, lamp, bench, table, chair, bed, harp and moon pool. Added: tall window, open arch, hanging vines and a tree platform.
- **Rope bridge,** fine or worn, for anyone's chasm.
- **Snow weather redrawn.** It covers the ground, and lies in clumps on roofs, trees, fences and props, in the ink style. Before, it was a patchy tint. Every map gets it with the new runtime.
- **Arctic pieces:** trodden snow path, ice sheet, snowdrift, icicles, ice block and pillar, storm porch and door, sled, skis, snowshoes and a cairn that marks the way. Lying snow itself is the weather, never painted.
- **Culture, geography and context.** A map, a building or a room can say who built it, in what land and in what circumstances. The nearest level wins; without a word it is human and temperate. Nothing of it reaches the package, and existing maps rebuild with the same contents.
- **Briefs:** `find-asset.mjs smithy --culture dwarf` says how these people build and arrange such a place, what it needs, what suits it and what is missing.
- **Map tests name what is odd:** a place without its equipment, or a piece that does not suit its owner. An exception with a reason is accepted.
- **Dwarven building:** great clamped stone walls, stone doors, a free-standing forge, a block anvil and a stone bench.

## 0.7.0 (2026-12-24) · adventures

- **Adventures (`.bda`).** A small file that puts maps in order, connects them, and holds the story notes, encounters, time and weather. The maps stay separate files and know nothing of each other.
- **The start page has two boxes,** Open Map and Create Adventure: add maps, order them, connect them by clicking a spot on each, add notes and encounters, play or download.
- **Connections have no "Players can use it" option:** the DM makes every click.
- **The DM window stays open when the map changes.** Any map can also be opened from Location.
- **Maps have a picture in Windows Explorer and file dialogs,** once `windows-previews.reg` has been opened on that computer.
- **One save for the whole adventure;** Reset map and Reset adventure. The same map can be used twice.
- **The start page** takes several files at once and lists any number; adventures and maps have their own colours.
- **Maps list their ways out** (`exits`), with `exitOpen()` and `takeExit()` for a boat or an archway that should work by itself.
- **Shops:** 20 new pieces: counter, goods shelves, display tables and cases for 13 trades, cloth and clothes, tailor's and cobbler's benches, meat rail, fish slab, grain bins, flowers, strongbox, wands, rugs, instruments, signs, awnings and a pedlar's cart.
- **House walls that join:** `timberWalls` paints all timber and daub walls of a floor together, with posts where they meet and stone footing only outside; `timberDoorway` is a door frame to match.
- **Stairs between floors:** `stairRun`, in wood or stone, from below and from above.
- **Interactions wrap** long names and states instead of cutting them off.
- **Prisons and castles:** iron bars, sliding cell gates with their rail, the frame for double doors, battlemented castle walls, round towers and gate piers.
- **`dirtPath` with `pebbles:0`** paints none; it used to hang the build.
- **Layout check:** every map test names furniture that overlaps, blocks a door or lies outside its room.
- **Double beds** also come in blue and green.
- **Doors open from both sides.** A door could only be clicked once the room it is listed in had been seen; now either side will do.
- **Removed: borrowing a floor (`"from"`).** Two adventures now simply use the same map.

- **Fire spread goes by radius:** `Ignite within 5 / 10 / 15 / 20 ft`, and no longer through walls.
- **Plain fire menu:** no part names such as "staves"; "Let it burn" is now "Char" and disappears once the object is charred.
- **DM screen:** Interactions lists only what has something to do in play; plain doors and scenery keep their menus on the map. Clearer section headings, and + adds a note.
- **Builds repaint only what an edit touches.** The compiler notes which functions painted each picture. Zandria: under 1 s after a DM screen edit instead of 2 min 20 s, 44 s from nothing. The result is the same, byte for byte.
- **Tests take about half as long.** `all.mjs --changed` runs only what an edit concerns, `--maps` adds the adventures. The Destructible Tavern is now a fixture of the skill.

## 0.6.3 (2026-12-24) · smaller files

- **Damaged objects are no longer stored.** Scorched, charred, wrecked and burnt pictures are made from the whole object's picture once, when first shown, by the same painter as before. Zandria is a third smaller and the runtime two thirds. Rebuild every map.
- **Sprites are stored about a quarter smaller:** invisible colour under see-through pixels no longer takes space.

## 0.6.2 (2026-12-24) · fire, mouse and new towns

- **The left button drags the map**; the right button only opens menus.
- **Fire stops at walls and closed doors** for spells that respect cover.
- **Ships burn and break up.** Destructible objects can sway, lie over a liquid, burn with larger flames and break as a hull. Zandria's crates, barrels, stalls, inn and office furniture and both ships are now objects.
- **Scorch marks stay on the ground**: under roofs (`cover` in `room.json`) and on the blast's side of a wall.
- **The DM's map of a large floor shows everything**: destructible objects, marks and roofs were missing there.
- **The object menu has one entry** where Break, Breach and Destroy give the same result.
- **Trees catch fire.**
- **The spell list is alphabetical within each level** and opens on its first spell instead of Wall of Force.
- **Closest zoom is 16 squares across** (was 8). The artwork has no more detail to show closer in.
- **Guidance:** a package must carry its finished sprites and stamps. Painting maps live in the runtime was tried and rejected.
- **Astral Sea is a liquid.** Preset `astral`: drifting violet and blue mist, silver veils and stars, for `liquidGround`, liquid mechanisms and the new `liquidSurface()`.
- **An adventure can borrow a floor from another one.** `"from"` on a floor in `adventure.json` brings that floor with its rooms, art and behaviour, read from its own adventure at every build. New suite `borrow-regression`.
- **Windows as seen from above.** `window` has stone cheeks, a sill, a window board and a framed strip of glass instead of a dark box, and `windowGlass` has upright panes. Its point is still the inner wall line; the reference now says so.
- **Guidance:** settlements that grew instead of being planned, the Astral Sea's look, clear ground before every entrance.
- **Food painted again.** New `library/food.js`: bread, pies, cheese, fruit, vegetables, meat, fish, dishes, cups and cutlery in ink and flat colour. breadLoaves, cheeseWheel, produceBasket, meatFishPlatter, cuttingBoard, foodPlatter, servingTray, potsPans, stoneOven, cookingHearth and banquetTable use it, and the looks of one kind now show different food. `meatFishPlatter` also takes `kind: fowl` or `sausages`.
- **Tables are laid properly:** plates with a meal and cutlery, bowls, mugs and candles on roundTable and longTable, no longer on top of each other.
- **`marketStall` has real wares:** `goods` is mixed, produce, bread, fish, butcher, cloth or pottery. It keeps the direction it is given; it used to be turned at random. Its counter reaches 7 units further forward.
- **Cloth without scribbles.** Blankets, cushions, banners and other cloth in reusable artwork have a few clean folds instead of random lines.
- **Redrawn:** the smithy (weaponRack, toolRack, smithTools, scrapMetal, ingotStack, quenchTrough, grindingWheel, anvil, armourStand, the vice on smithWorkbench), campRack, tavernSign (new `emblem`: tankard, moon, crown, fish), noticeBoard, abandonedGear, brokenFurniture, examTable, apothecaryShelf, mapTable, cabinet, dresser, chair, furPelt, candles, ritualVessels, statue (all three figures, truly from above), shelfFungus, brambles, fern, flowers, stump and waterButt.
- New shared brushes for this style in `library/inked.js`.
- **The shared artwork was repainted with it.** An adventure that borrows a repainted picture has to be built again before the new runtime opens it.

## 0.6.1 (2026-12-24) · artwork library

- **Asset search understands words.** `find-asset.mjs` and the gallery share one search (`scripts/asset-search.mjs`): whole words, singular or plural, synonyms (carpet, cog, jail) and 22 settings such as tavern, prison, throne room or astral. The lists are in `library/search.json`; the gallery can filter by setting.
- **Twelve new assets** in two modules. `royal`: throne, dais, carpetRunner, royalBanner, crownDisplay (the crown is a sprite), ropeBarrier, banquetTable. `astral`: colorPool, astralRock, spelljammingHelm, starLantern, deckBallista. The gallery has two furnished scenes with them.
- **A lounge and better rugs.** New module `parlour`: armchair, couch, chaiseLongue, fancyChair, ottoman and ornateRug (three patterns, five colourings, any size). The gallery has a furnished salon. The old `rug` is unchanged, because the Shadow Temple uses it.
- **Repainted:** `treasurePile` is a heap of single coins with a chalice, circlet, ingots, pearls and cut gems. `arcaneMirror` has a carved frame, and its glass sits in the frame (it was 6 units too low).
- **A soft painted finish on request.** A kind that sets `finish` gets it (`paintedFinish` in `engine/reuse.js`); only the royal set does. Everything else keeps the ink outline and flat colour of 0.6.0.
- **Grass, trees and bushes in ink and flat colour:** nearly flat olive grass with small sprigs, crowns of single outlined leaves, pines of ragged spikes. `dirtPath` takes `fade`, so a path can run out into the grass.
- **`arcaneMirror` is seen from above:** it stands between two posts and throws its light on the floor in front. It used to look as if it lay on the ground. Its size is now 130 x 96. `treasurePile` has fewer, larger coins.
- **`walls()` closes the corner** where a run comes back to its starting point.
- **Floor joints are mortar.** Flagstones and cobbles had wide, nearly black gaps that looked like missing artwork. They now sit closer, in mortar of their own colour with a little grit. A `grout` you pass is still used. Floors painted without reuse, such as the Shadow Temple's, are unchanged.
- **Pier in two pieces.** `pierDeck` is now a middle piece whose planks run on into the next one without a seam, and the new `pierEnd` closes each end of the run. A map that uses `pierDeck` needs `pierEnd` at both ends when it is built again.
- **Ship's gear as seen from above:** `shipHelm` stands upright, so its wheel shows edge-on (also on `astralVessel`), and its wheel no longer turns; `hempCoil` lies flat; `windlass` has proper cheeks, laid rope, a ratchet wheel with its pawl and a crank with a grip.
- **`wayShrine` painted again:** low walls round a gilded holy sign on an altar cloth, with candles, a bowl and flowers. Its roof used to hide everything.
- **Redrawn:** floatingTome, fence (new `kind`: rail, picket or wattle; rail is the default), thatchRoof, cavePillar, skeleton, candelabra (now truly from above, so its flame points moved), wallTorch (seated in its bracket), brokenRowboat, raft, windlass (real gears; the crank shaft ends at [44,-24]), bedroll, militaryTent (a readable door), the plain rug, mossPatch, tallGrass, birch and deadTree. **`rungLadder` is seen from above**, 56 x 76 instead of 56 x 130.
- **Fixed:** `bedroll` keeps the direction it is given (`rot`); it used to be turned at random.
- **Removed:** chandelier.
- **Baths and privies.** New module `washroom`: bathPool (any size), woodenTub, copperTub, bathBoiler, bathStool, washstand, towelRack, privySeat (one to three seats), garderobe and chamberPot. The gallery has a bath-house.
- **Willow** is one tree of hanging strands instead of a round crown on top of a fringe. **Log** has bark, a sawn branch and sawn ends. **`ropeBarrier`** is straight unless `slack:true`. The gallery's grotto uses `caveGround`, without visible seams.
- **`masonryArch` is seen from above** instead of from the front. The gallery's prison has proper walls.
- **Surrounds.** Boulders are for underground places only (SKILL.md). The gallery's tavern and forge stand on a road among grass, with a front door; its indoor rooms are surrounded by black. Wall torches touch their wall.
- **The gallery keeps the scenes it has painted** and prepares the next and previous one while the page is idle.
- Maps built earlier keep their artwork until they are built again.
- Cached artwork is made again when the compiler itself (`bake.mjs`, `build.mjs`, `compose.mjs`) changes, without `--clean`.

## 0.6.0 (2026-12-23) · audit fixes

- **The last floor asked for wins.** Asking for another floor and then for the current one, or resetting the dungeon, no longer lets the floor that was still loading appear a moment later.
- **The `⋯` menus on the Interactions tab keep working** after a right-click on the map. They did nothing for objects a room lists only in `hits()`.
- **A damaged save says so.** Progress that cannot be read used to be replaced in silence. Both windows now say it, and the unreadable text is kept in the browser under `<save key>:damaged`.
- **Artwork.** `arcanePillar` runes, the `containmentCage` ward and the `scryingBasin` surface passed colours the browser rejects, so their rings took whatever colour was used last. `flagstones()`, `cobbles()`, `planks()` and `leafLitter()` laid piece by piece inside `at()` lost their grout or their leaves. The gallery page showed a demo floor under the name `caveGround`.
- `test.mjs` aims its zoom checks by the size of the floor, so they also work on floors larger than 1920 x 1080.
- The build report no longer claims "Verified lossless", and the quality default is given as 0.78.
- Licence: PolyForm Noncommercial 1.0.0, as Beholden (`LICENSE`, `NOTICE`).

## 0.6.0 (2026-12-23) · mechanisms and scene states

- **One mechanism contract** (`engine/mechanisms.js`). Declare transforms (slide, rotate, hinge, elevate, path, tilt), liquids, auras and light groups in `room.json` with stable ids, discrete stops, locks, limits, conditions and outputs. Outputs drive other mechanisms, fog, ENV objects, overlays, scenes and adventure events. One action and its consequences are one deterministic transaction and one undo step. The build refuses unknown references and runaway trigger cycles. At runtime a repeated trigger stops and is reported.
- **Height without scaling.** A raised object shifts slightly north and casts a separated soft shadow; solid lifts can show side walls. A sunken one sits in shadow.
- **One liquid system** (`EFFECTS.liquid`, `library/liquids.json`): water, glowing water, lava, acid and blood share one masked surface. Each sets its own colour, flow, ripples, reflection, emission, crust, light, particles and mist, and fills or drains from a source.
- **Atmospheric states** (`library/atmospheres.json`): corruption, consecration, instability, haunting and arcane saturation, over a region, from the existing lights, particles and effects.
- **Structural states.** ENV objects of kind `structure` are damaged and collapse: a floor section or bridge opens into a hole, and a pillar falls and leaves rubble. Each state is prepared at build time.
- **Scene states** (`adventure.json` `scenes`): named configurations as incremental overrides of one map, chosen in Environment > Scene and applied at once. Applying one keeps fog and anything play changed, and is one undo step. Four scenes cost about 0.1 KB and no artwork. An overlay is compiled once and resident only while shown.
- **No sound.** The audio engine, recordings, controls and cues are removed. The runtime is 5 MB smaller.
- **Spells are aimed on the player screen.** Target on map leaves the DM window where it is; aim and click on the player map, with the player-safe map on or off. The DM overview still works as a second place to aim.
- **Compact DM window.** It opens at about 1080 x 780, sized from the measured height of every section, and remembers where it was left. A small map sits beside two columns with every section and no tabs (three columns from 1600 px); below 960 px it shows one tab at a time. The header has a full-screen button.
- **The DM map follows the Location list.** Choosing a room, there or by its name under Room visibility, zooms the DM map to it; Entire floor goes back. When full names do not fit, the map shows room numbers, and the full name of the room under the pointer.
- **New markers snap to the grid centre** unless switched off. The Clear marker buttons appear only when there is something to clear.
- **Active spells name their room.** The list under Spells, and a spell's menu, start with the room the effect lies in or mostly in.
- **Much smaller files.** Colour is WebP q78 (sprites q90) and material maps are half size at WebP q82; wall lines are kept to a hundredth of a unit. A large tiled adventure fell from 50.6 MB to 8.2 MB. The runtime page compresses its engine and library, and fell from 11.4 MB to 4.6 MB. A new package needs this runtime or later; an older one that shares repainted pictures must be rebuilt.
- **26 library assets repainted,** with the same names, options and sizes: bottles, jars, spices, herbs, scales, spills, baskets, coins, blood, footprints, moss, scrolls, quills, side tables, tankards, stools, chairs, sacks, rocks, mushrooms, glowcaps and lanterns. `vial()`, `lyingBottle()` and `glassShine()` in `library/props.js` paint glass from above.
- **Ground is stored once.** `flagstones()`, `cobbles()`, `planks()`, `meadow()`, `leafLitter()` and the new `caveGround()` repeat about every 8 squares on every floor; `boulders()` and the new `liquidGround()` every 26 on large ones. Maps keep only what covers them, and the runtime puts them together. The Failing Weave fell from 8.2 to 3.8 MB. `repeat:false` lays a floor piece by piece. Existing adventures get new slab and board patterns when compiled again; a single room without `floors` does not change.
- **Painted liquids** (`library/liquids.js`): `liquidGround()` fills any shape with still water, river, dark or magical water, lava, acid or blood, from the presets animated liquids use. `boulders()` takes `wash` and `repeat`. Packages made this way need this runtime or later.
- **Build caches left the adventure folders** for one cache per computer, at most 300 MB for all adventures together.
- **Equal ground now paints equally in every tile.** Chrome blurred the relief of a tile differently once an image had been drawn on it.
- **Adventures open faster.** The map no longer waits for every effect shader; they compile one at a time in quiet moments once it is on screen.
- **The DM map is a still picture.** It is taken once a change has settled (or every two seconds of long motion) instead of following every animation at 14 frames a second. Hovering, aiming, markers and notes draw over the picture without a map frame. Zooming and panning the player map no longer rebuilds the DM window. Fit map is a plain button; it no longer looks pressed.
- **Notes tab.** Every DM note in full, by floor, room and object. Clicking a note on the overview opens it there. Notes can be up to 2000 characters, and the note and marker editors have a proper layout.
- **Clicks skip DM-only stops.** `hit.stops` lists the stops a click and the DM row's main button alternate between. A brazier with corruption colours now goes out and lights again instead of stepping through the colours.
- **Gallery corrections.** Lava is dark crust plates with glowing cracks that drift slowly, with no global pulse. The magical auras (except arcane instability, which keeps its lightning veins) use a soft `aura` effect (mist and glow in one pass, from a small noise texture) instead of vein caustics, which read as lightning. Portcullises retract into the wall beside their opening, clipped to it. `flight:true` shows darts in flight and re-arms them at once. Transforms take `chains`, so a drawbridge's chains run from the windlass to the deck and shorten as it rises. Light groups take `asset` and `offOptions`, so a brazier's coals go dark when it is out, and `flame:true` draws flame tongues with the new `fire` effect.
- **Colour as an option.** A stop may carry `colour`, a tint name or `[r,g,b]`, which recolours an aura or a light group: corruption can be purple, green or crimson, chosen by the DM in play or by a scene.
- **Spells could not be placed from the DM window.** Targeting waits for a click on the overview, which lives in the Map tab and was hidden while the Spells tab was open. Target on map now shows the Map tab and returns to Spells once the spell is cast or cancelled. `spell-regression.mjs` now covers this path.
- **DM window.** The location selector has the header's second line to itself. The window is titled "DM Screen: <adventure>"; the title used to be wiped when the page head was written.
- `scripts/fixtures/mechanism-works` is the playable acceptance fixture. `scripts/mechanism-regression.mjs` and the fixture test run in `all.mjs`.
- `joinHooks` moved from `modular-art.js` to `mechanisms.js` and now merges `sprites` and `lazySprites`. Rooms gained the optional `drawTerrain` hook. Effects take the extra uniforms `p1`, `p2` and `p3`.

## 0.6.0 (2026-12-23) · runtime stabilization

- **Undo is saved.** Spells, damage and room visibility share one list that survives a restart and travels with a save file. Entering a floor no longer lists damage twice, and an entry that no longer applies is dropped instead of undoing something older.
- A spell placed after a restart no longer replaces an earlier one of the same kind.
- Scripted adventures run as trusted code. The runtime sanitizes markup in declarative packages and applies its offline content policy to both package types.
- Dropping a wrong file during play shows why and leaves the game running. Packages that are too old or too new say what to do. Two adventures with the same id are pointed out.
- `test.mjs` plays the compiled package in the runtime by default; `--html` is the old behaviour.
- **`liquorStand`** (Taverns and inns): a back-bar of spirit bottles, wine, decanters and pewter cups that stands against the wall behind a `tavernCounter`, in much less room than floor kegs.
- **Test suite.** `all.mjs` fails a suite that prints `NOT RUN` instead of reporting it OK, and now runs the seven-layer gauntlet fixture, whose night-light threshold had gone stale after nights were made more legible. `d.idle()` waits for a tiled floor's visible tiles before measuring, so a floor still loading no longer reads as one that never rests. `test.mjs` says `CRASHED` instead of `0 FAILED` when a test stops early.
- Seating rules: one bar stool or chair per 5-ft square, since each seats one miniature; enlarge the counter or table rather than cut seats. Chairs turn their backs away from their table. Written into SKILL.md and the `barStool` and `chair` placement notes.
- **Player-safe map.** The main display keeps player interactions while the DM overview retains room actions and spell targeting. The DM can opt into direct controls on the main display. Fireball ignition applies as one undoable step.
- **Fixes.** A loaded save file is cleaned of markup in room state as well as in the log. Painting spell artwork no longer shifts the shared random seed, so later artwork stays the same whichever spell was cast first. A floor whose rooms author their own grids draws a grid in rooms that declare only an `area`. Inspect opens in the DM window when it is open. Restarting an adventure whose rebuild fails returns to the list with the reason instead of a blank page. The page shell fills placeholders in one pass, so an adventure whose code contains `{{DM_CSS}}` or similar text is no longer altered.
- **Flames a spell puts out stay out.** Undoing or removing a Sleet Storm no longer relights the hearths, lamps or burning objects it doused; undo takes away only the storm. `BDB_UNDO.untracked(fn)` runs a change that records no undo.
- Removed about 35 unused DM style rules (dialogs, cards, icons, status colours, floor and picker rows) and the archived legacy dungeons, standalone builds and benchmark that no longer matched the package format.

## 0.5.0

- The runtime home screen has a new adventure launcher, an offline guide for running a session and a Beholden footer with the current version.

## 0.1.9 (2026-12-19) · runtime and packages

- **BDB Runtime and `.bdb` packages.** One offline page (`scripts/runtime.mjs`) plays adventures from separate files, keeps recent ones and changes between them. `build.mjs` now writes a `.bdb`; add `--html` for a standalone page. Runtime updates reach existing packages without compiling them again. Finished images of common assets are shared through `library/bank/`, which only grows, so a repainted asset never changes an existing package. See `references/runtime.md`.
- The Session tab exports and imports progress as a file, checked against the adventure and its state version.
- `room.json` can declare placements, destructible objects, hearths and lamps without code. Equal sprites share one texture.
- `scripts/bake.mjs` is now a part of `build.mjs` and has no command line of its own.

- **Canonical persistent spell library (`library/spells.json` + `engine/spells.js` + `EFFECTS.forceBarrier` + DM Spells tab):** Every built adventure automatically inherits the persistent D&D 2024 battlefield spell catalog (`Light`, `Darkness`, `Web`, `Wall of Stone`, `Wall of Force`) without instantaneous combat blasts or duration countdowns. Features D&D 2024 5-ft grid-based targeting (grid-intersection/square-center snapping even when the grid is hidden, complete affected-square highlighting with total cover respect, boundary-aligned wall placement, and free-placement override), the reusable localized `forceBarrier` shader for translucent undulating magical membranes (panels, spheres, hemispheres, plus invisible mode), `Darkness` obscuring torch flames, glows, and nonmagical lights independently of exploration fog, simplified Spells tab and audited spell context menus (`Move`, `Rotate 45°`, `Make invisible`, `Burn away Web`, `Remove` with details in the menu header), and unified `BDB_UNDO`.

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
