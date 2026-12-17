# Canonical artwork consolidation

The [offline gallery](gallery.html) is the visual review surface. The [manifest](manifest.json) is the asset catalog. Generated gallery HTML embeds the catalog and selected artwork source for offline use.

## Selection record

| Source | Consolidation |
| --- | --- |
| Scenic collection | Promoted cavern, wilderness, vegetation, religious, funerary, magical and fixture generators. Retained overhead, pulsing, rotating and floating layers as room sprite callbacks. |
| Construction and environment collection | Promoted architecture, surfaces, doors, mechanisms, maritime and prison assemblies. Component IDs omit the old agent prefix. Static and interactive layers keep their dimensions, offsets and pivots. |
| Interior collection | Promoted residential, tavern, kitchen, library, alchemy, smithy and storage assets. Removed the original beer keg from the promoted module. Preserved optional forge, oven and cauldron layers. |
| Refinement collection | Chose refined tents, tent pitches, training pells, sandbags, fire pits and camp equipment. The open tent pitch is a component of the tent listing. Cooperage uses one shared painter for kegs, casks, cradled and tapped barrels, an upright barrel and a weathered barrel. |
| Existing BDB | Preserved existing APIs and base artwork modules. The old barrel and barrel-side bindings remain for previously authored maps. The catalog and furnished previews use the refined cooperage family. |
| Workshop and Weave | Promoted the Workshop generalizations for the shelf, alchemist bench, spills and separated cauldron layers. Promoted the Weave's lashed raft and damaged rowboat as maritime scenery. The cave's web, crystal and fungal needs are covered by the scenic collection. Kept encounter-specific memory boat, fracture, traced paint and gates with the original dungeon. |

The refined `militaryTent` replaces the prototype ridge tent, `trainingDummy` replaces its training pell, and `sandbagWall` replaces its sandbag course. The refined `tappedTavernKeg` replaces the beer keg. These superseded prototype IDs have no entries or new aliases. Existing `torch` and `wallTorch`, `bookshelf` and `bookcase`, and small inlaid manuscript and full magical tome designs have distinct uses or pre-existing bindings.

## Coverage

| Category | Assets |
| --- | ---: |
| Alchemy and laboratories | 13 |
| Architecture and construction | 21 |
| Blacksmiths and workshops | 12 |
| Caverns | 8 |
| Crypts and burial sites | 13 |
| Doors and entrances | 5 |
| Flooring and terrain surfaces | 8 |
| Kitchens and food | 9 |
| Libraries and studies | 10 |
| Lighting fixtures | 13 |
| Magical objects | 15 |
| Maritime environments | 8 |
| Mechanisms | 11 |
| Military and camp | 8 |
| Prisons and restraints | 3 |
| Residential furniture | 18 |
| Storage and environmental details | 18 |
| Taverns and inns | 15 |
| Temples and religious environments | 11 |
| Vegetation and fungi | 15 |
| Wilderness and natural objects | 16 |
| **Total** | **250** |

All supplied categories have representation. Gaps include seaworthy vessels and junction docks, siege equipment, refined prison furnishings, dedicated frost and broken-floor transitions, balcony and shutter kits, larger fountain kits, and matching paired or dedicated magical doorway leaves. The gallery preserves source styling. For the visual audit, pay particular attention to the sparse camp accessories, the low-opacity overhead drips and projection details, and whether the bookcase/shelf and torch identities read distinctly at table zoom.

## Build and verification

Choose artwork with `artwork.json` in a dungeon's source folder. The builder includes the selected functional modules and their dependencies. Legacy drawings continue to use the built-in modules. Selection is at module granularity because painters share helpers. Declared registrations allocate no raster textures. The canonical reuse cache owns generation and eviction. Room sprite callbacks still return paired `spriteLayer()` results.

Run `node scripts/asset-gallery.mjs` to rebuild the gallery and `node scripts/asset-regression.mjs` to check catalog validation, finite variants, paired pixels, repeatability, laziness, cache budget, motion in whole and tiled rooms, and offline loading. The browser test prints a run-specific folder for screenshots and measurements. The development measurements do not establish performance on the Linux table machine. The gallery loads source definitions up front for offline access and renders one page or one scene at a time. Variant controls sample one option at a time. Dungeons can combine supported finite options.

### Consolidation baseline measurements

| Check | Result |
| --- | ---: |
| Standalone review HTML | 662,343 bytes |
| Cold gallery | 9 cards, 9 generated variants, 2.33 MiB of reusable canvases |
| Cold variant generation | 44 ms |
| Catalog sweep | 578 layer checks, 1,021 generated variants after startup |
| Cache at end of catalog sweep | 63.84 MiB of 64 MiB, 60 entries of 512 |
| Selective whole/tiled fixture HTML | 334,863 bytes |
| Fixture residency | 70.1 MiB scene textures and 45.2 MiB active tile textures |

The capture used headless Chromium on the Windows development PC. These counters cover generated artwork payloads and exclude browser overhead. One approved functional module can contain several related generators and shared brushes. The build keeps that module intact.

## Cleanup after visual acceptance

- Retire `prototypes/asset-bank/claude/`, `codex/`, `gemini/` and `gemini-refinement/`, including their generated galleries, manifests and test/build intermediates, once the review is complete.
- Retire `library/gallery-props.png`, `gallery-mechanisms.png` and `gallery-countryside.png` as browsing references. Update or retire their reference generation workflow after checking which scripts and regression fixtures still use it.
- Keep existing dungeon source, frozen releases, and golden fixtures. Keep compatibility painters and aliases that current dungeon source still calls.
- Retire the Workshop prototype as a development reference when its encounter-specific archive has been agreed. Its currently useful generalizations are in the canonical library.

No source collection has been deleted. Artistic acceptance remains an explicit review of the unified gallery.

