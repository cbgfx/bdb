# Beholden Dungeon Builder (BDB)

Beholden Dungeon Builder compiles authored D&D encounters, puzzle rooms, and multi-floor adventures into standalone, offline HTML battle maps with hand-painted procedural artwork, material-aware WebGL lighting, dynamic fog of war, and a separate DM window (`Shift+D`).

## Architecture

- **Complete build-time procedural artwork compiler:** Procedural painters (`paint()`, `room.sprites`, and `room.layers`) generate static floor surfaces, all detail-zoom tile chunks for large maps, lossless material maps, and interactive sprite variants once during adventure construction (`scripts/bake.mjs`, invoked by default from `scripts/build.mjs`).
- **Seven-layer logical scene model (`SCENE_LAYERS`):** Separates `0. terrain`, `1. architecture`, `2. furniture`, `3. interactive`, `4. overhead`, `5. lighting`, and `6. fog`. Immutable layers are composited at build time to preserve GPU memory budgets, while independently addressable walls, furniture, interactive objects, and overhead roofs keep their own prepared lossless sprites, logical identities, and dynamic occlusion over continuous underlying terrain.
- **Prepared runtime compositor:** Production builds embed prepared artwork (`PREPARED_ART`) using WebP q90 for colour maps/tiles and verified lossless WebP/PNG for material maps, opacity masks, and sprites. Runtime static procedural painting is eliminated (`paintCalls === 0`, `spritePaintCalls === 0`, `tilePaintCalls === 0`).
- **Development modes:** Pass `--overview-only` (partial tiled bake) or `--unbaked` to `scripts/build.mjs` during local iteration.

## Repository Structure

```text
bdb/
├── README.md
├── .gitignore
├── .agents/skills/beholden-dungeon-builder/   # Canonical Agent Skill (shared by Claude, Codex, Gemini)
│   ├── SKILL.md                               # Authoring workflow and standards
│   ├── CHANGELOG.md                           # Framework history
│   ├── engine/                                # WebGL lighting, resources, tiles, sight, sky, core
│   ├── library/                               # 257-asset canonical library, manifest.json, gallery.html
│   ├── references/                            # API, art direction, mechanics, patterns, resource management
│   ├── scripts/                               # Build, bake, test, regression, benchmark, import, and lookup CLIs
│   └── examples/                              # Maintained example & golden visual regression sources
├── .claude/skills/beholden-dungeon-builder -> # Junction to .agents/skills/beholden-dungeon-builder
└── dungeons/                                  # Campaign adventures, regression fixtures, and frozen releases
    ├── dalamere/                              # Campaign adventure (fallback dalamere.html + dalamere-rc-baked.html)
    ├── failing-weave/                         # Campaign adventure + large tiled floor regression fixture
    ├── hidden-shrine/                         # Fog of war, occlusion & secret doors fixture
    ├── shadow-temple-r1/                      # Lighting & mechanism baseline + frozen releases (v1, v2)
    ├── sunken-shrine/                         # Multi-floor & prepared switch regression fixture
    ├── tidewell/                              # Water/caustics & beam puzzle fixture + frozen release (v1)
    └── woodland-cottage/                      # Indoor/outdoor, day/night & weather fixture + frozen releases (v1–v3)
```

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
- **Dalamere baked acceptance (127 checks):** `scripts/test.mjs dungeons/dalamere --baked`
- **Dalamere transition benchmark:** `scripts/dalamere-benchmark.mjs --route-hints --baked`
- **Firefox verification:** `scripts/firefox-check.mjs <page.html> <outDir>`

## Tabletop Diagnostics (Firefox / Linux)

To measure startup, floor transition latency, frame pacing, decode time, texture residency, and runtime paint counters on target hardware with zero overhead during normal play:

1. Open the standalone HTML in Firefox with `?diag=1` appended to the `file://` URL (e.g. `file:///.../dalamere-rc-baked.html?diag=1`), or run `localStorage.setItem('bdb_diag','1')` and reload.
2. Navigate through the adventure's floors and interactions as in live play.
3. Press **`Shift+I`** (or run `JSON.stringify(BDB_DIAG.report(), null, 2)` in Firefox DevTools Console `Ctrl+Shift+K`) to print the complete JSON report. Remove `?diag=1` (or `localStorage.removeItem('bdb_diag')`) to return to normal play.
