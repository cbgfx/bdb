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

/* One coin lying at a slight tilt: thickness, struck face, rim and glint. k: how much light reaches it */
function hoardCoin(L, x, y, r, tone, k, top) {
 const sq = rr(.62, 1), a = R() * TAU, c = tone.map(v => v * k);
 at(L, x, y, () => {
  const e = new Path2D(), n = new Path2D(); e.ellipse(.5, .9, r, r * sq, 0, 0, TAU); n.ellipse(0, 0, r, r * sq, 0, 0, TAU);
  fill(L, e, rgb(c, .34), mat(top - 26, 120)); fill(L, n, rgb(c, 1), mat(top, 236));
  const g = L.a.createLinearGradient(-r * Math.cos(a - .8), -r * Math.sin(a + .8), r * Math.cos(a - .8), r * Math.sin(a + .8)); g.addColorStop(0, 'rgba(255,240,196,.5)'); g.addColorStop(.45, 'rgba(255,240,196,0)'); g.addColorStop(1, 'rgba(50,20,8,.26)'); fill(L, n, g);
  const f = new Path2D(); f.ellipse(0, 0, r * .68, r * sq * .68, 0, 0, TAU); ink(L, f, .45, rgb(c, .5)); if (r > 2.5) ink(L, line([-r * .22, 0], [r * .22, 0]), .6, rgb(c, .55));
  ink(L, n, .55, rgb(c, .24));
 }, a);
 if (R() < .16 * k) fill(L, circle(x - r * .35, y - r * .4, .55), '#fff8dc');
}
/* a cut stone seen from above: table, eight facets, each with its own light */
function hoardGem(L, x, y, r, c, n = 8) {
 const o = ngon(n, r, R()), q = o.map(v => [v[0] * .52, v[1] * .52]), p = poly(o.map(v => [v[0] + x, v[1] + y])); dropShadow(L, p, 3); fill(L, p, rgb(c, .6), mat(240, 250, 50));
 for (let i = 0; i < n; i++) { const k = (i + 1) % n, m = Math.atan2(o[i][1] + o[k][1], o[i][0] + o[k][0]), l = .62 + .62 * Math.max(0, Math.cos(m + 2.3)); fill(L, poly([o[i], o[k], q[k], q[i]].map(v => [v[0] + x, v[1] + y])), rgb(c.map(v => v + 30 * l), l)) }
 const tb = poly(q.map(v => [v[0] + x, v[1] + y])); fill(L, tb, rgb(c.map(v => v + 34), 1.05)); fill(L, poly([q[0], q[1], q[2]].map(v => [v[0] + x, v[1] + y])), 'rgba(255,255,255,.4)'); ink(L, p, .8, rgb(c, .16)); fill(L, circle(x - r * .4, y - r * .42, r * .15), '#ffffff');
}
/* Treasure hoard: coins heaped up a mound in overlapping courses and spilling at the foot, with a jewelled chalice, a circlet,
   cut gems, ingots and a string of pearls half buried (~68 units) */
PROPS.treasurePile = (L, o = {}) => {
 const r = o.r || 32, w1 = R() * TAU, w2 = R() * TAU, reach = a => 1 + .1 * Math.sin(a * 2 + w1) + .07 * Math.sin(a * 3 + w2), rim = k => smooth(ngon(22, 1, 0).map(([x, y]) => { const a = Math.atan2(y, x), q = r * k * reach(a) * rr(.97, 1.03); return [x * q, y * q * .9] }));
 const coin = (d, k, top, s = 1) => { const a = R() * TAU, q = d * r * reach(a), lit = k * (1 + .3 * Math.cos(a + 2.3) * d); hoardCoin(L, Math.cos(a) * q, Math.sin(a) * q * .9, rr(4.3, 5.4) * s, R() < .92 ? TONE.gold.map((v, i) => v * [1.12, rr(1.04, 1.14), rr(.6, .85)][i]) : R() < .7 ? TONE.silver : [176, 104, 62], lit, top) };
 for (let i = 0; i < 9; i++) coin(rr(1.06, 1.26), rr(.6, .8), 120);        // strays on the floor
 const foot = rim(.98); dropShadow(L, foot, 12); fill(L, foot, '#7c4e18', mat(130, 90));
 // courses from the foot up: each ring overlaps the one below and catches more light
 for (const [d0, d1, n, k, top] of [[.86, 1, 30, .96, 146], [.68, .86, 27, 1.1, 170], [.46, .68, 21, 1.22, 194], [.22, .46, 13, 1.32, 218], [0, .22, 5, 1.42, 240]]) {
  if (d0) { const q = rim(d1 * .96), g = L.a.createRadialGradient(0, 0, r * d0 * .7, 0, 0, r * d1 * 1.1); g.addColorStop(0, 'rgba(26,10,4,0)'); g.addColorStop(1, 'rgba(26,10,4,.5)'); fill(L, q, g) }
  for (let i = 0; i < n; i++) coin(rr(d0, d1), k * rr(.88, 1.12), top + rr(-8, 8));
 }
 // half-buried ingots
 for (let i = 0; i < 2; i++) { const a = w1 + i * 2.5 + .6; at(L, Math.cos(a) * r * .62, Math.sin(a) * r * .55, () => { const b = poly([[-6.5, -3], [6, -3.2], [6.6, 3], [-6, 3.2]]); dropShadow(L, b, 4); Finish.sheen(L, b, [-6.5, -3, 13, 6], TONE.gold, 226, { ink: .9 }); const t = poly([[-4.6, -1.5], [4.2, -1.6], [4.6, 1.4], [-4.2, 1.6]]); fill(L, t, rgb(TONE.gold, 1.22), mat(240, 236)); ink(L, t, .5, '#5a3410') }, R() * TAU) }
 // circlet with points and stones
 at(L, Math.cos(w1 + 4.3) * r * .4, Math.sin(w1 + 4.3) * r * .38, () => { const e = new Path2D(); e.ellipse(0, 0, 7.6, 6.2, 0, 0, TAU); L.a.save(); L.a.shadowColor = '#000c'; L.a.shadowBlur = 4 * Q; ink(L, e, 4.6, '#1c0c04', mat(210)); L.a.restore(); ink(L, e, 3, rgb(TONE.gold, .86), mat(244, 236)); L.a.save(); L.a.translate(-.4, -.5); ink(L, e, .8, '#fff0b8d0'); L.a.restore(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, x = Math.cos(a) * 8, y = Math.sin(a) * 6.6, p = poly([[x - Math.sin(a) * 1.7, y + Math.cos(a) * 1.7], [x + Math.cos(a) * 3.2, y + Math.sin(a) * 3.2], [x + Math.sin(a) * 1.7, y - Math.cos(a) * 1.7]]); fill(L, p, rgb(TONE.gold, 1.14), mat(250, 240)); ink(L, p, .5, '#4a280c'); fill(L, circle(x * .95, y * .95, .85), i % 2 ? '#d83a4a' : '#3a86d8') } }, R() * TAU);
 // chalice on its side: foot, knop, stem and a cup that shows its dark mouth
 at(L, Math.cos(w1 + 1.9) * r * .3, Math.sin(w1 + 1.9) * r * .28, () => { const body = smooth([[-13, -3.6], [-11, -4.2], [-9.6, -1.4], [-5, -1.2], [-3.6, -2.3], [-2, -1.4], [0, -4.4], [7.6, -5.6], [9.4, 0], [7.6, 5.6], [0, 4.4], [-2, 1.4], [-3.6, 2.3], [-5, 1.2], [-9.6, 1.4], [-11, 4.2], [-13, 3.6]]); dropShadow(L, body, 6); Finish.sheen(L, body, [-13, -6, 23, 12], TONE.gold.map((v, i) => v * [1.06, 1, .86][i]), 246, { ink: 1 }); const m = new Path2D(); m.ellipse(8.2, 0, 1.9, 5.1, 0, 0, TAU); fill(L, m, '#241006', mat(170, 60)); ink(L, m, .9, '#f2cf7e', mat(252, 240)); ink(L, line([2.4, -4.3], [2.4, 4.3]), .8, '#6a3c10'); for (const y of [-2.3, 0, 2.3]) fill(L, circle(4.6, y, .9), y ? '#3aa0d8' : '#d83248') }, rr(-.7, .7) + (R() < .5 ? Math.PI : 0), 1.3);
 // pearls lying across the coins
 const px = Math.cos(w1 + 3.1) * r * .6, py = Math.sin(w1 + 3.1) * r * .5; for (let i = 0; i < 15; i++) { const t = i / 14, x = px + (t - .5) * r * .66, y = py + Math.sin(t * 5 + w2) * r * .12; fill(L, circle(x + .4, y + .7, 1.35), 'rgba(20,8,4,.6)'); fill(L, circle(x, y, 1.25), '#d8d0c4', mat(244, 220)); fill(L, circle(x - .35, y - .4, .5), '#ffffff') }
 const cut = [[206, 34, 52], [36, 110, 206], [32, 156, 92], [140, 66, 196], [222, 146, 40]], s = R() * 5 | 0; for (let i = 0; i < 6; i++) { const a = w2 + i * 1.12 + rr(-.2, .2), d = r * rr(.34, .82); hoardGem(L, Math.cos(a) * d, Math.sin(a) * d * .9, i ? rr(3, 4.1) : 5.2, cut[(i + s) % 5], i % 3 ? 8 : 6) }
 const g = L.a.createRadialGradient(-r * .3, -r * .34, 1, 0, 0, r * 1.05); g.addColorStop(0, 'rgba(255,236,180,.2)'); g.addColorStop(.5, 'rgba(255,236,180,0)'); g.addColorStop(1, 'rgba(18,6,10,.22)'); fill(L, foot, g);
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
 const r = o.r || 26, k = r / 26, cols = [[84, 116, 50], [98, 130, 56], [74, 104, 52], [116, 142, 64]], lobes = [];
 // creepers feel their way out over the stone first
 for (let i = 0, n = 5, s = R() * TAU; i < n; i++) { const a = s + i / n * TAU + rr(-.55, .55), l = r * rr(.8, 1.15), b = a + rr(-.5, .5), p0 = [Math.cos(a) * r * .4, Math.sin(a) * r * .4], p1 = [Math.cos(b) * r * .72, Math.sin(b) * r * .72], p2 = [Math.cos(a) * l, Math.sin(a) * l], q = new Path2D(); q.moveTo(...p0); q.quadraticCurveTo(...p1, ...p2); ink(L, q, 2.8 * k, '#141e0ae0', mat(126)); ink(L, q, 1.4 * k, '#6e8c3e', mat(140, 10));
  for (let j = 2; j < 7; j++) { const u = j / 6.4, x = (1 - u) ** 2 * p0[0] + 2 * (1 - u) * u * p1[0] + u * u * p2[0], y = (1 - u) ** 2 * p0[1] + 2 * (1 - u) * u * p1[1] + u * u * p2[1], c = circle(x + rr(-1.6, 1.6) * k, y + rr(-1.6, 1.6) * k, rr(1.5, 2.7) * k * (1.2 - u * .4)); fill(L, c, rgb(pick(cols), rr(.85, 1.15)), mat(148, 10)); ink(L, c, 1, '#141e0ad0') } }
 const lean = R() * TAU;
 for (let i = 0; i < 26; i++) { const a = R() * TAU, d = Math.pow(R(), .7) * r * .8, q = [Math.cos(a) * d, Math.sin(a) * d * .72], x = q[0] * Math.cos(lean) - q[1] * Math.sin(lean), y = q[0] * Math.sin(lean) + q[1] * Math.cos(lean); lobes.push([x, y, rr(3.4, 8) * k * (1.15 - d / r * .55)]) }
 lobes.sort((p, q) => Math.hypot(p[0], p[1]) - Math.hypot(q[0], q[1]));
 // cushions, the outer ones low and dark, the inner ones heaped on top
 for (const [x, y, s] of lobes.reverse()) {
  const c = pick(cols), up = 1 - Math.hypot(x, y) / r * .34, n = 9, blob = f => { const v = []; for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, d = s * f * (i % 2 ? .9 : 1.06) * rr(.95, 1.05); v.push([x + Math.cos(a) * d - (1 - f) * s * .3, y + Math.sin(a) * d * .9 - (1 - f) * s * .36]) } return smooth(v) }, p = blob(1);
  dropShadow(L, p, 3); fill(L, p, rgb(c, .7 * up), mat(150 + 26 * up | 0, 10)); fill(L, blob(.74), rgb(c, .96 * up), mat(166 + 26 * up | 0, 10)); fill(L, blob(.4), rgb(c, 1.2 * up), mat(178 + 26 * up | 0, 12));
  for (let i = 0; i < s * 1.3; i++) { const a = R() * TAU, d = s * Math.sqrt(R()) * .84; fill(L, circle(x + Math.cos(a) * d, y + Math.sin(a) * d * .9, rr(.6, 1.2) * k), i % 3 ? rgb(c, 1.42 * up) : rgb(c, .42)) } ink(L, p, 1.3 * Math.max(.8, k), '#141e0af0');
 }
 // spore cups on thin red stalks
 for (let i = 0; i < 6; i++) { const [x, y, s] = pick(lobes), a = rr(-2.4, -.7), px = x + rr(-.5, .5) * s, py = y + rr(-.5, .5) * s, X = px + Math.cos(a) * 5 * k, Y = py + Math.sin(a) * 5 * k; ink(L, line([px, py], [X, Y]), 1.1 * k, '#a8502c', mat(206)); fill(L, circle(X, Y, 1.7 * k), '#e0b05c', mat(216, 30)); ink(L, circle(X, Y, 1.7 * k), .9, '#2a160c') }
};
reusableProp('mossPatch', { n: 6, box: 96, turn: TAU, sizeBy: ['r', 26, 26], shade: null });

/* Splintered broken wooden chair / crate planks & bent iron hinges (~64 units) */
PROPS.brokenFurniture = (L, o = {}) => {
 const c = o.color || pick(TONE.wood), edge = (x, y0, y1, s) => { const q = []; for (let i = 0; i <= 6; i++) q.push([x + s * (i % 2 ? rr(2.5, 6) : rr(-1, 1)), y0 + (y1 - y0) * i / 6]); return q };
 const stick = (l, w, k = 1) => { const p = poly([[-l / 2, -w / 2], ...edge(l / 2, -w / 2, w / 2, 1), [-l / 2, w / 2]]); dropShadow(L, p, 5); wood(L, p, -l / 2, -w / 2, l + 6, w, c.map(v => v * k), { top: 192, knots: 0, ink: 1.6 }) };
 // turned legs and rails thrown about, the split seat on top of them
 for (const [x, y, a, l] of [[-19, 9, .5, 31], [17, -14, 2.3, 28], [14, 16, -.35, 30], [-15, -17, 1.2, 26]]) at(L, x + rr(-3, 3), y + rr(-3, 3), () => { stick(l, 5.4, .9); for (const u of [-.3, -.2]) ink(L, line([l * u, -2.6], [l * u, 2.6]), 1.1, '#1c0f0ab0') }, a + rr(-.4, .4));
 for (const s of [-1, 1]) at(L, s * 9 + 1, s * 2 - 1, () => { const p = new Path2D(), e = edge(0, 14, -14, -s); p.arc(0, 0, 14.5, s > 0 ? -TAU / 4 : TAU / 4, s > 0 ? TAU / 4 : TAU * .75); e.forEach(v => p.lineTo(v[0], s > 0 ? v[1] : -v[1])); p.closePath(); dropShadow(L, p, 7); wood(L, p, -15, -15, 30, 30, c.map(v => v * 1.08), { top: 212, knots: .5, ink: 1.9 }); clipTo(L, p, () => ink(L, circle(0, 0, 11.6), 1, '#1c0f0a90')); fill(L, circle(s * 8, -7, 1.6), '#1a0e0a'); fill(L, circle(s * 8, 7, 1.6), '#1a0e0a') }, s * .22 + rr(-.15, .15));
 // splinters, and a nail pulled out
 for (let i = 0; i < 9; i++) { const a = R() * TAU, d = rr(17, 31); Inked.lens(L, Math.cos(a) * d, Math.sin(a) * d * .8, R() * TAU, rr(4, 9), 1.5, rgb(c, 1.35), INK, .8, 176) }
 at(L, 24, 3, () => Gear.nail(L, 8), R() * TAU);
};
reusableProp('brokenFurniture', { n: 5, box: 100, turn: TAU });

/* Dropped adventurer's pack, coiled hemp rope & dented lantern (~56 units) */
PROPS.abandonedGear = (L, o = {}) => {
 // a leather pack on its back: blanket roll strapped on top, flap, buckles and side pocket
 at(L, -11, -1, () => {
  const c = pick([[158, 104, 58], [124, 92, 62], [112, 104, 70]]);
  for (const s of [-1, 1]) { const p = new Path2D(); p.moveTo(s * 9, -9); p.bezierCurveTo(s * 21, -6, s * 20, 10, s * 10, 12); Inked.rod(L, p, 2.6, c.map(v => v * .7), 184) }
  const p = smooth([[-13, -10], [0, -12], [13, -10], [15, 4], [12, 15], [0, 16.6], [-12, 15], [-15, 4]]); Inked.body(L, p, c, 204, { d: 2, ink: 1.9, drop: 8 });
  const f = smooth([[-13.4, -11], [0, -13], [13.4, -11], [13.6, -1], [8, 5.4], [0, 7], [-8, 5.4], [-13.6, -1]]); Inked.body(L, f, c.map(v => v * 1.12), 214, { d: 1.5, ink: 1.5, drop: 4 }); ink(L, smooth([[-11, -9], [0, -10.6], [11, -9], [11.2, -1.4], [6.8, 3.6], [0, 5], [-6.8, 3.6], [-11.2, -1.4]]), .7, '#ffe6b480');
  for (const x of [-6, 6]) { Inked.rod(L, line([x, -2], [x, 11]), 2.4, c.map(v => v * .62), 218, { k: .8 }); const b = box(x - 2.4, 5.6, 4.8, 4, .8); ink(L, b, 2.6, INK); ink(L, b, 1.2, '#e8bc62', mat(230, 210)) }
  const r = box(-17, -20, 34, 10, 5); Inked.body(L, r, pick([[96, 116, 150], [150, 70, 60], [110, 128, 82]]), 220, { d: 2, ink: 1.8, drop: 5, shine: 8 }); for (const x of [-14.5, 14.5]) ink(L, line([x, -18], [x, -12]), 1, '#1a0e1280'); for (const x of [-7, 7]) Inked.rod(L, line([x, -20.6], [x, -9.6]), 2.2, c.map(v => v * .62), 230, { k: .7 });
 }, -.2);
 // coil of hemp, its end trailing
 at(L, 17, 11, () => {
  const p = new Path2D(); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU * 2, d = 2.6 + i / 90 * 8.8; i ? p.lineTo(Math.cos(a) * d, Math.sin(a) * d) : p.moveTo(d, 0) } p.quadraticCurveTo(-14, -8, -17, 4);
  dropShadow(L, circle(0, 0, 11), 6); ink(L, p, 4.1, INK, mat(186)); ink(L, p, 2.6, '#d6b272', mat(202, 12)); L.a.save(); L.a.setLineDash([1, 1.8]); ink(L, p, 2.4, '#8a642f90'); L.a.restore();
 });
 // iron lantern on its side ring, the glass still whole
 at(L, 15, -13, () => {
  Inked.rod(L, arcLine(0, -6, 4.4, Math.PI, TAU), 1.4, [150, 156, 172], 190, { k: .7, shine: 180 }); const b = poly(ngon(6, 8.2, 0)); Inked.body(L, b, [92, 98, 116], 212, { d: 1.4, shine: 180, ink: 1.7, drop: 5 }); const g = poly(ngon(6, 5.4, 0)); fill(L, g, '#e8c878', mat(206, 235)); for (let i = 0; i < 6; i++) ink(L, line([0, 0], ngon(6, 5.4, 0)[i]), .9, '#2a2630'); ink(L, g, 1); Inked.body(L, circle(0, 0, 2.2), [120, 126, 144], 230, { d: .5, shine: 190, ink: 1, drop: 0 });
 }, .4);
};
reusableProp('abandonedGear', { n: 4, box: 104, turn: TAU });
