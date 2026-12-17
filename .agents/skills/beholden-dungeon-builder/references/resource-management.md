# Floor artwork residency

Floor painting and room sprite factories produce static artwork. Use room state and draw hooks for changeable objects, as before. A floor whose paint or factory output intentionally depends on mutable state can set `cacheArtwork:false`. Its artwork is rebuilt when entered and its tiles bypass reuse across floor visits. Reusable props still follow their own keys.

The active floor's map and room sprite pairs stay on the GPU. The engine prepares one neighboring floor in idle browser tasks, pausing while a mechanism moves or the player page is hidden. A prepared floor starts rendering only when entered. The engine still runs `enter()` on each activation, so an off-floor event such as the Cistern valve is reflected as soon as the Sanctum comes back into view. Camera fit, lighting, occlusion, weather, and DM controls follow the active floor. A cold floor can still be entered synchronously.

When room logic knows the next destination, call `prepareFloor(id)` with a floor or room ID. This requests idle preparation within the same budget and keeps the current scene active. It returns false for an unknown destination or a floor with caching disabled. Use `goTo(id)` when the actual transition is triggered.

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

The offline build embeds a SHA-256 artwork revision derived from the bundled source, imported data and image payloads. Persistent records are keyed by that revision, dungeon ID, and structured map, room sprite, or tile identifiers. Editing artwork or geometry makes old entries ineligible. They age out under the same storage budget. No artwork data is stored in a save or requested over the network. Blocked storage, quota errors and unreadable entries fall back to generation.

## Acceptance

Run `node scripts/resource-regression.mjs` from the skill folder for targeted checks on Sunken Shrine and The Failing Weave. It measures prepared floor switches, checks inactive callbacks, verifies exact tile pixels, and closes and restarts Chromium to test persistent reuse. Each run prints a separate artifact directory. Use `node scripts/test.mjs ../../../dungeons/<name> --isolated` to retain each build and its screenshots without touching the authored dungeon or release test proof.

Reserved engine identifiers include `ARTWORK_REVISION`, `ARTWORK_DISK`, `SCENE_ART`, `artworkKey`, `readArtwork`, `keepArtwork`, `canonicalArtworkOptions`, and `touchReuse`.
