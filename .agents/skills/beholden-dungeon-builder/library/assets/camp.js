/* ============================================================================
   WOODLAND CAMP REFINED ASSETS
   (library/assets/camp.js)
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
 const pal = TENT_PALETTES[o.style] || TENT_PALETTES[pick(['undyed', 'olive', 'crimson', 'patched'])], c = pal.base;
 const hw = 78, hh = 43, seams = [-66, -22, 22, 66];
 // the doorway at the east end: trodden shadow under the ridge, and both flaps thrown wide and staked open
 const door = poly([[70, -30], [84, -15], [87, 0], [84, 15], [70, 30]]);
 fill(L, door, 'rgba(22,14,14,.86)', mat(96, 5));
 for (const s of [-1, 1]) {
  const fl = poly([[70, s * 41], [71, s * 24], [82, s * 13], [99, s * 25], [93, s * 38]]);
  dropShadow(L, fl, 6); fill(L, fl, rgb(c, s < 0 ? 1.12 : .94), mat(168, 12));
  clipTo(L, fl, () => { fill(L, poly([[82, s * 13], [99, s * 25], [94, s * 27], [80, s * 18]]), rgb(pal.trim, .95)); ink(L, line([72, s * 34], [84, s * 28], [95, s * 27]), 1.5, 'rgba(30,16,12,.5)'); ink(L, line([72, s * 39], [82, s * 35], [92, s * 34]), 1.2, 'rgba(30,16,12,.36)') });
  ink(L, fl, 2); fill(L, circle(97, s * 26, 2.2), '#d8b070', mat(196, 160)); ink(L, circle(97, s * 26, 2.2), 1.1);
 }
 // eaves sag between the guy ropes; the ridge runs out over the door
 const eave = s => { const q = [[-73, 0], [-74, s * hh]]; for (let i = 0; i < 3; i++) for (const [k, d] of [[0, 0], [.25, 2.6], [.5, 3.6], [.75, 2.6]]) q.push([seams[i] + 44 * k, s * (hh + 1 - d)]); q.push([66, s * (hh + 1)], [73, s * hh], [76, s * 20], [hw + 2, 0]); return q };
 const whole = poly([...eave(-1), ...eave(1).slice(0, -1).reverse()]);
 dropShadow(L, whole, 18);
 for (const s of [-1, 1]) {
  const p = poly(eave(s)), k = s < 0 ? 1.1 : .82;
  const gm = L.m.createLinearGradient(0, 0, 0, s * hh); gm.addColorStop(0, mat(248, 20)); gm.addColorStop(1, mat(150, 10));
  fill(L, p, rgb(c, k), gm);
  clipTo(L, p, () => {
   // each breadth of canvas bellies between its seams: flat shade toward the eave and along one side
   for (let i = 0; i < 3; i++) {
    const a = seams[i], b = seams[i + 1], q = new Path2D(); q.moveTo(a, s * hh * .5); q.quadraticCurveTo((a + b) / 2, s * hh * .86, b, s * hh * .5); q.lineTo(b, s * 50); q.lineTo(a, s * 50); q.closePath(); fill(L, q, 'rgba(52,28,18,.17)');
    fill(L, poly([[b - 1, 0], [b - 9, s * hh * .4], [b - 12, s * 50], [b, s * 50]]), 'rgba(40,20,16,.15)');
    fill(L, poly([[a + 2, 0], [a + 8, 0], [a + 5, s * hh * .7]]), 'rgba(255,244,214,.2)');
    for (const u of [.24, .5, .77]) { const x = a + (b - a) * u, f = new Path2D(); f.moveTo(x + rr(-2, 2), s * rr(5, 10)); f.quadraticCurveTo(x + rr(-4, 4), s * 18, x + (u - .5) * 14, s * rr(24, 34)); ink(L, f, 1.3, 'rgba(38,20,16,.42)', mat(192, 10)) }
   }
   // seams, stitched on both sides
   for (const x of seams) { ink(L, line([x, 0], [x, s * 48]), 2, 'rgba(34,18,14,.8)', mat(196, 10)); for (let y = 4; y < hh; y += 4.6) for (const d of [-2.8, 2.8]) ink(L, line([x + d, s * y], [x + d, s * (y + 2)]), .9, 'rgba(34,18,14,.55)') }
   const e = eave(s).slice(1, -1); ink(L, line(...e), 12, 'rgba(34,18,14,.75)'); ink(L, line(...e), 9.4, rgb(pal.trim, k), mat(164, 14));
   for (let i = 0; i < 3; i++) { const x = rr(-64, 58), r = rr(5, 10), q = smooth(ngon(8, r, R(), r * .5).map(v => [x + v[0] * rr(.7, 1.2), s * (hh - 10) + v[1]])); fill(L, q, pal.mud) }
   if (pal.patch && s > 0) for (const [x, y, w, h, t] of [[-48, 12, 19, 13, .1], [32, 16, 15, 12, -.14]]) at(L, x, y, () => { const q = box(-w / 2, -h / 2, w, h, 1.5); fill(L, q, rgb(pal.patch), mat(206, 10)); ink(L, q, 1.5); for (let i = -w / 2 + 2; i < w / 2; i += 3.4) for (const d of [-1, 1]) ink(L, line([i, d * (h / 2 - 1.6)], [i, d * (h / 2 + 1.8)]), .9, '#2a1a14') }, t);
  });
  ink(L, p, 2.1);
 }
 // leather ridge strap, laced down, over the two pole heads
 ink(L, line([-74, 0], [hw + 3, 0]), 8, INK, mat(242)); ink(L, line([-73, 0], [hw + 2, 0]), 5.2, rgb(pal.trim, 1.02), mat(252, 32)); ink(L, line([-71, -1.4], [hw, -1.4]), 1.1, 'rgba(255,240,208,.5)');
 for (let x = -58; x < 74; x += 11) ink(L, line([x - 1.6, -5], [x + 1.6, 5]), 1.5, '#e4cc98', mat(250, 10));
 for (const x of [-73, hw + 2]) { const q = circle(x, 0, 5); dropShadow(L, q, 5); fill(L, q, 'rgb(158,108,62)', mat(255, 40)); ink(L, circle(x, 0, 2.2), .9, '#4a2a16'); ink(L, q, 1.8) }
 for (const x of [-64, -22, 22, 64]) for (const s of [-1, 1]) { fill(L, circle(x, s * (hh - 3), 2.4), rgb(TONE.bronze, 1.2), mat(174, 190)); ink(L, circle(x, s * (hh - 3), 2.4), 1.1) }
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
 const col = o.color || pick([[136, 58, 50], [70, 100, 74], [72, 88, 122], [160, 116, 62]]), hem = [226, 206, 164];
 // waxed canvas mat, its foot still half rolled
 const mat0 = slab(-22, -36, 44, 70, 1, 4);
 dropShadow(L, mat0, 6); fill(L, mat0, 'rgb(150,132,98)', mat(120, 12)); ink(L, box(-19.4, -33.4, 38.8, 64, 2), 1, '#4a3a2890'); ink(L, mat0, 2);
 const roll = box(-23, 27, 46, 9, 4);
 dropShadow(L, roll, 6); fill(L, roll, 'rgb(172,152,114)', mat(170, 14)); clipTo(L, roll, () => { fill(L, box(-24, 32, 48, 6), 'rgba(40,24,14,.34)'); ink(L, line([-22, 29.6], [22, 29.6]), 1, '#f0dcb080') }); ink(L, roll, 1.9);
 for (const x of [-10, 10]) { ink(L, line([x, 26], [x, 37]), 5, INK, mat(180)); ink(L, line([x, 26], [x, 37]), 3, '#7a4a2a', mat(190, 40)); const b = box(x - 2.6, 29, 5.2, 4.4, 1); ink(L, b, 1.6, '#d0a050', mat(204, 200)) }
 // pillow: a stuffed sack, dented by a head
 const pl = smooth([[-17, -33], [-8, -34.5], [0, -33.6], [9, -34.6], [17, -33], [18, -26], [17, -19], [8, -18], [0, -18.6], [-8, -17.8], [-17, -19], [-18, -26]]);
 dropShadow(L, pl, 7); fill(L, pl, 'rgb(222,206,172)', mat(204, 10)); clipTo(L, pl, () => { const d = new Path2D(); d.ellipse(1, -25, 9, 4.6, 0, 0, TAU); fill(L, d, 'rgba(92,66,44,.3)', mat(178, 6)); for (const s of [-1, 1]) for (const k of [-3, 0, 3]) ink(L, line([s * 17, -26 + k * 1.6], [s * rr(10.5, 13), -26 + k]), 1.1, '#5a4430b0') }); ink(L, pl, 1.9);
 // blanket, thrown back at one corner to show its lining
 const bl = smooth([[-20, -14], [-6, -15], [8, -14.4], [20, -12], [20.6, 4], [19.4, 18], [20.4, 29], [7, 30], [-7, 29], [-20.4, 30], [-19.4, 15], [-20.6, 0]]);
 dropShadow(L, bl, 7); fill(L, bl, rgb(col), mat(176, 10));
 clipTo(L, bl, () => {
  for (const [y, w] of [[17, 3.4], [22.4, 1.8], [12.6, 1.8]]) ink(L, line([-22, y], [0, y + .8], [22, y]), w, rgb(hem, .92));
  for (const [x, y, X, Y, b] of [[-12, -6, -15, 14, 4], [4, -4, 1, 20, -5], [13, 0, 15, 22, 3], [-4, 6, -8, 27, 3]]) { const q = new Path2D(); q.moveTo(x, y); q.quadraticCurveTo((x + X) / 2 + b, (y + Y) / 2, X, Y); ink(L, q, 1.7, 'rgba(18,8,12,.55)', mat(158, 6)); L.a.save(); L.a.translate(-1.6, 0); ink(L, q, 1.1, 'rgba(255,232,200,.3)'); L.a.restore() }
 });
 ink(L, bl, 2);
 const f = smooth([[-20.4, -15], [-4, -16], [12, -15.4], [20.6, -13], [20.4, 2], [12, -1.6], [2, -6], [-10, -7.2], [-20.6, -7]]);
 dropShadow(L, f, 5); fill(L, f, rgb(hem), mat(196, 8)); clipTo(L, f, () => { ink(L, line([-20, -9.6], [-9, -9.8], [3, -8.6], [13, -4.2], [20, -.8]), 1.2, rgb(col, .9)) }); ink(L, f, 1.8);
};
reusableProp('bedroll', { n: 5, box: [82, 112], turn: .08 });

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
