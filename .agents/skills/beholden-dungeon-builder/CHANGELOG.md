# Changelog

Version numbers were corrected on 2026-12-14: pages built earlier say 1.0.0 (meaning 0.1.0) or 1.1.0 (meaning 0.1.1). Frozen releases keep their original text.

## 0.1.1 (2026-12-14)
Built on the restored 0.1.0. Painting, lighting, effects and interactions are unchanged; `scripts/regression.mjs` still matches the original.
- Consistent physical scale: one 5-ft square is 60 units everywhere, and "1-inch squares" shows it at one inch on the player screen. The DM enters that screen's size once per computer.
- Pan and zoom: mouse wheel at the pointer, right-drag, arrow keys, + and -. The left button stays with the dungeon.
- Fit map: `0`, a button on the player screen and in the DM window. Fit is the default and looks exactly as before.
- Grid toggle as before (G, player button, DM window).
- DM window: one row of view controls and the screen-size box. Its zoom, pan, fit and grid act on the player screen at once; the tests prove it.
- Messages, clue cards and fades are not zoomed with the map.
- Test screenshots go to the system temp folder and are replaced on every run; test builds and stale test browsers are removed automatically.

## 0.1.0 (2026-12-14)
- Engine extracted from Shadow Temple Room 1. `scripts/regression.mjs` checks that the map, sprites and lit frame still match the original.
- Added: sprite rotation and transparency, masked effects (water, lava, portal, shield, rays, caustics), lightning, ripples, motes, image import, several rooms per file, a title screen naming Shift+D, and a private DM log.
- Library: ground, walls at any angle, stairs, furniture and dressing, puzzle mechanisms, glyphs.
- References: Shadow Temple v1.0 (frozen original) and v1.1 (damage visible only to the DM), and The Tidewell.
