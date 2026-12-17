# Handoff to Codex: shared-engine file ownership

Date: 2026-12-15. From: Claude (reusable artwork, Map Import, Adventure Import, The Failing Weave). For: Codex, who owns resource management, cross-floor preparation and persistent caching.

All paths are under `.agents/skills/beholden-dungeon-builder/` unless they start with `dungeons/`. Reusable artwork and the imports are in commit `84bcb6d`. The working tree holds only Failing Weave changes and doc edits, which are not committed yet.

## Who owns what

| File | Owner from now on | Notes |
|---|---|---|
| `engine/tiles.js` | **Codex** | Tile cache, budget, `pumpTiles`, `releaseTiles`, overview. Claude will not edit it. |
| `engine/core.js` | **Codex** for floor loading, floor changes and memory. Shared otherwise. | Claude's only lines are the `reuse` flags in `buildMap` (line 68) and the floor setup (line 73). The DM-window restyle (`shell.html`, `dm.css`, `dm-mark.png`) is another agent's work. |
| `engine/reuse.js` | Claude | Codex may add release or preparation hooks (see below). Tell Claude what changed so `reuse-regression.mjs` can be kept in step. |
| `engine/paint.js` | Claude (reuse hooks: `both`, `place` → `stamp`, `softFill`, `wallShade` bounds) | |
| `library/*.js` | Claude | |
| `scripts/build.mjs` | Shared | Claude added only `data/*.json` → `const DATA`. The DM restyle added `{{DM_CSS}}` and `{{DM_MARK}}`. |
| `engine/shell.html`, `engine/dm.css`, `engine/dm-mark.png` | DM-window restyle agent | Codex and Claude leave them alone. |
| `scripts/browser.mjs` | Shared | Claude added `tapScreen`. |
| `scripts/test.mjs` | Shared | Claude changed the DM-button click (`tapScreen`) and the Fit check (compares the camera). |
| `scripts/scale-benchmark.mjs` | Shared | Claude added `--wild`, `--painted`, `--dungeon <folder>`. Use it to measure your work. |
| `scripts/trace-map.mjs`, `scripts/read-adventure.mjs`, `scripts/fixtures/wild.mjs`, `scripts/reuse-regression.mjs` | Claude | |
| `dungeons/failing-weave/` | Claude, pending the user's acceptance | Use it as the large real floor for measurements. Don't change its content. |
| `prototypes/asset-bank/` | Asset-library agent | See `ASSET-LIBRARY.md`. |

Frozen releases (`*/releases/`) and exported saves: nobody edits them.

## What resource management will find in reusable artwork
- `REUSE` (`engine/reuse.js:19`) is `{kinds, sets, tex, bytes, ms, made}`. `sets` maps a variant key to its variants; `tex` maps a ground texture name to its texture. `bytes` is the CPU memory those hold.
- Variants are made lazily on first `stamp`, then copied into ordinary ("settled") canvases. They are not GPU textures. Tiles that use them are uploaded by `tiles.js` as usual.
- `REUSE` lives for the whole page. Nothing clears it on a floor change. Whether to release it, keep it for the next floor, or prepare it ahead of time is a resource-management decision. Measure it with `scale-benchmark.mjs`, which reports `variants`, `textures` and `MB`.
- Variants are drawn from their own seed, so regenerating one gives the same pixels. Releasing and remaking them is safe for determinism.

## Invariants: break one and a regression fails
- **Determinism.** Painting uses `R()` from `reseed`/`region`. `stamp` always draws exactly 4 `R()` values, whether or not the variant already exists. The order of draws must not depend on cache state. Otherwise a tile painted from a warm cache differs from one painted cold (`tiles-regression.mjs` checks tile-by-tile against the whole floor).
- **Variant keys.** Option values become part of the key (`keyOf`). Callers pass `scale` or the kind's `sizeBy`, never a random option value, or the number of variants grows without bound. `reuse-regression.mjs` checks the bound.
- **Off means unchanged.** A floor painted whole without `reuse:true` makes no reusable artwork, and its pixels match the release (`reuse-regression.mjs`, `regression.mjs`).
- **Tile cache is lossless.** A cached or reused tile is pixel-identical to a freshly painted one.
- **Reserved global names** (`references/engine-api.md`), which include `REUSE stamp paintedBox deviceRect softFill ptsBox DATA`.
- **Offline.** No network requests, nothing outside the single HTML file. Persistent caching must not change that; the page must still work with storage unavailable.

## Tests to run before handing back
From the skill folder:
- `node scripts/all.mjs`: every suite plus the examples. The golden Shadow Temple regression must pass.
- `node scripts/test.mjs ../../../dungeons/<name>` for each project dungeon (hidden-shrine 87, shadow-temple-r1 47, sunken-shrine 54, tidewell 46, woodland-cottage 79, failing-weave 49).
- Frozen releases stay byte-identical: in each `dungeons/*/releases/`, `sha256sum -c SHA256SUMS` passes.
- Benchmarks: `node scripts/scale-benchmark.mjs --dungeon ../../../dungeons/failing-weave`, plus `--wild` and the default 64 chambers, in Chrome and with `firefox.mjs`. Timebox 120 s a test; endurance runs only on the Linux table machine.

**Don't edit engine or build files while a suite is running, and don't run a suite while someone else is editing them.** Each test builds its page from the files as they are at that moment (see below).

## Current measurements (development machine, reuse on)
| Floor | Browser | Tile at full detail | Fill one view | Other |
|---|---|---|---|---|
| 64 chambers | Chrome | 60 ms | 1.5-1.7 s | ready 1.7 s |
| 64 chambers | Firefox | 91 ms | 3.6-4.7 s | |
| Woodland | Chrome | 129 ms | 3.4-4.9 s | |
| Woodland | Firefox | 87 ms | 3.1-4.3 s | |
| Failing Weave | Chrome | 45 ms | 1.5-1.9 s | return 0.31 s; GPU 355 / 881 / 728 MB |
| Failing Weave | Firefox | 111 ms | 4.9-6.0 s | |

None measured on the table machine (HD 530, Linux, Firefox) yet.

## The intermittent Shadow Temple failure
One full-suite run on 2026-12-15 reported `FAILED shadow-temple/v1.1` with 1 failing check, no console errors and 61 fps. The failing check's name was lost because the output was cut with `tail`.

Most likely cause: the engine was being edited while that run built the page.
- The run started at 16:08:44 local, and the Shadow Temple example is its first browser test, after the regressions.
- The DM-window restyle wrote `dm.css` (16:07-16:11), `shell.html` and `build.mjs` (16:09) and `core.js` (16:16) during that run.
- `test.mjs` builds from whatever is on disk at that moment, so the example was built and tested against a partly restyled engine. A full run started after the restyle passed.

Ruled out by measurement:
- The test alone: 6 of 6 passed.
- The test with Failing Weave and Hidden Shrine tests running alongside (and Codex's asset-bank test): 4 of 4 passed.
- `all.mjs`: 3 of 3 passed, with full logs kept.
- The narrowest timing check ("aligned but wrong seals: rejected", checked 1100 ms after the fourth tap). The judgement landed 764-784 ms after the tap in 37 trials, with and without load.
- New `shell.html` and `dm.css` with the pre-restyle `core.js`: passes. The exact half-edited state cannot be rebuilt.

Not a defect in the example or the engine, as far as this shows. When a suite fails, keep its whole output: `all.mjs` prints the failing test's full log.

A separate, smaller finding: the example and `dungeons/shadow-temple-r1` both build `shadow-temple-r1.html`, so they share the screenshot folder `<temp>/bdb-shots/shadow-temple-r1`. Each run deletes that folder at its start. Run at the same time, they mix or delete each other's screenshots; no check failed because of it in the runs above. Unchanged; not worth fixing unless runs are meant to overlap.
