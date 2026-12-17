/* ============================================================================
   TAVERNS AND INNS  (prototypes/asset-bank/gemini/modules/tavern.js)
   Complements canonical PROPS: roundTable, longTable, chair, stool, barrel,
   barrelSide. All props drawn around 0,0 at 60 units = 5 ft.
   ========================================================================== */

/* Modular tavern bar counter: mode 'straight' (180 x 46) or 'corner' (L-piece 116 x 116) */
PROPS.tavernCounter = (L, o = {}) => {
 const c = o.color || [116, 72, 42], trim = c.map(v => v * .76);
 if (o.corner) {
  const p = poly([[-58, -58], [58, -58], [58, -12], [-12, -12], [-12, 58], [-58, 58]]);
  dropShadow(L, p, 18);
  wood(L, p, -58, -58, 116, 116, c, { top: 204, ink: 3 });
  bronze(L, line([54, -15], [-15, -15], [-15, 54]), 4, 218);
  ink(L, p, 3);
  return;
 }
 const w = o.w || 180, h = 46, hw = w / 2, hh = h / 2;
 const b = box(-hw, -hh, w, h, 3);
 dropShadow(L, b, 18);
 // heavy polished timber bar top planks
 for (let i = 0; i < 3; i++) {
  const ph = (h - 6) / 3, q = [-hw, -hh + i * ph, w, ph - .6];
  wood(L, slab(...q, .5, 2), ...q, c, { top: 204, ink: 1.6, shine: 58 });
 }
 // raised front moulding & brass foot/spill rail
 wood(L, box(-hw, hh - 7, w, 7, 2), -hw, hh - 7, w, 7, trim, { top: 214, ink: 1.8, knots: 0 });
 bronze(L, line([-hw + 6, hh - 2], [hw - 6, hh - 2]), 3, 222);
 // subtle mug rings & brass tap plates
 for (let i = 0; i < 3; i++) {
  ink(L, circle(rr(-hw + 22, hw - 22), rr(-hh + 10, hh - 14), 5.5), 1, '#26140a66');
 }
 ink(L, b, 2.8);
};
reusableProp('tavernCounter', { n: 3, box: o => o.corner ? [156, 156] : [(o.w || 180) + 40, 86], turn: 0 });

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

/* Tapped beer keg resting horizontally on a timber cradle with brass spigot */
PROPS.tankardCluster = (L, o = {}) => {
 const spots = [[-9, -6, 6.2, true], [8, -4, 5.8, false], [-1, 8, 6.5, true]];
 for (const [x, y, r, frothy] of spots) {
  if (R() < .15) continue;
  const a = R() * TAU;
  at(L, x, y, () => {
   dropShadow(L, circle(0, 0, r), 4);
   // handle
   iron(L, line([r - 1, -2.5], [r + 4, 0], [r - 1, 2.5]), 2.4, 214);
   // pewter/wood rim
   fill(L, circle(0, 0, r), rgb(TONE.iron, .92), mat(218, 185));
   ink(L, circle(0, 0, r), 1.6);
   // amber ale & creamy foam
   fill(L, circle(0, 0, r * .72), '#c47420', mat(208, 140));
   if (frothy) {
    fill(L, circle(-1, -1, r * .48), '#f5ead0', mat(216, 40));
    fill(L, circle(2, 1.5, r * .28), '#fff7e4', mat(218, 30));
   }
  }, a);
 }
};
reusableProp('tankardCluster', { n: 6, box: 64, turn: TAU });

/* Cluster of dark green/amber wine bottles & brass goblets */
PROPS.wineBottles = (L, o = {}) => {
 const cols = [[36, 86, 48], [94, 34, 38], [134, 78, 30], [42, 74, 52]];
 for (let i = 0; i < 4; i++) {
  const a = i * TAU / 4 + rr(-.3, .3), d = rr(5, 11), r = rr(4.6, 6.2);
  const x = Math.cos(a) * d, y = Math.sin(a) * d;
  dropShadow(L, circle(x, y, r), 4);
  fill(L, circle(x, y, r), rgb(pick(cols)), mat(216, 235));
  ink(L, circle(x, y, r), 1.5);
  ink(L, line([x - r * .45, y - r * .3], [x - r * .1, y - r * .55]), 1.3, '#ffffffb0');
  fill(L, circle(x, y, r * .34), '#a87c4c', mat(226, 20));
 }
 // one wine goblet beside them
 fill(L, circle(13, 8, 4.6), rgb(TONE.gold, .92), mat(218, 210));
 fill(L, circle(13, 8, 3.1), '#6e1622', mat(206, 170));
 ink(L, circle(13, 8, 4.6), 1.4);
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
