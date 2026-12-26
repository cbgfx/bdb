# What is left

Temporary list, started 2026-12-25. Delete it when everything here is done or dropped.
Tick a box when it is finished **and** you have approved it. ❓ marks a decision that is yours.

## At a glance

| | Part | State |
|---|---|---|
| 1 | 0.8.0 Environments | Phases A and B built. C, D and E mostly wait for art |
| 2 | Rename to Beholden World Builder | Done |
| 3 | Castle and city gates | Prison and throne hall approved, the rest open |
| 4 | Bastions | Later, after the art |
| 5 | Loose ends | Small |
| 6 | **Art to make** | The full list, in packs |

**Order:** rename, then the art, then castle and Bastions.

**On hold until you approve this:** maps no agent can get wrong.
- [x] Exact angles; a misplaced angle stops the build
- [x] The layout check sees everything a script paints, and its findings fail the test
- [x] Streets that set their own houses
- [x] Every torch, brazier and lantern on its own switch, in every map except the city gates
- [x] A map passes only after every room has been looked at close up
- [ ] ❓ Your verdict on the street look
- [ ] The city gates: Gemini repairs what the check names

---

## 1. 0.8.0 Environments

### Done
- [x] **A. The rules.** A map, building or room says who built it, where and in what circumstances; briefs, checks, tests and guide.
- [x] **B. Two smithies.** Human in a meadow, dwarven on a mountain terrace.
- [ ] Your verdict on the new dwarven pieces: walls, stone door, forge, anvil, bench. (You said the floors look good.)

### C. Lands and building exteriors
- [ ] **The art:** packs in part 6.
- [ ] One sample map per new look, shown to you before it is used anywhere.

### D. Circumstances and layout
- [ ] Furniture makes and wear: poor, common, wealthy, royal; mended, broken, looted.
- [ ] Layout rules: wealth, ruin and occupation change the plan, not just the props.
- [ ] **Working gate and ruined gate:** the same city gate twice, as proof.

### E. Proof
- [ ] One mixed town: several peoples, one land, buildings that differ for a reason.
- [ ] All existing maps still rebuild with the same contents. All suites pass.
- [ ] Tried on the table PC.
- [ ] Version set to 0.8.0, when you say so.

---

## 2. Beholden World Builder (BWB)

- [x] Name, skill folder, code, guides, runtime (`bwb-runtime.html`), maps (`.bwb`) and adventures (`.bwa`)
- [x] Clean cut: old `.bdb` and `.bda` files and old saves no longer open
- [x] All eleven maps rebuilt; every picture is the same as before
- [x] GitHub repository renamed to `cbgfx/bwb`; licence notice and this project point to it
- [x] **Project folder** is `dnd/bwb`; the three links to the skill and Claude's memory moved with it.
- [ ] **On every computer:** open `windows-previews.reg` once more, so that `.bwb` files show their picture.

---

## 3. Castle and city gates

- [x] Old Gaol
- [x] Throne Hall
- [ ] **City gates**, working and ruined (0.8.0 phase D)
- [ ] Castle gatehouse and ward
- [ ] Great hall and kitchens
- [ ] Barracks, armoury and stable (shared with Bastions)
- [ ] Royal chambers, chapel, towers
- [ ] One adventure that joins all castle maps

---

## 4. Bastions

For later. A home base the characters own, which gains rooms as they level (2024 *Dungeon Master's Guide*). The rules below are from memory; check them against your book.

### Decided
- **A map that grows as rooms are added.** You run the turns, orders and gold.
- **First bastion: the Compound of Interest**, owned by the Frozen Assets. It stands in snow. You drew it in [Czepeku Architect](https://architect.czepeku.com/).
- **An agent adds each room to the map.** So changing a finished map must be quick and safe: a new room must not disturb the rooms, notes and saves that are already there.

### What the rules ask for
- Every bastion has basic rooms: bedroom, dining room, parlour, courtyard, kitchen, storage.
- Rooms come in three sizes: 4, 16 or 36 squares.
- Special rooms arrive at levels 5, 9, 13 and 17.

| Level | Special rooms | In the library |
|---|---|---|
| 5 | arcane study, armoury, barrack, garden, library, sanctuary, smithy, storehouse, workshop | mostly there |
| 9 | gaming hall, greenhouse, laboratory, sacristy, scriptorium, stable, teleportation circle, theatre, training area, trophy room | laboratory yes; stable, greenhouse, theatre and teleportation circle missing; others partly |
| 13 | archive, meditation chamber, menagerie, observatory, pub, reliquary | pub and observatory yes; menagerie missing; others partly |
| 17 | demiplane, guildhall, sanctum, war room | war room partly; others open |

### Steps
- [ ] **Editing a finished map:** add, move or change a room with the rest provably untouched, saves included.
- [ ] A short guide for agents: how to add a room to an existing map.
- [ ] The Compound of Interest, rebuilt as our own map from your picture.
- [ ] Every special room in the three sizes.
- [ ] Then the first real change: one room added between two sessions.

---

## 5. Loose ends

- [ ] **Commit.** Everything since "bda adventure files implemented" is uncommitted.
- [ ] **Copy to the table PC on Monday** and try both smithies there.
- [ ] Your verdict on the rebuilt Copper Kettle (`fighting-pit-tavern`), the inn with the fighting pit.
- [x] The test that now and then found a hearth in the wrong state: the test restarted Firefox with an empty profile. Your saves were never at risk. Fixed.
- [ ] The map tests list small things to look at in older maps, such as two crates that touch or a sack near a door. Go through them once.
- [ ] Zandria: more Astral Sea places, when the campaign needs them.

---

## 6. Art to make

Everything the library still lacks, in 20 packs. It has 359 pieces today. Often one line becomes one asset with several looks, not several assets.

### How two agents share this
- **One pack, one agent, one file:** each pack is its own module in `library/assets/`, so nobody edits the other's art.
- **Shared lists are touched last and by one agent at a time:** `manifest.json`, `search.json`, `asset-materials.json`, `identity.json`, the gallery. Say who holds them.
- Write your name in the table before you start. Nobody rebuilds another agent's maps.
- Read `references/growing-the-library.md`, `references/art-direction.md` and `references/identity.md` first. Bold ink outlines and flat colour, never soft painting. A new look on an old piece is an option, so existing maps keep their pictures.
- **Each pack ends with one scene you can judge.** Nothing is used in a map before you approve it.

| | Pack | Where it is used | Who |
|---|---|---|---|
| 1 | Arctic | Compound of Interest, winter towns | Claude |
| 2 | Elf | elven halls, Tolkien woodland | Claude |
| 3 | Royal | castle, throne room, palace | ❓ |
| 4 | Military and gates | city gates, barracks, castle ward | ❓ |
| 5 | Drow and Underdark | drow city, deep places | ❓ |
| 6 | Dwarf | dwarven halls beyond the smithy | ❓ |
| 7 | Orc | orc hall and stronghold | ❓ |
| 8 | Barbarian | clan camps and winter hall | ❓ |
| 9 | Halfling | burrows and farms | ❓ |
| 10 | Gnome and artificer | workshops, clockwork | ❓ |
| 11 | Dragonborn | clan halls | ❓ |
| 12 | Desert | desert towns | ❓ |
| 13 | Tropical and swamp | jungle, bayou | ❓ |
| 14 | Coast and harbour | ports, ships | ❓ |
| 15 | Mountain and volcanic | high passes, fire lands | ❓ |
| 16 | Farm, stable and road | villages, inns, castles, Bastions | ❓ |
| 17 | Bastion rooms | the special rooms | ❓ |
| 18 | Town | streets, squares, trades | ❓ |
| 19 | Poor, broken and left behind | every people, every place | ❓ |
| 20 | Temples and other planes | temples, dungeons, planes | ❓ |

### 1. Arctic
Made, waiting for your verdict (map: `dungeons/winter-lodge`). Lying snow on ground, trees, roofs and firewood is the DM's Snow weather, not artwork:
- [x] Snow weather redrawn, on every map
- [ ] Trodden snow path
- [ ] Snowdrift against a wall
- [ ] Ice sheet with cracks, frozen pond edge
- [ ] Icicles, ice block, ice pillar
- [ ] Porch and storm door
- [ ] Sled, skis and snowshoes
- [ ] Cairn that marks the way

### 2. Elf
Made, waiting for your verdict (map: `dungeons/elven-hall`):
- [ ] Carved walls with round corners in honey wood and pale stone, leaf door
- [ ] Scrollwork floor over the drop, scroll railing
- [ ] Leaf-tiled way and round platform in green, blue, autumn
- [ ] Living roots, throne of living roots
- [ ] Archer and lady statues, edge planter, grown column, stem lamp
- [ ] Bench, table, chair, bed, harp, moon pool

Also made, waiting for your verdict (map: `dungeons/elven-treetops`):
- [ ] Tall window, open arch
- [ ] Hanging vines
- [ ] Tree platform with rope bridge

### 3. Royal
- [ ] Royal bed with canopy, dressing screen, vanity
- [ ] Throne for a consort, council table with chairs
- [ ] Royal guard post
- [ ] Grand staircase, balustrade, gallery rail
- [ ] Portrait, great tapestry, heraldic floor inlay
- [ ] Marble column with gilt, stained-glass window with its light
- [ ] Trophy heads, trophy case
- [ ] Grand fireplace
- [ ] Grand piano or spinet, minstrels' stand
- [ ] Chapel altar rail, royal pew
- [ ] Crown jewels vault door
- [ ] Bust, vase on pedestal, clock
- [ ] Formal garden: hedge, topiary, rose bed, garden statue, fountain

### 4. Military and gates
- [ ] City gate with gatehouse, working and ruined
- [ ] City wall with walk, stairs up to it, arrow slits, hoarding
- [ ] Guard booth, toll table, customs scales
- [ ] Catapult, trebuchet, ballista on wheels, ram, siege tower
- [ ] Barracks bed and foot locker, kit shelf
- [ ] Archery butt, sparring ring, pell
- [ ] Spear rack, shield wall, arrow barrel, cannon and shot if wanted
- [ ] War table with map and pieces, campaign desk
- [ ] Watchtower, signal beacon, alarm bell
- [ ] Command tent, field kitchen, field hospital cot
- [ ] Banner pole, standards
- [ ] Palisade, wooden gate, ditch with stakes

### 5. Drow and Underdark
- [ ] Polished black stone wall with sharp piers, narrow window
- [ ] Web-silk curtain, silk canopy
- [ ] Spider statue, spider altar
- [ ] Drow throne, high-backed chair, low couch
- [ ] Violet glow lamp, light in glass
- [ ] Drow door, web gate
- [ ] Poison table, blade wall
- [ ] Fungus-wood furniture: table, chair, chest
- [ ] Giant mushroom house
- [ ] Stone bridge over a chasm, chasm edge
- [ ] Rothe pen, fungus field
- [ ] Lizard mount saddle and stall

### 6. Dwarf
- [ ] Stone table, bench, bed niche, chest
- [ ] Great hearth, brewing vat, ale hall counter
- [ ] Dwarven throne, ancestor statue
- [ ] Patterned floor border, great seal in the floor
- [ ] Hall column, stepped arch, vault door
- [ ] Mine cart, rails, ore pile, support frame, lift
- [ ] Gem-cutting bench, coin press
- [ ] Stone bridge with parapet, terrace wall and cliff edge
- [ ] Slab road with kerb

### 7. Orc
- [ ] Whole-trunk wall and gate
- [ ] Great fire pit with spit, cauldron rig
- [ ] Heavy bench, trestle table, chief's seat
- [ ] Sleeping platform with pelts
- [ ] Iron-bound chest, weapon stand, war drum
- [ ] Bold cloth hanging, clan standard
- [ ] Meat-drying rack, tanning frame
- [ ] Wrestling ring, boar pen

### 8. Barbarian
- [ ] Hide tent, round and long, open and closed
- [ ] Carved post, carved prow, clan totem
- [ ] Bone and antler rack, drying hides
- [ ] Travois, pack frame, dugout canoe
- [ ] Chief's place with pelts, drum, horn
- [ ] Turf-roofed winter hall
- [ ] Standing stones, offering cairn
- [ ] Weaving loom, leather bucket, cooking stones

### 9. Halfling
- [ ] Round door and round window
- [ ] Earth-bank wall with turf
- [ ] Low round-backed chair, small table, settle by the fire
- [ ] Patchwork quilt bed
- [ ] Pantry shelf, preserves, hanging hams
- [ ] Kettle hearth, tea table
- [ ] Beehives, small vegetable plot, scarecrow, wheelbarrow
- [ ] Garden gate, flower box, laundry line

### 10. Gnome and artificer
- [ ] Brick-and-copper wall, round brass window
- [ ] Workbench with lens arm, parts drawers
- [ ] Boiler, pressure tank, pipe set in copper
- [ ] Big clockwork, conveyor belt, piston
- [ ] Automaton: standing, broken, on its bench
- [ ] Telescope, blueprint table, chalkboard
- [ ] Adjustable lamp, spark lamp, tesla coil
- [ ] Folding bed over a desk, spiral slide
- [ ] Airship mooring, balloon basket

### 11. Dragonborn
- [ ] Warm-stone wall with bronze band, tall double door
- [ ] Broad steps, heavy column, open court floor
- [ ] Clan banner band, wall of names
- [ ] Dragon statue, brazier in bronze
- [ ] Seat of honour, kneeling bench
- [ ] Egg cradle, hot-stone bath
- [ ] Weapon-oath stand

### 12. Desert
- [ ] Sand ground with ripples, drift against a wall
- [ ] Mud-brick wall, flat roof, inner court tiles
- [ ] Shade cloth, carpet stall, floor cushions, low table
- [ ] Palm, cactus, thorn bush
- [ ] Well with wheel, water jars, camel trough
- [ ] Clay oven, spice stall
- [ ] Ruined column, half-buried statue, bones in sand

### 13. Tropical and swamp
- [ ] Broad-leaf tree, palm, banana, giant flower, jungle floor
- [ ] Open-sided hut, woven wall panel, palm roof
- [ ] Hammock, bamboo table and chair
- [ ] Boardwalk, stilt house base, mud ground
- [ ] Mangrove, cypress, hanging moss
- [ ] Fish trap, punt
- [ ] Overgrown temple stone

### 14. Coast and harbour
- [ ] Beach sand, shingle, tide line, dune grass
- [ ] Sailing ship deck set: mast, hatch, rail, cabin, cannon if wanted
- [ ] Rowing boat, fishing boat, upturned boat
- [ ] Harbour crane, crates in net, bollard
- [ ] Lighthouse, slipway, dry dock
- [ ] Drying nets, lobster pots, smokehouse
- [ ] Sea cave, coral, wreck

### 15. Mountain and volcanic
- [ ] Cliff edge up and down, terrace wall
- [ ] Rope bridge, cut steps, cairn, goat track
- [ ] Waterfall, mountain stream
- [ ] Basalt ground, ash drift, lava crack, lava edge, vent
- [ ] Obsidian outcrop, burnt tree

### 16. Farm, stable and road
- [ ] Horse stall, hay rack, manger, tack wall, saddle stand
- [ ] Horse, ox, dog, cat, chicken, pig, seen from above
- [ ] Cart, covered wagon, carriage
- [ ] Barn doors, hay bales, hayloft, silo
- [ ] Plough, water trough, pig sty, chicken coop
- [ ] Wheat field, orchard tree, vineyard row, scarecrow
- [ ] Mill: water wheel, windmill, millstones
- [ ] Signpost, milestone, stone bridge, ford, roadside shrine

### 17. Bastion rooms
- [ ] Greenhouse: glass wall, potting bench, seed trays, exotic plants
- [ ] Theatre: stage, curtain, footlights, prop chest, audience bench
- [ ] Teleportation circle with its ring of light
- [ ] Menagerie: cages in three sizes, feeding station, perch, terrarium
- [ ] Gaming hall: card table, dice table, wheel, betting desk
- [ ] Scriptorium: copy desk, drying line, binding press
- [ ] Meditation chamber: mat, sand garden, singing bowl
- [ ] Observatory: great telescope, star floor
- [ ] Guildhall: long desk, guild shields
- [ ] Sacristy, reliquary, sanctum: vestment stand, holy font, reliquary niche
- [ ] Trophy room: mounted heads, trophy case
- [ ] Demiplane: broken floor floating in void

### 18. Town
- [ ] Town fountain, statue, notice pillar, market cross
- [ ] Street lamp, bench, planter, drain, cart rut
- [ ] House front in poor, common and rich make
- [ ] Shed, outhouse, stairs outside, balcony, dormer, chimney pots
- [ ] Courthouse dock, bank counter, school desks, bathhouse
- [ ] Carpenter, potter, weaver, tanner, dyer, chandler, barber, printer
- [ ] Graveyard gate, mausoleum, bell tower

### 19. Poor, broken and left behind
- [ ] Mended, broken and looted makes of bed, table, chair, chest, shelf, counter
- [ ] Straw pallet, patched blanket, rag curtain, makeshift stove
- [ ] Boarded window and door, barricaded door
- [ ] Fallen roof beam, hole in floor and roof, burnt wall
- [ ] Broken statue, toppled column, torn banner
- [ ] Dust sheets over furniture, faded rug, spilled drawer
- [ ] Occupiers' marks: crossed-out sign, looted pile, tally wall

### 20. Temples and other planes
- [ ] Stained glass, holy font, pulpit, organ, confessional
- [ ] Great idol, sacrificial altar, summoning ring
- [ ] Library ladder, reading table, archive shelf
- [ ] Sewer grate, pipe outlet, walkway, sludge
- [ ] Torture-free interrogation room, oubliette, guard desk
- [ ] Portal frames, feywild and shadowfell plants, infernal ground, celestial floor

---

## When all of it is done
- [ ] Anything still worth knowing goes into the skill's guides.
- [ ] Delete this file.
