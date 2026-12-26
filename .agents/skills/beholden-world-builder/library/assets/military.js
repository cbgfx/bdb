/* ============================================================================
   MILITARY AND GATES  (library/assets/military.js)
   Fortified city gates, wall-walk fittings, toll posts and garrison gear.
   House style: bold dark ink outlines, flat colour with one hard-edged light
   and one hard-edged shade (Inked.* and Gear.*), real material relief.
   60 units = 5 ft.
   ========================================================================== */
const MIL = {
  stone: {
    grey: [[148, 144, 144], [132, 128, 130], [164, 160, 158]],
    warm: [[176, 158, 132], [160, 142, 118], [190, 172, 144]],
    dark: [[98, 96, 108], [84, 82, 94], [114, 112, 124]]
  },
  oak: [[148, 102, 60], [130, 88, 50], [166, 118, 72]],
  char: [[72, 62, 58], [56, 48, 46], [90, 78, 70]],
  iron: [76, 80, 92],
  bronze: [194, 148, 74],
  slate: [[94, 104, 118], [82, 92, 106], [108, 118, 132]]
};

(() => {
  const define = registerAssembly;
  const { stud, strap, oval } = ConstructionBrush;

  /* 1. Massive double-leaf city gate assembly: 120 units (10 ft) clear between piers.
     Place jamb once at gate centre, and pair two leaf objects (kind:'door') at x-30 (rot 0, swing -1) and x+30 (rot PI, swing 1). */
  define('doors', 'cityGateDoor', 'Fortified city gate',
    'Heavy dressed bastion piers around a 10-ft cobbled threshold, paired with thick iron-bound oak gate leaves.',
    ['iron-bound oak', 'weathered oak'],
    [['jamb', [176, 68], 'static', (L, i) => {
      const st = i === 1 ? MIL.stone.grey : MIL.stone.warm;
      const ir = MIL.iron;
      // dark mortar bed under threshold
      fill(L, box(-84, -24, 168, 48), INK, mat(70));
      // cobbled/flagstone threshold across the 120-unit roadway
      for (let row = 0; row < 2; row++) {
        const y = -20 + row * 20;
        for (let k = 0; k < 5; k++) {
          const x = -59 + k * 23.6;
          Inked.body(L, slab(x, y, 22.4, 18.6, .6, 2), st[(k + row) % 3].map(v => v * .78), 144, { d: 1.2, ink: 1.6, drop: 0 });
        }
      }
      // iron wheel-ruts worn through the threshold + central drop-bar socket
      for (const x of [-34, 34]) {
        ink(L, line([x, -21], [x, 21]), 5.5, '#2b252870', mat(130));
        ink(L, line([x - 1, -21], [x - 1, 21]), 1.6, '#d8d0c430');
      }
      Inked.body(L, box(-6, -6, 12, 12, 1.5), ir, 160, { d: .8, ink: 1.4, drop: 0, shine: 165 });
      fill(L, circle(0, 0, 3.2), '#0d090f', mat(70));
      // massive rusticated bastion piers flanking the 120-unit opening
      for (const s of [-1, 1]) {
        const px = s > 0 ? 60 : -86;
        const p = slab(px, -30, 26, 60, .6, 5);
        dropShadow(L, p, 12);
        Inked.body(L, p, st[1], 228, { d: 2.4, ink: 2.6, drop: 0, shine: 46 });
        Inked.body(L, slab(px + 4, -25, 18, 50, .4, 3), st[2], 244, { d: 1.6, ink: 1.4, drop: 0, shine: 54 });
        // chamfered stone joint line
        ink(L, line([px + 2, 0], [px + 24, 0]), 1.4, '#241e2288', mat(210));
        // heavy iron pintle & latch plate
        const hx = s > 0 ? 56 : -64;
        Inked.body(L, box(hx, -8, 8, 16, 1.5), ir, 238, { d: 1, ink: 1.4, drop: 0, shine: 175 });
        for (const y of [-4.5, 4.5]) stud(L, hx + 4, y, 1.3);
      }
    }], ['leaf', [78, 46], 'rotate', (L, i) => {
      const wd = i === 1 ? [116, 86, 62] : MIL.oak[0];
      const ir = MIL.iron;
      const body = box(-30, -11, 60, 22, 2.5);
      L.a.save(); L.a.shadowColor = '#000d'; L.a.shadowBlur = 9 * Q; fill(L, body, '#0a060c', mat(150)); L.a.restore();
      // heavy oak leaf with bevelled top rail
      Inked.body(L, body, wd.map(v => v * .84), 208, { d: 2, ink: 2.2, drop: 0 });
      Inked.body(L, box(-29, -7, 58, 14, 1.6), wd, 234, { d: 1.5, ink: 1.4, drop: 0 });
      // board seams along the top edge
      for (const x of [-15, 0, 15]) ink(L, line([x, -7], [x, 7]), 1.1, '#2a160c80');
      // three broad wrought-iron reinforcement straps folded over the top
      for (const x of [-20, 0, 20]) {
        const s = box(x - 3.6, -12.4, 7.2, 24.8, 1.2);
        Inked.body(L, s, ir, 242, { d: 1, ink: 1.5, drop: 0, shine: 185 });
        for (const y of [-8, 8]) stud(L, x, y, 1.6, '#c8d0dc');
      }
      // central locking bar & heavy ring pulls
      Inked.body(L, box(24, -3.2, 7.5, 6.4, 1), ir.map(v => v * 1.12), 246, { d: .8, ink: 1.3, drop: 0, shine: 190 });
      for (const s of [-1, 1]) strap(L, oval(21, s * 13.5, 4.2, 3), 1.8, ir, 218);
      // massive hinge barrel turning on its pin
      Inked.body(L, circle(-30, 0, 6.8), ir, 248, { d: 1.2, ink: 1.8, drop: 0, shine: 185 });
      stud(L, -30, 0, 2.8, '#d8c8a8');
    }, [0, 0], [-30, 0]]],
    'East-west when closed, in a 120-unit (2-square) gateway through a 42-thick wall. Pair two kind:"door" leaves at x-30 (rot 0, swing -1) and x+30 (rot PI, swing 1).');

  ASSET_OCCLUDERS.set('cityGateDoor.jamb', [-1, 1].flatMap(s => [
    [60 * s, -9, 60 * s, 9],
    [60 * s, -9, 86 * s, -9],
    [60 * s, 9, 86 * s, 9]
  ]));
})();

/* 2. Guard / toll booth: open-top walkable timber-and-stone sentry post seen from above */
registerScenicProp('guardBooth', {
  cat: 'military', name: 'Guard booth',
  desc: 'An open-top timber sentry and toll booth with a plank floor, side entry, stool, and front customs counter with ledger and coin dish.',
  params: { state: { def: 'intact', values: ['intact', 'ruined'], desc: 'condition' } },
  n: 2, box: [110, 130], shade: [8, 16], foot: [96, 108], gallery: [{ state: 'ruined' }],
  place: 'Beside the inner exit of a city gate or toll road. Counter faces +y; guard enters from the side. ~1.5x2 squares.',
  make: (L, o) => {
    const ruin = o.state === 'ruined';
    const wd = ruin ? MIL.char : MIL.oak;
    const base = box(-44, -50, 88, 100, 3);
    dropShadow(L, base, 14);
    // planked timber floor inside the booth (clearly walkable)
    Inked.body(L, base, wd[0].map(v => v * .76), 132, { d: 1.6, ink: 2.2, drop: 0 });
    for (let x = -30; x <= 30; x += 15) ink(L, line([x, -48], [x, 48]), 1.1, '#24160e80');
    // sturdy timber walls on north, west, and partial east (leaving an entry gap on east side)
    Inked.body(L, box(-44, -50, 88, 11, 2), wd[1], 222, { d: 1.5, ink: 1.8, drop: 2 });
    Inked.body(L, box(-44, -50, 11, 96, 2), wd[1], 220, { d: 1.5, ink: 1.8, drop: 2 });
    Inked.body(L, box(33, -50, 11, 34, 2), wd[1], 220, { d: 1.5, ink: 1.8, drop: 2 });
    Inked.body(L, box(33, 24, 11, 26, 2), wd[1], 220, { d: 1.5, ink: 1.8, drop: 2 });
    // guard's stool tucked inside the booth
    if (!ruin) {
      Inked.body(L, circle(-10, -8, 10), wd[2], 184, { d: 1.4, ink: 1.6, drop: 4 });
      ink(L, line([-17, -8], [-3, -8]), 1, '#3a221270');
      // small wall shelf / lantern bracket on back wall
      Inked.body(L, box(-26, -38, 42, 10, 1.5), wd[2], 196, { d: 1, ink: 1.4, drop: 3 });
      Inked.body(L, circle(6, -33, 3.6), [228, 178, 72], 204, { d: .6, ink: 1, drop: 1, shine: 190 });
    } else {
      // splintered stool and scattered broken boards inside
      for (const [x, y, a] of [[-12, -10, .55], [10, 2, -.65], [-4, 12, .25]]) {
        at(L, x, y, () => Inked.body(L, box(-13, -3, 26, 6, 1), MIL.char[2], 154, { d: .7, ink: 1.2, drop: 2 }), a);
      }
      crack(L, -22, -26, 36, 1.1);
    }
    // broad front toll counter along the south (+y) opening
    const cnt = box(-36, 28, 72, 20, 2);
    Inked.body(L, cnt, wd[2], 206, { d: 1.8, ink: 2, drop: 4 });
    ink(L, line([-34, 38], [34, 38]), 1, '#2a160c70');
    if (!ruin) {
      // open toll ledger on left of counter
      Inked.body(L, box(-26, 31, 22, 14, 1.2), [114, 44, 38], 214, { d: .8, ink: 1.2, drop: 2 });
      Inked.body(L, box(-24, 32.5, 9, 11, .8), [236, 224, 194], 218, { d: .4, ink: .8, drop: 0 });
      Inked.body(L, box(-14, 32.5, 9, 11, .8), [230, 216, 186], 218, { d: .4, ink: .8, drop: 0 });
      // inkpot + brass coin tray with coins on right
      Inked.body(L, circle(2, 36, 2.8), [42, 40, 52], 218, { d: .5, ink: .9, drop: 1 });
      Inked.body(L, circle(17, 38, 6.2), MIL.bronze, 218, { d: .9, ink: 1.2, drop: 2, shine: 200 });
      for (const [cx, cy] of [[15, 37], [19, 39], [17, 40]]) Inked.body(L, circle(cx, cy, 1.8), [238, 194, 72], 222, { d: .3, ink: .6, drop: 0, shine: 220 });
    } else {
      crack(L, -6, 28, 20, 1.3);
      at(L, 14, 38, () => Inked.body(L, box(-7, -4, 14, 8, 1), [212, 198, 170], 212, { d: .4, ink: .9, drop: 1 }), -.4);
    }
    // four corner timber posts (tallest points, casting crisp shadows)
    for (const [px, py] of [[-39, -45], [39, -45], [-39, 44], [39, 44]]) {
      Inked.body(L, box(px - 6, py - 6, 12, 12, 2), wd[0], 242, { d: 1.4, ink: 1.8, drop: 4 });
      Inked.body(L, circle(px, py, 2.2), MIL.iron, 248, { d: .4, ink: .8, drop: 0, shine: 170 });
    }
  }
});

/* 3. Toll & customs table with brass balance scales, ledger and coin tray */
registerScenicProp('tollTable', {
  cat: 'military', name: 'Toll and customs table',
  desc: 'A heavy oak customs table set with brass scales, a toll ledger, inkpot and coin tray.',
  params: { state: { def: 'intact', values: ['intact', 'looted'], desc: 'condition' } },
  n: 2, box: [130, 74], shade: [6, 12], foot: [110, 52], gallery: [{ state: 'looted' }],
  place: 'In a gatehouse customs room or beside a toll gate. Blocks movement; ~2x1 squares.',
  make: (L, o) => {
    const loot = o.state === 'looted';
    const wd = loot ? [118, 84, 54] : MIL.oak[0];
    const top = box(-54, -25, 108, 50, 3);
    dropShadow(L, top, 10);
    Inked.body(L, top, wd, 198, { d: 2, ink: 2.2, drop: 0 });
    // plank seams and corner iron brackets
    for (const y of [-9, 9]) ink(L, line([-52, y], [52, y]), 1.2, '#2a160c80');
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      Inked.body(L, box(sx > 0 ? 44 : -54, sy > 0 ? 15 : -25, 10, 10, 1.5), MIL.iron, 206, { d: .8, ink: 1.3, drop: 0, shine: 170 });
    }
    if (!loot) {
      // open customs ledger on left
      Inked.body(L, box(-42, -16, 30, 22, 1.5), [108, 44, 40], 208, { d: 1, ink: 1.4, drop: 3 });
      Inked.body(L, box(-40, -14, 13, 18, 1), [236, 224, 194], 214, { d: .6, ink: 1, drop: 0 });
      Inked.body(L, box(-26, -14, 13, 18, 1), [232, 218, 188], 214, { d: .6, ink: 1, drop: 0 });
      for (const y of [-10, -6, -2, 2]) {
        ink(L, line([-38, y], [-29, y]), .8, '#3c2e2490');
        ink(L, line([-24, y], [-15, y]), .8, '#3c2e2490');
      }
      // red wax seal + inkpot
      Inked.body(L, circle(-18, 12, 3.2), [176, 44, 42], 212, { d: .5, ink: .9, drop: 1 });
      Inked.body(L, circle(-6, -11, 3.6), [46, 44, 56], 214, { d: .6, ink: 1.1, drop: 2, shine: 120 });
      // brass balance scales in centre-right
      Inked.body(L, circle(14, 0, 5.5), MIL.bronze, 214, { d: .9, ink: 1.3, drop: 3, shine: 200 });
      Inked.rod(L, line([0, -2], [28, 2]), 2.6, MIL.bronze, 226, { shine: 200 });
      for (const [px, py] of [[0, -2], [28, 2]]) {
        Inked.body(L, circle(px, py, 7.5), MIL.bronze.map(v => v * 1.06), 222, { d: 1, ink: 1.3, drop: 3, shine: 210 });
        ink(L, circle(px, py, 4.5), .9, '#6a4a1a90');
      }
      // iron-bound coin tray on far right with gold coins
      Inked.body(L, box(35, -14, 14, 24, 1.5), [84, 56, 38], 210, { d: 1, ink: 1.4, drop: 3 });
      for (const [cx, cy] of [[40, -8], [44, -4], [41, 2], [44, 5], [40, -1]]) {
        Inked.body(L, circle(cx, cy, 2.3), [232, 188, 68], 218, { d: .4, ink: .7, drop: 0, shine: 220 });
      }
    } else {
      // cracked top, scattered torn pages, tipped scale beam, empty tray
      crack(L, -10, -24, 34, 1.35);
      for (const [x, y, a] of [[-32, -8, -.4], [-14, 10, .6], [26, -12, .25]]) {
        at(L, x, y, () => Inked.body(L, box(-7, -5, 14, 10, 1), [214, 202, 174], 204, { d: .4, ink: .9, drop: 1 }), a);
      }
      Inked.rod(L, line([2, 8], [26, -4]), 2.4, MIL.bronze.map(v => v * .78), 210, { shine: 140 });
      Inked.body(L, circle(34, 10, 6.5), MIL.bronze.map(v => v * .76), 208, { d: .8, ink: 1.2, drop: 2, shine: 140 });
    }
  }
});

/* 4. Splayed arrow slit embrasure set into a 42-thick fortified wall */
registerScenicProp('arrowSlit', {
  cat: 'military', name: 'Arrow slit embrasure',
  desc: 'A splayed stone arrow-slit cut through a 42-thick fortified wall, wide inside and narrow at the outer loophole.',
  params: { stone: { def: 'warm', values: ['warm', 'grey', 'dark'], desc: 'masonry tone' } },
  n: 1, box: [68, 56], foot: [56, 42], gallery: [{ stone: 'grey' }, { stone: 'dark' }],
  place: 'Centred on a 42-thick wall line (pass:"architecture"). The wide splay faces +y (indoors) and the narrow loophole faces -y (outdoors).',
  make: (L, o) => {
    const st = MIL.stone[o.stone] || MIL.stone.warm;
    // recessed embrasure floor (splayed trapezoid)
    const opening = poly([[-6, -21], [6, -21], [22, 21], [-22, 21]]);
    fill(L, box(-28, -21, 56, 42), '#141118', mat(80));
    Inked.body(L, opening, st[1].map(v => v * .58), 140, { d: 1.2, ink: 1.6, drop: 0 });
    // narrow dark outer loophole slot
    fill(L, box(-3.5, -22, 7, 14, 1), '#0b0810', mat(60));
    ink(L, box(-3.5, -22, 7, 14, 1), 1.3);
    // splayed dressed stone cheeks on left & right
    const cheekL = poly([[-28, -22], [-6, -22], [-18, 22], [-28, 22]]);
    const cheekR = poly([[6, -22], [28, -22], [28, 22], [18, 22]]);
    Inked.body(L, cheekL, st[0], 232, { d: 1.8, ink: 2, drop: 0, shine: 46 });
    Inked.body(L, cheekR, st[2], 232, { d: 1.8, ink: 2, drop: 0, shine: 46 });
    // horizontal stone sill edge
    ink(L, line([-19, 19], [19, 19]), 1.6, '#261e22');
  }
});

/* 5. Timber hoarding / brattice projecting from the outer face of a battlement */
registerScenicProp('timberHoarding', {
  cat: 'military', name: 'Timber hoarding',
  desc: 'A projecting wooden fighting gallery mounted along a stone parapet, with oak joists, plank deck and machicolation drop-slots.',
  params: {
    l: { def: 180, min: 120, max: 360, desc: 'length along wall' },
    state: { def: 'intact', values: ['intact', 'burnt'], desc: 'condition' }
  },
  n: 1, box: o => [(o.l || 180) + 28, 92], shade: [8, 16], foot: [180, 64], gallery: [{ l: 180, state: 'burnt' }],
  place: 'Along the outer edge (-y) of a wall-walk. Runs along x. Can be walked on.',
  make: (L, o) => {
    const l = o.l || 180, burnt = o.state === 'burnt';
    const wd = burnt ? MIL.char : MIL.oak;
    const x0 = -l / 2;
    dropShadow(L, box(x0, -32, l, 64, 3), 16);
    // projecting oak corbel joists underneath
    const nJ = Math.max(3, Math.round(l / 44));
    for (let i = 0; i <= nJ; i++) {
      const x = x0 + 10 + i * (l - 20) / nJ;
      Inked.body(L, box(x - 4, -34, 8, 68, 1.5), wd[1].map(v => v * .82), 186, { d: 1.2, ink: 1.6, drop: 0 });
    }
    // main planked fighting deck (with dark machicolation drop-slots along the outer lip)
    const deck = box(x0, -24, l, 50, 2);
    Inked.body(L, deck, wd[0], 212, { d: 1.8, ink: 2, drop: 0 });
    for (let y = -16; y < 24; y += 11) {
      if (burnt && R() < .25) continue;
      ink(L, line([x0 + 2, y], [x0 + l - 2, y]), 1.2, '#22140e90');
    }
    // drop-slots (machicolations) along the outer edge
    const nS = Math.max(2, Math.round(l / 60));
    for (let i = 0; i < nS; i++) {
      const sx = x0 + (i + .5) * (l / nS);
      fill(L, box(sx - 14, -22, 28, 10, 1), '#0e0a12', mat(70));
      ink(L, box(sx - 14, -22, 28, 10, 1), 1.5);
    }
    // outer timber parapet breastwork
    const wall = burnt
      ? poly([[x0, -32], [x0 + l * .38, -32], [x0 + l * .44, -24], [x0 + l * .62, -24], [x0 + l * .68, -32], [x0 + l, -32], [x0 + l, -22], [x0, -22]])
      : box(x0, -32, l, 10, 2);
    Inked.body(L, wall, wd[2], 238, { d: 1.6, ink: 2, drop: 4 });
  }
});

/* 6. Watchtower signal beacon / fire-basket */
registerScenicProp('signalBeacon', {
  cat: 'military', name: 'Signal beacon',
  desc: 'An iron fire-basket on a heavy stone plinth, stacked with pitch-wood for watchtower alarms.',
  params: { state: { def: 'lit', values: ['lit', 'cold', 'toppled'], desc: 'state' } },
  n: 2, box: [84, 84], shade: [8, 16], foot: [56, 56], gallery: [{ state: 'cold' }, { state: 'toppled' }],
  place: 'On a watchtower top or gatehouse parapet. Pair with a lamp when lit. Blocks movement; 1 square.',
  make: (L, o) => {
    const st = o.state || 'lit';
    // octagonal stone plinth
    const pl = poly(ngon(8, 28, TAU / 16));
    dropShadow(L, pl, 12);
    Inked.body(L, pl, MIL.stone.grey[0], 178, { d: 2, ink: 2.2, drop: 0 });
    Inked.body(L, poly(ngon(8, 21, TAU / 16)), MIL.stone.grey[2], 194, { d: 1.4, ink: 1.4, drop: 0 });
    if (st === 'toppled') {
      // tipped iron basket lying off-centre with spilled charred billets
      for (const [x, y, a] of [[12, 16, .5], [-8, 22, -.3], [22, 4, 1.1]]) {
        at(L, x, y, () => Inked.body(L, box(-11, -3, 22, 6, 2), MIL.char[0], 174, { d: .8, ink: 1.3, drop: 3 }), a);
      }
      at(L, 8, -4, () => {
        Inked.body(L, box(-15, -12, 30, 24, 4), MIL.iron, 216, { d: 1.6, ink: 1.8, drop: 6, shine: 160 });
        for (const x of [-8, 0, 8]) ink(L, line([x, -11], [x, 11]), 2, '#1a1822');
      }, .45);
      return;
    }
    // iron tripod feet + heavy iron cresset basket
    for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4 + TAU / 8;
      Inked.rod(L, line([Math.cos(a) * 14, Math.sin(a) * 14], [Math.cos(a) * 24, Math.sin(a) * 24]), 4, MIL.iron, 206, { shine: 160 });
    }
    Inked.body(L, circle(0, 0, 17), [36, 30, 34], 216, { d: 1.6, ink: 2, drop: 6 });
    // stacked pitch-wood billets inside
    for (const [a, len] of [[.2, 24], [-.55, 22], [1.1, 20], [-1.3, 18]]) {
      at(L, 0, 0, () => Inked.body(L, box(-len / 2, -3, len, 6, 2), st === 'lit' ? [104, 62, 38] : MIL.oak[1], 224, { d: .8, ink: 1.2, drop: 0 }), a);
    }
    if (st === 'lit') {
      // glowing coals & inked fire tongues
      fill(L, circle(0, 0, 11), '#ff7820', mat(236, 60, 210));
      fill(L, circle(-2, -1, 6.5), '#ffd858', mat(244, 60, 250));
      fill(L, circle(-1, -1, 3), '#fff8c8', mat(250, 40, 255));
    }
    // outer iron cage rim
    Inked.rod(L, circle(0, 0, 17), 3.6, MIL.iron, 238, { shine: 180 });
  }
});

/* 7. Watchtower alarm bell in oak frame */
registerScenicProp('alarmBell', {
  cat: 'military', name: 'Alarm bell',
  desc: 'A cast bronze watchtower bell hung in a braced oak frame with its bell-wheel and pull rope.',
  params: { metal: { def: 'bronze', values: ['bronze', 'iron'], desc: 'bell metal' } },
  n: 1, box: [80, 80], shade: [8, 16], foot: [54, 54], gallery: [{ metal: 'iron' }],
  place: 'On a gatehouse parapet or watchtower beside the stairs. Blocks movement; 1 square.',
  make: (L, o) => {
    const mt = o.metal === 'iron' ? [112, 118, 132] : MIL.bronze;
    // stone mounting pads + heavy oak frame posts
    for (const sx of [-20, 20]) {
      Inked.body(L, box(sx - 6, -22, 12, 44, 2), MIL.oak[1], 210, { d: 1.5, ink: 1.8, drop: 6 });
      Inked.body(L, box(sx - 7, -6, 14, 12, 2), MIL.oak[0], 238, { d: 1.4, ink: 1.8, drop: 4 });
    }
    // bell crown seen from above (flared bronze dome)
    dropShadow(L, circle(0, 0, 17), 10);
    Inked.body(L, circle(0, 0, 16.5), mt.map(v => v * .84), 222, { d: 2.2, ink: 2, drop: 0, shine: 200 });
    Inked.body(L, circle(0, 0, 11), mt, 236, { d: 1.6, ink: 1.4, drop: 0, shine: 220 });
    // iron headstock beam across the top
    Inked.body(L, box(-24, -4, 48, 8, 2), MIL.oak[2], 246, { d: 1.2, ink: 1.6, drop: 3 });
    Inked.body(L, box(-7, -6, 14, 12, 2), MIL.iron, 250, { d: 1, ink: 1.4, drop: 2, shine: 185 });
    // coiled pull rope beside the frame
    Inked.rod(L, circle(16, 16, 6), 2.4, [184, 152, 102], 188, { shine: 15 });
  }
});

/* 8. Spear and shield rack */
registerScenicProp('spearRack', {
  cat: 'military', name: 'Spear and shield rack',
  desc: 'A garrison rack holding five steel-tipped spears and two painted heater shields.',
  params: { color: { def: 'crimson', values: ['crimson', 'blue', 'green', 'gold'], desc: 'shield livery' } },
  n: 2, box: [112, 54], shade: [5, 10], foot: [94, 34], gallery: [{ color: 'blue' }],
  place: 'Against a guardroom wall or along a battlement. Blocks movement; ~1.5x0.6 squares.',
  make: (L, o) => {
    const c = CLOTH[o.color] || CLOTH.crimson;
    const base = box(-46, -12, 92, 24, 2);
    dropShadow(L, base, 7);
    Inked.body(L, base, MIL.oak[1], 180, { d: 1.5, ink: 1.8, drop: 0 });
    Inked.body(L, box(-44, -4, 88, 8, 1.5), MIL.oak[2], 208, { d: 1.2, ink: 1.5, drop: 2 });
    // five spears leaning along the rack
    for (let i = 0; i < 5; i++) {
      const x = -34 + i * 17;
      at(L, x, -2, () => Gear.spear(L, 42), rr(-.08, .08));
    }
    // two painted shields leaning on the front
    for (const sx of [-24, 24]) {
      at(L, sx, 11, () => Gear.shield(L, 11, c, [232, 214, 170]), sx < 0 ? -.15 : .15);
    }
  }
});

/* 9. Arrow barrel */
registerScenicProp('arrowBarrel', {
  cat: 'military', name: 'Arrow barrel',
  desc: 'An iron-hooped cask bristling with fletched arrows for wall-walk archers.',
  params: { fletching: { def: 'crimson', values: ['crimson', 'white', 'green'], desc: 'feather colour' } },
  n: 3, box: [50, 50], shade: [5, 10], foot: [34, 34], gallery: [{ fletching: 'white' }],
  place: 'By arrow slits, on battlements or in a guardroom. Under 1 square.',
  make: (L, o) => {
    const fl = o.fletching === 'white' ? [236, 232, 222] : o.fletching === 'green' ? [74, 152, 84] : [188, 52, 48];
    dropShadow(L, circle(0, 0, 16), 8);
    Inked.body(L, circle(0, 0, 16), MIL.oak[0], 210, { d: 2, ink: 2, drop: 0 });
    Inked.rod(L, circle(0, 0, 15), 2.4, MIL.iron, 216, { shine: 170 });
    fill(L, circle(0, 0, 12), '#1c1210', mat(178));
    // cluster of fletched arrow nocks sticking up
    for (let i = 0; i < 13; i++) {
      const a = i * 2.39996 + R() * .4, r = Math.sqrt((i + .5) / 13) * 9.5;
      const x = Math.cos(a) * r, y = Math.sin(a) * r, fa = R() * TAU;
      for (const d of [-.6, .6]) Inked.lens(L, x + Math.cos(fa + d) * 3, y + Math.sin(fa + d) * 3, fa + d, 6.5, 2.2, rgb(fl), INK, .7, 234);
      Inked.body(L, circle(x, y, 1.5), [204, 166, 114], 238, { d: .3, ink: .7, drop: 0 });
    }
  }
});

/* 10. Banner pole / city standard */
registerScenicProp('bannerPole', {
  cat: 'military', name: 'Banner pole',
  desc: 'A tall timber standard in a stone socket flying a long swallowtail city pennant.',
  params: {
    color: { def: 'crimson', values: ['crimson', 'blue', 'green', 'violet'], desc: 'cloth colour' },
    torn: { def: false, values: [false, true], desc: 'tattered in ruin' }
  },
  n: 2, box: [148, 60], shade: [8, 16], foot: [30, 30], gallery: [{ color: 'blue' }, { color: 'crimson', torn: true }],
  place: 'Flanking a city gate, courtyard or watchtower. The pennant streams toward +x. Socket is at 0,0.',
  make: (L, o) => {
    const c = CLOTH[o.color] || CLOTH.crimson;
    // stone socket
    const sk = poly(ngon(8, 14, TAU / 16));
    dropShadow(L, sk, 7);
    Inked.body(L, sk, MIL.stone.warm[0], 188, { d: 1.5, ink: 1.8, drop: 0 });
    // streaming swallowtail pennant
    const flag = o.torn
      ? smooth([[6, -12], [28, -14], [48, -8], [40, -1], [54, 4], [32, 9], [14, 12], [6, 10]])
      : smooth([[6, -13], [36, -15], [74, -10], [108, -13], [88, 0], [108, 13], [74, 10], [36, 14], [6, 12]]);
    dropShadow(L, flag, 14);
    Inked.body(L, flag, c, 234, { d: 1.8, ink: 2, drop: 0, shine: 24 });
    // gold heraldic stripe along the pennant
    clipTo(L, flag, () => {
      ink(L, line([6, 0], [o.torn ? 48 : 90, 0]), 5, rgb(TONE.gold, .95), mat(238, 140));
      ink(L, line([26, -14], [26, 14]), 4, rgb(TONE.gold, .95), mat(238, 140));
    });
    ink(L, flag, 2);
    // pole & brass finial
    Inked.body(L, circle(0, 0, 5.5), MIL.oak[1], 246, { d: 1, ink: 1.6, drop: 4 });
    Inked.body(L, circle(0, 0, 3.2), TONE.gold, 252, { d: .6, ink: 1, drop: 0, shine: 220 });
  }
});

/* 11. Murder hole iron floor grate */
registerScenicProp('murderHole', {
  cat: 'military', name: 'Murder hole',
  desc: 'A heavy iron-grated floor aperture in a gatehouse upper storey, looking down onto the gate passage.',
  params: { stone: { def: 'grey', values: ['grey', 'warm', 'dark'], desc: 'curb stone' } },
  n: 1, box: [112, 64], foot: [96, 48], gallery: [{ stone: 'warm' }],
  place: 'In the upper gatehouse floor directly over the gate passage. Can be walked across.',
  make: (L, o) => {
    const st = MIL.stone[o.stone] || MIL.stone.grey;
    const curb = box(-48, -24, 96, 48, 3);
    Inked.body(L, curb, st[0], 188, { d: 1.6, ink: 2, drop: 0 });
    // dark drop beneath
    fill(L, box(-38, -15, 76, 30, 2), '#0b0810', mat(52));
    ink(L, box(-38, -15, 76, 30, 2), 1.8);
    // riveted iron grating bars
    for (let x = -30; x <= 30; x += 12) Inked.rod(L, line([x, -16], [x, 16]), 3.6, MIL.iron, 198, { shine: 175 });
    for (const y of [-6, 6]) Inked.rod(L, line([-39, y], [39, y]), 3.2, MIL.iron, 202, { shine: 175 });
    ink(L, box(-38, -15, 76, 30, 2), 1.6);
  }
});
