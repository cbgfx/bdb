const ConstructionBrush = (() => {
  const oak = [[144, 97, 58], [111, 102, 90], [99, 65, 51]];
  const ashlar = [[152, 141, 120], [117, 132, 135], [135, 116, 104]];
  const darkIron = [[111, 121, 127], [124, 103, 82], [94, 117, 107]];
  const fabric = [[142, 120, 77], [105, 123, 112], [139, 83, 69]];
  function timber(L, x, y, w, h, tone, top = 182) {
    wood(L, slab(x, y, w, h, .55, 2), x, y, w, h, tone, {top, ink: 1.6, knots: .55});
  }
  function block(L, x, y, w, h, tone, top = 202) {
    stone(L, slab(x, y, w, h, 1.1, 3), x, y, w, h, tone, {top, ink: 1.7});
  }
  function stud(L, x, y, r = 2, tone = '#bfa982') {
    const p = circle(x, y, r);
    fill(L, p, tone, mat(219, 170));
    ink(L, p, .85, '#30232a', mat(180, 65));
    ink(L, line([x-r*.55,y-r*.45],[x,y-r*.7]), .65, '#fff1c5a0');
  }
  function oval(x, y, rx, ry, angle = 0) {
    const p = new Path2D();
    p.ellipse(x, y, rx, ry, angle, 0, TAU);
    return p;
  }
  function strap(L, p, w, tone, h = 200) {
    metal(L, p, w, h, tone, '#e7e1cd85');
  }
  function seam(L, points, tone = '#f5dba988') {
    ink(L, line(...points), 2.6, '#342428', mat(126));
    ink(L, line(...points.map(([x, y]) => [x, y - .85])), .7, tone);
  }
  function rope(L, pts, width = 4, hue = '#ad9368') {
    const p = line(...pts);
    ink(L, p, width + 1.6, '#261922', mat(140));
    ink(L, p, width, hue, mat(174, 17));
    ink(L, line(...pts.map(([x,y]) => [x,y-.7])), width * .27, '#ead6a27d');
    for (let i = 1; i < pts.length; i++) {
      const [x,y] = pts[i], [a,b] = pts[i-1];
      const len = Math.hypot(x-a,y-b);
      for (let t = 2; t < len; t += 4) {
        const cx = a+(x-a)*t/len, cy = b+(y-b)*t/len;
        const dx = (x-a)*.8/len-(y-b)*width*.4/len;
        const dy = (y-b)*.8/len+(x-a)*width*.4/len;
        ink(L,line([cx-dx,cy-dy],[cx+dx,cy+dy]),.65,'#46302f9c');
      }
    }
  }
  return {oak, ashlar, darkIron, fabric, timber, block, stud, oval, strap, seam, rope};
})();
