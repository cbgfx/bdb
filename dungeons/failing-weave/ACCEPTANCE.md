# The Failing Weave: acceptance status

Built from `adventure imports/Level 4 -alt.jpg` (5600 x 6800 px, 50 px a square) and `g2c5---the-failing-weave.adventure.json`. Checked against QA-REVIEW.md sections 8 and 9 on 2026-12-15. `test.mjs` holds the automated checks (49, all passing).

## How it was made
- `import/seeds.json`: one point per area label on the map (river points kept in water). `trace-map.mjs ... --margin 8` wrote `import/geometry.json`, `import/areas.json` and `import/overlay.png`; the first two are copied into `data/`.
- `read-adventure.mjs` wrote `import/adventure.md` and `import/adventure.json`; `data/notes.json` holds each area's title, note and encounter names, and the adventure-wide notes.
- The page contains no image and no adventure JSON: only traced outlines, the notes text (DM window only) and the dungeon's own artwork.

## Section 8
| Item | Status |
|---|---|
| Geometry | Traced outline, river, lake, island, purple refuge floor and sand match `import/overlay.png`. Checked automatically: every area's starting point in its own room, 16A surrounded by water, the river continuous edge to edge, the 12B log with floor at both ends and a void beneath, both arch gates in their areas. **Needs your sign-off:** a square-by-square comparison with the map, and the 12B crevasse, whose shape is approximated (the map's dark gap was traced as floor). |
| Navigation and concealment | Only Area 1 revealed at start; nothing in the fog can be clicked or hovered; the Entire Map works (benchmark, both browsers). Each area reveals as a whole. |
| Rendering and scale | Measured in Chrome and Firefox on the development machine (`references/large-floors.md`): 45 / 111 ms a tile, 1.5-1.9 / 4.9-6.0 s to fill a view, 0.3 / 0.5 s to return. **Pending:** the table machine (HD 530, Linux, Firefox) and endurance cycles there. |
| Visual acceptance | Screenshots reviewed: fitted, mid and close views of the river, lake, island, bridge, grove, scavenger branch, refuge, crystals and warrens. **Needs your sign-off.** |
| Gameplay and persistence | The finale, boat result and gates are set while the players are at Area 1 with the island's tiles unloaded; they survive closing the browser; the finale is logged once; resetting Area 10 changes nothing else; the floor settles after the finale. The save-failure warning is the engine's existing one. |
| Offline and scope | The page makes no network requests and carries no image or adventure JSON. Encounters are named as "In Beholden" with no statistics. **Pending:** a manual open in Firefox with networking disabled. |
| Regressions | Full suite, all dungeons and the frozen hashes pass. |

## Section 9, what is in the page
- Every area of the notes is a room with its notes in the DM window; Areas 16 and 24's whole-area notes appear with each lettered part. "Area 11" and "Area 12" encounters are listed with their lettered parts.
- Set pieces where the map draws them: the 12B log over the crevasse; the 16A island with the petrified otyugh; the 10 arch gate (web-filled chamber) and the 11C gate against the wall, both shown only once the DM marks them found; the 13 grove's 18 canopies and two fallen trunks at the map's positions; crystals in 5, webs in 9 and 10, orange caps in 11A as on the map.
- Objects the notes establish, placed with artistic discretion (no positions given; scenery only, no rules attached): two rafts with poles moored on Area 14's floor at the points nearest the river, the damaged rowboat in Area 18's river inlet against the rock, and Klaabu's statue on a plinth in the clearest part of 21A. Checked automatically: rafts on 14's floor near water, rowboat in water in 18, statue on 21A's floor.
- Other dressing (fungi, rocks, rubble, bones, crates, sacks) is reusable artwork scattered in each area as atmosphere; it marks no mechanics.
- DM controls only where the source sets them: the boat check at 16B records the DM's result in the source's words (3+, 2, 0-1 successes; nothing is rolled), and the boat appears stable or flickering on the lake; the finale at 16A opens the fracture with memories circling inward. No Temple interior exists.

## Not built, because the source leaves it open
- Raft capacity: unsourced, so nothing in the page limits or counts passengers.
- Where the memory boat manifests: placed on the north shore of the lake; the notes do not say.
- Tripweb and rockfall positions (9), the hidden trigger of the 10 gate, Klaabu's components (21A), the smoke pipe (23), the corpse in 13 and the pick in 17: no positions or rules in the map or notes.
- Reality Slip, Echo Tide, River Gift, Null Choir and Lyra's Echo: narrated by the DM; no visual cue is authored in the source.
- Area 18's extent: its label sits on rock; the seed was put in the nearest river inlet, unconfirmed.
