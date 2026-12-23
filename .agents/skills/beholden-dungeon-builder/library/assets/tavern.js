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
 const p = smooth([[-21, -10], [0, -15], [21, -10], [24, 0], [21, 10], [0, 15], [-21, 10], [-24, 0]]);
 dropShadow(L, p, 6);
 wood(L, p, -24, -15, 48, 30, [144, 98, 56], { top: 204, knots: 0, ink: 2 });
 // garnished greens
 for (let i = 0; i < 6; i++) {
  fill(L, circle(rr(-14, 14), rr(-7, 7), rr(3, 5)), rgb([74, 118, 54], rr(.85, 1.15)), mat(210, 30));
 }
 // golden roast joint
 const roast = smooth([[-12, -5], [0, -8], [11, -4], [12, 4], [2, 8], [-11, 5]]);
 fill(L, roast, '#a65424', mat(224, 95));
 ink(L, roast, 1.6);
 ink(L, line([-6, -3], [6, -1]), 1.6, '#d88c48');
 // exposed bone end
 fill(L, circle(13, 0, 3), '#ede4cc', mat(220, 40));
 ink(L, circle(13, 0, 3), 1.2);
 // two crusty bread slices
 for (const [bx, by] of [[-14, 4], [-11, -6]]) {
  fill(L, circle(bx, by, 4.2), '#d8a85e', mat(214, 20));
  ink(L, circle(bx, by, 4.2), 1.2);
 }
};
reusableProp('foodPlatter', { n: 5, box: 84, turn: TAU });

/* Round copper/wood tavern serving tray carrying tankards & a bowl */
PROPS.servingTray = (L, o = {}) => {
 const r = 18;
 dropShadow(L, circle(0, 0, r), 6);
 wood(L, circle(0, 0, r), -r, -r, r * 2, r * 2, [118, 74, 44], { top: 202, knots: 0, ink: 2 });
 bronze(L, circle(0, 0, r - 1), 2.8, 214);
 // two mugs and a stew bowl
 for (const [x, y] of [[-6, -5], [7, -3]]) {
  fill(L, circle(x, y, 5), rgb(TONE.iron, .9), mat(218, 190));
  fill(L, circle(x, y, 3.4), '#d88c30', mat(212, 120));
  ink(L, circle(x, y, 5), 1.4);
 }
 fill(L, circle(0, 7, 6.2), '#c8bda4', mat(216, 80));
 fill(L, circle(0, 7, 4.4), '#8a4822', mat(210, 120));
 ink(L, circle(0, 7, 6.2), 1.4);
};
reusableProp('servingTray', { n: 4, box: 68, turn: TAU });

/* Hanging painted tavern sign on wrought-iron bracket (protruding from top wall) */
PROPS.tavernSign = (L, o = {}) => {
 // iron bracket arm
 iron(L, line([0, -24], [0, 18]), 4.5, 224);
 iron(L, line([-12, -22], [12, -22]), 5.5, 232);
 // timber signboard hanging slightly askew
 at(L, 0, 4, () => {
  const b = slab(-26, -12, 52, 24, .8, 3);
  dropShadow(L, b, 10);
  wood(L, b, -26, -12, 52, 24, o.color || [124, 78, 44], { top: 222, knots: 0, ink: 2.2 });
  bronze(L, box(-22, -8, 44, 16, 2), 1.6, 230);
  // painted golden tankard emblem
  fill(L, box(-5, -5, 10, 10, 2), '#e8b648', mat(232, 160));
  ink(L, box(-5, -5, 10, 10, 2), 1.2);
 }, rr(-.08, .08));
};
reusableProp('tavernSign', { n: 3, box: [96, 88], turn: 0 });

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
 const w = o.w || 88, hw = w / 2;
 const b = box(-hw, -10, w, 20, 2);
 dropShadow(L, b, 8);
 wood(L, b, -hw, -10, w, 20, [96, 62, 38], { top: 218, knots: 0, ink: 2.2 });
 // cork/plank interior
 fill(L, box(-hw + 4, -6, w - 8, 12, 1), '#8c6844', mat(212, 15));
 // pinned parchment notices peeking down
 for (let x = -hw + 12; x < hw - 10; x += rr(15, 22)) {
  at(L, x, 2, () => {
   const n = box(-6, -6, 12, 13, 1);
   fill(L, n, pick(['#e8dbb2', '#dfd0a2', '#f0e4be']), mat(224, 15));
   ink(L, n, 1.1);
   fill(L, circle(0, -4, 1.4), '#c4342c', mat(232, 160));
  }, rr(-.25, .25));
 }
 ink(L, b, 2.2);
};
reusableProp('noticeBoard', { n: 4, box: [126, 54], turn: 0 });
