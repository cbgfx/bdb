/* Environment regression fixture: one floor with a house in a yard, one roofed upper floor, one enclosed floor with no
   sky, one underground. The author defines only boundaries, openings and lights, as any dungeon would. */
const GREY = '#8a8a86', greyGround = (L, x, y, w, h, c = GREY) => fill(L, box(x, y, w, h), c, mat(110));
const runWall = pts => occludeRun(pts);
const house = {
 id: 'house', name: 'House', floor: 'ground', area: [600, 300, 720, 480], shape: [[600, 300, 720, 480]], revealed: true,
 state: () => ({ front: false, inner: false, roof: false }),
 paint(L) {
  greyGround(L, 0, 0, 1920, 1080, '#5f8a45');
  greyGround(L, 558, 258, 804, 564);
  // west wall with a window (y 360-440) and the front door (y 600-660); north, east and south are unbroken
  runWall([[600, 600], [600, 440]]); runWall([[600, 360], [600, 300], [1320, 300], [1320, 400]]);
  runWall([[1320, 480], [1320, 780], [600, 780], [600, 660]]);
  // a partition at x=960 with a door (y 500-560)
  runWall([[960, 300], [960, 500]]); runWall([[960, 560], [960, 780]]);
 },
 sprites: { bush: () => spriteLayer(90, 90, L => place(L, 'bush', 0, 0, { r: 34 }), 5), roof: () => spriteLayer(804, 564, L => fill(L, box(-402, -282, 804, 564), '#7a4a3a', mat(200))) },
 doors: () => [{ a: [588, 600], b: [588, 660], open: anim.front || 0 }, { a: [948, 500], b: [948, 560], open: anim.inner || 0 }],
 enter() { Object.assign(anim, { front: +S.front, inner: +S.inner, roof: +S.roof }) },
 reset() { Object.assign(anim, { front: 0, inner: 0, roof: 0 }) },
 animating: () => ['front', 'inner', 'roof'].some(k => (anim[k] || 0) !== +S[k]),
 update() { for (const k of ['front', 'inner', 'roof']) anim[k] = +S[k] },
 draw() { put('bush', 240, 800); if (anim.roof) draw('roof', 558, 258, 804, 564, { sky: 1 }) },
 commands: { toggle(k) { S[k] = !S[k]; save() }, weather() { throw Error('a room took over the weather control') }, daynight() { throw Error('a room took over Day / Night') } },
 dmEnvironment: () => btn('toggle:roof', 'Roof')
};
const plainRoom = (id, floor, extra = {}) => ({ id, name: id, floor, area: [600, 300, 720, 480], shape: [[600, 300, 720, 480]], revealed: true, state: () => ({}), paint(L) { greyGround(L, 0, 0, 1920, 1080) }, ...extra });
Dungeon({
 id: 'environment-regression', title: 'Environment regression',
 floors: [
  { id: 'ground', name: 'Ground', level: 0, occlusion: true, fog: true, ambient: [.5, .5, .5],
   sky: { indoors: [[558, 258, 804, 564]], windows: [[[588, 360], [588, 440]], [[1332, 400], [1332, 480]]], cover: () => anim.roof || 0 } },
  { id: 'attic', name: 'Attic', level: 1, ambient: [.5, .5, .5], sky: { indoors: [[0, 0, 1920, 1080]] } },
  { id: 'vault', name: 'Vault', level: 0, ambient: [.5, .5, .5] },
  { id: 'cellar', name: 'Cellar', level: -1, ambient: [.5, .5, .5], sky: {} }
 ],
 rooms: [house, plainRoom('yard', 'ground', { area: [0, 0, 500, 1080], shape: [[0, 0, 500, 1080]], revealed: false, paint() {} }), plainRoom('attic', 'attic'), plainRoom('vault', 'vault'), plainRoom('cellar', 'cellar')]
});
