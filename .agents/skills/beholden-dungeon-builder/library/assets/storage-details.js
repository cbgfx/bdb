/* ============================================================================
   STORAGE AND ENVIRONMENTAL DETAILS
   (library/assets/storage-details.js)
   Complements canonical PROPS: crate, barrel, barrelSide, sack, chest, urn,
   rubble, cobweb, bones, papers. All props drawn around 0,0 at 60 units = 5 ft.
   ========================================================================== */

/* Round woven wicker storage basket, open or lidded (radius 20) */
PROPS.wovenBasket = (L, o = {}) => {
 const r = o.r || 20, lidded = o.lidded ?? (R() < .5), c = [170, 128, 74];
 dropShadow(L, circle(0, 0, r), 10);
 fill(L, circle(0, 0, r), rgb(c, .42), mat(150));
 // wicker: each strand passes over one stake and under the next
 const weave = (r0, r1, step, n, top) => { let row = 0; for (let d = r1; d > r0; d -= step, row++) for (let i = 0; i < n; i++) { const a = (i + (row % 2) * .5) / n * TAU, q = arcLine(0, 0, d - step / 2, a + .03, a + TAU / n - .03); ink(L, q, step * .95, '#2a180cd0', mat(top - 40)); ink(L, q, step * .62, rgb(c, rr(.86, 1.18)), mat(top + (row % 2) * 8, 40)); ink(L, arcLine(0, 0, d - step * .3, a + .1, a + TAU / n - .12), step * .14, '#ffe9bd60') } };
 if (lidded) { weave(r * .16, r * .84, r * .17, 12, 206); fill(L, circle(0, 0, r * .17), rgb(c, .8), mat(214)); ink(L, circle(0, 0, r * .17), 1); const h = arcLine(0, 0, r * .3, .5, 2.64); ink(L, h, 4.4, INK, mat(200)); ink(L, h, 2.6, '#8a5a30', mat(240, 40)) }
 else { const g = L.a.createRadialGradient(r * .12, r * .16, 1, 0, 0, r * .74); g.addColorStop(0, '#4a3018'); g.addColorStop(1, '#120a06'); fill(L, circle(0, 0, r * .74), g, mat(92)); clipTo(L, circle(0, 0, r * .74), () => { for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; ink(L, line([Math.cos(a) * r * .74, Math.sin(a) * r * .74], [Math.cos(a) * r * .5, Math.sin(a) * r * .5]), 1.2, '#8a622e70') } if (R() < .5) for (let k = 0; k < 7; k++) { const x = rr(-r, r) * .4, y = rr(-r, r) * .4, s = r * rr(.13, .18), a = pick([[176, 48, 40], [148, 160, 60], [206, 140, 50]]); fill(L, circle(x, y, s), rgb(a), mat(140, 90)); fill(L, circle(x - s * .3, y - s * .35, s * .3), '#ffffff80'); ink(L, circle(x, y, s), 1) } }) }
 // braided rim
 for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, q = line([Math.cos(a) * r * .84, Math.sin(a) * r * .84], [Math.cos(a + .26) * r * .98, Math.sin(a + .26) * r * .98]); ink(L, q, r * .17, '#2a180c', mat(190)); ink(L, q, r * .1, rgb(c, rr(1, 1.25)), mat(226, 50)) }
 ink(L, circle(0, 0, r), 1.9); ink(L, circle(0, 0, r * .78), 1.2);
};
reusableProp('wovenBasket', { n: 5, box: 78, turn: TAU, sizeBy: ['r', 20, 20] });

/* Cluster of glazed terracotta & stoneware storage jars / amphorae (~48 units) */
PROPS.ceramicJars = (L, o = {}) => {
 const specs = [[-11, -6, 12.5, [164, 90, 56], [58, 92, 104]], [10.5, -5, 10.5, [112, 126, 120], [220, 208, 176]], [2, 12, 9, [150, 116, 76], [120, 48, 36]]], sealed = R() * 3 | 0;
 specs.forEach(([x, y, r, c, band], i) => {
  dropShadow(L, circle(x, y, r), 7);
  const t = R() * TAU; for (const s of [0, Math.PI]) { const q = arcLine(x + Math.cos(t + s) * r * .86, y + Math.sin(t + s) * r * .86, r * .26, 0, TAU); ink(L, q, 3.4, INK, mat(170)); ink(L, q, 1.8, rgb(c, 1.05), mat(200, 90)) }
  stone(L, circle(x, y, r), x - r, y - r, r * 2, r * 2, c, { top: 204, ink: 1.9, hatch: 1, shine: 130 });
  // painted band with a simple running pattern
  ink(L, circle(x, y, r * .76), r * .17, rgb(band, .95), mat(206, 150)); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; ink(L, line([x + Math.cos(a) * r * .69, y + Math.sin(a) * r * .69], [x + Math.cos(a + .26) * r * .83, y + Math.sin(a + .26) * r * .83]), .9, rgb(c, 1.35)) }
  ink(L, arcLine(x, y, r * .88, -2.8, -1.7), r * .09, '#fff2d89c');
  if (i === sealed) { const q = smooth(ngon(9, r * .56, R()).map(v => [x + v[0] * rr(.9, 1.1), y + v[1] * rr(.9, 1.1)])); cloth(L, q, x - r, y - r, r * 2, r * 2, [196, 178, 140], 20); ink(L, q, 1.3); ink(L, circle(x, y, r * .36), 1.4, '#7a5228', mat(232)); fill(L, circle(x, y, r * .13), '#7a5228') }
  else { fill(L, circle(x, y, r * .5), rgb(c, 1.2), mat(224, 150)); const g = L.a.createRadialGradient(x + r * .1, y + r * .14, 0, x, y, r * .38); g.addColorStop(0, '#2c1a14'); g.addColorStop(1, '#080508'); fill(L, circle(x, y, r * .37), g, mat(70)); ink(L, circle(x, y, r * .37), 1); ink(L, circle(x, y, r * .52), 1.2); ink(L, arcLine(x, y, r * .45, -2.9, -1.4), r * .07, '#fff2d8b0') }
 });
};
reusableProp('ceramicJars', { n: 5, box: 84, turn: TAU });

/* Scattered dusty glass bottles — upright & tipped on floor (~36 units) */
PROPS.bottleCluster = (L, o = {}) => {
 const cols = [[64, 122, 78], [150, 104, 52], [84, 122, 142], [130, 60, 64]], s = R() * 4 | 0;
 at(L, -5, 8, () => lyingBottle(L, 27, 4.4, cols[s], { full: rr(0, .5), cork: R() < .5 }), rr(-.6, .3));
 [[8, -7, 5.4], [-9, -7, 4.9], [-.5, -10.5, 4.2]].forEach(([x, y, r], i) => { vial(L, x, y, r, cols[(s + i + 1) % 4].map(v => v * .88), { stop: ['cork', 'none', 'wax'][(s + i) % 3] }); for (let k = 0; k < 7; k++) fill(L, circle(x + rr(-r, r) * .65, y + rr(-r, r) * .65, rr(.4, 1)), '#cbbd9c50') });
 // a snapped neck and its splinters
 at(L, 12, 5, () => { const p = poly([[-3, -2], [2, -1.6], [4, 0], [2, 1.6], [-3, 2], [-1.6, .6], [-3.4, -.4]]); dropShadow(L, p, 2); fill(L, p, rgb(cols[s], 1.05), mat(180, 235)); ink(L, line([-1, -.9], [2, -.7]), .7, '#ffffffc0'); ink(L, p, 1) }, R() * TAU);
 for (let i = 0; i < 5; i++) { const x = 11 + rr(-5, 5), y = 9 + rr(-4, 4), q = rr(.8, 1.8), p = poly([[x - q, y], [x, y - q], [x + q, y + q * .7]]); fill(L, p, rgb(cols[s], 1.5), mat(160, 250)); ink(L, p, .6) }
};
reusableProp('bottleCluster', { n: 6, box: 68, turn: TAU });

/* Loose scattered gold & silver coins (~44 units) */
PROPS.coinScatter = (L, o = {}) => {
 const coin = (x, y, r, t, tilt = 1) => at(L, x, y, () => {
  const e = (q, k = 1) => { const p = new Path2D(); p.ellipse(0, 0, q, q * tilt * k, 0, 0, TAU); return p };
  fill(L, at2(e(r), .7, 1), '#0a060c90'); fill(L, e(r), rgb(t, rr(.86, 1.06)), mat(168, 248, 18)); ink(L, e(r * .72), .55, rgb(t, .5)); ink(L, line([-r * .26, 0], [r * .26, 0]), .7, rgb(t, .5)); ink(L, line([0, -r * .3 * tilt], [0, r * .3 * tilt]), .7, rgb(t, .5));
  const h = new Path2D(); h.ellipse(0, 0, r * .84, r * .84 * tilt, 0, -2.9, -1.5); ink(L, h, .7, '#fff6d2e0'); ink(L, e(r), .95, '#2a1c0a');
 }, R() * TAU);
 const at2 = (p, x, y) => { const q = new Path2D(); q.addPath(p, new DOMMatrix([1, 0, 0, 1, x, y])); return q }, tone = () => { const k = R(); return k < .68 ? TONE.gold : k < .9 ? TONE.silver : TONE.bronze };
 for (let i = 0; i < 19; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 20; coin(Math.cos(a) * d, Math.sin(a) * d, rr(2.3, 3.2), tone(), R() < .22 ? rr(.35, .6) : 1) }
 // one small toppled stack
 const sx = rr(-7, 7), sy = rr(-5, 5), t = R() * TAU; for (let i = 0; i < 5; i++) coin(sx + Math.cos(t) * i * 1.9, sy + Math.sin(t) * i * 1.9, 3.2, TONE.gold);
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
 const r = o.r || 24, dir = R() * TAU;
 // one heavy pool with runs, darker where it dried first, thrown droplets mostly to one side
 const w1 = R() * TAU, w2 = R() * TAU, pts = ngon(22, r, R(), r * rr(.72, .9)).map((v, i) => { const a = i / 22 * TAU, k = .84 + Math.sin(a * 2 + w1) * .13 + Math.sin(a * 5 + w2) * .07 + rr(-.07, .07) + (R() < .1 ? .16 : 0); return [v[0] * k, v[1] * k] }), p = smooth(pts), q = smooth(pts.map(v => [v[0] * .78 + 1, v[1] * .78 + 1]));
 fill(L, p, 'rgba(58,6,10,.66)', mat(142, 90)); fill(L, q, 'rgba(118,12,18,.62)', mat(142, 200));
 const g = L.a.createRadialGradient(-r * .15, -r * .15, 1, 0, 0, r * .7); g.addColorStop(0, 'rgba(168,24,28,.5)'); g.addColorStop(1, 'rgba(120,10,16,0)'); fill(L, q, g);
 ink(L, p, 1.1, 'rgba(30,2,6,.7)'); clipTo(L, q, () => { for (let i = 0; i < 3; i++) { const a = rr(-2.9, -1.4), d = r * rr(.25, .55); ink(L, arcLine(0, 0, d, a, a + rr(.2, .45)), rr(.8, 1.5), 'rgba(255,190,180,.34)') } });
 for (let i = 0; i < 17; i++) { const a = dir + (R() + R() - 1) * (i < 11 ? .9 : Math.PI), d = r * rr(.95, 1.5), s = rr(.9, 3.6) * (1.6 - d / r * .55), b = smooth([[-s * 1.9, 0], [0, -s * .72], [s, 0], [0, s * .72]]); at(L, Math.cos(a) * d, Math.sin(a) * d, () => { fill(L, b, 'rgba(94,9,14,.68)', mat(142, 170)); ink(L, b, .6, 'rgba(30,2,6,.6)') }, a) }
};
reusableProp('bloodstain', { n: 6, box: 104, turn: TAU, sizeBy: ['r', 24, 24], shade: null });

/* Muddy or dusty bootprints along a short trail (~80 x 30) */
PROPS.footprints = (L, o = {}) => {
 const c = o.color || 'rgba(30,21,15,.72)';
 [[-32, -6], [-11, 6], [10, -6], [31, 6]].forEach(([x, y], i) => at(L, x, y + rr(-1, 1), () => {
  const m = i % 2 ? -1 : 1, sole = smooth([[-3.5, -3 * m], [1, -3.9 * m], [6.5, -3.4 * m], [9, -.6 * m], [7, 2.6 * m], [2, 3 * m], [-3.5, 2.2 * m]]), heel = smooth([[-10, -2.4], [-6.4, -2.8], [-5.4, 0], [-6.4, 2.8], [-10, 2.4], [-11, 0]]);
  for (const p of [sole, heel]) { fill(L, p, c, mat(134, 20)); L.a.save(); L.a.translate(.8, .9); ink(L, p, .7, 'rgba(255,232,200,.24)'); L.a.restore(); ink(L, p, .9, 'rgba(18,11,8,.45)') }
  clipTo(L, sole, () => { for (let k = -2; k < 9; k += 2.7) ink(L, line([k, -5], [k + 1, 5]), .9, 'rgba(255,232,200,.12)', mat(142)) });
  for (let k = 0; k < 3; k++) fill(L, circle(rr(-13, 12), rr(-6, 6), rr(.4, 1)), c);
 }, (i % 2 ? .1 : -.1) + rr(-.08, .08)));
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
 const r = o.r || 26, cols = [[66, 98, 48], [88, 120, 56], [54, 84, 46], [104, 130, 62]], lobes = [];
 for (let i = 0; i < 9; i++) { const a = R() * TAU, d = Math.sqrt(R()) * r * .62; lobes.push([Math.cos(a) * d, Math.sin(a) * d, rr(7, 12) * r / 26]) }
 // damp earth under it, then cushions built from tiny tufts, brightest on the lit side
 for (const [x, y, s] of lobes) { const g = L.a.createRadialGradient(x, y, s * .4, x, y, s * 1.35); g.addColorStop(0, '#141c0e90'); g.addColorStop(1, '#141c0e00'); fill(L, circle(x, y, s * 1.35), g) }
 for (const [x, y, s] of lobes) { const c = pick(cols), p = smooth(ngon(11, s, R(), s * rr(.8, 1)).map(v => [x + v[0] * rr(.86, 1.12), y + v[1] * rr(.86, 1.12)])); fill(L, p, rgb(c, .68), mat(152, 14)); ink(L, p, .8, '#121c0c90');
  for (let i = 0; i < s * 6; i++) { const a = R() * TAU, d = Math.sqrt(R()) * s, tx = x + Math.cos(a) * d, ty = y + Math.sin(a) * d, lit = 1 - (Math.cos(a) + Math.sin(a) * 1.2) * d / s * .3; ink(L, line([tx, ty], [tx + rr(-1.4, 1.4), ty - rr(.6, 2.2)]), rr(.7, 1.3), rgb(c, lit * rr(.85, 1.35)), i % 3 ? null : mat(150 + lit * 22 | 0, 18)) } }
 for (let i = 0; i < 9; i++) { const a = R() * TAU, d = r * rr(.4, 1.02); fill(L, circle(Math.cos(a) * d, Math.sin(a) * d, rr(.7, 2)), rgb(pick(cols), 1.1), mat(152, 14)) }
 for (let i = 0; i < 6; i++) { const [x, y, s] = pick(lobes), px = x + rr(-s, s) * .6, py = y + rr(-s, s) * .6; ink(L, line([px, py], [px + rr(-1, 1), py - 4]), .7, '#9a7a48'); fill(L, circle(px, py - 4.4, 1), '#c89a58', mat(190)) }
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
