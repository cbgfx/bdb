/* ============================================================================
   RESIDENTIAL FURNITURE  (library/assets/residential.js)
   Complements canonical PROPS: bed, roundTable, longTable, chair, stool, rug,
   dresser, chest, bookshelf. All props drawn around 0,0 at 60 units = 5 ft.
   ========================================================================== */

/* Double bed (2 x 2 squares: 108 x 118), head at top */
PROPS.doubleBed = (L, o = {}) => {
 const w = o.w || 108, h = o.h || 118, hw = w / 2, hh = h / 2;
 const wc = o.wood || pick(TONE.wood), cc = o.color || [118, 44, 54];
 const frame = box(-hw, -hh, w, h, 4);
 dropShadow(L, frame, 20);
 wood(L, frame, -hw, -hh, w, h, wc, { top: 170, ink: 3 });
 // mattress & sheet
 const matR = box(-hw + 6, -hh + 8, w - 12, h - 14, 5);
 fill(L, matR, '#dfd4be', mat(188));
 ink(L, matR, 1.8);
 // twin plump pillows
 for (const sx of [-1, 1]) {
  const px = sx * (hw * .43), pw = hw * .72;
  const pil = smooth([[px - pw / 2, -hh + 14], [px, -hh + 11], [px + pw / 2, -hh + 14], [px + pw / 2 + 2, -hh + 26], [px + pw / 2 - 1, -hh + 36], [px, -hh + 38], [px - pw / 2 + 1, -hh + 36], [px - pw / 2 - 2, -hh + 26]]);
  dropShadow(L, pil, 4);
  fill(L, pil, '#f2ead8', mat(224));
  ink(L, pil, 1.7);
  ink(L, line([px - pw * .3, -hh + 25], [px + pw * .3, -hh + 25]), 1, '#b8a99080');
 }
 // quilted blanket with folds and trim
 const q = slab(-hw + 4, -hh + 44, w - 8, h - 46, 2, 5);
 cloth(L, q, -hw + 4, -hh + 44, w - 8, h - 46, cc, 340);
 ink(L, box(-hw + 11, -hh + 51, w - 22, h - 60, 3), 1.8, o.trim || '#d8b064');
 for (let i = 0; i < 6; i++) {
  ink(L, line([rr(-hw + 12, hw - 22), rr(-hh + 54, hh - 16)], [rr(-hw + 20, hw - 12), rr(-hh + 58, hh - 10)]), 1.5, '#00000042', mat(126));
 }
 ink(L, q, 2.2);
 // turned-down top sheet fold
 const fold = slab(-hw + 4, -hh + 39, w - 8, 13, 1.4, 4);
 fill(L, fold, '#ece0c6', mat(208));
 ink(L, fold, 1.8);
 // carved headboard & footboard posts
 wood(L, box(-hw - 3, -hh - 4, w + 6, 10, 3), -hw - 3, -hh - 4, w + 6, 10, wc.map(v => v * .9), { top: 230, ink: 2.4 });
 for (const sx of [-1, 1]) {
  fill(L, circle(sx * (hw - 2), -hh + 1, 5.5), rgb(wc, 1.1), mat(242, 40));
  ink(L, circle(sx * (hw - 2), -hh + 1, 5.5), 1.8);
 }
};
reusableProp('doubleBed', { n: 4, box: [152, 162], turn: 0 });

/* Noble four-poster canopy bed (2 x 2.2 squares: 116 x 128) */
PROPS.fourPosterBed = (L, o = {}) => {
 const w = o.w || 116, h = o.h || 128, hw = w / 2, hh = h / 2;
 const wc = o.wood || [92, 54, 34], cc = o.color || [112, 32, 56];
 PROPS.doubleBed(L, { w: w - 8, h: h - 10, wood: wc, color: cc, trim: '#e6c26c' });
 // ornate canopy rail frame & gathered corner drapes
 const rail = box(-hw, -hh, w, h, 3);
 ink(L, rail, 6, INK, mat(238));
 ink(L, rail, 3.6, rgb(wc, 1.15), mat(246, 55));
 bronze(L, box(-hw + 4, -hh + 4, w - 8, h - 8, 2), 1.8, 248);
 for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
  const px = sx * hw, py = sy * hh;
  // gathered curtain fabric at each corner post
  const dr = smooth([[px, py], [px - sx * 16, py + sy * 4], [px - sx * 12, py - sy * 12], [px - sx * 3, py - sy * 16]]);
  cloth(L, dr, Math.min(px, px - sx * 18), Math.min(py, py - sy * 18), 20, 20, cc.map(v => v * 1.15), 40);
  ink(L, dr, 1.6);
  // carved finial post
  dropShadow(L, circle(px, py, 8.5), 6);
  wood(L, circle(px, py, 8.5), px - 9, py - 9, 18, 18, wc.map(v => v * 1.1), { top: 250, knots: 0, ink: 2.2 });
  fill(L, circle(px, py, 3.5), rgb(TONE.gold), mat(255, 225));
  ink(L, circle(px, py, 3.5), 1.2);
 }
};
reusableProp('fourPosterBed', { n: 3, box: [164, 176], turn: 0 });

/* Timber bunk bed with side ladder (1 x 2 squares: 66 x 118) */
PROPS.bunkBed = (L, o = {}) => {
 const wc = o.wood || pick(TONE.wood), cc = o.color || [78, 92, 66];
 PROPS.bed(L, { color: cc });
 // heavy corner bunk posts rising above top bunk
 for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
  const q = [sx * 33 - 5, sy * 58 - 5, 10, 10];
  wood(L, box(...q, 2), ...q, wc.map(v => v * .9), { top: 248, knots: 0, ink: 2.1 });
 }
 // side guard rail on left & short wooden ladder on right
 wood(L, box(-35, -48, 6, 96, 2), -35, -48, 6, 96, wc, { top: 242, knots: 0, ink: 1.8 });
 const lx = 33;
 dropShadow(L, box(lx - 1, -24, 12, 46, 2), 6);
 for (const ry of [-22, -8, 6, 20]) {
  wood(L, box(lx - 1, ry - 2.5, 12, 5, 1), lx - 1, ry - 2.5, 12, 5, wc.map(v => v * 1.1), { top: 232, knots: 0, ink: 1.4 });
 }
 wood(L, box(lx + 7, -26, 4.5, 52, 1), lx + 7, -26, 4.5, 52, wc.map(v => v * .88), { top: 240, knots: 0, ink: 1.6 });
};
reusableProp('bunkBed', { n: 4, box: [118, 158], turn: 0 });

/* Tall oak wardrobe against a wall (wall at top, doors face down: 112 x 44) */
PROPS.wardrobe = (L, o = {}) => {
 const w = o.w || 112, d = 44, hw = w / 2, hd = d / 2;
 const c = o.color || pick(TONE.darkwood);
 const b = box(-hw, -hd, w, d, 3);
 dropShadow(L, b, 18);
 // bevelled cornice top surface
 wood(L, b, -hw, -hd, w, d, c, { top: 232, ink: 2.8 });
 const topInset = box(-hw + 7, -hd + 6, w - 14, d - 12, 2);
 wood(L, topInset, -hw + 7, -hd + 6, w - 14, d - 12, c.map(v => v * 1.12), { top: 244, ink: 1.8, knots: .2 });
 // subtle centre door seam & twin brass handles at front lip
 ink(L, line([0, hd - 7], [0, hd]), 2, INK, mat(200));
 for (const sx of [-1, 1]) {
  fill(L, circle(sx * 9, hd - 2, 3.2), rgb(TONE.bronze, 1.1), mat(246, 220));
  ink(L, circle(sx * 9, hd - 2, 3.2), 1.3);
 }
 ink(L, b, 2.8);
};
reusableProp('wardrobe', { n: 4, box: [152, 86], turn: 0 });

/* Carved wooden cabinet / sideboard (86 x 38) */
PROPS.cabinet = (L, o = {}) => {
 const w = o.w || 86, d = 38, hw = w / 2, hd = d / 2;
 const c = o.color || pick(TONE.wood);
 const b = box(-hw, -hd, w, d, 3);
 dropShadow(L, b, 14);
 wood(L, b, -hw, -hd, w, d, c, { top: 204, ink: 2.5 });
 // decorative inlaid panel & runner cloth
 const p = box(-hw + 8, -hd + 6, w - 16, d - 12, 2);
 ink(L, p, 1.5, '#2b180e99', mat(190));
 if (R() < .65) {
  const runner = slab(-20, -hd + 3, 40, d - 6, 1, 2);
  cloth(L, runner, -20, -hd + 3, 40, d - 6, o.cloth || [126, 48, 56], 60);
  ink(L, runner, 1.4);
 }
 // brass corner studs & small ceramic vase
 for (const sx of [-1, 1]) {
  fill(L, circle(sx * (hw - 6), 0, 2.2), rgb(TONE.bronze, 1.1), mat(218, 200));
 }
 const vx = rr(-hw + 16, hw - 16);
 fill(L, circle(vx, 0, 6.5), '#748e98', mat(220, 140));
 ink(L, circle(vx, 0, 6.5), 1.5);
 fill(L, circle(vx, 0, 3), '#242e34', mat(170));
};
reusableProp('cabinet', { n: 4, box: [126, 78], turn: 0 });

/* Small bedside / end table (round or square, ~36 units) */
PROPS.sideTable = (L, o = {}) => {
 const r = o.r || 19, c = o.color || pick(TONE.wood), round = o.shape !== 'square';
 const at0 = k => round ? circle(0, 0, r * k) : box(-r * k, -r * k, r * 2 * k, r * 2 * k, 3), p = at0(1);
 dropShadow(L, p, 10);
 clipTo(L, p, () => { for (let i = 0; i < 4; i++) { const q = [-r, -r + i * r / 2, r * 2, r / 2 - .4]; wood(L, box(...q), ...q, c, { top: 184, ink: 1.1, knots: .3 }) } });
 // raised, darker moulding round the edge
 ink(L, at0(.93), r * .15, rgb(c, .72), mat(210, 60)); ink(L, at0(.85), 1.1, '#1c0f0ab0'); const hi = round ? arcLine(0, 0, r * .95, -2.95, -1.35) : line([-r * .93, r * .8], [-r * .93, -r * .93], [r * .8, -r * .93]); ink(L, hi, 1.1, '#ffe6bd88'); ink(L, p, 2.2);
 // lace mat and a lit candle in its dish
 const lace = smooth(ngon(28, r * .56).map((v, i) => [v[0] * (i % 2 ? .88 : 1.05), v[1] * (i % 2 ? .88 : 1.05)])); fill(L, lace, '#e4dac2', mat(194, 18)); ink(L, lace, .8, '#7a6a50'); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; fill(L, circle(Math.cos(a) * r * .43, Math.sin(a) * r * .43, r * .035), '#6a4a30') }
 fill(L, circle(0, 0, r * .28), rgb(TONE.bronze, .95), mat(216, 215)); ink(L, circle(0, 0, r * .28), 1.1); ink(L, arcLine(0, 0, r * .22, -2.9, -1.4), .8, '#ffe9b0'); fill(L, circle(0, 0, r * .15), '#f4e6c0', mat(232, 40, 70)); ink(L, circle(0, 0, r * .15), .8); fill(L, circle(0, 0, 1), '#3a2214');
};
reusableProp('sideTable', { n: 4, box: 72, turn: TAU, sizeBy: ['r', 19, 19] });

/* Long wooden bench (108 x 28) */
PROPS.bench = (L, o = {}) => {
 const w = o.w || 108, h = 26, hw = w / 2, hh = h / 2;
 const c = o.color || pick(TONE.wood);
 const b = box(-hw, -hh, w, h, 3);
 dropShadow(L, b, 10);
 for (let i = 0; i < 2; i++) {
  const q = [-hw, -hh + i * (h / 2), w, h / 2 - .8];
  wood(L, slab(...q, .5, 2), ...q, c, { top: 176, ink: 1.7 });
 }
 for (const sx of [-1, 1]) {
  iron(L, line([sx * (hw - 16), -hh + 2], [sx * (hw - 16), hh - 2]), 3.6, 196);
 }
 ink(L, b, 2.4);
};
reusableProp('bench', { n: 4, box: [148, 66], turn: 0 });

/* Embroidered floor cushion / bolster (34 x 34) */
PROPS.cushion = (L, o = {}) => {
 const r = o.r || 17, c = o.color || pick([[136, 46, 58], [52, 82, 118], [148, 106, 44], [66, 98, 68]]);
 const p = smooth([[-r, -r * .85], [0, -r * 1.05], [r, -r * .85], [r * 1.05, 0], [r, r * .85], [0, r * 1.05], [-r, r * .85], [-r * 1.05, 0]]);
 dropShadow(L, p, 8);
 cloth(L, p, -r * 1.1, -r * 1.1, r * 2.2, r * 2.2, c, 90);
 const g = L.m.createRadialGradient(0, 0, 2, 0, 0, r * 1.1);
 g.addColorStop(0, mat(192, 18));
 g.addColorStop(1, mat(144, 8));
 L.m.fillStyle = g; L.m.fill(p);
 ink(L, p, 2);
 // gold piping & centre tufted button
 ink(L, smooth([[-r * .65, -r * .65], [r * .65, -r * .65], [r * .65, r * .65], [-r * .65, r * .65]]), 1.3, '#e0bc6a');
 fill(L, circle(0, 0, 3.2), '#e0bc6a', mat(198, 140));
 ink(L, circle(0, 0, 3.2), 1);
};
reusableProp('cushion', { n: 6, box: 68, turn: TAU, vary: .1, sizeBy: ['r', 17, 17] });

/* Gilded wall mirror (wall at top, glass angled slightly into room: 56 x 18) */
PROPS.wallMirror = (L, o = {}) => {
 const w = o.w || 54, hw = w / 2;
 const frame = box(-hw, -8, w, 16, 4);
 dropShadow(L, frame, 8);
 fill(L, frame, rgb(TONE.gold, .82), mat(228, 220));
 ink(L, frame, 2.4);
 // reflective silvered glass band
 const glass = box(-hw + 5, -4, w - 10, 9, 2);
 const g = L.a.createLinearGradient(-hw, 0, hw, 0);
 g.addColorStop(0, '#7ea4b8');
 g.addColorStop(.32, '#eaf6ff');
 g.addColorStop(.58, '#9ec0d2');
 g.addColorStop(.82, '#e4f4ff');
 g.addColorStop(1, '#688ea4');
 L.a.fillStyle = g; L.a.fill(glass);
 fill(L, glass, null, mat(236, 255, 35));
 ink(L, glass, 1.5);
 // ornate top crest
 fill(L, circle(0, -8, 4.5), rgb(TONE.gold), mat(242, 230));
 ink(L, circle(0, -8, 4.5), 1.4);
};
reusableProp('wallMirror', { n: 3, box: [92, 48], turn: 0 });

/* Folding wooden & fabric room divider / privacy screen (132 x 32 zig-zag) */
PROPS.roomDivider = (L, o = {}) => {
 const c = o.wood || pick(TONE.darkwood), fc = o.color || [148, 126, 86];
 const pts = [[-62, 8], [-22, -9], [22, 9], [62, -8]];
 for (let i = 0; i < 3; i++) {
  const [a, b] = [pts[i], pts[i + 1]];
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  at(L, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, () => {
   const panel = box(-len / 2, -5.5, len, 11, 2);
   dropShadow(L, panel, 10);
   wood(L, panel, -len / 2, -5.5, len, 11, c, { top: 234, knots: 0, ink: 2.2 });
   fill(L, box(-len / 2 + 4, -2.2, len - 8, 4.4, 1), rgb(fc), mat(240, 20));
  }, ang);
 }
 // brass hinges at folds
 for (const [hx, hy] of [pts[1], pts[2]]) {
  fill(L, circle(hx, hy, 3.8), rgb(TONE.bronze, 1.15), mat(246, 220));
  ink(L, circle(hx, hy, 3.8), 1.3);
 }
};
reusableProp('roomDivider', { n: 3, box: [168, 66], turn: 0 });

/* Woven decorative tapestry hanging on a wall (wall at top: 104 x 20) */
PROPS.tapestry = (L, o = {}) => {
 const w = o.w || 104, hw = w / 2, c = o.color || pick([[126, 38, 52], [46, 68, 108], [54, 88, 58], [108, 64, 116]]);
 // bronze hanging rod with finials
 bronze(L, line([-hw - 6, -4], [hw + 6, -4]), 4.5, 236);
 for (const sx of [-1, 1]) {
  fill(L, circle(sx * (hw + 7), -4, 4.2), rgb(TONE.gold), mat(244, 225));
  ink(L, circle(sx * (hw + 7), -4, 4.2), 1.3);
 }
 // draped woven textile overhanging the rod slightly into the room
 const drape = slab(-hw + 3, -2, w - 6, 16, 1.4, 3);
 dropShadow(L, drape, 7);
 cloth(L, drape, -hw + 3, -2, w - 6, 16, c, 90);
 ink(L, line([-hw + 8, 9], [hw - 8, 9]), 2, '#e0ba66');
 ink(L, drape, 2);
 for (let x = -hw + 8; x <= hw - 8; x += 12) {
  fill(L, circle(x, 14, 1.8), '#e0ba66', mat(220, 140));
 }
};
reusableProp('tapestry', { n: 4, box: [152, 54], turn: 0 });

/* Cured fur pelt rug (head, four legs, raked fur strokes from spine) */
PROPS.furPelt = (L, o = {}) => {
 const w = o.w || 150, h = o.h || 84, hw = w / 2, hh = h / 2;
 const c = o.color || [132, 98, 66];
 const p = smooth([
  [-hw * .62, -hh * .78], [-hw * .95, -hh * .95], [-hw * .78, -hh * .45], [-hw * .86, 0],
  [-hw * .78, hh * .45], [-hw * .98, hh * .95], [-hw * .6, hh * .78], [0, hh * .9],
  [hw * .55, hh * .8], [hw * .92, hh * 1.02], [hw * .8, hh * .42], [hw * .98, hh * .18],
  [hw * 1.16, 0], [hw * .98, -hh * .18], [hw * .8, -hh * .42], [hw * .92, -hh * 1.02],
  [hw * .55, -hh * .8], [0, -hh * .9]
 ]);
 dropShadow(L, p, 8);
 fill(L, p, rgb(c, .8), mat(150, 6));
 clipTo(L, p, () => {
  const g = L.a.createRadialGradient(0, 0, 4, 0, 0, Math.max(hw, hh) * 1.1);
  g.addColorStop(0, rgb(c, 1.25)); g.addColorStop(.55, rgb(c, 1)); g.addColorStop(1, rgb(c, .62));
  L.a.fillStyle = g; L.a.fill(p);
  for (let i = 0; i < 14; i++) {
   const sx = rr(-hw * .8, hw * .8), sy = rr(-hh * .65, hh * .65);
   fill(L, smooth(ngon(7, rr(8, 16), R(), rr(5, 10)).map(v => [v[0] + sx, v[1] + sy])), rgb(c, .55), mat(146));
  }
  const n = Math.min(1800, Math.round(w * h / 9));
  for (let i = 0; i < n; i++) {
   const px = rr(-hw * 1.1, hw * 1.15), py = rr(-hh * 1.05, hh * 1.05), d = py > 0 ? 1 : -1, l = rr(5, 12);
   ink(L, line([px, py], [px + rr(-2.5, 2.5) + px * .02, py + d * l]), rr(.9, 1.8),
    R() < .45 ? rgb(c, .5) : R() < .5 ? rgb(c, 1.45) : rgb(c, 1.1), mat(rr(140, 162)));
  }
  ink(L, line([-hw * .9, 0], [hw * 1.05, 0]), 9, rgb(c, .45), mat(140));
  for (let i = 0; i < 40; i++) {
   const px = rr(-hw * .9, hw);
   ink(L, line([px, rr(-3, 3)], [px + rr(-2, 2), rr(-9, 9)]), 1.4, rgb(c, .38), mat(140));
  }
 });
 for (let i = 0; i < 56; i++) {
  const a = R() * TAU, px = Math.cos(a) * hw * 1.02, py = Math.sin(a) * hh * 1.02;
  ink(L, line([px * .94, py * .94], [px * 1.04, py * 1.06]), 1.2, rgb(c, .7), mat(150));
 }
 ink(L, p, 2.2, '#1a100acc');
 fill(L, circle(hw * 1.02, -hh * .08, 2.6), '#1a1010', mat(152));
 fill(L, circle(hw * 1.02, hh * .08, 2.6), '#1a1010', mat(152));
};
reusableProp('furPelt', { n: 4, box: [220, 136], turn: TAU, shade: [6, 10] });
