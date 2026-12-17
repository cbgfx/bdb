/* ============================================================================
   ALCHEMY AND LABORATORIES  (prototypes/asset-bank/gemini/modules/alchemy.js)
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
 dropShadow(L, box(-15, -7, 30, 14, 4), 5);
 bronze(L, line([-13, 0], [13, 0]), 2.8, 224);
 for (const sx of [-13, 13]) {
  fill(L, circle(sx, 0, 6.8), rgb(TONE.gold, .86), mat(220, 215));
  ink(L, circle(sx, 0, 6.8), 1.4);
 }
 fill(L, circle(0, 0, 4), rgb(TONE.bronze, 1.05), mat(234, 215));
 ink(L, circle(0, 0, 4), 1.3);
};
reusableProp('brassScale', { n: 3, box: 64, turn: TAU });

/* Cluster of stoppered coloured glass potion bottles & flasks (~40 units) */
PROPS.potionCluster = (L, o = {}) => {
 const palette = [[54, 196, 114], [164, 72, 226], [232, 142, 42], [58, 174, 228], [204, 54, 64]];
 const spots = [[-10, -6, 7.2], [5, -9, 6.2], [11, 3, 7.6], [-4, 8, 6], [1, -1, 5.5]];
 for (const [x, y, r] of spots) {
  if (R() < .15) continue;
  const c = pick(palette), g = R() < .5 ? 160 : 35;
  dropShadow(L, circle(x, y, r), 4);
  fill(L, circle(x, y, r), rgb(c), mat(212, 235, g));
  ink(L, circle(x, y, r), 1.5);
  ink(L, line([x - r * .5, y - r * .3], [x - r * .15, y - r * .55]), 1.4, '#ffffffc0');
  fill(L, circle(x, y, r * .32), '#c49b66', mat(222, 20));
 }
};
reusableProp('potionCluster', { n: 6, box: 68, turn: TAU });

/* Large stoppered glass specimen / reagent jar (~26 units) */
PROPS.reagentJar = (L, o = {}) => {
 const r = o.r || 12.5, c = o.color || pick([[66, 178, 146], [148, 86, 196], [204, 146, 56], [88, 152, 206]]);
 dropShadow(L, circle(0, 0, r), 7);
 fill(L, circle(0, 0, r), rgb(c, .88), mat(216, 240, o.glow ?? 110));
 // floating botanical/specimen silhouette inside jar
 fill(L, smooth([[-4, -5], [3, -6], [6, 1], [1, 6], [-5, 3]]), rgb(c, .42), mat(202, 80));
 ink(L, circle(0, 0, r), 2);
 ink(L, line([-r * .58, -r * .32], [-r * .2, -r * .62]), 2, '#ffffffcc');
 // waxed cork lid
 fill(L, circle(0, 0, r * .42), '#9c7044', mat(228, 30));
 ink(L, circle(0, 0, r * .42), 1.3);
};
reusableProp('reagentJar', { n: 5, box: 56, turn: TAU, sizeBy: ['r', 12.5, 12.5] });

/* Tied bundles of dried herbs & botanical roots (~42 x 26) */
PROPS.driedHerbs = (L, o = {}) => {
 const cols = ['#5c7846', '#746c3c', '#48684a', '#8c6848'];
 for (let i = 0; i < 3; i++) {
  at(L, (i - 1) * 11, rr(-4, 4), () => {
   const p = smooth([[-5, -11], [0, -14], [5, -11], [6, 0], [4, 11], [0, 14], [-4, 11], [-6, 0]]);
   dropShadow(L, p, 4);
   fill(L, p, pick(cols), mat(196 + i * 6, 15));
   ink(L, p, 1.5);
   ink(L, line([-5, 0], [5, 0]), 2.2, '#b89460', mat(210));
  }, rr(-.35, .35));
 }
};
reusableProp('driedHerbs', { n: 5, box: 72, turn: TAU });

/* Generalized wall-mounted apothecary shelf (wall at top: w x 40) */
PROPS.apothecaryShelf = (L, o = {}) => {
 const w = o.w || 168, h = 40;
 const c = o.color || pick(TONE.darkwood);
 const frame = box(-w / 2, -h / 2, w, h, 3);
 dropShadow(L, frame, 14);
 fill(L, frame, '#140c0a', mat(126));
 wood(L, box(-w / 2 + 5, -h / 2 + 6, w - 10, h - 10, 1), -w / 2 + 5, -h / 2 + 6, w - 10, h - 10, c.map(v => v * .78), { top: 158, ink: 1.4, knots: .15 });
 const bottleColors = [[54, 182, 108], [156, 76, 206], [218, 134, 48], [64, 152, 212], [188, 56, 62], [186, 172, 92], [72, 176, 168], [134, 92, 60]];
 let x = -w / 2 + 15;
 while (x < w / 2 - 14) {
  const t = R();
  if (t < .12) { x += rr(14, 22); continue; }
  if (t < .68) {
   const r = rr(5.5, 9), y = rr(-5, 6), col = pick(bottleColors), glowing = R() < .26;
   dropShadow(L, circle(x, y, r), 4);
   fill(L, circle(x, y, r), rgb(col, .95), mat(202, 230, glowing ? 150 : 12));
   ink(L, circle(x, y, r), 1.6);
   ink(L, line([x - r * .55, y - r * .35], [x - r * .2, y - r * .62]), 1.6, '#ffffffb0');
   fill(L, circle(x, y, r * .36), '#b88e5a', mat(218, 20));
   ink(L, circle(x, y, r * .36), 1.1);
   x += r * 2 + rr(3.5, 7);
  } else if (t < .86) {
   const r = rr(8.5, 11), y = rr(-3, 4), jar = circle(x, y, r);
   dropShadow(L, jar, 5);
   stone(L, jar, x - r, y - r, r * 2, r * 2, pick([[154, 126, 94], [118, 102, 92], [132, 138, 122]]), { top: 206, ink: 1.7, hatch: 1, shine: 85 });
   fill(L, circle(x, y, r * .55), '#6b482e', mat(214, 30));
   ink(L, circle(x, y, r * .55), 1.2);
   x += r * 2 + rr(4, 7);
  } else {
   const bw = rr(14, 20), y = rr(-4, 5);
   at(L, x + bw * .3, y, () => {
    const p = smooth([[-bw * .5, -4], [0, -7], [bw * .5, -3], [bw * .45, 4], [0, 7], [-bw * .5, 4]]);
    dropShadow(L, p, 4);
    fill(L, p, pick(['#5c7846', '#726a3c', '#4a684a']), mat(194, 15));
    ink(L, p, 1.5);
    ink(L, line([0, -6], [0, 6]), 2.2, '#b89460', mat(202));
   }, rr(-.4, .4));
   x += bw + rr(4, 8);
  }
 }
 for (const q of [[-w / 2, -h / 2, w, 7], [-w / 2, -h / 2, 7, h], [w / 2 - 7, -h / 2, 7, h]]) {
  wood(L, box(...q, 1), ...q, c.map(v => v * 1.18), { top: 222, ink: 2, knots: .2 });
 }
 for (const sx of [-1, 1]) {
  const bx = sx > 0 ? w / 2 - 9 : -w / 2 + 1;
  fill(L, box(bx, -h / 2 + 1, 8, 8, 1), rgb(TONE.bronze, .95), mat(232, 210));
  ink(L, box(bx, -h / 2 + 1, 8, 8, 1), 1.3);
 }
 ink(L, frame, 2.8);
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
 // surgical/alchemical tray on one end
 const tr = box(-hw + 14, -14, 24, 28, 2);
 fill(L, tr, '#9ea4b2', mat(212, 210));
 ink(L, tr, 1.5);
 ink(L, line([-hw + 19, -8], [-hw + 33, -8]), 1.6, '#dce2ee', mat(220, 240));
 ink(L, line([-hw + 19, 0], [-hw + 31, 4]), 1.6, '#dce2ee', mat(220, 240));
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
 // scorch mark underneath
 fill(L, circle(0, 0, 22), 'rgba(18,12,14,.42)', mat(144, 10));
 // bent copper tubing
 bronze(L, line([-18, -6], [-4, -12], [6, 4], [19, -2]), 3.6, 186);
 // tipped cracked glass flask
 at(L, -8, 10, () => {
  fill(L, circle(0, 0, 8), '#4ca87888', mat(174, 210, 45));
  ink(L, circle(0, 0, 8), 1.6);
  crack(L, -4, -3, 10, .4, 1.2);
 });
 // jagged glass shards
 for (let i = 0; i < 7; i++) {
  const x = rr(-16, 18), y = rr(-14, 16);
  const sh = poly([[x, y], [x + rr(3, 7), y + rr(-3, 3)], [x + rr(-2, 4), y + rr(3, 6)]]);
  fill(L, sh, '#cce8f4aa', mat(168, 245));
  ink(L, sh, .9, '#2a3844');
 }
};
reusableProp('brokenApparatus', { n: 5, box: 84, turn: TAU });

/* Generalized alchemical spill / glowing floor reagent stain */
PROPS.reagentSpill = (L, o = {}) => {
 const r = o.r || 26, c = o.color || [54, 138, 82];
 const pts = ngon(10, r, R(), r * rr(.65, .95)).map(p => [p[0] + rr(-r * .25, r * .25), p[1] + rr(-r * .25, r * .25)]);
 const p = smooth(pts);
 fill(L, p, `rgba(${c[0]},${c[1]},${c[2]},.42)`, mat(144, 115, o.glow ?? 28));
 ink(L, p, 1.1, `rgba(${c[0] * .5 | 0},${c[1] * .5 | 0},${c[2] * .5 | 0},.5)`);
 for (let i = 0; i < 5; i++) {
  const a = R() * TAU, d = r * rr(.85, 1.35), dr = rr(2.5, 6);
  fill(L, circle(Math.cos(a) * d, Math.sin(a) * d, dr), `rgba(${c[0]},${c[1]},${c[2]},.42)`, mat(144, 110, o.glow ?? 24));
 }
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
