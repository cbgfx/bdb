(() => {
  const define = registerAssembly;
  const {oak, ashlar, darkIron, timber, block, stud, strap, oval, rope} = ConstructionBrush;
  const stoneFinish = ['limestone', 'blue-grey', 'sandstone'];
  const ironFinish = ['oiled iron', 'bronze fittings', 'verdigris'];
  const woodFinish = ['hewn oak', 'weathered ash', 'dark larch'];

  /* 1. Elevator: recessed masonry shaft rim with corner guide channels + heavy caged timber-and-iron platform */
  define('mechanisms', 'elevatorPlatform', 'Counterweighted elevator',
    'A 2×2-square recessed stone lift shaft with corner guide channels and a separate iron-bound timber lift platform.',
    ironFinish,
    [['shaft', [144, 144], 'static', (L, i) => {
      const st = ashlar[i], ir = darkIron[i];
      fill(L, box(-66, -66, 132, 132, 4), '#100e16', mat(32));
      // recessed shaft shadow depth
      const g = L.a.createRadialGradient(0, 0, 14, 0, 0, 62);
      g.addColorStop(0, '#07050c'); g.addColorStop(1, '#1d1924');
      L.a.fillStyle = g; L.a.fillRect(-56, -56, 112, 112);
      // dressed stone coping around all four sides
      for (const s of [-1, 1]) {
        for (let k = -2; k < 2; k++) {
          block(L, k * 30 - 2, s > 0 ? 54 : -68, 30, 14, st, 214);
          block(L, s > 0 ? 54 : -68, k * 30 - 2, 14, 30, st, 210);
        }
      }
      // corner iron guide channels & pulley anchor plates
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        const cx = sx * 52, cy = sy * 52;
        fill(L, box(cx - 7, cy - 7, 14, 14, 2), rgb(ir, .82), mat(228, 168));
        ink(L, box(cx - 7, cy - 7, 14, 14, 2), 1.4);
        fill(L, circle(cx - sx * 2, cy - sy * 2, 3.2), '#14111a', mat(90));
        stud(L, cx + sx * 3.5, cy + sy * 3.5, 1.8);
      }
    }], ['platform', [116, 116], 'elevate', (L, i) => {
      const wd = oak[i], ir = darkIron[i];
      // heavy plank deck (5 planks across)
      for (let x = -48; x < 48; x += 19.2) {
        timber(L, x, -48, 18.6, 96, wd, 194);
        for (const y of [-40, 0, 40]) stud(L, x + 9.3, y, 1.35, '#8c8374');
      }
      // perimeter timber curb + wrought iron corner bands
      for (const s of [-1, 1]) {
        timber(L, -51, s > 0 ? 44 : -51, 102, 7, wd.map(c => c * .88), 218);
        timber(L, s > 0 ? 44 : -51, -45, 7, 90, wd.map(c => c * .88), 216);
      }
      // diagonal iron tie-straps & central inspection hatch ring
      strap(L, line([-46, -46], [46, 46]), 2.6, ir, 214);
      strap(L, line([46, -46], [-46, 46]), 2.6, ir, 214);
      fill(L, box(-10, -10, 20, 20, 2), rgb(ir, .9), mat(226, 162));
      ink(L, box(-10, -10, 20, 20, 2), 1.3);
      stud(L, 0, 0, 3.2, '#d9be8c');
      // four corner vertical stanchion caps & hoist shackles
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        const cx = sx * 47, cy = sy * 47;
        fill(L, box(cx - 5.5, cy - 5.5, 11, 11, 2), rgb(ir, 1.04), mat(242, 178));
        ink(L, box(cx - 5.5, cy - 5.5, 11, 11, 2), 1.4);
        strap(L, oval(cx - sx * 2, cy - sy * 2, 3.4, 2.6, sx * sy * .7), 1.5, ir, 246);
        stud(L, cx, cy, 2.1, '#d8c39b');
      }
    }]],
    '2×2 squares. Place shaft on terrain/architecture, and drive platform with transform elevate + sides:true.');

  /* 2. Moving platform: recessed guide track + heavy stone-and-iron travelling platform */
  define('mechanisms', 'movingPlatform', 'Rail-guided platform',
    'A recessed iron-and-stone floor track and a separate riveted travelling platform for path motion.',
    ironFinish,
    [['track', [196, 76], 'static', (L, i) => {
      const st = ashlar[i], ir = darkIron[i];
      for (let x = -90; x < 90; x += 30) {
        block(L, x, -32, 29.5, 14, st, 168);
        block(L, x, 18, 29.5, 14, st, 168);
      }
      fill(L, box(-92, -18, 184, 36, 2), '#17141d', mat(78));
      for (const y of [-12, 12]) {
        strap(L, line([-90, y], [90, y]), 4.2, ir, 186);
        for (let x = -80; x <= 80; x += 20) stud(L, x, y, 1.3);
      }
      // central haul chain groove
      fill(L, box(-90, -3, 180, 6, 1), '#0c0910', mat(52));
      ink(L, line([-88, 0], [88, 0]), 1.6, '#5c554c', mat(112, 75));
    }], ['slab', [96, 86], 'slide', (L, i) => {
      const st = ashlar[i], ir = darkIron[i];
      const base = box(-42, -36, 84, 72, 4);
      stone(L, base, -42, -36, 84, 72, st, {top: 204, ink: 2, hatch: 3});
      // inset central stone panel + carved bevel
      stone(L, box(-32, -26, 64, 52, 2.5), -32, -26, 64, 52, st.map(c => c * 1.07), {top: 218, ink: 1.4, hatch: 2});
      engrave(L, box(-26, -20, 52, 40, 2), 1.2);
      // heavy bolted iron edge bumpers & guide roller housings
      for (const y of [-33, 33]) {
        strap(L, line([-38, y], [38, y]), 5, ir, 228);
        for (const x of [-28, 0, 28]) stud(L, x, y, 1.9);
      }
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        fill(L, box(sx * 36 - 4, sy * 28 - 4, 8, 8, 1.5), rgb(ir, 1.12), mat(236, 178));
        ink(L, box(sx * 36 - 4, sy * 28 - 4, 8, 8, 1.5), 1.1);
        stud(L, sx * 36, sy * 28, 1.5, '#d8c298');
      }
    }]],
    'Runs east–west. Tile track segments end-to-end; drive slab with transform path or slide.');

  /* 3. Drawbridge: masonry abutment with hinge trunnions + heavy timber-and-iron drawbridge deck */
  define('mechanisms', 'drawbridge', 'Counterweighted drawbridge',
    'Dressed stone hinge abutment with chain ports and a separate heavy planked drawbridge deck sized for 2×3 squares.',
    woodFinish,
    [['abutment', [140, 52], 'static', (L, i) => {
      const st = ashlar[i], ir = darkIron[i];
      for (let k = -2; k < 2; k++) block(L, k * 32, -20, 31.5, 36, st, 212);
      // recessed hinge pockets & iron trunnion bearings
      for (const x of [-44, 0, 44]) {
        fill(L, box(x - 8, 6, 16, 14, 2), rgb(ir, .86), mat(230, 168));
        ink(L, box(x - 8, 6, 16, 14, 2), 1.4);
        stud(L, x, 13, 2.8, '#d4bc90');
      }
      // chain port bollards at left & right flanks
      for (const x of [-58, 58]) {
        block(L, x - 9, -22, 18, 42, st.map(c => c * .94), 228);
        fill(L, circle(x, -4, 5.5), '#141118', mat(72));
        strap(L, circle(x, -4, 6.2), 2.2, ir, 236);
      }
    }], ['deck', [124, 176], 'tilt', (L, i) => {
      const wd = oak[i], ir = darkIron[i];
      // longitudinal deck timbers
      for (const x of [-52, 46]) timber(L, x, -82, 8, 164, wd.map(c => c * .86), 196);
      // transverse heavy oak planks
      for (let y = -80; y < 78; y += 13.5) {
        timber(L, -48, y, 96, 12.8, wd, 206);
        for (const x of [-38, 0, 38]) stud(L, x, y + 6.4, 1.25, '#867e72');
      }
      // heavy raised side curbs + bolted wrought-iron strapping
      for (const x of [-54, 48]) {
        timber(L, x, -82, 7.5, 164, wd.map(c => c * 1.08), 226);
        for (const y of [-68, -22, 24, 68]) {
          fill(L, box(x - 1, y - 4, 9.5, 8, 1), rgb(ir, .9), mat(234, 170));
          stud(L, x + 3.8, y, 1.5);
        }
      }
      // transverse iron cross-braces
      for (const y of [-56, 0, 56]) {
        strap(L, line([-50, y], [50, y]), 4.2, ir, 224);
        for (const x of [-36, -12, 12, 36]) stud(L, x, y, 1.5);
      }
      // twin heavy haul-chain rings at the far end (south)
      for (const x of [-42, 42]) {
        fill(L, box(x - 6, 62, 12, 14, 2), rgb(ir, .95), mat(236, 172));
        ink(L, box(x - 6, 62, 12, 14, 2), 1.3);
        strap(L, oval(x, 75, 5.5, 4.2), 2.4, ir, 242);
        stud(L, x, 67, 2.1, '#d8c298');
      }
    }]],
    '2 squares wide, 3 squares long (north hinge at abutment). Drive deck with transform tilt {edge:"top", length:164, angle:1.35} or slide.');

  /* 4. Rotating architectural component: circular bearing raceway + rotating stone turntable slab */
  define('mechanisms', 'rotatingArch', 'Rotating stone turntable',
    'An inlaid circular masonry bearing raceway with bronze compass ticks and a separate rotating stone platform.',
    stoneFinish,
    [['raceway', [146, 146], 'static', (L, i) => {
      const st = ashlar[i], ir = darkIron[i];
      fill(L, circle(0, 0, 68), '#15121b', mat(76));
      for (let j = 0; j < 16; j++) {
        const a = j * TAU / 16 + .015, b = a + TAU / 16 - .03;
        const p = new Path2D(); p.arc(0, 0, 70, a, b); p.arc(0, 0, 56, b, a, true); p.closePath();
        stone(L, p, -71, -71, 142, 142, st, {top: 196, ink: 1.6, hatch: 1});
      }
      // bronze bearing ring & cardinal index notches
      strap(L, circle(0, 0, 55), 3.4, [154, 126, 78], 208);
      for (let j = 0; j < 4; j++) {
        const a = j * TAU / 4, x1 = Math.cos(a) * 57, y1 = Math.sin(a) * 57, x2 = Math.cos(a) * 67, y2 = Math.sin(a) * 67;
        strap(L, line([x1, y1], [x2, y2]), 3, [186, 152, 92], 224);
      }
    }], ['turntable', [116, 116], 'rotate', (L, i) => {
      const st = ashlar[i], ir = darkIron[i];
      stone(L, circle(0, 0, 53), -53, -53, 106, 106, st.map(c => c * 1.04), {top: 206, ink: 2, hatch: 2});
      // radial masonry joints
      for (let j = 0; j < 8; j++) {
        const a = j * TAU / 8;
        engrave(L, line([Math.cos(a) * 18, Math.sin(a) * 18], [Math.cos(a) * 51, Math.sin(a) * 51]), 1.5);
      }
      engrave(L, circle(0, 0, 38), 1.3);
      // central bronze pivot boss & directional alignment arrow (points north)
      stone(L, circle(0, 0, 17), -17, -17, 34, 34, st.map(c => c * .94), {top: 222, ink: 1.5});
      strap(L, circle(0, 0, 12), 2.4, [168, 138, 86], 232);
      stud(L, 0, 0, 4.2, '#e2c48c');
      const arrow = poly([[0, -49], [7, -36], [0, -39], [-7, -36]]);
      fill(L, arrow, '#d6b26a', mat(236, 176)); ink(L, arrow, 1.3);
      for (let j = 0; j < 4; j++) {
        const a = j * TAU / 4 + Math.PI / 4;
        stud(L, Math.cos(a) * 44, Math.sin(a) * 44, 2, rgb(ir, 1.1));
      }
    }]],
    '2×2 squares. Place raceway on terrain; drive turntable with transform rotate (e.g. 90° stops).');

  /* 5. Sliding stone wall: recessed floor track housing + dressed ashlar wall slab */
  define('mechanisms', 'slidingWall', 'Sliding stone wall',
    'A recessed masonry floor guide slot and a heavy dressed ashlar wall slab matching standard 42-unit wall thickness.',
    stoneFinish,
    [['housing', [156, 58], 'static', (L, i) => {
      const st = ashlar[i], ir = darkIron[i];
      fill(L, box(-74, -23, 148, 46, 2), '#17141d', mat(84));
      for (const s of [-1, 1]) {
        for (let k = -2; k < 2; k++) block(L, k * 36, s > 0 ? 15 : -27, 35.5, 12, st.map(c => c * .9), 166);
      }
      // dual recessed iron slide runners
      for (const y of [-9, 9]) {
        strap(L, line([-72, y], [72, y]), 3, ir, 148);
      }
      // wear dust streaks in the slot
      ink(L, line([-68, 0], [68, 0]), 2.5, '#9d938234', mat(110));
    }], ['slab', [118, 48], 'slide', (L, i) => {
      const st = ashlar[i], ir = darkIron[i];
      // 42-unit thick dressed stone wall section in two courses of staggered ashlar
      block(L, -56, -21, 38, 21, st, 228);
      block(L, -18, -21, 42, 21, st.map(c => c * 1.03), 232);
      block(L, 24, -21, 32, 21, st.map(c => c * .97), 226);
      block(L, -56, 0, 26, 21, st.map(c => c * .95), 224);
      block(L, -30, 0, 44, 21, st, 230);
      block(L, 14, 0, 42, 21, st.map(c => c * 1.02), 228);
      // subtle iron end-shoes (recessed when closed)
      for (const x of [-56, 53]) {
        fill(L, box(x, -18, 3, 36, .6), rgb(ir, .85), mat(218, 150));
      }
    }]],
    'Matches 42-unit wall thickness over a 2-square opening. Drive slab with transform slide + passage.');

  /* 6. Collapsible bridge: masonry abutments + weathered segmented rope-and-timber span */
  define('mechanisms', 'collapsibleBridge', 'Collapsible timber bridge',
    'Stone bridge abutments with iron anchor brackets and a separate stressed timber-and-rope span designed for collapse.',
    woodFinish,
    [['abutments', [200, 86], 'static', (L, i) => {
      const st = ashlar[i], ir = darkIron[i];
      for (const s of [-1, 1]) {
        const x = s > 0 ? 78 : -98;
        block(L, x, -36, 20, 36, st, 212);
        block(L, x, 0, 20, 36, st.map(c => c * .96), 210);
        for (const y of [-24, 24]) {
          fill(L, box(s > 0 ? 74 : -82, y - 4, 8, 8, 1), rgb(ir, .9), mat(228, 168));
          stud(L, s > 0 ? 78 : -78, y, 1.8);
        }
      }
    }], ['span', [178, 76], 'replace', (L, i) => {
      const wd = oak[i];
      // twin sagging hemp suspension ropes
      for (const y of [-30, 30]) rope(L, [[-84, y], [-28, y + (y > 0 ? -1.5 : 1.5)], [28, y + (y > 0 ? -1.5 : 1.5)], [84, y]], 4.4);
      // longitudinal stringers
      for (const y of [-22, 16]) timber(L, -82, y, 164, 6, wd.map(c => c * .82), 174);
      // slightly uneven weathered planks with central stress cracks
      for (let x = -80; x < 76; x += 12) {
        const j = rr(-2.2, 2.2), gap = Math.abs(x) < 18 ? 1.6 : .8;
        timber(L, x, -29 + j, 11.4 - gap, 58 + rr(-3, 3), wd, 192);
        if (Math.abs(x) < 26) crack(L, x + 5, rr(-12, 12), rr(10, 18), rr(-.4, .4));
      }
      // rope lashings at rails
      for (const x of [-66, -22, 22, 66]) for (const y of [-29, 29]) {
        ink(L, line([x - 2, y - 3], [x + 2, y + 3]), 2.2, '#b99d70', mat(212, 18));
      }
    }]],
    '3 squares east–west. Use abutments as static scenery and span as an ENV structure (variant:"bridge") or mechanism.');

  /* 7. Sluice gate: masonry water channel walls with bronze slot + solid iron-banded sluice board */
  define('mechanisms', 'sluiceGate', 'Masonry sluice gate',
    'Water-stained masonry channel piers with bronze-lined vertical slots and a solid iron-banded oak sluice board.',
    ironFinish,
    [['channel', [124, 58], 'static', (L, i) => {
      const st = ashlar[i], ir = darkIron[i];
      // wet sunken stone sill across the channel
      stone(L, box(-40, -18, 80, 36, 2), -40, -18, 80, 36, st.map(c => c * .72), {top: 122, ink: 1.4, hatch: 2});
      fill(L, box(-42, -5, 84, 10, 1), '#11161d', mat(64, 90));
      // heavy flanking channel piers with bronze vertical guide slots
      for (const s of [-1, 1]) {
        const px = s > 0 ? 36 : -60;
        block(L, px, -25, 24, 25, st, 222);
        block(L, px, 0, 24, 25, st.map(c => c * .95), 218);
        const sx = s > 0 ? 34 : -41;
        fill(L, box(sx, -11, 7, 22, 1.5), '#7a643d', mat(232, 174));
        fill(L, box(sx + 1.5, -8, 4, 16, 1), '#151219', mat(78));
      }
    }], ['gate', [88, 30], 'elevate', (L, i) => {
      const wd = oak[i], ir = darkIron[i];
      // thick banded timber sluice board
      timber(L, -40, -9, 80, 18, wd.map(c => c * .82), 218);
      for (let x = -34; x <= 34; x += 17) {
        strap(L, line([x, -10], [x, 10]), 3.2, ir, 232);
        stud(L, x, -5, 1.3); stud(L, x, 5, 1.3);
      }
      strap(L, line([-40, 0], [40, 0]), 3.8, ir, 236);
      // top central rack-and-pinion lifting eye
      fill(L, box(-8, -6, 16, 12, 2), rgb(ir, 1.06), mat(242, 180));
      ink(L, box(-8, -6, 16, 12, 2), 1.3);
      stud(L, 0, 0, 3, '#e0c692');
    }]],
    'East–west across a 1.5-square channel. Drive gate with transform elevate; pair with a liquid mechanism.');

  /* 8. Guide rail: modular heavy stone-and-iron guide track */
  define('mechanisms', 'guideRail', 'Slotted guide rail',
    'A modular stone-and-iron guide track with bolted runner strips for portcullises, walls, and travelling platforms.',
    ironFinish,
    [['track', [132, 28], 'static', (L, i) => {
      const st = ashlar[i], ir = darkIron[i];
      for (let x = -62; x < 62; x += 31) block(L, x, -11, 30.5, 22, st.map(c => c * .9), 178);
      fill(L, box(-62, -5.5, 124, 11, 1.5), '#14111a', mat(62));
      for (const y of [-5.5, 5.5]) {
        strap(L, line([-61, y], [61, y]), 2.6, ir, 208);
        for (let x = -54; x <= 54; x += 18) stud(L, x, y, 1.15);
      }
      ink(L, line([-58, 0], [58, 0]), 1.4, '#c8d0d838', mat(112, 140));
    }]],
    '2 squares east–west. Rotate 90° for north–south runs or tile end-to-end.');

  /* 9. Mechanical elevation indicator: wall/floor-mounted brass graduated gauge + sliding pointer */
  define('mechanisms', 'elevationGauge', 'Mechanical elevation gauge',
    'A masonry-mounted brass elevation indicator with engraved graduations and a separate sliding pointer carriage.',
    ironFinish,
    [['housing', [48, 144], 'static', (L, i) => {
      const st = ashlar[i], ir = darkIron[i];
      // stone backplate
      block(L, -20, -68, 40, 136, st, 210);
      // recessed brass scale plate
      const plate = box(-14, -60, 28, 120, 2);
      fill(L, plate, '#7a633c', mat(222, 165));
      ink(L, plate, 1.5, '#2b2016', mat(180));
      // central vertical guide slot
      fill(L, box(-3.5, -54, 7, 108, 1.5), '#141018', mat(72));
      // graduated tick marks (5 major, 4 minor)
      for (let k = 0; k <= 8; k++) {
        const y = 50 - k * 12.5, major = k % 2 === 0;
        const len = major ? 9 : 5;
        ink(L, line([4, y], [4 + len, y]), major ? 2 : 1.2, major ? '#f4d998' : '#c6a76c', mat(232, 185));
        ink(L, line([-4, y], [-4 - len, y]), major ? 2 : 1.2, major ? '#f4d998' : '#c6a76c', mat(232, 185));
      }
      // corner mounting rivets
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) stud(L, sx * 15, sy * 62, 1.8, rgb(ir, 1.1));
    }], ['marker', [36, 22], 'slide', (L, i) => {
      const ir = darkIron[i];
      // heavy brass sliding pointer carriage with bright crimson enamel tip
      const body = box(-14, -6.5, 28, 13, 2.5);
      fill(L, body, '#d6b05c', mat(244, 195));
      ink(L, body, 1.5, '#2b1e10', mat(200));
      const ptrL = poly([[-16, 0], [-10, -5], [-10, 5]]), ptrR = poly([[16, 0], [10, -5], [10, 5]]);
      fill(L, ptrL, '#c94030', mat(248, 160)); ink(L, ptrL, 1.1);
      fill(L, ptrR, '#c94030', mat(248, 160)); ink(L, ptrR, 1.1);
      stud(L, 0, 0, 2.8, rgb(ir, 1.2));
    }]],
    'Place housing beside a portcullis or elevator. Drive marker with transform slide by:[0,-96] synced to the gate stops.');
})();
