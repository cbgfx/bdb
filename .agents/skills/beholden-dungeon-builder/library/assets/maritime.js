(() => {
  const define = registerAssembly;
  const {oak, darkIron, timber, oval, stud, strap, rope}=ConstructionBrush;
  const finish=['tarred pine','silvered timber','greenheart'];

  /* a course of timber 120 units long that repeats exactly: the same plank is laid on both sides of its joint at x=cut */
  function course(L,y,h,cut,tone,top){
    const keep=seed,own=hashText('course'+y+cut);
    for(const k of [-1,0]){reseed(own);timber(L,cut+k*120,y,120,h,tone,top)}
    seed=keep;
  }
  define('maritime','pierDeck','Pile pier deck',
    'The middle of a pier: planks that run on from one piece into the next without a seam, over cross beams and pile heads.',finish,
    [['span',[128,120],'static',(L,i) => {
      const tone=oak[[2,1,0][i]];
      for(const y of [-43,43]) for(const x of [-30,30]) timber(L,x-7,y-8,14,16,tone.map(v=>v*.84),172);
      // everything below runs past both edges and is cut there, so the next piece carries on
      clipTo(L,box(-60,-60,120,120),()=>{
        fill(L,box(-60,-41,120,82),'#17100e',mat(120));
        const cuts=[-34,18,-8,44,-50,30,-20,6];
        for(let j=0;j<8;j++){
          const y=-35.6+j*8.9,c=cuts[j];
          course(L,y,8.7,c,tone.map(v=>v*[1,.93,1.05,.97,1.03,.92,1,.96][j]),177);
          for(const x of [-30,30]) if(Math.abs(x-c)>6) stud(L,x,y+4.4,1,'#8d9086');
          for(const x of [c-3.4,c+3.4]) stud(L,x,y+4.4,1,'#8d9086');
        }
        for(const [y,c] of [[-42,-2],[35.8,-2]]){
          course(L,y,6.4,c,tone.map(v=>v*1.1),198);
          for(const x of [-30,30]) stud(L,x,y+3.2,1.7);
        }
      });
      if(i===1) for(let j=0;j<22;j++){
        const x=rr(-55,50),y=pick([-38,38])+rr(-1,1);
        ink(L,line([x,y],[x+rr(1,5),y]),.8,'#a4bd9c8c',mat(193,15));
      }
    }]],'Runs east-west. Repeat on 120-unit centres and close both ends of the run with pierEnd. Leaves room for cleats and bollards.');

  define('maritime','pierEnd','Pier end',
    'Closes a run of pierDeck: a header beam over the plank ends between two strapped corner piles.',finish,
    [['cap',[36,120],'static',(L,i) => {
      const tone=oak[[2,1,0][i]];
      timber(L,-6,-40,13,80,tone.map(v=>v*1.08),200);
      for(let y=-31.2;y<34;y+=8.9*2) stud(L,.5,y,1.6);
      for(const y of [-41,41]){
        const p=box(-9,y-9,19,18,4);dropShadow(L,p,8);
        wood(L,p,-9,y-9,19,18,tone.map(v=>v*.95),{top:220,ink:1.9,knots:0});
        for(const r of [2.6,5]) ink(L,oval(.5,y,r*1.05,r),.8,'#2a1a12a0',mat(214,20));
        strap(L,line([-9,y],[-5.6,y]),2.4,darkIron[i],226);strap(L,line([6.6,y],[10,y]),2.4,darkIron[i],226);
      }
    }]],'Centre on the open edge of the last pierDeck (60 units from its centre). As painted it closes the east end; turn it by half a turn for the west end.');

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
    'A mooring line coiled down flat on the deck, seen from straight above, its end led out to one side.',
    ['light hemp','tarred line','salt-bleached'],
    [['coil',[84,66],'static',(L,i) => {
      const tone=['#b49b69','#796854','#c6bea1'][i],w=4.3,pts=[];
      L.a.save();L.a.filter=`blur(${3*Q}px)`;ink(L,circle(-4,2,18.5),20,'rgba(6,4,8,.6)');L.a.restore();
      // flat turns lying side by side, from the outside in; the end leaves the outer turn
      for(let j=0;j<=112;j++){const a=2.35+j*.2,r=6.4+j*.182+Math.sin(a*2+1)*.4;pts.push([-5+Math.cos(a)*r,Math.sin(a)*r])}
      const [ex,ey]=pts.at(-1),[qx,qy]=pts.at(-2),d=Math.atan2(ey-qy,ex-qx),tail=[];
      const P=[[ex,ey],[ex+Math.cos(d)*14,ey+Math.sin(d)*14],[24,24],[37,17]];
      for(let k=0;k<=14;k++){const u=k/14,v=1-u,b=[v*v*v,3*v*v*u,3*v*u*u,u*u*u];tail.push([0,1].map(n=>P.reduce((s,q,m)=>s+q[n]*b[m],0)))}
      rope(L,[...pts,...tail.slice(1)],w,tone);
      // whipping and the frayed end
      const [tx,ty]=tail.at(-1),[ux,uy]=tail.at(-2),e=Math.atan2(ty-uy,tx-ux);
      for(let j=-2;j<3;j++) ink(L,line([tx,ty],[tx+Math.cos(e+j*.24)*4.5,ty+Math.sin(e+j*.24)*4.5]),.9,tone,mat(155,12));
      ink(L,line([tx-Math.cos(e)*3-Math.sin(e)*2.8,ty-Math.sin(e)*3+Math.cos(e)*2.8],[tx-Math.cos(e)*3+Math.sin(e)*2.8,ty-Math.sin(e)*3-Math.cos(e)*2.8]),2.2,'#2c211e',mat(182));
    }]],'Under one square, beside a cleat or bitts. Rotate it to lead the end toward them.');

  define('maritime','shipHelm','Ship helm',
    'A steering wheel standing upright on its pedestal, seen from above: the rim edge-on, the upper spokes end-on, the shaft running forward.',finish,
    [['stand',[60,64],'static',(L,i) => {
      const tone=oak[[2,1,0][i]];
      // pedestal forward of the wheel: a boxed drum for the steering ropes, bolted to the deck
      const foot=box(-19,-29,38,34,3);dropShadow(L,foot,9);timber(L,-19,-29,38,34,tone.map(v=>v*.82),166);
      for(const x of [-15,15]) for(const y of [-25,1]) stud(L,x,y,1.8);
      timber(L,-13,-25,26,26,tone,204);
      for(let y=-21;y<-1;y+=4.2) rope(L,[[-9,y],[9,y+1.4]],3,'#a08c64');
      for(const y of [-23.6,-1.6]) strap(L,line([-13,y],[13,y]),2.4,darkIron[i],222);
      // the shaft, coming aft to the hub
      strap(L,line([0,-27],[0,13]),5,TONE.bronze,232);
    }],['wheel',[92,92],'static',(L,i) => {
      const tone=oak[[2,1,0][i]],y=13;
      // seen from above the wheel is a bar: rim 7 thick, 62 across; spokes at 45 degrees show their handles end-on
      dropShadow(L,box(-41,y-5,82,10,4),12);
      for(const s of [-1,1]){
        const h=smooth([[s*29,y-2],[s*33,y-1.6],[s*37,y-2.9],[s*42,y-1.8],[s*43,y],[s*42,y+1.8],[s*37,y+2.9],[s*33,y+1.6],[s*29,y+2]]);
        wood(L,h,Math.min(s*29,s*43),y-3,14,6,tone,{top:222,ink:1.7,knots:0});
      }
      const rim=box(-31,y-4.4,62,8.8,3.6);wood(L,rim,-31,y-4.4,62,8.8,tone.map(v=>v*1.12),{top:234,ink:2.1,knots:0});
      for(const x of [-26,-13,13,26]) ink(L,line([x,y-4],[x,y+4]),1,'#2a1810b0',mat(214));
      strap(L,line([-28,y],[28,y]),1.5,TONE.bronze,240);
      for(const x of [-21.5,21.5]){fill(L,circle(x,y,4.1),rgb(tone,1.18),mat(246,60));ink(L,circle(x,y,4.1),1.5);ink(L,circle(x,y,1.8),.8,'#2a1810a0')}
      // the king spoke stands straight up; its handle carries a turk's head
      fill(L,circle(0,y,5.4),rgb(tone,1.32),mat(255,70));ink(L,circle(0,y,5.4),1.7);strap(L,circle(0,y,3),1.6,TONE.bronze,255);
    }]],'On a quarterdeck, the shaft toward the bow (top of the artwork) and the helmsman behind the wheel. Paint stand and wheel at the same point. One square of standing room astern.');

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

PROPS.raft=L=>{const N=8,H=12.4,y0=-N*H/2;ScenicBrush.softShadow(L,box(-74,y0,148,N*H,8),18,'#000b');
 // round logs side by side, no two the same length
 for(let i=0;i<N;i++){const l=rr(-80,-69),r=rr(69,80);ScenicBrush.roundLog(L,l,y0+i*H,r-l,H-.4,pick([[134,92,56],[122,82,50],[146,104,66],[116,84,58]]))}
 // cross poles, bound to every second log with crossed turns of rope
 for(const x of[-51,rr(-3,3),51]){const p=smooth([[x-4,y0-6],[x+3.6,y0-6.6],[x+4.4,0],[x+4,-y0+6],[x-3.4,-y0+6.6],[x-4.4,0]]);dropShadow(L,p,9);wood(L,p,x-4.5,y0-7,9,N*H+14,[158,116,74],{top:220,ink:1.9,knots:.4});
  for(let i=0;i<N;i++){const y=y0+(i+.5)*H,rope=(q,w)=>{ink(L,q,w+1.8,'#23160e',mat(226));ink(L,q,w,'#d2b47c',mat(238,14))};if(i%2)rope(line([x-6,y-4.4],[x+6,y+4.4]),2.6);else{rope(line([x-6.4,y-3.8],[x+6.4,y+3.8]),2.5);rope(line([x-6.4,y+3.8],[x+6.4,y-3.8]),2.5);for(const s of[-1,1])ink(L,line([x+s*1.6-1.4,y+s*1.4-1],[x+s*1.6+1.4,y+s*1.4+1]),.8,'#6a4a28')}}}
 // the punting pole lies on deck beside a coil
 at(L,-4,rr(22,30),()=>{const p=poly([[-98,-2.2],[98,-1.5],[98,1.5],[-98,2.2]]);dropShadow(L,p,8);wood(L,p,-98,-2.2,196,4.4,[176,136,88],{top:236,ink:1.7,knots:0});iron(L,line([92,0],[99,0]),3.4,238)},-.06);
 {const x=rr(20,30),y=rr(-26,-18);for(const r of[10,6.6,3.4]){const q=circle(x,y,r);if(r===10)dropShadow(L,q,6);ink(L,q,4.8,'#23160e',mat(226));ink(L,q,3.2,'#c8a870',mat(240,14));for(let i=0;i<r*2.4;i++){const a=i/(r*2.4)*TAU;ink(L,line([x+Math.cos(a)*(r-1.4),y+Math.sin(a)*(r-1.4)],[x+Math.cos(a+.28)*(r+1.4),y+Math.sin(a+.28)*(r+1.4)]),.8,'#6a4a28c0')}}}};
reusableProp("raft",{n:3,box:[230,150]});

PROPS.brokenRowboat=L=>{const c=[142,96,58],form=(bx,sx,w,t)=>{const p=new Path2D();p.moveTo(sx,-t);p.bezierCurveTo(-48,-w,30,-w*1.1,bx,0);p.bezierCurveTo(30,w*1.1,-48,w,sx,t);p.closePath();return p};
 const hull=form(94,-86,36,22),inn=form(82,-77,28.5,16);dropShadow(L,hull,16);fill(L,hull,rgb(c,1.06),mat(214,30));
 // gunwale: a rail along each side with scarf joints and rowlocks
 clipTo(L,hull,()=>{ink(L,form(89,-83,33,19.6),1.1,'#3a2012a0');for(const x of[-58,-14,30,60])for(const s of[-1,1])ink(L,line([x,s*20],[x+5,s*40]),1.2,'#2a160ec0');for(let i=0;i<34;i++){const x=rr(-84,86),y=(R()<.5?-1:1)*rr(19,33);ink(L,line([x,y],[x+rr(5,13),y+rr(-1,1)]),.7,'#3a201280')}});
 fill(L,inn,rgb(c,.62),mat(118,18));clipTo(L,inn,()=>{
  // strakes run from stem to stern, ribs cross them
  for(const k of[.78,.52,.26]){const q=form(82,-77,28.5*k,16*k);ink(L,q,1.7,'#1c0e08d8',mat(104,8));L.a.save();L.a.translate(0,1.4);ink(L,q,.8,rgb(c,.92));L.a.restore()}
  for(let x=-66;x<70;x+=16.5){const q=new Path2D();q.moveTo(x-3,-34);q.quadraticCurveTo(x+5,0,x-3,34);ink(L,q,6,INK,mat(120));ink(L,q,3.8,rgb(c,.84),mat(146,20))}
  ink(L,line([-78,0],[82,0]),7,INK,mat(124));ink(L,line([-78,0],[82,0]),4.4,rgb(c,.96),mat(152,20));
  // bilge water in the stern
  const w=smooth([[-80,-12],[-62,-17],[-44,-9],[-34,3],[-46,14],[-66,18],[-82,11]]);fill(L,w,'rgba(52,104,110,.86)',mat(126,230));ink(L,w,1.5,'#0e2026d0');for(const[x,y,l]of[[-70,-6,14],[-60,5,16],[-68,11,9]]){const q=new Path2D();q.moveTo(x,y);q.quadraticCurveTo(x+l/2,y-2.4,x+l,y);ink(L,q,1.1,'#c8ece4a0')}
  const s=form(82,-77,28.5,16);ink(L,s,7,'rgba(14,6,6,.42)')});ink(L,inn,1.9);
 // stove in: the planking is smashed through on the lower side, splinters bent inward
 const hx=26,hy=17,hole=poly([[-17,-3],[-9,-11],[-3,-5],[4,-13],[9,-5],[18,-7],[14,2],[21,8],[9,9],[7,21],[-1,13],[-9,20],[-11,9],[-20,8]].map(([x,y])=>[hx+x,hy+y]));fill(L,hole,'#120c0e',mat(80,4));ink(L,hole,2);
 for(const[x,y,a,l]of[[-15,-3,2.6,12],[-2,-6,1.2,9],[13,-4,.2,11],[15,5,-.1,13],[-13,9,3.3,12],[4,14,4.4,9],[-7,12,1.9,8]])at(L,hx+x,hy+y,()=>{const q=poly([[-l*.3,-2.8],[l,-1],[l*1.15,.8],[-l*.3,2.8]]);dropShadow(L,q,3);fill(L,q,rgb(c,rr(1.02,1.3)),mat(190,14));ink(L,q,1.3)},a+Math.PI);
 for(const[x,y,X,Y]of[[8,4,-10,-2],[46,16,60,10],[20,2,16,-12]])ink(L,line([x,y],[(x+X)/2+2,(y+Y)/2-2],[X,Y]),1.5,'#160a08');
 // thwarts: two sound, the middle one snapped
 const seat=(x,y,l,a=0,snap)=>at(L,x,y,()=>{const q=snap?poly([[-5.5,-l/2],[5.5,-l/2],[5.5,l/2-5],[2,l/2-1],[0,l/2-7],[-2.4,l/2+3],[-5.5,l/2-3]]):slab(-5.5,-l/2,11,l,.4,1.5);dropShadow(L,q,7);wood(L,q,-5.5,-l/2,11,l,rgbSeat,{top:196,ink:1.8,knots:.3})},a),rgbSeat=[166,120,74];seat(-32,0,59);seat(56,0,34);seat(12,-17,27,.12,true);
 {const q=slab(-86,-21,8,42,.5,2);wood(L,q,-86,-21,8,42,c.map(v=>v*1.1),{top:216,ink:1.8,knots:0})}ink(L,hull,2.4);
 for(const x of[-10])for(const s of[-1,1]){iron(L,line([x-3,s*33.5],[x+3,s*33.5]),2.6,232)}
 // one oar shipped inside, the other snapped on the ground
 const oar=(x,y,a,l,blade)=>at(L,x,y,()=>{const sh=line([-l/2,0],[l/2-10,0]);ScenicBrush.softShadow(L,box(-l/2,-2,l,4),5,'#0008');ink(L,sh,5,INK,mat(180));ink(L,sh,3,'#b88a56',mat(206,20));if(blade){const q=smooth([[l/2-16,-2],[l/2-7,-5.4],[l/2+8,-5],[l/2+10,0],[l/2+8,5],[l/2-7,5.4],[l/2-16,2]]);fill(L,q,'#b88a56',mat(210,20));ink(L,line([l/2-12,0],[l/2+7,0]),1,'#5a3820');ink(L,q,1.7)}else{const q=poly([[l/2-12,-2.6],[l/2-3,-1.6],[l/2+2,1],[l/2-7,.6],[l/2-4,2.6],[l/2-12,2.6]]);fill(L,q,'#dcb27c',mat(206,10));ink(L,q,1.2)}},a);
 oar(-20,-13,-.05,92,true);oar(-22,53,.08,58,false);oar(38,52,-.22,34,true)};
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
 // the wheel stands upright: from above its rim is a bar across the ship, with the spoke handles beyond it
 metal(L, line([-268, 0], [-290, 0]), 4, 220, TONE.bronze);
 ink(L, line([-290, -31], [-290, 31]), 5.4, INK, mat(214)); ink(L, line([-290, -31], [-290, 31]), 3, '#8a6038', mat(222));
 const helm = box(-294, -23, 8, 46, 3); fill(L, helm, '#8a6038', mat(232)); ink(L, helm, 2, INK, mat(226)); metal(L, line([-290, -20], [-290, 20]), 1.4, 236, TONE.bronze);
 for (const y of [-16, 0, 16]) { fill(L, circle(-290, y, y ? 3.4 : 4.2), '#a87848', mat(246)); ink(L, circle(-290, y, y ? 3.4 : 4.2), 1.3) }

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
