/* ============================================================================
   THE SEVEN-LAYER GAUNTLET  (framework acceptance fixture)
   Final BDB 1.0 architectural acceptance fixture: a three-floor arcane manor
   exercising all seven logical layers (terrain, architecture, furniture,
   interactive, overhead, lighting/effects, fog) with 100% build-time baking.

   Construction Plan (1920 x 1080 per floor, 60 units = 5 ft):
   - Floor 1 (ground, level 0, fog + occlusion + sky):
     * courtyard     [0,0,600,1080]     Outdoor cobbles, meadow, fountain, lanterns, 3 removable canopies
     * grandHall     [600,360,660,660]  Fireplace, windows, pillars, addressable furniture (w/ occluding cabinet), chandeliers, stair up
     * library       [600,60,660,300]   Dense bookcases, reading tables, movable bookshelf secret passage (layers.architecture), stair down
     * alchemyLab    [1260,60,600,480]  Canonical alchemy benches, cauldron (brew+smoke+sparks), multi-colour & orbiting lights
     * arcaneChamber [1260,540,600,480] Heavy barred gate, rotating arcane ring, moving pillars, removable wall section, portal & barrier
   - Floor 2 (upper, level 1, fog + occlusion + sky):
     * balcony       [180,180,420,720]  Outdoor balcony overlooking courtyard, lanterns, benches
     * masterBed     [600,120,600,840]  Four-poster bed, wardrobe, stair down, removable hipped roof & chandelier
     * guestBed      [1200,120,600,840] Double bed, cabinet, chest, removable hipped roof & chandelier
   - Floor 3 (crypt, level -1, fog + occlusion):
     * cryptEntry    [180,240,540,600]  Entry antechamber, stair up, braziers
     * cryptOssuary  [720,180,540,720]  Concealed behind secret sliding stone wall (layers.architecture, fog preserved)
     * cryptVault    [1260,240,480,600] Concealed behind removable wall; powerful purple beacon proving fog independence
   ============================================================================ */
/* an overhead candle wheel of this fixture's own, for the overhead layer */
const candleWheel=()=>spriteLayer(150,150,L=>{const n=8,r=56;
   for(let i=0;i<4;i++){const a=i/4*TAU+TAU/8,p=new Path2D();for(let k=0;k<9;k++){const d=r*k/8;p.moveTo(Math.cos(a)*d-2,Math.sin(a)*d);p.ellipse(Math.cos(a)*(d+3.5),Math.sin(a)*(d+3.5),3.4,1.8,a,0,TAU)}ink(L,p,1.4,'#c8ccd4',mat(230,200));ink(L,p,.6,'#20181c')}
   const w=circle(0,0,r+4);w.arc(0,0,r-4,0,TAU,true);fill(L,w,rgb(TONE.iron,.9),mat(220,210));ink(L,w,1.6);ink(L,circle(-1,-1,r),1,'#e0e6f070');
   for(let i=0;i<n;i++){const a=i/n*TAU,x=Math.cos(a)*r,y=Math.sin(a)*r;fill(L,circle(x,y,6),rgb(TONE.iron,1.1),mat(232,210));ink(L,circle(x,y,6),1.2);ScenicBrush.candle(L,x,y,3.4,[236,220,180])}
   const hub=circle(0,0,8);ScenicBrush.metalFill(L,hub,TONE.iron,{b:[-8,-8,16,16],top:248});fill(L,circle(0,0,3),'#1a1418')},78);

const MANOR_WALL = [[154,144,136],[142,132,126],[164,154,144],[132,124,120]];
const CRYPT_WALL = [[96,90,108],[86,80,98],[106,98,116],[78,74,90]];
const WARM = [1,.64,.30], COOL = [.42,.74,1], EMERALD = [.32,.95,.54], VIOLET = [.74,.38,1], AMBER = [1,.72,.24];
const LAB_COLS = [EMERALD, VIOLET, COOL, AMBER];
const LAB_COL_NAMES = ['Emerald', 'Violet', 'Azure', 'Amber'];

/* Shared floor-wide diagnostic isolation state (stored on each floor's lead room state) */
const iso = id => {
 const st = roomState(id);
 if (!st.iso) st.iso = { arch:true, furn:true, inter:true, over:true, fx:true };
 return st.iso;
};
const groundIso = () => iso('courtyard');
const upperIso = () => iso('balcony');
const cryptIso = () => iso('cryptEntry');

/* Canonical tree canopy sprite using library PROPS.tree (Layer 4 overhead, independently hideable) */
function canopySprite(r, kind, rot, seedNo) {
 return spriteLayer(r * 2 + 56, r * 2 + 56, L => {
  at(L, 0, 0, () => PROPS.tree(L, { r, kind }), rot);
 }, seedNo);
}

/* Full-footprint hipped slate roof matching actual bedroom wing dimensions (Layer 4 overhead) */
function manorWingRoofSprite(w, h, tone, chimney, seedNo) {
 return spriteLayer(w + 48, h + 48, L => {
  PROPS.hippedRoof(L, { w, h, tone, chimney });
 }, seedNo);
}

function hearthSprite(w = 156, h = 68) {
 return spriteLayer(w + 24, h + 24, L => {
  const b = slab(-w / 2, -h / 2, w, h, 1.4, 5);
  dropShadow(L, b, 14);
  stone(L, b, -w / 2, -h / 2, w, h, [134, 122, 114], { top: 224, ink: 2.8, hatch: 4 });
  const pit = box(-w * .34, -h * .28, w * .68, h * .56, 6);
  fill(L, pit, '#1c1210', mat(90, 20));
  ink(L, pit, 2.2);
  for (let i = -2; i <= 2; i++) {
   const log = box(i * 15 - 6, -12 + Math.abs(i) * 2, 12, 26, 4);
   wood(L, log, i * 15 - 6, -12, 12, 26, [74, 46, 30], { top: 140, ink: 1.6 });
  }
  fill(L, circle(0, 0, 18), '#ff6820', mat(180, 60, 220));
 }, 41);
}

function gearRingSprite(r = 96) {
 return spriteLayer(r * 2 + 40, r * 2 + 40, L => {
  for (let i = 0; i < 12; i++) {
   const a = i / 12 * TAU;
   at(L, Math.cos(a) * r, Math.sin(a) * r, () => {
    const t = box(-9, -7, 18, 14, 2);
    fill(L, t, rgb(TONE.bronze, .95), mat(228, 210));
    ink(L, t, 1.8);
   }, a);
  }
  bronze(L, circle(0, 0, r - 6), 12, 232);
  bronze(L, circle(0, 0, r - 28), 6, 220);
  for (let i = 0; i < 4; i++) {
   const a = i * TAU / 4;
   bronze(L, line([Math.cos(a) * (r - 28), Math.sin(a) * (r - 28)], [Math.cos(a) * (r - 8), Math.sin(a) * (r - 8)]), 7, 226);
  }
  for (let i = 0; i < 16; i++) {
   const a = i / 16 * TAU;
   fill(L, circle(Math.cos(a) * (r - 17), Math.sin(a) * (r - 17), 2.8), '#c89cff', mat(240, 220, 255));
  }
 }, 51);
}

const stairSprite = carvedStaircase;
const hingeLeafSprite = hingeDoorLeaf;

function paintFountainBase(L, cx, cy, r = 74) {
 at(L, cx, cy, () => {
  const outer = poly(ngon(8, r, TAU / 16));
  dropShadow(L, outer, 18);
  stone(L, outer, -r, -r, r * 2, r * 2, [146, 140, 136], { top: 214, ink: 3, hatch: 4 });
  const basin = poly(ngon(8, r - 14, TAU / 16));
  fill(L, basin, '#1b4a62', mat(115, 220));
  ink(L, basin, 2.2);
 });
}
function fountainSpoutSprite() {
 return spriteLayer(52, 52, L => {
  const plinth = circle(0, 0, 17);
  stone(L, plinth, -17, -17, 34, 34, [164, 158, 154], { top: 238, ink: 2, shine: 50 });
  bronze(L, circle(0, 0, 8), 3.6, 244);
  fill(L, circle(0, 0, 3.5), '#d8f4ff', mat(248, 255, 80));
 }, 103);
}
function heavyGateSprite() {
 return spriteLayer(44, 128, L => {
  const frame = box(-14, -60, 28, 120, 3);
  dropShadow(L, frame, 8);
  iron(L, line([-10, -58], [-10, 58]), 5, 228);
  iron(L, line([10, -58], [10, 58]), 5, 228);
  for (let y = -52; y <= 52; y += 16) {
   iron(L, line([-12, y], [12, y]), 4.2, 232);
   fill(L, circle(0, y, 3.2), '#d6dce6', mat(244, 230));
  }
  iron(L, line([0, -58], [0, 58]), 4.5, 236);
 }, 506);
}

function dmLayerBar(isoObj, prefix) {
 const on = k => isoObj[k] !== false;
 return `<details class="bdb-panel" open><summary class="bdb-section">Layer Isolation (Diagnostic)</summary><div class="bdb-panel-body">` +
  btn(prefix + 'iso:arch', 'L1 Architecture: ' + (on('arch') ? 'Shown' : 'Hidden'), on('arch')) +
  btn(prefix + 'iso:furn', 'L2 Furniture: ' + (on('furn') ? 'Shown' : 'Hidden'), on('furn')) +
  btn(prefix + 'iso:inter', 'L3 Interactive: ' + (on('inter') ? 'Shown' : 'Hidden'), on('inter')) +
  btn(prefix + 'iso:over', 'L4 Overhead: ' + (on('over') ? 'Shown' : 'Hidden'), on('over')) +
  btn(prefix + 'iso:fx', 'L5 Lights & FX: ' + (on('fx') ? 'On' : 'Off'), on('fx')) +
  `</div></details>`;
}

/* ============================================================================
   FLOOR 1: GROUND FLOOR (Courtyard, Grand Hall, Library, Alchemy Lab, Arcane Chamber)
   ============================================================================ */

const TREES = [[155, 195, 102, 'oak', 0.3], [445, 195, 92, 'pine', 1.1], [165, 885, 98, 'oak', 2.4]];
const YARD_LANTERNS = [[545, 610], [545, 770], [210, 450], [390, 630]];

const courtyard = {
 id: 'courtyard', name: 'Manor Courtyard', floor: 'ground', area: [0, 0, 600, 1080], seed: 101, revealed: true,
 shape: [[0, 0, 600, 1080]],
 state: () => ({
  door: false, canopies: true, stress: false,
  iso: { arch: true, furn: true, inter: true, over: true, fx: true }
 }),
 secrets: ['Stress Suite'],
 paint(L) {
  meadow(L, box(0, 0, 600, 1080), { x: 0, y: 0, w: 600, h: 1080, tone: [[72, 108, 56], [62, 96, 48], [84, 118, 62]] });
  // Winding cobblestone path from west gate around fountain to manor entrance
  cobbles(L, box(0, 630, 600, 120), { x: 0, y: 630, w: 600, h: 120, size: 24 });
  cobbles(L, circle(300, 540, 126), { x: 174, y: 414, w: 252, h: 252, size: 22 });
  cobbles(L, box(240, 260, 120, 420), { x: 240, y: 260, w: 120, h: 420, size: 24 });
  // Stone garden border along north/south edges
  walls(L, [[[0, 60], [600, 60]], [[600, 1020], [0, 1020]]], { tone: MANOR_WALL, occlude: false });
  // Fountain basin (water animated in draw/atmosphere)
  paintFountainBase(L, 300, 540, 74);
  // Tree trunks on Layer 0/1 (canopies are independent Layer 4 overhead sprites)
  for (const [tx, ty] of TREES) {
   dropShadow(L, circle(tx, ty, 20), 10);
   wood(L, circle(tx, ty, 19), tx - 19, ty - 19, 38, 38, [92, 62, 40], { top: 185, ink: 2.4 });
  }
  // Garden benches, lanterns, vegetation
  place(L, 'bench', 190, 540, { rot: TAU / 4 });
  place(L, 'bench', 410, 540, { rot: -TAU / 4 });
  place(L, 'bench', 300, 385, { rot: 0 });
  for (const [lx, ly] of YARD_LANTERNS) place(L, 'lantern', lx, ly);
  for (const [gx, gy] of [[80, 320], [500, 340], [90, 780], [490, 880]]) place(L, 'tallGrass', gx, gy);
  for (const [mx, my] of [[240, 150], [360, 910]]) place(L, 'mossCarpet', mx, my);
  place(L, 'vines', 585, 340, { rot: TAU / 4 });
 },
 sprites: {
  door: () => hingeLeafSprite(58, 14, TONE.wood[0], 104),
  waterMask: () => spriteLayer(132, 132, L => {
   fill(L, poly(ngon(8, 58, TAU / 16)), '#ffffff', mat(120, 240));
  }, 102),
  fountainSpout: () => fountainSpoutSprite()
 },
 layers: {
  overhead: TREES.map(([tx, ty, r, kind, rot], idx) => ({
   id: 'canopy' + idx, x: tx, y: ty,
   make: () => canopySprite(r, kind, rot, 110 + idx),
   present: () => S.canopies && groundIso().over
  }))
 },
 enter() { anim.door = S.door ? 1 : 0 },
 doors: () => [{ a: [600, 630], b: [600, 750], open: anim.door }],
 hits: () => [{ id: 'frontDoor', label: 'Manor Entrance', x: 590, y: 690, w: 60, h: 120, click: () => { S.door = !S.door; save() } }],
 animating() { return Math.abs(anim.door - Number(S.door)) > .003 },
 update(t, dt) { anim.door = approach(anim.door, S.door ? 1 : 0, 3, dt) },
 environmentLights() {
  if (!groundIso().fx) return;
  const nightAmt = 1 - SKY.d;
  if (nightAmt > .05) {
   for (const [lx, ly] of YARD_LANTERNS) light(lx, ly, 46, 300, WARM, 1.35 * nightAmt * torch);
  }
 },
 draw(t) {
  if (groundIso().inter) {
   swingDoubleDoor('door', 592, 632, 592, 748, 29, anim.door, TAU / 4, -1, hoverId === 'frontDoor' ? 1.1 : 0);
  }
  if (groundIso().fx) {
   effect('water', 300 - 66, 540 - 66, 132, 132, { mask: 'waterMask', amt: 1, c1: [.12, .38, .54], c2: [.55, .86, 1], c3: [.9, .98, 1], k: .82 });
  }
  put('fountainSpout', 300, 540);
 },
 atmosphere(t, dt) {
  if (!groundIso().fx) return;
  // Subtle translucent water highlight rings strictly clipped inside the octagonal basin (never crossing walls)
  fx.save();
  fx.beginPath();
  ngon(8, 55, TAU / 16).forEach(([px, py], i) => i ? fx.lineTo(300 + px, 540 + py) : fx.moveTo(300 + px, 540 + py));
  fx.closePath();
  fx.clip();
  for (let i = 0; i < 3; i++) {
   const phase = (t * .42 + i / 3) % 1;
   const r = 18 + phase * 34;
   fx.globalAlpha = (1 - phase) * .32;
   fx.strokeStyle = '#d4f4ff';
   fx.lineWidth = 1.8 * (1 - phase * .4);
   fx.beginPath(); fx.arc(300, 540, r, 0, TAU); fx.stroke();
  }
  fx.restore();
  if (SKY.d < .5) YARD_LANTERNS.forEach(([x, y], i) => flame(x, y, i * 3.1, t, dt, .7));
 },
 dm() {
  return `<div><b>Stress Suite:</b> ` +
   btn('maxstress', S.stress ? 'Maximum Stress Active' : 'Maximum Stress', S.stress) +
   btn('restore', 'Restore Normal') + `</div>` +
   `<div><b>Courtyard:</b> ` +
   btn('canopies', S.canopies ? 'Hide Tree Canopies' : 'Show Tree Canopies', S.canopies) +
   btn('frontdoor', S.door ? 'Close Entrance' : 'Open Entrance', S.door) + `</div>` +
   dmLayerBar(S.iso, '');
 },
 commands: {
  canopies() { S.canopies = !S.canopies; save() },
  frontdoor() { S.door = !S.door; save() },
  'iso:arch'() { S.iso.arch = !S.iso.arch; save() },
  'iso:furn'() { S.iso.furn = !S.iso.furn; save() },
  'iso:inter'() { S.iso.inter = !S.iso.inter; save() },
  'iso:over'() { S.iso.over = !S.iso.over; save() },
  'iso:fx'() { S.iso.fx = !S.iso.fx; save() },
  maxstress() {
   S.stress = true; S.door = true; ALL.night = true; ALL.weather = 'storm';
   const gh = roomState('grandHall'); gh.libDoor = true; gh.hearthOn = true; gh.warmOn = true; gh.coolOn = true;
   const lib = roomState('library'); lib.passageOpen = true;
   const lab = roomState('alchemyLab'); lab.cauldronOn = true; lab.lampOn = true; lab.orbitOn = true;
   const arc = roomState('arcaneChamber'); arc.gateOpen = true; arc.portalOn = true; arc.gearOn = true; arc.pillarsMoved = true; arc.barrierOn = true; arc.orbitOn = true;
   save(); resize(true);
  },
  restore() {
   S.stress = false; S.door = false; S.canopies = true; S.iso = { arch: true, furn: true, inter: true, over: true, fx: true };
   ALL.night = false; ALL.weather = 'clear';
   const gh = roomState('grandHall'); Object.assign(gh, { libDoor: false, hearthOn: true, warmOn: true, coolOn: true, tableRemoved: false, tableRot: 0, tablePos: 0, cabinetRemoved: false, cabinetPos: 0, chairRemoved: false, chairRot: 0, chandeliers: false });
   const lib = roomState('library'); Object.assign(lib, { found: false, passageOpen: false, cryptFound: false, cryptOpen: false, candlesOn: true });
   const lab = roomState('alchemyLab'); Object.assign(lab, { cauldronOn: true, lampOn: true, orbitOn: false, colIdx: 0, intensity: 1.4 });
   const arc = roomState('arcaneChamber'); Object.assign(arc, { gateOpen: false, wallRemoved: false, portalOn: false, gearOn: false, pillarsMoved: false, barrierOn: false, orbitOn: false });
   save(); resize(true);
  }
 }
};

/* ---- Area 2: Grand Hall ---- */
const HALL_TORCHES = [[630, 560], [630, 820], [1198, 460], [1198, 920]];
const TABLE_POS = [[930, 690], [870, 640], [990, 740]];
const CAB_POS = [[810, 420], [1050, 420]];

const grandHall = {
 id: 'grandHall', name: 'Grand Hall', floor: 'ground', area: [600, 360, 660, 660], seed: 201, revealed: false,
 shape: [[600, 360, 660, 660]],
 state: () => ({
  libDoor: false, hearthOn: true, warmOn: true, coolOn: true,
  tableRemoved: false, tableRot: 0, tablePos: 0,
  cabinetRemoved: false, cabinetPos: 0,
  chairRemoved: false, chairRot: 0,
  chandeliers: false
 }),
 secrets: ['Grand Hall Furniture & Lights'],
 paint(L) {
  // Continuous flagstone extending 42 units west beneath window embrasures & entrance so no exterior grass bleeds through!
  flagstones(L, box(558, 360, 702, 660), { x: 558, y: 360, w: 702, h: 660, tone: [[118, 108, 102], [110, 100, 96], [126, 114, 106]], cracks: .25 });
  planks(L, box(720, 480, 420, 420), { x: 720, y: 480, w: 420, h: 420, tone: [[112, 82, 56], [102, 74, 50], [122, 90, 62]] });
  ink(L, box(720, 480, 420, 420, 4), 4, '#2a1c14', mat(130));
  // West & south outer walls (north & east dividing walls are painted cleanly after adjacent floors in library/alchemyLab/arcaneChamber)
  walls(L, [
   [[600, 440], [600, 360]],
   [[1260, 1020], [600, 1020], [600, 920]],
   [[600, 840], [600, 750]],
   [[600, 630], [600, 520]]
  ], { tone: MANOR_WALL });
  // Architectural 42-thick casement windows with stone sills & timber frames (west-facing: rot -TAU/4)
  for (const wy of [480, 880]) place(L, 'window', 600, wy, { w: 80, rot: -TAU / 4 });
  // Structural pillars, wall tapestries, rugs, wall sconces
  for (const [px, py] of [[740, 520], [1120, 520], [740, 840], [1120, 840]]) paintAssetPart(L, 'pillar', 'body', px, py, { variant: 'dressed' });
  place(L, 'tapestry', 760, 376);
  place(L, 'tapestry', 1100, 376, { color: [46, 68, 108] });
  place(L, 'rug', 930, 690, { w: 250, h: 170, color: [108, 36, 48] });
  for (const [tx, ty] of HALL_TORCHES) place(L, 'wallTorch', tx, ty, { rot: tx < 900 ? TAU / 4 : -TAU / 4 });
  // Static chairs along the north/south sides of the hall
  for (const [cx, cy, r] of [[760, 690, TAU / 4], [1100, 690, -TAU / 4]]) place(L, 'chair', cx, cy, { rot: r });
 },
 sprites: {
  door: () => hingeLeafSprite(40, 12, TONE.wood[1], 206),
  hearth: () => hearthSprite(156, 68),
  stairUp: () => stairSprite(76, 104, 'up', 202),
  chandelier: ()=>candleWheel(),
  winGlass: () => windowGlass(80)
 },
 layers: {
  furniture: [
   {
    id: 'banquetTable',
    x: () => TABLE_POS[S.tablePos][0], y: () => TABLE_POS[S.tablePos][1],
    rot: () => S.tableRot * TAU / 4,
    make: () => spriteLayer(196, 110, L => {
     place(L, 'longTable', 0, 0, { w: 164, h: 72 });
     place(L, 'foodPlatter', -34, 0, { scale: .85 });
     place(L, 'wineBottles', 36, -6, { scale: .9 });
    }, 203),
    present: () => !S.tableRemoved && groundIso().furn
   },
   {
    id: 'oakCabinet',
    x: () => CAB_POS[S.cabinetPos][0], y: () => CAB_POS[S.cabinetPos][1],
    make: () => spriteLayer(118, 66, L => place(L, 'cabinet', 0, 0, { w: 86 }), 204),
    occlude: () => {
     const [cx, cy] = CAB_POS[S.cabinetPos];
     return [[cx - 42, cy - 18, cx + 42, cy - 18], [cx - 42, cy + 18, cx + 42, cy + 18]];
    },
    present: () => !S.cabinetRemoved && groundIso().furn
   },
   {
    id: 'hallChair', x: 930, y: 880,
    rot: () => S.chairRot * TAU / 4,
    make: () => spriteLayer(64, 64, L => place(L, 'chair', 0, 0, { scale: 1.25 }), 205),
    present: () => !S.chairRemoved && groundIso().furn
   }
  ],
  overhead: [
   { id: 'chandW', sprite: 'chandelier', x: 810, y: 690, present: () => S.chandeliers && groundIso().over },
   { id: 'chandE', sprite: 'chandelier', x: 1050, y: 690, present: () => S.chandeliers && groundIso().over }
  ]
 },
 enter() { anim.libDoor = S.libDoor ? 1 : 0 },
 doors: () => [{ a: [890, 360], b: [970, 360], open: anim.libDoor }],
 hits: () => [
  { id: 'libDoor', label: 'Library Door', x: 930, y: 370, w: 80, h: 48, click: () => { S.libDoor = !S.libDoor; save() } },
  { id: 'ironGate', label: 'Heavy Iron Gate', x: 1236, y: 690, w: 64, h: 120, click: () => { const a = roomState('arcaneChamber'); a.gateOpen = !a.gateOpen; save() } },
  { id: 'stairUp', label: 'Stairs to Upper Floor', x: 660, y: 950, w: 80, h: 108, click: () => goTo('upper') }
 ],
 animating() { return Math.abs(anim.libDoor - Number(S.libDoor)) > .003 },
 update(t, dt) { anim.libDoor = approach(anim.libDoor, S.libDoor ? 1 : 0, 3, dt) },
 environmentLights() {
  if (!groundIso().fx) return;
  if (S.warmOn) {
   for (const [tx, ty] of HALL_TORCHES.slice(0, 2)) light(tx, ty, 64, 440, WARM, 1.5 * .86 * torch);
   // Overhead chandelier emitters stay lit independently of Layer 4 chandelier sprite visibility
   light(810, 690, 110, 360, WARM, 0.85 * .86 * torch);
   light(1050, 690, 110, 360, WARM, 0.85 * .86 * torch);
  }
  if (S.coolOn) {
   for (const [tx, ty] of HALL_TORCHES.slice(2)) light(tx, ty, 64, 420, COOL, 1.35 * .86 * torch);
  }
  if (S.hearthOn) light(930, 976, 56, 460, [1, .52, .20], 1.75 * .86 * torch);
 },
 draw() {
  put('hearth', 930, 992);
  put('stairUp', 660, 950, { glow: hoverId === 'stairUp' ? 1.1 : 0 });
  for (const wy of [480, 880]) put('winGlass', 579, wy, { rot: -TAU / 4, glow: Math.max(.18, 1 - SKY.d) });
  if (groundIso().inter) {
   swingDoubleDoor('door', 890, 360, 970, 360, 20, anim.libDoor, 0, 1, hoverId === 'libDoor' ? 1.1 : 0);
  }
 },
 atmosphere(t, dt) {
  if (!groundIso().fx) return;
  if (S.warmOn) HALL_TORCHES.slice(0, 2).forEach(([x, y], i) => flame(x, y, i * 4.2, t, dt));
  if (S.coolOn) HALL_TORCHES.slice(2).forEach(([x, y]) => blob(x, y, 24, '#7cc8ff', .42 + .08 * Math.sin(t * 2.4)));
  if (S.hearthOn) {
   flame(930, 986, 1.7, t, dt, 1.8);
   if (Math.random() < dt * 6) spark({ x: 930 + rr(-24, 24), y: 984, vy: -24, d: 1.2, r: 1.8, c: '#ffae52' });
  }
 },
 dm() {
  return `<details class="bdb-panel" open><summary class="bdb-section">Grand Hall Furniture & Lights</summary><div class="bdb-panel-body">` +
   btn('tableRem', S.tableRemoved ? 'Restore Banquet Table' : 'Remove Banquet Table', !S.tableRemoved) +
   btn('tableRot', 'Rotate Table (' + (S.tableRot * 90) + '°)') +
   btn('tablePos', 'Move Table (' + (S.tablePos + 1) + '/3)') +
   btn('cabRem', S.cabinetRemoved ? 'Restore Occluding Cabinet' : 'Remove Occluding Cabinet', !S.cabinetRemoved) +
   btn('cabPos', 'Reposition Cabinet (' + (S.cabinetPos ? 'East' : 'West') + ')') +
   btn('chairRem', S.chairRemoved ? 'Restore Chair' : 'Remove Chair', !S.chairRemoved) +
   btn('chairRot', 'Rotate Chair') +
   btn('chands', S.chandeliers ? 'Hide Chandeliers' : 'Show Chandeliers', S.chandeliers) +
   btn('hearth', S.hearthOn ? 'Extinguish Fireplace' : 'Light Fireplace', S.hearthOn) +
   btn('warm', 'Warm Torches: ' + (S.warmOn ? 'On' : 'Off'), S.warmOn) +
   btn('cool', 'Cool Sconces: ' + (S.coolOn ? 'On' : 'Off'), S.coolOn) +
   `</div></details>`;
 },
 commands: {
  tableRem() { S.tableRemoved = !S.tableRemoved; save() },
  tableRot() { S.tableRot = (S.tableRot + 1) % 4; save() },
  tablePos() { S.tablePos = (S.tablePos + 1) % TABLE_POS.length; save() },
  cabRem() { S.cabinetRemoved = !S.cabinetRemoved; save() },
  cabPos() { S.cabinetPos = (S.cabinetPos + 1) % CAB_POS.length; save() },
  chairRem() { S.chairRemoved = !S.chairRemoved; save() },
  chairRot() { S.chairRot = (S.chairRot + 1) % 4; save() },
  chands() { S.chandeliers = !S.chandeliers; save() },
  hearth() { S.hearthOn = !S.hearthOn; save() },
  warm() { S.warmOn = !S.warmOn; save() },
  cool() { S.coolOn = !S.coolOn; save() }
 }
};

/* ---- Area 3: Library (with Concealed Passage behind Movable Bookshelf) ---- */
const library = {
 id: 'library', name: 'Arcane Library', floor: 'ground', area: [600, 60, 660, 300], seed: 301, revealed: false,
 shape: [[600, 60, 660, 300]],
 state: () => ({ found: false, passageOpen: false, cryptFound: false, cryptOpen: false, candlesOn: true }),
 secrets: ['Secret Bookshelf'],
 paint(L) {
  // Continuous oak planks extending seamlessly through the secret east doorway [1240..1280, 170..250]
  planks(L, box(600, 60, 690, 300), { x: 600, y: 60, w: 690, h: 300, tone: [[104, 74, 48], [94, 66, 44], [114, 82, 54]] });
  // Full perimeter + solid 42-thick south partition [600..890, 360] & [970..1260, 360] painted over both room floors
  walls(L, [
   [[600, 360], [600, 60], [1260, 60], [1260, 170]],
   [[1260, 250], [1260, 360], [970, 360]],
   [[890, 360], [600, 360]]
  ], { tone: MANOR_WALL });
  // Dense bookcases, reading tables, chairs, globes, candles
  for (const bx of [790, 930, 1080]) place(L, 'bookcase', bx, 82);
  place(L, 'bookcase', 622, 230, { rot: TAU / 4 });
  place(L, 'rug', 930, 215, { w: 260, h: 120, color: [52, 74, 96] });
  place(L, 'mapTable', 860, 215);
  place(L, 'writingDesk', 1070, 215);
  place(L, 'chair', 860, 280);
  place(L, 'chair', 1070, 280);
  place(L, 'lectern', 1170, 130);
  place(L, 'orrery', 750, 220);
  place(L, 'globe', 1170, 290);
  place(L, 'candelabra', 810, 180);
  place(L, 'candelabra', 1030, 180);
  place(L, 'openBook', 875, 210);
  place(L, 'bookStack', 1095, 200);
 },
 sprites: {
  stairDown: () => stairSprite(72, 92, 'down', 302),
  cryptRug: () => spriteLayer(108, 124, L => place(L, 'rug', 0, 0, { w: 86, h: 102, color: [68, 44, 52] }), 304)
 },
 layers: {
  architecture: [{
   id: 'secretBookshelf',
   x: () => 1252, y: () => 210 - anim.shelf * 76,
   rot: -TAU / 4,
   make: () => spriteLayer(126, 56, L => place(L, 'bookcase', 0, 0, { w: 84 }), 303),
   glow: () => S.found && hoverId === 'secretShelf' ? 1.1 : 0,
   present: () => groundIso().arch
  }],
  furniture: [{
   id: 'cryptCoverRug', sprite: 'cryptRug', x: 675, y: 125,
   glow: () => S.cryptFound && !S.cryptOpen && hoverId === 'cryptHatch' ? 1.1 : 0,
   present: () => !S.cryptOpen && groundIso().furn
  }]
 },
 enter() { anim.shelf = S.passageOpen ? 1 : 0 },
 doors: () => [{ a: [1260, 170], b: [1260, 250], open: anim.shelf < .01 ? 0 : anim.shelf }],
 hits: () => [
  ...(S.found ? [{ id: 'secretShelf', label: 'Secret Bookshelf', x: 1244, y: 210 - anim.shelf * 76, w: 50, h: 86, click: () => { S.passageOpen = !S.passageOpen; save() } }] : []),
  ...(S.cryptFound && !S.cryptOpen ? [{ id: 'cryptHatch', label: 'Hidden Crypt Hatch', x: 675, y: 125, w: 78, h: 96, click: () => { S.cryptOpen = true; save() } }] : []),
  ...(S.cryptOpen ? [{ id: 'cryptStair', label: 'Stairs to Hidden Crypt', x: 675, y: 125, w: 74, h: 94, click: () => goTo('crypt') }] : [])
 ],
 animating() { return Math.abs(anim.shelf - Number(S.passageOpen)) > .003 },
 update(t, dt) { anim.shelf = approach(anim.shelf, S.passageOpen ? 1 : 0, 2.6, dt) },
 environmentLights() {
  if (!groundIso().fx || !S.candlesOn) return;
  light(810, 180, 44, 340, WARM, 1.35 * .86 * torch);
  light(1030, 180, 44, 340, WARM, 1.35 * .86 * torch);
  light(1170, 210, 40, 280, WARM, 1.2 * .86 * torch);
 },
 draw() {
  if (S.cryptOpen) put('stairDown', 675, 125, { glow: hoverId === 'cryptStair' ? 1.1 : 0 });
 },
 atmosphere(t, dt) {
  if (!groundIso().fx || !S.candlesOn) return;
  candleGlow(810, 180, t); candleGlow(1030, 180, t);
 },
 dm() {
  return `<div><b>Library:</b> ` +
   btn('found', S.found ? 'Hide Secret Bookshelf' : 'Secret Bookshelf Found', S.found) +
   btn('passage', S.passageOpen ? 'Close Secret Bookshelf' : 'Open Secret Bookshelf', S.passageOpen) +
   btn('cryptFound', S.cryptFound ? 'Hide Crypt Stair' : 'Crypt Stair Found', S.cryptFound) +
   btn('cryptOpen', S.cryptOpen ? 'Conceal Crypt Hatch' : 'Open Crypt Hatch', S.cryptOpen) +
   btn('candles', 'Candles: ' + (S.candlesOn ? 'Lit' : 'Out'), S.candlesOn) + `</div>`;
 },
 commands: {
  found() { S.found = !S.found; if (!S.found) S.passageOpen = false; save() },
  passage() { S.passageOpen = !S.passageOpen; if (S.passageOpen) S.found = true; save() },
  cryptFound() { S.cryptFound = !S.cryptFound; if (!S.cryptFound) S.cryptOpen = false; save() },
  cryptOpen() { S.cryptOpen = !S.cryptOpen; if (S.cryptOpen) S.cryptFound = true; save() },
  candles() { S.candlesOn = !S.candlesOn; save() }
 }
};

/* ---- Area 4: Alchemy Laboratory ---- */
const alchemyLab = {
 id: 'alchemyLab', name: 'Alchemy Laboratory', floor: 'ground', area: [1260, 60, 600, 480], seed: 401, revealed: false,
 shape: [[1260, 60, 600, 480]],
 state: () => ({ cauldronOn: true, lampOn: true, orbitOn: false, colIdx: 0, intensity: 1.4 }),
 secrets: ['Alchemy Lights & Cauldron'],
 paint(L) {
  // Continuous weathered tile flooring extending south under the removable wall [1500..1620, 540]
  flagstones(L, box(1260, 60, 600, 510), { x: 1260, y: 60, w: 600, h: 510, tone: [[94, 96, 108], [86, 88, 100], [102, 104, 116]], cracks: .35, shine: 36 });
  // Perimeter walls (south dividing wall at y=540 is painted in arcaneChamber after both rooms' flagstones)
  walls(L, [
   [[1260, 170], [1260, 60], [1860, 60], [1860, 540]],
   [[1260, 540], [1260, 250]]
  ], { tone: MANOR_WALL });
  // Strongest canonical alchemy assets
  place(L, 'apothecaryShelf', 1560, 84, { w: 190 });
  place(L, 'alchemistBench', 1420, 210);
  place(L, 'alchemistBench', 1730, 340, { rot: TAU / 4 });
  place(L, 'cauldronBase', 1560, 300);
  place(L, 'arcaneApparatus', 1760, 175, { color: [72, 198, 255] });
  place(L, 'orbPedestal', 1360, 420, { orb: 'violet' });
  for (const [jx, jy] of [[1480, 140], [1640, 140], [1690, 460], [1440, 450]]) place(L, 'reagentJar', jx, jy);
 },
 sprites: {
  brew: assetSprite('cauldronBase', 'brewDiscSprite', {}),
  rim: assetSprite('cauldronBase', 'cauldronRimSprite', {}),
  orb: assetSprite('orbPedestal', 'orb', { orb: 'violet' })
 },
 enter() { anim.orbAngle = 0 },
 hits: () => [{ id: 'cauldron', label: 'Alchemical Cauldron', x: 1560, y: 300, r: 44, click: () => { S.colIdx = (S.colIdx + 1) % LAB_COLS.length; save() } }],
 animating() { return !!S.orbitOn },
 update(t, dt) { if (S.orbitOn) anim.orbAngle = (anim.orbAngle || 0) + dt * 1.4 },
 environmentLights() {
  if (!groundIso().fx) return;
  const col = LAB_COLS[S.colIdx];
  if (S.cauldronOn) light(1560, 300, 56, 390, col, S.intensity * .86 * torch);
  if (S.lampOn) light(1760, 175, 50, 340, COOL, 1.3 * .86 * torch);
 },
 lights() {
  if (!groundIso().fx || !S.orbitOn) return;
  const a = anim.orbAngle || 0;
  light(1560 + Math.cos(a) * 145, 300 + Math.sin(a) * 110, 48, 320, LAB_COLS[(S.colIdx + 1) % LAB_COLS.length], 1.5);
 },
 draw(t) {
  if (!groundIso().inter) return;
  if (S.cauldronOn) put('brew', 1560, 300, { glow: 1.4, rot: t * .25 });
  put('rim', 1560, 300);
  put('orb', 1360, 420 + Math.sin(t * 2.2) * 4, { glow: 1.2 });
 },
 atmosphere(t, dt) {
  if (!groundIso().fx) return;
  const css = ['#52f28a', '#c478ff', '#6cd0ff', '#ffb844'][S.colIdx];
  if (S.cauldronOn) {
   blob(1560, 300, 48, css, .35 + .1 * Math.sin(t * 3.1));
   if (Math.random() < dt * 7) spark({ x: 1560 + rr(-20, 20), y: 300 + rr(-18, 18), vy: -18, d: 1.5, r: 2.2, c: css });
  }
  if (S.orbitOn) {
   const a = anim.orbAngle || 0;
   blob(1560 + Math.cos(a) * 145, 300 + Math.sin(a) * 110, 30, '#d8b4ff', .65);
  }
 },
 dm() {
  return `<details class="bdb-panel" open><summary class="bdb-section">Alchemy Lights & Cauldron</summary><div class="bdb-panel-body">` +
   btn('caul', 'Cauldron: ' + (S.cauldronOn ? 'Active' : 'Off'), S.cauldronOn) +
   btn('col', 'Brew Colour: ' + LAB_COL_NAMES[S.colIdx]) +
   btn('int', 'Intensity: ' + S.intensity.toFixed(1)) +
   btn('lamp', 'Condenser Lamp: ' + (S.lampOn ? 'On' : 'Off'), S.lampOn) +
   btn('orbit', 'Orbiting Light: ' + (S.orbitOn ? 'Moving' : 'Still'), S.orbitOn) +
   `</div></details>`;
 },
 commands: {
  caul() { S.cauldronOn = !S.cauldronOn; save() },
  col() { S.colIdx = (S.colIdx + 1) % LAB_COLS.length; save() },
  int() { S.intensity = S.intensity > 1.8 ? 0.8 : +(S.intensity + 0.6).toFixed(1); save() },
  lamp() { S.lampOn = !S.lampOn; save() },
  orbit() { S.orbitOn = !S.orbitOn; save() }
 }
};

/* ---- Area 5: Arcane Chamber (Mechanisms, Portal, Moving Pillars, Removable Wall, Heavy Gate) ---- */
const arcaneChamber = {
 id: 'arcaneChamber', name: 'Arcane Chamber', floor: 'ground', area: [1260, 540, 600, 480], seed: 501, revealed: false,
 shape: [[1260, 540, 600, 480]],
 state: () => ({ gateOpen: false, wallRemoved: false, portalOn: false, gearOn: false, pillarsMoved: false, barrierOn: false, orbitOn: false }),
 secrets: ['Arcane Chamber Mechanisms'],
 paint(L) {
  flagstones(L, box(1260, 540, 600, 480), { x: 1260, y: 540, w: 600, h: 480, tone: [[68, 62, 82], [60, 56, 74], [76, 68, 90]], cracks: .3, shine: 42 });
  // Complete 42-thick dividing walls: west wall along x=1260 (gate opening [630..750]) AND north partition along y=540 (removable wall [1500..1620])
  walls(L, [
   [[1260, 630], [1260, 540], [1500, 540]],
   [[1620, 540], [1860, 540], [1860, 1020], [1260, 1020], [1260, 750]]
  ], { tone: MANOR_WALL });
  ritualCircle(L, 1540, 780, 128);
  place(L, 'portalDoorway', 1765, 780, { rot: TAU / 4, color: 'violet', void: true });
  paintAssetPart(L, 'barredGate', 'jamb', 1260, 690, { rot: TAU / 4 });
 },
 sprites: {
  gateGrill: () => heavyGateSprite(),
  gear: () => gearRingSprite(94),
  pillar: () => spriteLayer(96, 96, L => place(L, 'arcanePillar', 0, 0, { color: 'azure' }), 502),
  portalMask: () => spriteLayer(120, 120, L => fill(L, circle(0, 0, 56), '#ffffff', mat(120, 200, 255)), 503),
  barrierMask: () => spriteLayer(36, 160, L => fill(L, box(-16, -78, 32, 156, 8), '#ffffff', mat(120, 200, 255)), 504)
 },
 layers: {
  architecture: [{
   id: 'removableWall', x: 1560, y: 519,
   make: () => spriteLayer(122, 44, L => {
    fill(L, box(-60, -21, 120, 42), INK, mat(150));
    at(L, -60, 21, () => wallSlab(L, 120, { tone: MANOR_WALL }));
   }, 505),
   occlude: [[1498, 528, 1622, 528]],
   present: () => !S.wallRemoved && groundIso().arch
  }]
 },
 enter() { Object.assign(anim, { gate: S.gateOpen ? 1 : 0, pillars: S.pillarsMoved ? 1 : 0, gear: 0, orb: 0 }) },
 doors: () => [{ a: [1248, 630], b: [1248, 750], open: anim.gate < .01 ? 0 : anim.gate }],
 hits: () => [
  { id: 'arcanePortal', label: 'Arcane Portal', x: 1765, y: 780, r: 58, click: () => { S.portalOn = !S.portalOn; save() } }
 ],
 animating() {
  return Math.abs(anim.gate - Number(S.gateOpen)) > .003 ||
   Math.abs(anim.pillars - Number(S.pillarsMoved)) > .003 ||
   !!S.gearOn || !!S.orbitOn;
 },
 update(t, dt) {
  anim.gate = approach(anim.gate, S.gateOpen ? 1 : 0, 2.5, dt);
  anim.pillars = approach(anim.pillars, S.pillarsMoved ? 1 : 0, 2.2, dt);
  if (S.gearOn) anim.gear = (anim.gear || 0) + dt * .9;
  if (S.orbitOn) anim.orb = (anim.orb || 0) + dt * 1.6;
 },
 environmentLights() {
  if (!groundIso().fx) return;
  if (S.portalOn) light(1765, 780, 66, 460, VIOLET, 1.85 * .86 * torch);
  if (S.barrierOn) light(1685, 780, 44, 280, COOL, 1.25 * .86 * torch);
 },
 lights() {
  if (!groundIso().fx || !S.orbitOn) return;
  const a = anim.orb || 0;
  light(1540 + Math.cos(a) * 120, 780 + Math.sin(a) * 120, 52, 340, AMBER, 1.6);
 },
 draw(t) {
  if (groundIso().inter) {
   // Full 120-unit heavy wrought-iron gate slides north into wall pocket
   if (anim.gate < .98) put('gateGrill', 1239, 690 - anim.gate * 120, { glow: hoverId === 'ironGate' ? 1.2 : 0, clip: [1214, 630, 1266, 750] });
   put('gear', 1540, 780, { rot: anim.gear || 0, glow: S.gearOn ? .6 : 0 });
   const dy = anim.pillars * 64;
   put('pillar', 1420, 640 + dy);
   put('pillar', 1420, 920 - dy);
  }
  if (groundIso().fx) {
   if (S.portalOn) effect('portal', 1765 - 60, 780 - 60, 120, 120, { mask: 'portalMask', amt: 1, c1: [.38, .12, .72], c2: [.76, .42, 1], c3: [1, .92, 1], k: 1 });
   if (S.barrierOn) effect('veil', 1685 - 18, 780 - 80, 36, 160, { mask: 'barrierMask', amt: 1, c1: [.16, .52, .92], c2: [.55, .86, 1], c3: [.9, .98, 1], k: .9 });
  }
 },
 atmosphere(t, dt) {
  if (!groundIso().fx) return;
  if (S.portalOn && Math.random() < dt * 8) spark({ x: 1765 + rr(-24, 24), y: 780 + rr(-24, 24), vy: -14, d: 1.4, r: 2, c: '#d09eff' });
  if (S.orbitOn) {
   const a = anim.orb || 0;
   blob(1540 + Math.cos(a) * 120, 780 + Math.sin(a) * 120, 28, '#ffca66', .7);
  }
 },
 dm() {
  return `<details class="bdb-panel" open><summary class="bdb-section">Arcane Chamber Mechanisms</summary><div class="bdb-panel-body">` +
   btn('wall', S.wallRemoved ? 'Restore North Wall' : 'Remove North Wall', !S.wallRemoved) +
   btn('gate', S.gateOpen ? 'Lower Heavy Gate' : 'Raise Heavy Gate', S.gateOpen) +
   btn('portal', 'Portal: ' + (S.portalOn ? 'Active' : 'Off'), S.portalOn) +
   btn('gear', 'Rotating Ring: ' + (S.gearOn ? 'Spinning' : 'Still'), S.gearOn) +
   btn('pillars', S.pillarsMoved ? 'Return Pillars' : 'Slide Pillars', S.pillarsMoved) +
   btn('barrier', 'Magical Barrier: ' + (S.barrierOn ? 'Up' : 'Down'), S.barrierOn) +
   btn('orbit', 'Orbiting Light: ' + (S.orbitOn ? 'Moving' : 'Still'), S.orbitOn) +
   `</div></details>`;
 },
 commands: {
  wall() { S.wallRemoved = !S.wallRemoved; save() },
  gate() { S.gateOpen = !S.gateOpen; save() },
  portal() { S.portalOn = !S.portalOn; save() },
  gear() { S.gearOn = !S.gearOn; save() },
  pillars() { S.pillarsMoved = !S.pillarsMoved; save() },
  barrier() { S.barrierOn = !S.barrierOn; save() },
  orbit() { S.orbitOn = !S.orbitOn; save() }
 }
};

/* ============================================================================
   FLOOR 2: UPPER FLOOR (Balcony, Master Bedroom, Guest Bedroom, Removable Roofs)
   ============================================================================ */

const balcony = {
 id: 'balcony', name: 'Upper Balcony', floor: 'upper', area: [180, 180, 420, 720], seed: 601, revealed: true,
 shape: [[180, 180, 420, 720]],
 state: () => ({
  roofs: true, chandeliers: false, door: false, stress: false,
  iso: { arch: true, furn: true, inter: true, over: true, fx: true }
 }),
 secrets: ['Upper floor roof & chandelier diagnostic controls'],
 paint(L) {
  meadow(L, box(0, 0, 1920, 1080), { x: 0, y: 0, w: 1920, h: 1080, tone: [[66, 98, 52], [58, 88, 46], [76, 108, 58]] });
  flagstones(L, box(180, 180, 420, 720), { x: 180, y: 180, w: 420, h: 720, tone: [[132, 126, 122], [122, 118, 114], [142, 134, 128]] });
  walls(L, [[[600, 180], [180, 180], [180, 900], [600, 900]]], { tone: MANOR_WALL, occlude: false });
  place(L, 'bench', 260, 380, { rot: TAU / 4 });
  place(L, 'bench', 260, 700, { rot: TAU / 4 });
  place(L, 'lantern', 220, 220);
  place(L, 'lantern', 220, 860);
 },
 sprites: {
  door: () => hingeLeafSprite(58, 14, TONE.wood[0], 602)
 },
 enter() { anim.door = S.door ? 1 : 0 },
 doors: () => [{ a: [600, 480], b: [600, 600], open: anim.door }],
 hits: () => [{ id: 'balcDoor', label: 'Balcony Door', x: 590, y: 540, w: 54, h: 120, click: () => { S.door = !S.door; save() } }],
 animating() { return Math.abs(anim.door - Number(S.door)) > .003 },
 update(t, dt) { anim.door = approach(anim.door, S.door ? 1 : 0, 3, dt) },
 environmentLights() {
  if (!upperIso().fx) return;
  const nightAmt = 1 - SKY.d;
  if (nightAmt > .05) {
   light(220, 220, 46, 320, WARM, 1.3 * nightAmt * torch);
   light(220, 860, 46, 320, WARM, 1.3 * nightAmt * torch);
  }
 },
 draw() {
  if (!upperIso().inter) return;
  swingDoubleDoor('door', 592, 482, 592, 598, 29, anim.door, TAU / 4, -1, hoverId === 'balcDoor' ? 1.1 : 0);
 },
 dm() {
  return `<div><b>Upper Floor:</b> ` +
   btn('roofs', S.roofs ? 'Hide Roofs' : 'Show Roofs', S.roofs) +
   btn('chands', S.chandeliers ? 'Hide Chandeliers' : 'Show Chandeliers', S.chandeliers) +
   btn('maxstress', S.stress ? 'Maximum Stress Active' : 'Maximum Stress', S.stress) +
   btn('restore', 'Restore Normal') + `</div>` +
   dmLayerBar(S.iso, '');
 },
 commands: {
  roofs() { S.roofs = !S.roofs; save() },
  chands() { S.chandeliers = !S.chandeliers; save() },
  'iso:arch'() { S.iso.arch = !S.iso.arch; save() },
  'iso:furn'() { S.iso.furn = !S.iso.furn; save() },
  'iso:inter'() { S.iso.inter = !S.iso.inter; save() },
  'iso:over'() { S.iso.over = !S.iso.over; save() },
  'iso:fx'() { S.iso.fx = !S.iso.fx; save() },
  maxstress() { S.stress = true; S.roofs = false; S.door = true; ALL.night = true; ALL.weather = 'storm'; save(); resize(true) },
  restore() { S.stress = false; S.roofs = true; S.chandeliers = false; S.door = false; S.iso = { arch: true, furn: true, inter: true, over: true, fx: true }; ALL.night = false; ALL.weather = 'clear'; save(); resize(true) }
 }
};

const masterBed = {
 id: 'masterBed', name: 'Master Bedroom', floor: 'upper', area: [600, 120, 600, 840], seed: 701, revealed: true,
 shape: [[600, 120, 600, 840]],
 state: () => ({ door: false }),
 secrets: ['Master suite overhead roof is independently removable'],
 paint(L) {
  // Extend oak flooring 42 units west beneath the balcony window embrasures so no grass bleeds under window frames!
  planks(L, box(558, 120, 642, 840), { x: 558, y: 120, w: 642, h: 840, tone: [[118, 86, 58], [108, 78, 52], [128, 94, 64]] });
  // Outer west/north/south walls (east partition at x=1200 is painted cleanly in guestBed after both floors)
  walls(L, [
   [[600, 280], [600, 120], [1200, 120]],
   [[1200, 960], [600, 960], [600, 780]],
   [[600, 680], [600, 600]],
   [[600, 480], [600, 380]]
  ], { tone: MANOR_WALL });
  for (const wy of [330, 730]) place(L, 'window', 600, wy, { w: 100, rot: -TAU / 4 });
  place(L, 'rug', 900, 520, { w: 260, h: 240, color: [112, 34, 52] });
  place(L, 'fourPosterBed', 900, 280);
  place(L, 'wardrobe', 1130, 260, { rot: -TAU / 4 });
  place(L, 'writingDesk', 900, 860);
  place(L, 'tapestry', 750, 138);
  place(L, 'candelabra', 740, 280);
  place(L, 'candelabra', 1060, 280);
 },
 sprites: {
  door: () => hingeLeafSprite(58, 14, TONE.wood[1], 704),
  stairDown: () => stairSprite(76, 104, 'down', 702),
  chandelier: ()=>candleWheel(),
  winGlass: () => windowGlass(100),
  roof: () => manorWingRoofSprite(624, 864, 'slate', true, 703)
 },
 layers: {
  overhead: [
   { id: 'masterChand', sprite: 'chandelier', x: 900, y: 540, present: () => roomState('balcony').chandeliers && upperIso().over },
   { id: 'masterRoof', sprite: 'roof', x: 900, y: 540, present: () => roomState('balcony').roofs && upperIso().over }
  ]
 },
 enter() { anim.door = S.door ? 1 : 0 },
 doors: () => [{ a: [1200, 480], b: [1200, 600], open: anim.door }],
 hits: () => [
  { id: 'guestDoor', label: 'Guest Suite Door', x: 1190, y: 540, w: 54, h: 120, click: () => { S.door = !S.door; save() } },
  { id: 'stairDownGround', label: 'Stairs to Grand Hall', x: 660, y: 880, w: 80, h: 108, click: () => goTo('grandHall') }
 ],
 animating() { return Math.abs(anim.door - Number(S.door)) > .003 },
 update(t, dt) { anim.door = approach(anim.door, S.door ? 1 : 0, 3, dt) },
 environmentLights() {
  if (!upperIso().fx) return;
  light(740, 280, 48, 360, WARM, 1.3 * .86 * torch);
  light(1060, 280, 48, 360, WARM, 1.3 * .86 * torch);
  light(900, 540, 110, 340, WARM, 0.75 * .86 * torch);
 },
 draw() {
  put('stairDown', 660, 880, { glow: hoverId === 'stairDownGround' ? 1.1 : 0 });
  for (const wy of [330, 730]) put('winGlass', 579, wy, { rot: -TAU / 4, glow: Math.max(.18, 1 - SKY.d) });
  if (!upperIso().inter) return;
  swingDoubleDoor('door', 1192, 482, 1192, 598, 29, anim.door, TAU / 4, -1, hoverId === 'guestDoor' ? 1.1 : 0);
 },
 atmosphere(t, dt) {
  if (!upperIso().fx) return;
  candleGlow(740, 280, t); candleGlow(1060, 280, t);
 },
 dm: () => `<div>Master Bedroom — use Balcony controls to toggle roofs and chandeliers independently.</div>`
};

const guestBed = {
 id: 'guestBed', name: 'Guest Bedroom', floor: 'upper', area: [1200, 120, 600, 840], seed: 801, revealed: false,
 shape: [[1200, 120, 600, 840]],
 state: () => ({}),
 secrets: ['Guest suite roof is independently removable'],
 paint(L) {
  planks(L, box(1200, 120, 600, 840), { x: 1200, y: 120, w: 600, h: 840, tone: [[110, 82, 56], [100, 74, 50], [120, 90, 62]] });
  // Full 42-thick perimeter + solid interior masonry partition along x=1200 with exact [480..600] door opening
  walls(L, [
   [[1200, 480], [1200, 120], [1800, 120], [1800, 960], [1200, 960], [1200, 600]]
  ], { tone: MANOR_WALL });
  place(L, 'rug', 1500, 540, { w: 220, h: 200, color: [52, 78, 92] });
  place(L, 'doubleBed', 1540, 290);
  place(L, 'cabinet', 1320, 220);
  place(L, 'chest', 1680, 780);
  place(L, 'roundTable', 1480, 660);
  place(L, 'chair', 1410, 660, { rot: TAU / 4 });
  place(L, 'chair', 1550, 660, { rot: -TAU / 4 });
  place(L, 'pricketStand', 1350, 780);
 },
 sprites: {
  chandelier: ()=>candleWheel(),
  roof: () => manorWingRoofSprite(624, 864, 'plum', false, 802)
 },
 layers: {
  overhead: [
   { id: 'guestChand', sprite: 'chandelier', x: 1500, y: 540, present: () => roomState('balcony').chandeliers && upperIso().over },
   { id: 'guestRoof', sprite: 'roof', x: 1500, y: 540, present: () => roomState('balcony').roofs && upperIso().over }
  ]
 },
 environmentLights() {
  if (!upperIso().fx) return;
  light(1350, 780, 48, 380, WARM, 1.35 * .86 * torch);
  light(1500, 540, 110, 340, WARM, 0.75 * .86 * torch);
 },
 atmosphere(t, dt) { if (upperIso().fx) candleGlow(1350, 780, t) },
 dm: () => `<div>Guest Bedroom — concealed until revealed or entered.</div>`
};

/* ============================================================================
   FLOOR 3: HIDDEN CRYPT (Entry, Concealed Ossuary, Concealed Vault w/ Purple Beacon)
   ============================================================================ */

const cryptEntry = {
 id: 'cryptEntry', name: 'Crypt Antechamber', floor: 'crypt', area: [180, 240, 540, 600], seed: 901, revealed: true,
 shape: [[180, 240, 540, 600]],
 state: () => ({
  secretFound: false, secretOpen: false, vaultWallRemoved: false, beaconOn: true, stress: false,
  iso: { arch: true, furn: true, inter: true, over: true, fx: true }
 }),
 secrets: ['Secret Wall'],
 paint(L) {
  boulders(L);
  // Continuous crypt flagstones running through BOTH secret passages [720, 480..600] and [1260, 480..600]
  flagstones(L, box(180, 240, 580, 600), { x: 180, y: 240, w: 580, h: 600, tone: [[66, 62, 74], [58, 54, 66], [74, 70, 82]], cracks: .45 });
  walls(L, [
   [[720, 480], [720, 240], [180, 240], [180, 840], [720, 840], [720, 600]]
  ], { tone: CRYPT_WALL });
  place(L, 'brazier', 360, 360);
  place(L, 'brazier', 360, 720);
  place(L, 'candelabra', 620, 340);
  place(L, 'candelabra', 620, 740);
 },
 sprites: {
  stairUp: () => stairSprite(76, 98, 'up', 902)
 },
 layers: {
  architecture: [
   {
    id: 'cryptSecretWall',
    x: 699, y: () => 540 - anim.sec * 120,
    rot: -TAU / 4,
    make: () => spriteLayer(122, 44, L => {
     fill(L, box(-60, -21, 120, 42), INK, mat(150));
     at(L, -60, 21, () => wallSlab(L, 120, { tone: CRYPT_WALL }));
    }, 903),
    glow: () => S.secretFound && hoverId === 'cryptSecretHit' ? 1.1 : 0,
    present: () => anim.sec < .98 && cryptIso().arch
   }
  ]
 },
 enter() { anim.sec = S.secretOpen ? 1 : 0 },
 doors: () => [{ a: [708, 480], b: [708, 600], open: anim.sec < .01 ? 0 : anim.sec }],
 hits: () => [
  { id: 'cryptStairUp', label: 'Stairs to Library', x: 260, y: 540, w: 80, h: 100, click: () => goTo('library') },
  ...(S.secretFound ? [{ id: 'cryptSecretHit', label: 'Secret Crypt Wall', x: 699, y: 540, w: 46, h: 120, click: () => { S.secretOpen = !S.secretOpen; save() } }] : [])
 ],
 animating() { return Math.abs(anim.sec - Number(S.secretOpen)) > .003 },
 update(t, dt) { anim.sec = approach(anim.sec, S.secretOpen ? 1 : 0, 2.4, dt) },
 environmentLights() {
  if (!cryptIso().fx) return;
  light(360, 360, 64, 420, WARM, 1.55 * .86 * torch);
  light(360, 720, 64, 420, WARM, 1.55 * .86 * torch);
  light(620, 340, 40, 280, WARM, 1.1 * .86 * torch);
  light(620, 740, 40, 280, WARM, 1.1 * .86 * torch);
 },
 draw() {
  put('stairUp', 260, 540, { glow: hoverId === 'cryptStairUp' ? 1.1 : 0 });
 },
 atmosphere(t, dt) {
  if (!cryptIso().fx) return;
  flame(360, 360, 1.1, t, dt, 1.4); flame(360, 720, 4.3, t, dt, 1.4);
  candleGlow(620, 340, t); candleGlow(620, 740, t);
 },
 dm() {
  return `<div><b>Hidden Crypt:</b> ` +
   btn('secretFound', S.secretFound ? 'Hide Secret Wall' : 'Secret Wall Found', S.secretFound) +
   btn('secret', S.secretOpen ? 'Close Secret Wall' : 'Open Secret Wall', S.secretOpen) +
   btn('vault', S.vaultWallRemoved ? 'Restore Vault Wall' : 'Remove Vault Wall', !S.vaultWallRemoved) +
   btn('beacon', 'Purple Beacon: ' + (S.beaconOn ? 'Lit' : 'Off'), S.beaconOn) +
   btn('maxstress', S.stress ? 'Maximum Stress Active' : 'Maximum Stress', S.stress) +
   btn('restore', 'Restore Normal') + `</div>` +
   dmLayerBar(S.iso, '');
 },
 commands: {
  secretFound() { S.secretFound = !S.secretFound; if (!S.secretFound) S.secretOpen = false; save() },
  secret() { S.secretOpen = !S.secretOpen; if (S.secretOpen) S.secretFound = true; save() },
  vault() { S.vaultWallRemoved = !S.vaultWallRemoved; save() },
  beacon() { S.beaconOn = !S.beaconOn; save() },
  'iso:arch'() { S.iso.arch = !S.iso.arch; save() },
  'iso:furn'() { S.iso.furn = !S.iso.furn; save() },
  'iso:inter'() { S.iso.inter = !S.iso.inter; save() },
  'iso:over'() { S.iso.over = !S.iso.over; save() },
  'iso:fx'() { S.iso.fx = !S.iso.fx; save() },
  maxstress() { S.stress = true; S.secretFound = true; S.secretOpen = true; S.vaultWallRemoved = true; S.beaconOn = true; save() },
  restore() { S.stress = false; S.secretFound = false; S.secretOpen = false; S.vaultWallRemoved = false; S.beaconOn = true; S.iso = { arch: true, furn: true, inter: true, over: true, fx: true }; save() }
 }
};

const cryptOssuary = {
 id: 'cryptOssuary', name: 'Concealed Ossuary', floor: 'crypt', area: [720, 180, 540, 720], seed: 910, revealed: false,
 shape: [[720, 180, 540, 720]],
 state: () => ({}),
 secrets: ['Concealed behind the crypt secret wall; fog stays independent of light'],
 paint(L) {
  flagstones(L, box(720, 180, 580, 720), { x: 720, y: 180, w: 580, h: 720, tone: [[62, 58, 72], [54, 50, 64], [70, 64, 80]], cracks: .5 });
  walls(L, [
   [[720, 480], [720, 180], [1260, 180], [1260, 480]],
   [[1260, 600], [1260, 900], [720, 900], [720, 600]]
  ], { tone: CRYPT_WALL });
  place(L, 'sarcophagus', 990, 320);
  place(L, 'sarcophagus', 990, 760);
  place(L, 'brazier', 840, 540);
  place(L, 'candelabra', 1140, 320);
  place(L, 'candelabra', 1140, 760);
 },
 layers: {
  architecture: [{
   id: 'vaultRemovableWall', x: 1239, y: 540, rot: -TAU / 4,
   make: () => spriteLayer(122, 44, L => {
    fill(L, box(-60, -21, 120, 42), INK, mat(150));
    at(L, -60, 21, () => wallSlab(L, 120, { tone: CRYPT_WALL }));
   }, 911),
   occlude: [[1248, 478, 1248, 602]],
   present: () => !roomState('cryptEntry').vaultWallRemoved && cryptIso().arch
  }]
 },
 environmentLights() {
  if (!cryptIso().fx) return;
  light(840, 540, 60, 380, WARM, 1.4 * .86 * torch);
 },
 atmosphere(t, dt) { if (cryptIso().fx) flame(840, 540, 2.7, t, dt, 1.3) },
 dm: () => `<div>Concealed Ossuary — opening the secret wall spills light without auto-revealing fog.</div>`
};

const cryptVault = {
 id: 'cryptVault', name: 'Concealed Arcane Vault', floor: 'crypt', area: [1260, 240, 480, 600], seed: 920, revealed: false,
 shape: [[1260, 240, 480, 600]],
 state: () => ({}),
 secrets: ['Houses a high-intensity purple arcane beacon that must never bypass fog'],
 paint(L) {
  flagstones(L, box(1260, 240, 480, 600), { x: 1260, y: 240, w: 480, h: 600, tone: [[56, 48, 72], [48, 42, 64], [64, 54, 80]], cracks: .4, shine: 50 });
  walls(L, [[[1260, 480], [1260, 240], [1740, 240], [1740, 840], [1260, 840], [1260, 600]]], { tone: CRYPT_WALL });
  place(L, 'obelisk', 1520, 540, { runes: 'violet', stone: 'dark' });
  place(L, 'sarcophagus', 1620, 360);
  place(L, 'sarcophagus', 1620, 720);
  place(L, 'crystal', 1420, 360, { color: [176, 98, 255] });
  place(L, 'crystal', 1420, 720, { color: [176, 98, 255] });
 },
 environmentLights() {
  if (!cryptIso().fx || !roomState('cryptEntry').beaconOn) return;
  // Powerful purple illumination: must NEVER reveal cryptVault while concealed by fog!
  light(1520, 540, 96, 680, VIOLET, 2.5 * .86 * torch);
 },
 atmosphere(t, dt) {
  if (!cryptIso().fx || !roomState('cryptEntry').beaconOn) return;
  blob(1520, 540, 76, '#c478ff', .48 + .12 * Math.sin(t * 2.5));
  if (Math.random() < dt * 6) spark({ x: 1520 + rr(-30, 30), y: 540 + rr(-30, 30), vy: -16, d: 1.5, r: 2, c: '#d8a6ff' });
 },
 dm: () => `<div>Concealed Arcane Vault — powerful purple beacon tests strict fog independence.</div>`
};

Dungeon({
 id: 'seven-layer-gauntlet',
 stateVersion: 2,
 title: 'The Seven-Layer Gauntlet',
 subtitle: 'Two-Storey Arcane Manor, Courtyard & Hidden Crypt',
 floors: [
  { id: 'ground', name: 'Ground Floor & Courtyard', level: 0, ambient: [.64, .58, .52], fog: true, occlusion: true,
    sky: { start: 'day', indoors: [[600, 60, 1260, 960]], windows: [[[600, 440], [600, 520]], [[600, 840], [600, 920]]] } },
  { id: 'upper', name: 'Upper Floor & Balcony', level: 1, ambient: [.64, .58, .52], fog: true, occlusion: true,
    sky: { start: 'day', indoors: [[600, 120, 1200, 840]], windows: [[[600, 280], [600, 380]], [[600, 680], [600, 780]]] } },
  { id: 'crypt', name: 'Hidden Crypt', level: -1, ambient: [.26, .24, .34], fog: true, occlusion: true }
 ],
 rooms: [courtyard, grandHall, library, alchemyLab, arcaneChamber, balcony, masterBed, guestBed, cryptEntry, cryptOssuary, cryptVault]
});
