# Floor artwork residency and build-time compilation

BDB uses **build-time procedural artwork compilation** by default for production adventure builds (`node scripts/build.mjs <dungeon-folder> [output.html]`, powered by `scripts/bake.mjs`; pass `--unbaked` for fast unbaked development/debugging builds). Procedural `paint()` and `sprites` factories remain the authored source of truth, but during production builds `bake.mjs` executes them once in headless Chrome through the engine's own paint path, encodes the outputs, and embeds them in `PREPARED_ART` inside the standalone offline HTML:

- **Colour maps (`map/*.a`, `tile/*.a`):** WebP quality 90 (`image/webp`, `0.9`).
- **Material maps (`map/*.m`, `tile/*.m`), opacity masks and room sprites (`sprite/*`):** Verified lossless (`image/webp` quality `1.0` checked byte-for-byte against `getImageData`, with automatic `image/png` fallback if any pixel differs).
- **Geometry & metadata:** Exact occlusion walls (`walls`), resolution (`q`), and tiled paint plans (`plan`) are stored beside each prepared floor record so dynamic lighting, shadows, fog of war, secret doors and interactions stay aligned with the artwork.
- **Tiled large floors:** `bake.mjs` bakes the overview (`map/<id>`) and, when `--tiles` is passed or detail tile count at `q = 2` is `<= 64`, also bakes prepared tile chunks (`tile/<id>/<q>/<ix>/<iy>`). At runtime `tiles.js` decodes prepared chunks on demand under the same viewport GPU budget and eviction policy instead of running `paintArea`.
- **Runtime behavior:** `readArtwork()` checks `PREPARED_ART` before IndexedDB, decodes asynchronously via `createImageBitmap` (`premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none'`), staggers colour (`a`) and material (`m`) decodes across animation frames during background preparation (`yieldBetween`) to avoid stacked main-thread decode stalls, uploads textures directly to WebGL, releases decoded bitmaps immediately after upload, and skips IndexedDB readback/compression writes. `PREPARED_STATE` tracks `{enabled, hits, tileHits, decodeMs, uploadMs, paintCalls, spritePaintCalls, tilePaintCalls}` so tests can prove static procedural painters never run during ordinary gameplay.

Floor painting and room sprite factories produce static artwork. Use room state and draw hooks for changeable objects, as before. Keep floor surfaces continuous beneath doors, secret walls and movable furniture so revealing or moving them requires no replacement painting. A floor whose paint or factory output intentionally depends on mutable state can set `cacheArtwork:false` (excluded from baking and rebuilt when entered). Reusable props still follow their own keys.

The active floor's map and room sprite pairs stay on the GPU. The engine admits at most one neighboring-floor preparation step per animation-frame opportunity, during idle time. Painting pauses during authored motion, player interaction, visible tile preparation and while the player page is hidden. A prepared floor starts rendering only when entered. The engine still runs `enter()` on each activation, so an off-floor event such as the Cistern valve is reflected as soon as the Sanctum comes back into view. Camera fit, lighting, occlusion, weather, and DM controls follow the active floor. A cold floor can still be entered synchronously.

When room logic knows the next destination, call `prepareFloor(id)` with a floor or room ID. This requests idle preparation within the same budget and keeps the current scene active. It returns false for an unknown destination or a floor with caching disabled. After a switch, automatic preparation preserves a resident return floor. A specific hint can replace it when the next destination needs GPU space. Issue the hint before the travel action, especially if an authored animation will pause the idle queue. Use `goTo(id)` when travel occurs.

## Limits and keys

| Cache | Budget | Contents |
| --- | --- | --- |
| Reusable CPU artwork | 64 MiB and 512 entries | Cropped colour, material, and optional shadow canvases. Least recently used variants and textures are evicted. |
| Prepared scene textures | 144 MiB and two scenes | Static map or tiled overview and room sprite textures. The active scene is pinned. If it alone needs more than the budget, extra preparation is skipped. |
| Detailed tiles | Existing viewport-sized GPU budget | Visible tiles and a small surrounding ring for the active tiled floor. |
| In-page compressed tiles | 128 MiB | Existing lossless image tier, with at most six simultaneous encodes. |
| Persistent artwork | 160 MiB per browser storage origin | Exact deflate-compressed colour/material pixels plus static wall and tile-paint metadata. Writes reserve at most 80 MiB of raw payload at once. |

Variant keys sort object properties recursively and preserve array order. Rotate, scale, and explicit variant selection do not create separate option sets. A `stamp` consumes its same four seeded random values with or without a cache hit.

For reusable-artwork maintenance, `REUSE.sets` and `REUSE.tex` describe current residency. `REUSE.made` and `REUSE.ms` are cumulative, and `REUSE.evicted` counts automatic evictions. The generator, canvas pair, shadow layer and placement interfaces are unchanged.

The offline build embeds a SHA-256 artwork revision derived from the bundled source, imported data and image payloads. Persistent records are keyed by that revision, dungeon ID, and structured map, room sprite, or tile identifiers. Editing artwork or geometry makes old entries ineligible. They age out under the same storage budget. Scene-map and sprite readback and compression use a local worker where supported. No artwork data is stored in a save or requested over the network. Blocked storage, quota errors and unreadable entries fall back to generation.

## Acceptance

Run `node scripts/resource-regression.mjs` from the skill folder for targeted checks on Sunken Shrine and The Failing Weave. It measures prepared floor switches, checks inactive callbacks, verifies exact tile pixels, and closes and restarts Chromium to test persistent reuse. Each run prints a separate artifact directory. Use `node scripts/test.mjs ../../../dungeons/<name> --isolated` to retain each build and its screenshots without touching the authored dungeon or release test proof.

For Dalamere, run `node scripts/dalamere-benchmark.mjs [source-directory] [--route-hints] [--baked]`. Use `node scripts/test.mjs <dungeon-folder> --baked` to run the full browser acceptance suite on an isolated baked build and verify `PREPARED_STATE.paintCalls === 0`. The benchmark copies the source and logs travel input to first completed GPU pixels, the following frame opportunity, frame-gap median/p95/p99/max, long tasks and residency. The optional `--route-hints` flag exercises explicit preparation at portal alignment and after the collapse in the benchmark copy. Compare against the same source snapshot and verify the timing on the gameplay device. A tiled floor prepares its overview for fit and prioritizes visible detail tiles when the camera zoom requires them.

Reserved engine identifiers include `ARTWORK_REVISION`, `ARTWORK_DISK`, `SCENE_ART`, `PREPARED_ART`, `PREPARED_STATE`, `artworkKey`, `readArtwork`, `keepArtwork`, `hasPreparedArtwork`, `readPreparedArtwork`, `releaseDecodedImage`, `canonicalArtworkOptions`, and `touchReuse`.
