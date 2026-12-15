# Engine reference

Contents: Skeleton · Room interface · State and time · Painting · Library · Drawing each frame · Lights · Overlay effects · Input · DM window · Several rooms · Floors · Fog of war and occlusion · Day and night · Weather · Reserved names

The world is always 1920 x 1080 units (`W`, `H`) and scales to any screen. One 5-ft square is 60 units, in every dungeon.

The engine owns the view: fit (the default), mouse-wheel zoom, right-drag pan, and `0` or the DM's Fit map to fit again. `hits()`, drags and `labels` keep working in world units at any zoom; never read the window size in a dungeon. x goes right, y goes down, angles are radians, `TAU` is a full turn.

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
 ambient:[.43,.4,.52],               // base light colour, or a function of time
 paint(L){ boulders(L); /* floors, engravings, walls, then props */ },
 sprites:{ valve:()=>spriteLayer(120,120,L=>PROPS.valve(L,{color:[220,60,40]}),3) },
 grid:{area:()=>poly([[300,200],[1600,200],[1600,900],[300,900]])},
 labels(c){ mapLabel(c,'PUMP ROOM',960,60) },
 enter(){ Object.assign(anim,{rot:S.turns.map(t=>t*TAU/4),flash:0}) },   // set anim from S, no transition
 hits:()=>VALVES.map(([x,y],i)=>({id:'valve'+i,x,y,r:55,click(){ if(S.solved)return; S.turns[i]=(S.turns[i]+1)%4; S.solved=won(); save() }})),
 update(t,dt){ S.turns.forEach((v,i)=>anim.rot[i]=approach(anim.rot[i],v*TAU/4,8,dt)) },
 lights(t){ light(960,300,90,600,[1,.65,.3],1.5*flick(t,0)*torch) },
 draw(t){ VALVES.forEach(([x,y],i)=>put('valve',x,y,{rot:anim.rot[i],shadow:true,glow:hoverId==='valve'+i?1.5:.5})) },
 fx(t,dt){ flame(960,300,0,t,dt) },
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
| `sprites` | once per room load | Functions returning layers for things that move or glow |
| `enter()` | load, refresh, room change | Fill `anim` from `S`, so a refresh shows the right picture at once |
| `begin()` | once the map has loaded | Opening flourish |
| `reset()` | after a reset | Clear module-level flags such as `busy`; `S` is already fresh |
| `update(t,dt)` | every frame | Ease `anim`. Do not change `S` here: frames stop in hidden tabs, so rules must not depend on them |
| `lights(t)`, `draw(t,dt)`, `fx(t,dt)` | every frame | See below |
| `atmosphere(t,dt)` | about 30 Hz while visible and idle | Local decorative flames or ambient effects. Sparks and ripples started here stay at this rate |
| `animating()` | before a scheduled frame | Optional predicate for authored mechanisms that settle. Return true while full-rate animation is needed |
| `environmentLights(t)` | when stationary light inputs change on eligible floors | Decorative illumination with a shared pulse |
| `hits()` | pointer events | Interactive areas |
| `labels(c)` | resize, grid toggle | Static lettering on a 2D canvas |
| `grid` | | `{area:()=>path or [paths], size:60, x, y, color}` |
| `dm()`, `commands`, `secrets` | | DM window |
| `mapGlow` | | Brightness of painted self-glow (default 1.1) |

## State and time
- `S` is this room's saved state; `save()` writes it and refreshes the DM window. `anim` holds transient values; `anim.flash` (0 to 1) also brightens the whole room.
- Saving is automatic and survives closing the browser: every room's `S`, the current room and floor, fog, the DM log, day or night, light levels, grid, zoom and position, all under this dungeon's own key (`bdb:<id>:v<stateVersion>`), so dungeons never share a save. Keep everything that should come back in `S`; `anim` is rebuilt from it by `enter()`. Give every dungeon its own `id`.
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
- Ground: `boulders(L,{tones,gap})`, `flagstones(L,path,{x,y,w,h,tone,cracks,shine})`, `cobbles(L,path,{...,size})`, `planks(L,path,{x,y,w,h,dir,board,tone})`, `ringTiles(L,cx,cy,r0,r1,count,{tone,top})`, `ritualCircle(L,cx,cy,r)`. Give x, y, w, h covering the path; otherwise time is wasted painting the whole map.
- Structure: `walls(L,[runs])` right angles only (all wall helpers take `occlude:false`, see Fog of war); `wallPath(L,points,{closed,quoins,style:'timber',tone})` any angle or curve; `stairs(L,x,y,width,steps)`, `spiralStair(L,cx,cy,r)`, `pit(L,path)`, `slideTrack(L,cx,y,{half,stops})`, `pipe(L,points,{w,tone})`.
- **Walls: list points so the room is on your right as you walk**, which is clockwise seen from above. Break the list at a doorway. Walls are 42 thick, drawn outside the line.
- Outdoors (`library/countryside.js`): `meadow(L,path,{x,y,w,h,density,tone})` grass, `leafLitter(L,path)` forest floor that fades at its edge (call it outside `at()`), `dirtPath(L,points,{w,pebbles})` worn track through smoothed points, `fence(L,points)` wattle with stakes (break the list for a gate), `gardenBed(L,x,y,w,h,{crop,rows})` with crops `cabbage leek carrot bean herb`.
- Secret doors: `wallSlab(L,len,{tone})` paints a piece of stone wall along x from 0 to `len`, the wall at y -42..0, for a sprite that slides away.
- Cottages: `cottageWalls(L,points,{closed})` timber frame and daub on a stone footing, same walking rule as `walls`. Props `window` (set into a wall; outside at the top), `hearth` (wall at the top), `dresser`, `woodpile`, `waterButt`, `lantern`. Sprites: `thatchRoof(w,h,{pad,sun})` a hipped roof drawn with `draw(name,x-pad,y-pad,w+2*pad,h+2*pad,{alpha})` so it can be lifted, `chimneyTop()`, `coals()` and `windowGlass()`, which glow with the `glow` you draw them at.
- Plants: `tree` (`kind:'pine'` for a fir; `shadow:[dx,dy]` casts away from a low sun), `bush`, `fern`, `flowers`, `mushrooms` (`glow:0` for ordinary ones), `stump` (`axe:true`), `log`. Palettes `TONE.grass loam earth straw daub leaf`.
- Props: `place(L,'name',x,y,{rot,scale,...})`. Names are in the gallery images and `library/*.js`.
- Doors: sprite `()=>doorLeaf(TONE.iron)`, then `slidingDoors('door',cx,y,openAmount,{w})` in `draw`.
- `GLYPHS`: `sun moon flame frost star eye wave bolt skull`. `glyphInlay(L,'eye',[r,g,b],scale)`.
- `mirrorLeft(L)` copies the left half of the map to the right, flipped.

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
| `caustics` | light rippling on stone | additive |
| `smoke` | a plume drifting from the left edge | c1 colour, `k` density; turn it with `rot` |

To define more, see the notes above `EFFECTS` in `engine/light.js`.

## Lights (in `lights(t)`)

The engine can reuse the illuminated floor in GPU memory while its lighting inputs stay the same. Fog, particles, moving sprites and authored light animations keep their normal cadence. Floor changes and changes to the framebuffer size replace the cached result.

Use `environmentLights(t)` for stationary decorative sources. Supply their authored base brightness and call `save()` when a source is switched or changes color. A floor without sky, animated ambient light or a regular `lights(t)` hook bakes dim and bright material renders and blends between them with a shared pulse. A decorative source can contribute steady light by passing `true` after the intensity argument to `light()`. Door geometry and other changes to the lighting inputs invalidate the bake. During a change the engine draws the current lighting immediately and bakes again once the inputs settle. Keep puzzle lights, moving lights and effects synchronized to action cues in `lights(t)`. Floors that use it evaluate both hooks on normal render frames.

The player backing canvas is 1920×1080, with no depth buffer or multisample resolve. The camera keeps the map's aspect ratio and zooms through the same backing surface. Procedural color and material textures still paint at two pixels per world unit.

Flames and particles accumulate additively within their effects canvas. The browser composites that canvas over the map with ordinary transparency, so author colors and opacity for that result. Entire Map uses the same compositing when it captures the floor.

Floor artwork is painted and uploaded once per floor load. Shadow masks update on relevant geometry or light-position changes, and stationary fog redraws when reveal state changes. The player pass clips shading to the viewport and the fog bounds. Static scenes render on demand, inactive floors release their artwork textures, and hidden player pages suspend continuous drawing. Each active floor already shares a single baked color texture and material texture across its rooms. Additional per-light textures, sprite atlases or chunk grids should earn their cost on a measured workload.

Regular materials pack height, shininess and emission into RGB. The shadow atlas packs four visibility masks per RGBA tile. Effects read the opacity of their masks, which share an empty material texture. The illuminated floor cache reuses one framebuffer for its textures. Switching floors releases the previous floor cache immediately, and leaving an occluded or sky-lit floor for one without that feature releases its mask buffers. Entire Map keeps its snapshot and drawing scratch surface at or below the resolution of the player map.

A full-floor procedural color and material pair at 3840×2160 costs about 63 MiB before illumination buffers or browser presentation surfaces. Large imported maps will need a budget for resident chunks, including their source textures, shadows and baked illumination. Chunk bounds must use map coordinates and retain material and shadow continuity at their edges. Keep the overview independent of full-resolution chunk residency. The current renderer loads one whole floor at a time.

The shadow atlas stores visibility, so changing torch intensity reuses it. The material shader skips lights outside their radius and stops evaluating lights that contribute nothing in shadow. Weather and cue-driven material lighting still update on render frames. Rendering weather, lighting or FX at a separate lower resolution adds scaling and compositing work, so measure the complete browser frame before selecting a smaller buffer.
`light(x,y,height,radius,[r,g,b],strength)`. At most 32 per frame; extras are dropped with a warning, which fails the tests. A good torch: height 74, radius 400 to 470, `[1,.6,.28]`, strength `1.6*flick(t,phase)*torch`. Multiply ordinary flames by `torch` so the DM's light slider works. Low lights rake across the stone and bring out relief.

## Overlay effects (in `fx(t,dt)`)
Additive glow above everything. Colours must be six-digit hex, such as `'#ffb04a'`.
- Every frame: `flame(x,y,phase,t,dt,size,[outer,mid,core,halo])`, `candleGlow(x,y,t)`, `blob(x,y,r,colour,alpha)`, `beam(x1,y1,x2,y2,colour,t,alpha,{width,jitter,core})`, `lightning(x1,y1,x2,y2,colour,alpha,spread)`, `motes(x,y,w,h,dt,{rate,c,vx,vy,r,life})`.
- Once, from anywhere: `burst(x,y,colour,count,{speed,from})` (over 30 reads as an explosion), `ripple(x,y,colour,{speed,life,width,from})`, `spark({x,y,vx,vy,d,r,c})`.

## Input (`hits()`)
Return `{id,x,y,r}` or `{id,x,y,w,h}` (x, y = centre), later ones on top, with `click()` and/or `drag:{start(),move(dx,dy,x,y),end(dx,dy,x,y),cancel()}`. Leave out anything currently locked. `hoverId` is the id under the pointer. During a drag keep the live position in `anim`, and write `S` at the end. Mouse and touch both work. Make targets at least 50 units across.

## DM window
`dm()` returns HTML; the classes `ok` and `no`, and tables, are styled. `btn('command:arg1:arg2','Label',isOn)` calls `commands.command(arg1,arg2)`; numbers arrive as numbers. The engine adds fit map, grid, hide clue, light level, reset and the log; they act on the player screen at once. It redraws on `save()` or a command, so leave live animation values out of it.

`secrets` are matched as plain text, ignoring case. Each must appear in the DM window and never on the player page.

## Several rooms
```js
Dungeon({id:'keep',title:'...',subtitle:'...',rooms:[
 {id:'hall',name:'The Hall',state,paint /* ... */},
 {id:'crypt',name:'The Crypt',state,paint /* ... */}]});
```
Each room has its own `S`. `goTo('crypt')` shows it at once. The DM window gains room buttons and a whole-dungeon reset. Read another room's state through `roomState('hall')`. Let players click the opened door itself to move on.

## Floors
For connected chambers, give the dungeon `floors` and each room a `floor`. All rooms of a floor share one 1920 x 1080 map and are painted, lit, drawn and clickable together, so players walk from one chamber into the next. A floor is at most 32 x 18 squares; bigger levels are split across floors.
```js
Dungeon({id:'shrine',title:'...',
 floors:[{id:'ground',name:'Temple',level:0,ambient:[.43,.4,.52],paint:L=>boulders(L),labels(c){...}},
         {id:'under',name:'Cistern level',level:-1,ambient:[.3,.38,.5],light:.85,paint:L=>boulders(L)}],
 rooms:[{id:'ante',floor:'ground',area:[180,180,660,720],state,paint /* ... */},
        {id:'sanctum',floor:'ground',area:[840,180,900,720],state,paint /* ... */},
        {id:'cistern',floor:'under',area:[300,180,1320,720],state,paint /* ... */}]});
```
- Floor keys: `name`, `level` (below 0 is underground), `ambient`, `light` (starting light level, 1 = normal), `mapGlow`, `seed`, `paint(L)` (rock and anything outside the rooms, painted first), `labels(c)`, `grid` (else each room's `grid`, else its `area`).
- Room keys: everything in the Room interface, plus `floor` and `area:[x,y,w,h]` (its default grid). Each room paints its own floor, walls and props, in world coordinates; `ambient` belongs to the floor.
- Each room keeps its own `S`, `anim`, sprites and `hoverId`; the engine switches them before calling the room's code, timers included. Ids of hits and sprites only need to be unique within a room. Keep the lights of a whole floor under 32.
- Across rooms: `roomState('cistern')` reads or changes another room's state (then `save()`), on any floor. Draw from it every frame, so a change made downstairs is already visible when the players come up. `inRoom('sanctum',()=>{...})` runs code as another room.
- `goTo('cistern')` or `goTo('under')` shows the other floor at once, whole. On the same floor `goTo('sanctum')` only makes it the current room.
- DM window: floor buttons with more than one floor, then every room of the floor shown, each with its own controls and Reset. "Reset this floor" and "Reset whole dungeon" below. The light slider belongs to the floor shown. A single room shows none of these.

## Fog of war and occlusion
Opt in per floor: `fog:true` covers every unrevealed room with a stationary dark veil and feathered reveal edges; `occlusion:true` stops light at walls and closed doors. Floors without them, and single rooms, are unchanged.
- Walls painted with `walls`, `wallPath` or `cottageWalls` block light and sight automatically. Pass `occlude:false` to paint without blocking, then record the blocking line yourself with `occludeRun(points,closed)`, leaving the gap for a secret door, so the map shows one unbroken wall.
- Where one room's walls meet another's, run them on to the other wall's line (it paints over the ends), otherwise light leaks through the corner.
- Room keys: `revealed:true` for rooms seen from the start; `shape:[[x,y,w,h],...]` what Reveal uncovers (default `[area]`), corridors included, ending just short of a door; `doors:()=>[{a:[x,y],b:[x,y],open:0..1}]` door lines, 12 units outside the wall line like `occludeRun`. The closed part blocks; a door more than about a third open lets light through. The moment a door opens, the room on its far side is revealed whole, if the near side is revealed (each side is found 34 units from the door's middle, inside a room's `shape`). Doors already open when the map loads reveal nothing, so a room the DM concealed stays concealed.
- The DM window gives each room Reveal/Conceal, at once on the player screen; `ALL.seen` keeps it through a refresh and resets clear it. Clicks in the fog do nothing.
- Entire Map: on a floor of more than one room, the DM window has an Entire Map button. It shows the whole current floor with the fog lifted, concealed rooms and secret passages included: revealed rooms bright with a solid green outline, concealed ones dimmed and hatched with a dashed orange outline, each labelled. Clicking a room reveals or conceals it on the player screen at once. It copies the player page's own canvases after each frame, so the player camera is never moved; it follows the floor chosen with the floor buttons. Room outlines come from `shape` (or `area`); nothing to add.
- `visibleAt(x,y)` and `clearLine(x0,y0,x1,y1)` (after `sightFrame()`) are for tests.
- Pattern: secret door, in `references/mechanics.md`. Example: `dungeons/hidden-shrine`.

## Day and night
For places under the open sky. A floor (or a single room) that is not underground sets `sky`:
```js
sky:{indoors:[[520,300,600,420]],                     // roofed rooms, as rects; the rest is open sky
     windows:[[[672,300],[728,300]], ...],            // each window as a line along its wall
     start:'night'}                                   // optional; default day
```
- The DM window gains one button for the whole dungeon, labelled with the current time (Day or Night); pressing it switches. It eases over about two seconds and is kept through a refresh and resets.
- Sun and moon are real lights in the material shader: daylight is warm, from the north-west (matching the painted shadows), with a bright skylight; the moon is cool, from the south-west, with a faint one. Every bump and shine responds. Nothing is tinted or overlaid.
- Indoors is always lit, as by day: the floor's `ambient` is the room's own lamps and fittings, assumed rather than drawn, and the DM's light level sets it. Outdoors that ambient is replaced by the sky. Direct sun or moon also falls in through `windows` and the open part of `doors()`, clipped by walls (set `occlusion:true` too, so hearths stay inside). Rooms without `sky`, and underground floors, are untouched.
- Lamps: scale an ordinary lamp's light and flame by `lampLit(x,y)`: 0 out of doors by day, else 1. Hearths, magic and puzzle lights ignore the time of day. `SKY.d` is 1 by day and 0 at night, eased, for anything else that should follow it (fireflies, firelight lost in daylight).
- Roofs and chimneys drawn over a building: `draw`/`put` with `{sky:1}` so they take the sky and walls do not shade them.
- Example: `dungeons/woodland-cottage`.

## Weather
Every place with `sky` also has weather: Clear, Rain, Snow or Thunderstorm. Nothing to add for it to work; two optional keys:
```js
sky:{indoors:[...], windows:[...],
     cover:()=>anim.roof,        // 0..1: how much of the indoors a roof hides now; rain lands on it
     weather:'snow'}             // optional starting weather; default clear
```
- The DM window gains one row of buttons on the line below Day / Night. A change shows at once, is saved with the dungeon, and Reset Dungeon returns to the starting weather. Places without `sky` get no selector.
- Clear has no weather animation. Rain falls only where the sky is open or a roof is present. Clouds dim outdoor light and rain gives exposed material a wet finish.
- Snow immediately covers exposed terrain, vegetation and roofs. It never falls as particles or accumulates over time. Selecting another weather state removes the cover.
- Thunderstorm adds wind-driven rain and occasional real lightning that reaches rooms through their openings.
- `ALL.weather` is `'clear'`, `'rain'`, `'snow'` or `'storm'`, for anything else that should follow it (the cottage keeps its fireflies to clear nights). `SKY.wet`, `SKY.cover` (snow), `SKY.flash` are eased 0..1.

## Reserved names
Everything shares one script, so do not redeclare the functions above or: `W H Q R S $ ALL CFG IMG DM KEY CORE INK TAU TONE PROPS GLYPHS EFFECTS ART ASSETS NL VS FS P1 PX WHITE FLOOR_CACHE FLOOR_COPY drawFloor floorLightKey anim room now last torch parts rings soft fx gl hit cur pt idle scale fit view pan panning zoomAt fitMap viewChanged SCENES scene HOVER ANIMS IMGS LIGHT DMROOM setRoom inRoom roomState buildFloor sceneOf focusRoom resetFloor allHits runHit full begin find load seed both reseed lerp clamp tex prog bind sprite layer command frame SKY skyOn anySky indoorAt lampLit skyDir skyOpenings skyMask skyFrame skyBind CORE_SKY startWeather skyLight drawWeather WFS OV OVH OVT OVO ovOn ovRoom drawOverview progStart PRE SIGHT OCC QB occludeRun visPoly clearLine sightFrame fogMask visibleAt drawFog setupOcc occUpdate fogOn occOn shapeOf inRects revealed`. A clash stops the page with a clear console error, which the tests catch.
