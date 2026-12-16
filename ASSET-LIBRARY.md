# BDB — Fantasy Asset Bank Expansion

You are responsible for expanding the Beholden Dungeon Builder artwork library into a comprehensive, production-quality fantasy asset bank.

Your previous alchemist workshop demonstrated the artistic quality we expect. Maintain or exceed that standard.

## 1. Understand the Existing Library

Read the canonical BDB Agent Skill, API documentation, artwork libraries and current sprite factory implementation.

Inspect the existing generators, including:

- Architecture.
- Terrain.
- Countryside.
- Furniture and props.
- Lighting.
- Magical objects.
- Custom dungeon artwork.
- Your previous alchemist workshop.

Inventory what already exists before creating anything.

Do not recreate assets that are already satisfactory. Expand, improve or complement the existing collection.

## 2. Development Isolation

Claude is currently implementing The Failing Weave and the import workflows.

Codex is responsible for resource management, cross-floor preparation and persistent caching.

You must not modify their work.

Create your entire asset bank expansion within:

`prototypes/asset-bank/`

You may create artwork modules, demonstrations, galleries, documentation and isolated tests within that directory.

Do not modify the shared engine, canonical Agent Skill, existing artwork libraries or existing dungeons.

Do not commit anything.

## 3. Artwork Standards

BDB now supports reusable procedural sprite factories.

Use procedural generators to create high-quality reusable artwork, rather than repeatedly painting individual objects.

Every applicable asset should have:

- A colour layer.
- A corresponding material layer.
- Deterministic generation.
- Carefully designed visual proportions.
- Appropriate material relief.
- Several meaningful visual variants.
- Sensible configurable parameters.
- Consistent tabletop scale.
- Compatibility with existing material-aware lighting.

Separate directional cast shadows from the object where appropriate, allowing sprites to be rotated without producing inconsistent lighting.

Use a deliberately limited number of sprite variants. Do not create unlimited variants through continuously varying parameters.

Assets must remain visually attractive under different lighting colours, brightness levels and environmental conditions.

Avoid generic geometric-looking placeholders. Furniture should look crafted, stone should look weathered, metal should look metallic, and natural objects should have convincing organic variation.

All artwork must originate from code. No external images or image-generation services.

## 4. Asset Categories

Build a comprehensive collection covering the following categories.

### Architecture and Construction

- Stone arches and decorated archways.
- Columns, pillars and ruined pillars.
- Wooden support beams.
- Balconies and railings.
- Wooden and stone bridges.
- Ladders.
- Staircases.
- Fences and barricades.
- Windows and shutters.
- Fireplaces and chimneys.
- Wells.
- Fountains.
- Modular architectural decorations.

### Flooring and Terrain

- Rough dungeon flagstones.
- Polished marble.
- Decorative mosaic.
- Cobblestone.
- Wooden planks.
- Packed earth.
- Gravel.
- Sand.
- Mud.
- Moss-covered stone.
- Cracked and ruined flooring.
- Cavern formations.
- Ice-covered surfaces.

Reuse existing generators where appropriate.

### Doors and Entrances

- Simple wooden doors.
- Reinforced oak doors.
- Ornate noble doors.
- Iron doors.
- Prison gates.
- Portcullises.
- Double doors.
- Trapdoors.
- Secret door facades.
- Magical doors.
- Ruined doorways.

Where appropriate, separate moving components from their stationary frames.

### Residential Furniture

- Single and double beds.
- Bunk beds.
- Noble four-poster beds.
- Tables of different sizes and shapes.
- Chairs, benches and stools.
- Wardrobes.
- Dressers.
- Cabinets.
- Desks.
- Rugs and carpets.
- Cushions.
- Mirrors.
- Room dividers.
- Decorative tapestries.

### Taverns and Inns

- Modular tavern counters.
- Bar stools.
- Dining tables.
- Beer kegs and taps.
- Mugs and tankards.
- Wine bottles.
- Plates and bowls.
- Food platters.
- Serving trays.
- Tavern signs.
- Dice and playing cards.
- Notice boards.

### Kitchens and Food

- Stone ovens.
- Cooking hearths.
- Pots and pans.
- Hanging utensils.
- Cutting boards.
- Knives.
- Bread.
- Cheese.
- Fruit and vegetables.
- Meat and fish.
- Cooking ingredients.
- Food storage containers.

### Libraries and Studies

- Bookshelves.
- Bookcases.
- Stacks of books.
- Open books.
- Scroll racks.
- Loose parchment.
- Writing desks.
- Quills and ink pots.
- Lecterns.
- Map tables.
- Globes.
- Astronomical instruments.

### Alchemy and Laboratories

Generalize the excellent artwork from your alchemist workshop into reusable assets.

Expand it with:

- Modular laboratory workbenches.
- Alembics and distillation equipment.
- Apothecary shelves.
- Potion bottles and flasks.
- Mortars and pestles.
- Brass scales.
- Cauldrons of different sizes.
- Reagent containers.
- Dried herbs.
- Examination tables.
- Magical research equipment.
- Broken or abandoned experimental apparatus.
- Spills and reagent stains.

Keep animated liquid and magical effects separate from static equipment where appropriate.

### Blacksmiths and Workshops

- Forges.
- Anvils.
- Bellows.
- Workbenches.
- Hammers.
- Tongs.
- Grinding wheels.
- Tool racks.
- Weapon racks.
- Armour stands.
- Metal ingots.
- Scrap metal.
- Unfinished equipment.

### Temples and Religious Environments

- Altars.
- Pews.
- Prayer benches.
- Offering bowls.
- Incense burners.
- Religious statues.
- Shrines.
- Decorative braziers.
- Ceremonial vessels.
- Ritual circles.
- Relic displays.
- Temple banners.

Keep religious artwork generic and configurable rather than assigning it to specific campaign deities.

### Crypts and Burial Sites

- Stone sarcophagi.
- Wooden coffins.
- Burial urns.
- Tombstones.
- Memorial plaques.
- Bone piles.
- Skulls.
- Skeleton remains.
- Funerary decorations.
- Broken tombs.

### Prisons and Torture Chambers

- Prison cages.
- Shackles.
- Chains.
- Iron restraints.
- Wooden stocks.
- Cell furnishings.
- Prisoner beds.
- Guard equipment.

### Military Environments

- Military tents.
- Bedrolls.
- Campfires.
- Barricades.
- Sandbags.
- Training dummies.
- Weapon stands.
- Shield racks.
- War tables.
- Supply crates.
- Military banners.
- Siege equipment.

### Maritime Environments

- Rowboats.
- Rafts.
- Small sailing vessels.
- Modular docks.
- Mooring posts.
- Anchors.
- Rope coils.
- Fishing nets.
- Fishing equipment.
- Lobster traps.
- Cargo.
- Ship furniture.
- Gangplanks.
- Ship wheels.

### Wilderness and Natural Objects

- Additional tree species.
- Bushes.
- Ferns.
- Flowers.
- Vines.
- Roots.
- Fallen branches.
- Tree stumps.
- Logs.
- Boulders.
- Rock formations.
- Stalagmites.
- Stalactites.
- Mushrooms.
- Giant fungi.
- Crystal formations.
- Animal nests.
- Bones and carcasses.

### Magical Objects

- Crystals.
- Obelisks.
- Arcane pillars.
- Magical mirrors.
- Portal frames.
- Scrying devices.
- Floating artefacts.
- Magical orbs.
- Rune stones.
- Arcane conduits.
- Energy receptacles.
- Ritual components.
- Magical containment devices.

Separate stationary artwork from animated magical effects.

### Mechanisms

- Levers.
- Gears.
- Valves.
- Pressure plates.
- Pulleys.
- Winches.
- Cranks.
- Chains.
- Mechanical locks.
- Rotating mechanisms.
- Sliding mechanisms.
- Arcane machinery.

Design modular components that future agents can animate using the existing BDB interaction system.

### Lighting

- Wall torches.
- Standing torches.
- Candles.
- Candelabras.
- Lanterns.
- Chandeliers.
- Braziers.
- Oil lamps.
- Magical lamps.
- Glowing crystals.
- Fungal light sources.

Keep the physical light fixture separate from its flame, glow and illumination.

### Storage and Environmental Details

- Crates.
- Barrels.
- Sacks.
- Baskets.
- Chests.
- Jars.
- Ceramic vessels.
- Bottles.
- Loose coins.
- Treasure piles.
- Rubble.
- Cobwebs.
- Spills.
- Bloodstains.
- Footprints.
- Floor cracks.
- Moss.
- Debris.
- Broken furniture.
- Abandoned belongings.

## 5. Performance Requirements

The actual BDB deployment machine is an Intel i7-6700T with Intel HD Graphics 530 and 16 GB RAM, running Linux and Firefox.

Assets must follow BDB's static-first rendering philosophy.

- Generate artwork once and reuse it.
- Initialize only assets that are actually needed.
- Avoid expensive per-placement drawing operations.
- Avoid unnecessary canvas allocations.
- Keep variant counts bounded.
- Preserve paired colour and material surfaces.
- Animate only the appropriate moving components.
- Do not introduce continuous rendering requirements for static assets.

The asset bank may be comprehensive, but an individual dungeon must not initialize the entire collection.

## 6. Asset Gallery

Create a beautiful standalone asset gallery within your isolated directory.

Organize the gallery by category.

Display:

- Each asset.
- Its available variants.
- Its identifier.
- Supported parameters.
- Representative scale.
- Its appearance under material-aware lighting.

Allow categories to be viewed independently so the gallery does not need to load and render the entire asset bank simultaneously.

Include representative furnished scenes demonstrating how the assets work together, such as:

- A tavern.
- A noble bedroom.
- A library.
- A blacksmith's forge.
- An alchemical laboratory.
- A crypt.
- A prison.
- A woodland campsite.
- A dockside warehouse.
- A magical ritual chamber.

These are artwork demonstrations, not separate dungeon adventures.

## 7. Asset Manifest

Create a structured, machine-readable asset manifest.

For each asset, record:

- Canonical identifier.
- Human-readable name.
- Category.
- Description.
- Source generator.
- Parameters and defaults.
- Dimensions.
- Available variants.
- Material support.
- Static and moving components.
- Sprite factory compatibility.
- Approximate generated memory footprint.
- Relevant placement recommendations.

Future AI agents should be able to search this manifest and discover suitable existing artwork instead of reinventing assets.

## 8. Development Process

Work through the categories in logical batches.

Prioritize frequently used assets and missing artwork.

Inspect your results visually.

Test deterministic generation, colour/material alignment, sprite reuse and compatibility with the existing engine.

Maintain a progress manifest identifying completed categories, assets and outstanding work so development can resume cleanly if your quota is exhausted.

Do not sacrifice artistic quality merely to increase the asset count.

Continue without requesting approval between individual assets or categories.

## 9. Final Deliverables

Provide:

- Complete isolated artwork modules.
- Reusable procedural sprite generators.
- Asset manifest.
- Standalone categorized asset gallery.
- Representative furnished demonstration scenes.
- Automated artwork and compatibility tests.
- Visual comparison screenshots.
- Performance and memory measurements.
- Inventory of new assets and improved existing assets.
- Integration instructions for the canonical BDB library.
- Remaining limitations.

Do not integrate your work into the shared framework until authorized.

The objective is to give BDB a comprehensive native fantasy artwork collection that allows future agents to focus on creative environment composition rather than repeatedly drawing basic objects.

Prioritize beautiful, convincing artwork, practical usability and efficient reuse.

Build something we would be proud to ship with BDB.

