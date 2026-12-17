# The Seven-Layer Gauntlet — DM Diagnostic Guide

A three-floor arcane manor designed as the BDB 1.0 seven-layer architectural acceptance fixture (`dungeons/seven-layer-gauntlet/`).

## Floors & Areas
- **Ground Floor (`ground`):** Courtyard (outdoor, sky/weather, removable tree canopies, animated fountain), Grand Hall (fireplace, windows, addressable furniture with dynamic occlusion, overhead chandeliers), Library (dense bookshelves, movable bookshelf secret passage), Alchemy Laboratory (cauldron, smoke/particles, multi-colour & orbiting lights), Arcane Chamber (heavy gate, rotating ring, moving pillars, removable wall section, animated portal & barrier).
- **Upper Floor (`upper`):** Outdoor Balcony, Master Bedroom, Guest Bedroom, independently removable hipped roofs & overhead chandeliers, cross-floor persistence.
- **Hidden Crypt (`crypt`):** Entry Antechamber, Concealed Ossuary (secret wall over continuous floor), Concealed Arcane Vault (removable architecture, powerful purple beacon verifying fog independence).

## DM Controls (`Shift+D`)
- **Stress Controls:** `Maximum Stress` activates all compatible mechanisms, particles, orbiting lights, portal, cauldron, and storm/night effects on the active floor; `Restore Normal` returns the active floor to its calm baseline.
- **Layer Isolation:** Toggle Layers 1–5 (`Architecture`, `Furniture`, `Interactive`, `Overhead`, `Lights/FX`) independently to inspect underlying continuous terrain, colour/material alignment, and dynamic occlusion.
- **Room Controls:** Toggle doors, secret passages, removable walls, furniture removal/rotation/repositioning, roof/canopy visibility, light power/colour/intensity, Day/Night, Weather, and room Fog.

## Tabletop Diagnostics (`?diag=1`)
Open `seven-layer-gauntlet.html?diag=1` in Chrome or Firefox, exercise floor switches and `Maximum Stress`, then press `Shift+I` or run `JSON.stringify(BDB_DIAG.report(), null, 2)` in the console to capture startup, transitions, pacing, decode time, GPU residency, and static paint counters (`paintCalls === 0`).
