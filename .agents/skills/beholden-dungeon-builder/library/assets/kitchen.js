/* ============================================================================
   KITCHENS AND FOOD  (library/assets/kitchen.js)
   Complements canonical PROPS: hearth (+ coals sprite), dresser.
   Includes separated ovenGlowSprite for animated/lit oven fireboxes.
   ========================================================================== */

/* Domed masonry baker's stone oven (wall at top, mouth opens down: 112 x 92).
   Pair with ovenGlowSprite() in sprites/draw() for an active glowing fire! */
PROPS.stoneOven = (L, o = {}) => {
 const r = 46;
 // projecting hearth apron stone at the front mouth
 const apron = slab(-32, 18, 64, 30, 1.2, 4);
 dropShadow(L, apron, 10);
 stone(L, apron, -32, 18, 64, 30, [136, 126, 118], { top: 162, ink: 2.2, hatch: 3 });
 // vaulted dome body built of radial brick/stone courses
 const dome = smooth([[-r, -r * .65], [0, -r], [r, -r * .65], [r * 1.02, 16], [r * .75, 28], [-r * .75, 28], [-r * 1.02, 16]]);
 dropShadow(L, dome, 18);
 stone(L, dome, -r, -r, r * 2, r + 30, [148, 120, 98], { top: 232, ink: 2.8, hatch: 6 });
 // radial height dome on material layer so lighting wraps naturally
 const gm = L.m.createRadialGradient(0, -8, 4, 0, -4, r);
 gm.addColorStop(0, mat(248, 30));
 gm.addColorStop(.7, mat(220, 20));
 gm.addColorStop(1, mat(178, 10));
 L.m.save(); L.m.clip(dome); L.m.fillStyle = gm; L.m.fill(dome); L.m.restore();
 // brick arch rings & flue chimney collar
 ringTiles(L, 0, -8, 16, 36, 12, { tone: [[154, 108, 84], [138, 96, 76], [164, 118, 92]], top: 238, hatch: 2 });
 fill(L, circle(0, -8, 14), '#161012', mat(120));
 iron(L, circle(0, -8, 15), 3.4, 244);
 // dark arched firebox opening at front
 const mouth = box(-18, 16, 36, 16, 5);
 fill(L, mouth, '#120a0a', mat(90));
 ink(L, mouth, 2.4);
 // wooden baker's peel leaning beside the apron
 wood(L, box(33.5, 22, 5, 28, 2), 33.5, 22, 5, 28, [154, 112, 68], { top: 186, knots: 0, ink: 1.6 });
 wood(L, slab(27, 2, 18, 22, .6, 5), 27, 2, 18, 22, [184, 138, 86], { top: 190, knots: 0, ink: 1.7 });
 at(L, 36, 12.5, () => Food.boule(L, 7));
};
reusableProp('stoneOven', { n: 3, box: [152, 144], turn: 0 });

/* Separated animated/glowing firebox coals sprite for PROPS.stoneOven */
function ovenGlowSprite() {
 return spriteLayer(44, 28, L => {
  const g = L.a.createRadialGradient(0, 0, 2, 0, 0, 18);
  g.addColorStop(0, '#fff2b0');
  g.addColorStop(.5, '#ff8624');
  g.addColorStop(1, '#681a0600');
  fill(L, circle(0, 0, 18), g, mat(150, 0, 255));
  for (let i = 0; i < 12; i++) {
   fill(L, circle(rr(-12, 12), rr(-5, 5), rr(1.8, 3.6)), pick(['#ffae38', '#ff6418', '#fff0a0']), mat(160, 0, 255));
  }
 }, 51);
}

/* Wide kitchen cooking hearth with iron grate & roasting spit (164 x 72, wall at top).
   Pair with canonical coals() sprite + flame() in atmosphere() for active fire. */
PROPS.cookingHearth = (L, o = {}) => {
 PROPS.hearth(L, { w: 164, d: 72, pot: false });
 // heavy iron cooking grate bars across the firebox
 for (let x = -40; x <= 40; x += 13) {
  iron(L, line([x, -22], [x, 22]), 2.6, 206);
 }
 // iron spit rod with roasting joint
 iron(L, line([-52, 2], [52, 2]), 3.5, 222);
 at(L, 0, 2, () => Food.fowl(L, 36));
 // copper kettle on hearth apron
 at(L, -54, 44, () => {
  Inked.rod(L, line([9, 0], [16, -3]), 4, [196, 112, 56], 214, { shine: 200 });
  Inked.body(L, circle(0, 0, 11.5), [214, 124, 64], 218, { d: 1.8, shine: 215, ink: 1.8, drop: 6 });
  ink(L, circle(0, 0, 6.6), 1.1, '#6a2c12'); Inked.body(L, circle(0, 0, 2), [238, 176, 92], 236, { d: .5, ink: 1.1, shine: 200 });
  Inked.rod(L, line([0, -10.4], [0, 10.4]), 2, [84, 84, 98], 242, { shine: 180 });
 }, -.35);
};
reusableProp('cookingHearth', { n: 3, box: [216, 160], turn: 0 });

/* Cast-iron skillet, copper saucepan & lidded stewpot cluster */
PROPS.potsPans = (L, o = {}) => {
 // cast-iron skillet with eggs frying
 at(L, -11, -5, () => {
  Inked.rod(L, line([11, 0], [27, 0]), 3.4, [74, 78, 92], 208, { shine: 150 }); fill(L, circle(25.6, 0, 1), '#100c10');
  Inked.body(L, circle(0, 0, 12.4), [78, 82, 96], 214, { d: 1.6, shine: 150, ink: 1.8, drop: 6 });
  fill(L, circle(0, 0, 9.8), '#25232b', mat(176, 130)); ink(L, circle(0, 0, 9.8), 1.2);
  for (const [x, y] of [[-3.6, -2], [3.4, 2.6]]) { const p = smooth(ngon(9, 4.7, R()).map(v => [x + v[0] * rr(.85, 1.15), y + v[1] * rr(.85, 1.15)])); fill(L, p, '#fdf6e4', mat(188, 60)); ink(L, p, .9, '#8a5a34'); at(L, x, y, () => Inked.body(L, circle(0, 0, 1.9), [248, 176, 44], 204, { d: .5, ink: .8, drop: 0, shine: 160 })) }
 }, -.5);
 // copper saucepan of stew
 at(L, 11, 11, () => {
  Inked.rod(L, line([-9, 0], [-23, 0]), 2.6, [150, 96, 50], 214, { shine: 160 });
  Inked.body(L, circle(0, 0, 9.8), [212, 122, 62], 222, { d: 1.4, shine: 210, ink: 1.7, drop: 5 });
  at(L, 0, 0, () => Food.bowl(L, 9.6, 'stew', { color: [226, 140, 78], spoon: false }), 0, .92);
 }, 3.75);
 // small lidded stewpot, two lugs
 at(L, 11, -13, () => {
  for (const s of [-1, 1]) Inked.rod(L, line([s * 8, 0], [s * 11.4, 0]), 3.4, [70, 74, 88], 204);
  Inked.body(L, circle(0, 0, 9), [92, 98, 114], 220, { d: 1.4, shine: 165, ink: 1.8, drop: 5 }); ink(L, circle(0, 0, 6.8), 1, '#23222cc0');
  Inked.body(L, circle(0, 0, 2.3), [196, 140, 72], 240, { d: .6, shine: 200, ink: 1.2, drop: 3 });
 }, .3);
};
reusableProp('potsPans', { n: 4, box: 84, turn: TAU });

/* Wooden cutting board with butcher's knife & chopped vegetables */
PROPS.cuttingBoard = (L, o = {}) => {
 Food.board(L, 37, 25, [188, 134, 80], { grip: true });
 for (let i = 0; i < 6; i++) { const x = rr(-13, 9), y = rr(-8, 8); ink(L, line([x, y], [x + rr(4, 8), y + rr(-2, 2)]), .7, '#5a3a1e80') }
 // a carrot half sliced, a cut onion and chopped herbs
 at(L, -11.5, -5.5, () => Food.carrot(L, 15, true, 2.3), .1);
 for (let i = 0; i < 5; i++) at(L, .4 + i * 3, -5.2 + rr(-1.2, 1.2), () => { Food.slicedRound(L, 2.1, [250, 168, 74], [228, 118, 38]); fill(L, circle(0, 0, .6), '#d8842c') });
 at(L, -12.5, 5.2, () => { Food.slicedRound(L, 4.6, [246, 234, 214], [170, 70, 100]); for (const k of [.55, .36, .18]) ink(L, circle(0, 0, 4.6 * k), .7, '#b8779a') });
 for (let i = 0; i < 12; i++) at(L, rr(-6, 0), rr(3, 9), () => Inked.lens(L, 0, 0, R() * 3, 2.4, .9, pick(['#7fae48', '#5d9138', '#9cc25e']), '#26401a', .5));
 at(L, 9, 5, () => Food.cleaver(L, 23), -.42);
};
reusableProp('cuttingBoard', { n: 5, box: 72, turn: TAU });

/* Crusty hearth bread loaves on a linen cloth */
PROPS.breadLoaves = (L, o = {}) => {
 Food.linen(L, 40, 31, [234, 222, 194], pick([[178, 60, 52], [70, 104, 148], [98, 128, 70]]));
 const t = (o.look ?? R() * 3 | 0) % 3;
 if (t === 0) { at(L, -8, -4, () => Food.boule(L, 10)); at(L, 9, 1, () => Food.baton(L, 27, 9), 1.35); at(L, -6, 10.5, () => Food.bun(L, 4.4)) }
 else if (t === 1) { at(L, -2, -8, () => Food.baton(L, 30, 8.6), -.12); at(L, 0, 2, () => Food.baton(L, 30, 8.6), .06); at(L, -9, 11, () => Food.bun(L, 4.4)); at(L, 5, 11, () => Food.bun(L, 4.6)) }
 else { at(L, -7, -2, () => Food.boule(L, 11)); for (const [x, y, a] of [[7, -8, .3], [10, -.5, .5], [8.5, 8, .2]]) at(L, x, y, () => Food.slice(L, 11), a) }
};
reusableProp('breadLoaves', { n: 4, box: 70, turn: TAU, make: (L, o, i) => PROPS.breadLoaves(L, { ...o, look: i }) });

/* Waxed yellow cheese wheel with a cut wedge */
PROPS.cheeseWheel = (L, o = {}) => {
 Food.board(L, 37, 37, [160, 106, 60], { round: true });
 const t = (o.look ?? R() * 3 | 0) % 3;
 at(L, -3, -2, () => Food.cheese(L, 12.5, { kind: t }));
 if (t === 1) at(L, -2, 13.4, () => Food.knife(L, 21, .9), .16); else at(L, 1, 12.6, () => Food.grapes(L, 13), .3);
};
reusableProp('cheeseWheel', { n: 4, box: 64, turn: TAU, make: (L, o, i) => PROPS.cheeseWheel(L, { ...o, look: i }) });

/* Wicker basket overflowing with apples, greens & root vegetables */
PROPS.produceBasket = (L, o = {}) => {
 const r = o.r || 19;
 Food.basket(L, r);
 Food.heap(L, r * .86, [
  ['cabbage', 'apple', 'carrot', 'onion', 'turnip', 'apple', 'potato', 'carrot', 'onion', 'apple'],
  ['apple', 'pear', 'apple', 'plum', 'pear', 'lemon', 'apple', 'grapes', 'apple', 'plum'],
  ['potato', 'carrot', 'onion', 'potato', 'mushroom', 'carrot', 'turnip', 'cabbage', 'onion', 'potato']][(o.look ?? R() * 3 | 0) % 3]);
};
reusableProp('produceBasket', { n: 5, box: 76, turn: TAU, sizeBy: ['r', 19, 19], make: (L, o, i) => PROPS.produceBasket(L, { ...o, look: i, r: 19 }) });

/* Wooden board with salted ham hock or whole fish */
PROPS.meatFishPlatter = (L, o = {}) => {
 const kind = o.kind && o.kind !== 'auto' ? o.kind : ['fish', 'fowl', 'ham', 'sausages'][(o.look ?? R() * 4 | 0) % 4];
 Food.board(L, 44, 25, [156, 102, 58]);
 if (kind === 'fish') {
  at(L, 1, -1, () => Food.fish(L, 36), -.08);
  for (const [x, y] of [[-6, 8], [0, 8.8]]) at(L, x, y, () => Food.lemon(L, 3.2), R());
  at(L, 12, 7.6, () => Food.sprig(L, 4.4));
 } else if (kind === 'fowl') {
  for (const [x, y, a] of [[-16, -6, 2.6], [-15, 6, 3.4], [15, -8, -.5], [13, 8.6, .7]]) at(L, x, y, () => Food.sprig(L, 5), a);
  at(L, -1, 0, () => Food.fowl(L, 30));
 } else if (kind === 'sausages') {
  at(L, -5, 0, () => Food.sausages(L, 3, 20)); at(L, 14, -4, () => Food.onion(L, 5)); at(L, 15, 6, () => Food.sprig(L, 4.4));
 } else {
  at(L, 3, -1, () => Food.ham(L, 32), .08);
  for (const [x, y] of [[-16, -3], [-15.4, 3.4]]) at(L, x, y, () => Food.hamSlice(L, 4.6), R());
  at(L, 9, 9, () => Food.sprig(L, 4));
 }
};
reusableProp('meatFishPlatter', { n: 5, box: 78, turn: TAU, make: (L, o, i) => PROPS.meatFishPlatter(L, { ...o, look: i }) });

/* Cluster of ceramic spice crocks, salt cellar & olive oil cruets */
PROPS.spiceJars = (L, o = {}) => {
 const jars = [[-10, -6, 5.6, [168, 96, 56], [186, 62, 34]], [2, -8, 5, [118, 134, 108], [212, 168, 50]], [11.5, -2, 4.8, [196, 154, 74], [70, 96, 48]], [-5.5, 6, 5.2, [134, 92, 118], [236, 230, 214]], [6, 7.5, 5, [86, 126, 132], [82, 48, 30]]];
 const lid = R() * 5 | 0;
 jars.forEach(([x, y, r, c, spice], i) => {
  dropShadow(L, circle(x, y, r), 4);
  fill(L, circle(x, y, r), rgb(c, .82), mat(204, 170)); ink(L, circle(x, y, r * .86), r * .24, rgb(c, 1.25), mat(230, 190)); ink(L, arcLine(x, y, r * .86, -2.9, -1.5), r * .13, '#fff4dcb0'); ink(L, circle(x, y, r), 1.5);
  if (i === lid) { wood(L, circle(x, y, r * .74), x - r, y - r, r * 2, r * 2, [150, 106, 64], { top: 236, knots: 0, ink: 1.1 }); fill(L, circle(x, y, r * .22), rgb(c), mat(250, 180)); ink(L, circle(x, y, r * .22), .8); return }
  fill(L, circle(x, y, r * .7), rgb(spice, .6), mat(150)); fill(L, smooth(ngon(7, r * .56, R(), r * .5).map(v => [x + v[0], y + v[1] - .2])), rgb(spice), mat(186, 10));
  for (let k = 0; k < 9; k++) fill(L, circle(x + rr(-r, r) * .42, y + rr(-r, r) * .42, rr(.3, .7)), R() < .5 ? rgb(spice, 1.4) : rgb(spice, .55)); ink(L, circle(x, y, r * .7), 1);
 });
 // a little horn spoon and the pinch it dropped
 at(L, 0, 1, () => { ink(L, line([1, 0], [9, 0]), 2.4, INK, mat(200)); ink(L, line([1, 0], [9, 0]), 1.2, '#d8bc88', mat(222)); fill(L, circle(-.6, 0, 2.3), '#d8bc88', mat(214, 80)); ink(L, circle(-.6, 0, 2.3), .9); fill(L, circle(-.6, 0, 1.2), rgb(jars[(lid + 1) % 5][4])) }, rr(-.2, .5));
};
reusableProp('spiceJars', { n: 5, box: 60, turn: TAU });

registerAssetPart("stoneOven","ovenGlowSprite", o => () => ovenGlowSprite());
