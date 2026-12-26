/* ============================================================================
   BLACKSMITHS AND WORKSHOPS  (library/assets/blacksmith.js)
   All props drawn around 0,0 at 60 units = 5 ft.
   Includes separated forgeCoalsSprite for glowing forge bed.
   ========================================================================== */

/* Stone & brick blacksmith hearth forge (wall at top: 148 x 96).
   Pair with forgeCoalsSprite() in draw() and flame() in atmosphere() for lit forge! */
const smithStone = (L, q, c, top, o = {}) => { const [x, y, w, h] = q, p = slab(x, y, w, h, .6, o.cut ?? 5); if (o.drop) dropShadow(L, p, o.drop); stone(L, p, x, y, w, h, c.map(v => v * .76), { top: top - 18, ink: 2.4, hatch: 0, shine: 40 }); Inked.body(L, slab(x + 4, y + 4, w - 8, h - 8, .5, 3), c, top, { d: 1.7, ink: 1, drop: 0, shine: 56, light: .26, shade: .24 }) };
/* make:'monolith' — a hearth of great blocks to work at from three sides, bronze air grates left and right. The firepot, and so the coals, stay where they are */
function monolithForge(L) {
 const g = [116, 118, 130], bronze = [196, 142, 74], foot = poly([[-60, -47], [60, -47], [74, -33], [74, 33], [60, 47], [-60, 47], [-74, 33], [-74, -33]]);
 dropShadow(L, foot, 22); stone(L, foot, -74, -47, 148, 94, g.map(v => v * .6), { top: 176, ink: 3, hatch: 2 });
 for (const x of [-64, -22, 22]) smithStone(L, [x, -42, x === -22 ? 43 : 42, 24], g.map(v => v * rr(.96, 1.06)), 236);
 for (const s of [-1, 1]) {
  smithStone(L, [s > 0 ? 42 : -68, -16, 26, 34], g.map(v => v * rr(.92, 1.02)), 218); smithStone(L, [s > 0 ? 42 : -62, 20, 20, 21], g.map(v => v * .94), 210, { cut: 4 });
  const x = s * 55; fill(L, box(x - 8, -9, 16, 20, 2), '#0e0a10', mat(120)); for (const y of [-5, 1, 7]) Inked.rod(L, line([x - 7, y], [x + 7, y]), 2.6, bronze, 222, { shine: 180 }); ink(L, box(x - 8, -9, 16, 20, 2), 1.6);
 }
 smithStone(L, [-41, 34, 82, 11], g.map(v => v * .98), 206, { cut: 3 });
 const pot = box(-37, -13, 74, 48, 5); fill(L, pot, '#120c0e', mat(115));
 for (let i = 0; i < 24; i++) { const c = circle(rr(-30, 30), rr(-6, 28), rr(3, 6)); fill(L, c, '#282226', mat(145, 35)); ink(L, c, 1) }
 Inked.rod(L, pot, 5.6, [104, 110, 126], 230, { shine: 170 });
 for (const [x, y] of [[-37, -13], [37, -13], [-37, 35], [37, 35]]) Inked.body(L, poly([[x, y - 7], [x + 7, y], [x, y + 7], [x - 7, y]]), bronze, 242, { d: 1, ink: 1.4, drop: 3, shine: 190 });
 for (const x of [-43, 0, 43]) Inked.body(L, poly([[x - 9, -34], [x - 3, -31], [x + 3, -31], [x + 9, -34], [x + 9, -26], [x + 3, -29], [x - 3, -29], [x - 9, -26]]), [84, 88, 102], 244, { d: .7, ink: 1.2, drop: 0, shine: 170 });
}
PROPS.forge = (L, o = {}) => {
 if (o.make === 'monolith') return monolithForge(L);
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
 // make:'block' — a broad working block, square at both ends, let into a stone plinth and pinned with bronze
 if (o.make === 'block') {
  smithStone(L, [-30, -24, 60, 48], [112, 114, 126], 176, { drop: 13, cut: 9 });
  for (const [x, y] of [[-22, -16], [22, -16], [-22, 16], [22, 16]]) Inked.body(L, circle(x, y, 3), [196, 142, 74], 206, { d: .7, ink: 1.2, drop: 0, shine: 190 });
  Inked.body(L, poly([[-22, -10], [22, -10], [26, 0], [22, 10], [-22, 10], [-26, 0]]), [96, 104, 122], 204, { d: 1.8, ink: 1.8, drop: 6, shine: 150 });
  Inked.body(L, box(-33, -11, 66, 22, 1.8), [178, 188, 206], 240, { d: 2, ink: 2.1, drop: 9, shine: 235 });
  for (const x of [-25, 25]) ink(L, line([x, -10], [x, 10]), 1.3, '#4a5266c0');
  for (let i = 0; i < 10; i++) { const x = rr(-20, 16), y = rr(-8, 8); ink(L, line([x, y], [x + rr(2, 6), y + rr(-1.5, 1.5)]), .7, R() < .5 ? '#66718a90' : '#ffffffa0') }
  const h = box(26.5, -3, 5, 6, .6); fill(L, h, '#120e14', mat(90)); ink(L, h, 1); return;
 }
 // elm block, its rings showing round the foot
 const st = Inked.lump(27, 11, .05);
 dropShadow(L, st, 14); fill(L, st, '#6b4a30', mat(168)); ink(L, st, 2.2);
 const cut0 = circle(0, 0, 23.4); wood(L, cut0, -24, -24, 48, 48, [176, 128, 78], { top: 180, knots: 0, ink: 1.4 }); for (const r of [20, 16.5, 12.4]) ink(L, circle(1, .6, r), .8, '#6a432280');
 // the spread foot, then the body: horn, step, face and square heel
 Inked.body(L, smooth([[-17, -13], [0, -10], [17, -13], [21, -8], [18, 0], [21, 8], [17, 13], [0, 10], [-17, 13], [-21, 8], [-18, 0], [-21, -8]]), [96, 104, 122], 200, { d: 1.8, shine: 150, ink: 1.8, drop: 6 });
 const horn = new Path2D(); horn.moveTo(-13, -7.6); horn.bezierCurveTo(-24, -8.4, -36, -4.4, -42, 0); horn.bezierCurveTo(-36, 4.4, -24, 8.4, -13, 7.6); horn.closePath(); Inked.body(L, horn, [150, 160, 180], 220, { d: 2.4, shine: 215, ink: 2, drop: 9 }); ink(L, line([-36, -.8], [-16, -3.6]), 1.6, '#f4f8ffb0');
 Inked.body(L, box(-15, -8.4, 8, 16.8, .8), [134, 144, 164], 226, { d: 1.2, shine: 190, ink: 1.6 });
 const face = box(-8, -9.6, 39, 19.2, 1.4); Inked.body(L, face, [184, 194, 212], 240, { d: 1.7, shine: 235, ink: 2, drop: 9 });
 for (let i = 0; i < 9; i++) { const x = rr(-5, 18), y = rr(-7, 7); ink(L, line([x, y], [x + rr(2, 6), y + rr(-1.5, 1.5)]), .7, R() < .5 ? '#66718a90' : '#ffffffa0') }
 const h = box(21, -3.2, 6.4, 6.4, .6); fill(L, h, '#120e14', mat(90)); ink(L, h, 1.1); fill(L, circle(17, -5, 1.4), '#120e14', mat(90));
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
 // make:'stone' — a slab on stone legs with an inlaid bronze rule
 if (o.make === 'stone') {
  const n = Math.max(2, Math.round(w / 88)); fill(L, b, '#15111a', mat(150)); for (let i = 0; i < n; i++) smithStone(L, [-hw + i * w / n + .5, -hh, w / n - 1, h], [118, 120, 132].map(v => v * rr(.96, 1.06)), 200);
  Inked.rod(L, line([-hw + 12, -hh + 9], [hw - 12, -hh + 9]), 2.6, [196, 142, 74], 214, { shine: 180 }); for (let x = -hw + 18; x < hw - 12; x += 12) ink(L, line([x, -hh + 7.6], [x, -hh + 10.4]), .9, '#3a2410');
 } else for (let i = 0; i < 3; i++) {
  const ph = h / 3, q = [-hw, -hh + i * ph, w, ph - .8];
  wood(L, slab(...q, .8, 2), ...q, [104, 68, 42], { top: 188, ink: 2 });
 }
 // iron edge bands
 for (const sx of [-1, 1]) iron(L, line([sx * (hw - 4), -hh + 3], [sx * (hw - 4), hh - 3]), 5, 208);
 ink(L, b, 3);
 // mounted cast-iron bench vice on front-left corner
 const vx = -hw + 28, vy = hh - 4;
 Inked.body(L, box(vx - 6, vy - 16, 12, 12, 1.6), [104, 112, 130], 218, { d: 1, shine: 180, ink: 1.6, drop: 6 });
 for (const [y, t] of [[vy - 6, 226], [vy + 1, 230]]) Inked.body(L, box(vx - 12, y, 24, 5.6, 1.2), [146, 156, 176], t, { d: 1, shine: 210, ink: 1.6, drop: 4 });
 Inked.rod(L, line([vx, vy + 7], [vx, vy + 14]), 3.2, [132, 140, 160], 222, { shine: 200 }); Inked.rod(L, line([vx - 8, vy + 14], [vx + 8, vy + 14]), 2.2, [176, 184, 200], 230, { shine: 210 });
 // tools, horseshoe & iron ingots on top
 at(L, -22, -4, () => PROPS.smithTools(L, {}), .2, .9);
 at(L, 52, -4, () => PROPS.ingotStack(L, { tone: TONE.iron }), -.1, .72);
 // horseshoe & metal filings
 iron(L, (() => { const p = new Path2D(); p.arc(14, 14, 7.5, .4, Math.PI * 1.6); return p; })(), 3.2, 214);
};
reusableProp('smithWorkbench', { n: 3, box: [226, 114], turn: 0 });

/* Crossed smithing hammer, tongs & cold chisel (~42 units) */
PROPS.smithTools = (L, o = {}) => {
 at(L, 3, 1, () => Gear.tongs(L, 42), 1.15);
 at(L, -9, 8, () => Gear.chisel(L, 21), 2.2);
 at(L, 0, -1, () => Gear.hammer(L, 34), -.55);
 for (const [x, y, a] of [[14, 11, .3], [17, 7, 1.4]]) at(L, x, y, () => Gear.nail(L, 7), a + rr(-.3, .3));
};
reusableProp('smithTools', { n: 5, box: 72, turn: TAU });

/* Sandstone sharpening grinding wheel in wooden water trough (~68 x 44) */
PROPS.grindingWheel = (L, o = {}) => {
 // trough of four thick boards round dark water
 const tr = box(-29, -18, 58, 36, 2);
 dropShadow(L, tr, 12);
 fill(L, box(-23, -12, 46, 24, 1), '#2f5662', mat(140, 235));
 for (const [x, y, l] of [[-20, -9, 12], [6, 9.6, 13], [-16, 9, 8]]) ink(L, line([x, y], [x + l, y]), 1, '#a9d4d8a0');
 for (const y of [-18, 11.5]) wood(L, box(-29, y, 58, 6.5, 1.2), -29, y, 58, 6.5, [146, 96, 56], { top: 192, ink: 1.6, knots: .3 });
 for (const x of [-29, 22.5]) wood(L, box(x, -18, 6.5, 36, 1.2), x, -18, 6.5, 36, [126, 82, 48], { top: 198, ink: 1.6, knots: 0 });
 // the stone on its edge: a broad rim, worn hollow in the middle
 const wh = box(-21, -7, 42, 14, 2.5);
 Inked.body(L, wh, [196, 180, 146], 238, { d: 1.8, ink: 2, drop: 6 });
 fill(L, box(-20, -2.6, 40, 5, 2), '#8d7f62a0', mat(226, 30)); for (let i = 0; i < 22; i++) { const x = rr(-19, 16); ink(L, line([x, rr(-5, 5)], [x + rr(2, 5), rr(-5, 5)]), .6, R() < .5 ? '#6a5c4470' : '#fff4d490') }
 // axle on its bearings, crank with a turned handle
 for (const y of [-15, 15]) Inked.body(L, box(-4, y - 3, 8, 6, 1), [104, 112, 130], 222, { d: .8, shine: 180, ink: 1.3 });
 Inked.rod(L, line([0, -21], [0, -7]), 3, [142, 150, 168], 226, { shine: 200 }); Inked.rod(L, line([0, 7], [0, 25], [13, 25]), 3, [142, 150, 168], 226, { shine: 200 });
 Inked.rod(L, line([13, 23], [13, 31]), 4, HAFT, 234);
};
reusableProp('grindingWheel', { n: 3, box: [120, 104], turn: 0 });

/* Wall-mounted tool rack holding hammers, tongs & chisels (wall at top: 112 x 26) */
PROPS.toolRack = (L, o = {}) => {
 const w = o.w || 112, hw = w / 2;
 const bar = box(-hw, -12, w, 12, 1.5);
 dropShadow(L, bar, 8);
 wood(L, bar, -hw, -12, w, 12, [128, 84, 50], { top: 206, knots: .3, ink: 2 });
 for (const x of [-hw + 4, hw - 4]) { fill(L, circle(x, -6, 1.7), '#8d94a8', mat(216, 200)); ink(L, circle(x, -6, 1.7), 1) }
 // tools on their pegs, heads up
 const n = Math.max(3, Math.floor((w - 12) / 17)), kit = [() => Gear.hammer(L, 30), () => Gear.tongs(L, 33), () => Gear.saw(L, 32), () => Gear.chisel(L, 24), () => Gear.hammer(L, 25, { haft: [120, 74, 44] }), () => at(L, 0, -4, () => Gear.shoe(L, 6.4))], first = R() * kit.length | 0;
 for (let i = 0; i < n; i++) at(L, -hw + 6 + (w - 12) * (i + .5) / n, 2, () => kit[(first + i) % kit.length](), rr(-.06, .06));
};
reusableProp('toolRack', { n: 3, box: o => [(o.w || 112) + 36, 74], turn: 0 });

/* Standing timber weapon rack holding swords, spears & battleaxes (124 x 36) */
PROPS.weaponRack = (L, o = {}) => {
 const w = o.w || 124, hw = w / 2;
 // two rails on end posts; the weapons lean across them
 const base = box(-hw + 2, -15, w - 4, 31, 2);
 dropShadow(L, base, 12); fill(L, base, '#2c1a10', mat(120)); ink(L, base, 1.8);
 for (const y of [-14, 7]) wood(L, box(-hw, y, w, 8, 1.4), -hw, y, w, 8, [136, 88, 52], { top: 196, knots: .2, ink: 1.8 });
 for (const x of [-hw - 1, hw - 7]) wood(L, box(x, -19, 8, 38, 1.8), x, -19, 8, 38, [112, 72, 44], { top: 214, knots: 0, ink: 1.9 });
 const n = Math.max(3, Math.floor((w - 20) / 17)), arms = [() => Gear.sword(L, 45), () => Gear.axe(L, 42), () => Gear.spear(L, 50), () => Gear.mace(L, 40), () => Gear.sword(L, 43, { w: .062, grip: [54, 62, 92], brass: [176, 184, 200] }), () => Gear.axe(L, 44, { double: true }), () => Gear.spear(L, 50)], first = R() * arms.length | 0;
 for (let i = 0; i < n; i++) at(L, -hw + 12 + (w - 24) * (i + .5) / n, rr(-1, 1), () => arms[(first + i) % arms.length](), rr(-.05, .05));
};
reusableProp('weaponRack', { n: 4, box: o => [(o.w || 124) + 40, 84], turn: 0 });

/* Wooden mannequin armour stand displaying plate pauldrons, cuirass & helm (~48 x 44) */
PROPS.armourStand = (L, o = {}) => {
 const tone = (o.tone || TONE.iron).map(v => Math.min(255, v * 1.35 + 12)), plume = pick([[178, 50, 48], [58, 92, 160], [226, 208, 170]]);
 // cross-shaped wooden foot
 for (const a of [.78, -.78]) at(L, 0, 0, () => { dropShadow(L, box(-23, -3.4, 46, 6.8, 2), 9); wood(L, box(-23, -3.4, 46, 6.8, 2), -23, -3.4, 46, 6.8, [122, 78, 46], { top: 160, knots: 0, ink: 1.8 }) }, a);
 // breast- and backplate round the neck, then three overlapping lames on each shoulder
 Inked.body(L, smooth([[-15, -8], [0, -12], [15, -8], [16, 4], [8, 13], [0, 15], [-8, 13], [-16, 4]]), tone, 214, { d: 1.8, shine: 215, ink: 1.9, drop: 9 });
 ink(L, line([0, 6], [0, 14.4]), 1.2, '#2a2c3890');
 for (const s of [-1, 1]) for (const [x, r, t] of [[23, 7.6, 206], [19, 9.2, 216], [14.4, 10.4, 226]]) { const p = smooth([[s * (x - 7), -r], [s * (x + 1), -r * .9], [s * (x + 4), 0], [s * (x + 1), r * .9], [s * (x - 7), r]]); Inked.body(L, p, tone, t, { d: 1.2, shine: 215, ink: 1.5, drop: 3 }); fill(L, circle(s * (x - 3), r * .62, .9), '#e2b45c', mat(t + 8, 200)); fill(L, circle(s * (x - 3), -r * .62, .9), '#e2b45c', mat(t + 8, 200)) }
 // helm: visor pointing forward (down), breathing holes, crest along the crown
 const helm = smooth([[-9.6, -4], [-6, -10.6], [6, -10.6], [9.6, -4], [8.4, 5], [0, 14], [-8.4, 5]]);
 Inked.body(L, helm, tone.map(v => Math.min(255, v * 1.06)), 244, { d: 1.8, shine: 230, ink: 1.9, drop: 6 });
 const v = new Path2D(); v.moveTo(-9, 1.4); v.quadraticCurveTo(0, 6.6, 9, 1.4); ink(L, v, 1.9, '#15111a', mat(200)); for (const x of [-3.4, -1.2, 1.2, 3.4]) fill(L, circle(x, 9 - Math.abs(x) * .4, .75), '#15111a');
 Inked.body(L, smooth([[0, -17], [3.6, -13], [3, -4], [0, 1.4], [-3, -4], [-3.6, -13]]), plume, 252, { d: 1, ink: 1.4 }); for (let y = -13; y < -1; y += 2.4) ink(L, line([-2, y - 1], [0, y + .6], [2, y - 1]), .7, rgb(plume, .55));
};
reusableProp('armourStand', { n: 3, box: 86, turn: 0 });

/* Neatly stacked iron, bronze or gold metal ingots (~40 x 32) */
PROPS.ingotStack = (L, o = {}) => {
 const t = (o.tone || TONE.iron).map(v => Math.min(255, v * 1.18 + 10));
 // a cast bar: sloping sides round a smaller, brighter top with the founder's stamp
 const bar = (x, y, rot, h) => at(L, x, y, () => {
  const l = 33, w = 10.5, b = box(-l / 2, -w / 2, l, w, 1.2), f = box(-l / 2 + 2.6, -w / 2 + 2.3, l - 5.2, w - 4.6, .6), k = rr(.92, 1.06);
  Inked.body(L, b, t.map(v => v * k * .82), h, { d: 1.6, shine: 200, ink: 1.6, drop: 5, shade: .4 });
  for (const s of [-1, 1]) for (const u of [-1, 1]) ink(L, line([s * l / 2, u * w / 2], [s * (l / 2 - 2.6), u * (w / 2 - 2.3)]), .8, '#1a121890');
  fill(L, f, rgb(t.map(v => v * k + 16)), mat(h + 10, 225)); ink(L, f, .9, '#1a1218a0'); ink(L, line([-l / 2 + 4, -w / 2 + 3.3], [l / 2 - 8, -w / 2 + 3.3]), .9, '#ffffffa0');
  ink(L, circle(0, .2, 1.5), .7, rgb(t, .55));
 }, rot);
 for (const y of [-11.5, 0, 11.5]) bar(rr(-1.5, 1.5), y, rr(-.04, .04), 190);
 for (const x of R() < .5 ? [-6, 6.5] : [1]) bar(x, rr(-1, 1), 1.12 + rr(-.08, .08), 214);
};
reusableProp('ingotStack', { n: 4, box: 72, turn: TAU });

/* Pile of scrap metal: bent iron bands, nails, broken gear & offcuts (~48 units) */
PROPS.scrapMetal = (L, o = {}) => {
 const rust = p => clipTo(L, p, () => { for (let i = 0; i < 5; i++) fill(L, Inked.lump(rr(1.4, 3.6), 7, .2), '#a4562c90') });
 const bits = [
  () => { const p = poly([[-11, -6], [6, -8], [11, -1], [7, 6], [-3, 4], [-10, 8]]); Inked.body(L, p, [120, 128, 146], 186, { d: 1.2, shine: 170 }); at(L, rr(-4, 4), 0, () => rust(p)); for (const [x, y] of [[-7, -3], [2, -5], [6, 1]]) { fill(L, circle(x, y, 1.1), '#d0d6e2', mat(204, 200)); ink(L, circle(x, y, 1.1), .7) } },
  () => Gear.cog(L, 10, [138, 118, 108], true),
  () => { const p = new Path2D(); p.moveTo(-13, 4); p.quadraticCurveTo(-4, -9, 3, 1); p.quadraticCurveTo(7, 7, 13, -3); Inked.rod(L, p, 3.4, [150, 104, 78], 196, { shine: 120 }) },
  () => Gear.shoe(L, 7),
  () => { const b = poly([[-14, -2.6], [5, -3], [8, 0], [4, .4], [6, 3], [-14, 2.6]]); Inked.body(L, b, STEEL, 200, { d: .9, shine: 220 }); ink(L, line([-13, 0], [4, 0]), .8, '#67728890') },
  () => Gear.cog(L, 7.4, [186, 136, 74])];
 const s = R() * TAU;
 for (let i = 0; i < 6; i++) { const a = s + i * TAU / 6, d = i === 5 ? 2 : rr(10, 14); at(L, Math.cos(a) * d, Math.sin(a) * d * .85, bits[i], R() * TAU) }
 for (let i = 0; i < 5; i++) at(L, rr(-19, 19), rr(-16, 16), () => Gear.nail(L, rr(6, 9)), R() * TAU);
};
reusableProp('scrapMetal', { n: 5, box: 84, turn: TAU });

/* Heavy iron-banded wooden quenching water trough (76 x 42) */
PROPS.quenchTrough = (L, o = {}) => {
 const w = 78, h = 44, hw = w / 2, hh = h / 2;
 dropShadow(L, box(-hw, -hh, w, h, 3), 14);
 // water, darker under the near boards, with ripples and a skin of scale
 const water = box(-hw + 6, -hh + 6, w - 12, h - 12, 1);
 fill(L, water, '#35606c', mat(140, 245));
 clipTo(L, water, () => { fill(L, box(-hw, -hh, w, 11), '#0a1a2466'); fill(L, box(-hw, -hh, 11, h), '#0a1a2440'); for (const [x, y, r] of [[-12, 4, 4], [-12, 4, 8.5], [18, -2, 5]]) ink(L, arcLine(x, y, r, .3, 4.6), 1, '#b6dee0b0'); for (const [x, y, l] of [[-24, 10, 12], [2, 11, 16], [22, 9, 7], [-2, -5, 9]]) ink(L, line([x, y], [x + l, y]), 1.1, '#b6dee090') });
 for (const y of [-hh, hh - 8]) wood(L, box(-hw, y, w, 8, 1.4), -hw, y, w, 8, [150, 98, 58], { top: 204, ink: 1.8, knots: .4 });
 for (const x of [-hw, hw - 8]) wood(L, box(x, -hh + .5, 8, h - 1, 1.4), x, -hh, 8, h, [126, 82, 48], { top: 210, ink: 1.8, knots: 0 });
 // iron straps over the boards, riveted
 for (const x of [-hw + 17, hw - 17]) for (const y of [-hh + 4, hh - 4]) { Inked.body(L, box(x - 3, y - 5, 6, 10, 1), [112, 120, 138], 220, { d: .8, shine: 180, ink: 1.3, drop: 3 }); fill(L, circle(x, y, 1.1), '#dde2ec', mat(232, 200)) }
 // tongs left standing in it
 at(L, 9, -3, () => Gear.tongs(L, 40), .5);
};
reusableProp('quenchTrough', { n: 3, box: [116, 82], turn: 0 });

registerAssetPart("forge","forgeCoalsSprite", o => () => forgeCoalsSprite());
