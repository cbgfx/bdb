# Mechanics patterns

Building blocks to combine. Avoid repeating a whole puzzle.

## Proven, with code to copy
| Pattern | How | See |
|---|---|---|
| Slide along a track | drag updates `anim`; `end` snaps and writes `S` | shadow-temple `hits` |
| Linked or mirrored twins | store one value, derive both positions | shadow-temple `pillarX` |
| Hold several, then be judged | list in `S.held`; the last one starts `later(850,judge)` | shadow-temple `toggleHold` |
| Rotate in steps | store the step; ease the angle by the shortest way | tidewell `turnMoon`, `update` |
| Trace a beam, flow or current | pure function from state to a path and an end | tidewell `trace` |
| Commit lever | players set up freely, then pull; input locks while it plays | tidewell `fire`, `judge` |
| Rising hazard | an integer level in `S`, eased in `anim`, shown by the room | tidewell `S.flood` |
| Reveal | paint the secret into the map; cover it with a sprite or effect | tidewell pool |
| Move to another room | `goTo(id)` from a door hit | gallery |
| Secret door | paint the wall unbroken (`occlude:false`), record occluders with the gap; `S.found` (DM) adds a faint seam sprite and the hit, `S.secret` slides a `wallSlab` sprite into the wall, clipped to the gap; list it in `doors()`, and opening it reveals the room behind. Never in `hits()` before it is found | Seven-layer gauntlet library and crypt |
| Weights on twin pulleys | loaded letters per side; ownership by placement order; gate eases to a pure `gateGoal(S)` | `adventure-patterns.md` |
| Linked mechanism chain | declare it: plate `on reach:down` → portcullis `stop:'raised'` (`requires` the winch) → `reveal` vault, `event`. No code; one undo step | `scripts/fixtures/mechanism-works`, Mechanisms in `engine-api.md` |
| Portcullis, lift, ferry, trapdoor, rotating seal | a `transform` with `elevate`, stop `z`, `path`, `tilt` or `rotate` and discrete stops; `passage` for sight and movement | same |
| Filling or draining a basin | a `liquid` with stops as levels and a `source`; a sluice gate's `reach:open` sets it | same |
| Localized corruption or consecration | an `aura` over a region with levels (off, faint, strong) | same |
| Collapsing floor, bridge or pillar | an ENV `structure` object; the DM or an `{object, action:'collapse'}` output decides | same |
| Permanent change of a place | a second floor painted in advance, a saved flag, a redirect in the old floor's `enter` | `adventure-patterns.md` |

## Sketches for others (not yet built)
- **Weights and scales:** each weight's owner is null, left or right. Totals are sums; tilt eases towards `clamp((l-r)/40,-1,1)`. Drop on the nearest pan within about 90 units, otherwise return home.
- **Sequence (chimes, plates):** the pressed list grows; on the first mismatch, punish and clear. Light each correct step, unless mystery is the point.
- **Pressure plates and statues:** a plate is down when a statue lies within 40 units. Derive this; do not store it.
- **Pipes and gears:** rotate pieces; search outward from the source through matching openings after each change. Animate only connected pieces.
- **Timed danger:** count rounds, advanced by a DM button. Real-time countdowns punish table talk, so use them only if asked.
- **Hidden trap:** nothing on the player side may hint at it, including the cursor. Leave it out of `hits()` and give the DM a Trigger button.
- **Combat terrain:** collapsing floor, lava or darkness that the DM switches: a `structure` object, a `liquid` or an `aura`, with the rules text in DM notes.
- **Doubling damage:** compute the dice from the failure count. Confirm any cap with the user, and show the DM what the next failure will cost.

## Rules of thumb
- The DM window holds only what players cannot do on the map (lifting a roof, revealing, overriding a puzzle). Doors, hearths and levers the players can click need no DM button; a room with many of them gets unruly.
- Write the win test as a pure function of state, so tests can try every combination.
- Hunt for shortcuts. In the Tidewell, light could pass straight to the lens with two mirrors edge-on, so the rule became "touch all four", and a clue says so.
- Every clue must be true and sufficient. Solve the puzzle from the clues alone before delivering. If you invent a rule, give players a fair way to learn it.
- Wrong answers should teach: show where the beam went or which side dropped, without naming the fix.
- A failed attempt must never make the puzzle unsolvable.
- A named scene (abandoned, destroyed, corrupted) is narrative configuration, not progress: it changes only what it names and keeps what play changed. Never use one to reset a puzzle; use Reset in Session.
- Lock input during resolution, and unlock it on reset.
- Write consequences in table language: who is affected, dice, damage type, save, DC, area. Put them in `dmLog`.
- The DM can do anything players can, undo it, and skip it.
