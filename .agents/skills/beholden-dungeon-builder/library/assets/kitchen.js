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
 wood(L, box(32, 8, 8, 36, 2), 32, 8, 8, 36, [154, 112, 68], { top: 186, knots: 0, ink: 1.6 });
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
 const meat = smooth([[-16, -6], [0, -9], [16, -6], [18, 3], [14, 10], [-14, 10], [-18, 3]]);
 fill(L, meat, '#9c4a1e', mat(232, 95));
 ink(L, meat, 1.8);
 // copper kettle on hearth apron
 const kx = -54, ky = 44;
 dropShadow(L, circle(kx, ky, 12), 6);
 stone(L, circle(kx, ky, 12), kx - 12, ky - 12, 24, 24, [184, 112, 62], { top: 214, ink: 1.9, hatch: 1, shine: 215 });
 bronze(L, line([kx - 9, ky], [kx + 9, ky]), 2.8, 228);
};
reusableProp('cookingHearth', { n: 3, box: [216, 160], turn: 0 });

/* Cast-iron skillet, copper saucepan & lidded stewpot cluster */
PROPS.potsPans = (L, o = {}) => {
 // cast-iron frying skillet
 at(L, -10, -4, () => {
  dropShadow(L, circle(0, 0, 12), 6);
  iron(L, line([10, 0], [26, 0]), 4.2, 214);
  fill(L, circle(0, 0, 12), '#2c2c34', mat(208, 155));
  iron(L, circle(0, 0, 11), 2.5, 224);
  fill(L, circle(0, 0, 8.5), '#1e1c22', mat(188, 120));
  ink(L, circle(0, 0, 12), 1.8);
 }, -.4);
 // copper saucepan
 at(L, 12, 10, () => {
  dropShadow(L, circle(0, 0, 9.5), 5);
  bronze(L, line([-8, 0], [-20, 0]), 3.4, 218);
  stone(L, circle(0, 0, 9.5), -10, -10, 20, 20, [188, 114, 62], { top: 216, ink: 1.8, hatch: 1, shine: 210 });
  fill(L, circle(0, 0, 6.8), '#5a2e14', mat(192, 150));
 }, .7);
 // small iron stewpot with lid
 at(L, 8, -13, () => {
  dropShadow(L, circle(0, 0, 9), 5);
  fill(L, circle(0, 0, 9), '#3c3e48', mat(218, 165));
  ink(L, circle(0, 0, 9), 1.8);
  iron(L, line([-4, 0], [4, 0]), 2.8, 232);
 }, .2);
};
reusableProp('potsPans', { n: 4, box: 84, turn: TAU });

/* Wooden cutting board with butcher's knife & chopped vegetables */
PROPS.cuttingBoard = (L, o = {}) => {
 const b = slab(-18, -12, 36, 24, .8, 3);
 dropShadow(L, b, 5);
 wood(L, b, -18, -12, 36, 24, [168, 128, 78], { top: 204, knots: 0, ink: 1.8 });
 // knife score marks
 for (let i = 0; i < 6; i++) {
  ink(L, line([rr(-12, 8), rr(-8, 8)], [rr(-10, 10), rr(-8, 8)]), .7, '#5a3a1e66');
 }
 // chopped carrots & herbs
 for (let i = 0; i < 6; i++) {
  fill(L, circle(rr(-12, -2), rr(-6, 6), rr(1.8, 3)), '#e07a28', mat(212, 40));
 }
 for (let i = 0; i < 5; i++) {
  fill(L, circle(rr(-4, 6), rr(-7, 5), rr(1.6, 2.8)), '#5c9a46', mat(212, 30));
 }
 // steel cleaver / kitchen knife angled across board
 at(L, 8, 2, () => {
  const blade = poly([[-4, -10], [4, -10], [5, 2], [-3, 2]]);
  fill(L, blade, '#cad2de', mat(220, 235));
  ink(L, blade, 1.3);
  wood(L, box(-2, 2, 4.5, 10, 1), -2, 2, 4.5, 10, [86, 52, 34], { top: 224, knots: 0, ink: 1.2 });
 }, .45);
};
reusableProp('cuttingBoard', { n: 5, box: 72, turn: TAU });

/* Crusty hearth bread loaves on a linen cloth */
PROPS.breadLoaves = (L, o = {}) => {
 const cl = slab(-18, -14, 36, 28, 1.4, 3);
 dropShadow(L, cl, 4);
 cloth(L, cl, -18, -14, 36, 28, [204, 192, 166], 55);
 ink(L, cl, 1.4);
 // round boule loaf
 at(L, -6, -1, () => {
  dropShadow(L, circle(0, 0, 9.5), 4);
  stone(L, circle(0, 0, 9.5), -10, -10, 20, 20, [196, 138, 66], { top: 222, ink: 1.7, hatch: 1, shine: 24 });
  ink(L, line([-5, -3], [5, 3]), 1.4, '#f0d8a4');
  ink(L, line([-4, 4], [4, -4]), 1.4, '#f0d8a4');
 });
 // elongated crusty baton
 at(L, 9, 2, () => {
  const p = smooth([[-5, -10], [0, -12], [5, -10], [6, 0], [5, 10], [0, 12], [-5, 10], [-6, 0]]);
  dropShadow(L, p, 4);
  stone(L, p, -7, -12, 14, 24, [188, 128, 58], { top: 220, ink: 1.6, hatch: 1, shine: 24 });
  for (const y of [-5, 0, 5]) ink(L, line([-3, y - 1], [3, y + 1]), 1.3, '#f0d8a4');
 }, .2);
};
reusableProp('breadLoaves', { n: 4, box: 70, turn: TAU });

/* Waxed yellow cheese wheel with a cut wedge */
PROPS.cheeseWheel = (L, o = {}) => {
 const r = 13;
 // main wheel with wedge missing
 const p = new Path2D();
 p.moveTo(0, 0);
 p.arc(0, 0, r, .35, TAU - .35);
 p.closePath();
 dropShadow(L, p, 5);
 fill(L, p, '#e4b43e', mat(218, 65));
 ink(L, p, 2);
 // red wax rind along outer arc
 const rind = new Path2D();
 rind.arc(0, 0, r - 1.2, .35, TAU - .35);
 ink(L, rind, 2.8, '#b8382e', mat(222, 110));
 // separated wedge
 at(L, 7, 1, () => {
  const w = poly([[0, 0], [11, -3.5], [11, 3.5]]);
  dropShadow(L, w, 3);
  fill(L, w, '#f2ca58', mat(218, 65));
  ink(L, w, 1.5);
 }, .12);
};
reusableProp('cheeseWheel', { n: 4, box: 64, turn: TAU });

/* Wicker basket overflowing with apples, greens & root vegetables */
PROPS.produceBasket = (L, o = {}) => {
 const r = o.r || 19;
 dropShadow(L, circle(0, 0, r), 9);
 wood(L, circle(0, 0, r), -r, -r, r * 2, r * 2, [156, 118, 68], { top: 204, knots: 0, ink: 2.4 });
 // woven rim detail
 ink(L, circle(0, 0, r - 2.5), 3.4, '#c49252', mat(218, 25));
 ink(L, circle(0, 0, r - 5), 1.4, '#4a3016');
 // colourful fruit & veg piled inside
 const produce = [[188, 52, 44], [94, 146, 56], [216, 126, 38], [218, 184, 58], [148, 64, 116]];
 for (let i = 0; i < 12; i++) {
  const a = R() * TAU, d = R() * (r - 8), pr = rr(3.2, 5.4);
  const px = Math.cos(a) * d, py = Math.sin(a) * d;
  fill(L, circle(px, py, pr), rgb(pick(produce), rr(.85, 1.15)), mat(222, 90));
  ink(L, circle(px, py, pr), 1.2);
 }
};
reusableProp('produceBasket', { n: 5, box: 76, turn: TAU, sizeBy: ['r', 19, 19] });

/* Wooden board with salted ham hock or whole fish */
PROPS.meatFishPlatter = (L, o = {}) => {
 const b = slab(-20, -11, 40, 22, .8, 3);
 dropShadow(L, b, 6);
 wood(L, b, -20, -11, 40, 22, [138, 92, 54], { top: 202, knots: 0, ink: 2 });
 if (o.kind === 'fish' || (o.kind === undefined && R() < .5)) {
  // silver-blue whole fish with tail fin
  const body = smooth([[-15, 0], [-4, -7], [8, -4], [16, 0], [8, 4], [-4, 7]]);
  const tail = poly([[13, 0], [19, -6], [18, 6]]);
  fill(L, tail, '#7e96a6', mat(212, 140)); ink(L, tail, 1.3);
  fill(L, body, '#9cb4c4', mat(220, 175)); ink(L, body, 1.6);
  fill(L, circle(-10, -1.5, 1.5), '#141218');
  ink(L, line([-3, -4], [-3, 4]), 1.1, '#506472');
 } else {
  // cured ham shank
  const ham = smooth([[-13, -6], [-2, -8], [10, -4], [12, 3], [2, 8], [-12, 6]]);
  fill(L, ham, '#b85c4a', mat(222, 70));
  ink(L, ham, 1.7);
  fill(L, circle(-7, 0, 4.5), '#e4c8b0', mat(224, 40));
  fill(L, circle(-7, 0, 2), '#f2ead8', mat(226, 40));
 }
};
reusableProp('meatFishPlatter', { n: 5, box: 78, turn: TAU });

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
