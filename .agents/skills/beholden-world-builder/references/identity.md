# Why a place looks the way it does

A smithy is a smithy whoever built it: a fire, an anvil, tools, somewhere to sell. Who built it, in what land and in what circumstances decides how those things are made and arranged. This is authoring knowledge. The compiler checks it and leaves it out of the package; the runtime never sees it.

The profiles of peoples, lands and circumstances, and the tags of assets, are in `library/identity.json`. What each kind of place needs is `needs` in `library/search.json`.

## The order of choices
1. **Function.** What must stand here for the place to work? Nothing below may remove it.
2. **Culture.** Who built it: walls, doors, craft, and above all the plan.
3. **Geography.** What the land gives and demands: ground, plants, roof, shade, materials.
4. **Context.** What has happened to it: wealth, rank, garrison, ruin, new owners.
5. **Variety.** Only then vary what is left, so that two houses on a street are not twins.

A universal asset is always allowed. Use it when no better one exists, and say so when the plain piece is one people will look at.

## Declaring it
```json
"identity":{"place":"town","culture":["human"],"geography":"mountain","context":["common"]},
"buildings":{"anvil-hall":{"name":"The Anvil Hall","place":"smithy","culture":["dwarf"],"context":["wealthy"],
  "exceptions":[{"asset":"orrery","why":"taken in payment of a debt"}]}}
```
In `room.json`: `"building":"anvil-hall"`, and `"identity":{...}` for a room that differs from its building.

- **The nearest level wins, field by field:** room, building, map, then the defaults (human, temperate, no context). A room that sets `context` replaces the whole list and keeps the building's culture. Exceptions add up.
- **No land mentioned:** the map's own people live where they usually do (`home` in the profile: dwarves in the mountains, drow in the Underdark); everyone else in temperate country. A dwarven house in a human town stays in the town's land.
- **Geography belongs to the map, or to a floor** (a cave under a town). A dwarven house in a desert town stands in the desert.
- **Several cultures:** the first built it and decides walls, doors and plan. The others show in a few things they brought.
- Each `.bwb` carries its own identity in its own folder. A `.bwa` neither holds nor changes it.
- A map without `identity` builds and tests exactly as before.

## Working from it
```
node scripts/find-asset.mjs smithy --culture dwarf --geography mountain --context wealthy
node scripts/identity.mjs dungeons/<slug>
```
The first prints the brief for one place: structure, craft, layout, palette, what it needs, what suits it, what is only plain, what is missing, what to leave out. The second shows what every building and room resolves to. The map test prints `LOOK` for anything odd: a bakery without an oven, an elven door in an orc hall. A `LOOK` is a question: correct it, or record an exception with its reason.

## A people is a way of building
Recognise a culture by plan, structure and craft before ornament. **Test: cover every ornament. Can you still tell who built it?** If only a banner or a rune gives it away, the work is not done.

- Ask what these people value in a workplace, and move the furniture accordingly. Dwarves stand the forge free, in the middle, for several to work round it; a village smith builds it against the wall, under the chimney, and lets the rest gather where there is room. Same equipment, same rooms, different places.
- One or two marks of a culture in a room are enough. Do not repeat an ornament, and do not hang one in every room.
- Every culture keeps shops, ledgers, beds and children. Orcs are settled and strong, with heavy timber, iron and big shared rooms. Barbarians are clans with fine portable goods. Neither is a camp of bones.
- Read the profile's `avoid` line: it names the cliché.

- **Elves: light carries the look.** Warm wood goes muddy in the dim light that suits a dungeon. Give an elven hall a bright `ambient` (about .78) and pale planks. Curves belong in the plan, not only on the furniture: a round end, no square corner. Keep roots off the grilles and the ways people walk.

## Circumstances change the plan
Do not make a place rich with gold or poor with dirt.

- **Wealthy:** more space round fewer, better things; separate rooms for separate uses. **Impoverished:** one room does everything, things are mended, the good piece is the tool of the trade.
- **Royal:** approach, symmetry, distance from the ruler. **Military:** clear lines, stores by the door, nothing to hide behind.
- **Ruined:** decide what broke it and from which side; damage has a direction and leaves a way through. **Abandoned:** whole but emptied; what was worth carrying is gone.
- **Occupied:** taken over by someone who did not build it. The structure stays the builder's; the newcomers' things stand where they are useful now, which is not where the room expected them.
- They combine: royal and ruined, impoverished and occupied.

## Give it a past
Before placing anything, answer in one line each: who built it, what it was for, what has changed since. Let two or three visible things follow from the answers. Record them in the construction plan, not as narration in the map.

## Example
`dungeons/smithy-human` and `dungeons/smithy-dwarf`, when present in the checkout, have the same rooms, doors and equipment. Walls, doors, floor, light, forge, anvil and bench, and the arrangement, come from the culture. What lies outside comes from the land: the village smithy stands in a meadow by a dirt road, the dwarven one on a terrace cut into the mountain. Rock closes in behind and beside it, the slope falls away below a slab road, pines and thin grass hold on where there is soil.

**A place belongs to its land on all four sides.** Changing the ground colour is not enough: ask what stands behind the building, what the road is made of, what grows, and where the land rises and falls.
