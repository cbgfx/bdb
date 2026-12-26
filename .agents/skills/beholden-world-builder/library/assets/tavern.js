/* ============================================================================
   TAVERNS AND INNS  (library/assets/tavern.js)
   Complements canonical PROPS: roundTable, longTable, chair, stool, barrel,
   barrelSide. All props drawn around 0,0 at 60 units = 5 ft.
   ========================================================================== */

/* One run of tavern bar, along x from x0 to x1. Patrons stand on the +y side. Across its 52 units, from the bartender's side:
   a low service ledge (-26..-15), the thick polished top (-15..14), its moulded front edge (..17.5), the panelled
   front set back in shadow (..21) and a brass foot rail on brackets (24). Each part has its own height, so lamps model it. */
function barRun(L, x0, x1, c, o = {}) {
 const w = x1 - x0, dark = c.map(v => v * .5), trim = c.map(v => v * .8), top = c.map((v, i) => Math.min(255, v * 1.55 + [22, 22, 20][i]));
 // service ledge: rough boards, well below the top
 const ledge = box(x0, -26, w, 14, 1.5);
 wood(L, ledge, x0, -26, w, 14, dark, { top: 138, ink: 2.4, knots: 0 });
 // panelled front: posts and sunk panels, in the shade of the top
 fill(L, box(x0, 14, w, 7.5, 1), '#1b0f0a', mat(84, 12));
 const bays = Math.max(2, Math.round(w / 34));
 for (let i = 0; i <= bays; i++) {
  const x = x0 + 3 + (w - 6) * i / bays;
  wood(L, box(x - 3, 14, 6, 8, .8), x - 3, 14, 6, 8, trim, { top: 150, ink: 1.3, knots: 0 });
 }
 ink(L, line([x0 + 1, 21.4], [x1 - 1, 21.4]), 1.5, INK, mat(90));
 // foot rail on brackets
 for (let i = 0; i <= bays; i += 2) iron(L, line([x0 + 3 + (w - 6) * i / bays, 18], [x0 + 3 + (w - 6) * i / bays, 24]), 2, 168);
 bronze(L, line([x0 + (o.joinStart ? -9 : 3), 24], [x1 + (o.joinEnd ? 9 : -3), 24]), 3, 206);
 // top: two broad, thick boards, throwing a shadow back on to the ledge
 L.a.save(); L.a.shadowColor = '#000d'; L.a.shadowBlur = 7 * Q; L.a.shadowOffsetY = -2 * Q; fill(L, box(x0, -14, w, 29, 2), '#0a060c', mat(150)); L.a.restore();
 for (const [y, h, k] of [[-15, 14.5, 1], [-.5, 14, .94]]) wood(L, box(x0, y, w, h, 1.2), x0, y, w, h, top.map(v => v * k), { top: 222, ink: 1.3, shine: 96, knots: .2 });
 // moulded front edge: a dark bead under a worn, polished nosing
 wood(L, box(x0, 12.5, w, 5, 2.2), x0, 12.5, w, 5, trim, { top: 206, ink: 2.2, shine: 90, knots: 0 });
 ink(L, line([x0 + 2, 13.7], [x1 - 2, 13.7]), 1.2, '#ffd9a06e', mat(224, 120));
 // years of mugs: pale rings and a dark spill
 for (let i = 0; i < w / 42; i++) ink(L, circle(rr(x0 + 14, x1 - 14), rr(-7, 8), rr(3.6, 4.6)), .9, i % 2 ? '#1d0d0680' : '#ffe3b03c');
 // pegged end boards close the run; a joined end has a mitre instead
 for (const [x, joined] of [[x0, o.joinStart], [x1 - 8, o.joinEnd]]) {
  if (joined) continue;
  wood(L, box(x, -16, 8, 34, 1.6), x, -16, 8, 34, trim, { top: 224, ink: 1.9, shine: 70, knots: 0 });
  for (const y of [-9, 2, 11]) { fill(L, circle(x + 4, y, 1.3), '#e0b36a', mat(232, 170)); ink(L, circle(x + 4, y, 1.3), .7) }
 }
}
/* pewter tankard with ale and foam, as it stands on the bar */
function barTankard(L, x, y, a = 0, r = 4.7) {
 at(L, x, y, () => {
  dropShadow(L, circle(0, 0, r), 3);
  iron(L, line([r - .6, -2.1], [r + 3, -1.4], [r + 3, 1.4], [r - .6, 2.1]), 1.5, 226);
  fill(L, circle(0, 0, r), rgb([168, 172, 182]), mat(236, 190)); ink(L, circle(0, 0, r), 1.4);
  fill(L, circle(0, 0, r * .72), '#b9691c', mat(218, 120));
  fill(L, smooth(ngon(7, r * .52, a).map(([u, v]) => [u - .6, v - .4])), '#f6ecd2', mat(226, 30));
 }, a);
}
/* small ale cask lying on the bar, its tap over a brass drip tray on the patron side */
function barCask(L, x) {
 const tray = box(x - 9, 2.5, 18, 8.5, 1.5);
 fill(L, tray, rgb([134, 92, 46]), mat(222, 190)); ink(L, tray, 1.5); ink(L, box(x - 6.5, 4.8, 13, 4, 1), 1, '#2a1708', mat(200));
 const cask = smooth([[x - 8, -24], [x, -25], [x + 8, -24], [x + 11, -18], [x + 12, -11], [x + 11, -4], [x + 8, 1], [x, 2], [x - 8, 1], [x - 11, -4], [x - 12, -11], [x - 11, -18]]);
 dropShadow(L, cask, 8);
 fill(L, cask, '#8a5730', mat(236, 40));
 clipTo(L, cask, () => {
  for (let i = -3; i <= 3; i++) { const k = 1 - Math.abs(i) / 4.4, u = x + i * 3.5, q = box(u - 1.8, -26, 3.6, 30); fill(L, q, rgb([170, 106, 54], .6 + .5 * k), mat(206 + 44 * k | 0, 44)); ink(L, line([u + 1.75, -26], [u + 1.75, 4]), .9, '#1b0d07b0') }
 });
 for (const y of [-20, -3]) iron(L, line([x - 10, y], [x + 10, y]), 1.6, 246);
 ink(L, cask, 2);
 fill(L, circle(x, -11.2, 1.9), '#d9b27a', mat(252, 40)); ink(L, circle(x, -11.2, 1.9), .9);
 bronze(L, line([x, 1], [x, 6]), 2.2, 244); bronze(L, line([x - 3, 3], [x + 3, 3]), 1.6, 250);
}
/* bottle glass of the bar and the back-bar: green, ruby, amber, blue */
const BAR_GLASS = [[44, 98, 56], [112, 40, 42], [150, 92, 34], [50, 84, 92]];
/* a corked bottle seen from above: glass, glint and cork */
function barBottle(L, x, y, r, colour) {
 dropShadow(L, circle(x, y, r), 3); fill(L, circle(x, y, r), colour, mat(196, 235)); ink(L, circle(x, y, r), 1.3);
 fill(L, circle(x - r * .36, y - r * .4, r * .24), '#ffffffb8'); fill(L, circle(x, y, r * .38), '#c79a64', mat(228, 20)); ink(L, circle(x, y, r * .38), .7);
}
/* what a working bar carries: a tapped cask, tankards, and the bottles, jugs and cloths of the service ledge */
function barWares(L, x0, x1, cask) {
 const w = x1 - x0, cx = cask ? x0 + w * .3 : null, clear = (x, m) => cx === null || Math.abs(x - cx) > m;
 for (let x = x0 + 13; x < x1 - 12; x += rr(8.5, 11)) {
  if (!clear(x, 19)) continue;
  const k = R(), y = -20.6 + rr(-.8, .8);
  if (k < .56) barBottle(L, x, y, rr(3.4, 4.1), rgb(pick(BAR_GLASS))); else if (k < .84) barTankard(L, x, y, rr(.8, 2.2), 3.9);
  else { // stoneware jug
   dropShadow(L, circle(x, y, 4.8), 3); bronze(L, line([x + 4, y - 1.6], [x + 7, y], [x + 4, y + 1.6]), 1.1, 190); fill(L, circle(x, y, 4.8), '#b79a74', mat(198, 120)); ink(L, circle(x, y, 4.8), 1.4); fill(L, circle(x, y, 2.4), '#2a1a12', mat(120)); x += 3;
  }
 }
 if (cask) barCask(L, cx);
 const n = Math.max(1, Math.round(w / 62));
 for (let i = 0; i < n; i++) { const x = x0 + w * ((i + .72) / n) - 4; if (clear(x, 20) && x < x1 - 14) { barTankard(L, x, rr(-3, 6), rr(-.6, 2.4)); if (R() < .55 && x < x1 - 28) barTankard(L, x + rr(11, 13), rr(-5, 4), rr(-.6, 2.4), 4.4) } }
 // the bartender's cloth, thrown over the back edge
 const u = x1 - 27; if (clear(u, 22)) { const q = smooth([[u - 8, -15], [u + 5, -16], [u + 8, -9], [u + 6, -1], [u - 5, 0], [u - 9, -7]]); dropShadow(L, q, 3); cloth(L, q, u - 9, -16, 18, 17, [196, 182, 152], 46); fill(L, q, null, mat(226, 8)); ink(L, q, 1.3); ink(L, line([u - 5, -13], [u - 2, -2]), 1, '#6b3a2c99'); ink(L, line([u + 2, -14], [u + 3, -2]), 1, '#6b3a2c99') }
}
/* Modular tavern bar, patrons on the +y side. Straight: w x 52. corner:true turns the run back at its right-hand end, with a
   mitred joint: w along the front, d down the side, patrons outside the L (rot: Math.PI puts them above and to the left). */
PROPS.tavernCounter = (L, o = {}) => {
 const c = o.color || [116, 72, 42], w = o.w || 180, hw = w / 2, wares = o.wares !== false;
 if (!o.corner) {
  dropShadow(L, box(-hw, -26, w, 48, 2), 18);
  barRun(L, -hw, hw, c);
  if (wares) barWares(L, -hw + 8, hw - 8, true);
  return;
 }
 const d = o.d || 120, hd = d / 2, X = hw - 26, Y = hd - 26;      // centre lines of the two arms
 dropShadow(L, poly([[-hw, hd - 52], [hw - 52, hd - 52], [hw - 52, -hd], [hw - 4, -hd], [hw - 4, hd - 4], [-hw, hd - 4]]), 18);
 const front = poly([[-hw - 40, hd - 60], [hw - 60, hd - 60], [hw + 20, hd + 20], [-hw - 40, hd + 20]]), side = poly([[hw - 60, -hd - 40], [hw + 20, -hd - 40], [hw + 20, hd + 20], [hw - 60, hd - 60]]);
 clipTo(L, front, () => at(L, 0, Y, () => barRun(L, -hw, hw - 4, c, { joinEnd: true })));
 clipTo(L, side, () => at(L, X, 0, () => barRun(L, -hd + 4, hd, c, { joinStart: true }), -TAU / 4));
 // mitre: a tight joint across the top, held by two bronze butterfly keys
 ink(L, line([hw - 41, hd - 41], [hw - 9, hd - 9]), 1.7, '#140a06', mat(150));
 for (const k of [34, 20]) at(L, hw - k, hd - k, () => { const q = poly([[-5, -2.6], [0, -1.1], [5, -2.6], [5, 2.6], [0, 1.1], [-5, 2.6]]); fill(L, q, '#c08a42', mat(226, 190)); ink(L, q, 1) }, -TAU / 8);
 if (wares) {
  at(L, 0, Y, () => barWares(L, -hw + 8, hw - 50, true));
  at(L, X, 0, () => barWares(L, -hd + 50, hd - 8, false), -TAU / 4);
 }
};
reusableProp('tavernCounter', { n: 3, box: o => o.corner ? [(o.w || 180) + 40, (o.d || 120) + 40] : [(o.w || 180) + 40, 92], turn: 0 });

/* Tall round turned-wood bar stool (radius 13, slightly higher & rimmed) */
PROPS.barStool = (L, o = {}) => {
 const r = 13.5, c = o.color || [128, 78, 44];
 dropShadow(L, circle(0, 0, r), 9);
 // subtle brass footring peeking out
 bronze(L, circle(0, 0, r + 1.2), 2.2, 160);
 wood(L, circle(0, 0, r), -r, -r, r * 2, r * 2, c, { top: 196, knots: 0, ink: 2.2, shine: 48 });
 // padded leather seat inset
 if (o.leather !== false) {
  const seat = circle(0, 0, r * .72);
  cloth(L, seat, -r, -r, r * 2, r * 2, o.seat || [112, 42, 36], 36);
  ink(L, seat, 1.5);
  for (let i = 0; i < 6; i++) {
   const a = i * TAU / 6;
   fill(L, circle(Math.cos(a) * (r * .84), Math.sin(a) * (r * .84), 1.3), '#e0b868', mat(208, 200));
  }
 }
};
reusableProp('barStool', { n: 4, box: 56, turn: TAU });

/* Back-bar liquor stand (w x 40), wall at the top of the artwork: a raised back tier of tall spirit bottles,
   a deeper front shelf of wine bottles, stoppered decanters and upturned pewter cups, between dark oak
   uprights fixed to the wall with bronze brackets. Stands against the wall behind a tavernCounter. */
PROPS.liquorStand = (L, o = {}) => {
 const w = o.w || 164, hw = w / 2, c = o.color || pick(TONE.darkwood), frame = box(-hw, -20, w, 40, 2);
 const glass = [...BAR_GLASS, [176, 132, 60], [70, 40, 30]], bottle = (x, y, r, col) => barBottle(L, x, y, r, rgb(col, rr(.85, 1.1)));
 dropShadow(L, frame, 16);
 fill(L, frame, '#120a08', mat(140));
 wood(L, box(-hw, -20, w, 13, 1), -hw, -20, w, 13, c.map(v => v * 1.12), { top: 214, ink: 1.6, knots: 0 });
 wood(L, box(-hw, -7, w, 27, 1), -hw, -7, w, 27, c, { top: 196, ink: 1.6, knots: .2 });
 // back tier: tall spirits, shoulder to shoulder
 for (let x = -hw + 11; x < hw - 9; x += rr(9, 10.4)) if (R() > .06) bottle(x, -13.5 + rr(-.4, .4), rr(3.8, 4.4), pick(glass));
 // front shelf: wine bottles, the odd decanter and pewter cups
 for (let x = -hw + 12; x < hw - 12;) {
  const k = R(), y = 6.5 + rr(-1.2, 1.2);
  if (k < .62) { const r = rr(5.2, 6.2); bottle(x + r - 4, y, r, pick(glass)); x += r * 2 + rr(1.5, 3) }
  else if (k < .8) { // decanter: clear glass, amber spirit, glass stopper
   dropShadow(L, circle(x + 3, y, 7), 4);
   fill(L, circle(x + 3, y, 7), '#b8d0d0aa', mat(214, 240)); fill(L, circle(x + 3, y, 5), '#b06a20cc', mat(206, 180));
   ink(L, circle(x + 3, y, 7), 1.3); fill(L, circle(x + 3, y, 2.2), '#e8f4f4', mat(236, 240)); ink(L, circle(x + 3, y, 2.2), .8);
   x += 17;
  } else { fill(L, circle(x + 1, y, 3.6), rgb(TONE.iron, 1.05), mat(214, 190)); ink(L, circle(x + 1, y, 3.6), 1.1); x += 10 }
 }
 // oak uprights at the ends and the middle; bronze wall brackets
 for (const ux of [-hw, -4, hw - 8]) wood(L, box(ux, -20, 8, 40, 1), ux, -20, 8, 40, c.map(v => v * 1.18), { top: 234, ink: 1.8, knots: 0 });
 for (const ux of [-hw + 1, hw - 7]) { fill(L, box(ux, -19, 6, 6, 1), rgb(TONE.bronze, .95), mat(232, 210)); ink(L, box(ux, -19, 6, 6, 1), 1.1) }
 ink(L, frame, 2.6);
};
reusableProp('liquorStand', { n: 4, box: o => [(o.w || 164) + 40, 80], turn: 0 });

/* Tapped beer keg resting horizontally on a timber cradle with brass spigot */
PROPS.tankardCluster = (L, o = {}) => {
 const spots = [[-9, -6, 6.6, true], [8, -5, 6.2, false], [-1, 8, 6.8, true]], skip = R() < .4 ? R() * 3 | 0 : -1;
 // a ring of spilt ale on the boards
 ink(L, arcLine(5, 6, 5.4, .4, 5.2), 1.3, 'rgba(150,84,24,.42)', mat(142, 210));
 spots.forEach(([x, y, r, frothy], i) => {
  if (i === skip) return;
  at(L, x, y, () => {
   const h = new Path2D(); h.moveTo(r * .8, -3); h.bezierCurveTo(r + 5.4, -4.4, r + 5.4, 4.4, r * .8, 3); iron(L, h, 1.9, 214);
   dropShadow(L, circle(0, 0, r), 4);
   fill(L, circle(0, 0, r), rgb([112, 72, 42]), mat(196, 40)); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; ink(L, line([Math.cos(a) * r * .72, Math.sin(a) * r * .72], [Math.cos(a) * r, Math.sin(a) * r]), .8, '#1c0f0ac0') }
   ink(L, circle(0, 0, r * .95), r * .15, rgb(TONE.iron, 1.02), mat(232, 210)); ink(L, arcLine(0, 0, r * .95, -2.9 - .4, -1.6 - .4), .8, '#eef2fcc0'); ink(L, circle(0, 0, r), 1.4);
   const g = L.a.createRadialGradient(-1, -1, 0, 0, 0, r * .74); g.addColorStop(0, '#e89a34'); g.addColorStop(1, '#8a4a12'); fill(L, circle(0, 0, r * .74), g, mat(186, 220)); ink(L, circle(0, 0, r * .74), 1);
   if (frothy) { for (let k = 0; k < 15; k++) { const a = R() * TAU, d = Math.sqrt(R()) * r * .5, s = rr(.9, 2); fill(L, circle(Math.cos(a) * d, Math.sin(a) * d, s), pick(['#fff8e6', '#f3e4c2', '#fffdf4']), mat(222, 40)); ink(L, circle(Math.cos(a) * d, Math.sin(a) * d, s), .35, '#a8824c90') } }
   else { ink(L, arcLine(0, 0, r * .52, -2.8, -1.5), 1, '#ffe3a8c0'); for (let k = 0; k < 5; k++) fill(L, circle(rr(-r, r) * .4, rr(-r, r) * .4, .6), '#ffe9b8b0') }
  }, R() * TAU);
 });
};
reusableProp('tankardCluster', { n: 6, box: 64, turn: TAU });

/* Cluster of dark green/amber wine bottles & brass goblets */
PROPS.wineBottles = (L, o = {}) => {
 const cols = [[44, 104, 58], [118, 42, 48], [156, 94, 38], [50, 90, 64]], s = R() * 4 | 0;
 at(L, -4, 9, () => lyingBottle(L, 30, 4.6, cols[s], { full: .7 }), rr(-.4, .1));
 [[-8, -6, 5.6], [3.5, -9, 5.4]].forEach(([x, y, r], i) => vial(L, x, y, r, cols[(s + i + 1) % 4], { stop: i ? 'wax' : 'cork' }));
 // a gilt goblet of red wine
 dropShadow(L, circle(12.5, 2, 5.4), 4); fill(L, circle(12.5, 2, 5.4), rgb(TONE.gold, .95), mat(226, 230)); ink(L, circle(12.5, 2, 5.4), 1.4);
 const g = L.a.createRadialGradient(13.5, 3.2, .4, 12.5, 2, 4); g.addColorStop(0, '#b42a3c'); g.addColorStop(1, '#4a0a16'); fill(L, circle(12.5, 2, 4), g, mat(190, 230)); ink(L, circle(12.5, 2, 4), .9); ink(L, arcLine(12.5, 2, 4.8, -2.9, -1.4), .9, '#fff2c0'); ink(L, arcLine(12.5, 2, 2.6, -2.7, -1.7), .9, '#ffc8cca0');
};
reusableProp('wineBottles', { n: 6, box: 64, turn: TAU });

/* Wooden serving platter with roasted meat, bread slices & greens */
PROPS.foodPlatter = (L, o = {}) => {
 Food.board(L, 51, 34, [152, 98, 56], { oval: true });
 const t = (o.look ?? R() * 3 | 0) % 3;
 for (const [x, y, a] of [[-17, -5, 2.8], [-12, -11, -2], [13, -11, -.9], [19, -2, 0], [12, 11, 1], [-12, 11, 2.2], [0, -13, -1.5], [1, 13, 1.6]]) at(L, x, y, () => Inked.leaf(L, 7, [94, 146, 58].map(v => v * rr(.88, 1.1)), .36), a);
 if (t === 0) at(L, 0, 0, () => Food.fowl(L, 33)); else if (t === 1) at(L, -1, 0, () => Food.ham(L, 34)); else { at(L, 1, -1.5, () => Food.fish(L, 38)); for (const x of [-7, -1, 5]) at(L, x, 8, () => Food.lemon(L, 2.8), R()) }
 for (const [x, y] of [[-18, 5], [-13, 10], [15, -8], [9, -11.6]]) at(L, x, y, () => Food.potato(L, 3.5), R() * TAU);
 for (const [x, y, a] of [[15, 8, .5], [-15, -8, 3.4]]) at(L, x, y, () => Food.carrot(L, 10, false), a);
};
reusableProp('foodPlatter', { n: 5, box: 84, turn: TAU, make: (L, o, i) => PROPS.foodPlatter(L, { ...o, look: i }) });

/* Round copper/wood tavern serving tray carrying tankards & a bowl */
PROPS.servingTray = (L, o = {}) => {
 const r = 19;
 Food.board(L, r * 2, r * 2, [136, 86, 50], { round: true });
 Inked.rod(L, circle(0, 0, r - 1), 2, [206, 144, 66], 214, { shine: 200 });
 at(L, -8, -6, () => Food.mug(L, 5.7, 'ale'), 2.9); at(L, 5, -9, () => Food.mug(L, 5.7, R() < .5 ? 'ale' : 'wine'), -.6);
 at(L, -4, 8, () => Food.bowl(L, 6.8, 'stew', { spoon: -.2 })); at(L, 11, 3, () => Food.bun(L, 4.4));
};
reusableProp('servingTray', { n: 4, box: 68, turn: TAU });

/* Hanging painted tavern sign on wrought-iron bracket (protruding from top wall) */
PROPS.tavernSign = (L, o = {}) => {
 const c = o.color || [146, 94, 54], what = o.emblem || 'tankard', iron3 = [104, 110, 128];
 // wall plate, arm and two scrolls of wrought iron
 Inked.body(L, box(-13, -26, 26, 6, 1.6), iron3, 226, { d: 1, shine: 180, ink: 1.6, drop: 6 }); for (const x of [-9.5, 9.5]) fill(L, circle(x, -23, 1.2), '#e2e6f0', mat(236, 200));
 for (const s of [-1, 1]) { const p = new Path2D(); p.moveTo(s * 1, -20); p.bezierCurveTo(s * 14, -19, s * 15, -10, s * 8, -11); p.bezierCurveTo(s * 5, -12, s * 7, -15.6, s * 9, -14); Inked.rod(L, p, 1.9, iron3, 222, { shine: 180, k: .8 }) }
 Inked.rod(L, line([0, -20], [0, -6]), 3.2, iron3, 228, { shine: 190 });
 Inked.rod(L, line([-22, -11.5], [22, -11.5]), 2.4, iron3, 226, { shine: 180, k: .8 });
 for (const s of [-1, 1]) for (let i = 0; i < 3; i++) ink(L, circle(s * 20, -11 + i * 2.6, 1.5), 1.1, '#c2c8d4', mat(222, 200));
 // the board, cut to a shape, with a painted field and a gilt line
 at(L, 0, 7, () => {
  const b = new Path2D(); b.moveTo(-28, -11); b.quadraticCurveTo(-14, -11, -9, -14); b.lineTo(9, -14); b.quadraticCurveTo(14, -11, 28, -11); b.quadraticCurveTo(24, 0, 28, 11); b.quadraticCurveTo(14, 11, 9, 15); b.lineTo(-9, 15); b.quadraticCurveTo(-14, 11, -28, 11); b.quadraticCurveTo(-24, 0, -28, -11); b.closePath();
  dropShadow(L, b, 11); wood(L, b, -28, -14, 56, 29, c, { top: 226, knots: 0, ink: 2.2 });
  const f = at0 => { at(L, 0, .4, at0, 0, .82) }; f(() => { fill(L, b, { tankard: '#2f5a4e', moon: '#263b66', crown: '#7a2430', fish: '#2d5f72' }[what] || '#2f5a4e', mat(228, 40)); ink(L, b, 1.6, '#e6b95c', mat(234, 180)) });
  if (what === 'moon') { const m = new Path2D(); m.arc(-1, 0, 9, .7, 5.3); m.quadraticCurveTo(-3, 0, -1 + Math.cos(.7) * 9, Math.sin(.7) * 9); m.closePath(); Inked.body(L, m, [246, 226, 150], 236, { d: 1, ink: 1.3, drop: 0, shine: 120 }); for (const [x, y, r] of [[9, -4, 2], [13, 3, 1.4], [-15, -2, 1.5]]) fill(L, poly(ngon(8, r, 0).map((v, i) => [x + v[0] * (i % 2 ? .4 : 1.2), y + v[1] * (i % 2 ? .4 : 1.2)])), '#fdf0c0', mat(236, 100)) }
  else if (what === 'crown') { Inked.body(L, poly([[-11, 7], [-13, -6], [-6, 0], [0, -9], [6, 0], [13, -6], [11, 7]]), [236, 184, 78], 236, { d: 1.2, ink: 1.5, drop: 0, shine: 180 }); ink(L, line([-10, 4], [10, 4]), 1.2, '#8a4f1c'); for (const [x, y] of [[-13, -7], [0, -10], [13, -7]]) { fill(L, circle(x, y, 1.8), '#f8e6b0', mat(240, 160)); ink(L, circle(x, y, 1.8), .9) } }
  else if (what === 'fish') Food.fish(L, 34, [226, 176, 92]);
  else { // a tankard in profile, foam running over
   const h = new Path2D(); h.moveTo(6, -4); h.bezierCurveTo(14, -5, 14, 7, 6, 5.6); Inked.rod(L, h, 2.4, [228, 170, 76], 234, { shine: 160 }); Inked.body(L, poly([[-7.4, -6], [7.4, -6], [6.4, 10], [-6.4, 10]]), [232, 176, 80], 236, { d: 1.4, ink: 1.5, drop: 0, shine: 160 }); for (const y of [-1, 6.4]) ink(L, line([-6.8, y], [6.8, y]), 1.3, '#8a4f1c'); const m = smooth([[-9.4, -6], [-8, -10.4], [-3.6, -10], [0, -12.4], [4.4, -10], [8.6, -9.6], [9.2, -5], [5, -4], [3, -1.4], [.8, -4.2], [-5, -3.6]]); Inked.body(L, m, [255, 246, 222], 242, { d: .9, ink: 1.4, drop: 0 }) }
 }, rr(-.04, .04));
};
reusableProp('tavernSign', { n: 3, box: [100, 96], turn: 0 });

/* Tabletop cluster of ivory dice, playing cards & brass coins */
PROPS.diceCards = (L, o = {}) => {
 // fanned playing cards
 for (let i = 0; i < 4; i++) {
  at(L, rr(-10, 4), rr(-6, 8), () => {
   const card = box(-4.5, -6.5, 9, 13, 1);
   dropShadow(L, card, 2);
   fill(L, card, '#efe6ce', mat(196, 30));
   ink(L, card, 1.1);
   fill(L, circle(0, 0, 1.8), i % 2 ? '#b82c2c' : '#24202c', mat(198));
  }, rr(-.7, .7));
 }
 // two bone dice
 for (const [dx, dy] of [[9, -5], [14, 4]]) {
  at(L, dx, dy, () => {
   const d = box(-3.5, -3.5, 7, 7, 1.2);
   dropShadow(L, d, 2);
   fill(L, d, '#f4edd8', mat(208, 60));
   ink(L, d, 1.1);
   fill(L, circle(0, 0, .9), '#1a1418');
   fill(L, circle(-1.7, -1.7, .8), '#1a1418');
   fill(L, circle(1.7, 1.7, .8), '#1a1418');
  }, R() * TAU);
 }
 // three wagered coins
 for (let i = 0; i < 3; i++) {
  const cx = rr(-14, 12), cy = rr(-10, 12);
  fill(L, circle(cx, cy, 2.2), rgb(TONE.gold), mat(202, 220));
  ink(L, circle(cx, cy, 2.2), .8);
 }
};
reusableProp('diceCards', { n: 6, box: 60, turn: TAU });

/* Wall-mounted wooden notice board with pinned parchment bills (wall at top: 88 x 22) */
PROPS.noticeBoard = (L, o = {}) => {
 const w = o.w || 88, hw = w / 2, h = 27, c = [142, 92, 54];
 const b = box(-hw, -h / 2, w, h, 2);
 dropShadow(L, b, 9);
 fill(L, b, '#c08d56', mat(196, 6)); clipTo(L, b, () => { for (let i = 0; i < w * 2.4; i++) fill(L, circle(rr(-hw, hw), rr(-h / 2, h / 2), rr(.4, 1)), R() < .5 ? '#8a5a2e90' : '#e6b87a90'); fill(L, box(-hw, -h / 2, w, 6.4), '#2a120850') });
 // bills in a ragged row: text, a face, a sealed writ, a map
 const n = Math.max(3, Math.round(w / 17)), first = R() * 4 | 0;
 for (let i = 0; i < n; i++) at(L, -hw + 5 + (w - 10) * (i + .5) / n, rr(-1.4, 1.8), () => {
  const pw = rr(11, 14.5), ph = rr(14, 18), k = (first + i) % 4, p = poly([[-pw / 2, -ph / 2], [pw / 2, -ph / 2 + rr(-.6, .6)], [pw / 2, ph / 2 - (k === 1 ? 3 : 0)], [pw / 2 - (k === 1 ? 3 : 0), ph / 2], [-pw / 2, ph / 2 + rr(-.6, .6)]]);
  Inked.body(L, p, pick([[244, 228, 188], [232, 210, 164], [250, 240, 212]]), 208, { d: .9, ink: 1.2, drop: 4, shine: 8, light: .2 });
  const text = (y0, y1) => { for (let y = y0; y < y1; y += 2.1) ink(L, line([-pw / 2 + 2, y], [pw / 2 - rr(2, 5), y]), .7, '#5a3f28c0') };
  if (k === 1) { ink(L, line([-pw * .28, -ph / 2 + 3], [pw * .28, -ph / 2 + 3]), 1.4, '#7a2a20'); ink(L, circle(0, -.6, 2.5), .9, '#4a3220'); fill(L, arcLine(0, -.8, 2.7, Math.PI, TAU), '#4a3220'); ink(L, arcLine(0, 5.6, 4, -2.8, -.35), .9, '#4a3220') }
  else if (k === 2) { text(-ph / 2 + 3.4, ph / 2 - 6); Inked.body(L, Inked.lump(2.2, 7, .1), [186, 44, 40], 222, { d: .5, ink: .9, drop: 2, shine: 120 }) }
  else if (k === 3) { ink(L, smooth([[-3, -3], [1, -5], [4, -1], [1, 3], [-4, 2]]), .9, '#6a4a2c'); ink(L, line([-2, 4], [2, 6]), .9, '#a83428'); ink(L, line([2, 4], [-2, 6]), .9, '#a83428') }
  else text(-ph / 2 + 3.4, ph / 2 - 1.6);
  fill(L, circle(rr(-.6, .6), -ph / 2 + 1.5, 1.3), pick(['#c8382e', '#3f72b0', '#dcae3c']), mat(232, 160)); ink(L, circle(0, -ph / 2 + 1.5, 1.4), .7);
 }, rr(-.1, .1));
 for (const y of [-h / 2 - 3, h / 2 - 2]) wood(L, box(-hw - 3, y, w + 6, 5, 1.4), -hw - 3, y, w + 6, 5, c, { top: 222, knots: 0, ink: 1.7 });
 for (const x of [-hw - 3, hw - 2]) wood(L, box(x, -h / 2 - 3, 5, h + 6, 1.4), x, -h / 2 - 3, 5, h + 6, c.map(v => v * .88), { top: 226, knots: 0, ink: 1.7 });
};
reusableProp('noticeBoard', { n: 4, box: o => [(o.w || 88) + 40, 64], turn: 0 });
