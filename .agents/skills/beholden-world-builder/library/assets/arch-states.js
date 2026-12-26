(() => {
  const define = registerAssembly;
  const {oak, ashlar, darkIron, timber, block, stud, strap, rope} = ConstructionBrush;
  const stoneFinish = ['limestone', 'blue-grey', 'sandstone'];
  const woodFinish = ['hewn oak', 'weathered ash', 'dark larch'];

  /* 1. Broken masonry: jagged breached wall section with exposed rubble core */
  define('architecture', 'brokenMasonry', 'Breached masonry wall',
    'A jagged breached 42-unit wall section with fractured shoulder stones, exposed mortar core, and scattered rubble.',
    stoneFinish,
    [['breach', [136, 72], 'static', (L, i) => {
      const st = ashlar[i];
      // dust and mortar spill apron
      const g = L.a.createRadialGradient(0, 0, 8, 0, 0, 62);
      g.addColorStop(0, '#968d7c66'); g.addColorStop(1, '#968d7c00');
      L.a.fillStyle = g; L.a.fillRect(-62, -32, 124, 64);
      // intact-to-jagged wall shoulders on left and right
      block(L, -62, -21, 28, 21, st, 224);
      block(L, -62, 0, 22, 21, st.map(c => c * .95), 220);
      block(L, 34, -21, 28, 21, st, 224);
      block(L, 40, 0, 22, 21, st.map(c => c * .95), 220);
      // jagged broken shoulder teeth protruding into the gap
      const toothL = poly([[-34, -19], [-20, -14], [-25, -2], [-18, 9], [-40, 18], [-40, -19]]);
      stone(L, toothL, -42, -20, 26, 40, st.map(c => c * .88), {top: 196, ink: 1.7, hatch: 2});
      const toothR = poly([[34, -19], [20, -10], [26, 2], [19, 14], [40, 18], [40, -19]]);
      stone(L, toothR, 18, -20, 24, 40, st.map(c => c * .88), {top: 196, ink: 1.7, hatch: 2});
      // tumbled masonry chunks & mortar crumbs across the breach
      const chunks = [[-14, -10, 14, 11, .35], [4, -14, 13, 10, -.42], [-6, 6, 16, 11, .18], [12, 8, 12, 10, -.25], [-24, 18, 11, 9, .5], [18, -22, 10, 8, -.3]];
      for (const [cx, cy, w, h, rot] of chunks) {
        at(L, cx, cy, () => stone(L, slab(-w / 2, -h / 2, w, h, 1.4, 2.5), -w / 2, -h / 2, w, h, st.map(c => c * rr(.84, 1.04)), {top: 174, ink: 1.4}), rot);
      }
    }]],
    'Overlays a 2-square wall gap to depict a battered or breached wall without replacing the whole map.');

  /* 2. Collapsed stonework: tumbled architectural rubble heap with split lintel */
  define('architecture', 'collapsedStonework', 'Collapsed stonework',
    'A tumbled architectural collapse heap with split lintel blocks, wedged ashlar stones, and a dust apron.',
    stoneFinish,
    [['heap', [144, 118], 'static', (L, i) => {
      const st = ashlar[i];
      const g = L.a.createRadialGradient(0, 0, 12, 0, 0, 68);
      g.addColorStop(0, '#8f867872'); g.addColorStop(.75, '#7c746630'); g.addColorStop(1, '#7c746600');
      L.a.fillStyle = g; L.a.fillRect(-68, -56, 136, 112);
      // lower rubble bed
      const base = [[-46, -24, 30, 22, .2], [12, -30, 32, 22, -.28], [-44, 12, 28, 22, -.15], [16, 10, 34, 24, .22], [-10, -34, 28, 20, .08], [-12, 18, 30, 22, -.12]];
      for (const [x, y, w, h, rot] of base) {
        at(L, x + w / 2, y + h / 2, () => stone(L, slab(-w / 2, -h / 2, w, h, 1.5, 3), -w / 2, -h / 2, w, h, st.map(c => c * rr(.84, .98)), {top: 184, ink: 1.6, hatch: 2}), rot);
      }
      // broken top lintel & wedged crown blocks
      at(L, -8, -4, () => {
        stone(L, slab(-30, -10, 60, 20, 1.6, 3), -30, -10, 60, 20, st.map(c => c * 1.06), {top: 220, ink: 1.9, hatch: 3});
        crack(L, 4, -9, 19, 1.3);
      }, -.24);
      at(L, 20, -2, () => stone(L, slab(-14, -12, 28, 24, 1.4, 3), -14, -12, 28, 24, st.map(c => c * 1.02), {top: 214, ink: 1.7, hatch: 2}), .38);
      // angular chips around perimeter
      for (let k = 0; k < 16; k++) {
        const a = rr(0, TAU), r = rr(36, 60);
        stone(L, poly(ngon(5, rr(3.5, 7), a)), Math.cos(a) * r - 8, Math.sin(a) * r - 8, 16, 16, st.map(c => c * .9), {top: 170, ink: 1.1});
      }
    }]],
    'Approx. 2×2 squares. Use as a lazy overlay for collapsed arches, ceilings, or ruined chambers.');

  /* 3. Splintered bridge: snapped timber stringers and dangling ropes over a broken span */
  define('architecture', 'splinteredBridge', 'Splintered bridge wreck',
    'Broken bridge ends with jagged splintered timber stringers, snapped planks, and frayed dangling ropes.',
    woodFinish,
    [['wreck', [196, 86], 'static', (L, i) => {
      const wd = oak[i];
      // left and right surviving deck stubs with jagged broken plank ends
      for (const s of [-1, 1]) {
        const startX = s < 0 ? -90 : 34;
        // snapped longitudinal stringers
        for (const y of [-24, 18]) timber(L, s < 0 ? -90 : 30, y, 56, 6, wd.map(c => c * .82), 174);
        // surviving planks near abutments
        for (let k = 0; k < 4; k++) {
          const x = startX + k * 12;
          const h = k === (s < 0 ? 3 : 0) ? 40 : 58;
          const yOff = k === (s < 0 ? 3 : 0) ? (s < 0 ? -24 : -16) : -29;
          at(L, x + 5.5, yOff + h / 2, () => timber(L, -5.5, -h / 2, 10.6, h, wd, 190), k === (s < 0 ? 3 : 0) ? s * .14 : 0);
        }
        // jagged splintered plank tongues jutting into the chasm
        const bx = s < 0 ? -42 : 34;
        for (const [py, len] of [[-22, 18], [-4, 12], [14, 22]]) {
          const tip = poly([[bx, py - 4], [bx + s * len, py - 1], [bx + s * (len * .7), py + 3], [bx, py + 4]]);
          fill(L, tip, rgb(wd, 1.06), mat(186, 22));
          ink(L, tip, 1.3);
        }
        // severed hemp guide ropes dangling into the chasm
        for (const y of [-30, 30]) {
          rope(L, [[s * 90, y], [s * 54, y + (y > 0 ? -2 : 2)], [s * 30, y + (y > 0 ? -9 : 9)], [s * 18, y + (y > 0 ? -15 : 15)]], 3.8);
        }
      }
    }]],
    '3 squares east–west. Matches bridgeSpan and collapsibleBridge abutments for destroyed scene states.');

  /* 4. Damaged flooring: shattered flagstones with sunken cracks and dark subfloor cavity */
  define('architecture', 'damagedFloor', 'Damaged stone flooring',
    'A 2×2-square patch of shattered flagstones with sunken cracks, tilted slabs, and an exposed subfloor cavity.',
    stoneFinish,
    [['patch', [128, 128], 'static', (L, i) => {
      const st = ashlar[i];
      // exposed dark subfloor pit / mortar trench
      const hole = poly([[-38, -24], [14, -36], [42, -10], [32, 34], [-18, 40], [-44, 12]]);
      fill(L, hole, '#110e16', mat(52));
      ink(L, hole, 2, '#2d2632', mat(90));
      // broken tilted flagstones framing the fracture
      const pieces = [
        [-48, -42, 38, 28, -.12, 168], [6, -48, 38, 26, .14, 170],
        [-52, 8, 34, 34, .16, 166], [14, 12, 36, 32, -.18, 168],
        [-18, -14, 24, 22, .25, 134]
      ];
      for (const [x, y, w, h, rot, top] of pieces) {
        at(L, x + w / 2, y + h / 2, () => {
          stone(L, slab(-w / 2, -h / 2, w, h, 1.4, 2.5), -w / 2, -h / 2, w, h, st.map(c => c * (top < 150 ? .76 : .96)), {top, ink: 1.6, hatch: 2});
        }, rot);
      }
      // radiating floor cracks
      crack(L, -26, -20, 36, -2.5);
      crack(L, 24, -18, 32, -.45);
      crack(L, 18, 22, 34, .85);
      crack(L, -22, 24, 30, 2.2);
    }]],
    '2×2 squares. Place on the terrain layer as an overlay for battle damage or structural decay.');

  /* 5. Exposed foundations: unearthed rough-coursed stone footings and packed earth trench */
  define('architecture', 'exposedFoundation', 'Exposed masonry foundation',
    'Unearthed rough-coursed foundation stones, mortar ridges, and packed earth trenches beneath a ruined wall.',
    stoneFinish,
    [['footing', [136, 58], 'static', (L, i) => {
      const st = ashlar[i];
      // packed earth trench border
      const trench = box(-64, -25, 128, 50, 6);
      fill(L, trench, '#4b3f33cc', mat(112));
      ink(L, trench, 1.4, '#2b221b88', mat(92));
      // rough-coursed unearthed fieldstone footings
      for (let x = -58; x < 54; x += 22) {
        const w = 20 + rr(-2, 3);
        stone(L, slab(x, -16 + rr(-2, 2), w, 15, 1.6, 3), x, -16, w, 15, st.map(c => c * rr(.74, .88)), {top: 158, ink: 1.5, hatch: 2});
        stone(L, slab(x + 3, 1 + rr(-2, 2), w - 2, 15, 1.6, 3), x + 3, 1, w - 2, 15, st.map(c => c * rr(.72, .86)), {top: 154, ink: 1.5, hatch: 2});
      }
      // pale dried mortar ridges along the broken top
      ink(L, line([-56, 0], [-18, -2], [22, 2], [56, -1]), 2.4, '#bfb59e77', mat(168));
    }]],
    '2 squares east–west. Shows the surviving base footing where a wall once stood.');

  /* 6. Repaired wall: freshly mortared masonry patch with timber shoring planks */
  define('architecture', 'repairedWall', 'Repaired masonry wall',
    'A reconstructed 42-unit wall section with fresh pale mortar, newly fitted infill blocks, and bolted timber bracing.',
    stoneFinish,
    [['patch', [128, 56], 'static', (L, i) => {
      const st = ashlar[i], wd = oak[i], ir = darkIron[i];
      // older dark flanking wall shoulders
      block(L, -60, -21, 24, 42, st.map(c => c * .86), 224);
      block(L, 36, -21, 24, 42, st.map(c => c * .86), 224);
      // fresh lighter mortar bed & newly mortared infill ashlar blocks
      fill(L, box(-37, -21, 74, 42, 1), '#cfc7b4', mat(198));
      block(L, -35, -20, 34, 19, st.map(c => c * 1.12), 232);
      block(L, 1, -20, 34, 19, st.map(c => c * 1.1), 232);
      block(L, -35, 1, 24, 19, st.map(c => c * 1.1), 230);
      block(L, -11, 1, 46, 19, st.map(c => c * 1.14), 232);
      // timber shoring / bracing planks bolted across the repaired seam
      for (const y of [-24, 18]) {
        timber(L, -46, y, 92, 6.5, wd.map(c => c * 1.1), 236);
        for (const x of [-40, 0, 40]) {
          strap(L, line([x, y - 1], [x, y + 7.5]), 2.6, ir, 240);
          stud(L, x, y + 3.2, 1.4);
        }
      }
    }]],
    '2 squares east–west, 42-unit wall thickness. Use for reconstructed or fortified scene states.');
})();
