/* ============================================================================
   COOPERED TAVERN KEGS AND BARRELS — REFINED
   (prototypes/asset-bank/gemini-refinement/modules/barrels-refined.js)
   True bulging coopered barrel silhouette (narrow chime ends, fuller bilge),
   curved individual oak staves with cylindrical lighting & height relief,
   taut structural iron hoops, bung/tap details, and 6 distinct reusable types:
     1. smallAleKeg      — compact horizontal ale keg
     2. largeBeerCask    — heavy full-size tun/hogshead beer cask
     3. cradledKeg       — horizontal cask in notched oak stillage cradle
     4. tappedTavernKeg  — cradled tavern keg with brass spigot & catch bucket
     5. uprightBarrel    — coopered upright storage barrel with recessed head
     6. weatheredBarrel  — damaged/rotting barrel with sprung hoop & puddle
   ========================================================================== */

/* Shared coopered horizontal barrel core painter.
   Draws around 0,0 with long axis horizontal (chime ends at ±hl, bilge half-height = hb, end half-height = he). */
function paintCooperedCask(L, o = {}) {
 const hl = o.hl || 34;          // half length
 const hb = o.hb || 23;          // bilge (middle) half-height
 const he = o.he || 15.5;        // end chime half-height
 const nStaves = o.staves || 7;
 const baseTone = o.color || pick([[136, 90, 52], [122, 78, 44], [148, 102, 60], [112, 72, 42], [128, 86, 50]]);
 const hoops = o.hoops || [-.84, -.44, .44, .84];

 // Smooth bulging coopered outline: parabolic bilge curve from narrower chime ends to fuller middle
 const curveY = (x, s) => s * (he + (hb - he) * (1 - (x / hl) * (x / hl)));
 const outlinePts = [];
 for (let i = 0; i <= 12; i++) { const x = lerp(-hl, hl, i / 12); outlinePts.push([x, curveY(x, -1)]); }
 for (let i = 12; i >= 0; i--) { const x = lerp(-hl, hl, i / 12); outlinePts.push([x, curveY(x, 1)]); }
 const body = poly(outlinePts);

 dropShadow(L, body, o.shadowBlur || 13);
 fill(L, body, rgb(baseTone, .55), mat(150, 24));

 clipTo(L, body, () => {
  // Draw individual curved oak staves following the bulging bilge contour
  for (let i = 0; i < nStaves; i++) {
   const u0 = -1 + (2 * i) / nStaves;
   const u1 = -1 + (2 * (i + 1)) / nStaves;
   const um = (u0 + u1) / 2; // -1 at top edge, 0 at sunlit crest, +1 at bottom shaded flank
   // Cylindrical shading: crest brightest & highest, flanks darker & lower
   const cyl = Math.cos(um * Math.PI * .46);
   const shade = (.66 + .44 * cyl) * (um < 0 ? 1.06 : .94) * rr(.94, 1.06);
   const topH = Math.round(154 + 78 * cyl);

   const sPts = [];
   for (let k = 0; k <= 8; k++) { const x = lerp(-hl - 2, hl + 2, k / 8); sPts.push([x, curveY(x, u0)]); }
   for (let k = 8; k >= 0; k--) { const x = lerp(-hl - 2, hl + 2, k / 8); sPts.push([x, curveY(x, u1)]); }
   const sp = poly(sPts);
   fill(L, sp, rgb(baseTone, shade), mat(topH, 32));

   // Fine longitudinal oak wood grain curves following the stave contour
   for (let g = 0; g < 3; g++) {
    const ug = lerp(u0 + .06, u1 - .06, R());
    const x0 = rr(-hl, -hl * .1), x1 = rr(hl * .1, hl);
    const xm = (x0 + x1) / 2;
    const gr = line([x0, curveY(x0, ug)], [xm, curveY(xm, ug)], [x1, curveY(x1, ug)]);
    ink(L, gr, rr(.5, 1.0), R() < .6 ? 'rgba(26,14,8,.34)' : 'rgba(255,228,180,.18)');
   }
   // Crisp recessed stave seam groove
   if (i > 0) {
    const seamPts = [];
    for (let k = 0; k <= 8; k++) { const x = lerp(-hl - 1, hl + 1, k / 8); seamPts.push([x, curveY(x, u0)]); }
    ink(L, line(...seamPts), 1.35, 'rgba(18,10,6,.72)', mat(topH - 32, 6));
   }
  }

  // Soft cylindrical volume highlight along upper-middle crest & deep underside occlusion
  const gradA = L.a.createLinearGradient(0, -hb, 0, hb);
  gradA.addColorStop(0, 'rgba(14,8,6,.26)');
  gradA.addColorStop(.32, 'rgba(255,232,190,.16)');
  gradA.addColorStop(.68, 'rgba(16,10,6,.10)');
  gradA.addColorStop(1, 'rgba(10,6,6,.48)');
  L.a.fillStyle = gradA; L.a.fill(body);

  // Subtle recessed end chime bevels at left & right tips
  for (const sx of [-1, 1]) {
   const ex = sx * (hl - 2.6);
   ink(L, line([ex, -he - 2], [ex, he + 2]), 2.6, 'rgba(16,10,6,.55)', mat(146));
  }

  // Optional chalked brewer's cooper mark on large casks
  if (o.chalkMark) {
   ink(L, line([-6, -5], [6, 5]), 1.3, 'rgba(240,232,212,.42)');
   ink(L, line([6, -5], [-6, 5]), 1.3, 'rgba(240,232,212,.42)');
   ink(L, circle(0, 0, 7), 1, 'rgba(240,232,212,.34)');
  }

  // Optional damp aging/ale stain around bung
  if (o.weathered) {
   const st = circle(rr(-6, 6), rr(-4, 4), hb * .42);
   fill(L, st, 'rgba(32,24,18,.32)', mat(178, 14));
  }

  // Structurally believable taut forged iron hoops curving around the cylindrical belly
  const hoopW = o.hoopW || 2.8;
  for (const hxFrac of hoops) {
   const hx = hxFrac * hl;
   const yh = curveY(hx, 1) + 1;
   // Slight perspective arc: hoops near the ends curve subtly away from centre
   const bow = hxFrac * 3.2;
   const hp = new Path2D();
   hp.moveTo(hx - bow * .4, -yh);
   hp.quadraticCurveTo(hx + bow, 0, hx - bow * .4, yh);
   // dark iron rim + forged steel sheen + subtle top specular catchlight
   ink(L, hp, hoopW + 2.2, INK, mat(190, 90));
   ink(L, hp, hoopW, o.rusty ? '#5c463c' : '#505664', mat(232, 195));
   const hi = new Path2D();
   hi.moveTo(hx - bow * .15, -yh * .62);
   hi.quadraticCurveTo(hx + bow * .85, -yh * .12, hx + bow * .55, yh * .2);
   ink(L, hi, hoopW * .42, o.rusty ? 'rgba(196,138,98,.42)' : 'rgba(218,228,244,.52)');
   // tiny rivet head near crest
   fill(L, circle(hx + bow * .5, -yh * .24, 1.3), o.rusty ? '#8c6854' : '#aeb6c8', mat(238, 210));
  }
 });

 // Top wooden bung stopper (recessed with dark collar & cork/oak plug)
 if (o.bung !== false) {
  const bx = o.bungX ?? rr(-5, 5), by = o.bungY ?? -3;
  fill(L, circle(bx, by, 4.2), '#241610', mat(196, 30));
  fill(L, circle(bx, by, 2.8), '#a87c4a', mat(232, 45));
  ink(L, circle(bx, by, 4.2), 1.1);
 }

 // Crisp outer ink silhouette (moderate weight, never cartoon-thick)
 ink(L, body, 2.3);
}

/* 1. Small horizontal ale keg (~54 x 38) */
PROPS.smallAleKeg = (L, o = {}) => {
 paintCooperedCask(L, {
  hl: 26, hb: 17.5, he: 12, staves: 6,
  hoops: [-.82, -.40, .40, .82], hoopW: 2.3,
  shadowBlur: 10, color: o.color
 });
};
reusableProp('smallAleKeg', { n: 5, box: [88, 70], turn: TAU });

/* 2. Large full-size beer cask / hogshead (~88 x 58) */
PROPS.largeBeerCask = (L, o = {}) => {
 paintCooperedCask(L, {
  hl: 43, hb: 27.5, he: 18.5, staves: 8,
  hoops: [-.86, -.58, -.28, .28, .58, .86], hoopW: 3.1,
  chalkMark: true, shadowBlur: 16, color: o.color
 });
};
reusableProp('largeBeerCask', { n: 4, box: [126, 96], turn: 0 });

/* 3. Horizontal keg resting securely in a notched oak stillage cradle (~76 x 54) */
PROPS.cradledKeg = (L, o = {}) => {
 const crTone = [92, 58, 34];
 // twin notched oak cradle beams & cross-tie rails underneath the cask
 for (const cx of [-20, 20]) {
  const beam = slab(cx - 5, -26, 10, 52, .5, 2);
  dropShadow(L, beam, 8);
  wood(L, beam, cx - 5, -26, 10, 52, crTone, { top: 168, knots: 0, ink: 1.7 });
 }
 // chock wedges visible peeking at sides
 for (const cx of [-20, 20]) for (const sy of [-1, 1]) {
  const ch = box(cx - 4, sy * 22 - 3, 8, 6, 1);
  wood(L, ch, cx - 4, sy * 22 - 3, 8, 6, [122, 82, 48], { top: 182, knots: 0, ink: 1.3 });
 }
 paintCooperedCask(L, {
  hl: 35, hb: 22.5, he: 15.5, staves: 7,
  hoops: [-.84, -.44, .44, .84], hoopW: 2.7,
  shadowBlur: 12, color: o.color
 });
};
reusableProp('cradledKeg', { n: 4, box: [118, 92], turn: 0 });

/* 4. Tapped tavern keg on wooden cradle with brass spigot, drip stain & catch pail (~96 x 56) */
PROPS.tappedTavernKeg = (L, o = {}) => {
 // subtle dark ale drip puddle beneath the tap spout (+x end)
 fill(L, circle(42, 2, 9), 'rgba(72,42,16,.34)', mat(142, 130));
 // small coopered wooden catch bucket sitting under the tap
 at(L, 42, 4, () => {
  dropShadow(L, circle(0, 0, 8), 5);
  wood(L, circle(0, 0, 8), -8, -8, 16, 16, [112, 74, 44], { top: 172, knots: 0, ink: 1.5 });
  fill(L, circle(0, 0, 5.6), '#5a3012', mat(152, 175));
  iron(L, circle(0, 0, 7.6), 1.4, 180);
 });
 // cradled cask body
 PROPS.cradledKeg(L, { color: o.color });
 // recognizable forged brass tap spigot & turned T-handle extending from right chime
 bronze(L, line([33, 0], [45, 0]), 4.4, 218);
 bronze(L, line([41, -6.5], [41, 6.5]), 2.6, 232);
 fill(L, circle(41, 0, 2.8), rgb(TONE.gold, .95), mat(236, 220));
 ink(L, circle(41, 0, 2.8), 1.1);
 // small dark pouring nozzle tip
 fill(L, circle(45, 0, 2), '#18100c', mat(160));
};
reusableProp('tappedTavernKeg', { n: 4, box: [142, 94], turn: 0 });

/* 5. Refined upright coopered storage barrel (radius 24, recessed oak head planks, projecting chime rim) */
PROPS.uprightBarrel = (L, o = {}) => {
 const r = o.r || 24;
 const c = o.color || pick([[136, 90, 52], [118, 76, 44], [148, 102, 58], [108, 70, 42], [126, 84, 48]]);
 dropShadow(L, circle(0, 0, r), 12);

 // Outer bulging barrel shoulder rim (projecting stave ends / chime)
 wood(L, circle(0, 0, r), -r, -r, r * 2, r * 2, c.map(v => v * .78), { top: 204, knots: 0, ink: 2.2 });
 // Forged iron chime hoop hugging the outer edge
 iron(L, circle(0, 0, r - 1.5), 3.4, 218);

 // Recessed circular oak barrel head (distinct lower height = 176 so directional light catches the inner lip!)
 const hr = r - 4.8;
 fill(L, circle(0, 0, hr), '#18100c', mat(164));
 clipTo(L, circle(0, 0, hr), () => {
  const n = 5;
  for (let i = 0; i < n; i++) {
   const w = (hr * 2) / n;
   const q = [-hr + i * w, -hr, w - .7, hr * 2];
   wood(L, box(...q), ...q, c.map(v => v * rr(.92, 1.08)), { top: 176, ink: 1.3, knots: .25 });
  }
  // Inner rim cast shadow onto recessed head
  ink(L, circle(1.2, 1.5, hr), 3.2, 'rgba(12,6,4,.48)');
 });
 ink(L, circle(0, 0, hr), 1.6, INK);
 // Wooden bung plug or iron vent peg on the barrel head
 const bx = rr(-hr * .45, hr * .45), by = rr(-hr * .4, hr * .4);
 fill(L, circle(bx, by, 3.2), '#261810', mat(168));
 fill(L, circle(bx, by, 2.1), '#b68a52', mat(188, 35));
 ink(L, circle(0, 0, r), 2.3);
};
reusableProp('uprightBarrel', { n: 6, box: 92, turn: TAU, vary: .06, sizeBy: ['r', 24, 24] });

/* 6. Weathered / damaged barrel (cracked stave, sprung rusty hoop, damp stain & moss) */
PROPS.weatheredBarrel = (L, o = {}) => {
 const horiz = o.horizontal ?? (R() < .55);
 // dark damp leak puddle underneath
 fill(L, smooth(ngon(9, 26, R(), 20).map(p => [p[0] + 6, p[1] + 8])), 'rgba(34,44,32,.36)', mat(142, 110));
 if (horiz) {
  paintCooperedCask(L, {
   hl: 32, hb: 21, he: 14.5, staves: 7,
   hoops: [-.84, -.42, .46], hoopW: 2.6,
   rusty: true, weathered: true, bung: false,
   color: [102, 74, 52], shadowBlur: 12
  });
  // sprung / detached rusty iron hoop resting askew on the right end
  const sp = new Path2D();
  sp.moveTo(24, -17); sp.quadraticCurveTo(36, 2, 22, 19);
  ink(L, sp, 3.4, INK, mat(174));
  ink(L, sp, 2.2, '#684c40', mat(198, 120));
  // stove-in splintered stave crack
  crack(L, -8, -4, 24, .35, 2.0);
  fill(L, poly([[-4, -2], [8, -5], [11, 2], [-1, 4]]), '#140e0e', mat(126));
 } else {
  PROPS.uprightBarrel(L, { r: 23, color: [98, 72, 50] });
  // smashed stave gap & dark interior hole on top
  const hole = smooth([[-9, -4], [2, -10], [10, -2], [6, 9], [-7, 7]]);
  fill(L, hole, '#120c0e', mat(112));
  ink(L, hole, 1.8);
  // splintered plank shard lying beside the rim
  at(L, 16, 14, () => {
   const sh = poly([[-12, -3], [12, -2], [9, 3], [-10, 3]]);
   dropShadow(L, sh, 4);
   wood(L, sh, -12, -3, 24, 6, [112, 82, 56], { top: 184, knots: 0, ink: 1.4 });
  }, .45);
 }
 // small creeping damp moss spot on aged wood
 for (let i = 0; i < 3; i++) {
  fill(L, circle(rr(-14, 14), rr(-10, 10), rr(2.5, 5)), 'rgba(72,102,52,.78)', mat(212, 12));
 }
};
reusableProp('weatheredBarrel', { n: 5, box: [118, 94], turn: TAU });
