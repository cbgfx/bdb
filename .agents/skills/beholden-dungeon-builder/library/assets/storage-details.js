/* ============================================================================
   STORAGE AND ENVIRONMENTAL DETAILS
   (prototypes/asset-bank/gemini/modules/storage-details.js)
   Complements canonical PROPS: crate, barrel, barrelSide, sack, chest, urn,
   rubble, cobweb, bones, papers. All props drawn around 0,0 at 60 units = 5 ft.
   ========================================================================== */

/* Round woven wicker storage basket, open or lidded (radius 20) */
PROPS.wovenBasket = (L, o = {}) => {
 const r = o.r || 20, lidded = o.lidded ?? (R() < .5);
 dropShadow(L, circle(0, 0, r), 10);
 wood(L, circle(0, 0, r), -r, -r, r * 2, r * 2, [162, 124, 72], { top: 196, knots: 0, ink: 2.4 });
 // woven concentric wicker texture
 for (const rr0 of [r * .82, r * .6, r * .36]) {
  ink(L, circle(0, 0, rr0), 1.4, '#6a4a2288', mat(204, 15));
 }
 for (let i = 0; i < 8; i++) {
  const a = i * TAU / 8;
  ink(L, line([Math.cos(a) * 4, Math.sin(a) * 4], [Math.cos(a) * (r - 2), Math.sin(a) * (r - 2)]), 1.1, '#5a3a1866');
 }
 if (!lidded) {
  fill(L, circle(0, 0, r * .72), '#261a10', mat(136));
  ink(L, circle(0, 0, r * .72), 1.8);
 } else {
  // woven handle loop on lid
  wood(L, box(-6, -2.5, 12, 5, 2), -6, -2.5, 12, 5, [132, 96, 52], { top: 218, knots: 0, ink: 1.4 });
 }
};
reusableProp('wovenBasket', { n: 5, box: 78, turn: TAU, sizeBy: ['r', 20, 20] });

/* Cluster of glazed terracotta & stoneware storage jars / amphorae (~48 units) */
PROPS.ceramicJars = (L, o = {}) => {
 const specs = [[-11, -6, 12.5, [156, 88, 56]], [10, -4, 10.5, [108, 120, 114]], [1, 11, 9, [138, 106, 72]]];
 for (const [x, y, r, c] of specs) {
  dropShadow(L, circle(x, y, r), 7);
  stone(L, circle(x, y, r), x - r, y - r, r * 2, r * 2, c, { top: 204, ink: 2, hatch: 2, shine: 120 });
  fill(L, circle(x, y, r * .46), '#181012', mat(110));
  ink(L, circle(x, y, r * .5), 2.4, rgb(c, 1.2), mat(216, 140));
 }
};
reusableProp('ceramicJars', { n: 5, box: 84, turn: TAU });

/* Scattered dusty glass bottles — upright & tipped on floor (~36 units) */
PROPS.bottleCluster = (L, o = {}) => {
 const cols = [[56, 104, 68], [136, 94, 48], [76, 108, 126], [116, 54, 58]];
 // one tipped bottle lying on its side
 at(L, -6, 6, () => {
  const p = smooth([[-10, -4], [4, -4.5], [10, -2], [12, 0], [10, 2], [4, 4.5], [-10, 4]]);
  dropShadow(L, p, 3);
  fill(L, p, rgb(pick(cols)), mat(174, 225));
  ink(L, p, 1.4);
  ink(L, line([-6, -2], [2, -2]), 1.1, '#ffffff99');
 }, rr(-.7, .7));
 // 3 upright dusty bottles
 for (const [x, y, r] of [[8, -6, 5], [-9, -7, 4.5], [10, 7, 4.8]]) {
  dropShadow(L, circle(x, y, r), 3);
  fill(L, circle(x, y, r), rgb(pick(cols)), mat(188, 220));
  ink(L, circle(x, y, r), 1.4);
  fill(L, circle(x, y, r * .35), '#a88454', mat(196));
 }
};
reusableProp('bottleCluster', { n: 6, box: 68, turn: TAU });

/* Loose scattered gold & silver coins (~44 units) */
PROPS.coinScatter = (L, o = {}) => {
 for (let i = 0; i < 16; i++) {
  const a = R() * TAU, d = Math.sqrt(R()) * 19, cr = rr(2, 3);
  const cx = Math.cos(a) * d, cy = Math.sin(a) * d;
  const col = R() < .72 ? TONE.gold : TONE.silver;
  fill(L, circle(cx, cy, cr), rgb(col, rr(.85, 1.15)), mat(162, 245, 18));
  ink(L, circle(cx, cy, cr), .9, '#2a1c0a');
 }
};
reusableProp('coinScatter', { n: 6, box: 72, turn: TAU, shade: null });

/* Rich treasure pile: mound of gold coins, gems, goblets & jeweled trinkets (~68 units) */
PROPS.treasurePile = (L, o = {}) => {
 const r = o.r || 32;
 const mound = smooth(ngon(12, r, R(), r * .88).map(p => [p[0] + rr(-4, 4), p[1] + rr(-4, 4)]));
 dropShadow(L, mound, 14);
 fill(L, mound, '#b48224', mat(196, 225, 22));
 ink(L, mound, 2.4);
 // layered coins across the mound
 for (let i = 0; i < 48; i++) {
  const a = R() * TAU, d = Math.sqrt(R()) * (r - 4), cr = rr(2.2, 3.6);
  const cx = Math.cos(a) * d, cy = Math.sin(a) * d;
  fill(L, circle(cx, cy, cr), rgb(R() < .82 ? TONE.gold : TONE.silver, rr(.85, 1.18)), mat(208 + (1 - d / r) * 28 | 0, 248, 25));
  ink(L, circle(cx, cy, cr), .8, '#3a240888');
 }
 // faceted rubies, sapphires & emeralds glinting on top
 const gems = ['#e83444', '#38a8f0', '#38d878', '#b854f8'];
 for (let i = 0; i < 6; i++) {
  const a = R() * TAU, d = rr(4, r * .65);
  const gx = Math.cos(a) * d, gy = Math.sin(a) * d;
  const gm = poly([[gx, gy - 4], [gx + 3.5, gy], [gx, gy + 4], [gx - 3.5, gy]]);
  fill(L, gm, pick(gems), mat(236, 255, 140));
  ink(L, gm, 1.1);
 }
 // gilded goblet lying on its side
 bronze(L, line([-12, -8], [-2, -4]), 4, 232);
 fill(L, circle(-14, -9, 5), rgb(TONE.gold, 1.1), mat(236, 245));
 ink(L, circle(-14, -9, 5), 1.3);
};
reusableProp('treasurePile', { n: 4, box: 108, turn: TAU, sizeBy: ['r', 32, 32] });

/* Dark crimson dried/fresh bloodstain splatter (~56 units) */
PROPS.bloodstain = (L, o = {}) => {
 const r = o.r || 24;
 const p = smooth(ngon(11, r, R(), r * rr(.65, .95)).map(q => [q[0] + rr(-r * .3, r * .3), q[1] + rr(-r * .3, r * .3)]));
 fill(L, p, 'rgba(116,16,20,.64)', mat(142, 145));
 fill(L, circle(rr(-5, 5), rr(-5, 5), r * .46), 'rgba(72,8,12,.58)', mat(142, 165));
 for (let i = 0; i < 8; i++) {
  const a = R() * TAU, d = r * rr(.9, 1.45), dr = rr(1.6, 4.8);
  fill(L, circle(Math.cos(a) * d, Math.sin(a) * d, dr), 'rgba(108,14,18,.58)', mat(142, 130));
 }
};
reusableProp('bloodstain', { n: 6, box: 104, turn: TAU, sizeBy: ['r', 24, 24], shade: null });

/* Muddy or dusty bootprints along a short trail (~80 x 30) */
PROPS.footprints = (L, o = {}) => {
 const c = o.color || 'rgba(54,42,32,.46)';
 const steps = [[-28, -5], [-10, 6], [10, -5], [28, 6]];
 for (const [x, y] of steps) {
  at(L, x, y, () => {
   // boot sole & heel
   fill(L, smooth([[-5, -3], [2, -3.5], [6, 0], [2, 3.5], [-5, 3]]), c, mat(141, 20));
   fill(L, box(-9, -2.5, 4, 5, 1), c, mat(141, 20));
  }, rr(-.12, .12));
 }
};
reusableProp('footprints', { n: 4, box: [104, 52], turn: 0, shade: null });

/* Deep weathered stone floor fissure with loose stone chips (~76 units) */
PROPS.floorCrack = (L, o = {}) => {
 crack(L, -26, rr(-6, 6), 54, rr(-.25, .25), 2.4);
 crack(L, -4, 0, 26, rr(.6, 1.4), 1.6);
 crack(L, 6, 0, 22, rr(-1.4, -.6), 1.5);
 // tiny loose stone chips along the crack
 for (let i = 0; i < 5; i++) {
  const cx = rr(-20, 22), cy = rr(-14, 14), cr = rr(2, 4);
  fill(L, circle(cx, cy, cr), rgb(pick(TONE.floor)), mat(156, 25));
  ink(L, circle(cx, cy, cr), 1);
 }
};
reusableProp('floorCrack', { n: 6, box: 108, turn: TAU, shade: null });

/* Damp creeping cellar moss & lichen floor patch (~60 units) */
PROPS.mossPatch = (L, o = {}) => {
 const r = o.r || 26, cols = [[66, 98, 52], [84, 114, 58], [52, 82, 46], [96, 122, 64]];
 for (let i = 0; i < 9; i++) {
  const a = R() * TAU, d = R() * r * .72, mr = rr(6, 13);
  const mx = Math.cos(a) * d, my = Math.sin(a) * d;
  const p = smooth(ngon(8, mr, R(), mr * rr(.7, 1)).map(q => [q[0] + mx, q[1] + my]));
  fill(L, p, rgb(pick(cols), rr(.82, 1.12)), mat(152 + i * 2, 18));
  ink(L, p, .9, '#1a281466');
 }
};
reusableProp('mossPatch', { n: 6, box: 96, turn: TAU, sizeBy: ['r', 26, 26], shade: null });

/* Splintered broken wooden chair / crate planks & bent iron hinges (~64 units) */
PROPS.brokenFurniture = (L, o = {}) => {
 const c = o.color || pick(TONE.wood);
 for (let i = 0; i < 5; i++) {
  at(L, rr(-14, 14), rr(-12, 12), () => {
   const l = rr(24, 38), w = rr(6, 9.5);
   const p = poly([[-l / 2, -w / 2], [l / 2, -w / 2], [l / 2 - 4, 0], [l / 2, w / 2], [-l / 2, w / 2]]);
   dropShadow(L, p, 5);
   wood(L, p, -l / 2, -w / 2, l, w, c, { top: 170 + i * 8, knots: 0, ink: 1.7 });
  }, R() * TAU);
 }
 // bent iron bracket
 iron(L, line([-8, 6], [4, 2], [12, 10]), 3, 198);
};
reusableProp('brokenFurniture', { n: 5, box: 100, turn: TAU });

/* Dropped adventurer's pack, coiled hemp rope & dented lantern (~56 units) */
PROPS.abandonedGear = (L, o = {}) => {
 // leather backpack
 at(L, -10, -4, () => {
  const p = smooth([[-12, -10], [0, -13], [12, -10], [14, 2], [10, 12], [-10, 12], [-14, 2]]);
  dropShadow(L, p, 8);
  cloth(L, p, -14, -14, 28, 28, [122, 82, 48], 80);
  ink(L, p, 2.2);
  ink(L, line([-10, -2], [10, -2]), 2, '#5a361a');
  fill(L, box(-3, -4, 6, 5, 1), rgb(TONE.bronze), mat(212, 200));
 }, -.25);
 // coiled hemp rope
 at(L, 14, 7, () => {
  dropShadow(L, circle(0, 0, 11), 6);
  for (const rr0 of [9.5, 6.2, 3]) {
   ink(L, circle(0, 0, rr0), 3.4, INK, mat(184));
   ink(L, circle(0, 0, rr0), 2.2, '#c8a66c', mat(198, 15));
  }
 });
 // dented dark iron lantern
 at(L, 11, -13, () => {
  const b = box(-5.5, -5.5, 11, 11, 2);
  dropShadow(L, b, 4);
  fill(L, b, '#4a4e5c', mat(202, 180));
  ink(L, b, 1.6);
 }, .4);
};
reusableProp('abandonedGear', { n: 4, box: 92, turn: TAU });
