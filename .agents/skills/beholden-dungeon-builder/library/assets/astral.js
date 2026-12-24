/* ============================================================================
   ASTRAL SEA  (library/assets/astral.js)
   Pools between planes, drifting rock, and the fittings of ships and docks that
   sail the silver void. ARC, cbOrb and rgba come from magic.js. 60 units = 5 ft.
   ========================================================================== */
const ASTRAL_POOL={silver:[120,146,190],black:[70,52,110],blue:[70,130,255],red:[236,76,58],gold:[248,200,84],green:[70,200,120],violet:[170,96,240]};
/* a four-pointed star with a soft heart, as the astral ships and lamps carry */
const astralStar=(r,k=.26,a=-TAU/4)=>poly(ngon(8,r,a).map(([x,y],i)=>i%2?[x*k,y*k]:[x,y]));

registerScenicProp('colorPool',{cat:'astral',name:'Astral color pool',desc:'A shimmering disc of coloured light hanging flat in the void: a way into another plane, its colour telling which.',
 params:{color:{def:'silver',values:Object.keys(ASTRAL_POOL),desc:'the plane beyond, as your table decides it'}},
 n:3,box:150,turn:TAU,shade:null,foot:[120,120],gallery:[{color:'violet'},{color:'gold'}],
 sprites:{surface:{make:o=>spriteLayer(130,130,L=>{const c=ASTRAL_POOL[o.color||'silver'];
   for(let k=0;k<3;k++)for(let i=0;i<4;i++){const q=[],a0=i/4*TAU+k*.5;for(let j=0;j<=16;j++){const u=j/16,a=a0+u*2.6,r=54-u*46-k*3;q.push([Math.cos(a)*r,Math.sin(a)*r])}ink(L,line(...q),3.4-k,rgba(c.map(v=>v*.55+115),.34-.06*k),mat(150,120,150))}
   for(let i=0;i<34;i++){const a=R()*TAU,d=Math.sqrt(R())*52;fill(L,circle(Math.cos(a)*d,Math.sin(a)*d,rr(.5,1.5)),'#ffffffc8',mat(160,60,255))}},91),motion:'spin',alpha:.85}},
 glows:o=>[[0,0,1.3,arcLight(ASTRAL_POOL[o.color||'silver'])]],
 place:'Floating in the Astral Sea, at the end of a voyage, in a planar sanctum. Turn the surface sprite slowly in draw(). Two squares; stepping in crosses over.',
 make:(L,o)=>{const c=ASTRAL_POOL[o.color||'silver'],lite=c.map(v=>v*.5+128),edge=smooth(ngon(22,57,R()*TAU).map(([x,y])=>[x*rr(.975,1.03),y*rr(.975,1.03)]));
  const halo=L.a.createRadialGradient(0,0,44,0,0,73);halo.addColorStop(0,rgba(c,.6));halo.addColorStop(1,rgba(c,0));fill(L,circle(0,0,73),halo);
  const g=L.a.createRadialGradient(-8,-10,2,0,0,58);g.addColorStop(0,rgb(c.map(v=>v*.35+160)));g.addColorStop(.3,rgb(c,1));g.addColorStop(.72,rgb(c,.5));g.addColorStop(1,rgb(c,.24));
  const m=L.m.createRadialGradient(0,0,0,0,0,58);m.addColorStop(0,mat(96,230,170));m.addColorStop(.7,mat(118,230,80));m.addColorStop(1,mat(150,200,60));fill(L,edge,g,m);
  clipTo(L,edge,()=>{for(let arm=0;arm<3;arm++){const a0=arm/3*TAU+R();for(let k=0;k<7;k++){const q=[],off=k*.12;for(let j=0;j<=22;j++){const u=j/22,a=a0+off+u*3.4,r=(60-u*56)*(1+.03*Math.sin(u*20+k));q.push([Math.cos(a)*r,Math.sin(a)*r])}ink(L,line(...q),rr(1,4.6)*(1-k*.08),k%3===1?rgba(c.map(v=>v*.18),.42):rgba(lite,rr(.12,.42)))}}
   for(let i=0;i<46;i++){const a=R()*TAU,d=Math.sqrt(R())*54;fill(L,circle(Math.cos(a)*d,Math.sin(a)*d,rr(.4,1.3)),rgba([255,255,255],rr(.4,.95)),mat(150,60,240))}});
  // the rim: light gathered to a bright, broken thread
  ink(L,edge,5.4,rgba(c,.5),mat(170,200,170));ink(L,edge,2.4,rgb(lite),mat(206,210,230));for(let i=0;i<9;i++){const a=R()*TAU,l=rr(.12,.4);ink(L,arcLine(0,0,rr(60,65),a,a+l),rr(.8,1.8),rgba(lite,.7),mat(150,60,200))}
  fill(L,astralStar(15,.2),'#ffffffd0',mat(180,60,255));fill(L,circle(0,0,5),'#ffffff',mat(190,60,255))}});

registerScenicProp('astralRock',{cat:'astral',name:'Drifting astral rock',desc:'A broken island of dark stone adrift in the void, veined with starlight and grown with crystals; its flat crown bears the weight of a traveller.',
 params:{glow:{def:'azure',values:['none',...Object.keys(ARC)],desc:'veins and crystals'},r:{def:90,min:50,max:160,desc:'radius'}},
 n:4,box:o=>(o.r||90)*2.7,turn:TAU,shade:null,foot:[180,180],gallery:[{glow:'violet',r:60},{glow:'none',r:120}],
 glows:o=>o.glow==='none'?[]:[[0,0,.8,arcLight(ARC[o.glow||'azure'])]],
 place:'Over a void floor, as stepping stones between ships, or in fields to steer through. The void shows round it, so it casts no shadow. About 3 squares across at r 90.',
 make:(L,o)=>{const r=o.r||90,col=o.glow==='none'?null:ARC[o.glow||'azure'],c=pick([[88,82,104],[78,80,100],[96,86,100]]),n=17,sp=ngon(n,1,R()).map(([x,y])=>{const k=rr(.86,1.08);return[x*k,y*k*.92]}),ring=(k,j=0)=>poly(sp.map(([x,y])=>[x*r*k+rr(-j,j),y*r*k+rr(-j,j)]));
  // flanks fall away into the dark in three broken ledges
  for(const[k,b,top]of[[1.06,.34,92],[.95,.5,126],[.82,.72,160]]){const p=ring(k,r*.035);stone(L,p,-r*k*1.1,-r*k,r*2.2*k,r*2*k,c.map(v=>v*b),{top,ink:2.4,hatch:r*.12|0});
   clipTo(L,p,()=>{for(const[x,y]of sp)ink(L,line([x*r*k*.72,y*r*k*.72],[x*r*k*1.15,y*r*k*1.15]),rr(1,2.2),'#0c0a1470',mat(top-36,10))})}
  const crown=ring(.68,r*.03);stone(L,crown,-r*.76,-r*.7,r*1.52,r*1.4,c.map(v=>v*1.02),{top:196,ink:2,hatch:r*.16|0});
  for(let i=0;i<4;i++){const a=R()*TAU,d=R()*r*.35;crack(L,Math.cos(a)*d,Math.sin(a)*d,r*rr(.25,.45),a)}
  if(col)clipTo(L,crown,()=>{for(let i=0;i<5;i++){const a=i/5*TAU+R(),q=[[Math.cos(a)*r*rr(.1,.3),Math.sin(a)*r*rr(.1,.3)]];let t=a;for(let j=0;j<5;j++){const u=q[q.length-1];t+=rr(-.6,.6);q.push([u[0]+Math.cos(t)*r*.15,u[1]+Math.sin(t)*r*.15])}ink(L,line(...q),4.6,rgba(col,.22));ink(L,line(...q),1.7,rgb(col.map(v=>v*.7+70)),mat(170,120,230))}});
  // crystals in two or three clumps near the edge of the crown
  for(let k=0;k<3;k++){const a=k/3*TAU+rr(-.5,.5),x=Math.cos(a)*r*.6,y=Math.sin(a)*r*.55,cc=col||[150,146,172];fill(L,ScenicBrush.blobPath(x,y,r*.17,8,.2),'#0a081490',mat(150,10));for(let i=0;i<6;i++){const t=a+(i-2.5)*.62+rr(-.2,.2),l=r*(.36-Math.abs(i-2.5)*.055)*rr(.85,1.1),w=l*.24,e=[x+Math.cos(t)*l,y+Math.sin(t)*l],b1=[x+Math.cos(t+1.57)*w,y+Math.sin(t+1.57)*w],b2=[x+Math.cos(t-1.57)*w,y+Math.sin(t-1.57)*w],m1=[lerp(b1[0],e[0],.68),lerp(b1[1],e[1],.68)],m2=[lerp(b2[0],e[0],.68),lerp(b2[1],e[1],.68)],p=poly([b1,m1,e,m2,b2]);
    fill(L,p,rgb(cc,rr(.62,.95)),mat(232,220,col?120:0));fill(L,poly([[x,y],b1,m1,e]),'#ffffff48');ink(L,p,1.3,rgb(cc,.2))}}
  // crumbs that have not quite left it
  for(let i=0;i<9;i++){const a=R()*TAU,d=r*rr(1.13,1.28),s=r*rr(.02,.055),p=poly(ngon(6,s,R()).map(([x,y])=>[x*rr(.8,1.2)+Math.cos(a)*d,y*rr(.8,1.2)+Math.sin(a)*d*.92]));fill(L,p,rgb(c,rr(.5,.9)),mat(130,20));ink(L,p,1.2)}}});

registerScenicProp('spelljammingHelm',{cat:'astral',name:'Spelljamming helm',desc:'The ornate chair from which a spellcaster steers a ship through wildspace: swept silver wings, a star chart underfoot and an arc of light behind the head.',
 params:{glow:{def:'azure',values:Object.keys(ARC),desc:'light of the helm'},color:{def:'blue',values:['blue','violet','crimson','green','white'],desc:'upholstery'}},
 n:2,box:[170,170],shade:[10,16],foot:[110,110],gallery:[{glow:'violet',color:'violet'},{glow:'ember',color:'crimson'}],
 sprites:{halo:{make:o=>spriteLayer(150,150,L=>{const c=ARC[o.glow||'azure'];ink(L,circle(0,0,60),1.5,rgba(c,.6),mat(200,0,255));for(let i=0;i<12;i++){const a=i/12*TAU;cbRune(L,Math.cos(a)*66,Math.sin(a)*66,7,c,a+TAU/4)}for(let i=0;i<4;i++)at(L,Math.cos(i*TAU/4)*60,Math.sin(i*TAU/4)*60,()=>fill(L,astralStar(8),rgb(c.map(v=>v*.5+128)),mat(210,0,255)))},92),motion:'spin',alpha:.8}},
 glows:o=>[[0,-22,1.1,arcLight(ARC[o.glow||'azure'])]],
 place:'Amidships or on the aft deck, facing the bow: the caster looks towards the bottom of the artwork. Turn the halo sprite in draw() while someone is attuned. Blocks movement; 1.5 squares.',
 make:(L,o)=>{const col=ARC[o.glow||'azure'],c=({blue:[44,70,132],violet:[86,46,120],crimson:[132,34,44],green:[46,92,62],white:[206,200,190]})[o.color||'blue'],disc=circle(0,0,55),sv=TONE.silver;
  dropShadow(L,disc,14);fill(L,disc,'#141a30',mat(150,150));
  clipTo(L,disc,()=>{const g=L.a.createRadialGradient(0,0,8,0,0,55);g.addColorStop(0,rgba(col,.42));g.addColorStop(1,rgba(col,0));fill(L,disc,g);for(let i=0;i<60;i++){const a=R()*TAU,d=rr(14,49);fill(L,circle(Math.cos(a)*d,Math.sin(a)*d,rr(.4,1.1)),'#e8f0ffc0',mat(156,60,190))}
   for(const r of[32,42])ink(L,circle(0,0,r),.9,'#b8c4e080',mat(168,180));for(let i=0;i<8;i++){const a=i/8*TAU+.2;ink(L,line([Math.cos(a)*24,Math.sin(a)*24],[Math.cos(a)*49,Math.sin(a)*49]),.8,'#b8c4e060')}});
  metal(L,circle(0,0,52),5,214,sv,'#ffffffb0');for(let i=0;i<8;i++){const a=i/8*TAU+TAU/16;at(L,Math.cos(a)*52,Math.sin(a)*52,()=>{fill(L,astralStar(6.4,.34),rgb(TONE.gold),mat(236,220));ink(L,astralStar(6.4,.34),.8)},a)}
  // swept wings that carry the arm rests
  for(const s of[-1,1])for(let i=2;i>=0;i--){const q=smooth([[s*17,-16+i*9],[s*(38-i*4),-32+i*13],[s*(50-i*7),-20+i*15],[s*(40-i*6),-2+i*12],[s*(26-i*1),6+i*10],[s*17,2+i*9]]);dropShadow(L,q,5);ScenicBrush.metalFill(L,q,sv,{b:[s*30-22,-34,44,60],top:206+(2-i)*12,ink:1.5,k:.72+(2-i)*.12});ink(L,line([s*20,-9+i*9],[s*(43-i*6),-20+i*14]),1.1,'#3a425c')}
  const seat=box(-19,-18,38,42,8);dropShadow(L,seat,8);wood(L,seat,-19,-18,38,42,TONE.darkwood[0],{top:206,ink:2,knots:0});
  const pad=box(-15,-13,30,33,6);cloth(L,pad,-15,-13,30,33,c,70);const g=L.a.createRadialGradient(-2,0,2,0,3,24);g.addColorStop(0,'#ffffff48');g.addColorStop(.5,'#ffffff00');g.addColorStop(1,'#00000088');fill(L,pad,g);const m=L.m.createRadialGradient(0,3,2,0,3,22);m.addColorStop(0,mat(218,40));m.addColorStop(1,mat(184,14));fill(L,pad,null,m);ink(L,pad,1.5);
  for(const s of[-1,1]){const a=box(s*20-4,-12,8,34,4);dropShadow(L,a,4);ScenicBrush.metalFill(L,a,sv,{b:[s*20-4,-12,8,34],top:236,ink:1.5});cbOrb(L,s*20,18,5,col)}
  // the head: an arched back with a crystal star
  const back=smooth([[-26,-18],[-30,-32],[-18,-40],[0,-45],[18,-40],[30,-32],[26,-18],[0,-23]]);dropShadow(L,back,9);ScenicBrush.metalFill(L,back,sv,{b:[-30,-45,60,28],top:244,ink:2.2,k:.86});ink(L,smooth([[-20,-23],[-23,-32],[-13,-36],[0,-40],[13,-36],[23,-32],[20,-23],[0,-28]]),1.5,rgb(TONE.gold),mat(248,220));
  fill(L,circle(0,-32,10),rgba(col,.45));at(L,0,-32,()=>{const q=astralStar(11,.34);fill(L,q,rgb(col.map(v=>v*.5+120)),mat(252,220,255));ink(L,q,1.1,rgb(col,.3));fill(L,circle(0,0,2.4),'#ffffff',mat(253,120,255))})}});

registerScenicProp('starLantern',{cat:'astral',name:'Star lantern',desc:'A ship or dock lantern of silver ribs around a captive star, on a post or a swept bracket.',
 params:{mount:{def:'post',values:['post','bracket'],desc:'standing on a pier, or fixed to a rail at the top of the artwork'},glow:{def:'azure',values:Object.keys(ARC),desc:'light'}},
 n:2,box:[90,110],shade:[8,16],foot:[30,30],gallery:[{mount:'bracket'},{glow:'violet'}],
 glows:o=>[[0,o.mount==='bracket'?12:0,1,arcLight(ARC[o.glow||'azure'])]],
 place:'Piers, gangways, the bow and stern of astral ships. Its light is a fixture. bracket: the plate at the top sits on the rail. Under one square.',
 make:(L,o)=>{const col=ARC[o.glow||'azure'],sv=TONE.silver,y=o.mount==='bracket'?12:0;
  if(o.mount==='bracket'){const pl=box(-9,-36,18,8,2);dropShadow(L,pl,5);ScenicBrush.metalFill(L,pl,TONE.iron,{b:[-9,-36,18,8],top:196,ink:1.6});for(const x of[-5.5,5.5])fill(L,circle(x,-32,1.4),'#d8dce4',mat(220,220));
   const arm=new Path2D();arm.moveTo(0,-30);arm.lineTo(0,2);iron(L,arm,4.2,214);for(const s of[-1,1]){const q=new Path2D();q.moveTo(0,-26);q.bezierCurveTo(s*14,-26,s*13,-12,s*4,-13);iron(L,q,2,206)}
  }else{ScenicBrush.tallShadow(L,0,0,8,58);const b=poly(ngon(8,16,TAU/16));dropShadow(L,b,9);stone(L,b,-16,-16,32,32,[92,94,112],{top:140,ink:2.2,hatch:1})}
  at(L,0,y,()=>{const h=L.a.createRadialGradient(0,0,8,0,0,30);h.addColorStop(0,rgba(col,.55));h.addColorStop(1,rgba(col,0));fill(L,circle(0,0,30),h);
   const p=poly(ngon(8,14,TAU/16));dropShadow(L,p,6);const g=L.a.createRadialGradient(0,0,0,0,0,14);g.addColorStop(0,'#ffffff');g.addColorStop(.35,rgb(col.map(v=>v*.5+128)));g.addColorStop(1,rgb(col,.5));fill(L,p,g,mat(224,220,240));
   fill(L,astralStar(12,.3),'#ffffffd8',mat(236,120,255));for(let i=0;i<8;i++){const a=i/8*TAU+TAU/16;ink(L,line([Math.cos(a)*4,Math.sin(a)*4],[Math.cos(a)*14.5,Math.sin(a)*14.5]),2.8,INK,mat(236));ink(L,line([Math.cos(a)*4,Math.sin(a)*4],[Math.cos(a)*14.5,Math.sin(a)*14.5]),1.3,rgb(sv),mat(250,230))}
   metal(L,p,2.4,240,sv,'#ffffffb0');const k=circle(0,0,4.4);ScenicBrush.metalFill(L,k,TONE.gold,{b:[-5,-5,10,10],top:254,ink:1.1,k:1.1})})}});

registerScenicProp('deckBallista',{cat:'astral',name:'Deck ballista',desc:'A ship\'s ballista on an iron turntable: laminated bow arms, a bronze-shod slide, twin windlass cranks and a bolt as long as a man.',
 params:{loaded:{def:true,values:[true,false],desc:'a bolt on the slide'}},
 n:3,box:[180,190],shade:[9,15],foot:[130,150],gallery:[{loaded:false}],
 place:'On the fore or aft deck, or a tower top, clear of the rail. It aims at the bottom of the artwork: turn it with rot. Its crew stands behind it. Blocks movement; 2 squares; half cover.',
 make:(L,o)=>{const w=pick(TONE.wood),dw=pick(TONE.darkwood),ring=circle(0,4,36);dropShadow(L,ring,12);
  wood(L,ring,-36,-32,72,72,dw,{top:140,ink:2.2,knots:0});iron(L,circle(0,4,32),4,186);for(let i=0;i<10;i++){const a=i/10*TAU;fill(L,circle(Math.cos(a)*32,4+Math.sin(a)*32,1.7),'#d0d4de',mat(214,220))}
  for(const s of[-1,1]){const q=poly([[s*6,-30],[s*13,-30],[s*24,30],[s*16,34]]);dropShadow(L,q,6);wood(L,q,s<0?-24:6,-30,18,64,w,{top:178,ink:1.8,knots:0})}
  // slide, long axis down the artwork
  const sl=box(-8,-70,16,134,2);dropShadow(L,sl,10);wood(L,sl,-8,-70,16,134,w.map(v=>v*1.08),{top:214,ink:2.1,knots:.2});fill(L,box(-2.6,-66,5.2,128),'#1a0f0a',mat(168));for(const y of[-52,-18,16,50]){const q=box(-9.5,y,19,5,1);ScenicBrush.metalFill(L,q,TONE.bronze,{b:[-9,y,19,5],top:230,ink:1.2})}
  // bow: two laminated arms swept back from torsion drums
  for(const s of[-1,1]){const a=smooth([[s*14,33],[s*40,31],[s*66,17],[s*76,2],[s*72,0],[s*58,13],[s*38,23],[s*14,25]]);dropShadow(L,a,9);wood(L,a,s<0?-76:14,0,62,33,w.map((v,i)=>v*[1.18,1.02,.86][i]),{top:226,ink:2.1,knots:0});ink(L,smooth([[s*18,29],[s*40,27],[s*62,15],[s*72,4],[s*62,15],[s*40,27]]),1.3,'#ffe0a868');
   for(const u of[.32,.58,.82]){const x=s*lerp(16,74,u),y=lerp(30,2,u*u);ink(L,line([x-s*2,y-6],[x+s*3,y+6]),3.4,INK,mat(236));ink(L,line([x-s*2,y-6],[x+s*3,y+6]),2,'#b49a6c',mat(240,20))}
   const d=circle(s*16,29,9.5);dropShadow(L,d,6);ScenicBrush.metalFill(L,d,TONE.bronze,{b:[s*16-10,19,20,20],top:240,ink:1.8});for(let i=0;i<4;i++)ink(L,line([s*16-5+i*3.3,24],[s*16-5+i*3.3,34]),1.5,'#d8c49a',mat(246,20));ink(L,circle(s*16,29,6),1)}
  const drawn=o.loaded!==false,ny=drawn?-34:6;for(const s of[-1,1]){ink(L,line([s*74,2],[0,ny]),2.8,INK,mat(224));ink(L,line([s*74,2],[0,ny]),1.5,'#e0cfa6',mat(228,30))}
  const nut=box(-6,ny-7,12,9,2);ScenicBrush.metalFill(L,nut,TONE.iron,{b:[-6,ny-7,12,9],top:238,ink:1.4});
  if(drawn){const b=box(-2,ny,4,100,1);dropShadow(L,b,5);wood(L,b,-2,ny,4,100,[168,132,86],{top:242,ink:1.3,knots:0});const h=poly([[0,ny+118],[6.4,ny+100],[2.6,ny+97],[-2.6,ny+97],[-6.4,ny+100]]);ScenicBrush.metalFill(L,h,TONE.iron,{b:[-6,ny+97,13,21],top:250,ink:1.5,k:1.15});for(const s of[-1,1]){const f=poly([[s*2,ny+4],[s*7,ny+1],[s*7,ny+16],[s*2,ny+22]]);fill(L,f,'#b83a34',mat(244,20));ink(L,f,1.1)}}
  // windlass across the tail
  const ax=line([-27,-60],[27,-60]);iron(L,ax,4.4,226);const dr=box(-11,-66,22,12,3);wood(L,dr,-11,-66,22,12,dw.map(v=>v*1.3),{top:236,ink:1.6,knots:0});for(let i=0;i<6;i++)ink(L,line([-8+i*3.2,-65],[-8+i*3.2,-55]),1.7,'#cdb688',mat(242,20));
  for(const s of[-1,1])at(L,s*28,-60,()=>{for(let i=0;i<2;i++){const a=i*TAU/4+.5;iron(L,line([Math.cos(a)*-10,Math.sin(a)*-10],[Math.cos(a)*10,Math.sin(a)*10]),2.4,240)}fill(L,circle(0,0,3),'#c8ccd6',mat(250,220));ink(L,circle(0,0,3),1)})}});
