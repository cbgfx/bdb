/* ---- Magical objects --------------------------------------------------------------------------
   Arcane furniture for wizard towers, ritual chambers and ancient sites. The stone and metal are the
   static artwork; anything that floats, turns or pulses is a separate sprite (motion: bob, spin, pulse)
   so the map stays still at rest and a dungeon can animate the part alone. Self-lit pieces list glows
   for a real light. The canonical library already has crystal, mirror (floor light-puzzle mirror),
   portalRing, sealPillar and ritualCircle: these are not repeated. */
const ARC={violet:[170,110,255],azure:[90,180,255],emerald:[80,220,150],ember:[255,140,60]};
const rgba=(c,a)=>`rgba(${c.map(v=>Math.round(v)).join()},${a})`;
const arcLight=c=>c.map(v=>Math.min(1,v/255*1.1));
/* a glowing line, in the glyphInlay manner: dark groove, then a self-lit core */
function cbGlowInk(L,p,w,c){ink(L,p,w+2.6,INK,mat(120));ink(L,p,w,rgb(c.map(v=>v*.82+40)),mat(225,120,255))}
/* one procedural rune: three or four strokes on a 3x3 lattice, s across. glow: colour, or 0 for a carved groove */
function cbRune(L,x,y,s,c,rot=0){const g=[[-1,-1],[0,-1],[1,-1],[-1,0],[0,0],[1,0],[-1,1],[0,1],[1,1]].map(([u,v])=>[u*s/2,v*s/2]),n=3+(R()*2|0),p=new Path2D();
 let k=R()*9|0;p.moveTo(...g[k]);for(let i=0;i<n;i++){let j;do j=R()*9|0;while(j===k);(i===1&&R()<.5?p.moveTo(...g[j]):p.lineTo(...g[j]));k=j}
 at(L,x,y,()=>{if(c)cbGlowInk(L,p,Math.max(1,s*.16),c);else{L.a.save();L.a.translate(.8,1);ink(L,p,Math.max(1.2,s*.2),'#fff0d830');L.a.restore();ink(L,p,Math.max(1.2,s*.2),'#130d18b0',mat(92,6))}},rot)}
/* runes spaced around a ring of radius r, upright to the centre */
function cbRuneRing(L,r,n,s,c){for(let i=0;i<n;i++){const a=i/n*TAU+R()*.1;cbRune(L,Math.cos(a)*r,Math.sin(a)*r,s,c,a+TAU/4)}}
/* a glowing sphere: the orb, core or crystal heart, brightest off-centre */
function cbOrb(L,x,y,r,c,o={}){const p=circle(x,y,r),g=L.a.createRadialGradient(x-r*.35,y-r*.4,r*.05,x,y,r);
 g.addColorStop(0,'#ffffff');g.addColorStop(.25,rgb(c.map(v=>v*.5+128)));g.addColorStop(.7,rgb(c));g.addColorStop(1,rgb(c,.45));fill(L,p,g,mat(235,200,o.glow??255));
 if(o.swirl!==false)clipTo(L,p,()=>{for(let i=0;i<3;i++){const a=R()*TAU;ink(L,line(...Array.from({length:6},(_,k)=>{const q=a+k*.5,d=r*(.2+k*.13);return[x+Math.cos(q)*d,y+Math.sin(q)*d]})),r*.1,'#ffffff60')}});
 ink(L,p,o.ink??1.4,o.inkc||rgb(c,.3))}

registerScenicProp('obelisk',{cat:'magic',name:'Obelisk',desc:'A tall four-sided stone needle seen from above: the pyramidion catches the light on two faces. Runes cut into the plinth may glow.',
 params:{runes:{def:'none',values:['none',...Object.keys(ARC)],desc:'glowing plinth runes, or plain carving'},stone:{def:'dark',values:['grey','dark','sand'],desc:'stone'}},
 n:3,box:180,shade:[16,24],foot:[90,90],gallery:[{runes:'violet'},{runes:'emerald',stone:'sand'}],
 glows:o=>o.runes&&o.runes!=='none'?[[0,0,1,arcLight(ARC[o.runes])]]:[],
 place:'Centre of a court or crossroads, ancient sites, the heart of a ley-line. Blocks movement and sight; 1.5 squares.',
 make:(L,o)=>{const t=ScenicBrush.tones[o.stone||'dark'],c=pick(t),col=o.runes&&o.runes!=='none'?ARC[o.runes]:0;ScenicBrush.tallShadow(L,0,0,30,140);
  const pl=slab(-44,-44,88,88,1.4,4);dropShadow(L,pl,16);stone(L,pl,-44,-44,88,88,c.map(v=>v*.78),{top:182,ink:3,hatch:2});
  ink(L,box(-36,-36,72,72,2),1.4,'#14101880');
  for(const[s,a]of[[0,0],[1,TAU/4],[2,TAU/2],[3,TAU*.75]])for(let i=-1;i<=1;i++){at(L,0,0,()=>cbRune(L,i*16,-39.5,8,col),a)}
  const q=26,faces=[[[-q,-q],[q,-q],[2,-3]],[[-q,-q],[2,-3],[-q,q]],[[q,-q],[q,q],[2,-3]],[[-q,q],[2,-3],[q,q]]],tops=[244,252,150,124],k=[1.22,1.36,.74,.56];
  dropShadow(L,box(-q,-q,2*q,2*q,1),8);
  faces.forEach((f,i)=>{const p=poly(f);stone(L,p,-q,-q,2*q,2*q,c.map(v=>Math.min(255,v*k[i])),{top:tops[i],ink:1.6,hatch:0,shine:40})});
  for(const f of faces)ink(L,line(f[1],f[2]),1.2,'#ffffff18');
  if(col)fill(L,circle(2,-3,2.4),rgb(col.map(v=>v*.6+100)),mat(250,120,255));ink(L,box(-q,-q,2*q,2*q,1),2.2);
  for(let i=0;i<3;i++)crack(L,rr(-40,40),rr(30,40),rr(6,12))}});

registerScenicProp('runeStone',{cat:'magic',name:'Rune stone',desc:'A weathered standing stone, a sigil carved deep into its crown and runes round its flanks; the carving may glow.',
 params:{glow:{def:'none',values:['none',...Object.keys(ARC)],desc:'colour of the lit carving, or a plain groove'},sigil:{def:'eye',values:['eye','sun','moon','star','frost','bolt'],desc:'carved sigil (GLYPHS)'}},
 n:4,box:130,turn:TAU,shade:[10,18],foot:[64,56],gallery:[{glow:'azure',sigil:'frost'},{glow:'ember',sigil:'sun'}],
 glows:o=>o.glow&&o.glow!=='none'?[[0,0,1,arcLight(ARC[o.glow])]]:[],
 place:'Stone circles, barrow tops, waymarks on old roads, wards at a threshold. Blocks movement; one square.',
 make:(L,o)=>{const c=pick(ScenicBrush.tones.grey),col=o.glow&&o.glow!=='none'?ARC[o.glow]:0;ScenicBrush.tallShadow(L,0,0,24,80);
  const p=ScenicBrush.blobPath(0,0,30,9,.14,25);dropShadow(L,p,12);ScenicBrush.rock(L,p,-30,-25,60,50,c,196,{hatch:3});
  const top=ScenicBrush.blobPath(-4,-4,21,9,.1,17);stone(L,top,-25,-21,42,34,c.map(v=>v*1.14),{top:238,ink:1.4,hatch:1,shine:30});
  if(col)at(L,-4,-4,()=>glyphInlay(L,o.sigil||'eye',col,.5));else ScenicBrush.glyph(L,o.sigil||'eye',-4,-4,.5);
  for(let i=0;i<6;i++){const a=i/6*TAU+R()*.3;cbRune(L,Math.cos(a)*25,Math.sin(a)*21,6,col,a+TAU/4)}
  for(let i=0;i<5;i++){const a=R()*TAU,d=rr(16,27);fill(L,ScenicBrush.blobPath(Math.cos(a)*d,Math.sin(a)*d*.85,rr(3,6),7,.3),pick(['#7a8a4a90','#a0a05890','#5a6a3a90']),mat(176,10))}}});

registerScenicProp('scryingBasin',{cat:'magic',name:'Scrying basin',desc:'An eight-sided stone font holding still, dark water. Its surface is a separate sprite that can shimmer while a vision shows.',
 params:{water:{def:'azure',values:Object.keys(ARC),desc:'colour of the vision light'}},
 n:3,box:130,foot:[90,90],gallery:[{water:'violet'}],
 sprites:{surface:{make:o=>spriteLayer(70,70,L=>{const c=ARC[o.water||'azure'],p=circle(0,0,27),g=L.a.createRadialGradient(-6,-6,2,0,0,27);
   g.addColorStop(0,rgb(c.map(v=>v*.6+90),1));g.addColorStop(.5,rgb(c,.55));g.addColorStop(1,'#08101800');fill(L,p,g,mat(150,230,200));
   for(let i=0;i<3;i++)ink(L,circle(0,0,8+i*7),.9,rgba(c.map(v=>v*.5+128),.44),mat(160,200,220));
   for(let i=0;i<14;i++)fill(L,circle(rr(-20,20),rr(-20,20),rr(.6,1.4)),'#ffffffc0',mat(170,0,255))},71),motion:'pulse',alpha:.85}},
 glows:o=>[[0,0,1,arcLight(ARC[o.water||'azure'])]],
 place:'A seer\'s chamber, the centre of a sanctum. Put the surface sprite (put(\'scryingBasin.surface\'...)) only while the basin is active. Blocks movement; 1.5 squares.',
 make:(L,o)=>{const c=pick(ScenicBrush.tones.grey),oct=poly(ngon(8,44,TAU/16));dropShadow(L,oct,16);stone(L,oct,-44,-44,88,88,c.map(v=>v*.85),{top:186,ink:3,hatch:2});
  const rim=poly(ngon(8,36,TAU/16));stone(L,rim,-36,-36,72,72,c.map(v=>v*1.1),{top:236,ink:1.8,hatch:1,shine:40});
  for(let i=0;i<8;i++){const a=i/8*TAU+TAU/16+TAU/16;cbRune(L,Math.cos(a)*40,Math.sin(a)*40,5,0,a+TAU/4)}
  const w=circle(0,0,28);fill(L,w,'#0a1218',mat(110,250));ink(L,w,2.4);
  const g=L.a.createLinearGradient(-28,-28,28,28);g.addColorStop(0,'#6a8aa040');g.addColorStop(.5,'#00000000');L.a.fillStyle=g;L.a.fill(w);
  ink(L,circle(-8,-9,9),1.2,'#c8e0f040',mat(140,255))}});

registerScenicProp('orbPedestal',{cat:'magic',name:'Orb on a pedestal',desc:'A fluted stone pedestal whose bronze claw cup holds a glowing orb. The orb is a separate sprite that can hover and bob.',
 params:{orb:{def:'violet',values:Object.keys(ARC),desc:'orb colour'}},
 n:3,box:110,shade:[10,18],foot:[60,60],gallery:[{orb:'azure'},{orb:'ember'}],
 sprites:{orb:{make:o=>spriteLayer(40,40,L=>cbOrb(L,0,0,13,ARC[o.orb||'violet']),72),motion:'bob',alpha:1}},
 glows:o=>[[0,0,1,arcLight(ARC[o.orb||'violet'])]],
 place:'On a dais, in a tower study, the focus of a puzzle. Draw the orb sprite in draw(): it is the part a puzzle can take, light or move. Blocks movement; one square.',
 make:(L,o)=>{const c=pick(ScenicBrush.tones.marble),b=slab(-29,-29,58,58,1.2,4);ScenicBrush.tallShadow(L,0,0,20,60);dropShadow(L,b,12);stone(L,b,-29,-29,58,58,c.map(v=>v*.82),{top:180,ink:2.6,hatch:2});
  const col=poly(ngon(12,22,0));stone(L,col,-22,-22,44,44,c,{top:214,ink:1.8,hatch:0,shine:50});
  clipTo(L,col,()=>{for(let i=0;i<12;i++){const a=i/12*TAU+TAU/24;ink(L,line([Math.cos(a)*12,Math.sin(a)*12],[Math.cos(a)*23,Math.sin(a)*23]),2.2,'#1a141e40',mat(170))}});
  const cap=circle(0,0,14);stone(L,cap,-14,-14,28,28,c.map(v=>v*1.1),{top:240,ink:1.6,hatch:0,shine:60});
  for(let i=0;i<3;i++){const a=i/3*TAU-TAU/4;const p=smooth([[Math.cos(a-.25)*9,Math.sin(a-.25)*9],[Math.cos(a)*17,Math.sin(a)*17],[Math.cos(a+.25)*9,Math.sin(a+.25)*9]]);ScenicBrush.metalFill(L,p,TONE.bronze,{b:[-17,-17,34,34],ink:1.2})}
  fill(L,circle(0,0,8),'#140c10',mat(140))}});

registerScenicProp('arcanePillar',{cat:'magic',name:'Arcane pillar',desc:'A round pillar banded in bronze, its capital inlaid with a ring of runes about a crystal socket. A rune circle that turns slowly about it is a separate sprite.',
 params:{color:{def:'azure',values:Object.keys(ARC),desc:'rune and crystal colour'}},
 n:3,box:150,shade:[16,24],foot:[80,80],gallery:[{color:'violet'}],
 sprites:{runes:{make:o=>spriteLayer(140,140,L=>{const c=ARC[o.color||'azure'];ink(L,circle(0,0,60),1.4,rgba(c,.56),mat(200,0,255));ink(L,circle(0,0,52),1,rgba(c,.38),mat(200,0,255));
   for(let i=0;i<12;i++){const a=i/12*TAU;cbRune(L,Math.cos(a)*56,Math.sin(a)*56,7,c,a+TAU/4)}},73),motion:'spin',alpha:.75}},
 glows:o=>[[0,0,1,arcLight(ARC[o.color||'azure'])]],
 place:'In pairs flanking a portal, at the corners of a ritual floor, holding up a vault. The turning rune ring is put() in draw() while active. Blocks movement and sight; 1.5 squares.',
 make:(L,o)=>{const c=pick(ScenicBrush.tones.dark),col=ARC[o.color||'azure'];ScenicBrush.tallShadow(L,0,0,32,150);
  const base=poly(ngon(8,40,TAU/16));dropShadow(L,base,16);stone(L,base,-40,-40,80,80,c.map(v=>v*.85),{top:180,ink:2.8,hatch:2});
  const sh=circle(0,0,33);ScenicBrush.dome(L,sh,0,0,33,c.map(v=>v*1.25),{top:225,shine:40,hi:1.35,lo:.6});ink(L,sh,2.2);
  metal(L,circle(0,0,30),4,220);metal(L,circle(0,0,20),3,215);
  cbRuneRing(L,25,9,5.5,col);
  const k=poly(ngon(6,9,0));fill(L,k,rgb(col,.75),mat(240,220,255));for(let i=0;i<6;i++){const a=i/6*TAU,b=(i+1)/6*TAU;fill(L,poly([[0,0],[Math.cos(a)*9,Math.sin(a)*9],[Math.cos(b)*9,Math.sin(b)*9]]),i<3?'#ffffff30':'#00000030')}ink(L,k,1.4)}});

registerScenicProp('arcaneConduit',{cat:'magic',name:'Arcane conduit node',desc:'A brass junction box with a crystal at its heart and pipe stubs that meet the canonical pipe() runs: the place where arcane power is routed.',
 params:{arms:{def:4,values:[2,3,4],desc:'pipe stubs: 2 in line, 3 a T, 4 a cross'},color:{def:'azure',values:Object.keys(ARC),desc:'crystal colour'}},
 n:3,box:130,foot:[100,100],gallery:[{arms:2,color:'emerald'},{arms:3,color:'ember'}],
 glows:o=>[[0,0,1,arcLight(ARC[o.color||'azure'])]],
 place:'On walls and floors where conduits meet: draw pipe() runs from the stub ends at 50 units from the centre. Does not block movement unless placed on a wall; one square.',
 make:(L,o)=>{const col=ARC[o.color||'azure'],n=o.arms??4,dirs=[0,TAU/2,TAU*.75,TAU/4].slice(0,n);
  for(const a of dirs){const e=[Math.cos(a)*50,Math.sin(a)*50];metal(L,line([0,0],e),11,215);fill(L,circle(e[0]*.8,e[1]*.8,7.5),rgb(TONE.bronze,.9),mat(230,210));ink(L,circle(e[0]*.8,e[1]*.8,7.5),1.6)}
  const b=poly(ngon(8,26,TAU/16));dropShadow(L,b,10);ScenicBrush.metalFill(L,b,TONE.bronze,{b:[-26,-26,52,52],top:216,ink:2.4});
  for(let i=0;i<8;i++){const a=i/8*TAU+TAU/16;fill(L,circle(Math.cos(a)*22,Math.sin(a)*22,1.8),'#f0d898',mat(240,230));ink(L,circle(Math.cos(a)*22,Math.sin(a)*22,1.8),.6)}
  fill(L,circle(0,0,15),'#120c10',mat(120));ink(L,circle(0,0,15),1.4);
  for(let i=0;i<5;i++){const a=i/5*TAU+R()*.4,l=rr(8,13),w=rr(3.5,5),tip=[Math.cos(a)*l,Math.sin(a)*l],p=poly([[Math.cos(a+1.6)*w,Math.sin(a+1.6)*w],tip,[Math.cos(a-1.6)*w,Math.sin(a-1.6)*w]]);
   fill(L,p,rgb(col,rr(.75,1.15)),mat(240,230,250));fill(L,poly([[0,0],tip,[Math.cos(a+1.6)*w,Math.sin(a+1.6)*w]]),'#ffffff38');ink(L,p,1,rgb(col,.35))}
  fill(L,circle(0,0,4),rgb(col.map(v=>v*.4+150)),mat(250,200,255))}});

registerScenicProp('energyReceptacle',{cat:'magic',name:'Energy receptacle',desc:'A heavy iron housing clamped to the floor, open at the top to a well that holds a charge. The glowing core is a separate sprite that pulses.',
 params:{color:{def:'ember',values:Object.keys(ARC),desc:'core colour'}},
 n:3,box:130,foot:[92,92],gallery:[{color:'azure'}],
 sprites:{core:{make:o=>spriteLayer(80,80,L=>{const c=ARC[o.color||'ember'],g=L.a.createRadialGradient(0,0,0,0,0,34);g.addColorStop(0,rgb(c.map(v=>v*.4+150),1));g.addColorStop(.4,rgba(c,.55));g.addColorStop(1,rgba(c,0));fill(L,circle(0,0,34),g,mat(200,0,200));
   cbOrb(L,0,0,12,c,{swirl:true,ink:0})},74),motion:'pulse',alpha:.95}},
 glows:o=>[[0,0,1,arcLight(ARC[o.color||'ember'])]],
 place:'Where a mechanism draws power: beside a sealed door, under a portal, at the end of conduit runs. The core sprite shows it charged; leave it out when spent. Blocks movement; 1.5 squares.',
 make:(L,o)=>{const r=40,p=circle(0,0,r);dropShadow(L,p,14);fill(L,p,'#1a1418',mat(160,120));iron(L,circle(0,0,r-4),8,222);
  for(let i=0;i<4;i++){const a=i/4*TAU+TAU/8,x=Math.cos(a)*(r-2),y=Math.sin(a)*(r-2);at(L,x,y,()=>{const q=box(-9,-6,18,12,2);ScenicBrush.metalFill(L,q,TONE.iron,{b:[-9,-6,18,12],top:230,ink:1.8});fill(L,circle(-4,0,2),'#d8dce4',mat(240,240));fill(L,circle(4,0,2),'#d8dce4',mat(240,240))},a)}
  metal(L,circle(0,0,25),4,226,TONE.bronze);const well=circle(0,0,21);fill(L,well,'#0b080c',mat(70));ink(L,well,1.6);
  const c=ARC[o.color||'ember'],g=L.a.createRadialGradient(0,0,0,0,0,21);g.addColorStop(0,rgb(c,.5));g.addColorStop(1,'#00000000');fill(L,well,g,mat(90,0,90));
  for(let i=0;i<12;i++){const a=i/12*TAU;ink(L,line([Math.cos(a)*29,Math.sin(a)*29],[Math.cos(a)*33,Math.sin(a)*33]),1.4,'#140c10',mat(120))}}});

registerScenicProp('containmentCage',{cat:'magic',name:'Containment cage',desc:'A domed cage of iron bars over a warded stone ring, for holding a summoned creature. The ward ring turns slowly as a separate sprite while it holds.',
 params:{ward:{def:'violet',values:Object.keys(ARC),desc:'ward colour'}},
 n:3,box:170,foot:[130,130],gallery:[{ward:'ember'}],
 sprites:{ward:{make:o=>spriteLayer(150,150,L=>{const c=ARC[o.ward||'violet'];ink(L,circle(0,0,62),2,rgba(c,.69),mat(200,0,255));for(let i=0;i<16;i++){const a=i/16*TAU;cbRune(L,Math.cos(a)*68,Math.sin(a)*68,6,c,a+TAU/4)}},75),motion:'spin',alpha:.7}},
 glows:o=>[[0,0,1,arcLight(ARC[o.ward||'violet'])]],
 place:'Summoning chambers, menageries, prisons. Medium or Large creatures stand inside (2 x 2 squares); the bars block movement but not sight. Put the ward sprite while the cage is sealed.',
 make:(L,o)=>{const c=pick(ScenicBrush.tones.dark),col=ARC[o.ward||'violet'],r=62,ring=circle(0,0,r+4);ring.arc(0,0,r-8,0,TAU,true);
  ScenicBrush.softShadow(L,ring,12);stone(L,ring,-r-4,-r-4,2*r+8,2*r+8,c,{top:190,ink:2.4,hatch:2});cbRuneRing(L,r-2,14,6,col);
  
  const n=10,rim=r-4,posts=Array.from({length:n},(_,i)=>{const a=i/n*TAU;return[Math.cos(a)*rim,Math.sin(a)*rim]});
  const rib=a=>Array.from({length:7},(_,k)=>{const u=k/6,d=rim*Math.cos(u*TAU/4*.92);return[Math.cos(a)*d-u*u*5,Math.sin(a)*d-u*u*6]});   // a dome rib seen from above, leaning to the light
  {const sh=new Path2D();for(let i=0;i<n;i++){const q=rib(i/n*TAU);sh.moveTo(...q[0]);for(const v of q.slice(1))sh.lineTo(v[0]+(1-Math.hypot(...v)/rim)*14,v[1]+(1-Math.hypot(...v)/rim)*20)}
   L.a.save();L.a.filter=`blur(${2*Q}px)`;ink(L,sh,3,'#0009',mat(120));ink(L,circle(4,7,rim*.55),2.4,'#0007',mat(120));L.a.restore()}
  for(const f of[.8,.55,.3])iron(L,circle(-(1-f)*4,-(1-f)*5,rim*f),2.4+f,206+(1-f)*40);
  for(let i=0;i<n;i++){const a=i/n*TAU,lit=Math.cos(a+TAU*.375);iron(L,line(...rib(a)),3,212+lit*24)}
  iron(L,circle(0,0,rim),4.4,222);
  for(const q of posts){fill(L,circle(...q,3.6),rgb(TONE.iron,1),mat(232,220));ink(L,circle(...q,3.6),1.2)}
  L.a.save();L.a.translate(-4,-5);  const hub=circle(0,0,9);ScenicBrush.metalFill(L,hub,TONE.iron,{b:[-9,-9,18,18],top:250});iron(L,circle(0,0,5),2,240);L.a.restore();
  {const h=new Path2D();h.ellipse(-4,-14,7,10,0,0,TAU);L.a.save();L.a.filter=`blur(${1.5*Q}px)`;ink(L,h,2.4,'#0008');L.a.restore();const h2=new Path2D();h2.ellipse(-8,-18,7,10,0,0,TAU);iron(L,h2,2.6,246)}}});

registerScenicProp('ritualComponents',{cat:'magic',name:'Ritual components',desc:'The working mess of a casting: a chalked sigil, a line of salt, candle stubs, feathers, a bone, a dish of something dark and scattered powders.',
 params:{chalk:{def:'white',values:['white','red'],desc:'chalk colour'}},
 n:4,box:120,foot:[90,90],gallery:[{chalk:'red'}],
 flames:()=>[[-30,-24,.3],[32,-18,.3],[-24,30,.3]],
 place:'Inside or beside a ritual circle, on an altar, around a summoning cage. Light the candle stubs with flame() at CB.flames. Does not block movement; 1.5 squares.',
 make:(L,o)=>{const ch=o.chalk==='red'?'#c8524a':'#ece4d8';
  ink(L,circle(0,0,29),2.4,ch+'d8',mat(170));ink(L,circle(0,0,24),1.2,ch+'a0',mat(170));const st=GLYPHS.star();at(L,0,0,()=>ink(L,st,2.2,ch+'d0',mat(170)),R()*TAU,.95);
  for(let i=0;i<7;i++){const a=i/7*TAU;fill(L,circle(Math.cos(a)*26.5,Math.sin(a)*26.5,1.6),ch,mat(170))}
  for(let i=0;i<5;i++){const a=R()*TAU,d=rr(10,28);ink(L,line([Math.cos(a)*d,Math.sin(a)*d],[Math.cos(a)*d+rr(-6,6),Math.sin(a)*d+rr(-6,6)]),1.2,ch+'90')}
  {const a0=rr(.2,.8);for(let i=0;i<70;i++){const a=a0+i/70*1.6,d=rr(35,40);fill(L,circle(Math.cos(a)*d,Math.sin(a)*d,rr(.8,1.8)),'#f4f0ea',mat(210,60))}}
  for(const[x,y]of[[-30,-24],[32,-18],[-24,30]]){dropShadow(L,circle(x,y,4),4);ScenicBrush.candle(L,x,y,rr(3.4,4.4),pick([[236,220,180],[40,34,40],[150,40,40]]))}
  for(let i=0;i<2;i++){const x=rr(-6,30),y=rr(14,34),a=R()*TAU,l=rr(16,22);at(L,x,y,()=>{const v=line([-l/2,0],[l/2,0]);const f=smooth([[-l/2,0],[-l/4,-3.4],[l/3,-2.6],[l/2,0],[l/3,2.6],[-l/4,3.4]]);fill(L,f,pick(['#2a2428','#e8e2d8','#6a4a30']),mat(200,20));
   clipTo(L,f,()=>{for(let k=-l/2;k<l/2;k+=1.6){ink(L,line([k,0],[k+2,-4]),.4,'#ffffff40');ink(L,line([k,0],[k+2,4]),.4,'#00000040')}});ink(L,f,.8);ink(L,v,.8,'#d8ccb8')},a)}
  {const p=circle(30,22,7.5);dropShadow(L,p,5);ScenicBrush.metalFill(L,p,TONE.bronze,{b:[22,14,15,15],ink:1.4});fill(L,circle(30,22,5),'#4a0c10',mat(200,200))}
  cbBone(L,rr(-34,-24),rr(-4,10),8,R()*TAU,1.8);
  for(let i=0;i<24;i++)fill(L,circle(rr(-40,40),rr(-40,40),rr(.4,1.1)),pick(['#d8b040','#b050d0','#e8e8e0','#c04020']),mat(190,40))}});

registerScenicProp('floatingTome',{cat:'magic',name:'Floating tome',desc:'An open spellbook hovering at waist height, runes lit on its pages. The map holds only its glow and shadow on the floor; the book is a separate sprite that bobs.',
 params:{color:{def:'violet',values:Object.keys(ARC),desc:'rune light'},binding:{def:'red',values:['red','black','green'],desc:'cover leather'}},
 n:2,box:110,foot:[70,56],gallery:[{color:'emerald',binding:'black'}],
  sprites:{tome:{make:o=>spriteLayer(90,80,L=>{const c=ARC[o.color||'violet'],lea={red:[136,42,40],black:[58,50,62],green:[44,92,62]}[o.binding||'red'],gold=[214,170,82];
    {const g=L.a.createRadialGradient(0,0,10,0,0,44);g.addColorStop(0,rgba(c,.45));g.addColorStop(1,rgba(c,0));fill(L,box(-45,-40,90,80),g,mat(160,0,200))}
    // ribbon, then the boards with gilt corners
    const rb=poly([[-3,20],[3,20],[5,29],[4,37],[1,33.4],[-3,36],[-1,29]]);fill(L,rb,'#c23a44',mat(190,60));ink(L,rb,1.5);
    const cov=box(-39,-25,78,51,3);fill(L,cov,rgb(lea),mat(196,60));ink(L,box(-36.6,-22.6,73.2,46.2,2),1,rgb(gold,.9));for(const s of[-1,1])for(const t of[-1,1]){const q=poly([[s*39,t<0?-25:26],[s*29,t<0?-25:26],[s*39,t<0?-15:16]]);fill(L,q,rgb(gold,t<0?1.1:.8),mat(214,200));ink(L,q,1)}ink(L,cov,2.3);
    // page block: under-pages fan out at the fore-edge, the top page swells away from the spine
    const page=(s,x)=>{const p=new Path2D();p.moveTo(0,-18);p.quadraticCurveTo(s*13,-26,s*x,-21);p.lineTo(s*x,20);p.quadraticCurveTo(s*13,15,0,22);p.closePath();return p};
    for(const s of[-1,1]){for(const[x,k]of[[36.5,.74],[35,.84],[33.4,.92]]){const p=page(s,x);fill(L,p,rgb([238,224,190],k),mat(226,16));ink(L,p,1.1)}
     const p=page(s,31.8);fill(L,p,'#f2e6c8',mat(240,18));clipTo(L,p,()=>{fill(L,poly([[0,-30],[s*5,-30],[s*3.4,30],[0,30]]),'rgba(84,52,34,.5)');fill(L,poly([[s*5,-30],[s*10,-30],[s*7.6,30],[s*3.4,30]]),'rgba(84,52,34,.2)');
      const row=(y,a,b)=>{const q=new Path2D();q.moveTo(s*a,y+1.5);q.quadraticCurveTo(s*13,y-3,s*b,y);ink(L,q,1.15,'#4a3626b0')};
      if(s<0){for(let i=0;i<8;i++)row(-13+i*4.2,i<2?18:28,i===7?17:8);at(L,-24.6,-13.4,()=>{fill(L,box(-4,-4.4,8,8.8,1),rgba(c,.95),mat(236,0,150));ink(L,box(-4,-4.4,8,8.8,1),.9);ink(L,line([-2,2.4],[0,-2.6],[2,2.4]),1.2,'#fff6e0')})}
      else{for(let i=0;i<2;i++)row(12+i*4,8,i?19:28)}});ink(L,p,1.5)}
    // the spell itself: a ring and its rune, burning on the right-hand page
    at(L,18.5,-5.5,()=>{ink(L,circle(0,0,10),3.4,rgba(c,.35),mat(240,0,150));ink(L,circle(0,0,10),1.3,rgba(c,1),mat(244,0,230));for(let i=0;i<8;i++){const a=i/8*TAU;ink(L,line([Math.cos(a)*10,Math.sin(a)*10],[Math.cos(a)*12.2,Math.sin(a)*12.2]),1.2,rgba(c,1),mat(244,0,230))}});at(L,18.5,-5.5,()=>{const q=new Path2D();q.addPath(poly(ngon(3,8,-TAU/4)));q.addPath(poly(ngon(3,8,TAU/4)));q.addPath(circle(0,0,2.4));ink(L,q,3,rgba(c,.4),mat(240,0,150));ink(L,q,1.25,rgba(c,1),mat(244,0,230))});
    ink(L,line([0,-18],[0,22]),2.2,'#3a2218');
    // sparks drifting up off the page
    for(const[x,y,r]of[[-41,-14,1.7],[-28,-33,2.1],[-6,-31,1.5],[14,-34,2.4],[33,-30,1.6],[42,-8,2],[41,14,1.4],[-42,12,1.5]]){const q=poly([[x,y-r*1.7],[x+r,y],[x,y+r*1.7],[x-r,y]]);fill(L,circle(x,y,r*2.1),rgba(c,.3),mat(200,0,120));fill(L,q,'#fff8ee',mat(240,0,240))}},76),at:[0,-10],motion:'bob',alpha:1}},
 glows:o=>[[0,0,1,arcLight(ARC[o.color||'violet'])]],
 place:'Above a lectern, in a library or study, at the centre of a ritual. Put the tome sprite in draw() (it sits 10 units up so the floor shadow shows). Does not block; one square.',
 make:(L,o)=>{const c=ARC[o.color||'violet'],g=L.a.createRadialGradient(0,6,0,0,6,40),m=L.m.createRadialGradient(0,6,0,0,6,40);
  g.addColorStop(0,rgba(c,.4));g.addColorStop(1,'#0000');
  m.addColorStop(0,'rgba(150,0,140,.4)');m.addColorStop(1,'#0000');fill(L,circle(0,6,40),g,m);
  ScenicBrush.softShadow(L,(()=>{const p=new Path2D();p.ellipse(4,8,28,14,0,0,TAU);return p})(),14,'#000a')}});

registerScenicProp('arcaneMirror',{cat:'magic',name:'Arcane mirror',desc:'A tall oval mirror standing on clawed feet between two turned posts, seen from above and tipped back a little, so that a band of its glass shows. The glass and the light it throws on the floor are a separate sprite.',
 params:{frame:{def:'gold',values:['gold','silver','black'],desc:'frame finish'},color:{def:'violet',values:Object.keys(ARC),desc:'light in the glass'}},
 n:2,box:[130,96],shade:[6,14],foot:[96,44],gallery:[{frame:'black',color:'emerald'},{frame:'silver',color:'azure'}],
 sprites:{glass:{make:o=>spriteLayer(130,150,L=>{const c=ARC[o.color||'violet'],p=new Path2D();p.ellipse(0,-3,29,8,0,0,TAU);
   // the light falls on the floor in front, widening away from the glass
   const beam=poly([[-24,8],[24,8],[50,68],[-50,68]]),b=L.a.createLinearGradient(0,6,0,66),bm=L.m.createLinearGradient(0,6,0,66);b.addColorStop(0,rgba(c.map(v=>v*.7+70),.62));b.addColorStop(1,rgba(c,0));bm.addColorStop(0,'rgba(120,40,150,.5)');bm.addColorStop(1,'rgba(120,40,150,0)');at(L,0,0,()=>{L.a.filter='blur('+6*Q+'px)';L.m.filter='blur('+6*Q+'px)';fill(L,beam,b,bm)});
   const g=L.a.createLinearGradient(-29,-10,29,6);g.addColorStop(0,rgb(c,.5));g.addColorStop(.35,rgb(c.map(v=>v*.6+105)));g.addColorStop(.6,rgb(c,.95));g.addColorStop(1,rgb(c,.36));fill(L,p,g,mat(216,220,190));
   clipTo(L,p,()=>{for(let i=0;i<9;i++){const x=rr(-28,28),q=new Path2D();q.moveTo(x,-13);q.bezierCurveTo(x+rr(-9,9),-6,x+rr(-9,9),0,x+rr(-6,6),7);L.a.save();L.a.filter='blur('+rr(.5,1.4)*Q+'px)';ink(L,q,rr(1.4,5),i%3?rgba(c.map(v=>v*.4+150),.36):rgba(c.map(v=>v*.12),.4));L.a.restore()}for(let i=0;i<12;i++)fill(L,circle(rr(-25,25),rr(-9,3),rr(.4,.9)),'#ffffffc0')});Finish.seam(L,p,3,rgba(c.map(v=>v*.1),.8))},77),motion:'pulse',alpha:.9}},
 glows:o=>[[0,14,1,arcLight(ARC[o.color||'violet'])]],
 place:'Against a wall, the wall at the top of the artwork, its centre about 48 units inside the wall line; or free-standing. Put the glass sprite at the same x,y while it shows a vision or opens a way: its light falls on the floor in front. Blocks the squares it stands in.',
 make:(L,o)=>{const fr={gold:TONE.gold.map((v,i)=>v*[.94,.88,.8][i]),silver:[150,172,208],black:[44,46,62]}[o.frame||'gold'],oval=(rx,ry,y)=>{const p=new Path2D();p.ellipse(0,y,rx,ry,0,0,TAU);return p};
  // trestle: a foot running front to back under each post, joined by a rail
  metal(L,line([-41,4],[41,4]),5,150,fr,'#ffe6b880');
  for(const s of[-1,1]){const f=smooth([[s*41-4,-22],[s*41+4,-22],[s*41+3.4,-8],[s*41+5,4],[s*41+4,18],[s*41+7,27],[s*41,31],[s*41-7,27],[s*41-4,18],[s*41-5,4],[s*41-3.4,-8]]);dropShadow(L,f,8);Finish.sheen(L,f,[s*41-7,-22,14,53],fr,170);for(const k of[-3,0,3])ink(L,line([s*41+k,30],[s*41+k*.8,25.4]),.8,'#1a0c08c0')}
  // the frame: its far, upper rim and the thickness of the near one
  ScenicBrush.tallShadow(L,0,-2,22,46);const back=oval(37,15.4,1.5);dropShadow(L,back,14);Finish.sheen(L,back,[-37,-14,74,31],fr.map(v=>v*.66),186,{ink:2});const rim=oval(36.4,14.4,-3);Finish.sheen(L,rim,[-36,-17,73,29],fr,238,{ink:1.7});
  for(let i=0;i<26;i++){const a=i/26*TAU,x=Math.cos(a)*32.8,y=-3+Math.sin(a)*11.4,t=Math.atan2(Math.cos(a)*11.4,-Math.sin(a)*32.8);at(L,x,y,()=>{const lf=smooth([[-3.8,0],[-1,-1.7],[4,0],[-1,1.7]]);fill(L,lf,rgb(fr.map(v=>v+18),.82+.5*Math.max(0,Math.cos(a+2.2))),mat(248,220));ink(L,lf,.6,'#1a0c08c0')},t)}
  const gl=oval(29.6,8.6,-3),g=L.a.createLinearGradient(-29,-11,29,6);for(const[k,v]of[[0,'#93a2b8'],[.24,'#4a566c'],[.4,'#7484a0'],[.56,'#2a3246'],[1,'#151a2a']])g.addColorStop(k,v);fill(L,gl,g,mat(196,250));clipTo(L,gl,()=>{for(const[x,l]of[[-12,6],[1,2]])fill(L,poly([[x-6,8],[x+4,-14],[x+4+l,-14],[x-6+l,8]]),'rgba(224,236,250,.2)')});Finish.seam(L,gl,3,'#05060cd0');Finish.ink(L,gl,1.2);
  // carved crest leaning over the far rim, with its ruby
  const cr=smooth([[-15,-13],[-12,-20],[-5,-20],[0,-25],[5,-20],[12,-20],[15,-13],[0,-11]]);dropShadow(L,cr,5);Finish.sheen(L,cr,[-15,-25,30,14],fr,252);for(const s of[-1,1])Finish.scroll(L,s*13,-15,3.6,fr,s,s>0?-2.4:-.7,250);fill(L,circle(0,-17.6,3),'#c82236',mat(252,250,60));ink(L,circle(0,-17.6,3),.9);fill(L,circle(-.9,-18.6,.8),'#ffd8d4');
  // posts, from above, and the pins the glass swings on
  for(const s of[-1,1]){metal(L,line([s*34,-3],[s*42,-3]),3,244,fr);for(const[r,k,h]of[[6.4,.8,236],[4.2,1.05,250],[2,1.35,254]]){const q=circle(s*42,-3,r);if(r>6)dropShadow(L,q,8);Finish.sheen(L,q,[s*42-r,-3-r,r*2,r*2],fr.map(v=>v*k),h,{ink:1})}}}});

registerScenicProp('portalDoorway',{cat:'magic',name:'Free-standing portal doorway',desc:'A carved free-standing stone lintel, twin jambs and stepped threshold with a glowing keystone and optional dark portal void.',
 params:{color:{def:'violet',values:Object.keys(ARC),desc:'keystone glow colour'},void:{def:true,values:[true,false],desc:'show the dark portal void in the threshold'}},
 n:2,box:[240,140],shade:[10,16],foot:[200,90],gallery:[{color:'azure',void:true},{color:'ember',void:false}],
 glows:o=>[[0,-34,.6,arcLight(ARC[o.color||'violet'])]],
 place:'At a ritual arrival point, planar dock or sanctum focus. Blocks movement through the jambs; 3.5 x 1.5 squares.',
 make:(L,o)=>{const col=ARC[o.color||'violet'];
  const th=slab(-92,-12,184,40,1.2,4);dropShadow(L,th,12);stone(L,th,-92,-12,184,40,[92,84,104],{top:150,ink:2.6});
  for(let i=0;i<5;i++)ink(L,line([-80+i*40,-8],[-80+i*40,26]),1.4,'#0a060c88',mat(120));
  if(o.void!==false){const v=box(-58,-14,116,34,3);fill(L,v,'#0d0618',mat(40,0,40));ink(L,v,2)}
  for(const x of[-76,76]){const q=[x-18,-40,36,62];dropShadow(L,slab(...q),12);stone(L,slab(...q,1.2,5),...q,[120,108,134],{top:226,ink:2.8,hatch:3,shine:30});
   for(let k=0;k<3;k++)ink(L,line([x-12,-26+k*18],[x+12,-26+k*18]),1.6,'#ffffff20',mat(240))}
  const li=slab(-100,-48,200,28,1.2,5);dropShadow(L,li,14);stone(L,li,-100,-48,200,28,[134,120,148],{top:242,ink:3,hatch:4,shine:40});
  for(let i=0;i<9;i++){const x=-84+i*21;if(Math.abs(x)<16)continue;engrave(L,poly([[x,-40],[x+6,-34],[x,-28],[x-6,-34]]),1.4)}
  const k=poly([[-14,-50],[14,-50],[9,-18],[-9,-18]]);stone(L,k,-14,-50,28,32,[152,138,164],{top:248,ink:2.4});
  fill(L,circle(0,-34,6.5),rgb(col),mat(242,230,255));ink(L,circle(0,-34,6.5),1.6);fill(L,circle(-2,-36,2),'#ffffffd0')}});

registerScenicProp('arcaneFracture',{cat:'magic',name:'Arcane energy fracture',desc:'A branching glowing floor fissure leaking raw arcane energy through cracked stonework.',
 params:{color:{def:'violet',values:Object.keys(ARC),desc:'energy glow colour'}},
 n:4,box:[190,110],turn:TAU,shade:null,foot:[140,70],gallery:[{color:'azure'},{color:'ember'}],
 glows:o=>[[0,0,.5,arcLight(ARC[o.color||'violet'])]],
 place:'Radiating from an unstable engine, portal ring or planar rift. Flat on the floor; does not block movement.',
 make:(L,o)=>{const col=ARC[o.color||'violet'];
  const branch=(x,y,len,ang,w,depth)=>{
   let px=x,py=y,a=ang;const pts=[[x,y]];
   for(let d=0;d<len;d+=rr(14,24)){a+=rr(-.38,.38);px+=Math.cos(a)*18;py+=Math.sin(a)*18;pts.push([px,py])}
   const p=line(...pts);
   ink(L,p,w+4,'#0d0716',mat(50));
   ink(L,p,w,rgb(col,1.05),mat(150,120,255));
   ink(L,p,w*.4,'#f3e6ff',mat(160,140,255));
   if(depth>0&&pts.length>2){const k=pts[(pts.length/2)|0];branch(k[0],k[1],len*.45,a+rr(.55,1.0)*(R()<.5?-1:1),w*.65,depth-1)}
  };
  branch(-66,rr(-6,6),130,rr(-.12,.12),3.2,2)}});
