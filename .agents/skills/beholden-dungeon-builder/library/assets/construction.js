(() => {
  const define = registerAssembly;
  const {oak, ashlar, timber, block, stud, oval, strap} = ConstructionBrush;
  const finish = ['limestone', 'blue-grey', 'sandstone'];

  define('architecture','masonryArch','Masonry arch',
    'Bevelled overhead voussoirs above stepped, two-course springers.',finish,
    [['body',[170,100],'static',(L,i) => {
      const tone = ashlar[i];
      for (const side of [-1,1]) at(L,side*61,13,() => {
        block(L,-17,-14,34,39,tone,198);
        block(L,-19,12,38,10,tone,208);
        block(L,-15,-22,30,12,tone,220);
      });
      for (let j=0;j<9;j++) {
        const a=Math.PI+j*Math.PI/9+.014,b=a+Math.PI/9-.028;
        const pt=(rx,ry,t)=>[Math.cos(t)*rx,13+Math.sin(t)*ry];
        const key=j===4;
        const points=[pt(key?76:72,key?54:47,a),pt(key?77:74,key?56:49,(a+b)/2),
          pt(key?76:72,key?54:47,b),pt(48,29,b),pt(48,30,(a+b)/2),pt(48,29,a)];
        stone(L,poly(points),-78,-45,156,61,tone.map(c=>c*(key?1.14:1)),
          {top:key?236:218,ink:1.8,hatch:3});
        if(key) engrave(L,poly([[0,-35],[4,-29],[0,-24],[-4,-29]]),1.2);
      }
    }]],'Centre on a 96-unit passage. Paint the overhead course as part of the map or as a visual overlay.');

  define('architecture','pillar','Dressed pillar',
    'Octagonal plinth with a fluted drum, available intact and broken.',['dressed','mossy','ruined'],
    [['body',[76,76],'static',(L,i) => {
      const tone=ashlar[i];
      for(const [r,h,ry] of [[32,176,31],[28,195,27],[23,212,23]]) {
        stone(L,poly(ngon(8,r,TAU/16,ry)),-r,-ry,r*2,ry*2,tone,{top:h,ink:1.8});
      }
      if(i===2) {
        const edge=[[4,-20],[14,-12],[22,2],[10,8],[4,21],[-13,13],[-20,-1],[-13,-16]];
        stone(L,poly(edge),-23,-23,46,46,tone,{top:217});
        clipTo(L,poly(edge),()=>{crack(L,12,-12,25,2);crack(L,-14,12,21,-.8);});
        block(L,14,17,10,9,tone,173);
      } else {
        for(let j=0;j<12;j++){
          const a=j*TAU/12;
          const p=(r)=>[Math.cos(a)*r,Math.sin(a)*r];
          engrave(L,line(p(15),p(22)),2.4);
        }
        stone(L,circle(0,0,15),-15,-15,30,30,tone,{top:232,ink:1.6});
        engrave(L,circle(0,0,10),1.2);
        if(i===1) for(let j=0;j<35;j++){
          const a=rr(.15,2.9),r=rr(22,29);
          fill(L,circle(Math.cos(a)*r,Math.sin(a)*r,rr(.5,2.4)),pick(['#697344','#444d31','#8b925b']),mat(174,8));
        }
      }
    }]],'One 5-ft square. The broken profile reads best alongside an intact sister pillar.');

  define('architecture','bridgeSpan','Trussed footbridge',
    'A three-square planked crossing with sills, raised rails and pin heads.',['hewn oak','weathered ash','dark larch'],
    [['deck',[192,82],'static',(L,i) => {
      const tone=oak[i];
      for(const y of [-28,22]) timber(L,-89,y,178,9,tone,168);
      for(let x=-88;x<85;x+=11){
        const y=-29+rr(-1.8,1.8);
        timber(L,x,y,10.7,58+rr(-2,2),tone,183);
        for(const yy of [-21,21]) stud(L,x+5,yy,1.2,'#7f8582');
      }
      for(const y of [-32,32]){
        timber(L,-89,y-3,178,6,tone.map(c=>c*1.13),218);
        for(const x of [-83,-28,28,83]){
          timber(L,x-4,y-4,8,8,tone,233);
          stud(L,x,y,1.4);
        }
        strap(L,line([-86,y+1],[-78,y+1]),2,[114,119,114],216);
      }
    }]],'Runs east–west. Set the nearest ground edge 84–89 units from centre.');

  define('architecture','drawWell','Masonry draw well',
    'A dark shaft ringed with dressed coping and a separate swivel beam.',finish,
    [['ring',[106,106],'static',(L,i) => {
      const tone=ashlar[i];
      fill(L,circle(0,0,36),'#101c25',mat(55,48));
      for(let j=0;j<9;j++){
        const x=rr(-22,22),y=rr(-18,19);
        ink(L,line([x-6,y],[x+7,y]),rr(.6,1.3),'#90b5ac38',mat(66,92));
      }
      for(let j=0;j<13;j++){
        const a=j*TAU/13+.018,b=a+TAU/13-.036;
        const p=new Path2D();
        p.arc(0,0,45+rr(-1,1),a,b);p.arc(0,0,30,b,a,true);p.closePath();
        stone(L,p,-47,-47,94,94,tone,{top:217,ink:1.7,hatch:1});
      }
      timber(L,-7,-47,14,14,oak[i],235);
    }],['beam',[22,56],'rotate',(L,i) => {
      timber(L,-5,-25,10,48,oak[i],232);
      strap(L,oval(0,17,5,6),2.1,[126,127,120],220);
      stud(L,0,-20,3);
    },[0,-21],[0,-20]]],
    'The beam rotates around its north bolt. The water is an unanimated recessed surface.');
  define('architecture','rungLadder','Pinned rung ladder',
    'A compact ladder with uneven rung spacing, tenon ends and reinforced rail feet.',
    ['hewn oak','weathered ash','dark larch'],
    [['body',[56,130],'static',(L,i)=>{
      const tone=oak[i];
      for(let y=-47;y<=48;y+=15){
        at(L,0,y+rr(-.8,.8),()=>{
          timber(L,-19,-2.5,38,5.5,tone.map(c=>c*1.08),192);
          ink(L,line([-13,-1.5],[-5,-1.9],[4,-1.1],[14,-1.4]),.75,'#e9c8998e');
        },rr(-.025,.025));
      }
      for(const x of [-16,16]){
        timber(L,x-3,-58,6,116,tone,211);
        for(let y=-47;y<=48;y+=15) stud(L,x,y,1.4,'#d0a77a');
        for(const y of [-54,53]) strap(L,line([x-2,y],[x+2,y]),2.2,[114,119,114],215);
      }
    }]],
    'Along the north–south axis. Place over a hatch, dock edge, or climbing access.');
})();

/* Market stall: striped scalloped canopy, timber counter and displayed wares */
PROPS.marketStall = (L, o = {}) => {
 const w = o.w || 168, h = o.h || 84, hw = w / 2, hh = h / 2;
 const palettes = {
  crimson: [[176, 56, 56], [238, 224, 198]],
  cobalt: [[58, 96, 168], [236, 228, 212]],
  emerald: [[66, 134, 82], [234, 226, 198]],
  ochre: [[196, 144, 52], [244, 232, 202]]
 };
 const [c1, c2] = palettes[o.canopy || 'crimson'] || palettes.crimson;
 const counter = box(-hw + 4, hh - 4, w - 8, 16, 3);
 dropShadow(L, counter, 8);
 wood(L, counter, -hw + 4, hh - 4, w - 8, 16, [124, 86, 54], { top: 180, ink: 2.2 });
 for (let i = 0; i < Math.floor(w / 22); i++) {
  const gx = -hw + 14 + i * 22, pk = R();
  if (pk < .33) {
   fill(L, circle(gx, hh + 4, 7), rgb(pick([[200, 70, 60], [220, 170, 60], [110, 170, 80]])), mat(200, 60));
   ink(L, circle(gx, hh + 4, 7), 1.4);
  } else if (pk < .66) {
   const q = box(gx - 7, hh - 2, 14, 12, 2);
   fill(L, q, rgb(pick([[90, 120, 170], [160, 110, 170], [200, 180, 140]])), mat(200, 40));
   ink(L, q, 1.4);
  } else {
   const q = box(gx - 5, hh - 3, 10, 14, 4);
   fill(L, q, rgb([150, 200, 220], 1), mat(220, 200, 40));
   ink(L, q, 1.3);
  }
 }
 const can = new Path2D();
 can.moveTo(-hw, -hh); can.lineTo(hw, -hh); can.lineTo(hw, hh - 6);
 for (let i = 0; i < 8; i++) {
  const xa = hw - i * w / 8, xb = hw - (i + 1) * w / 8;
  can.quadraticCurveTo((xa + xb) / 2, hh + 6, xb, hh - 6);
 }
 can.closePath();
 dropShadow(L, can, 10);
 fill(L, can, rgb(c1), mat(205, 30));
 clipTo(L, can, () => {
  for (let i = 0; i < w / 16; i++) if (i % 2) fill(L, box(-hw + i * 16, -hh, 16, h + 10), rgb(c2), mat(205, 30));
  fill(L, box(-hw, -hh, w, h / 2), '#ffffff1c', mat(214, 30));
  for (let i = 0; i < 90; i++) ink(L, line([rr(-hw, hw), rr(-hh, hh)], [rr(-hw, hw), rr(-hh, hh)]), .35, R() < .5 ? '#0003' : '#fff2');
 });
 ink(L, line([-hw, 0], [hw, 0]), 1.4, '#0004', mat(220));
 ink(L, can, 2.4);
 for (const [px, py] of [[-hw, -hh], [hw, -hh]]) {
  fill(L, circle(px, py, 4), '#4a321c', mat(230));
  ink(L, circle(px, py, 4), 1.4);
 }
};
reusableProp('marketStall', { n: 4, box: [220, 148], turn: TAU, shade: [8, 12] });

/* Hipped slate or tile roof seen from above, with four lit slopes, ridge tiles and optional chimney */
PROPS.hippedRoof = (L, o = {}) => {
 const w = o.w || 220, h = o.h || 150;
 const tones = { slate: [96, 104, 128], terracotta: [148, 84, 66], sage: [86, 118, 104], plum: [112, 92, 136] };
 const c = tones[o.tone || 'slate'] || tones.slate;
 const hor = w >= h, ov = 8, X = -w / 2 - ov, Y = -h / 2 - ov, Wd = w + 2 * ov, Hd = h + 2 * ov, inset = Math.min(Wd, Hd) / 2;
 dropShadow(L, box(X, Y, Wd, Hd, 4), 14);
 const r0 = hor ? [X + inset, 0] : [0, Y + inset], r1 = hor ? [X + Wd - inset, 0] : [0, Y + Hd - inset];
 const NW = [X, Y], NE = [X + Wd, Y], SE = [X + Wd, Y + Hd], SW = [X, Y + Hd];
 const faces = hor
  ? [[[NW, NE, r1, r0], 1.16, 236, 0], [[SW, SE, r1, r0], .66, 196, 0], [[NW, r0, SW], 1.02, 222, 1], [[NE, r1, SE], .8, 206, 1]]
  : [[[NW, SW, r1, r0], 1.1, 232, 1], [[NE, SE, r1, r0], .7, 198, 1], [[NW, r0, NE], 1.18, 238, 0], [[SW, r1, SE], .66, 196, 0]];
 for (const [pts, k, top, vert] of faces) {
  const p = poly(pts);
  fill(L, p, rgb(c, k), mat(top, 50));
  clipTo(L, p, () => {
   const step = 11;
   if (!vert) {
    for (let yy = Y + step / 2; yy < Y + Hd; yy += step) {
     ink(L, line([X, yy], [X + Wd, yy]), 1.3, rgb(c, k * .58), mat(top - 14));
     for (let xx = X + rr(0, 14); xx < X + Wd; xx += rr(12, 19)) ink(L, line([xx, yy - step], [xx, yy]), 1, rgb(c, k * .62), mat(top - 10));
    }
   } else {
    for (let xx = X + step / 2; xx < X + Wd; xx += step) {
     ink(L, line([xx, Y], [xx, Y + Hd]), 1.3, rgb(c, k * .58), mat(top - 14));
     for (let yy = Y + rr(0, 14); yy < Y + Hd; yy += rr(12, 19)) ink(L, line([xx - step, yy], [xx, yy]), 1, rgb(c, k * .62), mat(top - 10));
    }
   }
   for (let i = 0; i < Wd * Hd / 700; i++) fill(L, box(X + R() * Wd, Y + R() * Hd, rr(5, 11), rr(3, 5), 1), R() < .5 ? rgb(c, k * 1.14) : rgb(c, k * .8), mat(top));
  });
 }
 for (const q of [[NW, r0], [SW, r0], [NE, r1], [SE, r1], [r0, r1]]) {
  ink(L, line(...q), 5, INK, mat(246));
  ink(L, line(...q), 2.4, rgb(c, 1.45), mat(252, 80));
 }
 ink(L, box(X, Y, Wd, Hd, 2), 3.2);
 if (o.chimney !== false) {
  const cx = -w / 2 + w * .72, cy = -h / 2 + h * .3, q = [cx - 11, cy - 11, 22, 22];
  dropShadow(L, box(...q), 6);
  stone(L, slab(...q, .8, 3), ...q, [132, 118, 120], { top: 252, ink: 2.2 });
  fill(L, box(cx - 6, cy - 6, 12, 12), '#0b080c', mat(120));
  fill(L, box(cx - 11, cy - 11, 22, 4), '#ffffff30');
 }
};
reusableProp('hippedRoof', { n: 3, box: [290, 220], turn: TAU / 4, shade: [12, 18] });

/* Conical turret roof seen from above: radial tiled wedges and brass finial */
PROPS.conicalRoof = (L, o = {}) => {
 const r = o.r || 72;
 const tones = { plum: [118, 96, 150], slate: [96, 104, 128], terracotta: [148, 84, 66], sage: [86, 118, 104] };
 const c = tones[o.tone || 'plum'] || tones.plum;
 dropShadow(L, circle(0, 0, r), 14);
 const n = 24;
 for (let i = 0; i < n; i++) {
  const a = i / n * TAU, b = (i + 1) / n * TAU, k = .75 + .45 * Math.cos((a + b) / 2 + TAU * .375);
  const p = poly([[0, 0], [Math.cos(a) * r, Math.sin(a) * r], [Math.cos(b) * r, Math.sin(b) * r]]);
  fill(L, p, rgb(c, k), mat(200 + 40 * (k - .75), 60));
  ink(L, line([0, 0], [Math.cos(a) * r, Math.sin(a) * r]), 1, rgb(c, .5), mat(200));
 }
 for (let k = 1; k < 5; k++) ink(L, circle(0, 0, r * k / 5), 1.2, rgb(c, .55), mat(210));
 ink(L, circle(0, 0, r), 3);
 fill(L, circle(0, 0, 7), '#e0ad62', mat(250, 220));
 ink(L, circle(0, 0, 7), 1.8);
};
reusableProp('conicalRoof', { n: 3, box: [190, 190], turn: 0, shade: [12, 18] });
