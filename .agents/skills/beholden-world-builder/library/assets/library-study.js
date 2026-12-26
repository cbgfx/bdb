/* ============================================================================
   LIBRARIES AND STUDIES  (library/assets/library-study.js)
   Complements canonical PROPS: bookshelf, papers, candles.
   All props drawn around 0,0 at 60 units = 5 ft.
   ========================================================================== */

/* Deep freestanding double-sided library bookcase (164 x 46) */
PROPS.bookcase = (L, o = {}) => {
 const w = o.w || 164, h = 46, hw = w / 2, hh = h / 2;
 const c = o.color || pick(TONE.darkwood);
 const b = box(-hw, -hh, w, h, 3);
 dropShadow(L, b, 18);
 fill(L, b, '#120a08', mat(140));
 const bookCols = [[138, 42, 38], [44, 72, 108], [58, 92, 54], [156, 114, 48], [94, 54, 112], [122, 72, 42]];
 // books visible on both north and south faces
 for (const sy of [-1, 1]) {
  let x = -hw + 8;
  while (x < hw - 12) {
   const t = rr(5.5, 11), bh = rr(13, 18);
   if (R() < .09) { x += t; continue; }
   const q = box(x, sy > 0 ? hh - bh - 3 : -hh + 3, t - 1, bh, 1);
   fill(L, q, rgb(pick(bookCols), rr(.82, 1.1)), mat(198, 40));
   ink(L, q, 1.2);
   x += t;
  }
 }
 // carved mahogany cornice top & brass end brackets
 wood(L, box(-hw, -8, w, 16, 2), -hw, -8, w, 16, c.map(v => v * 1.18), { top: 236, ink: 2, knots: .2 });
 for (const sx of [-1, 1]) {
  wood(L, box(sx > 0 ? hw - 8 : -hw, -hh, 8, h, 1), sx > 0 ? hw - 8 : -hw, -hh, 8, h, c.map(v => v * 1.15), { top: 238, ink: 2, knots: 0 });
 }
 ink(L, b, 2.8);
};
reusableProp('bookcase', { n: 4, box: [204, 88], turn: 0 });

/* Untidy stack of leather-bound tomes (~30 units) */
PROPS.bookStack = (L, o = {}) => {
 const cols = [[132, 40, 38], [44, 68, 104], [58, 86, 52], [116, 68, 40], [92, 50, 104]];
 for (let i = 0; i < 4; i++) {
  at(L, rr(-4, 4), rr(-4, 4), () => {
   const bw = rr(16, 22), bh = rr(20, 26);
   const p = box(-bw / 2, -bh / 2, bw, bh, 1.5);
   dropShadow(L, p, 4);
   fill(L, p, rgb(pick(cols)), mat(188 + i * 10, 45));
   ink(L, p, 1.5);
   // gold spine band & cream page edge
   fill(L, box(bw / 2 - 3, -bh / 2 + 2, 2.5, bh - 4), '#e8dec0', mat(190 + i * 10, 15));
   ink(L, line([-bw / 2 + 3, -bh / 2 + 4], [-bw / 2 + 3, bh / 2 - 4]), 1.6, '#e2be68');
  }, rr(-.55, .55));
 }
};
reusableProp('bookStack', { n: 6, box: 68, turn: TAU });

/* Open illuminated grimoire / scholar's ledger (~38 x 28) */
PROPS.openBook = (L, o = {}) => {
 const cov = box(-20, -14, 40, 28, 2);
 dropShadow(L, cov, 5);
 fill(L, cov, rgb(o.color || [112, 38, 42]), mat(198, 45));
 ink(L, cov, 1.8);
 const pg = box(-17.5, -11.5, 35, 23, 1);
 fill(L, pg, '#ece0be', mat(208, 18));
 ink(L, pg, 1.4);
 ink(L, line([0, -12], [0, 12]), 1.8, '#5a3e24');
 // miniature arcane/illuminated diagram on left, script lines on right
 ink(L, circle(-9, -1, 5.5), 1.1, '#8c3228');
 ink(L, line([-9, -6.5], [-9, 4.5]), .9, '#4a322088');
 for (let y = -8; y <= 8; y += 3.5) {
  ink(L, line([3.5, y], [rr(11, 15), y]), .95, '#3e2c1caa');
 }
 // red silk ribbon bookmark
 ink(L, line([0, 10], [4, 17]), 2, '#b82e2e', mat(210));
};
reusableProp('openBook', { n: 5, box: 72, turn: TAU });

/* Wooden pigeonhole scroll rack filled with tied parchment scrolls (96 x 34) */
PROPS.scrollRack = (L, o = {}) => {
 const w = o.w || 96, h = 34, hw = w / 2, hh = h / 2;
 const c = o.color || pick(TONE.darkwood);
 const b = box(-hw, -hh, w, h, 2);
 dropShadow(L, b, 12);
 const g = L.a.createLinearGradient(0, -hh, 0, hh); g.addColorStop(0, '#0c0706'); g.addColorStop(1, '#2c1a10'); fill(L, b, g, mat(120));
 // pigeonholes, each holding a few rolled scrolls that stick out to the front (+y)
 const bays = Math.max(2, Math.round((w - 12) / 21)), bw = (w - 12) / bays;
 for (let i = 0; i < bays; i++) {
  const x0 = -hw + 6 + i * bw; let x = x0 + 2.6; const right = x0 + bw - 2.6;
  while (x < right - 5) {
   const sr = Math.min(rr(2.6, 3.7), (right - x) / 2), end = rr(6, 15), sx = x + sr; x += sr * 2 + .5;
   if (R() < .13) continue;
   const t = pick([[232, 219, 180], [220, 202, 158], [240, 230, 200], [206, 184, 138]]), p = box(sx - sr, -hh + 7, sr * 2, end + hh - 7, 1.2), s = L.a.createLinearGradient(sx - sr, 0, sx + sr, 0);
   s.addColorStop(0, rgb(t, .72)); s.addColorStop(.35, rgb(t, 1.06)); s.addColorStop(1, rgb(t, .56)); fill(L, p, s, mat(190, 20)); ink(L, p, 1.1);
   ink(L, line([sx - sr, end - 5], [sx + sr, end - 5]), 1.9, pick(['#b8342e', '#385c94', '#c89838', '#4a7a4c']), mat(206, 60));
   if (R() < .3) { fill(L, circle(sx, end - 5, 1.7), '#a82a26', mat(222, 170)); ink(L, circle(sx, end - 5, 1.7), .8) }
   ink(L, line([sx - sr * .5, end - 1.2], [sx + sr * .5, end - 1.2]), .8, rgb(t, .45));
  }
  if (i) wood(L, box(x0 - 1.7, -hh + 5, 3.4, h - 7), x0 - 1.7, -hh + 5, 3.4, h - 7, c.map(v => v * 1.1), { top: 214, ink: 1.2, knots: 0 });
 }
 wood(L, box(-hw, -hh, w, 8), -hw, -hh, w, 8, c.map(v => v * 1.2), { top: 228, ink: 1.8, knots: .2 });
 for (const s of [-1, 1]) { const x = s > 0 ? hw - 6 : -hw; wood(L, box(x, -hh, 6, h), x, -hh, 6, h, c.map(v => v * 1.15), { top: 224, ink: 1.8, knots: 0 }); fill(L, circle(x + 3, hh - 4, 1.4), rgb(TONE.bronze, 1.1), mat(240, 210)); ink(L, circle(x + 3, hh - 4, 1.4), .7) }
 ink(L, b, 2.5);
};
reusableProp('scrollRack', { n: 4, box: [136, 74], turn: 0 });

/* Scholar's oak writing desk with leather blotter, open book & inkwell (144 x 66) */
PROPS.writingDesk = (L, o = {}) => {
 const w = o.w || 144, h = 66, hw = w / 2, hh = h / 2;
 const c = o.color || [114, 72, 42];
 const b = box(-hw, -hh, w, h, 3);
 dropShadow(L, b, 18);
 wood(L, b, -hw, -hh, w, h, c, { top: 196, ink: 2.8 });
 // green/burgundy tooled leather writing blotter
 const bl = box(-36, -20, 72, 42, 2);
 cloth(L, bl, -36, -20, 72, 42, o.blotter || [46, 84, 58], 120);
 ink(L, box(-32, -16, 64, 34, 1), 1.3, '#d8b462');
 ink(L, bl, 1.8);
 // stacked papers & open ledger
 at(L, -4, 2, () => PROPS.openBook(L, { color: [108, 36, 40] }), -.08, .85);
 // brass inkwell & quill on right
 at(L, 48, -10, () => PROPS.inkQuill(L, {}), .2);
 // stacked reference books on left
 at(L, -52, -8, () => PROPS.bookStack(L, {}), .1, .75);
 // small brass desk candle
 fill(L, circle(52, 16, 5.5), rgb(TONE.bronze), mat(218, 200));
 fill(L, circle(52, 16, 3.2), '#f2e0b4', mat(224, 30, 80));
 ink(L, circle(52, 16, 5.5), 1.4);
};
reusableProp('writingDesk', { n: 4, box: [184, 108], turn: 0 });

/* Glass inkpot, feather quill & red sealing wax (~28 units) */
PROPS.inkQuill = (L, o = {}) => {
 // cut-glass inkwell with a brass collar
 const p = smooth(ngon(8, 7.4, .39).map(v => [v[0] - 7, v[1] + 1])); dropShadow(L, p, 4);
 fill(L, p, '#33384c', mat(204, 235)); ink(L, line([-12, 0], [-10, -4], [-7, -5.2]), 1.3, '#ffffffa8'); ink(L, p, 1.5);
 bronze(L, circle(-7, 1, 3.7), 1.4, 236); fill(L, circle(-7, 1, 2.7), '#06050c', mat(150, 250)); fill(L, circle(-7.8, .2, .7), '#8a96c8');
 // a goose feather: curved shaft, barbs swept back, a split or two in the vane
 const shaft = t => [lerp(-6, 17, t), lerp(1, -14, t) - Math.sin(t * Math.PI) * 2.6];
 const vane = []; for (let i = 0; i <= 10; i++) { const t = .3 + i * .07, [x, y] = shaft(t); vane.push([x - 2.2 - Math.sin(i / 10 * Math.PI) * 1.8, y - 1.6 - Math.sin(i / 10 * Math.PI) * 2.4]) } for (let i = 10; i >= 0; i--) { const t = .3 + i * .07, [x, y] = shaft(t); vane.push([x + 1 + Math.sin(i / 10 * Math.PI) * 1.6, y + 1.2 + Math.sin(i / 10 * Math.PI) * 2]) }
 const v = smooth(vane); dropShadow(L, v, 4); fill(L, v, '#f0ead8', mat(214, 25));
 clipTo(L, v, () => { for (let i = 0; i < 26; i++) { const [x, y] = shaft(.28 + i * .029); ink(L, line([x, y], [x - 2.6, y - 6]), .5, '#8a806a88'); ink(L, line([x, y], [x + 5.4, y + 2.6]), .5, '#8a806a88') } fill(L, circle(17, -15, 5), '#5a636c70') });
 ink(L, v, 1, '#3a342a'); const q = line(...[0, .2, .4, .6, .8, 1].map(shaft)); ink(L, q, 1.9, '#3a342a', mat(226)); ink(L, q, .9, '#fff8e6', mat(236));
 // sealing wax, one end melted, and a drop of ink
 at(L, 5, 9, () => { const s = box(-6, -2, 12, 4, 1.2); dropShadow(L, s, 3); fill(L, s, '#a82a26', mat(208, 150)); ink(L, line([-4.5, -.9], [4, -.9]), .8, '#ff9a8c90'); ink(L, s, 1.1); fill(L, circle(6, 0, 1.9), '#7a1816', mat(200, 190)) }, rr(-.25, .15));
 fill(L, circle(-1.4, 5.4, 1), '#0a0812', mat(150, 240));
};
reusableProp('inkQuill', { n: 4, box: 56, turn: TAU });

/* Carved wooden reading lectern with angled open tome (48 x 44) */
PROPS.lectern = (L, o = {}) => {
 const c = o.color || [112, 70, 42];
 // pedestal foot slightly peeking below
 dropShadow(L, box(-22, -18, 44, 36, 3), 14);
 wood(L, box(-16, -12, 32, 24, 2), -16, -12, 32, 24, c.map(v => v * .76), { top: 180, knots: 0, ink: 2 });
 // angled reading desk slab
 const top = box(-24, -18, 48, 34, 3);
 wood(L, top, -24, -18, 48, 34, c, { top: 224, knots: 0, ink: 2.4 });
 bronze(L, line([-22, 13], [22, 13]), 3, 232);
 // open tome resting on lectern
 at(L, 0, -1, () => PROPS.openBook(L, { color: [62, 42, 92] }), 0, .92);
};
reusableProp('lectern', { n: 3, box: [86, 82], turn: 0 });

/* Wide cartographer's map table with pinned regional chart, compass & dividers (176 x 96) */
PROPS.mapTable = (L, o = {}) => {
 const w = o.w || 176, h = o.h || 96, hw = w / 2, hh = h / 2, c = o.color || [138, 90, 54];
 const b = box(-hw, -hh, w, h, 4);
 dropShadow(L, b, 22);
 for (let i = 0; i < 4; i++) { const q = [-hw, -hh + i * h / 4, w, h / 4 - .4]; wood(L, box(...q, 1), ...q, c, { top: 190, ink: 1.6, knots: .4 }) }
 ink(L, b, 2.8);
 const mw = w - 44, mh = h - 22, mx = -hw + 12, my = -hh + 11, mp = slab(mx, my, mw, mh, 1.6, 2), X = u => mx + mw * u, Y = v => my + mh * v;
 dropShadow(L, mp, 5); fill(L, mp, '#ecd9a8', mat(202, 12));
 clipTo(L, mp, () => {
  // sea with wave ticks, the coast inked, an island
  const coast = [[.3, -.1], [.36, .12], [.29, .26], [.4, .4], [.33, .56], [.24, .66], [.31, .82], [.4, 1.1]].map(v => [X(v[0]), Y(v[1])]), land = new Path2D(); land.moveTo(...coast[0]); for (let i = 1; i < coast.length; i++) land.quadraticCurveTo(...coast[i], ...(i < coast.length - 1 ? [(coast[i][0] + coast[i + 1][0]) / 2, (coast[i][1] + coast[i + 1][1]) / 2] : coast[i]));
  const sea = new Path2D(land); sea.lineTo(X(-.1), Y(1.1)); sea.lineTo(X(-.1), Y(-.1)); sea.closePath(); fill(L, sea, '#8fb9bd');
  const isle = smooth(ngon(8, mh * .1, 1).map(v => [X(.13) + v[0] * rr(.9, 1.4), Y(.36) + v[1] * rr(.8, 1.1)])); fill(L, isle, '#ecd9a8'); ink(L, isle, 1.2, '#4a3220');
  for (let i = 0; i < 9; i++) { const x = X(rr(.03, .24)), y = Y(rr(.06, .6)); ink(L, line([x, y], [x + 2, y - 1.2], [x + 4, y], [x + 6, y - 1.2]), .8, '#4a7c88') }
  ink(L, land, 3.4, '#d9ba7a'); ink(L, land, 1.5, '#4a3220');
  for (let k = 1; k < 5; k++) { ink(L, line([X(k / 5), my], [X(k / 5), my + mh]), .5, '#7a5a3450'); ink(L, line([mx, Y(k / 5)], [mx + mw, Y(k / 5)]), .5, '#7a5a3450') }
  // river from the hills, woods, a road to the marked place
  const rv = new Path2D(); rv.moveTo(X(.72), Y(.2)); rv.bezierCurveTo(X(.62), Y(.4), X(.6), Y(.2), X(.52), Y(.42)); rv.quadraticCurveTo(X(.46), Y(.52), X(.37), Y(.44)); ink(L, rv, 2.2, '#5f97a6');
  for (const [u, v] of [[.64, .16], [.7, .11], [.76, .17], [.82, .12], [.72, .23]]) { const x = X(u), y = Y(v), s = 5; ink(L, line([x - s, y + s], [x, y - s * .7], [x + s, y + s]), 1.4, '#4a3220'); fill(L, poly([[x, y - s * .7], [x + s, y + s], [x + .6, y + s]]), '#8a6a4470') }
  for (let i = 0; i < 11; i++) { const x = X(rr(.42, .6)), y = Y(rr(.66, .88)); fill(L, circle(x, y, 2.3), '#7f9a56'); ink(L, circle(x, y, 2.3), .9, '#3f4a24') }
  L.a.save(); L.a.setLineDash([3, 2.6]); const rd = new Path2D(); rd.moveTo(X(.4), Y(.46)); rd.bezierCurveTo(X(.52), Y(.62), X(.66), Y(.4), X(.82), Y(.62)); ink(L, rd, 1.4, '#9c3a28'); L.a.restore();
  for (const s of [-1, 1]) ink(L, line([X(.83) - 3.4, Y(.64) - 3.4 * s], [X(.83) + 3.4, Y(.64) + 3.4 * s]), 2.2, '#b62e22');
  // compass rose
  at(L, X(.12), Y(.78), () => { ink(L, circle(0, 0, 7.4), .9, '#4a3220'); for (let i = 0; i < 8; i++) at(L, 0, 0, () => { const l = i % 2 ? 6 : 10.5; fill(L, poly([[0, -l], [1.9, -1.9], [0, 0]]), i === 0 ? '#b62e22' : '#4a3220'); fill(L, poly([[0, -l], [-1.9, -1.9], [0, 0]]), '#f6e8c0'); ink(L, poly([[0, -l], [1.9, -1.9], [0, 0], [-1.9, -1.9]]), .5, '#4a3220') }, i * TAU / 8) });
  ink(L, box(mx + 3, my + 3, mw - 6, mh - 6), .9, '#4a3220b0');
 });
 ink(L, mp, 1.6);
 // weights on the corners, dividers stepping along the road, rolled maps and a light
 for (const [x, y] of [[X(.03), Y(.05)], [X(.97), Y(.05)], [X(.97), Y(.95)]]) Inked.body(L, circle(x, y, 3.8), [214, 156, 74], 220, { d: .9, shine: 210, ink: 1.4 });
 for (const s of [-1, 1]) Inked.rod(L, line([X(.7), Y(.66)], [X(.7) + s * 6.5, Y(.66) + 21]), 1.6, [222, 166, 80], 222, { shine: 200, k: .8 }); Inked.body(L, circle(X(.7), Y(.66), 2.6), [236, 184, 96], 230, { d: .6, shine: 210, ink: 1.2, drop: 2 });
 for (const [x, c1] of [[hw - 23, [236, 220, 178]], [hw - 13, [222, 200, 150]]]) { const q = box(x, -hh + 10, 8, h * .56, 3.4); Inked.body(L, q, c1, 216, { d: 1.2, ink: 1.5, shine: 10 }); Inked.rod(L, line([x + .6, -hh + 10 + h * .27], [x + 7.4, -hh + 10 + h * .27]), 1.8, [186, 52, 46], 224, { k: .6 }) }
 at(L, hw - 14, hh - 14, () => Food.candle(L, 6.4));
};
reusableProp('mapTable', { n: 3, box: [218, 138], turn: 0 });

/* Brass-ringed terrestrial / celestial globe on turned stand (radius 22) */
PROPS.globe = (L, o = {}) => {
 const r = 21;
 dropShadow(L, circle(0, 0, r + 3), 12);
 // heavy brass horizon ring
 bronze(L, circle(0, 0, r + 2), 4.2, 224);
 // painted sphere with oceans & parchment continents
 const g = L.a.createRadialGradient(-6, -6, 2, 0, 0, r);
 g.addColorStop(0, '#96c8d8');
 g.addColorStop(.55, '#4c869e');
 g.addColorStop(1, '#1c3e54');
 fill(L, circle(0, 0, r - 1), g, mat(232, 120));
 clipTo(L, circle(0, 0, r - 1), () => {
  const c1 = smooth([[-14, -8], [-4, -14], [4, -4], [-2, 6], [-12, 4]]);
  const c2 = smooth([[6, -6], [16, -10], [18, 4], [8, 12], [4, 2]]);
  fill(L, c1, '#c8b47c', mat(236, 40)); ink(L, c1, 1, '#5a4426');
  fill(L, c2, '#bfa870', mat(236, 40)); ink(L, c2, 1, '#5a4426');
  // latitude & longitude grid lines
  ink(L, line([-r, 0], [r, 0]), .9, '#ffffff44');
  ink(L, line([0, -r], [0, r]), .9, '#ffffff44');
 });
 // tilted brass meridian arc
 bronze(L, line([-r - 1, -4], [r + 1, 4]), 2.6, 244);
 ink(L, circle(0, 0, r - 1), 1.8);
};
reusableProp('globe', { n: 3, box: 84, turn: TAU });

/* Brass planetary orrery / astronomical instrument (radius 30) */
PROPS.orrery = (L, o = {}) => {
 const r = 30;
 dropShadow(L, circle(0, 0, r), 14);
 // dark mahogany circular base with engraved zodiac ring
 wood(L, circle(0, 0, r), -r, -r, r * 2, r * 2, [84, 52, 34], { top: 188, knots: 0, ink: 2.6 });
 bronze(L, circle(0, 0, r - 2), 3.4, 212);
 // concentric brass orbital rings
 for (const or of [12, 20, 26]) {
  ink(L, circle(0, 0, or), 1.5, '#d8aa58', mat(220, 210));
 }
 // central gilded sun sphere
 fill(L, circle(0, 0, 6.5), '#ffd864', mat(246, 240, 120));
 ink(L, circle(0, 0, 6.5), 1.5);
 // brass arms & miniature planets
 const planets = [[12, .6, 3, '#b88c60'], [20, 2.5, 4, '#5a9cc4'], [26, 4.7, 3.5, '#c86446']];
 for (const [d, a, pr, col] of planets) {
  const px = Math.cos(a) * d, py = Math.sin(a) * d;
  bronze(L, line([0, 0], [px, py]), 1.6, 228);
  fill(L, circle(px, py, pr), col, mat(240, 180));
  ink(L, circle(px, py, pr), 1.2);
 }
};
reusableProp('orrery', { n: 3, box: 100, turn: TAU });
