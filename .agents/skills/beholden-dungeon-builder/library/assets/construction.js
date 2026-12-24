(() => {
  const define = registerAssembly;
  const {oak, ashlar, timber, block, stud, oval, strap} = ConstructionBrush;
  const finish = ['limestone', 'blue-grey', 'sandstone'];

  define('architecture','masonryArch','Masonry arch',
    'A stone arch seen from above: a pier on either side and the backs of the voussoirs across the passage, highest at the keystone.',finish,
    [['body',[170,100],'static',(L,i) => {
      const tone=ashlar[i],edges=[-47,-36,-23,-8.5,8.5,23,36,47];
      dropShadow(L,box(-46,-19,92,38),14);
      fill(L,box(-47,-18,94,36),rgb(tone,.34),mat(150));ink(L,box(-47,-18,94,36),2.6);
      // the backs of the voussoirs: narrow and dark where the arch climbs off its piers, broad and lit at the crown
      for(let j=0;j<7;j++){
        const x=edges[j]+.3,w=edges[j+1]-edges[j]-.6,key=j===3,up=1-Math.abs(j-3)/3,d=key?21.5:18.5;
        stone(L,slab(x,-d,w,d*2,.35,1.2),x,-d,w,d*2,tone.map(c=>c*(.66+up*.36+(key?.08:0))),{top:176+up*66,ink:1.3,hatch:2});
        if(key) engrave(L,poly([[0,-6],[4,0],[0,6],[-4,0]]),1.2);
      }
      // piers: two dressed stones and a wider cap course, proud of the wall
      for(const s of [-1,1]) at(L,s*62,0,()=>{
        const p=box(-15,-25,30,50,6);dropShadow(L,p,10);
        block(L,-17,-27,34,26.5,tone,232);block(L,-17,.5,34,26.5,tone.map(v=>v*.95),228);
      });
    }]],'Centre on a 96-unit passage, over the wall line. It covers what is beneath it: put a gate or door in front of it, or use the arch as a visual overlay.');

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
    'A steep ladder seen from above: hooked over the edge at the top, its pinned rungs one below the other and sinking into shadow toward the foot.',
    ['hewn oak','weathered ash','dark larch'],
    [['body',[56,76],'static',(L,i)=>{
      const tone=oak[i],n=7,at0=k=>{const u=k/(n-1);return[-25+52*(u*(1.14-.14*u)),17.5-4.5*u,1.14-.62*u,214-96*u]};
      // lowest rung first, so that every higher one casts on the next
      for(let k=n-1;k>=0;k--){const [y,x,s,top]=at0(k),h=5.6-1.5*k/(n-1),p=slab(-x,y-h/2,x*2,h,.4,1.6);dropShadow(L,p,7);wood(L,p,-x,y-h/2,x*2,h,tone.map(v=>v*s*1.12),{top,ink:1.5,knots:0});ink(L,line([-x+4,y-h*.22],[x-4,y-h*.22]),.8,`rgba(255,230,190,${.5*(1-k/n)})`)}
      // rails: seen from the top end, narrowing as they go down
      for(const s of [-1,1]){const p=poly([[s*14,-33],[s*21.5,-33],[s*15.6,31],[s*11.2,31]]);dropShadow(L,p,8);wood(L,p,s>0?11:-22,-33,11,64,tone,{top:216,ink:1.8,knots:.3});
        const g=L.a.createLinearGradient(0,-33,0,31),m=L.m.createLinearGradient(0,-33,0,31);g.addColorStop(0,'rgba(12,6,12,0)');g.addColorStop(.35,'rgba(12,6,12,.08)');g.addColorStop(1,'rgba(12,6,12,.62)');m.addColorStop(0,'rgba(90,20,0,0)');m.addColorStop(1,'rgba(90,20,0,.8)');fill(L,p,g);L.m.fillStyle=m;L.m.fill(p);ink(L,p,1.8);
        for(let k=0;k<n;k++){const [y,x,v]=at0(k);stud(L,s*(x+.2-k*.05),y,1.7-.5*k/n,rgb([208,167,122],v))}
        // sawn head and the iron hook over the edge
        const e=box(s>0?13.6:-21.8,-36,8.2,6.4,1);fill(L,e,rgb([214,172,118],i===1?.9:1),mat(238,16));ink(L,line([s*15.6,-33],[s*19.8,-33]),.8,'#5a3820');ink(L,e,1.6);strap(L,line([s*10.6,-35],[s*10.6,-24],[s*14,-24]),2.6,[126,130,132],232)}
    }]],
    'At a hatch, dock edge, loft or shaft: the top of the artwork is the upper end, set against the edge it hangs from. One square. Climbing costs extra movement.');
})();

/* Market stall: striped scalloped canopy, timber counter and displayed wares */
PROPS.marketStall = (L, o = {}) => {
 const w = o.w || 168, h = o.h || 84, hw = w / 2, hh = h / 2;
 const palettes = { crimson: [[190, 58, 54], [240, 226, 196]], cobalt: [[62, 104, 172], [238, 230, 210]], emerald: [[70, 140, 84], [238, 230, 200]], ochre: [[206, 148, 48], [246, 234, 202]] };
 const [c1, c2] = palettes[o.canopy || 'crimson'] || palettes.crimson, goods = o.goods || 'mixed';
 // the counter juts out in front of the awning: two boards and a lip
 const cy = hh - 12, counter = box(-hw + 4, cy, w - 8, 31, 3);
 dropShadow(L, counter, 9);
 for (const [y, d] of [[cy, 15.5], [cy + 15.5, 15.5]]) wood(L, box(-hw + 4, y, w - 8, d - .4, 1.5), -hw + 4, y, w - 8, d, [146, 98, 58], { top: 180, ink: 1.6, knots: .3 });
 ink(L, counter, 2.4);
 const crate = (list, c) => { const q = box(-9, -9, 18, 18, 1.5); dropShadow(L, q, 4); wood(L, q, -9, -9, 18, 18, [170, 120, 70], { top: 198, knots: 0, ink: 1.6 }); const n = box(-7, -7, 14, 14, 1); fill(L, n, '#2e1b10', mat(160)); clipTo(L, n, () => { for (let i = 0; i < 9; i++) at(L, (i % 3 - 1) * 4.7 + rr(-.4, .4), ((i / 3 | 0) - 1) * 4.7 + rr(-.4, .4), () => list(c), R() * TAU) }); ink(L, n, 1.2) };
 const wares = {
  produce: [() => crate(c => Food.apple(L, 2.9, c), [206, 50, 44]), () => crate(c => Food.apple(L, 2.9, c), [156, 182, 60]), () => crate(() => Food.onion(L, 2.9)), () => at(L, 0, 0, () => Food.cabbage(L, 8.4)), () => crate(() => Food.potato(L, 2.7)), () => { for (const y of [-6, 0, 6]) at(L, 1, y, () => Food.carrot(L, 17, true, 2.5), rr(-.1, .1)) }, () => Food.pumpkin(L, 8.4), () => crate(() => Food.plum(L, 2.7))],
  bread: [() => { Food.linen(L, 17, 18); at(L, 0, 0, () => Food.boule(L, 7)) }, () => { for (const y of [-5, 4]) at(L, 0, y, () => Food.baton(L, 19, 7), rr(-.1, .1)) }, () => crate(() => Food.bun(L, 2.9)), () => Food.pie(L, 7.6), () => at(L, 0, 0, () => Food.boule(L, 8.6)), () => crate(() => Food.egg(L, 2.1))],
  fish: [() => { for (const y of [-5.4, 0, 5.4]) at(L, 0, y, () => Food.fish(L, 20), rr(-.06, .06)) }, () => at(L, 0, 0, () => Food.fish(L, 23, [196, 128, 108]), -.5), () => crate(() => Food.lemon(L, 2.6)), () => { for (const y of [-4, 4]) at(L, 0, y, () => Food.fish(L, 21, [172, 148, 118]), Math.PI + rr(-.08, .08)) }],
  butcher: [() => at(L, 0, 0, () => Food.ham(L, 22), -.4), () => at(L, 0, 0, () => Food.sausages(L, 3, 15)), () => { at(L, -3, -4, () => Food.steak(L, 13)); at(L, 3, 5, () => Food.steak(L, 13), .5) }, () => at(L, 0, 0, () => Food.fowl(L, 20), .2)],
  cloth: [[186, 60, 62], [70, 108, 168], [214, 164, 66], [94, 140, 84], [140, 84, 146]].map(c => () => { for (const x of [-4.4, 4.4]) { const q = box(x - 4, -9, 8, 18, 3.6), k = x < 0 ? c : c.map(v => v * .8 + 30); Inked.body(L, q, k, 196, { d: 1.2, shine: 12 }); ink(L, line([x + 1.4, -8], [x + 1.4, 8]), .8, rgb(k, .6)) } }),
  pottery: [[170, 96, 58], [92, 124, 142], [214, 196, 158], [122, 136, 90]].map(c => () => { at(L, -3.4, -2.6, () => Food.jug(L, 5.4, c, [40, 26, 22]), 2); at(L, 4.6, 4.4, () => Food.bowl(L, 4.4, 'empty', { color: c, spoon: false })) })
 };
 wares.mixed = [wares.produce[0], () => at(L, 0, 0, () => Food.cheese(L, 8.4)), wares.bread[4], wares.produce[3], wares.fish[0], wares.produce[1], wares.pottery[1], wares.produce[5], wares.bread[2]];
 const set = wares[goods] || wares.mixed, n = Math.max(3, Math.floor((w - 14) / 22)), first = R() * set.length | 0;
 for (let i = 0; i < n; i++) at(L, -hw + 7 + (w - 14) * (i + .5) / n, hh + 7.5, () => set[(first + i) % set.length](), rr(-.05, .05));
 // striped awning with a scalloped edge, sagging between its ribs
 const by = hh - 7, m = Math.max(6, Math.round(w / 21)), s = w / m, can = new Path2D();
 can.moveTo(-hw, -hh); can.lineTo(hw, -hh); can.lineTo(hw, by);
 for (let i = m; i > 0; i--) can.quadraticCurveTo(-hw + (i - .5) * s, by + 9, -hw + (i - 1) * s, by);
 can.closePath();
 dropShadow(L, can, 11);
 fill(L, can, rgb(c1), mat(214, 14));
 clipTo(L, can, () => {
  for (let i = 0; i < m; i++) {
   const x = -hw + i * s; if (i % 2) fill(L, box(x, -hh, s, h + 14), rgb(c2), null);
   ink(L, line([x, -hh], [x, by]), 1, '#2a101080', mat(200));
   const g = L.a.createLinearGradient(x, 0, x + s, 0); g.addColorStop(0, '#fff6dc2e'); g.addColorStop(.5, '#fff6dc00'); g.addColorStop(.5, '#1c081800'); g.addColorStop(1, '#1c08182e'); fill(L, box(x, -hh, s, h + 14), g);
  }
  // it slopes: the ridge at the back is lit, the valance in front hangs in shade
  fill(L, box(-hw, -hh, w, 9), '#fff6dc38', mat(228, 14)); ink(L, line([-hw, -hh + 9], [hw, -hh + 9]), 1, '#2a101068');
  fill(L, box(-hw, by - 6, w, 18), '#1c081838', mat(196, 14)); ink(L, line([-hw, by - 6], [hw, by - 6]), 1.2, '#2a101090');
 });
 ink(L, can, 2.4);
 for (const x of [-hw + 1, hw - 1]) for (const y of [-hh + 1, by - 5]) { const p = circle(x, y, 3.6); dropShadow(L, p, 4); fill(L, p, '#7c5230', mat(236, 20)); ink(L, p, 1.5); fill(L, circle(x - .9, y - .9, 1), '#e2b880') }
};
reusableProp('marketStall', { n: 3, box: o => [(o.w || 168) + 52, (o.h || 84) + 72], turn: 0, shade: [8, 12] });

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
