/* ============================================================================
   RESIDENTIAL FURNITURE  (prototypes/asset-bank/gemini/modules/residential.js)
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
 const p = round ? circle(0, 0, r) : box(-r, -r, r * 2, r * 2, 3);
 dropShadow(L, p, 10);
 wood(L, p, -r, -r, r * 2, r * 2, c, { top: 192, ink: 2.3, knots: .15 });
 if (round) {
  ink(L, circle(0, 0, r - 4), 1.2, '#3a221277');
 } else {
  ink(L, box(-r + 4, -r + 4, r * 2 - 8, r * 2 - 8, 2), 1.2, '#3a221277');
 }
 // small doily or saucer on top
 fill(L, circle(0, 0, r * .46), '#dfd4bc', mat(198, 25));
 ink(L, circle(0, 0, r * .46), 1.1, '#8a7a60');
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
