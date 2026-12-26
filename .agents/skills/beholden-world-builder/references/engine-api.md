# Engine reference

Contents: Skeleton · Room interface · State and time · Painting · Library · Reusable artwork · Drawing each frame · Lights · Overlay effects · Input · DM window · Several rooms · Mechanisms · Scene states · Floors · Large floors · Fog of war and occlusion · Day and night · Weather · Reserved names

A floor is 1920 x 1080 units (`W`, `H`) unless it sets `size:[w,h]`; `FW`, `FH` are the size of the floor shown. It scales to any screen. One 5-ft square is 60 units, in every dungeon.

The engine owns the view: fit (the default), mouse-wheel zoom, left-drag pan, and `0` or the DM's Fit map to fit again. `hits()`, drags and `labels` keep working in world units at any zoom; never read the window size in a dungeon. x goes right, y goes down, angles are radians, `TAU` is a full turn.

## Skeleton
```js
const VALVES=[[700,400],[960,400],[1220,400]];
const won=()=>S.turns.every((t,i)=>t===[2,0,3][i]);

Dungeon({
 id:'my-room',                       // letters, digits, hyphens. Names the file and the save slot
 title:'My Room', subtitle:'A line of flavour',   // optional; kept for reference, not shown (no title screen)
 state:()=>({turns:[0,0,0],solved:false}),     // fresh saved state; a new object each time
 secrets:['phrases found only in the solution'],
 seed:12,                            // change for a different arrangement of cracks and stones
 ambient:[.43,.4,.52],               // base light colour; keep it fixed so a settled room can rest
 paint(L){ boulders(L); /* underground only: above ground paint what lies outside, or black. Then floors, engravings, walls, props */ },
 sprites:{ valve:()=>spriteLayer(120,120,L=>PROPS.valve(L,{color:[220,60,40]}),3) },
 grid:{area:()=>poly([[300,200],[1600,200],[1600,900],[300,900]])},
 labels(c){ mapLabel(c,'PUMP ROOM',960,60) },
 enter(){ Object.assign(anim,{rot:S.turns.map(t=>t*TAU/4),flash:0}) },   // set anim from S, no transition
 hits:()=>VALVES.map(([x,y],i)=>({id:'valve'+i,x,y,r:55,click(){ if(S.solved)return; S.turns[i]=(S.turns[i]+1)%4; S.solved=won(); save() }})),
 animating(){ return S.turns.some((v,i)=>Math.abs(anim.rot[i]-v*TAU/4)>.003) },   // true only while something still moves
 update(t,dt){ S.turns.forEach((v,i)=>anim.rot[i]=approach(anim.rot[i],v*TAU/4,8,dt)) },
 environmentLights(){ light(960,300,90,600,[1,.65,.3],1.5*.86*torch) },   // a stationary torch: baked, shares one flicker
 lights(){ if(S.solved)light(960,620,80,420,[.5,.85,1],2) },              // a puzzle light: live while things move, then baked
 draw(t){ VALVES.forEach(([x,y],i)=>put('valve',x,y,{rot:anim.rot[i],shadow:true,glow:hoverId==='valve'+i?1.5:.5})) },
 atmosphere(t,dt){ flame(960,300,0,t,dt) },                               // decorative flames, about 30 Hz
 dm:()=>`<h2>Solution</h2>...${btn('solve','Solve')}`,
 commands:{ solve(){ S.turns=[2,0,3];S.solved=true;save() } }
});
```

## Room interface
All are optional except `state` and `paint`.

| Key | Called | Purpose |
|---|---|---|
| `state()` | start, reset | Fresh saved state; plain JSON data only |
| `paint(L)` | once per room load | Paints the static map |
| `assemblies` | once, at start | `[hearthAssembly({...}), ...]`: working fixtures. The engine connects all their parts: see Working assemblies |
| `sprites` | once per room load | Functions returning layers for things that move or glow |
| `dmStatus` | on DM content refresh | HTML string or room callback returning HTML for Status |
| `dmNotes` | on DM content refresh | HTML string or room callback returning HTML for DM Notes, in authored order |
| `dmHandouts` | on DM content refresh | HTML string or room callback returning HTML for Clues and Handouts. Buttons use the normal room command routing. |
| `enter()` | load, refresh, room change | Fill `anim` from `S`, so a refresh shows the right picture at once |
| `begin()` | once the map has loaded | Opening flourish |
| `reset()` | after a reset | Clear module-level flags such as `busy`; `S` is already fresh |
| `update(t,dt)` | every frame | Ease `anim`. Do not change `S` here: frames stop in hidden tabs, so rules must not depend on them |
| `lights(t)` | every frame while a mechanism moves; on a settled floor once, into the bake | Puzzle and cue lights. No time term: their values must hold still while `animating()` is false |
| `drawTerrain(t,dt)` | every painted frame, before every layer | Surfaces that lie on the floor under architecture and furniture: liquids in basins and channels |
| `draw(t,dt)` | every painted frame | Sprites and shader effects. Effects such as water and veils animate on the decorative frames |
| `fx(t,dt)` | every painted frame | Effects of a mechanism in motion only (a beam in flight, a flare). Sparks and ripples started here keep the page at full rate |
| `atmosphere(t,dt)` | about 30 Hz while visible and idle | Decorative flames, candles, glows, motes, ambient ripples, and anything that stays lit after a solve. Sparks and ripples started here stay at this rate |
| `animating()` | before a scheduled frame | Required in every room with `update`, `lights`, `draw`, `fx` or `doors`; without it the room draws at full rate forever. Return true only while an authored value is still easing toward `S` (tolerance about .003), so that a finished beam or a held glow counts as settled |
| `environmentLights(t)` | when stationary light inputs change | Torches, braziers, candles and lamps at base brightness (`.86*torch`); they share one baked flicker. Pass `true` after the strength for steady light |
| `hits()` | pointer events | Interactive areas |
| `labels(c)` | resize, grid toggle | Static lettering on a 2D canvas |
| `grid` | | `{area:()=>path or [paths], size:60, x, y, color}` |
| `dm()`, `commands`, `secrets` | | DM window |
| `mapGlow` | | Brightness of painted self-glow (default 1.1) |

## State and time
- `S` is this room's saved state; `save()` writes it and refreshes the DM window. `anim` holds transient values; `anim.flash` (0 to 1) also brightens the whole room.
- Saving is automatic and survives closing the browser: every room's `S`, the current room and floor, fog, the DM log, day or night, light levels, grid, zoom and position, all under this dungeon's own key (`bwb:<id>:v<stateVersion>`), so dungeons never share a save. Keep everything that should come back in `S`; `anim` is rebuilt from it by `enter()`. Give every dungeon its own `id`.
- The DM window has Reset for each room (or floor) and Reset Dungeon, which asks first and then restores everything as authored.
- If the shape of `S` changes after release, raise `stateVersion` on the dungeon so old saves are ignored.
- `later(ms,fn)` returns an id for `cancel(id)`. Reset and room change clear it.
- `roll('3d8+2')` or `roll(3,8)` gives `{dice,total,text}`; `text` is ready for `dmLog`. `die(20)` is a single die.
- `dmLog(html)` private log line. `say(text)` narration for players. `showClue([lines],'stone'|'parchment'|'metal')`, `hideClue()`, `shake()`.
- `approach(value,goal,speed,dt)` eases; speed 1.5 is slow and heavy, 9 is snappy.
- Random numbers: in `paint` and `sprites` use `R()`, `rr(a,b)`, `pick(array)`, which are seeded, so the art is identical on every load. In `fx` use `Math.random()`. For rules use `die` or `roll`.

## Painting (in `paint` and `sprites`)
A layer `L` has `L.a` (colour) and `L.m` (material), both 2D canvas contexts.

- Paths: `circle(x,y,r)`, `box(x,y,w,h,radius)`, `line(p1,p2,...)`, `poly([points])`, `smooth([points])` rounded blob, `slab(x,y,w,h,jitter,corner)` hand-cut rectangle. `ngon(n,r,angle,ry)` returns points, not a path.
- Colour: `rgb([r,g,b],brightness)`, `INK`, and palettes in `TONE`. Lists: `floor wall rock teal sand ice moss obsidian wood darkwood grass loam earth straw daub leaf`. Single colours: `bronze iron gold silver`.
- Material: `mat(height,shine,glow)`, each 0 to 255. Floors sit near 140, props 170 to 215, wall tops 205 to 240, holes under 60.
- `fill(L,path,colour,mat)`, `ink(L,path,width,colour,mat)`.
- Textured fills take a path and its bounding box: `stone(L,path,x,y,w,h,[r,g,b],{top,ink,hatch,shine})`, `wood(L,path,x,y,w,h,[r,g,b],{top,ink,knots})`, `cloth(L,path,x,y,w,h,[r,g,b])`.
- `metal(L,path,width,height,tone)`, `bronze(L,path,width,height)`, `iron(...)` draw bars and rings. `engrave(L,path,width)`, `crack(L,x,y,length)`, `dropShadow(L,path,blur)`.
- `at(L,x,y,()=>{...},rotation,scale)` draws around a moved origin. `clipTo(L,path,()=>{...})`.
- `art(L,'file',x,y,w,h,{rot,height,relief,shine,glow,shadow,ink})` places an imported image; see `growing-the-library.md`.
- `spriteLayer(w,h,L=>{...},seed)` makes a sprite painted around its own centre. `maskOf(()=>path,w,h,softness)` makes an opacity-only shape for `effect`. Use a regular painted sprite when the artwork also appears directly on the map.

## Library
- Ground: `boulders(L,{tones,gap,wash,repeat})` (`wash` = a colour over the rock; `repeat:true` = the repeating rock on a floor with `reuse:false`), `flagstones(L,path,{x,y,w,h,tone,cracks,shine})`, `cobbles(L,path,{...,size})`, `planks(L,path,{x,y,w,h,dir,board,tone})`, `caveGround(L,path,{x,y,w,h,tone,mottle,moss})` (packed earth with moss, grit and small stones; `mottle` = colours of the soft patches as `[r,g,b,alpha]`), `ringTiles(L,cx,cy,r0,r1,count,{tone,top})`, `ritualCircle(L,cx,cy,r)`. Give x, y, w, h covering the path: slabs, cobbles and boards are laid from x, y. They repeat every 480 units, cave ground, `meadow` and `leafLitter` every 512, and are stored once; `repeat:false` in the options, on the floor or in `Dungeon({...})` paints them piece by piece. A single room without `floors` always is.
- Liquids: `liquidGround(L,path,{preset,shore,look,x,y,w,h})` paints still `water`, `river`, `darkWater`, `magicWater`, `astral`, `lava`, `acid` or `blood` (the presets of `library/liquids.json`) in any shape, with a light band `shore` units wide at its edge (0 = none). `look:{deep,shallow,highlight}` changes its colours. Give x, y, w, h around it on a large floor. For a surface that moves, use a liquid mechanism instead, or over it; a room that needs a mask of its own shape calls `liquidSurface('astral',x,y,w,h,{mask:'spriteId'})` in `draw()`. `astral` is the Astral Sea: violet and blue mist with stars, never ripples.
- Structure: `walls(L,[runs])` right angles only (all wall helpers take `occlude:false`, see Fog of war); `wallPath(L,points,{closed,quoins,style:'timber',tone})` any angle or curve; `stairs(L,x,y,width,steps)`, `spiralStair(L,cx,cy,r)`, `pit(L,path)`, `slideTrack(L,cx,y,{half,stops})`, `pipe(L,points,{w,tone})`.
- **Walls: list points so the room is on your right as you walk**, which is clockwise seen from above. Break the list at a doorway. Walls are 42 thick, drawn outside the line.
- **Ink style brushes** (`library/inked.js`): `Inked.body(L,path,colour,height,{d,shine,ink,drop})` paints one solid piece with a flat colour, one crescent of light, one of shade and its outline; the light stays at the upper left however the piece is turned. `Inked.rod(L,path,width,colour,height)` is the same for anything long and thin, `Inked.leaf` and `Inked.lens` for leaves and slashes. `Gear` draws arms and tools with their working end up: `sword, spear, axe, mace, hammer, tongs, chisel, saw, shield, shoe, cog, nail`.
- **Food** (`library/food.js`), each piece around 0,0: `Food.boule, baton, bun, slice, pie, cheese, egg`, `apple, pear, plum, grapes, carrot, onion, turnip, potato, cabbage, pumpkin, lemon, mushroom`, `fish, ham, fowl, sausages, steak`, `plate(L,r,meal), bowl(L,r,kind), mug(L,r,drink), goblet, jug, candle, knife, fork, spoon, cleaver`, `board, linen, basket, heap`. Use them for a table of your own: `at(L,x,y,()=>Food.pie(L,11),rot)`.
- Outdoors (`library/countryside.js`): `meadow(L,path,{x,y,w,h,density,tone})` grass, `leafLitter(L,path)` forest floor that fades at its edge (call it outside `at()`), `dirtPath(L,points,{w,pebbles,fade,grass})` worn track (`grass`: colours of the blades at its sides, as `meadow`'s `tone`; `fade`: length over which its end runs out into the ground) through smoothed points, `street(L,[{pts,w,surface,houses}],{keep,seed,grass})` with `streetHouses(L,sameList,sameOptions)` streets and the houses along them (see Settlements in `adventure-patterns.md`), `fence(L,points,{kind,color})` (`kind`: `rail`, `picket` or `wattle`), `gardenBed(L,x,y,w,h,{crop,rows})` with crops `cabbage leek carrot bean herb`.
- Prisons and castles: `barRow(L,a,b)` iron bars on a sill, `barGate(L)` a 64 wide gate round 0,0 for a sprite, `gateRail(L,x,y,way)` its rail; `grandFrame(L,x,y)` the stone frame of a double door in a horizontal wall; `castleWall(L,a,b,{w,tone,walk})` a battlemented wall walk seen from above, straight, with the **outside on your left** as you go from a to b; `castleTower(L,x,y,r)` a round tower (paint after the walls); `castlePier(L,x,y,w,h)` the block beside a gap. None of them blocks sight.
- Great stone walls: `greatWalls(L,runs,{tone,clamp,occlude})` dressed blocks 42 thick with iron clamps and a square pier at every corner and end. Paint all walls of a floor in **one call**; points run down the **middle** of the wall, right angles only, a gap of 96 for a door. The door in it is the assembly `stoneDoor` (`jamb`, `leaf`; the sizes of `swingDoor`).
- Elven building (list the ids you use in `artwork.json`): `elvenWalls(L,runs,{tone,radius,occlude})` all walls of a floor in **one call**, 42 thick, points down the **middle**, any angle, corners rounded; `tone` `honey` or `pale`; a gap of 96 for the assembly `elvenDoor`; a run that ends on its first point is a ring. `livingRoots(L,points,{w,taper,turn,leaves,k})` three strands of living wood braided along a path. Paint the view below first, then a `scrollGrille` over it.
- Dwarven makes of common pieces: `forge` with `make:'monolith'` (stands free), `anvil` with `make:'block'`, `smithWorkbench` with `make:'stone'`.
- Secret doors: `wallSlab(L,len,{tone})` paints a piece of stone wall along x from 0 to `len`, the wall at y -42..0, for a sprite that slides away.
- Houses with rooms: `timberWalls(L,partitions,{outer})` paints all timber and daub walls of a floor in **one call**, joined. Its points run down the **middle** of the wall (unlike `walls`), right angles only, a gap of 96 for a door; `outer` rings are walked with the house on the right and alone get the stone footing. It records its own blocking lines (`occlude:false` to stop that). Doors in it: the `frame` of `timberDoorway` with the `leaf` of `swingDoor`; the stone `jamb` of `swingDoor` belongs in stone walls.
- Stairs between two floors: `stairRun(L,x,y,w,n,{style:'wood'|'stone',down,tread})`, called on both floors at the same place (`down:true` on the upper one). It climbs north from `x,y`; turn it with `at()`. `stairs()` is only for a dark way out of the map.
- Cottages: `cottageWalls(L,points,{closed})` one outside wall, timber frame and daub on a stone footing, same walking rule as `walls`. Props `window` (`w`; set into a 42-thick wall of any kind: its point is on the **inner wall line**, outside at the top, so `rot` is 0 on a top wall, `TAU/4` right, `Math.PI` bottom, `-TAU/4` left; put the `windowGlass(w)` sprite of the same width 21 units further out, in the middle of the wall), `hearth` (wall at the top), `dresser`, `woodpile`, `waterButt`, `lantern`. Sprites: `thatchRoof(w,h,{pad,sun})` a hipped roof drawn with `draw(name,x-pad,y-pad,w+2*pad,h+2*pad,{alpha})` so it can be lifted, `chimneyTop()`, `coals()` and `windowGlass()`, which glow with the `glow` you draw them at.
- Plants: `tree` (`kind:'pine'` for a fir; `shadow:[dx,dy]` casts away from a low sun), `bush`, `fern`, `flowers`, `mushrooms` (`glow:0` for ordinary ones), `stump` (`axe:true`), `log`. Palettes `TONE.grass loam earth straw daub leaf`.
- Props: `place(L,'name',x,y,{rot,scale,...})`. Look any name up with `node scripts/find-asset.mjs <words>`; `--fn <name>` prints a painter's signature and the options its source reads.
- Painters that catch people out: `meadow` needs `tone` with three or more colours; `slideTrack` sockets have a fixed size, so scale the whole call with `at(L,x,y,()=>slideTrack(L,0,0,{half:h/k,stops}),0,k)`; a mirrored `walls` run must be reversed as well as flipped (`run.map(([x,y])=>[FW-x,y]).reverse()`), or the room ends up on its left; `draw(name,x,y,w,h)` stretches a sprite to the box and never turns it, so turn with `put(name,x,y,{rot})`.
- Doors: sprite `()=>doorLeaf(TONE.iron)`, then `slidingDoors('door',cx,y,openAmount,{w})` in `draw`.
- `GLYPHS`: `sun moon flame frost star eye wave bolt skull`. `glyphInlay(L,'eye',[r,g,b],scale)`.
- `mirrorLeft(L)` copies the left half of the map to the right, flipped.

The explicit DM fields are rendered for rooms on the active floor, in room context, with headings for multi-room floors. Empty fields add no content. The engine strips embedded styles, links, and scripts from authored DM markup. Escape imported text before interpolating it into HTML. Existing `dm()` fragments still use generic legacy grouping for controls, leading status and clues. Put adventure-specific ordering in `dmNotes`, the dungeon definition or its source data.

## Canonical artwork selection

Search the [asset manifest](../library/manifest.json) or open the [offline artwork gallery](../library/gallery.html) before painting a new asset. Put an array of camelCase asset IDs or functional module IDs in the dungeon's optional `artwork.json`. For example, `["barredGate","militaryTent","magicLamp"]` includes their defining modules and transitive dependencies. Existing built-in props and painters remain available without this file. The build copies selected source into the offline HTML. Compatibility spellings resolve to the canonical ID before lookup.

- Use `place(L,id,x,y,{...})` for catalog props. In reuse-enabled painting, placement rotation, scale and the `v` variant index share the canonical reuse cache. An `enum` takes exactly the listed values. A `scale` option accepts any positive finite value and scales the existing variant. A `bounded` option accepts values within its inclusive range and requires an integer only when marked. Geometry changes within a bounded range can produce a separate cache key. Invalid values or unknown option names report a deduplicated browser-console diagnostic. The runtime uses the documented default and draws no player-facing warning. Legacy painter entries can list gallery presets alongside their existing API signatures.
- **Props and assemblies are used differently.** The manifest's `type` says which. A `prop` (or a built-in `legacy-prop`) is one object: `place()` paints it, and its moving parts, if any, are sprites. An `assembly` is a set of named parts such as an arch's `body` or a bridge's `deck`: there is no prop of that name, so `place()` throws "No prop called ...". `find-asset.mjs` prints the right call for each. Verified example:
  ```js
  // artwork.json: ["energyReceptacle","masonryArch","bridgeSpan"]   (built-in props such as rubble need no entry)
  paint(L){
   place(L,'rubble',600,400,{n:4});                                                  // built-in prop
   place(L,'energyReceptacle',800,400,{color:'azure'});                              // catalog prop
   paintAssetPart(L,'masonryArch','body',1000,400,{variant:'sandstone',rot:TAU/4});  // assembly part, painted
  },
  sprites:{core:assetSprite('energyReceptacle','core',{color:'azure'}),              // a prop's moving part
           deck:assetSprite('bridgeSpan','deck',{variant:'hewn oak'})},              // an assembly part as a sprite
  draw(){ put('core',800,400,{glow:1}); put('deck',1250,400,{shadow:true}) }
  ```
- Use `paintAssetPart(L,id,part,x,y,{variant,rot,scale})` for a fixed assembly component. The position is the component centre. Read each component's default offset and pivot from the manifest.
- Assign `assetSprite(id,part,options)` as a callback in `room.sprites`, then use `put()` or `draw()` in the room lifecycle. The callback returns the same paired artwork interface as `spriteLayer()`. The room owns hit regions, saved states, motion, occlusion and timers. For a liftable tent, paint `tentPitch` and draw `militaryTent`'s `tentCanopySprite` above it.
- Use `assetFixturePoints(id,'flames'|'glows'|'smoke',x,y,options)` for fixture points transformed by placement. Supply lighting and particles through the room's existing hooks.

See [resource management](resource-management.md) for the persistent artwork revision, residency budgets and cross-floor preparation. Inactive scenes do not run drawing or update callbacks. The active scene can still serve its visible DM overview when the player document is hidden.

## Reusable artwork
Repeated scenery is painted a few times and reused: a small fixed set of variants of each kind, each painted once by its own generator, colour and material together, then placed with turns, scaling and mirroring where the light allows. This is the preferred way to paint anything there are many of: rocks, floor slabs, wall blocks, rubble, fungi, plants, trees and common props. Keep room shapes, the centrepiece, set pieces, mechanisms and encounter artwork painted for the dungeon.
- **When it is on.** On every floor, large or small, unless it sets `reuse:false`. A single room without `floors` paints each piece by itself unless it sets `reuse:true`. `boulders`, `walls`, `wallPath` and `place()` of every prop then use reusable artwork, and the compiler stores each picture once (Stamps in `references/resource-management.md`).
- **How many looks.** At most three of any prop (`STAMPS.props`). A prop that is not declared reusable gets one look, or three if it is in `STAMPS.varied` (inscriptions, cobwebs, papers); its size is measured, so nothing needs declaring. A function among the options paints that piece itself.
- **An object of the dungeon's own** that stands in several places: `stampArt(L,'pedestal',x,y,L=>{...paint around 0,0...},{rot,scale,n})`. The same name always gives the same picture, so put whatever changes it (a side, a colour) into the name.
- **Props declared reusable:** `rock rubble bones urn candles torch mushrooms bush barrel barrelSide crate sack stool chair papers tree fern flowers stump log`. `place(L,'tree',x,y,{r,kind,shadow})` works as before; size options (`r`, `size`) scale the artwork rather than making new variants. `{unique:true}` paints one piece itself.
- **Your own kind.** Turn a generator into a reusable kind:
  `reusable('crystalCluster',{n:6,box:120,turn:TAU,vary:.12,make:(L,o,i)=>{...paint around 0,0...}})`, then `stamp(L,'crystalCluster',x,y,{rot,scale})` in `paint`. Or for a prop already in `PROPS`: `reusableProp('name',{box,turn,sizeBy:['r',default,paintedAt]})`.
  `n` variants (keep it 3 to 12); `box` the size in units including outline and shadow (a number, `[w,h]` or `o=>...`); `turn` the random turn either way (`TAU` any way, `0` for things whose painted light or shape has a direction, such as trees); `vary` random scale; `mirror` may flip; `shade:[dx,dy]` where its shadow falls; `key:o=>({...})` the options that change the artwork. Every distinct key makes its own set of `n`, so never put a random value in the options: scale with `scale`, pick with `o.v`.
- **Shadows apart.** While a variant is made, `dropShadow` and `castShadow(L,path,blur,colour)` paint onto its separate shadow layer. `stamp` lays that down first, offset by `shade` in world units whatever the turn, so a turned rock still casts below and to the right. Shading painted into the artwork itself turns with it: give such kinds little or no `turn`.
- **Ground textures.** `groundTexture(name,size,(L,size)=>{...})` paints a seamless square once (anything crossing an edge comes back on the other side); `fillTexture(L,path,t,{soft,bounds})` fills a shape with it, colour and material, fixed to the world so tiles meet. `soft` fades it out at the shape's edge. Put broad variation (patches, mottling) over it, painted as usual, so the repeat does not show.
- Variants are made on first use, each from its own seed, so kinds a dungeon never places cost nothing, and every tile shows the same artwork. `stamp` always draws four random numbers. `REUSE.made`, `REUSE.bytes` and `REUSE.ms` count what was made.

## Drawing each frame (in `draw`, back to front)
- `put('sprite',x,y,{rot,scale,glow,alpha,shadow,sky})` places by centre. `draw('sprite',x,y,w,h,{clip:[x0,y0,x1,y1],...})` places by corner.
- `effect(name,x,y,w,h,{amt,c1,c2,c3,k,rot,mask})`. Colours are `[r,g,b]` from 0 to 1.

| Effect | Looks like | Notes |
|---|---|---|
| `veil` | tall curtain of energy | c1 body, c2 veins, c3 core |
| `mist` | low drifting fog | c1; amt 1 to 2 |
| `water` | water with caustic veins | `k` is opacity; use a mask |
| `lava` | crusted molten flow | c1 crust, c2 glow, c3 hottest |
| `portal` | spiral | use a square area |
| `shield` | warded dome | c1 lattice, c2 rim |
| `rays` | light shafts from a point | additive |
| `caustics` | light rippling on stone | additive; its veins read as lightning over a large floor area |
| `aura` | drifting mist and a soft luminous wash, in one cheap pass that may cover a floor | c1 mist, c2 glow; p1 `[mist amount, glow amount, 0, 0]`; the mechanism auras use it |
| `fire` | flame tongues rising north from the centre of the box | c1 outer, c2 middle, c3 core; `k` phase; additive |
| `smoke` | a plume drifting from the left edge | c1 colour, `k` density; turn it with `rot` |

To define more, see the notes above `EFFECTS` in `engine/light.js`.

## Lights (in `lights(t)`)

The engine can reuse the illuminated floor in GPU memory while its lighting inputs stay the same. Fog, particles, moving sprites and authored light animations keep their normal cadence. Floor changes and changes to the framebuffer size replace the cached result.

Use `environmentLights(t)` for stationary decorative sources. Supply their authored base brightness and call `save()` when a source is switched or changes color. A floor without sky or a function for `ambient`, whose rooms with `lights(t)` all declare `animating()`, bakes dim and bright material renders and blends between them with a shared pulse. A decorative source can contribute steady light by passing `true` after the intensity argument to `light()`. Keep puzzle lights, moving lights and cue lights in `lights(t)`: while any such room is animating they are evaluated and shaded live every frame, so a mechanism's light changes show at once; when it settles they join the bake as steady, unpulsed light. `save()`, hover changes, door geometry and the DM's light level also invalidate the bake. During a change the engine draws the current lighting immediately and bakes again once the inputs settle. Do not use `flick(t)` in any light: it forces the whole floor to be shaded again every frame.

On a standard floor the player backing canvas is the floor itself, 1920×1080, with no depth buffer or multisample resolve. Zoomed in, it shows only the part in the window (`closeUp()`), so the artwork's full 2 pixels a unit are visible. On a large floor the canvases are the size of the window and draw the part of the floor in view (see Large floors). Procedural color and material textures paint at two pixels per world unit.

Flames and particles accumulate additively within their effects canvas. The browser composites that canvas over the map with ordinary transparency, so author colors and opacity for that result. Entire Map uses the same compositing when it captures the floor.

Standard floor artwork is painted and uploaded once per floor load; large floors are painted in tiles (see Large floors). Shadow masks update on relevant geometry or light-position changes, and stationary fog redraws when reveal state changes. The player pass clips shading to the viewport and the fog bounds. Static scenes render on demand, inactive floors release their artwork textures, and hidden player pages suspend continuous drawing. Additional per-light textures or sprite atlases should earn their cost on a measured workload.

Regular materials pack height, shininess and emission into RGB. The shadow atlas packs four visibility masks per RGBA tile. Effects read the opacity of their masks, which share an empty material texture. The illuminated floor cache reuses one framebuffer for its textures. Switching floors releases the previous floor cache immediately, and leaving an occluded or sky-lit floor for one without that feature releases its mask buffers. Entire Map keeps its snapshot and drawing scratch surface at or below the resolution of the player map.

A full-floor procedural color and material pair at 3840×2160 costs about 63 MiB before illumination buffers or browser presentation surfaces. That is the most a floor keeps whole; larger floors hold a fixed budget of tiles instead.

The shadow atlas stores visibility, so changing torch intensity reuses it. The material shader skips lights outside their radius and stops evaluating lights that contribute nothing in shadow. Weather and cue-driven material lighting still update on render frames. Rendering weather, lighting or FX at a separate lower resolution adds scaling and compositing work, so measure the complete browser frame before selecting a smaller buffer.
`light(x,y,height,radius,[r,g,b],strength)`. At most 32 per frame on a standard floor; extras are dropped with a warning, which fails the tests. On a large floor only lights that reach the view count, and if more than 32 do, the engine keeps those reaching revealed rooms, nearest the middle of the view. A good torch: height 74, radius 400 to 470, `[1,.6,.28]`, strength `1.6*.86*torch` in `environmentLights`. Multiply ordinary flames by `torch` so the DM's light slider works. Low lights rake across the stone and bring out relief.

## Overlay effects (in `atmosphere(t,dt)`, or `fx(t,dt)` while a mechanism moves)
Additive glow above everything. Colours must be six-digit hex, such as `'#ffb04a'`.
- Every frame: `flame(x,y,phase,t,dt,size,[outer,mid,core,halo])`, `candleGlow(x,y,t)`, `blob(x,y,r,colour,alpha)`, `beam(x1,y1,x2,y2,colour,t,alpha,{width,jitter,core})`, `lightning(x1,y1,x2,y2,colour,alpha,spread)`, `motes(x,y,w,h,dt,{rate,c,vx,vy,r,life})`.
- Once, from anywhere: `burst(x,y,colour,count,{speed,from})` (over 30 reads as an explosion), `ripple(x,y,colour,{speed,life,width,from})`, `spark({x,y,vx,vy,d,r,c})`.

## Working assemblies
```js
assemblies:[hearthAssembly({id:'hearth',name:'Hearth',x:1180,y:165,chimney:{x:1180,y:99,w:70,h:46,smoke:[.62,300,150]}})]
```
This one line gives the room the hearth's masonry, saved state (`S.hearthOn`, lit unless `lit:false`), click to light or put out, flames, embers, smoke, firelight, `animating()`, DM row, map menu and the command `hearth`. Do not repeat any of it in `paint`, `hits`, `lights`, `draw` or `commands`. Give each assembly its own `id`; state is `S[id+'On']` unless you pass `stateKey`. The room's own state keys, sprites and commands win over an assembly's. Assemblies are painted after `paint()`. Smoke needs a `chimney`, and under fog both must lie within a revealed room or its walls to be seen. In a modular adventure, declare the assembly's `paint` and `sprites` as artwork in the room's `room.json`; the engine names any it misses.

`place(L,'hearth',...)` paints masonry only. It looks finished and does nothing when clicked.

A new assembly returns `{id, state(), paint(L), sprites(), enter(), animating(), update(t,dt), hit(), lights(t), draw(), atmosphere(t,dt), dmObject(), toggle()}`. While one is animating the floor is lit live, then baked again.

## Input (`hits()`)
Return `{id,x,y,r}` or `{id,x,y,w,h}` (x, y = centre), later ones on top, with `click()` and/or `drag:{start(),move(dx,dy,x,y),end(dx,dy,x,y),cancel()}`. Leave out anything currently locked. `hoverId` is the id under the pointer. During a drag keep the live position in `anim`, and write `S` at the end. Mouse and touch both work. Make targets at least 50 units across.

The left button drags the view, unless the press lands on a hit with `drag`; a press that moves the view is not a click. The middle button drags it from anywhere. The right button only opens the DM's object menu. BWB always runs in DM mode: there is no map-mode switch, and the menu works without a DM window open.

## DM window
`dm()` returns HTML; the classes `ok` and `no`, and tables, are styled. `btn('command:arg1:arg2','Label',isOn)` calls `commands.command(arg1,arg2)`; numbers arrive as numbers. The engine adds fit map, grid, hide clue, light level, reset and the log; they act on the player screen at once. It redraws on `save()` or a command, so leave live animation values out of it.

`secrets` are matched as plain text, ignoring case. Each must appear in the DM window and never on the player page.

## Several rooms
```js
Dungeon({id:'keep',title:'...',subtitle:'...',rooms:[
 {id:'hall',name:'The Hall',state,paint /* ... */},
 {id:'crypt',name:'The Crypt',state,paint /* ... */}]});
```
Each room has its own `S`. `goTo('crypt')` shows it at once. The DM window gains room buttons and a whole-dungeon reset. Read another room's state through `roomState('hall')`. A click on the opened door itself moves on.

## Spell effects

`window.BWB_SPELLS` owns independent floor-space effects. An authored adventure uses the same API as a DM controller. Floor IDs come from `SCENES`, or the solo room ID on a legacy single-room floor. Coordinates are world units at 60 units per 5 ft. Placement does not depend on the current room or tile.

```js
BWB_SPELLS.place({
 id: 'east-hall-ward',
 floor: 'ground',
 label: 'Ward',
 shape: {kind: 'circle', center: [540, 200], radius: 120},
 fill: [.45, .36, .9, .25],
 persistent: true,
 durationMs: 60000,
 blocks: {sight: true, movement: false, light: false},
 interaction: 'ward'
});
```

- Shapes accept a circle or an ordered convex polygon (`{kind:'polygon',points:[[x,y],...]}`). Circles use shared polygon geometry for rendering and queries. Define a thin polygon for a barrier. Coordinates, colour components and duration must be finite. Names of D&D spells carry no implicit rules.
- `fill` is a straight RGBA tint from 0 to 1. Optional `attenuation` multiplies the composited area's brightness from 0 to 1 before applying its tint. Overlapping areas composite in placement order. An optional `light: {position:[x,y],height,radius,colour:[r,g,b],strength}` adds a steady emitter through normal light culling and the material shader. Attenuation is a local presentation modifier. Ruleset-specific suppression of particular light classes belongs to the later spell library.
- `blocks.light` contributes solid edges to light and sky occlusion. `blocks.sight` affects `clearLine()` and obscures player hit detection inside its area, independently of exploration fog. Choose the desired visual opacity with `fill`. `blocks.movement` is consumed by `BWB_SPELLS.blocksMovement(floor, from, to)`; BWB has no token movement controller. `at(floor,x,y)` returns detached effect records at a point.
- `place(record)` inserts or replaces a stable ID, including repositioning and edits. `remove(id)` removes it. Both return the prior and resulting records with a cause. `undo()` reverses the latest applicable placement, replacement or removal, also after a restart when the record is persistent. It skips stale operations and expired records. `list(floor)` returns detached records. Use `list()` for every floor. `durationMs` becomes an absolute `expiresAt` timestamp. Omit both for manual removal. A record persists across restart only with `persistent:true`; a stored deadline still expires while the browser is closed. Floor reset clears its floor-owned effects, room reset preserves them, and dungeon reset clears all effects.
- **Material and destruction integration.** `subscribe(listener)` returns an unsubscribe callback. Changes carry `{before, after, cause}`, with causes `place`, `remove`, `expire`, `undo` and `reset`. Optional `interaction` is an authored event tag. Use the record's floor and geometry to query eligible objects in the physical material and destruction systems. Those systems own material lookup, consequences, permissions and reversal of their changes. Loading saved records does not replay gameplay events.
- **Canonical persistent spell library (`library/spells.json`).** BWB handles persistent battlefield spell effects only (no instantaneous combat spells, duration countdowns, or automatic expiration of DM-placed spells). Every built adventure embeds `CANONICAL_SPELLS` on the fixed 5-ft (`60`-unit) grid: `light` (20-ft bright + 20-ft dim emanation, snaps to square center), `darkness` (15-ft sphere, suppresses lights and obscures flames/glows inside its area independently of exploration fog), `web` (20-ft cube, difficult terrain, flammable), `wallOfStone` (up to ten 10-ft lit canonical masonry panels along grid boundaries, blocks light/sight/movement), and `wallOfForce` (flat panels, sphere, or hemisphere up to 10-ft radius using the reusable `EFFECTS.forceBarrier` localized shader, blocks movement only, optional invisible mode). Extend with custom/homebrew spells via `data/spells.json` or `BWB_SPELLS.register(def)`.
- **D&D 2024 grid targeting, menus & unified undo.** `BWB_SPELLS.catalog()`, `get(id)`, `buildShape(def, origin, opts)`, `affectedSquares(def, origin, shape, opts)`, `cast(spellId, placement, opts)`, `startTargeting(cfg)`, `cancelTargeting()`, `targetingState()`, and `rotateTarget(rad)`. Supports spheres, cubes, cones, cylinders, emanations, lines, and boundary walls; snaps to grid intersections by default (even with the battle grid hidden) with optional free placement, highlights complete affected 5-ft squares respecting total cover, and previews DM-only on both `#ovc` and the main battle map. Spell context menus show dimensions/status in the header and offer only functional actions (`Move`, `Rotate 45°` where applicable, `Make invisible`, `Burn away Web`, `Remove`). All placements, moves, rotations, and removals participate in unified `BWB_UNDO`. Flames a spell douses (`dousesFlames`, such as Sleet Storm) stay out: dousing runs in `BWB_UNDO.untracked(fn)`, so undoing the spell removes only the spell.

## Environmental destruction & physical materials

`engine/env.js` provides `ENV_MATERIALS`, `ENV_ART`, and `ENV`, backed by the canonical 37-material registry (`library/materials.json`) and one default per canonical asset (`library/asset-materials.json`, validated by `scripts/check-materials.mjs`). Physical materials stay strictly separate from graphical material maps (`height`/`shine`/`rough`).

- **Authoring a destructible set.** Call `const SET = ENV.set({ host, objects, spreadRadius, linked })` and wire `sprites`, `lazySprites`, `layers`, `enter`, `reset`, `doors`, `hits`, `animating`, `update`, `lights`, `draw`, `atmosphere`, `dmObjects`, and `commands` (or spread `SET.room()`). Dungeon-only overrides go in `data/materialOverrides.json`; per-object overrides use `materials: 'dryVegetation'` or `[['stone', .5, 'cap'], ['wood', .5, 'base']]`.
- **Damaged pictures are made, not stored.** Furniture, shelves, vegetation and doors store only `:intact`. `makeDamaged` (`engine/scene-art.js`) paints the other states over that picture with the same painter (`ENV_ART.fromWhole`), once, when first shown; equal objects share the result. Windows, wall sections, secret doors and structures still store every state. `PREPARED_STATE.made`, `madeMs` and `madeMax` count the work: about 8 ms an object, 60 ms for a 100-ft ship on a fast PC. Never add a per-frame cost here.
- **Lazy damage sprites & component masks.** Only `:intact` sprites load eagerly with the floor; damage variants and decals live in `room.lazySprites` (or `lazy: true` on modular `room.json` sprite entries), compiled at build time into `PREPARED_ART` and evicted after idle (`SCENE_ART.lazyBudget` = 32 MB, `lazyIdleMs` = 20 s). Unreachable states (e.g. burn states on stone/glass or any damage state on `indestructible` objects) are omitted during compilation. For composite objects with matte/non-shiny fireproof components, pass `componentMasks: { stone: ctx => ... }` or `fireproofMask(ctx)` so build-time burn passes preserve those pixels without relying on graphical shininess.
- **Anything that would burn is an object, not paint.** The DM expects a fireball to light every crate, barrel, stall, table and ship. Declare them under `objects` in `room.json`; trees burn too; leave stone, metal, bushes and flowers painted. Fire only ignites: the DM decides from the menu what is destroyed. Spells with `respectCover` do not light what lies behind walls or closed doors.
- **Large and floating objects.** `fireSize` scales the flames (3.4 on a 100-ft ship), `fire: [[x,y],...]` places them in the object's own coordinates, `fireRadius` its light. `breaks:'hull'` makes a wreck of three hull pieces and drifting planks instead of a heap; the asset `tree` falls into a stump and a bare trunk by itself. `above:true` draws the object after the room's `draw()`, over a liquid shown there. `sway:{x:[units,speed],y,rot,at}` lets it ride. `hit:'<id>'` makes it glow while that hit is pointed at. A room's own `dmObjects()` row with the same `envId` joins the object's row. Give `size` whenever `options` change the asset's size. Example: the two ships of Zandria.
- **Scorch marks belong on the ground.** They lie over the painted floor, so anything painted there that stands above the ground, such as a roof, needs a cover (a tree is an object and needs none). Wells, forges, statues and lamps painted into the floor need it as well: put them in one shared function that both the floor and the cover call, so the mask has their exact outline (`zgStanding` in Zandria's `library.js`): `"cover":"groundCover"` in one room's `room.json` names a sprite of that room returning `{a: canvas}`, whose opaque parts, stretched over the whole floor, stay unmarked (a quarter of the floor's size is enough). Draw it from the same list the floor painter uses. Walls need nothing: a spell that respects cover does not mark the ground behind them. Example: Zandria's harbour.
- **Protections & linked state.** Objects may declare `protection: 'indestructible' | 'warded' | 'puzzle'`. `indestructible` objects cannot be altered even with `force: true, authorize: true`. `warded` and `puzzle` objects are skipped by ordinary/area effects and require explicit DM override/authorization. Pass `linked: ['riddle']` and `onChange` so linked puzzle state is captured and restored atomically by undo.
- **Standardized DM, spell & unified undo integration.** `SET.dmObjects()` feeds the Interactions tab with compact rows; `ENV` registers a `DM_ACTIONS` provider exposing eligible actions, protected overrides, disabled `Indestructible` markers, and `Ignite within 5/10/15/20 ft` on anything burning (walls and closed doors stop it) (do not build bespoke button walls). Right-clicking addressable objects on the DM overview or directly on the main battle map (always DM mode) prioritizes rotated object hitboxes over room boundaries and reuses `DM_ACTIONS`. Menu words are plain and never name a part (`Ignite`, not `Ignite staves`); only the ruin of a composite says what is left (`Burnt (iron intact)`).
- **Canonical secret doors (`kind: 'secretDoor'`).** Declare secret passages through `ENV.set` with `kind: 'secretDoor'`, `line`, `hinge`, `arm`, `swing`, `len`, and `tone`. Undiscovered secret doors match adjoining `walls()` stonework with zero player hitbox or cursor affordance; discovered doors display a subtle architectural seam and enable ordinary left-click open/close; opened doors physically swing on their hinge, expose continuous underlying flooring, update light/sight occlusion, and reveal the connected room unless explicitly concealed by the DM. All discovery, door, and breach states persist and undo atomically through `BWB_UNDO`. `ENV.previewSpell(spell, opts)` and `ENV.applySpell(spell, opts)` connect `BWB_SPELLS` geometry directly to `ENV`. All `ENV.apply()`, `BWB_SPELLS.place/remove`, and `CORE.fog` actions share the chronological `window.BWB_UNDO` list, which is saved with the progress and shown in the DM Session tab. Push `{kind,id,label,data}` for a kind registered with `BWB_UNDO.handle(kind,{live,undo})`; `{label,undo:fn}` works too, but ends with the page.

## Mechanisms

`engine/mechanisms.js` is the one contract for anything in a place that moves, fills, glows or changes state. Declare mechanisms in `room.json` as `mechanisms: [...]`. In a `dungeon.js` room, use `rooms:[withMechanisms({id, ..., mechanisms:[...], overlays:[...]})]`. Ordinary compositions need no code. The playable reference is [scripts/fixtures/mechanism-works](../scripts/fixtures/mechanism-works/rooms/works/room.json).

| Field | Meaning |
|---|---|
| `id`, `name` | stable id, unique in the adventure (letters, digits, `_`, `-`); DM label |
| `type` | `transform`, `liquid`, `aura` or `lights` |
| `stops` | discrete positions, at least two: `"open"` or `{id, label, verb, at\|level, x, y, rot, z, alpha}`. Without numbers they spread evenly from 0 to 1 |
| `start`, `locked` | starting stop (default the first), starting lock |
| `speed`, `easing` | parameter per second; `linear`, `smooth`, `heavy`, `snap` |
| `cycle`, `limits`, `reversible:false` | `next` wraps; `[stopA, stopB]` bounds movement; no going back once moved |
| `requires` | conditions for movement: `[cond]` for every action, or `{set:[...], toggle:[...]}` |
| `on` | outputs per event: `change`, `blocked`, `locked`, `unlocked`, `reach:<stop>`, `leave:<stop>` |
| `hit` | player input: `{r}` or `{w,h}`, `x`, `y`, `action` (`toggle`, `next`, `prev` or a stop id), or `stops:['off','on']`: the stops a click alternates between, when others (a corruption colour) are only for scenes and the DM menu. Without `hit`, only the DM and other mechanisms move it |
| `dm:false` | no DM row |

**Transforms** draw canonical artwork (`asset`, `part`, `options`, prepared at build time as `mech:<id>`) or a room sprite (`sprite`), at `x`, `y`, `rot`, `scale`. Layer `overhead` draws them above everything else. `motion` is one step or a list of steps, applied in order with parameter 0 to 1:
- `slide {by:[dx,dy]}`, a sliding wall, sluice or drawbridge deck.
- `rotate {angle, pivot?}` and `hinge {pivot, angle}`, rotating pillars and chambers, or leaves on a pin.
- `path {points, orient?}`, platforms and ferries.
- `tilt {edge, length, angle}`, trapdoors and drawbridges seen from above (foreshortened, rising as it opens).
- `elevate {height}`, elevators and lifts.

Stop poses (`z:140`, `rot`, `x`, `alpha`) interpolate between neighbours, so a lift can have stops `lower` −90, `floor` 0 and `raised` 140. A portcullis retracts into the wall beside its opening: `slide` along its own length by about its length, with `clip:[x0,y0,x1,y1]` set to the opening so the part inside the masonry is hidden, `shadow:false`, and its `guides` painted on the map. Do not elevate or fade it: the parallax shift slides a gate along its opening, and a half-transparent lattice looks like a ghost.

`chains:[{from:[x,y], to:[x,y]}]` lays chains from a fixed anchor on the map (`from`, a windlass drum) to a point on the object (`to`, from its centre before the pose), drawn from the library `linkedChain` run, so a drawbridge's chains shorten as the deck rises. Put the windlass on the hinge side and give the deck `parallax:0`, so its hinge stays on the abutment. `flight:true` is for a projectile (darts, a bolt): it is seen only while moving forward, and going back re-arms it at once, unseen. Use `easing:'linear'`, not `snap`, or it lands without flying.

Height never reads as scaling. A raised object shifts north by `z × parallax` (default .12) and catches more light. Its shadow separates towards the south-east and softens. `sides:true` adds dark side walls from the footprint up, for solid lifts and columns. A sunken object sits in shadow. `passage:{line:[[x,y],[x,y]], invert?, reveal?}` makes the transform a door for sight, light and movement, open in proportion to its travel. `light:{dx,dy,z,radius,colour,strength,stops:{stop:strength}}` carries a cue light.

**Liquids** (`type:'liquid'`) are one implementation: `region` (`[[x,y,w,h],...]`, `{rects}`, `{polygon}` or `{circle:[x,y,r]}`, prepared as a mask so the surface stays inside it) and `preset` from `library/liquids.json`: `water`, `darkWater`, `river`, `magicWater`, `astral`, `lava`, `acid`, `blood`. Override any preset field in `look:{...}`, plus `flow:[x,y]`. A preset sets colours, opacity, flow, distortion, ripples, reflection, emission, viscosity (`scale`), crust, an optional emitted light, particles and mist, and DM-only `interactions`. Stops are levels (`{id:'half', level:.6}`). With `source:[x,y]`, filling spreads from that point and draining recedes towards it. Nothing is simulated: the DM or a mechanism sets the level.

**Auras** (`type:'aura'`) tint a `region` (or a whole `room`) with the existing lights, motes and masked effects. Presets come from `library/atmospheres.json`: `corruption`, `consecration`, `coldSupernatural`, `instability`, `haunting`, `arcane`. Use them for localized magical states, or give `room` for a whole room. **Colour** is an option of a stop (or of the whole spec): `colour` is a tint from `library/atmospheres.json` (`purple`, `green`, `crimson`, `sickly`, `gold`, `frost`, `ash`) or `[r,g,b]` from 0 to 1. On an aura it recolours the light, motes, mist and glow; on a light group, its lights and flames. Stops such as `{id:'green', level:1, colour:'green'}` let the DM choose the colour of a corruption from its row, and a scene can name the stop. A scene that should clear a state play may have changed (corruption the DM recoloured) must name it, because a scene keeps what play changed. **Lights** (`type:'lights'`) are a group of cue lights `lights:[{x,y,z,radius,colour,strength,flame}]`, dimmed by level. `flame:true` draws the `fire` shader's tongues at each light, with a halo and embers in `atmosphere`. A fixture lit and put out (a brazier, a lamp stand) names its artwork: `asset`, `x`, `y`, `options`, and `offOptions` for the cold version (the brazier's `coal` colour), so it is not also painted into the map. The lit artwork fades in over the cold one with the level.

**Canonical mechanism, trap & architectural-state assemblies** (`library/assets/mechanisms-arch.js`, `traps.js`, `arch-states.js`, `entrances.js`, `hardware.js`):
- *Mechanisms:* `portcullis`, `swingDoor`, `barredGate`, `floorHatch`, `windlass`, `snatchBlock`, `linkedChain`, `elevatorPlatform` (`shaft`, `platform`), `movingPlatform` (`track`, `slab`), `drawbridge` (`abutment`, `deck`), `rotatingArch` (`raceway`, `turntable`), `slidingWall` (`housing`, `slab`), `collapsibleBridge` (`abutments`, `span`), `sluiceGate` (`channel`, `gate`), `guideRail` (`track`), `elevationGauge` (`housing`, `marker`).
- *Traps (undiscovered state has zero player hitbox or visual giveaway):* `concealedPit` (`cover`, `seams`, `openPit`), `spikePit` (`cover`, `openPit`), `trapPlate` (`concealed`, `plate`), `dartTrap` (`concealed`, `vents`), `fallingHazard` (`overhead`, `debris`), `floorRune` (`dormant`, `active`).
- *Architectural states (incremental overlays, never duplicate map textures):* `brokenMasonry` (`breach`), `collapsedStonework` (`heap`), `splinteredBridge` (`wreck`), `damagedFloor` (`patch`), `exposedFoundation` (`footing`), `repairedWall` (`patch`).

**Conditions** are `{mech, at|not|locked}`, `{object, state|not}` (an ENV object), `{revealed:room, is}` and `{overlay, shown}`. **Outputs** run in order, each with optional `when:[cond]` and `once:true`:

| Output | Does |
|---|---|
| `{mech, stop}` or `{mech, action}` | another mechanism: `set`, `next`, `prev`, `toggle`, `lock`, `unlock`, `reset` |
| `{reveal: room}`, `{conceal: room}` | fog |
| `{object, action}` | an ENV object (`collapse`, `damage`, `restore`, `open`...) |
| `{overlay, show}` | a prepared overlay sprite of the room (`overlays:[{id,sprite,x,y,rot,layer}]`, sprite usually `lazy:true`) |
| `{scene}` | a named scene state |
| `{event, data}` | `BWB_MECH.on('event:<name>', fn)` and a `bwb:mechanism` DOM event |
| `{log}`, `{shake:true}`, `{command}` | DM log line, screen shake, a room command |

Propagation is synchronous and deterministic: one action and everything it sets off is one transaction, one undo step and one save. Each `id + action + stop` runs once per transaction, so a recursive chain stops at its first repeat (at most 256 steps) and is named in the DM log and `BWB_MECH.problems()`. The build checks every id, stop, room, object, overlay, preset, region and condition, and refuses a trigger cycle made of toggles or steps. A cycle of sets only settles, so it is only a warning. A blocked movement (lock, limits, `requires`) fires `blocked`, jolts the object and logs the reason for the DM.

A click on the map uses `hit`. The DM gets a row per mechanism in Interactions: its state, one primary action, and every stop plus Lock or Unlock, Return to start and Inspect in the context menu. Inspect shows type, stops, conditions, what triggers it and its outputs. Commands are `mech:<action>:<id>[:<stop>]`. Scripts call `BWB_MECH.act(id, action, stop)`. They also have `state(id)`, `level(id)`, `pose(id)`, `list(floor)`, `on(name, fn)`, `trace()` and `problems()`. Custom logic stays supported: a `logic.js` may read and act on mechanisms like any other room state.

**Structures** are ENV objects of `kind:'structure'` in `objects` with states `intact`, `damaged` and `collapsed`, and actions `damage`, `collapse` and `restore`. With `variant:'floor'|'bridge'` the collapse opens a hole (`below:'void'`, or `'reveal'` to show the map beneath; `hole` sizes it) on the terrain layer. With `variant:'pillar'` (also arches and statues) it falls towards `fallDir` and leaves a stump in rubble. Every state is prepared at build time and loaded only when shown. Nothing cascades: the DM chooses.

## Scene states

`adventure.json` may name configurations of the place: `scenes:[{id:'intact', name}, {id:'destroyed', name, set:{mechanisms:{id:stop|{stop,locked}}, objects:{id:state}, overlays:{id:true}}}]`. The first is the base, authored as the map is; its `set` stays empty. Every other scene names only what differs: incremental overrides of the one map, mechanisms, objects and prepared overlays. Extra artwork for a scene is an overlay sprite (`lazy:true`), compiled once and resident only while shown. Scene data costs bytes, not artwork.

The DM picks a scene in Environment > Scene, and it applies at once: there is no confirmation, since Session undo reverts it. Anything play has changed since the last scene set it is kept, not reset. Applying a scene touches only keys some scene names. Fog, discovered rooms, other puzzle progress, spells and the log stay as they are. It is one undo step, saved and restored like any progress. `SCENE_STATES.apply(id)`, `preview(id)`, `active()` and `list()` serve scripts, and a mechanism output `{scene:id}` can change scene.

## Modular adventures

Prefer `adventure.json` for new work. The index holds the dungeon ID, title, optional `stateVersion`, `floors`, `rooms` and `connections`. Each floor has an ID, size in 60-unit grid multiples, optional existing floor settings such as `ambient` and `occlusion`, and its floor-wide artwork entries. The room index contains only pairs of `id` and `floor`. Connections name their two room IDs and may carry shared geometry or other data. Look up the room and its incident connections in the index before opening any neighboring sources.

- **Identity.** `identity` (`place`, `culture`, `geography`, `context`, `exceptions`), `buildings`, and in `room.json` `building` and `identity` say who built a place, where and in what circumstances. For the author only: checked, then left out of the package. See `references/identity.md`.
- **Room descriptor.** `rooms/<id>/room.json` holds `name`, `area`, optional `shape` and `revealed`, `art` and `sprites`. Keep its ID and floor membership in the index. Area, shape, painter bounds, hits and shared structures use the same floor coordinates.
- **Rooms without code.** `room.json` can place canonical assets by name, and the compiler prepares their artwork: `placements: [{asset,x,y,rot,scale,part,options,pass}]` for fixed scenery, `objects: [{id,name,asset,x,y,rot,kind,options}]` for destructible objects (fields as in `ENV.set`), `assemblies: [{type:'hearth',x,y}]`, `lamps: [{x,y,flame}]` (a lamp with a `flame`, or with a `name`, is a fixture: the DM lights and puts out each by itself, on the map or in Interactions, and it stays so; also `z,radius,color,power`, `glow` for glass, `night:true` for lanterns that burn only after dark, `lit:false`; without either it is the steady light of the room), and `mechanisms` and `overlays` (see Mechanisms). Equal objects share one image and one texture. They combine with `logic.js` when a room has both. Example: `scripts/fixtures/declared-hall/`. An adventure with no scripts opens in the runtime without a trust question.
- **Room behavior.** `rooms/<id>/logic.js` is a function body that returns the existing room hooks. It receives `meta` and `links` by connection ID. Each link includes the other room as `to`, both room IDs as `rooms`, and the authored `data`. Use `roomState(links.<id>.to)` for shared puzzle state and `goTo(links.<id>.to)` for optional focus or vertical travel. Same-floor neighbors already share one continuous map. The optional `notes.html` supplies DM Notes, while `dmNotes` can supply a dynamic callback when there is no notes file.
- **Static paint.** Each `art` entry declares `id`, `file`, `pass` (`terrain`, `architecture` or `furniture`), and conservative world `bounds: [x,y,w,h]`. Files live beside their room descriptor, under `floors/<floor-id>/`, or under `connections/<connection-id>/`. The file is a painter body with `L` and `data`. Set inline `data` or a local JSON `dataFile` on the entry, or inherit data from its owner. Keep all strokes, shadows and static occluders inside the declared bounds. Each entry gets its own deterministic seed. Use the canonical asset catalog and keep paint independent of session state, runtime logic, time and unseeded randomness.
- **Shared boundaries.** Own each shared wall or opening once under its connection. Pass its geometry to the painter and to both rooms through the connection's data. Cross-floor links have metadata and logic, while floor artwork belongs to a specific floor. Use a narrow bound for each independent architectural piece. Keep the terrain beneath removable walls and furniture continuous.
- **Sprites and saved objects.** Declare `sprites: [{id,file}]` in the room descriptor, with optional `data` or `dataFile`. A sprite body returns the normal colour and material layer. Reference its ID with `put`, `draw` or `layers.*.sprite`. Put stable IDs on hits and layer objects. Keep each persistable object's fields in `state().objects[id]`. Rebuilding the same URL with the same adventure ID and state version retains saved fields for existing object IDs and supplies defaults for new objects and fields. Preserve compatible names and types. Increase `stateVersion` only for an intentional incompatible save change.

- **One place, one map.** A `.bwb` is a single place that knows nothing of any other. Two places are two folders and two `.bwb` files, joined by an adventure (`.bwa`, see [runtime.md](runtime.md)), so a town is built once and used by every adventure that visits it. Floors belong together in one map only when they are one building or one dungeon.
- **Ways out.** List them in `adventure.json`: `"exits":[{"id":"boat","name":"Service tender","floor":"dock","x":2600,"y":1665}]`. An adventure joins an exit to a place on another map, and the engine shows a pin there. With `"scripted":true` the map has its own thing to click and no pin is shown: its logic asks `exitOpen('boat')` (is this exit joined to something?) and calls `takeExit('boat')` to go. Both return false when the map is played alone, so offer the click only then: `...(exitOpen('boat')?[{id:'boat',x,y,r:90,click:()=>takeExit('boat')}]:[])`. An exit may also be only a place to arrive.
- **What stays in the map:** traps, puzzles, their DCs and solutions, in `dm()` (Interactions). Story, people, rewards and encounters belong to the `.bwa`: its notes replace the map's own while it is played.

The [modular halls fixture](../scripts/fixtures/modular-halls/adventure.json) shows a shared wall, cross-floor stairs, separate notes and deduplicated sprites. The compiler packages the same runtime room and floor model used by monolithic adventures. Existing `dungeon.js` projects still build through the original path. During migration, move the legacy entry out of the build directory to activate the modular index.

## Floors
For connected chambers, give the dungeon `floors` and each room a `floor`. All rooms of a floor share one map and are painted, lit, drawn and clickable together, so players walk from one chamber into the next. A floor is 1920 x 1080 (32 x 18 squares) unless it sets `size:[w,h]`; see Large floors.
```js
Dungeon({id:'shrine',title:'...',
 floors:[{id:'ground',name:'Temple',level:0,ambient:[.43,.4,.52],paint:L=>boulders(L),labels(c){...}},
         {id:'under',name:'Cistern level',level:-1,ambient:[.3,.38,.5],light:.85,paint:L=>boulders(L)}],
 rooms:[{id:'ante',floor:'ground',area:[180,180,660,720],state,paint /* ... */},
        {id:'sanctum',floor:'ground',area:[840,180,900,720],state,paint /* ... */},
        {id:'cistern',floor:'under',area:[300,180,1320,720],state,paint /* ... */}]});
```
- Floor keys: `name`, `level` (below 0 is underground), `size:[w,h]` (units, multiples of 60), `ambient`, `light` (starting light level, 1 = normal), `mapGlow`, `seed`, `paint(L)` (rock and anything outside the rooms, painted first), `labels(c)`, `grid` (else each room's `grid`, else its `area`).
- `where:'another plane'` supplies the DM location label. Use `where:''` to suppress the label. Omit it to derive the label from `level`. Lighting still uses `level`.
- A computationally heavy floor can use `*paint(L)`. Yield between short static drawing batches. `yield* boulderSteps(L, options)`, `yield* cobbleSteps(L, path, options)` and `yield* meadowSteps(L, path, options)` retain the same artwork as their synchronous counterparts. Keep gameplay state and effects out of these painters, which also run for tile regions and can be cancelled between batches.
- Data: JSON files in the dungeon's `data/` folder are built into the page as `DATA.<file name>` (for example the traced `geometry.json` and `areas.json` of a map import). Paint and rooms read them like any constant.
- Room keys: everything in the Room interface, plus `floor`, `area:[x,y,w,h]` (its grid when another room on the floor authors a `grid`; a floor where no room does shows the grid over the whole floor) and `bounds:[x,y,w,h]` (where its paint reaches, if further than its shape and two squares around it). Each room paints its own floor, walls and props, in world coordinates; `ambient` belongs to the floor.
- Each room keeps its own `S`, `anim`, sprites and `hoverId`; the engine switches them before calling the room's code, timers included. Ids of hits and sprites only need to be unique within a room. Keep the lights of a standard floor under 32.
- Across rooms: `roomState('cistern')` reads or changes another room's state (then `save()`), on any floor. Draw from it every frame, so a change made downstairs is already visible when the players come up. `inRoom('sanctum',()=>{...})` runs code as another room.
- `goTo('cistern')` or `goTo('under')` shows the other floor at once, whole. On the same floor `goTo('sanctum')` only makes it the current room.
- DM window: floor buttons with more than one floor, then every room of the floor shown, each with its own controls and Reset. "Reset this floor" and "Reset whole dungeon" below. The light slider belongs to the floor shown. A single room shows none of these.

## Large floors
Give a floor `size:[w,h]` for a level bigger than one screen. Nothing else changes for the table: fit shows the whole floor, zoom and pan work as always, the DM's Entire Map shows it all. A floor no larger in area than 1920 x 1080 is painted whole, exactly as before. A larger one is tiled automatically (`engine/tiles.js`; design and measurements in `references/large-floors.md`): painted once at low resolution for the fitted view and the Entire Map, and in tiles at full resolution where the players look, within a fixed memory budget. Size floors to the design, not to the tiling limit: tiling is meant to be invisible to the author. Two previously tested temple floors, rebuilt at 1920 x 1260 so they tile, passed the same 126-check acceptance test as the untiled originals, at the same frame rate. If a tiled floor shows a measured problem, report it rather than shrinking the layout. Rooms, fog, doors and puzzles never depend on which tiles are loaded: every room's `update`, `lights` and `draw` run as usual, so a lever can open a door at the far end while that end is not loaded.

Tiles are painted by running the same `paint` code again for each piece, so write paint code that a tile can repeat exactly:
- Paint in world coordinates, as always. Never read the layer's canvas size, call `setTransform` on it, or use `Math.random`; `mirrorLeft` works only on standard floors.
- A room's paint should stay within its `shape` plus two squares, or set `bounds`. Tiles skip rooms whose box misses them.
- Ground painted across a large area (rock, grass, a dungeon-wide floor) belongs in the floor's `paint`. Wrap each piece of a long loop in `region(L,x,y,w,h,()=>{...},pad)`: a tile that cannot see the box (plus `pad`) skips it, and the random numbers carry on exactly as if it had run. `pad` must cover everything the piece draws outside its box: cracks, shadows, outlines. The library's ground painters already do this.
- For thousands of tiny marks drawn in one batch, take `v=viewOf(L)` once and draw a mark only `if(inView(v,x,y,w,h,pad))`, but draw R() for it either way: the count of random numbers must never depend on what is in view.
- Repeated scenery comes from reusable artwork on a large floor (see Reusable artwork): a tile places a few painted variants instead of painting every rock again, which is what keeps tiles fast.
- `art()` cuts the part of an image a tile shows, so a whole imported map costs memory only for the tiles in view.
- `maskOf()` covers 1920 x 1080 by default; give it the size it needs.
- Every room's `draw()` runs every frame wherever the view is; keep it light.

## Fog of war and occlusion
Opt in per floor: `fog:true` covers every unrevealed room with a stationary dark veil and feathered reveal edges; `occlusion:true` stops light at walls and closed doors. Floors without them, and single rooms, are unchanged.
- Walls painted with `walls`, `wallPath` or `cottageWalls` block light and sight automatically. Pass `occlude:false` to paint without blocking, then record the blocking line yourself with `occludeRun(points,closed)`, leaving the gap for a secret door, so the map shows one unbroken wall.
- Where one room's walls meet another's, run them on to the other wall's line (it paints over the ends), otherwise light leaks through the corner.
- Room keys: `revealed:true` for rooms seen from the start; `shape:[[x,y,w,h],...]` what Reveal uncovers (default `[area]`), corridors included, ending just short of a door; `doors:()=>[{a:[x,y],b:[x,y],open:0..1}]` door lines, 12 units outside the wall line like `occludeRun`. The closed part blocks; a door more than about a third open lets light through. The moment a door opens, the room on its far side is revealed whole, if the near side is revealed (each side is found 34 units from the door's middle, inside a room's `shape`). Doors already open when the map loads reveal nothing, so a room the DM concealed stays concealed.
- The DM window gives each room Reveal/Conceal, at once on the player screen; `ALL.seen` keeps it through a refresh and resets clear it. Clicks in the fog do nothing.
- So a room's Reset in the DM window also conceals the room (unless it is `revealed:true`), and its hits stop working until the DM reveals it again. To reset a puzzle the players have already found, give the room its own command: `resetPuzzle(){cancel(timer);Object.assign(S,thisRoom.state());anim.drag=null;save()}`, which leaves the fog alone.
- Entire Map: on a floor of more than one room, the DM window has an Entire Map button. It shows the whole current floor with the fog lifted, concealed rooms and secret passages included: revealed rooms bright with a solid green outline, concealed ones dimmed and hatched with a dashed orange outline, each labelled. Clicking a room reveals or conceals it on the player screen at once. It is a still picture copied from the player page's own canvases once a change has settled, so it never animates and the player camera is never moved; it follows the floor chosen with the floor buttons. Room outlines come from `shape` (or `area`); nothing to add.
- `visibleAt(x,y)` and `clearLine(x0,y0,x1,y1)` (after `sightFrame()`) are for tests.
- Pattern: secret door, in `references/mechanics.md`. Example: `scripts/fixtures/seven-layer-gauntlet/dungeon.js`.

## Day and night
The switch is in the DM header of every dungeon and the weather is in the Environment tab of every dungeon, whatever the floors declare; room commands called `daynight` or `weather` cannot replace them. What they change on the map is declared here, for places under the open sky. A floor (or a single room) that is not underground sets `sky`:
```js
sky:{indoors:[[520,300,600,420]],                     // roofed rooms, as rects; the rest is open sky
     windows:[[[672,300],[728,300]], ...],            // each window as a line along its wall
     start:'night'}                                   // optional; default day
```
- `sky:{}` is enough for a street, dock or field. An enclosed floor above ground says `sky:false`. A modular build prints a note for any floor at `level` 0 or higher that says neither, because weather and time of day would do nothing there.
- One button for the whole dungeon, labelled with the current time (Day or Night); pressing it switches. It eases over about two seconds and is kept through floor changes, a browser restart and room or floor resets.
- Sun and moon are real lights in the material shader: daylight is warm, from the north-west (matching the painted shadows), with a bright skylight; the moon is cool, from the south-west, with a faint one. Every bump and shine responds. Nothing is tinted or overlaid.
- Indoors is always lit, as by day: the floor's `ambient` is the room's own lamps and fittings, assumed rather than drawn, and the DM's light level sets it. Outdoors that ambient is replaced by the sky. Daylight or moonlight also comes in through `windows` and the open part of `doors()`, clipped by walls: a bright patch where the sun or moon shines straight in, and a soft pool at every opening whichever way it faces. A door with roof on both sides admits none, so adjoining rooms need `indoors` to cover the wall between them. Set `occlusion:true` too, so hearths stay inside. Rooms without `sky`, and underground floors, are untouched.
- Lamps: scale an ordinary lamp's light and flame by `lampLit(x,y)`: 0 out of doors by day, else 1. Hearths, magic and puzzle lights ignore the time of day. `SKY.d` is 1 by day and 0 at night, eased, for anything else that should follow it (fireflies, firelight lost in daylight).
- Roofs and chimneys drawn over a building: `draw`/`put` with `{sky:1}` so they take the sky and walls do not shade them.
- Example: `scripts/fixtures/seven-layer-gauntlet/dungeon.js`.

## Weather
Every place with `sky` also has weather: Clear, Rain, Snow or Thunderstorm. Nothing to add for it to work; two optional keys:
```js
sky:{indoors:[...], windows:[...],
     cover:()=>anim.roof,        // 0..1: how much of the indoors a roof hides now; rain lands on it
     weather:'snow'}             // optional starting weather; default clear
```
- A change shows at once, is saved with the dungeon, and Reset Dungeon returns to the starting weather. On a floor without `sky` the Environment tab says that nothing changes there.
- `indoors` is physical. Cover whole buildings, walls included. Lifting a roof to show a room changes `cover` only, and never lets rain or snow in.
- Cost follows what the players can see. `skyExposed()` is true while revealed ground under open sky, or a drawn roof, is in view; otherwise rain draws nothing and the page may rest. Floors without `sky`, and floors with neither open sky nor openings, do no sky work at all.
- Clear has no weather animation. Rain falls only where the sky is open or a roof is present. Clouds dim outdoor light and rain gives exposed material a wet finish.
- Snow immediately covers exposed terrain, vegetation and roofs. It never falls as particles or accumulates over time. Selecting another weather state removes the cover. Low ground is covered whole, and worn earth shows through in patches. Roofs, trees, bushes, fences and outdoor props carry clumps with a dark edge, and keep their own colour and ink between them. Water, ice, metal and pale blue artwork stay as painted.
- **Never paint lying snow** on ground, trees, roofs or props: paint summer artwork and start the floor with `weather:'snow'`. The snowy pack (`library/assets/arctic.js`) holds only what weather cannot make: ice, trodden paths, drifts, icicles, storm porches, sleds.
- Thunderstorm adds wind-driven rain and occasional real lightning that reaches rooms through their openings.
- `ALL.weather` is `'clear'`, `'rain'`, `'snow'` or `'storm'`, for anything else that should follow it (the cottage keeps its fireflies to clear nights). `SKY.wet`, `SKY.cover` (snow), `SKY.flash` are eased 0..1.

## Reserved names
Everything shares one script, so do not redeclare the functions above or: `HOST SCREEN storeLocked importing adventureIdentity plainObject saveFile readSaveFile exportSave chooseSave applySave disposeAdventure spriteBytes plainMarkup SPELL_UNDO preparedOnly DECLARED_ASSEMBLIES declaredObject declaredSprite declaredHooks joinHooks BWB_MECH MECH_RULES MECH_LIQUIDS liquidSurface MECH_ATMOSPHERES CANONICAL_LIQUIDS CANONICAL_ATMOSPHERES SCENE_STATES withMechanisms mechanismSprite mechanismMask mechanismMaskBox W H Q R S $ ALL CFG IMG DM KEY CORE rightPress mapMenu hintT release installAssemblies INK TAU TONE PROPS GLYPHS EFFECTS ART ASSETS PREPARED_ART PREPARED_STATE ARTWORK_REVISION ARTWORK_DISK SCENE_ART ASSET_OCCLUDERS barRun barTankard barCask barWares hasPreparedArtwork readPreparedArtwork releaseDecodedImage NL VS FS P1 PX WHITE FLOOR_CACHE FLOOR_COPY drawFloor floorLightKey anim room now last torch parts rings soft fx gl hit cur pt idle scale fit view pan panning zoomAt fitMap viewChanged SCENES scene HOVER ANIMS IMGS LIGHT DMROOM setRoom inRoom roomState buildFloor sceneOf focusRoom resetFloor allHits runHit full begin find load seed both reseed lerp clamp tex prog bind sprite layer command frame SKY skyOn anySky indoorAt lampLit skyDir skyOpenings skyMask skyExposed roofDrawn uncovered skyFrame skyBind CORE_SKY startWeather skyLight drawWeather WFS OV OVH OVT OVO ovOn ovRoom drawOverview progStart PRE SIGHT OCC QB occludeRun visPoly clearLine sightFrame fogMask visibleAt drawFog setupOcc occUpdate fogOn occOn shapeOf inRects revealed steadyLights steadySlots environmentalSample sampledFloor animated atmospheric ambientFx requestFrame ZERO releaseFloorCache releaseOcc releaseSkyMask FW FH region viewOf inView CAM VIEWR LIGHTCULL trimLights maskScale lightPoly TILES maxTex tiledFloor backingSize tileBytes tileBudget tileSprite addTile keepTile reuseTile tileCodec KEEPC paintArea startTiles releaseTiles tileLevel tilesIn drawTiles wantTiles pumpTiles OVI overviewPixels roomBox paintFloor camera zoomMax FRAMEGLOW GRIDKEY REUSE CPU settled reusable reusableProp castShadow hashText boxOf keyOf variant drawVariant stamp groundTexture fillTexture boulder wallBlock meadowDetail leafDetail paintedBox deviceRect softFill ptsBox DATA`. A clash stops the page with a clear console error, which the tests catch.
