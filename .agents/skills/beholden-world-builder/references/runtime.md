# The runtime and `.bwb` packages

**BWB Runtime Environment (RTE):** one offline page, `dist/bwb-runtime.html`, with the engine, DM window, spell list, artwork modules and shared artwork. It opens maps from `.bwb` files and adventures from `.bwa` files.

**This is the canonical BWB architecture.** There is one engine, one DM window, one asset library, one material registry and one spell catalogue, and they live here. An adventure never brings its own version of any of them. Standalone HTML pages are legacy releases: existing ones keep working and are never rebuilt without being asked.

**Package (`.bwb`):** one map, a single place: its floors, rooms, logic, notes and own artwork. It holds no engine, so every compatible package gains a runtime improvement without being compiled again.

```
node scripts/runtime.mjs                      dist/bwb-runtime.html      after a change to engine/, library/ or runtime/
node scripts/build.mjs <folder>               <folder>/<id>.bwb          the usual build
node scripts/build.mjs <folder> --html        <folder>/<id>.html         legacy: a standalone page with everything inside
node scripts/build.mjs <folder> --both
node scripts/test.mjs <folder>                the dungeon's own tests, played in the runtime
```

Both outputs come from one compilation, and `runtime/compose.mjs` puts the page together in both cases. Never add a second version of anything in one of them.

## How it runs
- The start page opens files by button or drop, any number at once, keeps them in IndexedDB until they are removed, and resumes them. Adventures come first, in violet and named "Adventure: "; maps are blue. **How to use** opens an offline guide to opening an adventure, setting up the player and DM displays, and backing up progress. A refresh returns to the adventure that was open.
- Each adventure gets a frame of its own. The current map stays visible while its replacement starts. Once the replacement is ready, the runtime saves the previous adventure, closes its DM window, releases its WebGL context and removes its frame. A startup failure leaves the previous adventure open.
- Direct DM map interaction (right-click context menus, spell targeting, and marker placement) is always enabled on the main display — there is no Player-safe map or DM Map Mode toggle. Private markers and DM notes remain hidden from the player display via their own visibility flags.
- `engine/session.js` holds the only link: `HOST` is the runtime, or null in a standalone page. Do not branch on it elsewhere without need.
- `?diag=1` on the runtime's address turns diagnostics on. `?test` lets the test drivers read inside the frame.

## Adventures: `.bwa`
A Beholden Dungeon Adventure is a small JSON file that names maps in order and never contains them. The user makes one with **Create Adventure** on the start page, without Claude: add maps, order them, click a spot on each of two maps to connect them, add notes and encounters. `runtime/plan.mjs` defines, checks and writes the format; `runtime/journey.js` plays it; `runtime/editor.js` is the page; `engine/trip.js` is the part inside a map.

```json
{"format":"bwa","schema":1,"id":"dalamere","title":"Dalamere","start":{"night":false,"weather":"clear"},
 "places":[{"id":"temple","map":"dalamere-temple","title":"Dalamere Temple"},{"id":"harbour","map":"zandria-harbour","title":"Zandria Harbour"}],
 "links":[{"id":"arrival","a":{"place":"temple","exit":"arch"},"b":{"place":"harbour","exit":"tower"},"both":false,"label":""}],
 "notes":[{"id":"n1","place":"harbour","room":"inn","title":"Rumours","text":"**Bold**, lists with - and blank lines"}],
 "encounters":[{"id":"e1","place":"harbour","floor":"zandria","x":900,"y":600,"name":"Dock thieves","creatures":"- 4 bandits","text":""}]}
```

- `map` is the `id` of a `.bwb`. The same map may be used more than once, each with its own progress. A connection's end is an exit of the map or a spot (`floor`, `x`, `y`). Its pin shows wherever the map is revealed; a way the table must not know of yet gets no connection, the DM goes there from Location.
- **Belongs to the adventure:** time of day, weather, story notes, encounters. **Belongs to the map:** everything that happens in it, traps and Interactions included. The map's own notes are not shown during an adventure.
- The DM window stays open from map to map: the next map takes over the same window (`releaseDM`, `openDM(given)` in `engine/core.js`). Anything added to that window must hang its listeners on the signal it is given, or they pile up.
- A map that is missing is named with its file; dropping it goes on. No map ever needs a rebuild to be joined.
- Text in a `.bwa` is always text, never markup.

## Package format 1
A small JPEG of the map, then an ordinary ZIP file (its positions count from the start of the file). `build.mjs` adds the picture by itself (`scripts/picture.mjs`): the first floor, whole and by day, or the one named by `"preview":"<floor id>"` in `adventure.json`. It is not part of the build number, and `bake()` alone writes none.

**Thumbnails:** Windows shows the picture once `windows-previews.reg` (repository root) has been opened on that computer; it points `.bwb` at Windows' own picture reader, for that user only. Linux file managers go by the content and take the file for a JPEG, so they should show it without any setup (not yet tried on a Linux desktop).

Images are stored and read when first needed; text is deflated. The same source gives the same bytes.

| File | Contents |
|---|---|
| `bwb.json` | `format`, `schema`, `adventure` (`id`, `title`, `subtitle`, `stateVersion`, `build`), `requires` (`api`, `features`, `modules`, `sharedImages`), `source` (`modular` or `script`), `scripts`, `compiledWith` |
| `adventure.json` | Modular adventures: floors, rooms, connections, placements, notes |
| `art.json` | Artwork records: size, occlusion and the content hash of each image |
| `art/<hash>.webp`, `.png` | Images that belong to this adventure |
| `scripts/` | `library.js`, and `rooms/<id>.js` or `adventure.js`, when there are any |
| `data.json`, `style.css`, `assets/` | As in the source folder, when present |

Before anything runs, the runtime checks the index, names, checksums, identity, format, interface, features, modules, every image reference and the syntax of scripts. A refusal says what is wrong, what to do, and which BWB versions are involved. A wrong file opened during play shows that message and leaves the game running. If a package has the `id` of an adventure with another title, the runtime asks before it takes over that progress.

**Compatibility.** Raise `BWB_SCHEMA` (`runtime/package.mjs`) only when older runtimes cannot read the file, and keep reading the old one: `OLDEST_SCHEMA` and `OLDEST_API` say what is still played. Raise `BWB_API` only when something adventures may use is removed or changes meaning. A new optional ability goes in `BWB_FEATURES`. A package that declares mechanisms or scene states requires the features `mechanisms` and `scene-states`, and one with shared rock or grass requires `repeating-ground` (with stamps, `stamps`), so an older runtime refuses it with the reason instead of showing a map whose gates never move.

## Shared artwork
`library/bank/` holds finished images of canonical assets, listed by `library/bank.json` and named by their content. The compiler leaves an image out of a package when the bank has exactly that image. Thirty chairs are thirty positions and one image, in the file and on the graphics card.

- `node scripts/bank.mjs` prepares the images for the recipes; `--check` verifies. It drops images no recipe uses any more, so after an asset is repainted, **rebuild every adventure that shares its pictures**: the runtime refuses a package whose shared pictures it no longer has, and says so.
- Add a recipe only for an asset that several adventures use as a separate object.
- Floor maps and tiles are always the adventure's own. `--no-shared-art` puts every image in the package.

**Fixed scenery is still baked into the floor.** Measured with 60 fixed props in one hall: baked, they add 265 KB to the package and nothing to drawing or graphics memory; drawn as shared sprites, a full redraw took 1.7 ms instead of 0.8 ms in Chrome. The floor image dominates the size either way. Only what can move, change or disappear is a separate sprite.

## Scripts: the extension interface
A package without scripts is data. It opens without a question. Rooms can do this in `room.json` alone: `placements`, `objects` (destructible), `assemblies` (working hearths) and `lamps`. See Modular adventures in `engine-api.md`, and `scripts/fixtures/declared-hall/`. Use a script only for what these cannot express.

A script uses the functions and room hooks in `engine-api.md`, and nothing else in the page. The runtime runs it in a block of its own, so a name added to the engine later cannot clash with one in an old package. A script is trusted code: **it is not sandboxed** and can reach the whole page and every adventure's saved progress. Selecting or dropping a .bwb file opens it directly after package validation. Only open packages from sources you trust.

What the runtime does enforce:
- A content policy blocks loading from and sending to a network, for the page and for adventure code. It cannot stop a script from navigating the window, so it does not replace trust.
- From `adventure.json` only data is taken. In a package without scripts, texts and data are also cleaned of anything that could run.

**Prefer data.** Every room that needs no script is one nobody has to trust. When several adventures need the same script, propose a declarative form for `room.json` instead of copying it.

## Progress
- Saved in the browser under `bwb:<id>:v<stateVersion>`, apart from the package. In an adventure each stop has its own: `bwa:<adventure>:<place>:<map>:v<stateVersion>`, with the open map, time, weather and finished encounters under `bwa:<adventure>`. A map played alone and the same map in an adventure never touch each other. Fog, objects, damage, spells, weather, light, the open floor and the undo list are part of it.
- Rebuilding an adventure or updating the runtime keeps progress. Keep `id` and object ids. Raise `stateVersion` only when old progress cannot be used.
- **DM window > Session > Export save / Import save** moves progress between computers as JSON: `{format:'bwb-save', schema:1, adventure:{id,title,stateVersion}, savedAt, state}`. Import refuses another adventure, another `stateVersion`, a newer schema or a damaged file, and changes nothing until the DM confirms. During an adventure the file (`bwa-save`) holds every map of it. Log lines from a file keep only plain text markup.
- A full dungeon reset or confirmed import creates a recovery checkpoint first. **Session > Restore checkpoint** lets the DM restore it after confirmation. Restoring also checkpoints the session it replaces. The checkpoint lives in the same browser profile as progress.
- **Undo** is one list, newest first, for spells, damage and room visibility: `BWB_UNDO` in `engine/core.js`. Entries are data, so they survive a restart and travel with a save. A new kind of change registers `BWB_UNDO.handle(kind,{live,undo})` and pushes `{kind,id,label,data}`.
- Firefox keeps progress for each file address. Update the runtime by replacing the file in the same place; if it moves, export the saves first.


## Tabletop presentation

The DM window opens at about 1080 x 780, just large enough to show every section, then wherever and however large it was last left. A small map sits beside two columns (three from 1600 px) with no tabs, and a click on a section's heading folds or opens it (kept with the DM's preferences); below 960 px it shows one tab at a time, and **Map** is one of them. The map zooms to the room chosen in Location. That map is a still picture, taken again when a change has settled, so it never animates. Right-click the overview to place a marker or add a private note. In a narrow window on a single-room floor, select **Show overview** first.

Spells are aimed on the player screen: choose one in **Spells**, press **Target on map**, then point and click on the main map or overview. Q, E and R turn the spell; Esc or a right-click cancels. Pins, circles, crosses, arrows and text can be placed directly on the main map or overview, freely or snapped to the active grid centre. Highlighted squares always snap. Arrow direction is in clockwise degrees from right. Colour, label, optional elevation and player visibility are set in the marker editor.

Right-click an item, or open a marker from the Map list, to edit, move or remove it. After **Move**, click the destination on the current floor. The Map list follows the Location filter. Clear markers by selected room, floor or adventure. Clearing a scope is a single undo step. Private markers appear on the DM overview only. Player markers draw only at revealed positions and pass through the existing fog canvas, which also masks any part extending across a concealed boundary.

Authored notes stay in **Adventure**. Add DM notes by right-clicking a location, a room row or an addressable object in the DM window. Map notes have a world position, room notes are keyed to the room, and object notes follow the object when it has a live map position. The **Notes** tab shows every note in full, whether or not it has a map position, and clicking a note on the overview opens it there. Private note content and symbols appear only in the DM window. The Session undo list and save exports include both notes and markers.

**Visual acceptance package.** Build `scripts/fixtures/lantern-gatehouse` to a folder of your choice (below) and open it in the runtime. The approach leads to a hinged oak door and a furnished guardroom. Click the cold hearth to kindle it, then click again to extinguish it. In the Gate Chamber, use Discover on the secret entrance from Interactions, then click the panel to open it. The winch raises the portcullis over the stair to the undercroft. The Environment tab changes weather above ground.

The synthetic `scripts/fixtures/tabletop-presentation` package exercises renderer and session edge cases. It is an automated fixture.

`dist/` holds only the runtime. Build packages and previews elsewhere; the regressions build their own into the test artifacts.

```powershell
node scripts/runtime.mjs
node scripts/build.mjs scripts/fixtures/lantern-gatehouse $env:TEMP/lantern-gatehouse.bwb
node scripts/gatehouse-regression.mjs      # builds its own fixture and runtime; all.mjs runs it
```
