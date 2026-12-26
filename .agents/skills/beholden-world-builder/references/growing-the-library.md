# Growing the library

## Why old dungeons stay safe
The build copies the engine and library into each HTML file, so changing this skill cannot affect a finished one. Rebuilding from source does pick up changes, so `release.mjs` keeps numbered, read-only copies (`releases/<id>-v1.html`, `-v2`...) and never overwrites them. These frozen copies are history: never read or copy them when building something new. Learn from `examples/` and the references, which follow the current rendering rules.

## Adding something a dungeon invented
1. Add it when it is good and likely to be wanted again, with the user's agreement. A one-off centrepiece can stay in its own dungeon.
2. Check for an equivalent first: run `node scripts/find-asset.mjs <words>` (it searches the live `library/manifest.json`), and inspect `library/gallery.html`. Add accepted artwork in the appropriate functional module in `library/assets/` and record its camelCase ID, options, component boxes, dependencies and placement in the manifest. Draw around 0,0 and declare each option as an enumeration, a size that scales existing artwork, or a numerical range with appropriate bounds. Keep shader effects in the engine's existing effects registry.
3. **Add; do not alter.** Functions marked `[golden]` must keep their defaults and the exact order of their random numbers. If one needs a different look, add an option that is off by default, or a new name.
   A painter that covers a large area (a loop over the floor or a room's ground) must let tiles of a large floor skip what they cannot see: wrap each piece in `region()`, or for batched marks test `inView()` while still drawing every random number. Use `FW`, `FH` for "the whole floor", never `W`, `H`, and scale pixel sizes (shadow blur and offset, filter blur) by `Q`. See Large floors in `engine-api.md`; `tiles-regression.mjs` proves tiles still join without seams.
   If dungeons will place many of it (scenery, fungi, plants, common props), register it as reusable artwork after its definition: `reusableProp('name',{box,turn,sizeBy})`, or `reusable('name',{n,box,make})` for a plain generator (see Reusable artwork in `engine-api.md`). Choose `n` small (3 to 12), `box` large enough for outline and shadow, and `turn:0` if its painted shading has a direction. Use `dropShadow` or `castShadow` for its cast shadow, never a shadow baked with `shadowOffset`, so the shadow stays apart and falls the same way when it is turned. `reuse-regression.mjs` proves variants stay few, and are the same whatever order they are made in.
   Add its ID to the settings it suits in `library/search.json`, and add synonyms for other words people would use for it.
   **Say whom it suits** in `assets` of `library/identity.json`, only if it does not suit everyone; no tag means universal. Tag a look, not a trade: an orc keeps a shop too, so counters, shelves and benches stay untagged. If only one option belongs to a people, tag that option (`"forge":{"options":{"make":{"monolith":["dwarf"]}}}`).
   **A pack keeps its walls and floors with it:** painters called as functions may stand in the same module as the pack's props (`elven.js`): type `legacy-painter`, `module` the pack's name. A map gets them by listing their ids in `artwork.json`. So two agents can each make a pack without sharing an art file; `manifest.json`, `search.json`, `asset-materials.json`, `identity.json` and `review/gallery.js` are shared, one agent at a time.
   **Prefer an option on an existing asset to a second asset** when the thing is the same and only its make differs. Give the option `"useGeneratorDefault":true` in the manifest, so that existing maps keep their pictures byte for byte, and rebuild one that uses the asset to prove it.
4. Run `node scripts/asset-gallery.mjs`, then inspect the asset in the canonical offline gallery under both lighting conditions. Review its independently moving components if applicable.
   If the asset is in `library/bank.json`, run `node scripts/bank.mjs`, then `node scripts/runtime.mjs`, and rebuild every adventure that uses it; an old package cannot open once its shared picture is gone.
   When you replace a built `.bwb`, keep the name it already has. Some differ from their folder's name.
   Keep each file's line endings. In Git Bash `sed -i` strips the CR from CRLF files; edit those with Node or an editor.
5. Run `node scripts/asset-regression.mjs` and the affected dungeon regressions. Automated compatibility does not establish artistic acceptance.
6. If it was a new kind of interaction, add it to `mechanics.md`.
7. Raise `VERSION` by one step (0.1.2 to 0.1.3) for each approved phase, never to 1.x, and note it in `CHANGELOG.md`.

## Keeping an outstanding dungeon as a reference
Copy its source and test to `examples/<name>/`, and its best screenshot to `references/images/`. Examples must follow the current rendering rules and pass the standard tests: when the rules change, migrate every example in the same change, and replace a revised example rather than keeping the old one beside it. Frozen pages belong in `releases/`, never in `examples/`. Never edit `scripts/fixtures/golden/`.

## Importing images
Put PNG, WebP or JPG files in `<dungeon>/assets/`. `throne.png` becomes `art(L,'throne',x,y,width)`, in `paint` or in a sprite.
- Prefer top-down, transparent, evenly lit images at about 120 pixels per square. Larger ones mostly inflate the file.
- Relief is guessed from brightness. For important pieces add `throne_height.png`: same shape, white high, black low.
- `ink:3` adds an outline to match the house style. Keep to one source style per dungeon.
- For a full painted background, try `art(L,'map',960,540,1920,1080,{shadow:false,relief:.5,height:140})`, then put live sprites, lights and effects over it. Light painted into the image cannot move, so choose flat lighting.
- Aim for under 15 MB in total.

**Licences.** Record every image in `assets/CREDITS.md`: name, author, source link, licence. The build warns if the file is missing. As checked in December 2026:
- Poly Haven and ambientCG: CC0, free to embed and share.
- 2-Minute Tabletop: fine at a home table. Public sharing is unclear, and it bars use in products containing AI-generated content.
- Forgotten Adventures: its summary bars redistributing unmodified assets and embedding them in software. The full agreement could not be opened; check it before use.

The user's dungeons are for their own table for now. Before sharing one publicly, recheck every image in it. Maps the user supplies as style references show the look to aim for; do not embed or trace them.

## Custom effects
In the dungeon's `library.js`:
```js
EFFECTS.aurora=`float f=fb(uv*vec2(3.,9.)+t*.1);c=mix(c1,c2,f)*f*smoothstep(0.,.3,uv.y);a=0.;`;
```
Then `effect('aurora',x,y,w,h,{c1,c2})` in `draw`. Keep `fb` calls to five or fewer for large areas, and check the frame rate.
