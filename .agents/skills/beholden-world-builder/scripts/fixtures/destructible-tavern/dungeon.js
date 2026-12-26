/* The Destructible Tavern: canonical acceptance environment for environmental destruction.
   A taproom between a yard and a storeroom, plus a cellar below, built on the eight-layer
   architecture with canonical physical materials, lazy damage sprites, standardized DM_ACTIONS
   context menus, BWB_SPELLS integration and unified BWB_UNDO history. */

const ROOF_WALL = [[150,136,120],[140,126,112],[160,144,126],[132,120,108]];
const TABLE = { x: 760, y: 470 }, SHELF = { x: 720, y: 152 };
const HEARTH = hearthAssembly({ id: 'hearth', name: 'Hearth', x: 1180, y: 165, pot: true, radius: 420, intensity: 1.45, color: [1, .58, .26],
 chimney: { x: 1180, y: 99, w: 70, h: 46, smoke: [.62, 300, 150] } });
/* wall torches: [x, y, rot]; the wall is at the top of the artwork, so west-wall torches turn -90 deg */
const TORCHES = [[446, 430, -TAU / 4], [446, 680, -TAU / 4], [990, 934, Math.PI]];
/* bar stools at the centres of six distinct 5-ft squares */
const BAR_STOOLS = [[1110, 750], [1170, 750], [1230, 750], [1290, 750], [1050, 810], [1050, 870]];
/* chairs, by the side of the table they sit on: the library chair has its back at the top of the
   artwork (the sitter faces +y), so every chair turns its back away from its table */
const CHAIR_ROT = { n: 0, s: Math.PI, w: -TAU / 4, e: TAU / 4 };

const TORCH_FLAMES = TORCHES.map(([x, y, rot]) => assetFixturePoints('wallTorch', 'flames', x, y, { rot })[0]);

/* ---- destructible objects: canonical artwork, default materials from library/asset-materials.json ---- */
const DESTRUCTIBLES = [
 { id: 'table', name: 'Round table', kind: 'furniture', asset: 'roundTable', x: TABLE.x, y: TABLE.y, size: [112, 112],
   paint: L => { place(L, 'roundTable', 0, 0, { r: 52 }); place(L, 'tankardCluster', -14, -10); place(L, 'diceCards', 18, 16) } },
 { id: 'shelf', name: 'Bookshelf', kind: 'shelf', asset: 'bookcase', x: SHELF.x, y: SHELF.y, size: [170, 50],
   occlude: [[[-84, 0], [84, 0]]], paint: L => place(L, 'bookcase', 0, 0, { w: 164 }) },
 { id: 'bench', name: 'Long table', kind: 'furniture', asset: 'longTable', x: 1000, y: 700, size: [184, 66],
   paint: L => { place(L, 'longTable', 0, 0, { w: 180, h: 60 }); place(L, 'foodPlatter', -40, 0); place(L, 'wineBottles', 46, -4) } },
 // per-object override: this bush is dead and dry, so it burns where a living bush would only scorch
 { id: 'bush', name: 'Dead hawthorn', kind: 'vegetation', asset: 'bush', materials: 'dryVegetation', x: 210, y: 250, size: [88, 88],
   paint: L => place(L, 'bush', 0, 0, { r: 34 }) },
 { id: 'grass', name: 'Dry grass', kind: 'vegetation', asset: 'tallGrass', x: 230, y: 820, size: [100, 100],
   paint: L => place(L, 'tallGrass', 0, 0, { tone: 'dry' }) },
 { id: 'windowN', name: 'North window', kind: 'window', asset: 'windowGlass', x: 399, y: 300, rot: TAU / 4, w: 80, size: [80, 20] },
 { id: 'windowS', name: 'South window', kind: 'window', asset: 'windowGlass', x: 399, y: 780, rot: TAU / 4, w: 80, size: [80, 20] },
 { id: 'door', name: 'Front door', kind: 'door', asset: 'swingDoor', hinge: [399, 510], rot: TAU / 4, swing: -1, arm: 30, size: [68, 32], stub: 20,
   line: [[390, 510], [390, 570]], debrisSide: -1, paint: ENV_ART.fromSprite(assetSprite('swingDoor', 'leaf', { variant: 'braced oak' })) },
 { id: 'wall', name: 'Storeroom secret door', kind: 'secretDoor', mechanism: 'slide', asset: 'walls', x: 1401, y: 540, rot: TAU / 4, len: 180, breach: 96,
   slideDir: -1, slideDist: 168,
   size: [180, 42], tone: ROOF_WALL, line: [[1392, 450], [1392, 630]] },
 // composite: an iron anvil on an oak stump. Only the oak stump is flammable; the iron resists
 { id: 'anvil', name: "Farrier's anvil", kind: 'furniture', asset: 'anvil', x: 150, y: 420, size: [76, 56],
   fire: [[-8, -19], [10, 19]],
   paint: L => place(L, 'anvil', 0, 0, { rot: 0 }) },
 // protected objects: the DM can still act on them deliberately via DM_ACTIONS context menu
 { id: 'strongbox', name: 'Warded strongbox', kind: 'furniture', asset: 'chest', protection: 'warded', x: 1300, y: 300, rot: -TAU / 4, size: [90, 65],
   paint: L => place(L, 'chest', 0, 0) },
 { id: 'pillar', name: 'Load-bearing pillar', kind: 'furniture', asset: 'pillar', protection: 'indestructible', x: 600, y: 720, size: [76, 76],
   paint: L => paintAssetPart(L, 'pillar', 'body', 0, 0, {}) },
 // puzzle-critical: the riddle is pinned here. Losing it changes linked puzzle state, which unified undo restores
 { id: 'notice', name: 'Notice board (riddle)', kind: 'furniture', asset: 'noticeBoard', protection: 'puzzle', x: 980, y: 134, size: [104, 28],
   paint: L => place(L, 'noticeBoard', 0, 0, { scale: 1.15 }),
   onChange: ({ after, state }) => { state.riddle = after.s === 'wrecked' ? 'lost' : after.s === 'intact' ? 'posted' : 'scorched' } }
];
const TAVERN = ENV.set({ host: 'taproom', objects: DESTRUCTIBLES, spreadRadius: 230, linked: ['riddle'] });

const taproom = {
 id: 'taproom', name: 'Taproom', floor: 'ground', area: [420, 120, 960, 840], revealed: true, seed: 21,
 shape: [[420, 120, 960, 840]],
 state: () => ({ env: TAVERN.initial(), riddle: 'posted' }),
 secrets: ['Storeroom behind the east wall'],
 paint(L) {
  // continuous planked floor, running under every wall, door, window and object that can be removed
  planks(L, box(378, 78, 1044, 924), { x: 378, y: 78, w: 1044, h: 924, tone: [[124, 86, 56], [114, 78, 50], [132, 92, 60]] });
  walls(L, [[[1380, 630], [1380, 960], [420, 960], [420, 820]]], { tone: ROOF_WALL });
  walls(L, [[[420, 740], [420, 588]]], { tone: ROOF_WALL });
  walls(L, [[[420, 492], [420, 340]]], { tone: ROOF_WALL });
  walls(L, [[[420, 260], [420, 120], [1380, 120], [1380, 450]]], { tone: ROOF_WALL });
  for (const wy of [300, 780]) place(L, 'window', 420, wy, { w: 80, rot: -TAU / 4 });
  paintAssetPart(L, 'swingDoor', 'jamb', 399, 540, { variant: 'braced oak', rot: TAU / 4 });
  /* L-shaped bar in the SE corner, on the 5-ft grid (walls' inner faces: east x=1380, south y=960):
     front arm x 1080-1320 in row y 780-840; side arm x 1080-1132 from y 780 to the south wall;
     staff entrance = the full square x 1320-1380, y 780-840; working aisle y 832-920 behind the bar;
     liquor stand + one small keg along the south wall (y 920-960).
     Bar stools: one per 5-ft square, centred, so each seats exactly one creature:
     four along the front (row y 720-780) and two along the side (column x 1020-1080). */
  place(L, 'tavernCounter', 1200, 872, { w: 240, d: 184, corner: true, rot: Math.PI });
  for (const [x, y] of BAR_STOOLS) place(L, 'barStool', x, y);
  place(L, 'liquorStand', 1222, 940, { w: 164, rot: Math.PI });
  place(L, 'smallAleKeg', 1342, 938);

  // Musician's performance stage in SW corner (clear of south window at y=780 and pillar at [600,720])
  const stageBox = box(428, 822, 162, 132, 4);
  dropShadow(L, stageBox, 10);
  planks(L, stageBox, { x: 428, y: 822, w: 162, h: 132, tone: [[148, 102, 64], [138, 94, 58], [156, 108, 68]] });
  ink(L, stageBox, 2.4, '#2a180c');
  place(L, 'rug', 506, 890, { w: 112, h: 84, color: [118, 42, 54], trim: '#d8a860' });
  place(L, 'chair', 474, 886, { rot: CHAIR_ROT.w }); // musician faces the room, back to the west wall
  place(L, 'stool', 540, 916);
  place(L, 'sideTable', 554, 854, { r: 17 });
  place(L, 'candles', 554, 852, { scale: .65 });
  // Acoustic lute resting on the musician's stage
  at(L, 514, 870, () => {
   const body = smooth([[-10, -8], [4, -10], [14, 0], [4, 10], [-10, 8], [-15, 0]]);
   dropShadow(L, body, 5);
   wood(L, body, -16, -11, 30, 22, [172, 116, 62], { top: 205, ink: 1.6, knots: 0 });
   fill(L, circle(-2, 0, 3.6), '#24140a', mat(120));
   ink(L, line([12, 0], [30, 0]), 3.2, '#4a2c18', mat(195));
   ink(L, line([-8, 0], [28, 0]), .9, '#e6d2a4aa', mat(210, 120));
  }, -.55);

  // Additional tavern seating with >= 60-unit (5-ft) walking routes between all tables, doorways and workspaces
  // NW round table + 4 chairs
  place(L, 'roundTable', 555, 290, { r: 44 });
  place(L, 'tankardCluster', 545, 282);
  place(L, 'cheeseWheel', 568, 298);
  for (const [x, y, r] of [[555, 228, 'n'], [555, 352, 's'], [493, 290, 'w'], [617, 290, 'e']]) place(L, 'chair', x, y, { rot: CHAIR_ROT[r] });

  // Center-North dining table + two plank benches
  place(L, 'longTable', 915, 285, { w: 146, h: 52 });
  place(L, 'foodPlatter', 882, 285);
  place(L, 'wineBottles', 950, 282);
  place(L, 'bench', 915, 240, { w: 112 });
  place(L, 'bench', 915, 330, { w: 112 });

  // Hearth fireside rug + cozy bench
  place(L, 'rug', 1178, 250, { w: 126, h: 68, color: [112, 48, 38], trim: '#d8a860' });
  place(L, 'bench', 1178, 286, { w: 108 });

  // East-Center round table + 3 chairs (leaves >100-unit clear corridor along east wall to secret door & bar entrance)
  place(L, 'roundTable', 1190, 495, { r: 42 });
  place(L, 'tankardCluster', 1184, 488);
  place(L, 'candles', 1202, 502, { scale: .6 });
  for (const [x, y, r] of [[1190, 436, 'n'], [1132, 495, 'w'], [1248, 495, 'e']]) place(L, 'chair', x, y, { rot: CHAIR_ROT[r] });

  // South-Center cozy table + 3 chairs (between stage, pillar and long table)
  place(L, 'roundTable', 745, 765, { r: 40 });
  place(L, 'tankardCluster', 742, 762);
  for (const [x, y, r] of [[688, 765, 'w'], [802, 765, 'e'], [745, 822, 's']]) place(L, 'chair', x, y, { rot: CHAIR_ROT[r] });

  // Seating around destructible Round table [760, 470] and destructible Long table [1000, 700]
  for (const [x, y, r] of [[690, 470, 'w'], [830, 470, 'e'], [760, 400, 'n'], [760, 540, 's']]) place(L, 'chair', x, y, { rot: CHAIR_ROT[r] });
  place(L, 'bench', 1000, 650, { w: 128 });
  place(L, 'bench', 1000, 750, { w: 128 });
  for (const [x, y, rot] of TORCHES) place(L, 'wallTorch', x, y, { rot });
 },
 assemblies: [HEARTH],
 sprites: TAVERN.sprites(),
 lazySprites: TAVERN.lazySprites(),
 layers: TAVERN.layers,
 enter() { TAVERN.enter() },
 reset() { TAVERN.reset() },
 doors: TAVERN.doors,
 hits: TAVERN.hits,
 animating: TAVERN.animating,
 update: TAVERN.update,
 environmentLights() {
  for (const [x, y] of TORCH_FLAMES) light(x, y, 74, 420, [1, .6, .28], 1.3 * .86 * torch);
  // Bidirectional window & doorway light spill: interior hearth + torches + indoor fires spill warm light outside at night
  const hearth = anim.hearthFire ?? (S.hearthOn === false ? 0 : 1);
  const indoorFires = ENV.query({ floor: 'ground' }).filter(q => q.burning && q.x > 400).length;
  const warmth = clamp(.35 + .65 * hearth + Math.min(.5, indoorFires * .25), .2, 1.4);
  const nightBoost = .22 + .78 * (1 - SKY.d);
  for (const wy of [300, 780]) light(316, wy, 36, 230, [1, .7, .42], 1.15 * warmth * nightBoost * .86 * torch);
  const dObj = ENV.object('door'), dOpen = dObj.state().s === 'wrecked' ? 1 : (anim.env?.door?.door ?? dObj.state().o);
  if (dOpen > .05) light(326, 540, 38, 300, [1, .7, .42], 1.35 * dOpen * warmth * nightBoost * .86 * torch);
  TAVERN.lights();
 },
 draw(t) { TAVERN.draw(t) },
 atmosphere(t, dt) {
  TORCH_FLAMES.forEach(([x, y, size], i) => flame(x, y, i * 3.1, t, dt, size));
  const hearth = anim.hearthFire ?? (S.hearthOn === false ? 0 : 1);
  const warmth = clamp(.35 + .65 * hearth, .2, 1.1);
  if (1 - SKY.d > .05) {
   for (const wy of [300, 780]) blob(346, wy, 72, '#ffb060', .16 * warmth * torch * (1 - SKY.d));
  }
  TAVERN.atmosphere(t, dt);
 },
 dmObjects: () => TAVERN.dmObjects(),
 dm() {
  return `<p>Storeroom behind the east wall. The riddle on the notice board is <b>${S.riddle}</b>.</p>`;
 },
 commands: { ...TAVERN.commands }
};

const yard = {
 id: 'yard', name: 'Yard', floor: 'ground', area: [0, 0, 378, 1080], revealed: true, seed: 22,
 // Continuous outdoor grounds wrapping all four sides of the tavern (+ outer half of front doorway) so concealed rooms never hide outdoor terrain
 shape: [[0, 0, 378, 1080], [378, 504, 21, 72], [378, 0, 1542, 78], [378, 1002, 1542, 78], [1722, 78, 198, 924]],
 state: () => ({}),
 paint(L) {
  // Outdoor props and vegetation around all four sides of the tavern (meadow & paths live on the floor layer)
  place(L, 'tavernSign', 340, 610, { rot: TAU / 4 });
  place(L, 'woodpile', 300, 940, {});
  // Quench barrel beside the outdoor farrier's anvil for clear tabletop readability
  place(L, 'waterButt', 94, 434, { r: 18 });
  place(L, 'stump', 92, 690, { r: 20, axe: true });
  place(L, 'waterButt', 1756, 320, { r: 22 });
  place(L, 'woodpile', 1776, 860, { w: 110, rot: TAU / 4 });
  for (const [x, y] of [[310, 140], [280, 420], [330, 720], [640, 42], [1480, 44], [1790, 210], [1810, 640], [880, 1044], [1540, 1042]]) {
   place(L, 'flowers', x, y, { n: 7, spread: 18 });
  }
  for (const [x, y, r] of [[110, 140, 26], [320, 48, 24], [860, 36, 24], [1795, 450, 28], [1820, 730, 26], [560, 1042, 24], [1260, 1044, 26]]) {
   place(L, 'fern', x, y, { r });
  }
  for (const [x, y, r] of [[96, 980, 30], [1830, 140, 32], [1845, 560, 30], [1820, 960, 32], [1050, 34, 26], [700, 1046, 26]]) {
   place(L, 'bush', x, y, { r });
  }
  for (const [x, y, r, kind] of [[42, 54, 105, 'pine'], [48, 1040, 110], [1895, 65, 115, 'pine'], [1900, 390, 100], [1895, 760, 110, 'pine'], [1885, 1045, 105]]) {
   place(L, 'tree', x, y, { r, kind, shadow: [r * .45, r * .16] });
  }
 }
};

const storeroom = {
 id: 'storeroom', name: 'Storeroom', floor: 'ground', area: [1422, 120, 258, 840], seed: 23,
 shape: [[1422, 120, 258, 840]],
 state: () => ({}),
 paint(L) {
  flagstones(L, box(1401, 78, 321, 924), { x: 1401, y: 78, w: 321, h: 924, tone: [[118, 110, 102], [110, 102, 96], [126, 116, 106]], cracks: .2 });
  walls(L, [[[1380, 120], [1680, 120], [1680, 960], [1380, 960]]], { tone: ROOF_WALL });
  // Repaint the shared east masonry wall after storeroom flagstones so it stays crisp and matches the undiscovered secret door seamlessly
  walls(L, [[[1380, 120], [1380, 450]]], { tone: ROOF_WALL });
  walls(L, [[[1380, 630], [1380, 960]]], { tone: ROOF_WALL });
  for (const [x, y] of [[1490, 220], [1570, 230]]) place(L, 'crate', x, y);
  place(L, 'largeBeerCask', 1605, 340, { rot: TAU / 4 });
  place(L, 'cradledKeg', 1605, 490, { rot: TAU / 4 });
  for (const [x, y] of [[1485, 810], [1545, 845], [1605, 825]]) place(L, 'sack', x, y);
  place(L, 'ceramicJars', 1615, 720);
 },
 dm: () => `<p>Concealed until it is revealed. Breaching the east wall reveals it, as opening a door would; undoing the breach conceals it again.</p>`
};

/* A second floor, so destruction, undo and temporary effects are tested across floor transitions */
const CELLAR = ENV.set({ host: 'cellar', objects: [
 { id: 'cask', name: 'Brandy cask', kind: 'furniture', asset: 'largeBeerCask', x: 960, y: 540, rot: TAU / 4, size: [96, 70],
   paint: L => place(L, 'largeBeerCask', 0, 0, {}) }
] });
const cellar = {
 ...CELLAR.room(),
 id: 'cellar', name: 'Cellar', floor: 'cellar', area: [640, 260, 640, 560], revealed: true, seed: 24,
 paint(L) {
  flagstones(L, box(600, 220, 720, 640), { x: 600, y: 220, w: 720, h: 640, tone: [[104, 98, 92], [98, 92, 86], [112, 104, 96]], cracks: .3 });
  walls(L, [[[640, 260], [1280, 260], [1280, 820], [640, 820], [640, 260]]], { tone: ROOF_WALL });
 }
};

Dungeon({
 id: 'destructible-tavern',
 stateVersion: 1,
 title: 'The Destructible Tavern',
 subtitle: 'Environmental destruction acceptance environment',
 floors: [{ id: 'ground', name: 'Tavern', level: 0, ambient: [.64, .59, .54], fog: true, occlusion: true,
  // Continuous outdoor grounds on all four sides; roofed tavern + storeroom footprint indoors with bidirectional west windows
  sky: { indoors: [[378, 78, 1344, 924]], windows: [[[408, 260], [408, 340]], [[408, 740], [408, 820]]] },
  paint(L) {
   meadow(L, box(0, 0, 1920, 1080), { x: 0, y: 0, w: 1920, h: 1080, tone: [[84, 104, 58], [74, 96, 52], [92, 112, 64]] });
   dirtPath(L, [[0, 560], [180, 548], [385, 540]], { w: 92 });
   dirtPath(L, [[1745, 0], [1768, 360], [1775, 720], [1760, 1080]], { w: 54, pebbles: 35 });
   // Soft building drop shadow grounding the tavern into the surrounding meadow
   L.a.save(); L.a.filter = `blur(${12 * Q}px)`; fill(L, box(378 + 20, 78 + 10, 1344, 924, 6), '#05070c88'); L.a.restore();
  } },
  { id: 'cellar', name: 'Cellar', level: -1, ambient: [.48, .44, .42], light: .75,
  paint(L) { fill(L, box(0, 0, 1920, 1080), '#1d1a17', mat(110)) } }],
 rooms: [taproom, yard, storeroom, cellar]
});
