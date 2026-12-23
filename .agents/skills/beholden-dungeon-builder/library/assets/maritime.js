(() => {
  const define = registerAssembly;
  const {oak, darkIron, timber, oval, stud, strap, rope}=ConstructionBrush;
  const finish=['tarred pine','silvered timber','greenheart'];

  define('maritime','pierDeck','Pile pier deck',
    'Two-square dock module with outboard pilings, raised wales and staggered deck seams.',finish,
    [['span',[128,120],'static',(L,i) => {
      const tone=oak[[2,1,0][i]];
      for(const y of [-41,34]) timber(L,-60,y,120,8,tone,159);
      for(const y of [-41,41]) for(const x of [-48,48]){
        timber(L,x-7,y-8,14,16,tone,180);
      }
      for(let y=-37;y<34;y+=9){
        const cut=pick([-32,-9,22,39]);
        timber(L,-59,y,cut+58,8.8,tone,177);
        timber(L,cut,y,59-cut,8.8,tone,177);
        for(const x of [-55,55,cut-3,cut+3]) stud(L,x,y+4.3,1.1,'#9b9e93');
      }
      for(const y of [-39,36]){
        timber(L,-59,y,118,4.2,tone,195);
        for(const x of [-48,48]) stud(L,x,y+2,1.6);
      }
      if(i===1) for(let j=0;j<22;j++){
        const x=rr(-55,50),y=pick([-38,37])+rr(-1,1);
        ink(L,line([x,y],[x+rr(1,5),y]),.8,'#a4bd9c8c',mat(193,15));
      }
    }]],'Runs east–west. Repeat on 120-unit centres. Leaves room for independent cleats and bollards.');

  define('maritime','mooringBitts','Mooring bitts',
    'Twin timber heads in strapped feet, fitted for hemp lines.',finish,
    [['body',[77,50],'static',(L,i) => {
      const tone=oak[[2,1,0][i]];
      timber(L,-33,-13,66,26,tone,165);
      for(const x of [-20,20]){
        timber(L,x-8,-14,16,28,tone,211);
        strap(L,line([x-7,6],[x+7,6]),3,darkIron[i],222);
        wood(L,oval(x,-6,7.6,8.3),x-8,-15,16,18,tone,{top:227,ink:1.5,knots:0});
        for(const r of [2.9,5.4]) ink(L,oval(x,-6,r,r*.9),.7,'#453129ad',mat(216,20));
        stud(L,x,8,1.8);
      }
    }]],'Set along the near edge of a pier and combine with a separate line.');

  define('maritime','hempCoil','Hemp coil',
    'Laid rope with an irregular spiral, crossed lead and a frayed end.',
    ['light hemp','tarred line','salt-bleached'],
    [['coil',[84,66],'static',(L,i) => {
      const tone=['#b49b69','#796854','#c6bea1'][i];
      const pts=[];
      for(let j=0;j<=119;j++){
        const a=j*.196,r=rr(-.27,.27)+4.5+j*.204;
        pts.push([Math.cos(a)*r,Math.sin(a)*r*.68]);
      }
      rope(L,pts,3.65,tone);
      const end=pts.at(-1);
      rope(L,[end,[end[0]+1,end[1]-7],[20,1],[32,8],[34,14]],3.4,tone);
      for(let j=0;j<5;j++) ink(L,line([33,13],[32+j,18+rr(-1,2)]),.66,tone,mat(155,12));
    }]],'A loose coil under one square. Rotate its tail toward a cleat or bitt.');

  define('maritime','shipHelm','Ship helm',
    'A chamfered timber stand and a detachable wheel with turned spokes.',finish,
    [['stand',[60,64],'static',(L,i) => {
      const tone=oak[[2,1,0][i]];
      timber(L,-24,-23,48,46,tone,172);
      timber(L,-16,-17,32,34,tone,197);
      for(const x of [-19,19]) for(const y of [-18,18]) stud(L,x,y,2);
    }],['wheel',[92,92],'rotate',(L,i) => {
      const tone=oak[[2,1,0][i]];
      for(let j=0;j<8;j++) at(L,0,0,()=>{
        timber(L,-2.5,-39,5,32,tone,220);
        timber(L,-3.2,-40,6.4,10,tone,228);
        stud(L,0,-30,1.5);
      },j*TAU/8);
      ink(L,circle(0,0,29),8,'#21151c',mat(173));
      ink(L,circle(0,0,29),5.7,rgb(tone,1.24),mat(219,45));
      ink(L,circle(0,0,31),.95,'#e5c197aa',mat(225,50));
      strap(L,circle(0,0,6),3,darkIron[i],237);
      stud(L,0,0,3.8);
    }]],'Wheel rotates around the exact centre of the stand.');

  define('maritime','stockAnchor','Stock anchor',
    'Forged shank and flukes with a pinned timber stock and loose shackle.',
    ['black iron','rust flecked','salt worn'],
    [['body',[92,104],'static',(L,i) => {
      const tone=darkIron[i];
      strap(L,oval(0,-37,7,7),3,tone,215);
      strap(L,line([0,-31],[0,27]),6.2,tone,198);
      timber(L,-25,-25,50,8,oak[i],199);
      for(const x of [-20,20]){
        strap(L,line([x,-25],[x,-17]),1.8,tone,207);
        stud(L,x,-20,1.4);
      }
      const crown=new Path2D();crown.moveTo(-28,13);crown.quadraticCurveTo(-19,36,0,29);crown.quadraticCurveTo(19,36,28,13);
      strap(L,crown,5.5,tone,199);
      for(const s of [-1,1]) {
        const p=poly([[32*s,7],[20*s,14],[28*s,24],[34*s,20]]);
        stone(L,p,20*s-14,7,34,19,tone,{top:207,ink:1.4,shine:156});
      }
    }]],'Store flat on the deck or orient the shackle end toward a hawsehole.');
  define('maritime','fishingNet','Weighted fishing net',
    'Hand-tied mesh with cork floats and small stone sinkers.',
    ['fresh hemp','tarred mesh','repaired mesh'],
    [['net',[133,88],'static',(L,i)=>{
      const hue=['#a99469','#837564','#b9ab87'][i];
      const rows=Array.from({length:8},(_,y)=>Array.from({length:13},(_,x)=>{
        const u=x/12,v=y/7;
        return [-54+x*9+Math.sin(v*3.1+u*5.2)*5+rr(-1.1,1.1),
          (v-.5)*(43+u*19)+Math.sin(u*4.6)*7+rr(-1,1)];
      }));
      for(let y=0;y<7;y++) for(let x=0;x<13;x++){
        for(const next of [x-1,x+1]){
          if(next<0||next>12) continue;
          const p=line(rows[y][x],rows[y+1][next]);
          const patch=i===2&&x>=6&&x<=9&&y>=3&&y<=5;
          ink(L,p,1.65,'#30232b',mat(145));
          ink(L,p,.86,patch?'#d1a26d':hue,mat(169,11));
        }
        if(x%2===y%2) fill(L,circle(...rows[y][x],.85),hue,mat(176,12));
      }
      rope(L,rows[0],2.6,hue);
      rope(L,rows[7],2,hue);
      for(let x=0;x<13;x+=3){
        const [cx,cy]=rows[0][x];
        timber(L,cx-3,cy-2.4,6,4.8,[159,107,65],191);
        ink(L,line([cx,cy-2],[cx,cy+2]),.8,'#59442e',mat(166));
      }
      for(let x=1;x<13;x+=3){
        const [cx,cy]=rows[7][x];
        fill(L,oval(cx,cy+1,2.4,2,.25),'#99928b',mat(181,38));
        ink(L,oval(cx,cy+1,2.4,2,.25),.9,'#332932',mat(164));
      }
    }]],
    'Drape across planks or spread beside a mooring. Transparent mesh leaves the ground visible.');
})();

PROPS.raft=L=>{const w=150,h=96,b=box(-w/2,-h/2,w,h,6);dropShadow(L,b,16);
 for(let i=0;i<6;i++){const q=[-w/2,-h/2+i*h/6,w,h/6-1.2];wood(L,slab(...q,.8,3),...q,pick(TONE.wood),{top:192,knots:1})}
 for(const x of[-w*.36,0,w*.36]){fill(L,box(x-5,-h/2-4,10,h+8,3),'#6b5238',mat(200));for(let k=-2;k<=2;k++)ink(L,line([x-6,k*h/5],[x+6,k*h/5+3]),1.4,'#c8b088',mat(205))}
 const pole=line([-w/2-10,h/2+16],[w/2+40,h/2+4]);dropShadow(L,pole,8);L.a.lineCap='round';ink(L,pole,7,'#4a3a2c',mat(196));ink(L,pole,4.5,'#8a6c4c',mat(204))};
reusableProp("raft",{n:3,box:[230,150]});

PROPS.brokenRowboat=L=>{const hull=smooth([[-86,0],[-70,-24],[-10,-34],[60,-26],[92,0],[60,26],[-10,34],[-70,24]]);
 dropShadow(L,hull,18);wood(L,hull,-92,-34,184,68,[110,84,62],{top:196,ink:3,knots:2});
 const inner=smooth([[-72,0],[-58,-16],[-6,-24],[52,-18],[76,0],[52,18],[-6,24],[-58,16]]);fill(L,inner,'#3a2a20',mat(150));
 clipTo(L,inner,()=>{fill(L,smooth([[-20,-4],[20,-20],[60,-10],[70,8],[30,22],[-10,18]]),'rgba(30,90,100,.75)',mat(60,220));for(let i=-50;i<60;i+=26)ink(L,line([i,-24],[i+2,24]),4,'#5a4430',mat(170))});
 fill(L,smooth([[8,-34],[24,-38],[34,-30],[28,-22],[14,-24]]),'#120c08',mat(40));for(const[a,b]of[[[10,-30],[0,-46]],[[26,-32],[34,-48]],[[30,-26],[46,-40]]])ink(L,line(a,b),3,'#6e5440',mat(190));
 const oar=line([-40,46],[70,58]);L.a.lineCap='round';ink(L,oar,5,'#5a4632',mat(190));fill(L,box(56,50,30,14,6),'#6e5640',mat(192))};
reusableProp("brokenRowboat",{n:3,box:[220,130]});

/* True-scale D&D seaworthy / astral sailing vessel (1200 x 300 u = 100 x 25 ft = 20 x 5 squares at scale 1;
   use scale 0.6 for a 60 x 15-20 ft cutter/keelboat). Broad planked waist deck, raised aft quarterdeck &
   captain's cabin with skylight & stairs, helm wheel, twin cargo hatches, forecastle with capstan, three
   stepped masts with furled or spread sails, rigging, and luminous bow star-lantern. */
PROPS.astralVessel = (L, o = {}) => {
 const hulls = { oak: [110, 76, 50], darkwood: [76, 54, 42], cedar: [124, 78, 56] };
 const decks = { oak: [152, 118, 82], darkwood: [128, 96, 68], cedar: [158, 114, 78] };
 const sails = { silver: [232, 234, 246], cream: [238, 228, 206], dusk: [190, 188, 218] };
 const c = hulls[o.hull || 'oak'] || hulls.oak;
 const dc = decks[o.hull || 'oak'] || decks.oak;
 const sail = sails[o.sail || 'silver'] || sails.silver;
 const spread = o.sails === 'spread';

 // 1. Heavy 100-ft timber hull contour (bow east +x, stern west -x; 1200 u long x 300 u beam)
 const hull = smooth([
  [-584, -22], [-560, -112], [-360, -146], [120, -150], [340, -118],
  [512, -62], [600, 0],
  [512, 62], [340, 118], [120, 150], [-360, 146], [-560, 112], [-584, 22]
 ]);
 dropShadow(L, hull, 30);
 wood(L, hull, -592, -154, 1204, 308, c, { top: 196, ink: 4.0, knots: 2 });

 // 2. Recessed playable planked main deck (4+ full 5-ft squares wide across the waist!)
 const deck = smooth([
  [-552, -16], [-530, -96], [-340, -126], [114, -128], [322, -98],
  [478, -46], [552, 0],
  [478, 46], [322, 98], [114, 128], [-340, 126], [-530, 96], [-552, 16]
 ]);
 fill(L, deck, rgb(dc), mat(184, 26));
 clipTo(L, deck, () => {
  for (let y = -128; y < 132; y += 14) ink(L, line([-564, y], [564, y]), 1.4, '#3a2414a4', mat(178));
  for (let i = 0; i < 160; i++) {
   const y = -126 + (R() * 18 | 0) * 14, x = rr(-540, 510);
   ink(L, line([x, y], [x, y + 14]), 1.1, '#3a241492', mat(178));
  }
 });
 ink(L, deck, 3.0, INK, mat(186));

 // Gunwale timber ribs & cleats along port and starboard rails
 for (let x = -480; x <= 360; x += 68) {
  const halfW = x < 120 ? 136 : (x < 300 ? 120 : 94);
  fill(L, box(x - 7, -halfW, 14, 11, 2), '#4e3420', mat(204));
  fill(L, box(x - 7, halfW - 11, 14, 11, 2), '#4e3420', mat(204));
 }
 iron(L, hull, 3.8, 214);

 // 3. Raised aft quarterdeck & captain's cabin (stern: x -540..-330, ~18 x 18 ft)
 const cabin = slab(-536, -98, 206, 196, 1.4, 8);
 dropShadow(L, cabin, 14);
 wood(L, cabin, -536, -98, 206, 196, [96, 66, 46], { top: 218, ink: 3.0, knots: 1 });
 // Cabin skylight grate & brass trim
 const sky = box(-478, -44, 84, 88, 5);
 fill(L, sky, '#243448', mat(222, 140, 35));
 ink(L, sky, 2.8, '#c49a56', mat(224, 95));
 for (let gy = -28; gy <= 28; gy += 18) ink(L, line([-476, gy], [-396, gy]), 2.0, '#c49a56', mat(224));
 ink(L, line([-436, -42], [-436, 42]), 2.0, '#c49a56', mat(224));
 // Twin companionway steps descending from aft quarterdeck to main waist
 for (const sy of [-76, 44]) {
  for (let s = 0; s < 4; s++) {
   wood(L, box(-330 + s * 10, sy, 9.5, 32, 1.5), -330 + s * 10, sy, 9.5, 32, dc, { top: 208 - s * 6, ink: 1.5 });
  }
 }

 // 4. Ship's helm wheel & binnacle stand forward of quarterdeck (x = -268, y = 0)
 fill(L, box(-284, -18, 32, 36, 4), '#5a3c24', mat(206));
 ink(L, box(-284, -18, 32, 36, 4), 2.2, INK, mat(206));
 metal(L, circle(-268, 0, 22), 4.2, 218, TONE.bronze);
 for (let a = 0; a < 8; a++) {
  const ang = a * TAU / 8;
  ink(L, line([-268, 0], [-268 + Math.cos(ang) * 28, Math.sin(ang) * 28]), 2.4, '#4a301a', mat(218));
 }

 // 5. Twin midships cargo hold hatches (aft-mid & fore-mid)
 for (const [hx0, hw, hh] of [[-120, 118, 96], [96, 126, 96]]) {
  const hatch = box(hx0, -hh / 2, hw, hh, 5);
  dropShadow(L, hatch, 9);
  wood(L, hatch, hx0, -hh / 2, hw, hh, [118, 86, 56], { top: 196, ink: 2.6, knots: 1 });
  for (let gx = hx0 + 18; gx < hx0 + hw - 10; gx += 20) ink(L, line([gx, -hh / 2 + 5], [gx, hh / 2 - 5]), 2.2, '#2d1c12', mat(192));
  metal(L, line([hx0 + 5, -hh / 2 + 18], [hx0 + hw - 5, -hh / 2 + 18]), 3.2, 202, TONE.iron);
  metal(L, line([hx0 + 5, hh / 2 - 18], [hx0 + hw - 5, hh / 2 - 18]), 3.2, 202, TONE.iron);
 }

 // 6. Forecastle deck & capstan winch (x: 356..544)
 const fore = smooth([[356, -88], [478, -44], [546, 0], [478, 44], [356, 88]]);
 dropShadow(L, fore, 10);
 wood(L, fore, 356, -88, 190, 176, [132, 98, 66], { top: 208, ink: 2.6, knots: 1 });
 fill(L, circle(432, 0, 18), '#5e422a', mat(214));
 ink(L, circle(432, 0, 18), 2.6, INK, mat(214));
 metal(L, circle(432, 0, 9), 3.0, 218, TONE.bronze);

 // 7. Ornate brass bowsprit & luminous astral star-lantern at the prow
 metal(L, line([546, 0], [652, 0]), 10, 210, TONE.bronze);
 fill(L, circle(608, 0, 13), rgb([196, 240, 255]), mat(244, 255, 255));
 ink(L, circle(608, 0, 13), 2.4, INK, mat(244));

 // 8. Three stepped masts (mizzen, main, fore) with yardarms & furled (default) or spread sails
 for (const [mx, yardH] of [[-188, 152], [36, 184], [282, 158]]) {
  const spar = line([mx, -yardH], [mx, yardH]);
  dropShadow(L, spar, 14);
  ink(L, spar, 9.5, INK, mat(236));
  ink(L, spar, 6.2, '#6a482a', mat(240));
  if (spread) {
   const s = smooth([[mx - 28, -yardH + 8], [mx + 18, -yardH * .62], [mx + 28, 0], [mx + 18, yardH * .62], [mx - 28, yardH - 8], [mx - 6, yardH * .6], [mx + 2, 0], [mx - 6, -yardH * .6]]);
   dropShadow(L, s, 16);
   fill(L, s, rgb(sail), mat(232, 90));
   clipTo(L, s, () => {
    for (let k = -yardH; k < yardH; k += 22) ink(L, line([mx - 34, k], [mx + 34, k + 6]), 1.2, '#8a8aa070', mat(226));
   });
   ink(L, s, 2.6, INK, mat(232));
  } else {
   const furl = box(mx - 12, -yardH + 12, 24, (yardH - 12) * 2, 11);
   dropShadow(L, furl, 12);
   fill(L, furl, rgb(sail), mat(236, 70));
   ink(L, furl, 2.4, INK, mat(236));
   for (let fy = -yardH + 32; fy <= yardH - 32; fy += 32) {
    ink(L, line([mx - 12, fy], [mx + 12, fy]), 2.4, '#6a543a', mat(238));
   }
  }
  fill(L, circle(mx, 0, 16), '#5a3c22', mat(248));
  ink(L, circle(mx, 0, 16), 2.8, INK, mat(248));
  metal(L, circle(mx, 0, 19), 2.4, 246, TONE.bronze);
 }

 // Rigging shrouds, stays & forestays
 for (const [a, b] of [
  [[-520, -90], [-188, -148]], [[-520, 90], [-188, 148]],
  [[-188, 0], [36, 0]], [[36, 0], [282, 0]],
  [[282, -152], [596, 0]], [[282, 152], [596, 0]]
 ]) {
  ink(L, line(a, b), 1.6, '#2a1a10b8', mat(232));
 }
};
reusableProp('astralVessel', { n: 2, box: [1320, 420], turn: TAU, shade: [18, 28] });
