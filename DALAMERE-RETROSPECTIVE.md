# Dalamere retrospective

What building Dalamere taught, for the next agent building something as large. Dalamere has four floors, two puzzles each existing in two versions, a permanent collapse into a merged temple, and a trading town. It finished with 126 browser checks passing at 60 fps.

Nothing in `dungeons/dalamere/` was changed for this review, nothing was committed and no release was frozen.

**Where things are**
- **Patterns and traps, to use while building:** `.agents/skills/beholden-dungeon-builder/references/adventure-patterns.md` (new). SKILL.md and mechanics.md now point to it.
- **Artwork proposed for the canonical library:** `prototypes/asset-bank/claude/dalamere-contributions/` (staged; awaiting approval).

## 1. Why it took as long as it did
The puzzle rules themselves were quick to write and to verify exhaustively. Time went to the following, roughly in order of cost:

1. **Finding out how the API behaves by reading source.**
   - Painter options and conventions are spread across the engine source: `stone` options, `slideTrack` sockets, wall winding, `doorLeaf` layout.
   - The manifest doesn't make obvious which assets are assemblies. Assemblies need `paintAssetPart` rather than `place`.
   - Each of these meant a grep through `engine/` and `library/`, or a failed run.
2. **Layout decisions made after code existed.**
   - The temple first exceeded the untiled-floor limit and was redesigned to 1560 x 1260.
   - Walls, door lines and room shapes were moved to the 60-unit grid after hits and occluders already depended on them.
   - Mirrored wall runs drew inside out until they were reversed.
3. **Gotchas that each cost a full test cycle.**
   - Ten are listed in the traps table of `adventure-patterns.md`:
     - assemblies aren't props;
     - `meadow` needs three tones;
     - the reserved `KEY`;
     - DM button prefixes;
     - Reset re-fogs and fogged hits vanish;
     - `draw` stretches;
     - blend-mode ghosts;
     - wall winding;
     - a log check passing for the wrong reason;
     - unscalable helpers.
   - An isolated iteration run took 30 to 70 s. The final 126-check run took about 140 s. Diagnosis came on top of each.
4. **Visual rounds on bespoke art.**
   - Each floor needed two or three screenshot rounds:
     - the pelts read as planks;
     - the roofs were flat;
     - the doorway was too faint;
     - the tracks overlapped;
     - the dirt path looked like a hedge;
     - the plank bridge was poor next to the existing `bridgeSpan`.
   - Several of those fixes were "use the canonical asset", found late because the library was searched after painting rather than before.
5. **Inherent size.** Two linked puzzles in two versions, ownership rules, a transformation, persistence, backtracking and DM overrides need a long test. That part of the cost is legitimate.

**What would have made it faster without losing quality:**
- **A planning sheet before any code:**
  - floor sizes against the tiling limit;
  - grid-aligned room rectangles;
  - mirror functions;
  - an artwork list resolved against the manifest, with each id marked prop or assembly.
  - Items 1, 2 and 4 above mostly disappear.
- **The traps table**, now in `adventure-patterns.md`, read before starting. Item 3 mostly disappears.
- **Puzzle rules as pure functions, checked in `d.ev` (or Node) first.** Then the playthrough, then visual rounds on one floor at a time. The art rounds never broke the tests, and the mechanics bugs were the expensive cycles.
- **An asset lookup that prints, for a name:**
  - the id;
  - prop or assembly;
  - its parts;
  - its options.
  - This is proposed in section 6, not built.

## 2. Lessons
- **The library comes first.** Search the manifest by every noun in the brief before painting. In Dalamere, the arch, the chain, the bridge, the torches, the pier, the bitts, the anchor and the well were all already there.
- **Derive, don't store.** Every Dalamere state bug that the tests caught came from stored values that could go stale:
  - mirrored positions;
  - weight ownership;
  - gate heights;
  - echo glows.
  - All were rewritten as functions of a minimal `S`.
- **Persist the fact, not the transition.** `S.collapsed` is saved; `arriving` is not. A refresh during the collapse lands in the merged temple without replaying anything.
- **The engine's room Reset is a fog reset too.** Puzzles the players have found need their own reset command.
- **Passing tests say nothing about looks.** Every bespoke object needed changes after its first render.

## 3. Reusable patterns
Full write-ups with code are in `adventure-patterns.md`. In short:

- **Permanently transforming geometry while keeping gameplay state** (the most valuable pattern):
  1. Paint the changed place as a second floor in advance.
  2. Keep one saved flag in the room that causes the change.
  3. The new floor's rooms read the old rooms' state through `roomState()`, so solved stays solved.
  4. The old floor's `enter()` redirects to the matching new room when the flag is set (`later(30,goTo)`), and every door routes by the flag.
  5. `prepareFloor()` warms the new floor while the old one is in use, so the move is instant.
  6. A one-shot `arriving` variable plays the arrival effect once.
  7. The DM gets `collapse` and `restore` on both floors.
  - No engine change was needed. The old floor stays in the file, so restoring is free.
- **Linked and synchronized objects:**
  - one stored value drives both twins (`p` and `-p`);
  - counterparts by index (`id^4`).
- **Constrained dragging:**
  - `drag.move` clamps a provisional value into `anim.drag`;
  - `end` rounds it and writes `S`;
  - no drag while a judgement is pending.
- **Shared puzzle state with ownership:** placement order stamps (`S.ord`), with the earlier stamp winning.
- **Gauges:** an animated mechanism eases toward `goal(S)`, so refresh, reset and DM overrides all show correctly with no special cases.
- **Interrupted judgements:** keep the timer handle, cancel it on every override, and re-start it in `enter()` if a refresh interrupted it.
- **Magical distortion:**
  - doubled sprites drifting with time in `draw`;
  - `source-atop` ghosts;
  - a veil effect in a wall slot without an occluder (a translucent barrier).
- **Settlements:**
  - cobbled streets;
  - roofs rather than floor plans;
  - one square with a focal object;
  - stalls at the edges;
  - edge context (pier, bridge);
  - lanterns counted against the 32-light limit.
- **DM overrides:**
  - every player action is available to the DM, along with undo and skip;
  - damage is rolled and logged with the next failure's cost shown;
  - puzzle resets keep the fog reveal.

**General technique vs Dalamere-specific logic.** The patterns above are general. The rules of the opposites and the weights stay in Dalamere's `dungeon.js` and are not candidates for the engine:
- the element pairings;
- the 128 target;
- weightless twins;
- escalating d6;
- the four-pillar alignment.

## 4. New reusable artwork
Of the bespoke art you named, the following can become general-purpose canonical assets. Generators, draft manifest entries and a render are staged in `prototypes/asset-bank/claude/dalamere-contributions/`.

| Dalamere art | Proposal | Why it generalises |
|---|---|---|
| Magikite engine | `arcaneReactor` (4 colours) | Any arcane engine room or artificer's hall; nothing canonical is this large |
| Magikite fractures | `glowFracture` (4 colours) | Self-lit cracks around any magical source; `floorCrack` is plain stone |
| Magikite crystals | not proposed | `crystalCluster` and `crystal` already cover them |
| Dimensional doorway | `standingDoorway` (3 stones, 4 gems) and a `frame` sprite | Any free-standing gate. The doubling animation is a draw pattern, documented rather than built into the asset |
| Counterweights | `counterweight` (6 shapes, optional letter) | Balance puzzles, lifts and gate machinery; all the same size, so none gives away its weight |
| Pulley mechanism | `counterweightPulley` and `wheel`/`cradle` sprites | Any lift or gate counterweight. `snatchBlock` is ship rigging, not this |
| Barbarian hides | `animalHide` (4 tones) | Halls, lodges and camps; `rug` is woven |
| Astral ships | `sailingShip` (3 hulls, 3 sails) and a `vessel` sprite | Ports and bays as well as astral docks; the library has only a rowboat and a helm |
| Settlement roofs | `hippedRoof` (sized, 5 tones, chimney), `conicalRoof` | Any town from above; only a legacy `thatchRoof` exists |
| Market stalls | `marketStall` (6 canopies) | Markets, fairs, docksides |

Left in Dalamere:
- the astral sky and floating rocks (one use so far);
- the key;
- the inscriptions;
- the lettered weight set as a puzzle component (the generic `counterweight` covers the art).

## 5. Skill improvements
**Done** (documentation only):
- New `references/adventure-patterns.md`, covering:
  - planning;
  - transformation;
  - linked state;
  - drawing techniques;
  - settlements;
  - DM resets;
  - the traps table;
  - testing a long adventure.
- SKILL.md: one sentence in Build and one row in Files.
- `references/mechanics.md`: two rows in "Proven" pointing to it.

**Proposed** (in files other agents are currently editing, so these await approval):
- `engine-api.md`: next to `paintAssetPart`, state that `place()` fails on assemblies, and how to tell an assembly in the manifest (`type: "assembly"`).
- `engine-api.md`, Fog: state that room Reset re-fogs and that fogged rooms have no hits.
- `testing.md`: `d.dm()` takes `room>cmd` only on floors with several rooms; `d.reload()` closes the DM window.
- `engine-api.md`: a short table of the painter options agents most often had to look up (`stone`, `wood`, `walls`, `slideTrack`, `doorLeaf`, `meadow`).

## 6. Framework changes (proposals only, nothing implemented)
| Proposal | Kind | Recommendation |
|---|---|---|
| `scripts/find-asset.mjs <words>`: prints id, type, parts and options from the manifest | New script, no engine change | **Recommended.** It removes the biggest single lookup cost |
| `place()` on an assembly id: say "use paintAssetPart(L,'id','part',...)" in the error | One-line engine message | Recommended; cheap |
| Floor labels: the DM window adds "(underground)" to any floor with `level<0` (`dmWhere`, core.js). Dalamere's temples are on another plane but have to sit below the tower, so they read as underground | Engine: an optional floor `where` label | Low priority; reported to you during delivery |
| `d.dm()` accepting `room>cmd` on single-room floors | Test driver | Optional convenience |
| A "keep reveal" option on room Reset | Engine | **Not recommended.** The one-line `resetPuzzle` covers it, and documentation now says so |
| A transformation or linked-puzzle abstraction | Engine | **Not recommended.** Existing `goTo`, `roomState`, `prepareFloor` and `later` were enough |

## 7. Avoid these next time
- Painting bespoke props before searching the manifest.
- Writing room code before fixing floor sizes, grid alignment and room rectangles.
- Calling `place()` on an assembly, naming a constant `KEY`, or giving `meadow` two tones.
- Testing DM commands with a room prefix on a single-room floor.
- Using the engine's Reset as a puzzle reset.
- Stretching sprites with `draw()` to rotate them; using blend modes for ghosts.
- Asserting on `ALL.log` without filtering to your own entries.
- Running the non-isolated test while iterating: it rewrites the page and proof each time.
- Treating a green test run as visual acceptance.
