# Beholden Dungeon Builder (BDB)

Beholden Dungeon Builder compiles authored D&D encounters, puzzle rooms, and multi-floor adventures into standalone, offline HTML battle maps with hand-painted procedural artwork, material-aware WebGL lighting, dynamic fog of war, and a separate DM window (`Shift+D`).

## Architecture

- **Complete build-time procedural artwork compiler:** Procedural painters (`paint()`, `room.sprites`, and `room.layers`) generate static floor surfaces, the selected detail tile level for large maps, lossless material maps, and interactive sprite variants once during adventure construction (`scripts/bake.mjs`, invoked by default from `scripts/build.mjs`).
- **Eight-layer logical scene model (`SCENE_LAYERS`):** Separates `0. terrain`, `1. architecture`, `2. furniture`, `3. interactive`, `4. overhead`, `5. spells`, `6. lighting`, and `7. fog`. Immutable layers are composited at build time to preserve GPU memory budgets, while independently addressable walls, furniture, interactive objects, and overhead roofs keep their own prepared lossless sprites, logical identities, and dynamic occlusion over continuous underlying terrain.
- **Prepared runtime compositor:** Production builds embed prepared artwork (`PREPARED_ART`) using WebP q85 for colour maps/tiles and verified lossless WebP/PNG for material maps, opacity masks, and sprites. Runtime static procedural painting is eliminated (`paintCalls === 0`, `spritePaintCalls === 0`, `tilePaintCalls === 0`).
- **Development modes:** Pass `--overview-only` (partial tiled bake) or `--unbaked` to `scripts/build.mjs` during local iteration. Use `--all-levels` to bake every detail zoom level. Both build and bake accept `--quality=<number>` for WebP colour, from 0 to 1, with `0.85` as the default.

## Repository Structure

The canonical skill lives at `.agents/skills/beholden-dungeon-builder/`. It contains the framework (`engine/` and `scripts/`), the reusable asset catalog (`library/`), maintained examples (`examples/`), and regression sources (`scripts/fixtures/`). The golden visual reference is a frozen test build. The browser suites generate their other fixture pages in temporary directories.

Keep personal adventures, including source, custom assets, generated maps, release copies and session exports, in the local `dungeons/` directory or a private workspace. Keep incoming maps and Adventure exports in `adventure imports/` or the private workspace. Both repository directories are ignored. Browser session storage belongs to the local browser profile. Keep exports and copies of profiles private as well.

Codex and current Gemini CLI can read the canonical skill from `.agents/skills/`. For Claude Code, link `.claude/skills/beholden-dungeon-builder` to it. A Gemini installation using `.gemini/skills/` can use the equivalent link there. Use junctions on Windows or symlinks on Linux. Both links are ignored. [Claude Code skill locations](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview) [Gemini CLI skill discovery](https://codelabs.developers.google.com/gemini-cli/how-to-create-agent-skills-for-gemini-cli)

Distribute a source-only snapshot of a verified framework tree, without `.git` or ignored files. Once the separation is committed, `git archive HEAD` can produce that snapshot. Earlier revisions of this repository contain campaign material.

New adventures use `adventure.json` with independent room modules. The compiler reuses unchanged baked artwork from an ignored local cache, while existing `dungeon.js` sources remain supported. See the [modular authoring reference](.agents/skills/beholden-dungeon-builder/references/engine-api.md#modular-adventures).

## Common Commands

All commands run from the repository root (requires Node 22+ and Chrome/Edge/Chromium):

```powershell
# Build a production baked standalone HTML (default)
node .agents/skills/beholden-dungeon-builder/scripts/build.mjs dungeons/<slug>

# Fast unbaked development build
node .agents/skills/beholden-dungeon-builder/scripts/build.mjs dungeons/<slug> --unbaked

# Run an adventure's browser acceptance suite on an isolated baked build
node .agents/skills/beholden-dungeon-builder/scripts/test.mjs dungeons/<slug> --baked

# Search the 257-asset canonical artwork library
node .agents/skills/beholden-dungeon-builder/scripts/find-asset.mjs <keywords>

# Rebuild the offline asset gallery
node .agents/skills/beholden-dungeon-builder/scripts/asset-gallery.mjs

# Run framework regressions
node .agents/skills/beholden-dungeon-builder/scripts/all.mjs
```

## Verification Suites

- **Golden visual regression:** `scripts/regression.mjs`
- **Canonical artwork catalog (257 assets):** `scripts/asset-regression.mjs`
- **Resource & tile residency:** `scripts/resource-regression.mjs`
- **Legacy authored layers in the baked compositor:** `scripts/test.mjs scripts/fixtures/seven-layer-gauntlet --baked` from the canonical skill directory.
- **Prepared artwork and compiler options:** `scripts/prepared-art-regression.mjs`
- **Spell layer integration:** `scripts/spell-regression.mjs`
- **Modular compilation and timings:** `scripts/incremental-regression.mjs`
- **Firefox verification:** `scripts/firefox-check.mjs <page.html> <outDir>`

## Tabletop Diagnostics (Firefox / Linux)

To measure startup, floor transition latency, frame pacing, decode time, texture residency, and runtime paint counters on target hardware with zero overhead during normal play:

1. Open the standalone HTML in Firefox with `?diag=1` appended to the `file://` URL (e.g. `file:///.../adventure.html?diag=1`), or run `localStorage.setItem('bdb_diag','1')` and reload.
2. Navigate through the adventure's floors and interactions as in live play.
3. Press **`Shift+I`** (or run `JSON.stringify(BDB_DIAG.report(), null, 2)` in Firefox DevTools Console `Ctrl+Shift+K`) to print the complete JSON report. Remove `?diag=1` (or `localStorage.removeItem('bdb_diag')`) to return to normal play.

The prepared artwork section of the diagnostic report and the DM log show artwork failures by record key. Procedural fallback has a separate entry so the DM can see both the cause and the resulting behavior.

## Third-party material

- BDB uses Node.js built-ins and an installed Chrome, Edge or Chromium for development and compilation, with Firefox supported for verification. Standalone pages use browser APIs and system fonts. This repository bundles zero Node packages or browser binaries.
- The separate Beholden application's Game Icons and Iconify references are design context. BDB's DM uses the PNG mark in `engine/dm-mark.png`, derived from the supplied Beholden branding. Confirm permission to redistribute the supplied branding independently of the BDB software. If Game Icons artwork is incorporated, retain each applicable author credit and license. [Game Icons license](https://github.com/game-icons/icons/blob/master/license.txt)
- Keep externally sourced adventure exports and maps in private storage. Verify the applicable distribution terms before including any such material in a shared fixture or release. [Wizards Fan Content Policy](https://company.wizards.com/en/legal/fancontentpolicy)
- Choosing terms and confirming ownership for BDB's original software and artwork, and deciding whether the supplied branding may be distributed, are open decisions.
