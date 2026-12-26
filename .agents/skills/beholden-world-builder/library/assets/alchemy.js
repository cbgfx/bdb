/* ============================================================================
   ALCHEMY AND LABORATORIES  (library/assets/alchemy.js)
   Includes generalized Alchemist's Workshop generators (alchemistBench,
   apothecaryShelf, cauldronBase + cauldronRimSprite + brewDiscSprite,
   reagentSpill) plus modular laboratory apparatus.
   ========================================================================== */

/* Standalone copper alembic still, condenser coil & glowing receiving flask (~64 x 42) */
PROPS.alembicStill = (L, o = {}) => {
 const gc = o.liquid || '#3ae07c';
 // copper boiler pot
 dropShadow(L, circle(-18, -2, 16), 8);
 stone(L, circle(-18, -2, 16), -34, -18, 32, 32, [186, 114, 62], { top: 218, ink: 2.2, hatch: 2, shine: 210 });
 bronze(L, circle(-18, -2, 10.5), 2.8, 232);
 fill(L, circle(-18, -2, 6), '#5c2c16', mat(200, 180));
 // coiled copper condenser tube
 bronze(L, line([-8, -2], [6, -13], [14, 2], [22, 8]), 3.8, 230);
 // glass receiving flask with glowing distillate
 dropShadow(L, circle(24, 10, 10), 6);
 fill(L, circle(24, 10, 10), gc, mat(214, 240, o.glow ?? 175));
 ink(L, circle(24, 10, 10), 1.8);
 ink(L, line([18, 5], [22, 2]), 1.8, '#ffffffcc');
 fill(L, circle(24, 10, 3.6), '#d8ffea', mat(224, 240, o.glow ?? 200));
 ink(L, circle(24, 10, 3.6), 1);
};
reusableProp('alembicStill', { n: 4, box: [104, 80], turn: TAU });

/* Stone mortar & pestle with crushed herbs/reagent (~30 units) */
PROPS.mortarPestle = (L, o = {}) => {
 const r = 12;
 dropShadow(L, circle(0, 0, r), 6);
 stone(L, circle(0, 0, r), -r, -r, r * 2, r * 2, [136, 130, 126], { top: 214, ink: 1.9, hatch: 2, shine: 50 });
 fill(L, circle(0, 0, 7.5), o.herb || '#425e36', mat(192, 20));
 ink(L, circle(0, 0, 7.5), 1.2);
 const pe = line([-3, 2], [11, -9]);
 ink(L, pe, 6.4, INK, mat(210));
 ink(L, pe, 3.8, '#c8c0b4', mat(228, 60));
};
reusableProp('mortarPestle', { n: 4, box: 60, turn: TAU });

/* Precision brass apothecary balance scale (~36 x 22) */
PROPS.brassScale = (L, o = {}) => {
 // turned wooden foot under the pivot
 const foot = box(-4.5, -8, 9, 16, 3); dropShadow(L, foot, 6); wood(L, foot, -4.5, -8, 9, 16, [104, 64, 38], { top: 176, knots: 0, ink: 1.6 });
 for (const s of [-1, 1]) {
  const x = s * 14;
  dropShadow(L, circle(x, 0, 8), 6);
  const g = L.a.createRadialGradient(x + 2, 2.4, 1, x, 0, 8); g.addColorStop(0, rgb(TONE.gold, 1.2)); g.addColorStop(.7, rgb(TONE.gold, .72)); g.addColorStop(1, rgb(TONE.gold, .5));
  fill(L, circle(x, 0, 8), g, mat(170, 225)); ink(L, circle(x, 0, 7.2), 1.3, rgb(TONE.gold, 1.25), mat(226, 235)); ink(L, arcLine(x, 0, 7.2, -2.8, -1.5), 1, '#fff3c8'); ink(L, circle(x, 0, 8), 1.5);
  if (s < 0) { const h = smooth(ngon(8, 3.9, R(), 3.4).map(v => [x + v[0], v[1] + .5])); fill(L, h, rgb(o.powder || [90, 150, 96]), mat(206, 20)); ink(L, h, .9); for (let i = 0; i < 9; i++) fill(L, circle(x + rr(-3, 3), rr(-2.4, 3), .5), '#ffffff70') }
  else for (const [dx, dy, r] of [[-2, -1.8, 2.5], [2.5, .2, 2], [-1.4, 3, 1.6]]) { fill(L, circle(x + dx, dy, r), rgb(TONE.bronze, 1.1), mat(228, 225)); ink(L, circle(x + dx, dy, r), .9); fill(L, circle(x + dx, dy, r * .35), '#3a2210') }
  for (const a of [0, TAU / 3, TAU * 2 / 3]) ink(L, line([x, 0], [x + Math.cos(a + (s < 0 ? 0 : Math.PI)) * 7, Math.sin(a) * 7]), .7, '#2a1a0cb0');
 }
 bronze(L, line([-14, 0], [-7, -1.4], [7, -1.4], [14, 0]), 1.3, 246);
 fill(L, circle(0, -1.4, 3.6), rgb(TONE.bronze, 1.12), mat(248, 225)); ink(L, circle(0, -1.4, 3.6), 1.3); fill(L, circle(-1, -2.4, 1), '#fff0c4');
 bronze(L, line([0, -3], [rr(-1.2, 1.2), -7.5]), .8, 250);
};
reusableProp('brassScale', { n: 3, box: 64, turn: TAU });

/* Cluster of stoppered coloured glass potion bottles & flasks (~40 units) */
PROPS.potionCluster = (L, o = {}) => {
 const palette = [[54, 196, 114], [164, 72, 226], [232, 142, 42], [58, 174, 228], [204, 54, 64]], start = R() * 5 | 0;
 const spots = [[-10, -7, 6.6], [4, -10, 5.2], [12, 1, 6.8], [-5, 7, 5.6]];
 at(L, 7, 13, () => lyingBottle(L, 19, 3.6, palette[(start + 4) % 5], { label: false, full: .5 }), rr(-.45, .2));
 spots.forEach(([x, y, r], i) => {
  if (i && R() < .12) return;
  vial(L, x, y, r, palette[(start + i) % 5], { stop: pick(['cork', 'cork', 'wax', 'glass']), glow: R() < .5 ? 150 : 40 });
 });
 // one tall square phial among the round ones
 at(L, 1, -1, () => { const c = palette[(start + 3) % 5], p = box(-4, -4, 8, 8, 1.6); dropShadow(L, p, 3); fill(L, p, rgb(c, .9), mat(210, 235, 60)); ink(L, line([-2.6, 1.8], [-2.6, -2.6], [1.4, -2.6]), 1, '#ffffffb8'); ink(L, p, 1.3); fill(L, circle(0, 0, 2), '#b2865a', mat(236)); ink(L, circle(0, 0, 2), .9) }, rr(.2, 1.2));
};
reusableProp('potionCluster', { n: 6, box: 68, turn: TAU });

/* Large stoppered glass specimen / reagent jar (~26 units) */
PROPS.reagentJar = (L, o = {}) => {
 const r = o.r || 12.5, c = o.color || pick([[66, 178, 146], [148, 86, 196], [204, 146, 56], [88, 152, 206]]), glow = o.glow ?? 110;
 dropShadow(L, circle(0, 0, r), 7);
 // thick glass wall, then the liquid, deepest at the edge
 fill(L, circle(0, 0, r), '#c9dde2', mat(206, 240, glow * .3 | 0));
 const g = L.a.createRadialGradient(r * .25, r * .3, 1, 0, 0, r * .84);
 g.addColorStop(0, rgb(c, 1.45)); g.addColorStop(.6, rgb(c, 1.02)); g.addColorStop(1, rgb(c, .5));
 fill(L, circle(0, 0, r * .84), g, mat(188, 235, glow)); ink(L, circle(0, 0, r * .84), 1.1, '#0a060caa');
 // what is kept in it: a curled creature, an eye, or a knotted root
 const dark = rgb(c, .26), pale = '#efe6cc';
 clipTo(L, circle(0, 0, r * .8), () => {
  const kind = R() * 3 | 0;
  if (kind === 0) {
   const p = new Path2D(); for (let i = 0; i <= 26; i++) { const a = i * .24, d = r * (.1 + i * .021); p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d) }
   ink(L, p, r * .24, dark, mat(206, 90)); ink(L, p, r * .12, pale, mat(214, 60)); fill(L, circle(r * .1, 0, r * .13), pale); fill(L, circle(r * .13, -r * .03, r * .045), INK);
  } else if (kind === 1) {
   fill(L, circle(0, 0, r * .42), pale, mat(222, 200)); ink(L, circle(0, 0, r * .42), 1); for (let i = 0; i < 6; i++) { const a = R() * TAU; ink(L, line([Math.cos(a) * r * .4, Math.sin(a) * r * .4], [Math.cos(a + .2) * r * .24, Math.sin(a + .2) * r * .24]), .6, '#b0342e') }
   fill(L, circle(r * .06, r * .04, r * .2), rgb(pick([[70, 130, 170], [190, 140, 40], [90, 150, 70]])), mat(230, 230)); fill(L, circle(r * .06, r * .04, r * .1), INK); fill(L, circle(-r * .02, -r * .06, r * .05), '#fff');
  } else for (let i = 0; i < 6; i++) {
   const a = i * TAU / 6 + rr(-.3, .3), q = line([0, 0], [Math.cos(a) * r * .32, Math.sin(a) * r * .32], [Math.cos(a + .5) * r * rr(.5, .68), Math.sin(a + .5) * r * rr(.5, .68)]);
   ink(L, q, r * .2, dark, mat(204, 80)); ink(L, q, r * .1, '#c8a878', mat(212, 40));
  }
  for (let i = 0; i < 5; i++) ink(L, circle(rr(-r, r) * .6, rr(-r, r) * .6, rr(.6, 1.3)), .6, '#ffffffa0');
 });
 glassShine(L, 0, 0, r, c); ink(L, circle(0, 0, r), 2);
 // the waxed lid, set down beside it
 at(L, r * 1.02, r * .86, () => {
  const s = r * .56; dropShadow(L, circle(0, 0, s), 3);
  wood(L, circle(0, 0, s), -s, -s, s * 2, s * 2, [156, 112, 68], { top: 200, knots: 0, ink: 1.4 }); ink(L, circle(0, 0, s * .62), .9, '#3a221288'); fill(L, circle(0, 0, s * .22), '#8c2a26', mat(222, 160));
 });
};
reusableProp('reagentJar', { n: 5, box: 56, turn: TAU, sizeBy: ['r', 12.5, 12.5] });

/* Tied bundles of dried herbs & botanical roots (~42 x 26) */
PROPS.driedHerbs = (L, o = {}) => {
 const cols = [[96, 128, 66], [138, 124, 62], [78, 112, 82], [150, 104, 70]], start = R() * 4 | 0;
 for (let i = 0; i < 3; i++) at(L, (i - 1) * 12, rr(-2, 2), () => {
  const c = cols[(start + i) % 4], flower = [[168, 120, 196], [222, 190, 96], [206, 110, 96], null][(start + i) % 4];
  // cut stems fan out below the twine
  for (let k = 0; k < 6; k++) { const q = line([(k - 2.5) * .7, 1], [(k - 2.5) * 1.9 + rr(-.6, .6), rr(11, 15)]); ink(L, q, 2.1, INK, mat(150)); ink(L, q, 1.1, rgb(c, .85), mat(178)) }
  dropShadow(L, smooth([[-5, -13], [0, -16], [5, -13], [7, -5], [2, 2], [-2, 2], [-7, -5]]), 5);
  const leaves = Array.from({ length: 17 }, () => [rr(-1.15, 1.15), rr(4, 15)]).sort((a, b) => b[1] - a[1]);
  for (const [a, d] of leaves) at(L, Math.sin(a) * d * .55, -Math.cos(a) * d, () => {
   const l = rr(4.4, 6.6), p = new Path2D(); p.moveTo(0, l * .6); p.quadraticCurveTo(-l * .5, 0, 0, -l * .7); p.quadraticCurveTo(l * .5, 0, 0, l * .6);
   fill(L, p, rgb(c, rr(.72, 1.3)), mat(178 + d * 2 | 0, 25)); ink(L, p, .9, '#141a0ccc'); ink(L, line([0, l * .4], [0, -l * .4]), .5, '#1a240f90');
  }, a + rr(-.4, .4));
  if (flower) for (let k = 0; k < 6; k++) { const x = rr(-5, 5), y = rr(-15, -6); fill(L, circle(x, y, rr(1.1, 1.8)), rgb(flower, rr(.85, 1.15)), mat(222, 30)); ink(L, circle(x, y, 1.6), .5, '#2a1a2088') }
  for (const y of [-.6, 1.4]) { ink(L, line([-3.4, y], [3.4, y + .5]), 2.6, INK, mat(200)); ink(L, line([-3.2, y], [3.2, y + .5]), 1.5, '#c8a064', mat(222)) }
  ink(L, line([3, 1], [6, 4], [5, 7]), 1, '#c8a064');
 }, (i - 1) * .22 + rr(-.18, .18));
};
reusableProp('driedHerbs', { n: 5, box: 72, turn: TAU });

/* Generalized wall-mounted apothecary shelf (wall at top: w x 40) */
PROPS.apothecaryShelf = (L, o = {}) => {
 const w = o.w || 168, h = 44, hw = w / 2, c = o.color || [118, 76, 46], hues = [[54, 182, 108], [156, 76, 206], [226, 138, 48], [64, 152, 220], [196, 56, 62], [206, 186, 84], [72, 184, 176]];
 const frame = box(-hw, -h / 2, w, h, 3);
 dropShadow(L, frame, 14); fill(L, frame, '#1c100c', mat(120));
 // two shelves, the back one a step higher
 for (const [y, t] of [[-15, 176], [3, 160]]) wood(L, box(-hw + 4, y, w - 8, 16, 1), -hw + 4, y, w - 8, 16, c.map(v => v * (y < 0 ? .95 : 1.15)), { top: t, ink: 1.5, knots: .2 });
 const jar = (c0, lid) => { Inked.body(L, circle(0, 0, 6.4), c0, 212, { d: 1.1, shine: 130, ink: 1.5 }); if (lid) { ink(L, circle(0, 0, 4.4), .9, rgb(c0, .5)); Inked.body(L, circle(0, 0, 1.8), c0.map(v => v * 1.2), 230, { d: .4, ink: 1, drop: 2 }) } else { fill(L, circle(0, 0, 4.5), rgb(pick(hues), .7), mat(180)); ink(L, circle(0, 0, 4.5), 1); for (let i = 0; i < 6; i++) fill(L, circle(rr(-2.6, 2.6), rr(-2.6, 2.6), rr(.5, 1)), '#ffffff60') } };
 const herbs = () => { for (let i = 0; i < 5; i++) at(L, -3, 0, () => Inked.leaf(L, rr(9, 12), pick([[96, 146, 72], [126, 152, 78], [82, 122, 78]]), .24), (i - 2) * .3); Inked.rod(L, line([-2, -2.6], [-2, 2.6]), 1.6, [214, 184, 124], 216, { k: .7 }) };
 for (const y of [-7.6, 10.6]) for (let x = -hw + 12; x < hw - 9;) { const t = R(); let s = 6.4;
  if (t < .62) { const r = rr(4.6, 6.4), hot = R() < .3; s = r; vial(L, x, y, r, pick(hues), { stop: pick(['cork', 'cork', 'wax', 'glass']), glow: hot ? 110 : 0 }) }
  else if (t < .8) at(L, x, y, () => jar(pick([[206, 184, 146], [150, 108, 76], [108, 132, 142]]), R() < .5));
  else if (t < .9 && x < hw - 20) { at(L, x, y, herbs, rr(-.1, .1)); s = 9 }
  x += s * 2 + rr(1.6, 3) }
 for (const q of [[-hw, -h / 2, w, 7], [-hw, -h / 2, 6, h], [hw - 6, -h / 2, 6, h]]) wood(L, box(...q, 1), ...q, c.map(v => v * 1.2), { top: 226, ink: 1.9, knots: 0 });
 for (const x of [-hw + 1, hw - 9]) { const q = box(x, -h / 2 + 1, 8, 8, 1.4); Inked.body(L, q, [206, 152, 74], 234, { d: .8, shine: 200, ink: 1.2, drop: 0 }); fill(L, circle(x + 4, -h / 2 + 5, 1), '#5a3414') }
 ink(L, frame, 2.4);
};
reusableProp('apothecaryShelf', { n: 4, box: o => [(o.w || 168) + 40, 82], turn: 0 });

/* Generalized modular alchemist workbench (w = 228, h = 84).
   mode: 'distillation' (default), 'compounding', or 'abandoned' */
PROPS.alchemistBench = (L, o = {}) => {
 const w = o.w || 228, h = o.h || 84, mode = o.mode || 'distillation';
 const c = o.color || [112, 72, 42], b = box(-w / 2, -h / 2, w, h, 4);
 dropShadow(L, b, 22);
 for (let i = 0; i < 4; i++) {
  const ph = h / 4, q = [-w / 2, -h / 2 + i * ph, w, ph - .8];
  wood(L, slab(...q, .7, 2), ...q, c, { top: 186, ink: 1.8 });
 }
 for (const s of [-1, 1]) {
  const q = [s * (w / 2 - 9) - 5, -h / 2, 10, h];
  wood(L, box(...q), ...q, c.map(v => v * .78), { top: 196, ink: 1.9 });
 }
 for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
  const bx = sx > 0 ? w / 2 - 14 : -w / 2 + 2, by = sy > 0 ? h / 2 - 12 : -h / 2 + 2;
  fill(L, box(bx, by, 12, 10, 1.5), rgb(TONE.iron, .85), mat(208, 190));
  ink(L, box(bx, by, 12, 10, 1.5), 1.4);
 }
 ink(L, b, 3);
 // scorch & reagent stain
 fill(L, circle(-10, 6, 17), 'rgba(20,12,10,.4)', mat(184, 10));
 fill(L, circle(-10, 6, 10), 'rgba(66,148,88,.24)', mat(185, 80));

 if (mode === 'compounding') {
  at(L, -w * .28, -4, () => PROPS.mortarPestle(L, {}), .3);
  at(L, -w * .04, -12, () => PROPS.driedHerbs(L, {}), .1);
  at(L, w * .04, 16, () => PROPS.brassScale(L, {}), -.15);
  at(L, w * .30, 0, () => PROPS.potionCluster(L, {}), .2);
 } else if (mode === 'abandoned') {
  at(L, -w * .26, 2, () => PROPS.brokenApparatus(L, {}), .1);
  at(L, 14, 4, () => PROPS.openBook(L, {}), -.22);
  at(L, w * .30, -4, () => PROPS.reagentJar(L, { glow: 40 }), 0);
 } else {
  at(L, -w * .22, -2, () => PROPS.alembicStill(L, {}), 0);
  at(L, 18, 8, () => PROPS.openBook(L, {}), -.12);
  at(L, 20, -24, () => PROPS.mortarPestle(L, {}), 0);
  at(L, w * .34, -4, () => PROPS.potionCluster(L, {}), 0);
  at(L, w * .23, 20, () => PROPS.brassScale(L, {}), .22);
 }
};
reusableProp('alchemistBench', { n: 3, box: o => [(o.w || 228) + 46, (o.h || 84) + 46], turn: 0 });

/* Heavy iron-bound stone/wood laboratory examination table (136 x 64) */
PROPS.examTable = (L, o = {}) => {
 const w = 136, h = 64, hw = w / 2, hh = h / 2;
 const b = slab(-hw, -hh, w, h, 1.2, 4);
 dropShadow(L, b, 20);
 stone(L, b, -hw, -hh, w, h, [132, 128, 126], { top: 196, ink: 3, shine: 75 });
 // carved drainage channel around perimeter
 engrave(L, box(-hw + 9, -hh + 9, w - 18, h - 18, 3), 2.4);
 fill(L, circle(hw - 16, 0, 4.5), '#120c10', mat(120));
 // iron restraint rings at corners
 for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
  iron(L, circle(sx * (hw - 4), sy * (hh - 4), 4.5), 2.4, 212);
 }
 // leather straps, buckled
 for (const x of [-4, 34]) { Inked.rod(L, line([x, -hh + 1], [x, hh - 1]), 5, [126, 74, 42], 214); for (let y = -hh + 7; y < hh - 5; y += 6) fill(L, circle(x, y, .8), '#2a140c'); const q = box(x - 4, 5, 8, 7, 1.2); ink(L, q, 3.4, INK, mat(200)); ink(L, q, 1.7, '#c9a35a', mat(228, 210)) }
 // surgical/alchemical tray on one end
 const tr = box(-hw + 14, -14, 24, 28, 2);
 fill(L, tr, '#9ea4b2', mat(212, 210));
 ink(L, tr, 1.5);
 at(L, -hw + 20, 0, () => Food.knife(L, 21, .8), -TAU / 4); at(L, -hw + 26, -1, () => Gear.chisel(L, 20)); at(L, -hw + 32.5, 1, () => Gear.tongs(L, 20));
};
reusableProp('examTable', { n: 3, box: [178, 106], turn: 0 });

/* Brass-and-crystal arcane research condenser / containment coil (~54 units) */
PROPS.arcaneApparatus = (L, o = {}) => {
 const r = 24, c = o.color || [126, 92, 255];
 dropShadow(L, circle(0, 0, r), 12);
 stone(L, circle(0, 0, r), -r, -r, r * 2, r * 2, [96, 88, 104], { top: 184, ink: 2.6, shine: 70 });
 bronze(L, circle(0, 0, r - 4), 4.5, 220);
 // three radial brass tuning prongs
 for (let i = 0; i < 3; i++) {
  const a = i * TAU / 3 - TAU / 4;
  bronze(L, line([Math.cos(a) * 10, Math.sin(a) * 10], [Math.cos(a) * (r + 3), Math.sin(a) * (r + 3)]), 4.2, 232);
 }
 // glowing arcane core prism
 const core = poly([[0, -11], [9, 0], [0, 11], [-9, 0]]);
 fill(L, core, rgb(c), mat(242, 240, 235));
 ink(L, core, 1.8);
 fill(L, circle(-2, -3, 2.6), '#ffffffcc', mat(248, 255, 255));
};
reusableProp('arcaneApparatus', { n: 3, box: 92, turn: TAU });

/* Broken or abandoned experimental apparatus: shattered glass, bent copper pipe & scorch */
PROPS.brokenApparatus = (L, o = {}) => {
 // soot, blown outward from the bench
 const g = L.a.createRadialGradient(0, 0, 3, 0, 0, 25); g.addColorStop(0, 'rgba(10,6,8,.72)'); g.addColorStop(.6, 'rgba(18,12,14,.4)'); g.addColorStop(1, 'rgba(18,12,14,0)'); fill(L, circle(0, 0, 25), g);
 for (let i = 0; i < 14; i++) { const a = R() * TAU, d = rr(12, 17); ink(L, line([Math.cos(a) * d, Math.sin(a) * d], [Math.cos(a) * (d + rr(4, 9)), Math.sin(a) * (d + rr(4, 9))]), rr(.8, 2), 'rgba(12,8,10,.42)') }
 // what was in the flask, still wet
 const c = o.color || [76, 178, 128], pool = smooth(ngon(9, 11, R(), 8).map(v => [v[0] - 9 + rr(-2, 2), v[1] + 10 + rr(-2, 2)])); fill(L, pool, `rgba(${c[0]},${c[1]},${c[2]},.55)`, mat(142, 220, 60)); ink(L, pool, 1, rgb(c, .4));
 // copper coil, wrenched open
 const coil = new Path2D(); coil.moveTo(-19, -7); coil.bezierCurveTo(-12, -20, -3, -15, -5, -7); coil.bezierCurveTo(-7, -1, 3, -1, 5, -8); coil.bezierCurveTo(7, -15, 14, -9, 19, -1); bronze(L, coil, 3.2, 200); fill(L, circle(19, -1, 2.6), '#140c08', mat(110)); ink(L, circle(19, -1, 2.6), 1.2, rgb(TONE.bronze));
 // the flask, half of it gone
 at(L, -8, 9, () => {
  const rim = [], n = 9; for (let i = 0; i <= n; i++) { const a = .5 + i / n * 4.1, d = 9; rim.push([Math.cos(a) * d, Math.sin(a) * d]) } const edge = [[-2, 4], [1, 0], [-1.5, -2], [3, -3], [2, 1]];
  const p = poly([...rim, ...edge.reverse()]); dropShadow(L, p, 4); fill(L, p, rgb(c, .85), mat(196, 235, 45)); ink(L, arcLine(0, 0, 6.6, 2.7, 3.9), 1.5, '#ffffffc0'); ink(L, p, 1.5); crack(L, -5, -3, 8, .5, 1);
 }, rr(-.5, .5));
 for (let i = 0; i < 11; i++) {
  const a = R() * TAU, d = rr(5, 20), x = Math.cos(a) * d, y = Math.sin(a) * d, s = rr(1.6, 4.4), sh = poly([[x - s, y + s * .4], [x + s * rr(.2, 1), y - s], [x + s * .8, y + s * rr(.3, .9)]]);
  fill(L, sh, R() < .5 ? '#d6eef4cc' : rgb(c, 1.25), mat(176, 250)); ink(L, line([x - s, y + s * .4], [x + s * .4, y - s * .8]), .6, '#ffffffd0'); ink(L, sh, .8, '#1a262e');
 }
};
reusableProp('brokenApparatus', { n: 5, box: 84, turn: TAU });

/* Generalized alchemical spill / glowing floor reagent stain */
PROPS.reagentSpill = (L, o = {}) => {
 const r = o.r || 26, c = o.color || [54, 138, 82], C = (k, a) => `rgba(${c.map(v => Math.min(255, v * k) | 0).join()},${a})`, s = R();
 // a puddle: lobes running outward, a dark drying edge, a wet middle
 const w1 = R() * TAU, w2 = R() * TAU, pts = ngon(22, r, s, r * rr(.7, .92)).map((v, i) => { const a = i / 22 * TAU, k = .92 + Math.sin(a * 2 + w1) * .15 + Math.sin(a * 5 + w2) * .08 + rr(-.06, .06) + (R() < .1 ? .15 : 0); return [v[0] * k, v[1] * k] }), p = smooth(pts), inner = smooth(pts.map(v => [v[0] * .8, v[1] * .8]));
 fill(L, p, C(.5, .62), mat(142, 170, (o.glow ?? 28) * .6 | 0)); fill(L, inner, C(1.05, .55), mat(144, 235, o.glow ?? 28));
 const g = L.a.createRadialGradient(-r * .2, -r * .2, 1, 0, 0, r * .8); g.addColorStop(0, C(1.7, .5)); g.addColorStop(1, C(1.2, 0)); fill(L, inner, g);
 ink(L, p, 1.3, C(.3, .8)); clipTo(L, inner, () => { for (let i = 0; i < 4; i++) { const a = rr(-3, -1.4), d = r * rr(.35, .68); ink(L, arcLine(0, 0, d, a, a + rr(.25, .6)), rr(.9, 1.8), '#ffffff5c') } });
 for (let i = 0; i < 7; i++) { const a = R() * TAU, d = r * rr(.1, .62), b = rr(1, 2.8), x = Math.cos(a) * d, y = Math.sin(a) * d; ink(L, circle(x, y, b), .8, C(1.8, .8), mat(158, 240)); fill(L, circle(x - b * .3, y - b * .35, b * .28), '#ffffffc0') }
 for (let i = 0; i < 9; i++) { const a = R() * TAU, d = r * rr(1.02, 1.35), q = rr(1, 4.2); at(L, Math.cos(a) * d, Math.sin(a) * d, () => { const b = smooth([[-q * 1.2, 0], [-q * .2, -q * .7], [q, 0], [-q * .2, q * .7]]); fill(L, b, C(.8, .62), mat(144, 200, (o.glow ?? 24))); ink(L, b, .8, C(.3, .7)); fill(L, circle(-q * .1, -q * .25, q * .16), '#ffffff90') }, a) }
};
reusableProp('reagentSpill', { n: 6, box: 108, turn: TAU, sizeBy: ['r', 26, 26], shade: null });

/* Generalized multi-size cast-iron cauldron base (default r = 50; scales cleanly via sizeBy).
   Keep animated liquid and upper rim separated in draw() via brewDiscSprite + cauldronRimSprite! */
PROPS.cauldronBase = (L, o = {}) => {
 const r = o.r || 50;
 ringTiles(L, 0, 0, r + 6, r + 26, 16, { tone: [[104, 96, 104], [92, 86, 96], [114, 106, 110]], top: 172, shine: 45 });
 fill(L, circle(0, 0, r + 7), '#130e14', mat(90));
 for (let i = 0; i < 18; i++) {
  const a = R() * TAU, d = rr(r * .55, r * 1.04), cr = rr(2.5, 5.5), hot = R() < .35;
  fill(L, circle(Math.cos(a) * d, Math.sin(a) * d, cr), hot ? '#d45824' : '#3a343c', mat(112, 10, hot ? 140 : 0));
 }
 for (let i = 0; i < 4; i++) {
  const a = i * TAU / 4 + TAU / 8;
  iron(L, line([Math.cos(a) * (r * .72), Math.sin(a) * (r * .72)], [Math.cos(a) * (r + 14), Math.sin(a) * (r + 14)]), 9, 198);
 }
 dropShadow(L, circle(0, 0, r + 2), 20);
 stone(L, circle(0, 0, r), -r, -r, r * 2, r * 2, [58, 60, 70], { top: 215, ink: 3.4, hatch: 5, shine: 165 });
 fill(L, circle(0, 0, r - 9), '#0a080e', mat(145, 40));
};
reusableProp('cauldronBase', { n: 3, box: 196, turn: 0, sizeBy: ['r', 50, 50] });

/* Separated upper cauldron iron rim & lug handles sprite (drawn ABOVE animated liquid) */
function cauldronRimSprite(r = 50) {
 const sz = Math.ceil((r + 22) * 2);
 return spriteLayer(sz, sz, L => {
  for (const s of [-1, 1]) {
   iron(L, line([s * (r - 2), -14], [s * (r + 12), -9], [s * (r + 12), 9], [s * (r - 2), 14]), 6.5, 224);
  }
  const lip = new Path2D();
  lip.arc(0, 0, r + 1, 0, TAU);
  lip.arc(0, 0, r - 10, 0, TAU, true);
  stone(L, lip, -r - 2, -r - 2, r * 2 + 4, r * 2 + 4, [72, 76, 88], { top: 238, ink: 2.8, hatch: 2, shine: 195 });
  bronze(L, circle(0, 0, r - 4.5), 2.8, 244);
  for (let i = 0; i < 8; i++) {
   const a = i * TAU / 8;
   fill(L, circle(Math.cos(a) * (r - 4.5), Math.sin(a) * (r - 4.5), 2.8), '#e6b86a', mat(248, 225));
   ink(L, circle(Math.cos(a) * (r - 4.5), Math.sin(a) * (r - 4.5), 2.8), 1.1);
  }
  ink(L, circle(0, 0, r + 1), 3.2);
  ink(L, circle(0, 0, r - 10), 2.4);
 }, 17);
}

/* Separated glowing cauldron brew liquid disc sprite */
function brewDiscSprite(c1 = '#0b4d25', c2 = '#22b85c', c3 = '#98ffbe', r = 42) {
 const sz = Math.ceil((r + 10) * 2);
 return spriteLayer(sz, sz, L => {
  const g = L.a.createRadialGradient(-r * .2, -r * .2, 3, 0, 0, r);
  g.addColorStop(0, c3); g.addColorStop(.52, c2); g.addColorStop(1, c1);
  fill(L, circle(0, 0, r), g, mat(195, 240, 245));
  clipTo(L, circle(0, 0, r - 1), () => {
   for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5 + .3, br = rr(r * .28, r * .72);
    ink(L, line([Math.cos(a) * 6, Math.sin(a) * 6], [Math.cos(a + .55) * br, Math.sin(a + .55) * br], [Math.cos(a + 1.1) * (br + 8), Math.sin(a + 1.1) * (br + 8)]), 2.2, '#ffffff55', mat(202, 250, 255));
   }
   for (let i = 0; i < 9; i++) {
    const a = R() * TAU, d = rr(6, r - 8), br = rr(2.2, 5.2);
    fill(L, circle(Math.cos(a) * d, Math.sin(a) * d, br), '#ffffff66', mat(208, 255, 255));
    ink(L, circle(Math.cos(a) * d, Math.sin(a) * d, br), 1, '#00000033');
   }
  });
 }, 91);
}

registerAssetPart("cauldronBase","cauldronRimSprite", o => () => cauldronRimSprite(o.r));
registerAssetPart("cauldronBase","brewDiscSprite", o => () => brewDiscSprite(undefined,undefined,undefined,(o.r??50)*42/50));
