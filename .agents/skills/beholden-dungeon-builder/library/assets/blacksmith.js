/* ============================================================================
   BLACKSMITHS AND WORKSHOPS  (prototypes/asset-bank/gemini/modules/blacksmith.js)
   All props drawn around 0,0 at 60 units = 5 ft.
   Includes separated forgeCoalsSprite for glowing forge bed.
   ========================================================================== */

/* Stone & brick blacksmith hearth forge (wall at top: 148 x 96).
   Pair with forgeCoalsSprite() in draw() and flame() in atmosphere() for lit forge! */
PROPS.forge = (L, o = {}) => {
 const w = 148, h = 92, hw = w / 2, hh = h / 2;
 const body = slab(-hw, -hh, w, h, 1.5, 6);
 dropShadow(L, body, 22);
 stone(L, body, -hw, -hh, w, h, [94, 88, 92], { top: 212, ink: 3.2, hatch: 6 });
 // masonry chimney breast along back edge
 const ch = slab(-hw + 8, -hh - 4, w - 16, 26, 1.2, 4);
 stone(L, ch, -hw + 8, -hh - 4, w - 16, 26, [82, 76, 82], { top: 242, ink: 2.6, hatch: 4 });
 // recessed iron firepot / coal bed
 const pot = box(-36, -12, 72, 46, 8);
 fill(L, pot, '#120c0e', mat(115));
 iron(L, pot, 4.5, 224);
 // dark unlit coal bed (glowing coals drawn separately via forgeCoalsSprite)
 for (let i = 0; i < 24; i++) {
  const cx = rr(-30, 30), cy = rr(-6, 28), cr = rr(3, 6);
  fill(L, circle(cx, cy, cr), '#282226', mat(145, 35));
  ink(L, circle(cx, cy, cr), 1);
 }
 // iron hood rim & poker resting on stone ledge
 iron(L, line([-hw + 14, hh - 8], [hw - 14, hh - 8]), 3.6, 220);
 iron(L, line([44, -8], [62, 30]), 3, 218);
};
reusableProp('forge', { n: 3, box: [192, 140], turn: 0 });

/* Separated animated/glowing forge coals sprite for PROPS.forge */
function forgeCoalsSprite() {
 return spriteLayer(78, 52, L => {
  const g = L.a.createRadialGradient(0, 0, 4, 0, 0, 34);
  g.addColorStop(0, '#fff4b8');
  g.addColorStop(.45, '#ff781c');
  g.addColorStop(1, '#5a120400');
  fill(L, box(-34, -20, 68, 40, 8), g, mat(150, 0, 255));
  for (let i = 0; i < 26; i++) {
   const x = rr(-28, 28), y = rr(-14, 14), r = rr(2.4, 5.2), hot = R() < .72;
   fill(L, circle(x, y, r), hot ? pick(['#ff9428', '#ff5414', '#ffe484']) : '#2a1c1a', mat(160, 0, hot ? 255 : 20));
   ink(L, circle(x, y, r), .9);
  }
 }, 67);
}

/* Horned cast-iron blacksmith anvil mounted on a heavy oak stump (~72 x 52) */
PROPS.anvil = (L, o = {}) => {
 // oak chopping block stump underneath
 const st = smooth(ngon(10, 27, .2, 23));
 dropShadow(L, st, 14);
 wood(L, st, -28, -24, 56, 48, [122, 84, 50], { top: 184, knots: 0, ink: 2.4 });
 iron(L, smooth(ngon(10, 26, .2, 22)), 2.6, 192);
 // horned steel anvil body
 const b = smooth([[-30, -10], [-14, -13], [22, -11], [32, 0], [22, 11], [-14, 13], [-30, 10], [-40, 0]]);
 dropShadow(L, b, 10);
 stone(L, b, -40, -14, 72, 28, [86, 92, 106], { top: 230, ink: 2.8, shine: 195, hatch: 4 });
 // polished flat face highlight & hardy hole
 ink(L, line([-22, 0], [18, 0]), 2.4, '#ffffff38', mat(242, 235));
 fill(L, box(10, -4, 6.5, 6.5, 1), '#0b080c', mat(90));
 ink(L, b, 2.8);
};
reusableProp('anvil', { n: 3, box: [120, 88], turn: TAU });

/* Large leather & timber forge bellows (~72 x 44, nozzle pointing right) */
PROPS.bellows = (L, o = {}) => {
 // iron nozzle snout
 iron(L, line([16, 0], [36, 0]), 7, 204);
 // pear-shaped leather & oak paddle body
 const body = smooth([[-30, -14], [-12, -20], [8, -12], [22, -4], [22, 4], [8, 12], [-12, 20], [-30, 14], [-34, 0]]);
 dropShadow(L, body, 12);
 cloth(L, body, -34, -20, 56, 40, [92, 54, 38], 90);
 const lid = smooth([[-26, -11], [-10, -15], [10, -8], [18, 0], [10, 8], [-10, 15], [-26, 11]]);
 wood(L, lid, -28, -16, 48, 32, [126, 82, 46], { top: 214, knots: 0, ink: 2 });
 // brass rivets along leather seam
 for (const [rx, ry] of [[-24, -10], [-10, -13], [6, -7], [-24, 10], [-10, 13], [6, 7]]) {
  fill(L, circle(rx, ry, 2), rgb(TONE.bronze, 1.15), mat(226, 210));
 }
 ink(L, body, 2.6);
};
reusableProp('bellows', { n: 3, box: [112, 82], turn: 0 });

/* Heavy scarred blacksmith workbench with mounted iron vice, hammers & blueprints (184 x 72) */
PROPS.smithWorkbench = (L, o = {}) => {
 const w = o.w || 184, h = 72, hw = w / 2, hh = h / 2;
 const b = box(-hw, -hh, w, h, 3);
 dropShadow(L, b, 20);
 for (let i = 0; i < 3; i++) {
  const ph = h / 3, q = [-hw, -hh + i * ph, w, ph - .8];
  wood(L, slab(...q, .8, 2), ...q, [104, 68, 42], { top: 188, ink: 2 });
 }
 // iron edge bands
 for (const sx of [-1, 1]) iron(L, line([sx * (hw - 4), -hh + 3], [sx * (hw - 4), hh - 3]), 5, 208);
 ink(L, b, 3);
 // mounted cast-iron bench vice on front-left corner
 const vx = -hw + 28, vy = hh - 4;
 fill(L, box(vx - 11, vy - 10, 22, 16, 2), '#4e5462', mat(222, 185));
 ink(L, box(vx - 11, vy - 10, 22, 16, 2), 2);
 iron(L, line([vx - 14, vy + 9], [vx + 14, vy + 9]), 3, 228);
 // tools, horseshoe & iron ingots on top
 at(L, -22, -4, () => PROPS.smithTools(L, {}), .2, .9);
 at(L, 48, -6, () => PROPS.ingotStack(L, { tone: TONE.iron }), -.1, .8);
 // horseshoe & metal filings
 iron(L, (() => { const p = new Path2D(); p.arc(14, 14, 7.5, .4, Math.PI * 1.6); return p; })(), 3.2, 214);
};
reusableProp('smithWorkbench', { n: 3, box: [226, 114], turn: 0 });

/* Crossed smithing hammer, tongs & cold chisel (~42 units) */
PROPS.smithTools = (L, o = {}) => {
 // iron tongs
 at(L, 2, 0, () => {
  iron(L, line([-18, -5], [4, 0], [17, -4]), 2.6, 212);
  iron(L, line([-18, 5], [4, 0], [17, 4]), 2.6, 212);
  fill(L, circle(4, 0, 3), '#d0d6e4', mat(220, 215));
 }, -.35);
 // heavy ball-peen / cross-peen hammer
 at(L, -4, 4, () => {
  dropShadow(L, box(-16, -2.5, 32, 5, 2), 4);
  wood(L, box(-16, -2.5, 28, 5, 2), -16, -2.5, 28, 5, [138, 94, 54], { top: 214, knots: 0, ink: 1.5 });
  const head = box(8, -9, 10, 18, 2);
  fill(L, head, '#6a7282', mat(226, 195));
  ink(L, head, 1.8);
 }, .45);
};
reusableProp('smithTools', { n: 5, box: 72, turn: TAU });

/* Sandstone sharpening grinding wheel in wooden water trough (~68 x 44) */
PROPS.grindingWheel = (L, o = {}) => {
 const tr = box(-28, -17, 56, 34, 3);
 dropShadow(L, tr, 12);
 wood(L, tr, -28, -17, 56, 34, [118, 76, 44], { top: 186, ink: 2.4 });
 fill(L, box(-22, -11, 44, 22, 2), '#1e2c36', mat(150, 200));
 // thick circular sandstone wheel seen edge-on
 const wh = box(-20, -6.5, 40, 13, 3);
 stone(L, wh, -20, -6.5, 40, 13, [176, 162, 134], { top: 236, ink: 2.2, hatch: 4, shine: 35 });
 // iron axle & hand crank
 iron(L, line([0, -21], [0, 22]), 4, 224);
 iron(L, line([0, 22], [11, 22]), 3.4, 228);
};
reusableProp('grindingWheel', { n: 3, box: [106, 86], turn: 0 });

/* Wall-mounted tool rack holding hammers, tongs & chisels (wall at top: 112 x 26) */
PROPS.toolRack = (L, o = {}) => {
 const w = o.w || 112, hw = w / 2;
 const bar = box(-hw, -10, w, 14, 2);
 dropShadow(L, bar, 8);
 wood(L, bar, -hw, -10, w, 14, [96, 62, 38], { top: 222, knots: 0, ink: 2.2 });
 // hanging tools spaced along the rack
 for (let x = -hw + 14; x < hw - 10; x += 20) {
  wood(L, box(x - 2, -4, 4, 18, 1), x - 2, -4, 4, 18, [142, 98, 56], { top: 214, knots: 0, ink: 1.3 });
  fill(L, box(x - 6, -9, 12, 6, 1), '#727a8c', mat(232, 200));
  ink(L, box(x - 6, -9, 12, 6, 1), 1.4);
 }
};
reusableProp('toolRack', { n: 3, box: [148, 60], turn: 0 });

/* Standing timber weapon rack holding swords, spears & battleaxes (124 x 36) */
PROPS.weaponRack = (L, o = {}) => {
 const w = o.w || 124, hw = w / 2;
 const base = box(-hw, -14, w, 28, 3);
 dropShadow(L, base, 12);
 wood(L, base, -hw, -14, w, 28, [104, 66, 40], { top: 194, knots: 0, ink: 2.4 });
 // weapons lined up in slots
 for (let x = -hw + 14; x < hw - 10; x += 18) {
  const t = R();
  if (t < .45) {
   // longsword hilt & pommel protruding
   iron(L, line([x, -16], [x, 12]), 3.5, 224);
   bronze(L, line([x - 7, 5], [x + 7, 5]), 3, 234);
   fill(L, circle(x, 13, 3), rgb(TONE.bronze, 1.1), mat(236, 210));
  } else if (t < .78) {
   // spear shaft & steel point
   wood(L, box(x - 2, -16, 4, 30, 1), x - 2, -16, 4, 30, [140, 96, 56], { top: 218, knots: 0, ink: 1.2 });
   fill(L, poly([[x, -21], [x + 4, -12], [x - 4, -12]]), '#c8d0de', mat(232, 230));
   ink(L, poly([[x, -21], [x + 4, -12], [x - 4, -12]]), 1.2);
  } else {
   // battleaxe head
   wood(L, box(x - 2, -12, 4, 24, 1), x - 2, -12, 4, 24, [126, 84, 48], { top: 216, knots: 0, ink: 1.2 });
   const ax = poly([[x - 8, -11], [x + 8, -11], [x + 6, -3], [x - 6, -3]]);
   fill(L, ax, '#9aa2b2', mat(230, 210)); ink(L, ax, 1.4);
  }
 }
 wood(L, box(-hw, -4, w, 7, 1), -hw, -4, w, 7, [122, 80, 48], { top: 226, knots: 0, ink: 1.8 });
};
reusableProp('weaponRack', { n: 4, box: [164, 78], turn: 0 });

/* Wooden mannequin armour stand displaying plate pauldrons, cuirass & helm (~48 x 44) */
PROPS.armourStand = (L, o = {}) => {
 const tone = o.tone || TONE.iron;
 dropShadow(L, circle(0, 0, 22), 14);
 // wooden base plinth
 wood(L, circle(0, 0, 18), -18, -18, 36, 36, [104, 68, 42], { top: 170, knots: 0, ink: 2 });
 // broad steel pauldrons (shoulders)
 for (const sx of [-1, 1]) {
  const sh = smooth([[sx * 8, -11], [sx * 22, -8], [sx * 24, 0], [sx * 21, 9], [sx * 8, 11]]);
  fill(L, sh, rgb(tone, .92), mat(224, 210));
  ink(L, sh, 2);
  bronze(L, line([sx * 19, -6], [sx * 19, 6]), 1.6, 232);
 }
 // cuirass breastplate
 const torso = box(-13, -10, 26, 20, 6);
 fill(L, torso, rgb(tone, 1.05), mat(232, 220));
 ink(L, torso, 2.2);
 // crowned greathelm on top
 fill(L, circle(0, 0, 10.5), rgb(tone, 1.15), mat(246, 235));
 ink(L, circle(0, 0, 10.5), 2.2);
 ink(L, line([-6, 4], [6, 4]), 2.2, '#141018', mat(180));
 bronze(L, line([0, -10], [0, 3]), 2, 250);
};
reusableProp('armourStand', { n: 3, box: 86, turn: 0 });

/* Neatly stacked iron, bronze or gold metal ingots (~40 x 32) */
PROPS.ingotStack = (L, o = {}) => {
 const t = o.tone || TONE.iron;
 const drawBar = (x, y, rot, h) => at(L, x, y, () => {
  const b = box(-12, -4.5, 24, 9, 1.8);
  dropShadow(L, b, 4);
  fill(L, b, rgb(t, rr(.9, 1.12)), mat(h, 225));
  ink(L, b, 1.6);
  ink(L, line([-9, -2], [9, -2]), 1.4, '#ffffff66');
 }, rot);
 drawBar(-2, -8, .05, 198);
 drawBar(1, 2, -.04, 198);
 drawBar(-1, 11, .06, 198);
 drawBar(0, -3, .12, 216);
 drawBar(2, 6, -.08, 216);
};
reusableProp('ingotStack', { n: 4, box: 72, turn: TAU });

/* Pile of scrap metal: bent iron bands, nails, broken gear & offcuts (~48 units) */
PROPS.scrapMetal = (L, o = {}) => {
 for (let i = 0; i < 6; i++) {
  const x = rr(-16, 16), y = rr(-14, 14), a = R() * TAU;
  at(L, x, y, () => {
   const p = box(-9, -3, rr(12, 20), rr(4, 7), 1);
   dropShadow(L, p, 3);
   fill(L, p, rgb(TONE.iron, rr(.55, .95)), mat(174 + i * 6, 165));
   ink(L, p, 1.4);
  }, a);
 }
 iron(L, line([-14, -8], [0, -13], [14, -4]), 3.2, 196);
 iron(L, circle(6, 7, 7), 2.8, 194);
};
reusableProp('scrapMetal', { n: 5, box: 84, turn: TAU });

/* Heavy iron-banded wooden quenching water trough (76 x 42) */
PROPS.quenchTrough = (L, o = {}) => {
 const w = 76, h = 42, hw = w / 2, hh = h / 2;
 const b = box(-hw, -hh, w, h, 4);
 dropShadow(L, b, 14);
 wood(L, b, -hw, -hh, w, h, [104, 68, 42], { top: 204, ink: 2.8 });
 // dark reflective quenching water inside
 const water = box(-hw + 7, -hh + 7, w - 14, h - 14, 2);
 fill(L, water, '#182c36', mat(146, 245));
 const g = L.a.createLinearGradient(-hw, -hh, hw, hh);
 g.addColorStop(0, '#6c9cb055'); g.addColorStop(1, '#00000000');
 L.a.fillStyle = g; L.a.fill(water);
 ink(L, water, 1.8);
 // iron corner straps
 for (const sx of [-1, 1]) iron(L, line([sx * (hw - 12), -hh], [sx * (hw - 12), hh]), 3.6, 214);
};
reusableProp('quenchTrough', { n: 3, box: [116, 82], turn: 0 });

registerAssetPart("forge","forgeCoalsSprite", o => () => forgeCoalsSprite());
