# Dalamere: DM operating guide

**File:** `dalamere.html`. It works offline and needs no installation.

## Setup

- Open the file in Chrome, Edge or Firefox and put the window on the players' screen. Press **Fullscreen**.
- Press **Shift+D**, or the **DM** button at the bottom left, to open the DM window. Move it to your own screen.
- Player-screen controls:
  - mouse wheel zooms;
  - right-drag pans;
  - **0** or **Fit map** fits the whole map;
  - **G** toggles the grid.
- Everything saves automatically, including closing the browser.
- **Reset Dungeon**, at the bottom of the DM window, asks first. It restores every floor. It leaves the players on the floor they are on, so click **Tower of Thinking: Antechamber** afterwards to start again from Melvin.

## The DM window

- **Floor selection** jumps the players to any floor.
- Each floor shows its own controls under **Puzzles and Mechanisms**, its inscriptions under **Clues and Handouts**, and the private **log**, where every damage roll is written.
- Players never see numbers.

## Floor 1: Tower of Thinking, Antechamber

- Battle map for Melvin. The map places and runs no creatures.
- The staircase at the top is sealed by a violet barrier. When the party may climb, press **Open the stairs**; players then click the staircase.
- **Seal the stairs** puts the barrier back.

## Floor 2: Tower of Thinking, Portal Chamber

- The doorway at the north keeps doubling and the floor portal is inert.
- **Using the Gyre:** when a player clicks the doorway, the map treats it as the Nyxfall Gyre being used there. The projections align over about three seconds, then the doorway stabilises and the portal ignites. Clicking the portal takes the party to the temple.
- **Overrides:**
  - **Use the Gyre now** stabilises the doorway without a player click.
  - **Return the doorway to doubling** undoes it.
  - **Send players through the portal** moves the party.
- The spiral stair at the south leads back down.

## Floor 3: Shadow Temple (doubled)

- The players arrive in the shared corridor at the bottom. Both Chambers of Opposites, West and East, open off it; the violet veil between them is the dividing wall.
- The rest of the temple is under fog until it opens. Reveal or conceal rooms by hand under **Entire Map and Room Visibility**.

### Chamber of Opposites

**How players play it**
- Drag a pillar along its track. It snaps to left, centre or right.
- Its twin on the other side moves to the mirrored stop.
- Click a pillar to engage its button. The same element on the other side glows faintly, but is not engaged.
- Click again to release.
- When four buttons are engaged, the room judges after about a second.

**Solution**
- Pillar positions, West view: **Sun Right, Moon Left, Fire Left, Frost Right**. East mirrors them.
- Then engage four buttons at once:
  - all four elements;
  - Sun and Moon in opposite versions;
  - Fire and Frost in opposite versions.
- Four sets qualify. For example: West Sun + West Fire + East Moon + East Frost.

**Failure**
- Each operator of an incorrect pillar takes 2d12: Sun Radiant, Moon Necrotic, Fire Fire, Frost Cold.
- Who counts as incorrect:
  - **Invalid set:** all four engaged pillars.
  - **Valid set, pillars out of place:** only the engaged pillars whose element is out of place.
- The rolls appear in the log and in **Damage history**.
- Moving pillars never hurts anyone.

**Success:** both doors to the Chamber of Weights open, and the room beyond is revealed.

**Overrides**
- Set positions or buttons directly.
- **Align pillars**, **Release all buttons**.
- **Open/Close doors to Weights**.
- **Solve puzzle**.
- **Reset puzzle** keeps the map revealed. The engine's own **Reset** for a room also re-fogs it.

### Chamber of Weights

**How players play it**
- Click a weight to put it on its pulley's cradle, or drag it there. Click it again to take it off.
- Loading a weight fades its twin in the other version: the twin is weightless.
- The gate is the only gauge:
  - partly raised when underweight;
  - slammed shut when overweight;
  - fully raised at the right weight.
- A cradle holds three weights.

**Hidden values:** A 46, B 17, C 73, D 59, E 23, F 38. Each pulley needs 128.

**Solution:** one version **B + C + F**, the other **A + D + E**, either way round. No other arrangement works.

**Ownership**
- When both versions carry the same letter, the one loaded first has the weight. The other is weightless.
- Taking the first one off gives the weight back to the other.

**Judging**
- The third weight on a cradle judges that version.
- One or two weights never cause damage.

**Wrong third weight**
- Both gates slam.
- Every weight in both versions returns to the floor.
- Each character in that version takes Force damage:
  - first failure 1d6;
  - second 2d6;
  - third and later 4d6.
- The log pre-rolls five values, one per character; use as many as there are characters in that chamber.
- The failure counter is shared by both versions and is kept until you reset it.

**Success:** when both versions are correct, the gates lock open and the Chamber of the Deadman's Key is revealed.

A version that is correct while the other is not keeps its gate fully raised. The map treats the key room as open only once both are correct.

**Overrides**
- Load or unload any weight in **Pulley totals**.
- **Solve**.
- **Raise/Lower the gates**.
- **Return all weights to the floor**.
- **Reset failure counter**.
- **Reset puzzle**.

### Chamber of the Deadman's Key

- **Taking the key:** clicking it starts the collapse. The temple shakes, Magikite surges and the veil tears outward. After about four seconds the party stands in the merged temple, in this chamber.
- **Overrides:**
  - **Take the key (play the collapse)**.
  - **Collapse reality now**, which has no sequence.

## Floor 3b: Shadow Temple (merged)

- There is one reality and three rooms:
  - Opposites, with its pillars set solved;
  - Weights, with its gate raised;
  - the key chamber, with its pedestal empty.
- No veil, West/East labels or duplicates remain. The rooms stay open for backtracking, and both puzzles stay solved.
- **The exit arch at the bottom now leads to the Astral Sea.** The portal in the tower and the doubled-temple floor button both bring the party here, never to the doubled temple.
- **Restore the doubled temple** undoes the collapse, for mistakes only. Puzzle states are kept.

## Floor 4: Astral Sea, Trading Town

- A peaceful map to explore:
  - market square;
  - streets;
  - houses and an inn;
  - docks with two moored vessels;
  - a bridge to a small islet.
- Nothing is scripted.
- The glowing arch at the west end leads back to the merged temple.

## If something goes wrong

- **Refresh the player page:** everything comes back as it was. A judgement interrupted by a refresh runs again.
- **Wrong floor:** use Floor selection.
- **The map shows the wrong state:** use that room's overrides, or **Reset puzzle**.
