# How the look is made

Seven habits produce the style. Losing any one is visible.

1. **Paint everything twice.** Colour on `L.a`, material on `L.m`. The lights read height as relief, shine as highlight and glow as self-light. This is why torchlight catches the edge of every stone.
2. **Ink the outlines.** Near-black `INK`, 2 to 3 units on objects, 1 to 2 on details. Heavier on the silhouette than inside it.
3. **Nothing is uniform.** Each block gets its own tone from a small palette, its own brightness, jittered corners, blotches, speckles and hatch marks. Repeat a shape, never a stone.
4. **Give each piece a painted lip.** A thin light line and a thin dark line just inside the outline. `stone` and `wood` do this; moving lights add to it.
5. **Deep shadow where floor meets wall.** Three stacked blurs (`wallShade`). Nothing else gives so much depth so cheaply.
6. **Warm against saturated.** Firelight pools around the edges; one strong magical colour owns the centre. Ambient light is tinted, never plain grey.
7. **Something always moves.** Flicker, embers, motes, drifting mist, a slow pulse.

## Composition
- One focal point, readable in a second from across the table. Give it the brightest colour and the most motion.
- High places show their depth: paint the treetops or ground below first, darken them with one flat wash (about .5) that also lays them low, `fill(L,box,'rgba(6,18,24,.5)',mat(36))`, or Snow makes depth and deck look alike, then the deck with its shadow. Bridges go on last, their posts standing on both decks.
- A silhouette with character: notches, chamfers, alcoves, a collapsed corner, a curve. Fill the space outside with whatever suits the place: rock, water, roots, void, snow.
- Interactive pieces share a visual language (bronze rims, inlaid glyphs, glow on hover) and stand out from scenery. Keep scenery near them quiet.
- Set dressing sits against walls and tells a small story: who worked here, and what went wrong.
- Leave open floor for tokens. Walls and puzzle pieces should respect the 60-unit grid where practical.

## Palettes to start from
| Place | Stone | Ambient | Fire | Magic |
|---|---|---|---|---|
| Shadow temple (tested) | `TONE.floor` | `[.43,.4,.52]` | `[1,.6,.28]` | violet `[.6,.28,1]` |
| Drowned vault (tested) | `TONE.teal` | `[.3,.42,.54]` | `[1,.62,.3]` | cyan `[.15,.75,.95]` |
| Frozen hall | `TONE.ice` | `[.42,.5,.62]` | `[1,.6,.3]`, sparse | pale blue, aurora green |
| Forge | `TONE.obsidian` | `[.42,.3,.28]` | `[1,.42,.15]` | gold, or cold blue for contrast |
| Desert tomb | `TONE.sand` | `[.5,.45,.36]` | `[1,.7,.36]` | turquoise |
| Overgrown ruin | `TONE.moss` | `[.4,.48,.38]` | few | spore green, pollen gold |
| Tavern | `planks` | `[.5,.43,.38]` | `[1,.68,.36]`, many | little or none |
| Astral harbour (tested) | rock `[104,96,116]`, earth `[134,104,98]` | set by the floor's `sky` | lanterns `[1,.74,.42]` | violet and blue mist; star-lanterns `[.64,.88,1]` |
| Woodland at dusk (tested) | `meadow`, `planks` inside | `[.42,.41,.55]` | hearth `[1,.6,.3]`, lantern | none; fireflies |

Only the tested rows have been proven in a finished dungeon; adjust the rest by eye. `ambient` values between .3 and .6 stay playable.

## Building a new object
Work from large to small, around 0,0:
1. `dropShadow` of the silhouette.
2. Main body with `stone`, `wood` or `cloth`, at a suitable `top` height.
3. Structure: bands, rims and hinges with `bronze` or `iron`.
4. A raised or recessed part at a clearly different height, so the light separates the two.
5. Wear: `crack`, scratches, a chipped corner.
6. The magical part: `fill` with a bright colour and `mat(225,120,255)`, outlined in ink.
7. `ink` the silhouette last.

```js
PROPS.anvil=(L,o)=>{
 const b=smooth([[-40,-14],[-18,-18],[30,-16],[40,0],[30,16],[-18,18],[-40,14],[-52,0]]);
 dropShadow(L,b,14);
 stone(L,b,-52,-18,92,36,[84,88,100],{top:205,ink:3,shine:170,hatch:8});   // high shine reads as iron
 ink(L,line([-34,0],[28,0]),2,'#ffffff30',mat(235,220));
 fill(L,box(16,-5,8,8,1),'#0b080c',mat(60));
 ink(L,b,3);
};
```
Aim for recognisable at one or two grid squares. If it needs a label, redraw it.

## The house style: ink and flat colour

The user chose this look (Inkarnate's inked watercolour style) over a softer painterly one. Keep to it for new pieces.

- A dark outline round every shape, about 2 units on large shapes and 1 to 1.5 on small ones. The line shows the form.
- Flat colour inside, with one darker and one lighter tone at most. Blurred modelling, fine brush noise and soft edges do not belong to the style.
- Joints between floor stones are mortar in a darker tone of the stones, never black: black reads as a hole or a missing texture.
- Everything is seen from above. An arch is its piers and the backs of its stones, not its front; a wheel that stands upright is a bar with its handles showing at the ends.
- An opening in a wall shows what is really there from above: cheeks, a sill outside, a board inside, and the glass as a thin framed strip in the middle. A plain dark rectangle reads as a hole or a box.
- What is laid in a row comes as a middle piece that joins without a seam, and an end piece (`pierDeck`, `pierEnd`).
- Leaves, coins, stones and planks are drawn one by one where they show, not suggested by texture.
- The royal set (`throne` and its companions) is the one exception: it sets `REUSE.kinds[id].finish=1` and keeps the soft painted finish.

## Outdoors
- The sun is a light far off the map: low (height about 300), huge radius, warm, not multiplied by `torch`. Low light rakes across canopies and roof planes.
- Cast shadows all fall the same way, away from that sun: trees take `shadow:[dx,dy]`, the roof sprite bakes its own.
- Paint lit sides lighter in the colour pass as well (`thatchRoof` planes, tree clumps): the material pass alone is too subtle for gentle slopes.
- A roof is a sprite over a fully furnished room. Fade it with `alpha` when the DM lifts it; keep the interior's lights and flames low while it is on, and let windows, an open door and chimney smoke tell the players a fire is lit.
- Ground is never one flat colour: broad patches, thousands of blades, worn edges where a path meets grass, leaves that thin out at the edge of a wood.

## New materials
Copy the structure of `stone`: base wash, large soft blotches, fine speckle, directional marks, height gradient, darkened rim in the material pass, light and dark lips, ink. Then change the marks. Bark uses long wavering grain; flesh uses soft blotches and low shine; ice uses few marks, high shine and pale cracks.

## Moving and magical things
- Doors slide under walls with `clip`, and light spills through as they open (tie a `light` to the opening).
- Charged objects raise four things together: sprite glow, a real `light`, a `blob` halo and rising sparks. One alone looks weak.
- Beams need a landing point: a blob and sparks where they hit, and a light or two along the way.
- Big moments layer `anim.flash`, `shake()`, `burst(...,60)` and `ripple`, staggered by 100 to 250 ms.
- Liquids: paint what lies beneath, then put a masked `water` over it. Draining it reveals real artwork.
- Vary timings. Things that pulse together look mechanical, unless they are.

## Grass, trees and what lies outside

- Grass is nearly flat olive green (material height 110 to 126): dabs of two or three close tones, and small sprigs of pointed blades with a thin ink line. Raised blades catch the light one by one and turn the lawn into crust.
- Round crowns and bushes come from `leafCrown()`: a dark body, rings of outlined leaves (`inkLeaf()`) pointing outward, and loose, uneven groups of lighter leaves toward the middle. Pines are ragged tiers of long inked spikes.
- A path that stops in the open runs out into the grass: `dirtPath(L,pts,{fade:170})`.
- Rock surrounds are for underground places only. Above ground, show the street, yard, grass or water, or plain black.
