(() => {
  const define = registerAssembly;
  const {oak, ashlar, darkIron, timber, block, stud, strap} = ConstructionBrush;
  const stoneFinish = ['limestone', 'blue-grey', 'sandstone'];
  const runeFinish = ['arcane sapphire', 'eldritch violet', 'solar amber', 'necrotic emerald'];
  const runeColours = [
    {core: '#78d2ff', mid: '#3b88e8', glow: '#9ee4ff88'},
    {core: '#d48aff', mid: '#8b3ce0', glow: '#e0a6ff88'},
    {core: '#ffd86e', mid: '#e08e26', glow: '#ffe89c88'},
    {core: '#7ef28d', mid: '#2fa84f', glow: '#a8ffae88'}
  ];

  /* 1. Concealed pit trap: seamless cover, discovered hairline seams, and open beveled pit */
  define('traps', 'concealedPit', 'Concealed pit trap',
    'A 2×2-square pit trap with a seamless undiscovered flagstone cover, a discovered seam cue, and an open deep shaft.',
    stoneFinish,
    [['cover', [128, 128], 'static', (L, i) => {
      const st = ashlar[i];
      // ordinary 2×2 flagstones with zero visual giveaways
      for (let gx = -1; gx <= 0; gx++) for (let gy = -1; gy <= 0; gy++) {
        stone(L, slab(gx * 60 + 1, gy * 60 + 1, 58, 58, .8, 2.5), gx * 60 + 1, gy * 60 + 1, 58, 58, st, {top: 152, ink: 1.5, hatch: 2});
      }
    }], ['seams', [128, 128], 'static', (L, i) => {
      const ir = darkIron[i];
      // subtle discovered gap outline, dust line and tiny flush hinge pins
      ink(L, box(-56, -56, 112, 112, 2), 2.2, '#1a141d99', mat(112));
      ink(L, line([0, -55], [0, 55]), 1.6, '#1a141d88', mat(110));
      for (const s of [-1, 1]) for (const y of [-34, 34]) {
        fill(L, box(s > 0 ? 52 : -58, y - 3, 6, 6, 1), rgb(ir, .78), mat(188, 140));
        stud(L, s > 0 ? 55 : -55, y, 1.3);
      }
    }], ['openPit', [128, 128], 'replace', (L, i) => {
      const st = ashlar[i], wd = oak[i], ir = darkIron[i];
      // outer masonry coping rim
      for (const s of [-1, 1]) {
        block(L, -60, s > 0 ? 50 : -60, 60, 10, st, 186);
        block(L, 0, s > 0 ? 50 : -60, 60, 10, st.map(c => c * .97), 186);
        block(L, s > 0 ? 50 : -60, -50, 10, 50, st.map(c => c * .95), 184);
        block(L, s > 0 ? 50 : -60, 0, 10, 50, st.map(c => c * .93), 184);
      }
      // deep shaft interior with descending stone courses
      fill(L, box(-50, -50, 100, 100, 1), '#0b0910', mat(28));
      const g = L.a.createRadialGradient(0, 0, 8, 0, 0, 66);
      g.addColorStop(0, '#040308'); g.addColorStop(.72, '#13101a'); g.addColorStop(1, '#26212e');
      L.a.fillStyle = g; L.a.fillRect(-50, -50, 100, 100);
      // visible upper shaft masonry ledges in perspective
      for (let k = 0; k < 4; k++) {
        const y = -50 + k * 7;
        ink(L, line([-49, y], [49, y]), 1.1, '#3b354266', mat(52));
      }
      ink(L, box(-42, -42, 84, 84, 1), 1.4, '#2a243288', mat(36));
      // retracted trapdoor leaves folded against the east & west shaft walls
      for (const s of [-1, 1]) {
        const x = s > 0 ? 41 : -49;
        timber(L, x, -46, 8, 92, wd.map(c => c * .68), 116);
        for (const y of [-32, 32]) strap(L, line([x, y], [x + 8, y]), 2.6, ir, 128);
      }
    }]],
    '2×2 squares. Undiscovered: show nothing (floor already covers it) or cover. Discovered: show seams. Triggered: show openPit.');

  /* 2. Spike pit: deep masonry pit studded with forged iron floor spikes */
  define('traps', 'spikePit', 'Iron spike pit',
    'A 2×2-square pit trap with a seamless false floor and an open masonry shaft lined with forged iron spikes.',
    stoneFinish,
    [['cover', [128, 128], 'static', (L, i) => {
      const st = ashlar[i];
      for (let gx = -1; gx <= 0; gx++) for (let gy = -1; gy <= 0; gy++) {
        stone(L, slab(gx * 60 + 1, gy * 60 + 1, 58, 58, .8, 2.5), gx * 60 + 1, gy * 60 + 1, 58, 58, st, {top: 152, ink: 1.5, hatch: 2});
      }
    }], ['openPit', [128, 128], 'replace', (L, i) => {
      const st = ashlar[i], ir = darkIron[i];
      for (const s of [-1, 1]) {
        block(L, -60, s > 0 ? 50 : -60, 60, 10, st, 186);
        block(L, 0, s > 0 ? 50 : -60, 60, 10, st.map(c => c * .97), 186);
        block(L, s > 0 ? 50 : -60, -50, 10, 50, st.map(c => c * .95), 184);
        block(L, s > 0 ? 50 : -60, 0, 10, 50, st.map(c => c * .93), 184);
      }
      fill(L, box(-50, -50, 100, 100, 1), '#0b0810', mat(26));
      const g = L.a.createRadialGradient(0, 0, 6, 0, 0, 64);
      g.addColorStop(0, '#07050b'); g.addColorStop(.8, '#17131e'); g.addColorStop(1, '#292232');
      L.a.fillStyle = g; L.a.fillRect(-50, -50, 100, 100);
      // 4×4 staggered array of forged iron floor spikes with cast shadows and bright tips
      const coords = [];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
        coords.push([-34 + c * 22.5 + (r % 2 ? 4 : -4), -34 + r * 22.5 + (c % 2 ? 3 : -3)]);
      }
      for (const [sx, sy] of coords) {
        // dark spike base shadow extending SE
        ink(L, line([sx, sy], [sx + 8, sy + 9]), 3.4, '#030206cc', mat(28));
        // tapered iron shaft angled slightly NW toward viewer
        const tipX = sx - 2.5, tipY = sy - 3.5;
        const shaft = poly([[sx - 3, sy + 1], [sx + 3, sy - 1], [tipX + .8, tipY], [tipX - .8, tipY]]);
        fill(L, shaft, rgb(ir, .92), mat(96, 155));
        ink(L, shaft, .9, '#19141d', mat(84));
        // bright steel spike point
        fill(L, circle(tipX, tipY, 1.9), '#e4e8ee', mat(145, 225));
      }
    }]],
    '2×2 squares. Keep pit hidden until discovered or triggered via an overlay or transform.');

  /* 3. Pressure plate trap: seamless concealed flagstone + discovered beveled trigger slab */
  define('traps', 'trapPlate', 'Concealed pressure plate',
    'A 1-square stone pressure plate with an undetectable concealed flagstone and a distinct discovered trigger slab.',
    stoneFinish,
    [['concealed', [66, 66], 'static', (L, i) => {
      const st = ashlar[i];
      stone(L, slab(-29, -29, 58, 58, .7, 2), -29, -29, 58, 58, st, {top: 152, ink: 1.5, hatch: 2});
    }], ['plate', [66, 66], 'elevate', (L, i) => {
      const st = ashlar[i], ir = darkIron[i];
      // recessed dark spring housing border
      fill(L, box(-29, -29, 58, 58, 2), '#120f17', mat(78));
      // slightly raised beveled trigger stone
      stone(L, box(-25, -25, 50, 50, 2.5), -25, -25, 50, 50, st.map(c => c * 1.06), {top: 186, ink: 1.8, hatch: 2});
      engrave(L, box(-18, -18, 36, 36, 1.5), 1.3);
      // tiny iron corner guide pins visible in the gap
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) stud(L, sx * 26.5, sy * 26.5, 1.5, rgb(ir, 1.1));
    }]],
    'One 5-ft square. Use concealed until discovered; drive plate with z:0 (up) and z:-10 (depressed).');

  /* 4. Dart-launching wall mechanism: flush wall stone vs brass-bezel aperture vents */
  define('traps', 'dartTrap', 'Wall dart aperture',
    'A wall-mounted dart trap with a flush undiscovered ashlar block and revealed brass-lined dart bore vents.',
    stoneFinish,
    [['concealed', [78, 46], 'static', (L, i) => {
      const st = ashlar[i];
      block(L, -36, -21, 38, 21, st, 224);
      block(L, 2, -21, 34, 21, st.map(c => c * .97), 222);
      block(L, -36, 0, 28, 21, st.map(c => c * .95), 220);
      block(L, -8, 0, 44, 21, st, 224);
    }], ['vents', [78, 56], 'static', (L, i) => {
      const st = ashlar[i], ir = darkIron[i];
      // rough dressed ashlar masonry courses matching standard 42-unit wall
      block(L, -36, -21, 24, 21, st, 224);
      block(L, -12, -21, 26, 21, st.map(c => c * 1.03), 226);
      block(L, 14, -21, 22, 21, st.map(c => c * .97), 222);
      block(L, -36, 0, 14, 20, st.map(c => c * .95), 222);
      block(L, 22, 0, 14, 20, st.map(c => c * .95), 222);
      // heavy recessed stone firing lintel along the south wall face with 3 tapered arrow-slit embrasures
      block(L, -22, 0, 44, 18, st.map(c => c * .9), 218);
      for (const x of [-15, 0, 15]) {
        // dark tapered stone embrasure notch opening toward south (+y)
        const slit = poly([[x - 2.2, 3], [x + 2.2, 3], [x + 5, 19], [x - 5, 19]]);
        fill(L, slit, '#0b0810', mat(72));
        ink(L, slit, 1.2, '#2d2530', mat(145));
        // spring-loaded bronze/steel dart tip aiming out of each firing channel
        const dart = poly([[x - 1.4, 8], [x + 1.4, 8], [x, 18]]);
        fill(L, dart, '#d8b468', mat(236, 195));
        ink(L, dart, .8, '#1a1418', mat(180));
        fill(L, circle(x, 16.5, 1.1), '#eef4f8', mat(242, 225));
      }
      // iron reinforcement bar & bolts across top of mechanism
      strap(L, line([-24, 1], [24, 1]), 2.6, ir, 232);
      for (const x of [-20, 20]) stud(L, x, 1, 1.7, '#d0b585');
      // two spent fletched darts lying on the floor just outside the wall face (unmistakable tabletop cue)
      for (const [dx, dy, ang] of [[-12, 23, .35], [11, 24, -.42]]) {
        at(L, dx, dy, () => {
          ink(L, line([-7, 0], [5, 0]), 1.6, '#7a5838', mat(168));
          const tip = poly([[5, -1.8], [9, 0], [5, 1.8]]);
          fill(L, tip, '#cfd8e0', mat(188, 210)); ink(L, tip, .7);
          ink(L, line([-8, -2.6], [-4, 0], [-8, 2.6]), 1.3, '#c84838', mat(172));
        }, ang);
      }
    }], ['darts', [54, 46], 'slide', (L) => {
      // three steel-tipped, red-fletched darts in mid-flight (oriented south/+y to match vents)
      for (const [x, dy] of [[-15, -2], [0, 3], [15, -1]]) {
        // faint flight wake streak behind each dart
        ink(L, line([x, dy - 18], [x, dy - 6]), 1.8, '#e8eef544', mat(140));
        // wooden dart shaft
        ink(L, line([x, dy - 10], [x, dy + 8]), 2.2, '#8b623e', mat(196));
        // crimson fletching fins
        ink(L, line([x - 3.5, dy - 12], [x, dy - 6], [x + 3.5, dy - 12]), 1.8, '#d44432', mat(202));
        // bright steel dart head
        const tip = poly([[x - 2.6, dy + 6], [x + 2.6, dy + 6], [x, dy + 15]]);
        fill(L, tip, '#dce6f0', mat(236, 225)); ink(L, tip, .9);
      }
    }]],
    'Fits a standard 42-unit wall. Rotate so the south vent face points into the corridor.');

  /* 5. Falling architectural hazard: precarious overhead fissure marker + collapsed keystone debris */
  define('traps', 'fallingHazard', 'Falling masonry hazard',
    'A 2×2-square ceiling collapse hazard with a discovered overhead fissure cue and a shattered floor debris heap.',
    stoneFinish,
    [['overhead', [128, 128], 'static', (L, i) => {
      // translucent overhead shadow & hairline ceiling crack lines (for discovered state)
      const g = L.a.createRadialGradient(0, 0, 10, 0, 0, 58);
      g.addColorStop(0, '#0a081068'); g.addColorStop(.7, '#0a081038'); g.addColorStop(1, '#0a081000');
      L.a.fillStyle = g; L.a.fillRect(-58, -58, 116, 116);
      crack(L, -24, -18, 48, .55);
      crack(L, 18, -22, 42, 2.2);
      crack(L, -8, 14, 38, -.35);
      // tiny scattered ceiling dust specks on floor
      for (let k = 0; k < 22; k++) {
        const a = rr(0, TAU), r = rr(6, 48);
        fill(L, circle(Math.cos(a) * r, Math.sin(a) * r, rr(1.1, 2.6)), '#b7ae9c66', mat(154));
      }
    }], ['debris', [128, 128], 'replace', (L, i) => {
      const st = ashlar[i];
      // dust impact halo
      const g = L.a.createRadialGradient(0, 0, 12, 0, 0, 60);
      g.addColorStop(0, '#9e958478'); g.addColorStop(.7, '#827a6c38'); g.addColorStop(1, '#827a6c00');
      L.a.fillStyle = g; L.a.fillRect(-60, -60, 120, 120);
      // heavy shattered ceiling keystone & tumbled angular masonry blocks
      const chunks = [
        [-28, -22, 34, 26, .22, 206], [8, -26, 30, 24, -.35, 202],
        [-34, 8, 28, 22, -.18, 198], [4, 6, 36, 26, .15, 212],
        [-14, -10, 28, 24, .48, 224]
      ];
      for (const [cx, cy, w, h, rot, top] of chunks) {
        at(L, cx + w / 2, cy + h / 2, () => {
          stone(L, slab(-w / 2, -h / 2, w, h, 1.6, 3), -w / 2, -h / 2, w, h, st.map(c => c * rr(.9, 1.08)), {top, ink: 1.8, hatch: 2});
        }, rot);
      }
      // small angular stone splinters around perimeter
      for (let k = 0; k < 14; k++) {
        const a = rr(0, TAU), r = rr(34, 54);
        stone(L, poly(ngon(5, rr(3.5, 7.5), a)), Math.cos(a) * r - 8, Math.sin(a) * r - 8, 16, 16, st.map(c => c * .92), {top: 174, ink: 1.2});
      }
    }]],
    '2×2 squares. Show overhead when discovered; switch to debris when triggered.');

  /* 6. Magical floor rune: dormant carved stone glyph + luminous active arcane sigil */
  define('traps', 'floorRune', 'Magical floor rune',
    'A 2×2-square inscribed arcane floor glyph with a faint dormant carving and an emissive active sigil in four schools.',
    runeFinish,
    [['dormant', [128, 128], 'static', (L, i) => {
      // faint carved stone lines (barely visible until discovered)
      engrave(L, circle(0, 0, 50), 1.6);
      engrave(L, circle(0, 0, 38), 1.2);
      const star = [];
      for (let k = 0; k < 6; k++) {
        const a = k * TAU / 6 - Math.PI / 2;
        star.push([Math.cos(a) * 38, Math.sin(a) * 38]);
      }
      engrave(L, poly([star[0], star[2], star[4]]), 1.3);
      engrave(L, poly([star[1], star[3], star[5]]), 1.3);
      engrave(L, circle(0, 0, 14), 1.2);
    }], ['active', [128, 128], 'replace', (L, i) => {
      const col = runeColours[i] || runeColours[0];
      // soft radial arcane floor wash
      const g = L.a.createRadialGradient(0, 0, 6, 0, 0, 58);
      g.addColorStop(0, col.glow); g.addColorStop(.72, col.mid + '38'); g.addColorStop(1, col.mid + '00');
      L.a.fillStyle = g; L.a.fillRect(-58, -58, 116, 116);
      // outer and inner luminous rings
      ink(L, circle(0, 0, 50), 4.6, col.mid + 'aa', mat(195, 140, 180));
      ink(L, circle(0, 0, 50), 2.1, col.core, mat(210, 180, 240));
      ink(L, circle(0, 0, 39), 3.2, col.mid + 'aa', mat(195, 140, 180));
      ink(L, circle(0, 0, 39), 1.4, col.core, mat(210, 180, 240));
      // hexagram sigil geometry
      const star = [];
      for (let k = 0; k < 6; k++) {
        const a = k * TAU / 6 - Math.PI / 2;
        star.push([Math.cos(a) * 39, Math.sin(a) * 39]);
      }
      for (const tri of [[star[0], star[2], star[4]], [star[1], star[3], star[5]]]) {
        ink(L, poly(tri), 3.6, col.mid + 'bb', mat(198, 150, 190));
        ink(L, poly(tri), 1.5, col.core, mat(215, 190, 245));
      }
      // 12 outer rune ticks between rings
      for (let k = 0; k < 12; k++) {
        const a = k * TAU / 12 + TAU / 24;
        ink(L, line([Math.cos(a) * 42, Math.sin(a) * 42], [Math.cos(a) * 47.5, Math.sin(a) * 47.5]), 2, col.core, mat(210, 170, 230));
      }
      // glowing central eye / core
      fill(L, circle(0, 0, 11), col.mid + '88', mat(200, 160, 220));
      ink(L, circle(0, 0, 12), 2.2, col.core, mat(215, 190, 248));
      fill(L, circle(0, 0, 4.5), '#ffffff', mat(220, 200, 255));
    }]],
    '2×2 squares. Undiscovered: hidden. Discovered: show dormant. Armed/triggered: show active (pair with an aura or lights mechanism).');
})();
