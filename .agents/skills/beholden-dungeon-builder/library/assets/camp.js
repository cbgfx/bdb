/* ============================================================================
   WOODLAND CAMP REFINED ASSETS
   (prototypes/asset-bank/gemini-refinement/modules/camp-refined.js)
   High-craft hand-painted procedural generators matching Alchemist's Workshop
   and Shadow Temple standards. Paired colour + material, separate cast shadow,
   bounded reusable variants, static-first compatible.
   ========================================================================== */

/* ---- 1. MILITARY TENT (separated static pitch + liftable canvas canopy) ----
   Canvas palettes: 'undyed' | 'olive' | 'crimson' | 'patched'
   Compatible with 3 x 2-square pitch (~180 x 120) plus guy ropes; door faces east (+x). */
const TENT_PALETTES = {
 undyed:  { base: [192, 174, 138], trim: [142, 112, 74], mud: 'rgba(64,48,30,.28)', patch: null },
 olive:   { base: [122, 134, 102], trim: [84, 94, 68],   mud: 'rgba(46,40,26,.30)', patch: [152, 140, 104] },
 crimson: { base: [152, 62, 54],   trim: [204, 168, 86], mud: 'rgba(48,32,24,.26)', patch: null },
 patched: { base: [176, 158, 124], trim: [118, 96, 68],  mud: 'rgba(58,44,28,.38)', patch: [132, 136, 106] }
};

/* Static tent pitch: groundsheet, driven wooden stakes, guy ropes, and ridge poles.
   Draw tentCanopySprite() above it in draw() so the roof can lift/fade for interior play! */
PROPS.tentPitch = (L, o = {}) => {
 const w = 156, h = 84, hw = w / 2, hh = h / 2;
 // trodden earth & canvas groundsheet inside the tent footprint
 const floor = slab(-hw + 4, -hh + 4, w - 8, h - 8, 2.2, 5);
 fill(L, floor, 'rgba(54,42,28,.55)', mat(118, 8));
 cloth(L, slab(-hw + 12, -hh + 10, w - 24, h - 20, 1.8, 4), -hw + 12, -hh + 10, w - 24, h - 20, [118, 104, 82], 140);
 ink(L, floor, 1.4, '#241a1288');

 // guy-rope anchor positions (asymmetric slight jitter for hand-pitched realism)
 const anchors = [
  [-64, -hh, -82, -hh - 26], [-22, -hh - 2, -26, -hh - 32], [22, -hh - 2, 25, -hh - 30], [64, -hh, 84, -hh - 24],
  [-64, hh, -80, hh + 28],   [-22, hh + 2, -24, hh + 31],   [22, hh + 2, 26, hh + 33],   [64, hh, 82, hh + 25],
  [-hw, 0, -hw - 26, rr(-3, 3)]
 ];
 for (const [ax, ay, sx, sy] of anchors) {
  const jx = sx + rr(-3, 3), jy = sy + rr(-3, 3);
  // soft cast shadow of guy rope on ground
  if (L.s) {
   castShadow(L, line([ax, ay], [jx, jy]), 2, '#0008');
  } else {
   L.a.save(); L.a.translate(2, 4); ink(L, line([ax, ay], [jx, jy]), 2, '#0a080655'); L.a.restore();
  }
  // taut hemp guy rope
  ink(L, line([ax, ay], [jx, jy]), 2.8, INK, mat(150));
  ink(L, line([ax, ay], [jx, jy]), 1.6, '#c8b082', mat(168, 15));
  // driven angled wooden stake
  const st = box(jx - 3, jy - 4.5, 6, 9, 1.5);
  dropShadow(L, st, 4);
  wood(L, st, jx - 3, jy - 4.5, 6, 9, [118, 82, 48], { top: 186, knots: 0, ink: 1.4 });
  fill(L, circle(jx, jy, 1.6), '#d8c298', mat(192));
 }
 // twin oak ridge pole sockets
 for (const px of [-hw + 4, hw - 4]) {
  dropShadow(L, circle(px, 0, 5.5), 5);
  wood(L, circle(px, 0, 5.5), px - 6, -6, 12, 12, [112, 74, 42], { top: 215, knots: 0, ink: 1.8 });
 }
};
reusableProp('tentPitch', { n: 3, box: [248, 188], turn: 0, key:()=>({}) });

/* Helper that paints the pitched canvas canopy (used both by PROPS.militaryTent and tentCanopySprite) */
function paintTentCanopy(L, o = {}) {
 const pal = TENT_PALETTES[o.style] || TENT_PALETTES[pick(['undyed', 'olive', 'crimson', 'patched'])];
 const hw = 78, hh = 43;
 // scalloped eave edges pulled inward slightly between guy-rope grommets
 const topEave = [[-hw + 2, 0], [-66, -hh], [-44, -hh + 3.5], [-22, -hh - 1.5], [0, -hh + 3], [22, -hh - 1.5], [44, -hh + 3.5], [66, -hh], [hw, 0]];
 const botEave = [[-hw + 2, 0], [-66, hh], [-44, hh - 3.5], [-22, hh + 1.5], [0, hh - 3], [22, hh + 1.5], [44, hh - 3.5], [66, hh], [hw, 0]];
 const fullPoly = poly([...topEave, ...botEave.slice(1, -1).reverse()]);
 dropShadow(L, fullPoly, 18);

 // Paint sunlit north-west upper slope and shaded south-east lower slope
 for (const [pts, dir, lightMul] of [[topEave, -1, 1.12], [botEave, 1, .84]]) {
  const p = poly(pts);
  cloth(L, p, -hw - 4, -hh - 4, hw * 2 + 8, hh * 2 + 8, pal.base.map(v => v * lightMul), 360);
  clipTo(L, p, () => {
   // volumetric colour shading from bright ridge peak to deeper eave skirt
   const ga = L.a.createLinearGradient(0, 0, 0, dir * hh);
   ga.addColorStop(0, dir < 0 ? 'rgba(255,244,218,.18)' : 'rgba(24,16,12,.06)');
   ga.addColorStop(.68, 'rgba(24,16,12,.08)');
   ga.addColorStop(1, 'rgba(18,12,8,.34)');
   L.a.fillStyle = ga; L.a.fill(p);

   // strong material height ramp from ridge (248) down to eave (152) so dynamic lights rake across the pitch
   const gm = L.m.createLinearGradient(0, 0, 0, dir * hh);
   gm.addColorStop(0, mat(248, 22));
   gm.addColorStop(.55, mat(202, 16));
   gm.addColorStop(1, mat(150, 10));
   fill(L, p, null, gm);

   // weathered mud & rain spatter near the bottom hem
   for (let i = 0; i < 6; i++) {
    const bx = rr(-hw + 14, hw - 14), by = dir * rr(hh * .62, hh * .98), br = rr(12, 26);
    const g = L.a.createRadialGradient(bx, by, 0, bx, by, br);
    g.addColorStop(0, pal.mud); g.addColorStop(1, 'rgba(0,0,0,0)');
    L.a.fillStyle = g; L.a.fillRect(bx - br, by - br, br * 2, br * 2);
   }

   // natural tension folds radiating from grommet points toward the ridge
   for (const gx of [-64, -22, 22, 64]) {
    const f1 = new Path2D();
    f1.moveTo(gx * .88, dir * 2);
    f1.quadraticCurveTo(gx + rr(-4, 4), dir * hh * .52, gx, dir * hh);
    ink(L, f1, 3.2, 'rgba(22,14,10,.26)', mat(178, 8));
    L.a.save(); L.a.translate(-2.2, 0);
    ink(L, f1, 1.5, 'rgba(255,242,212,.26)', mat(218, 20));
    L.a.restore();
   }

   // occasional stitched repair patch on campaign-worn tents
   if (pal.patch && dir === 1) {
    const px = rr(-34, 18), py = rr(10, 22);
    const pt = slab(px, py, 24, 14, .8, 2);
    cloth(L, pt, px, py, 24, 14, pal.patch, 45);
    ink(L, pt, 1.1, '#2a1e16aa');
   }
  });
  ink(L, p, 2.2, INK);
 }

 // decorative trim hem along eaves & stitched canvas ridge seam
 for (const side of [-1, 1]) {
  ink(L, line([-64, side * (hh - 4)], [-22, side * (hh - 3)], [22, side * (hh - 3)], [64, side * (hh - 4)]), 2.2, rgb(pal.trim, .95), mat(168, 16));
 }
 // reinforced leather ridge strip & twin wooden pole finials
 const ridge = line([-hw + 2, 0], [hw, 0]);
 ink(L, ridge, 6.5, INK, mat(242));
 ink(L, ridge, 4.2, rgb(pal.trim, .92), mat(252, 32));
 ink(L, line([-hw + 6, -1], [hw - 4, -1]), 1.3, 'rgba(255,240,208,.45)');
 for (const px of [-hw + 3, hw - 1]) {
  fill(L, circle(px, 0, 5.2), rgb(TONE.bronze, .95), mat(255, 190));
  ink(L, circle(px, 0, 5.2), 1.6);
 }

 // parted & tied-back entrance flaps on the east (+x) gable revealing shadowed interior
 const opening = poly([[hw, 0], [hw - 12, -20], [hw - 26, -12], [hw - 26, 12], [hw - 12, 20]]);
 fill(L, opening, '#181114', mat(96, 5));
 ink(L, opening, 1.8, INK);
 // rolled canvas flaps tied back to either side of entrance
 for (const sy of [-1, 1]) {
  const flap = smooth([[hw - 10, sy * 18], [hw - 20, sy * 26], [hw - 26, sy * 18], [hw - 22, sy * 10], [hw - 12, sy * 12]]);
  cloth(L, flap, hw - 28, Math.min(sy * 8, sy * 28), 22, 22, pal.base.map(v => v * (sy < 0 ? 1.15 : .92)), 45);
  ink(L, flap, 1.7);
  ink(L, line([hw - 22, sy * 14], [hw - 14, sy * 20]), 1.8, '#8a6840', mat(218));
 }
 // brass grommet rings at guy-rope corners
 for (const sx of [-64, -22, 22, 64]) for (const sy of [-1, 1]) {
  fill(L, circle(sx, sy * (hh - 2), 2.3), rgb(TONE.bronze, 1.1), mat(174, 190));
  ink(L, circle(sx, sy * (hh - 2), 2.3), .9);
 }
}

/* Complete static military tent (pitch + canopy) for outdoor camp maps */
PROPS.militaryTent = (L, o = {}) => {
 PROPS.tentPitch(L, o);
 paintTentCanopy(L, o);
};
reusableProp('militaryTent', { n: 4, box: [252, 192], turn: 0 });

/* Separated liftable canvas canopy sprite (pair with PROPS.tentPitch for interior play) */
function tentCanopySprite(style = 'undyed') {
 return spriteLayer(204, 136, L => paintTentCanopy(L, { style }), 73);
}

/* ---- 2. MEDIEVAL TRAINING DUMMY (true top-down perspective, NOT a snowman!) ----
   mode: 'straw' | 'shield' | 'battered' */
PROPS.trainingDummy = (L, o = {}) => {
 const mode = o.mode || pick(['straw', 'shield', 'battered']);
 const oak = pick(TONE.wood);
 // trampled bare dirt scuff ring around the base
 fill(L, circle(0, 0, 28), 'rgba(72,56,38,.36)', mat(118, 6));

 // heavy crossed-timber X-base weighted on the ground
 for (const ang of [TAU / 8, -TAU / 8]) {
  at(L, 0, 0, () => {
   const b = slab(-25, -4.5, 50, 9, .6, 2);
   dropShadow(L, b, 7);
   wood(L, b, -25, -4.5, 50, 9, oak.map(v => v * .84), { top: 158, knots: 0, ink: 1.8 });
   fill(L, circle(-18, 0, 2), '#8c94a4', mat(168, 180));
   fill(L, circle(18, 0, 2), '#8c94a4', mat(168, 180));
  }, ang);
 }
 // counterweight fieldstones resting on two base legs
 for (const [sx, sy] of [[-14, 13], [15, -13]]) {
  const st = smooth(ngon(7, 6.5, R(), 5.5).map(p => [p[0] + sx, p[1] + sy]));
  dropShadow(L, st, 4);
  stone(L, st, sx - 7, sy - 7, 14, 14, [118, 114, 110], { top: 174, ink: 1.4, hatch: 1 });
 }

 // horizontal timber crossbar arm (seen from directly above)
 const bar = slab(-27, -4.5, 54, 9, .5, 2);
 dropShadow(L, bar, 11);
 wood(L, bar, -27, -4.5, 54, 9, oak, { top: 212, knots: .2, ink: 2.1 });

 // padded burlap & wrapped-straw torso seen from above (broad oval shoulder silhouette)
 const torso = smooth([[-19, -6], [-11, -13], [0, -14.5], [11, -13], [19, -6], [19, 6], [11, 13], [0, 14.5], [-11, 13], [-19, 6]]);
 dropShadow(L, torso, 12);
 cloth(L, torso, -20, -16, 40, 32, mode === 'battered' ? [154, 130, 86] : [172, 148, 98], 130);
 const gm = L.m.createRadialGradient(-3, -3, 2, 0, 0, 20);
 gm.addColorStop(0, mat(236, 18)); gm.addColorStop(1, mat(190, 10));
 fill(L, torso, null, gm);
 // coarse straw wisps peeking out of shoulder ends & slash tears
 clipTo(L, torso, () => {
  for (let i = 0; i < 42; i++) {
   const x = rr(-18, 18), y = rr(-13, 13), a = rr(-.4, .4);
   ink(L, line([x, y], [x + Math.cos(a) * 7, y + Math.sin(a) * 7]), .8, pick(['#d8b46499', '#6e522c88', '#f0d68a88']));
  }
 });
 // crossed leather harness straps & brass buckle across shoulders
 for (const s of [-1, 1]) {
  ink(L, line([-12, s * 10], [12, -s * 10]), 4.4, INK, mat(228));
  ink(L, line([-12, s * 10], [12, -s * 10]), 2.8, '#6a4028', mat(236, 45));
 }
 // sword slash marks with protruding straw tufts
 const slashes = mode === 'battered' ? [[-8, -4, 4, 5], [5, -7, 13, 2], [-12, 4, -2, 8]] : [[-7, -3, 3, 4]];
 for (const [x1, y1, x2, y2] of slashes) {
  ink(L, line([x1, y1], [x2, y2]), 2.2, '#221610', mat(198));
  for (let k = 0; k < 4; k++) {
   const mx = lerp(x1, x2, R()), my = lerp(y1, y2, R()), a = R() * TAU;
   ink(L, line([mx, my], [mx + Math.cos(a) * 6, my + Math.sin(a) * 6]), 1.1, '#e6c470', mat(238));
  }
 }
 ink(L, torso, 2.2);

 // optional battered wooden buckler / painted target shield strapped to right arm (+x)
 if (mode === 'shield' || mode === 'battered') {
  at(L, 24, 6, () => {
   const sh = box(-4.5, -13, 9, 26, 3);
   dropShadow(L, sh, 8);
   wood(L, sh, -4.5, -13, 9, 26, [138, 96, 56], { top: 224, knots: 0, ink: 1.9 });
   // red & cream target stripe painted on shield face
   fill(L, box(-4.5, -6, 9, 12), '#a8342c', mat(226, 25));
   fill(L, box(-4.5, -2.5, 9, 5), '#e8dcc0', mat(228, 25));
   iron(L, box(-4.5, -13, 9, 26, 3), 1.6, 232);
  }, .18);
 }

 // central post top: either a dented iron training pot-helm or a rope-bound straw cap
 if (mode === 'shield') {
  dropShadow(L, circle(0, 0, 10.5), 6);
  fill(L, circle(0, 0, 10.5), rgb(TONE.iron, 1.05), mat(252, 225));
  ink(L, circle(0, 0, 10.5), 2.1);
  ink(L, line([-6, -6], [5, 5]), 1.5, '#ffffff66');
  bronze(L, line([0, -10], [0, 10]), 1.8, 255);
 } else {
  dropShadow(L, circle(0, 0, 9.5), 6);
  cloth(L, circle(0, 0, 9.5), -10, -10, 20, 20, [166, 138, 84], 45);
  fill(L, circle(0, 0, 4.5), rgb(oak, .95), mat(250, 25));
  ink(L, circle(0, 0, 9.5), 2);
  ink(L, circle(0, 0, 6.2), 1.4, '#6e4e2e');
 }
};
reusableProp('trainingDummy', { n: 4, box: 108, turn: TAU });

/* ---- 3. CAMPFIRE PIT (organic stone ring + charred logs + ash, separated embers sprite) ---- */
PROPS.campfirePit = (L, o = {}) => {
 const r = 27;
 // feathered scorched earth & grey wood-ash apron blending naturally into surrounding terrain
 const scorch = smooth(ngon(12, r * 1.45, R(), r * 1.32).map(p => [p[0] + rr(-5, 5), p[1] + rr(-5, 5)]));
 const gs = L.a.createRadialGradient(0, 0, r * .4, 0, 0, r * 1.55);
 gs.addColorStop(0, 'rgba(20,16,16,.85)');
 gs.addColorStop(.6, 'rgba(38,32,28,.55)');
 gs.addColorStop(1, 'rgba(38,32,28,0)');
 L.a.fillStyle = gs; L.a.fill(scorch);

 // pale grey ash & soot bed inside the stones
 const ash = smooth(ngon(10, r * .92, R()).map(p => [p[0] + rr(-3, 3), p[1] + rr(-3, 3)]));
 fill(L, ash, '#343032', mat(112, 8));
 for (let i = 0; i < 36; i++) {
  const a = R() * TAU, d = R() * r * .88;
  fill(L, circle(Math.cos(a) * d, Math.sin(a) * d, rr(1.5, 4.5)), pick(['#4e4a4c', '#262224', '#66605e']), mat(118, 6));
 }

 // organic, irregular ring of 10-12 fieldstones (varying sizes & gaps, never a perfect circle)
 const nStones = 11;
 for (let i = 0; i < nStones; i++) {
  if (R() < .08) continue;
  const a = i / nStones * TAU + rr(-.16, .16);
  const d = r * rr(.88, 1.08), sr = rr(5.5, 9.5);
  const sx = Math.cos(a) * d, sy = Math.sin(a) * d;
  const sp = smooth(ngon(7, sr, R(), sr * rr(.7, 1)).map(p => [p[0] + sx, p[1] + sy]));
  dropShadow(L, sp, 6);
  stone(L, sp, sx - sr, sy - sr, sr * 2, sr * 2, pick([[112, 108, 106], [96, 94, 98], [126, 118, 110], [86, 84, 88]]), { top: rr(168, 194), ink: 1.7, hatch: 1, shine: 32 });
  // soot blackening on inner face facing the fire
  fill(L, circle(sx - Math.cos(a) * sr * .42, sy - Math.sin(a) * sr * .42, sr * .45), 'rgba(18,14,14,.5)', mat(168));
 }

 // criss-crossed split firewood logs (raw wood at outer butts, charred black toward centre)
 const nLogs = 5;
 for (let i = 0; i < nLogs; i++) {
  const a = i / nLogs * TAU + rr(-.25, .25);
  const len = rr(20, 28);
  at(L, Math.cos(a) * 6, Math.sin(a) * 6, () => {
   const lg = slab(-4, -3.4, len, 6.8, .5, 2);
   dropShadow(L, lg, 4);
   wood(L, lg, -4, -3.4, len, 6.8, [126, 86, 52], { top: 186 + i * 4, knots: 0, ink: 1.5 });
   // charred blackened tips near the fire centre
   const ch = box(-4, -3.4, len * .48, 6.8, 1.5);
   fill(L, ch, '#1c1618', mat(182, 12));
   ink(L, lg, 1.5);
  }, a);
 }
};
reusableProp('campfirePit', { n: 4, box: 112, turn: TAU });

/* Separated animated/glowing embers bed sprite for PROPS.campfirePit (draw in draw() with glow) */
function campfireEmbersSprite() {
 return spriteLayer(52, 52, L => {
  const g = L.a.createRadialGradient(0, 0, 2, 0, 0, 22);
  g.addColorStop(0, '#fff2b4');
  g.addColorStop(.45, '#ff781c');
  g.addColorStop(1, '#5a120400');
  fill(L, circle(0, 0, 22), g, mat(150, 0, 255));
  for (let i = 0; i < 20; i++) {
   const a = R() * TAU, d = R() * 15, cr = rr(1.8, 4.2), hot = R() < .75;
   fill(L, circle(Math.cos(a) * d, Math.sin(a) * d, cr), hot ? pick(['#ff9428', '#ff5414', '#ffe484']) : '#281a18', mat(162, 0, hot ? 255 : 18));
  }
 }, 43);
}

/* ---- 4. DEFENSIVE BARRICADES (organic sandbag wall + medieval spiked timber barricade) ---- */

/* Realistic staggered, slumped burlap sandbag breastwork with timber retaining stakes (~136 x 56) */
PROPS.sandbagWall = (L, o = {}) => {
 const tones = [[148, 126, 88], [134, 114, 80], [158, 136, 96], [116, 106, 84]];
 // muddy earth footing underneath
 fill(L, slab(-64, -22, 128, 44, 3, 12), 'rgba(54,42,28,.42)', mat(122, 8));

 const drawBag = (x, y, rot, h, scaleX = 1) => at(L, x, y, () => {
  // gravity-settled slumped sack silhouette with pinched tied ears
  const p = smooth([[-17 * scaleX, -5], [-10 * scaleX, -9.5], [0, -10.5], [10 * scaleX, -9], [16 * scaleX, -5], [18 * scaleX, 0], [16 * scaleX, 5.5], [9 * scaleX, 9.5], [0, 10], [-10 * scaleX, 9], [-17 * scaleX, 5], [-18.5 * scaleX, 0]]);
  dropShadow(L, p, 6);
  const c = pick(tones);
  cloth(L, p, -20, -12, 40, 24, c, 95);
  // 3D rounded pillow height gradient
  const gm = L.m.createRadialGradient(-2, -2, 2, 0, 0, 18);
  gm.addColorStop(0, mat(h, 16)); gm.addColorStop(1, mat(h - 38, 6));
  fill(L, p, null, gm);
  // subtle fabric creases & mud smudge
  clipTo(L, p, () => {
   ink(L, line([-10, -3], [0, -5], [10, -2]), 1.1, 'rgba(30,20,12,.3)');
   ink(L, line([-8, 4], [2, 5], [9, 3]), 1, 'rgba(255,240,206,.22)');
  });
  // stitched / tied burlap choke seam near right end
  ink(L, line([11 * scaleX, -6], [13 * scaleX, 0], [11 * scaleX, 6]), 1.7, '#3a2818', mat(h - 8));
  for (const ty of [-3.5, 0, 3.5]) ink(L, line([10 * scaleX, ty], [15 * scaleX, ty + rr(-.5, .5)]), .8, '#e4cca099');
  ink(L, p, 1.7);
 }, rot);

 // bottom mud-settled course (4 bags)
 for (let i = 0; i < 4; i++) {
  drawBag(-45 + i * 30 + rr(-2.5, 2.5), 8 + rr(-2, 2), rr(-.14, .14), 166, rr(.94, 1.06));
 }
 // second offset course (4 bags slightly further back)
 for (let i = 0; i < 4; i++) {
  drawBag(-48 + i * 31 + rr(-2.5, 2.5), -7 + rr(-2, 2), rr(-.14, .14), 188, rr(.94, 1.06));
 }
 // top capping course (3 overlapping bags)
 for (let i = 0; i < 3; i++) {
  drawBag(-32 + i * 32 + rr(-3, 3), 0 + rr(-2, 2), rr(-.12, .12), 214, rr(.96, 1.08));
 }
 // driven wooden retaining stakes behind the breastwork
 for (const sx of [-52, -16, 18, 52]) {
  dropShadow(L, circle(sx, -17, 4.5), 4);
  wood(L, circle(sx, -17, 4.5), sx - 5, -22, 10, 10, [110, 74, 42], { top: 222, knots: 0, ink: 1.6 });
 }
};
reusableProp('sandbagWall', { n: 4, box: [168, 86], turn: 0 });

/* Medieval spiked timber barricade / cheval-de-frise (~140 x 66, spikes point south +y) */
PROPS.spikedBarricade = (L, o = {}) => {
 const oak = pick(TONE.darkwood);
 // A-frame rear support struts
 for (const sx of [-42, 42]) {
  const strut = slab(sx - 4.5, -26, 9, 44, .5, 2);
  dropShadow(L, strut, 7);
  wood(L, strut, sx - 4.5, -26, 9, 44, oak.map(v => v * .88), { top: 174, knots: 0, ink: 1.8 });
 }
 // sharpened wooden pikes jutting forward (+y) at slight organic angles
 for (let i = 0; i < 6; i++) {
  const x = -48 + i * 19.2 + rr(-2, 2);
  at(L, x, 4, () => {
   const pike = poly([[-3.5, -22], [3.5, -22], [3.2, 14], [0, 26], [-3.2, 14]]);
   dropShadow(L, pike, 8);
   wood(L, pike, -4, -22, 8, 48, [132, 92, 54], { top: 204, knots: 0, ink: 1.7 });
   // freshly whittled pale sharpened tip
   const tip = poly([[-2.6, 14], [2.6, 14], [0, 25]]);
   fill(L, tip, '#dfc28e', mat(212, 25));
   ink(L, tip, 1.2);
  }, rr(-.12, .12));
 }
 // heavy rough-hewn main cross-log lashed across the pikes
 const log = slab(-64, -10, 128, 17, 1.1, 5);
 dropShadow(L, log, 12);
 wood(L, log, -64, -10, 128, 17, oak.map(v => v * 1.1), { top: 234, ink: 2.4 });
 // hemp rope lashings & iron binding bands where pikes cross the log
 for (const lx of [-42, -10, 22, 42]) {
  for (let k = -2; k <= 2; k += 2) {
   ink(L, line([lx + k, -11], [lx + k + 1, 8]), 1.6, '#c4a672', mat(240, 15));
  }
  ink(L, box(lx - 4, -11, 8, 19, 1), 1.1, '#261a10');
 }
};
reusableProp('spikedBarricade', { n: 4, box: [176, 102], turn: 0 });

/* ---- 5. IMPROVED CAMP EQUIPMENT (bedroll, field weapon/pack rack, military supply crate) ---- */

/* Traveller's / soldier's bedroll (unrolled canvas & wool blanket with pillow & rolled leather straps: 42 x 74) */
PROPS.bedroll = (L, o = {}) => {
 const col = o.color || pick([[114, 52, 46], [58, 82, 62], [62, 74, 102], [136, 98, 52]]);
 // waxed canvas groundsheet peeking out
 const sheet = slab(-21, -35, 42, 70, 1.6, 3);
 dropShadow(L, sheet, 7);
 cloth(L, sheet, -21, -35, 42, 70, [132, 118, 92], 110);
 ink(L, sheet, 1.8);
 // wool blanket with woven end stripe & soft creases
 const bl = slab(-18, -22, 36, 54, 1.5, 3);
 cloth(L, bl, -18, -22, 36, 54, col, 140);
 const gm = L.m.createLinearGradient(-18, 0, 18, 0);
 gm.addColorStop(0, mat(168, 10)); gm.addColorStop(.5, mat(194, 16)); gm.addColorStop(1, mat(168, 10));
 fill(L, bl, null, gm);
 ink(L, line([-16, 22], [16, 22]), 2.6, '#e2cfa0aa');
 ink(L, line([-16, 26], [16, 26]), 1.4, '#e2cfa088');
 for (let i = 0; i < 3; i++) ink(L, line([rr(-12, 8), rr(-14, 16)], [rr(-6, 14), rr(-10, 18)]), 1.2, 'rgba(18,12,10,.32)');
 ink(L, bl, 1.8);
 // rolled bolster/pillow at head (-y) with leather cinch straps
 const roll = slab(-17, -33, 34, 13, 1, 5);
 dropShadow(L, roll, 4);
 cloth(L, roll, -17, -33, 34, 13, col.map(v => v * 1.18), 55);
 fill(L, roll, null, mat(214, 18));
 ink(L, roll, 1.7);
 for (const sx of [-9, 9]) {
  ink(L, line([sx, -34], [sx, -19]), 3.2, '#4a2e1a', mat(220, 40));
  fill(L, circle(sx, -26, 1.6), rgb(TONE.bronze), mat(224, 200));
 }
};
reusableProp('bedroll', { n: 5, box: [82, 112], turn: TAU });

/* Field A-frame military weapon & shield rack (~108 x 40) */
PROPS.campRack = (L, o = {}) => {
 const oak = pick(TONE.wood);
 // lashed A-frame timber trestle legs
 for (const sx of [-42, 42]) {
  wood(L, slab(sx - 4, -15, 8, 30, .5, 2), sx - 4, -15, 8, 30, oak.map(v => v * .82), { top: 196, knots: 0, ink: 1.7 });
 }
 // resting spears, halberd & kite shield leaning against the crosspole
 for (let x = -32; x <= 32; x += 15) {
  at(L, x, 0, () => {
   wood(L, box(-2, -19, 4, 38, 1), -2, -19, 4, 38, [138, 96, 56], { top: 214, knots: 0, ink: 1.2 });
   fill(L, poly([[0, -24], [4, -14], [-4, -14]]), '#ccd4e2', mat(228, 230));
   ink(L, poly([[0, -24], [4, -14], [-4, -14]]), 1.2);
  }, rr(-.1, .1));
 }
 // top horizontal ridge pole with rope lashings
 const rail = slab(-50, -4, 100, 8, .5, 2);
 dropShadow(L, rail, 9);
 wood(L, rail, -50, -4, 100, 8, oak, { top: 232, knots: 0, ink: 2 });
 for (const sx of [-42, 42]) ink(L, line([sx - 3, -5], [sx + 3, 5]), 2.6, '#c4a874', mat(238));
 // leaning painted round buckler on left end
 at(L, -46, 8, () => {
  dropShadow(L, circle(0, 0, 11), 5);
  wood(L, circle(0, 0, 11), -11, -11, 22, 22, [118, 46, 42], { top: 218, knots: 0, ink: 1.8 });
  iron(L, circle(0, 0, 10.5), 2, 226);
  fill(L, circle(0, 0, 3.6), '#c4ccd8', mat(236, 220));
 });
};
reusableProp('campRack', { n: 4, box: [152, 86], turn: 0 });

/* Weathered military supply crate — closed iron-banded or pry-opened revealing straw & rations (54 x 54) */
PROPS.supplyCrate = (L, o = {}) => {
 const s = 50, h = s / 2, open = o.open ?? (R() < .35), c = pick(TONE.wood);
 const b = box(-h, -h, s, s, 2);
 dropShadow(L, b, 12);
 if (open) {
  // dark open box filled with golden packing straw & provisions
  wood(L, b, -h, -h, s, s, c.map(v => v * .72), { top: 196, ink: 2.2 });
  fill(L, box(-h + 6, -h + 6, s - 12, s - 12, 1), '#281c12', mat(145));
  for (let i = 0; i < 34; i++) {
   const x = rr(-h + 8, h - 8), y = rr(-h + 8, h - 8), a = R() * TAU;
   ink(L, line([x, y], [x + Math.cos(a) * 8, y + Math.sin(a) * 8]), 1.1, pick(['#d8b468', '#b89248', '#e8cc84']), mat(174));
  }
  // wrapped ration parcel & green bottle inside
  fill(L, box(-10, -8, 16, 12, 2), '#c8b488', mat(188)); ink(L, box(-10, -8, 16, 12, 2), 1.3);
  fill(L, circle(9, 6, 5.5), '#3c7a48', mat(190, 220)); ink(L, circle(9, 6, 5.5), 1.3);
  // pried-off lid resting askew over one corner
  at(L, 12, -16, () => {
   const lid = box(-18, -6, 36, 12, 1);
   dropShadow(L, lid, 4);
   wood(L, lid, -18, -6, 36, 12, c.map(v => v * 1.08), { top: 220, knots: 0, ink: 1.6 });
  }, .24);
 } else {
  PROPS.crate(L, { size: s, color: c });
  // forged iron corner braces & stencilled military chevron
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
   const bx = sx > 0 ? h - 10 : -h + 1, by = sy > 0 ? h - 10 : -h + 1;
   fill(L, box(bx, by, 9, 9, 1), rgb(TONE.iron, .72), mat(214, 185));
   ink(L, box(bx, by, 9, 9, 1), 1.2);
  }
  ink(L, line([-8, 2], [0, -7], [8, 2]), 2.6, 'rgba(32,20,16,.55)');
 }
};
reusableProp('supplyCrate', { n: 5, box: 96, turn: TAU });

registerAssetPart("militaryTent","tentCanopySprite", o => () => tentCanopySprite(o.style));
registerAssetPart("campfirePit","campfireEmbersSprite", o => () => campfireEmbersSprite());
