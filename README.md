# Beholden Dungeon Builder (BDB)

Beholden Dungeon Builder compiles authored D&D encounters, puzzle rooms and multi-floor dungeons into `.bdb` maps. An adventure (`.bda`) strings maps together, and is made in the runtime. One offline page, the BDB Runtime, plays both with hand-painted procedural artwork, material-aware WebGL lighting, dynamic fog of war, and a separate DM window (`Shift+D`).

## Architecture

- **One runtime, many adventures (the canonical architecture):** `dist/bdb-runtime.html` holds the engine, DM window, spells and shared artwork. A `.bdb` package holds one map. A `.bda` file names maps in order with their connections, notes and encounters. Open the page in Firefox and choose or drop files; nothing needs a server or the internet. See [the runtime and packages](.agents/skills/beholden-dungeon-builder/references/runtime.md).
- **Pictures in the file manager:** open `windows-previews.reg` once on a Windows computer and every `.bdb` shows its map in Explorer and in the file dialog.
- **Complete build-time procedural artwork compiler:** Procedural painters (`paint()`, `room.sprites`, and `room.layers`) generate static floor surfaces, the selected detail tile level for large maps, material maps, and interactive sprite variants once during adventure construction (`scripts/build.mjs`).
- **Eight-layer logical scene model (`SCENE_LAYERS`):** Separates `0. terrain`, `1. architecture`, `2. furniture`, `3. interactive`, `4. overhead`, `5. spells`, `6. lighting`, and `7. fog`. Immutable layers are composited at build time to preserve GPU memory budgets, while independently addressable walls, furniture, interactive objects, and overhead roofs keep their own prepared sprites, logical identities, and dynamic occlusion over continuous underlying terrain.
- **Prepared runtime compositor:** Production builds carry prepared artwork: WebP q78 for the colour of maps and tiles, q90 for sprites, q82 for material maps (half size for maps and tiles), and lossless images for sprites that are only a mask. Runtime static procedural painting is eliminated (`paintCalls === 0`, `spritePaintCalls === 0`, `tilePaintCalls === 0`).
- **Development modes:** Pass `--overview-only` (partial tiled bake) or `--unbaked` to `scripts/build.mjs` during local iteration. Use `--all-levels` to bake every detail zoom level. Use `--quality=<number>` for WebP colour, from 0 to 1, with `0.78` as the default.

## Repository Structure

The canonical skill lives at `.agents/skills/beholden-dungeon-builder/`. It contains the engine (`engine/`), the runtime page and package format (`runtime/`), the compiler and tests (`scripts/`), the reusable asset catalog and shared artwork (`library/`), maintained examples (`examples/`), and regression sources (`scripts/fixtures/`). The golden visual reference is a frozen test build. The browser suites generate their other fixture pages in temporary directories.

Keep personal adventures, including source, custom assets, generated maps, release copies and session exports, in the local `dungeons/` directory or a private workspace. Keep incoming maps and Adventure exports in `adventure imports/` or the private workspace. Both repository directories are ignored. Browser session storage belongs to the local browser profile. Keep exports and copies of profiles private as well.

Codex and current Gemini CLI can read the canonical skill from `.agents/skills/`. For Claude Code, link `.claude/skills/beholden-dungeon-builder` to it. A Gemini installation using `.gemini/skills/` can use the equivalent link there. Use junctions on Windows or symlinks on Linux. Git ignores the local `.claude/`, `.gemini/` and `.vscode/` directories. [Claude Code skill locations](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview) [Gemini CLI skill discovery](https://codelabs.developers.google.com/gemini-cli/how-to-create-agent-skills-for-gemini-cli)

Keep local spell compendium exports in the ignored `compendium/` directory. The runtime uses the tracked spell catalog in `.agents/skills/beholden-dungeon-builder/library/spells.json`.

To share a source-only snapshot, run `git archive HEAD` on a verified tree. It leaves out `.git` and every ignored file.

New adventures use `adventure.json` with independent room modules. The compiler reuses unchanged baked artwork from an ignored local cache, while existing `dungeon.js` sources remain supported. See the [modular authoring reference](.agents/skills/beholden-dungeon-builder/references/engine-api.md#modular-adventures).

## Common Commands

All commands run from the repository root (requires Node 22+ and Chrome/Edge/Chromium):

```powershell
# Build the runtime page: dist/bdb-runtime.html
node .agents/skills/beholden-dungeon-builder/scripts/runtime.mjs

# Compile an adventure to dungeons/<slug>/<id>.bdb (--html: a legacy standalone page)
node .agents/skills/beholden-dungeon-builder/scripts/build.mjs dungeons/<slug>

# Fast unbaked development build
node .agents/skills/beholden-dungeon-builder/scripts/build.mjs dungeons/<slug> --unbaked

# Run an adventure's browser tests in the runtime
node .agents/skills/beholden-dungeon-builder/scripts/test.mjs dungeons/<slug>

# Search the canonical artwork library
node .agents/skills/beholden-dungeon-builder/scripts/find-asset.mjs <keywords>

# Rebuild the offline asset gallery
node .agents/skills/beholden-dungeon-builder/scripts/asset-gallery.mjs

# Run framework regressions
node .agents/skills/beholden-dungeon-builder/scripts/all.mjs
```

## Verification Suites

`scripts/all.mjs` runs all of these except `firefox-check.mjs`, several at a time (`BDB_JOBS=1` runs them in turn); `--changed` runs only those that cover the files you changed, `--maps` adds your adventures. It needs Firefox as well as Chrome, because the interaction claims are checked there with real pointer input. [The testing reference](.agents/skills/beholden-dungeon-builder/references/testing.md) describes each one.

- **Golden visual regression:** `scripts/regression.mjs`
- **Canonical artwork catalog:** `scripts/asset-regression.mjs`, with `check-materials.mjs` for the physical materials
- **Reused artwork, repeating ground and stamps:** `scripts/reuse-regression.mjs`, `ground-regression.mjs`, `stamp-regression.mjs`
- **Large tiled floors and earlier corrections:** `scripts/tiles-regression.mjs`, `corrections-regression.mjs`
- **Resource & tile residency:** `scripts/resource-regression.mjs`
- **Legacy authored layers in the baked compositor:** `scripts/test.mjs scripts/fixtures/seven-layer-gauntlet --baked` from the canonical skill directory.
- **Prepared artwork and compiler options:** `scripts/prepared-art-regression.mjs`
- **Spell layer integration:** `scripts/spell-regression.mjs`
- **Day, night and weather:** `scripts/environment-regression.mjs`
- **Mechanisms, liquids, auras and scene states:** `scripts/mechanism-regression.mjs`
- **Real Firefox input:** `scripts/interaction-regression.mjs`, `gatehouse-regression.mjs` and `presentation-regression.mjs` (map notes, markers and the DM window)
- **Runtime, packages and switching:** `scripts/rte-regression.mjs`
- **Adventures across several maps, and the page that makes them:** `scripts/adventure-regression.mjs`
- **Undo across restarts, save files, dropped files, altered packages:** `scripts/session-regression.mjs`
- **Modular compilation and timings:** `scripts/incremental-regression.mjs`
- **Firefox load and floor timings for one standalone page:** `scripts/firefox-check.mjs <page.html> <outDir>`

## Tabletop Diagnostics (Firefox / Linux)

To measure startup, floor transition latency, frame pacing, decode time, texture residency, and runtime paint counters on target hardware with zero overhead during normal play:

1. Open the runtime in Firefox with `?diag=1` appended to its `file://` URL (e.g. `file:///.../bdb-runtime.html?diag=1`) and open the adventure, or run `localStorage.setItem('bdb_diag','1')` and reload.
2. Navigate through the adventure's floors and interactions as in live play.
3. Press **`Shift+I`** (or run `JSON.stringify(BDB_DIAG.report(), null, 2)` in Firefox DevTools Console `Ctrl+Shift+K`) to print the complete JSON report. Remove `?diag=1` (or `localStorage.removeItem('bdb_diag')`) to return to normal play.

The prepared artwork section of the diagnostic report and the DM log show artwork failures by record key. Procedural fallback has a separate entry so the DM can see both the cause and the resulting behavior.

## License

BDB's original software and artwork are licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE), the same terms as Beholden. Copyright (c) 2026 cbgfx. You may use, modify and share them for the purposes that license permits. Commercial use needs a separate license from cbgfx. Distributions and modified versions must preserve [NOTICE](NOTICE) and provide the license terms or their URL. This is source-available software, not OSI-approved open source. The license text controls over this summary.

## Third-party material

- BDB uses Node.js built-ins and an installed Chrome, Edge or Chromium for development and compilation, with Firefox supported for verification. Standalone pages use browser APIs and system fonts. This repository bundles zero Node packages or browser binaries.
- The runtime page uses a treasure map icon (`runtime/treasure-map.svg`) from [Game-icons.net](https://game-icons.net/) under CC BY 3.0, credited in its About box. Credit the author of any icon added later. [Game Icons license](https://github.com/game-icons/icons/blob/master/license.txt)
- Keep externally sourced adventure exports and maps in private storage. Verify the applicable distribution terms before including any such material in a shared fixture or release. [Wizards Fan Content Policy](https://company.wizards.com/en/legal/fancontentpolicy)
- The spell catalog (`library/spells.json`) uses System Reference Document material under CC BY 4.0 where applicable, as the About box states.
- `engine/dm-mark.png` is the Beholden mark.
