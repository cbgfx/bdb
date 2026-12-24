/* ---- Natural cavern formations -------------------------------------------------------------
   Seen from above with the light from the upper left. Cones and domes carry painted form, so they
   are not turned (turn 0); their cast shadows fall the same way on every placement. */
const CAVE={limestone:[[188,176,156],[176,166,150],[196,184,162]],dark:[[96,90,100],[86,82,94],[104,96,104]],ochre:[[178,138,96],[166,128,90],[188,148,104]]};
const GEM={azure:[110,180,255],amethyst:[176,110,240],emerald:[80,210,150],amber:[250,170,70],rose:[250,130,170]};

/* one tapering cone, seen from above: stacked rings climbing toward a tip that leans to the light */
function cbCone(L,x,y,r,c,o={}){
 const lean=o.lean??.2,tx=x-r*lean,ty=y-r*lean*1.3,base=ScenicBrush.blobPath(x,y,r,12,.1);
 const g=L.a.createRadialGradient(tx-r*.15,ty-r*.15,r*.05,x,y,r*1.05);g.addColorStop(0,rgb(c,1.5));g.addColorStop(.5,rgb(c,1.02));g.addColorStop(1,rgb(c,.55));
 const h=L.m.createRadialGradient(tx,ty,0,x,y,r);h.addColorStop(0,mat(255,140));h.addColorStop(1,mat(160,50));fill(L,base,g,h);
 clipTo(L,base,()=>{const n=o.ridges||14;for(let i=0;i<n;i++){const a=i/n*TAU+rr(-.12,.12),e=[x+Math.cos(a)*r*1.05,y+Math.sin(a)*r*1.05],lit=Math.cos(a+2.4)>0;
   ink(L,line([tx,ty],[(tx+e[0])/2+rr(-2,2),(ty+e[1])/2+rr(-2,2)],e),rr(1,2),lit?'#fff6e440':'#1a101840',mat(lit?220:150,lit?160:40))}
  ink(L,ScenicBrush.blobPath((x+tx)/2,(y+ty)/2,r*.55,10,.08),1,'#1a101830')});
 ink(L,base,o.ink||1.6);fill(L,circle(tx,ty,Math.max(1.4,r*.09)),'#fffaf0e0',mat(255,255));   // wet tip
}

registerScenicProp('stalagmite',{cat:'cavern',name:'Stalagmite',desc:'A rising mineral cone, alone or in a small cluster, on a flowstone skirt.',
 params:{tone:{def:'limestone',values:Object.keys(CAVE),desc:'mineral colour'}},n:6,box:120,shade:[9,14],foot:[60,60],gallery:[{tone:'dark'},{tone:'ochre'}],
 place:'Cave floors, in clusters of two or three near walls and pools. Blocks movement; one square. Pair with stalactites overhead.',
 make:(L,o)=>{const tones=CAVE[o.tone||'limestone'],n=1+(R()*3|0),cones=[[0,0,rr(20,26)]];
  for(let i=1;i<n;i++){const a=R()*TAU,d=rr(18,26);cones.push([Math.cos(a)*d,Math.sin(a)*d*.8,rr(9,15)])}
  const skirt=smooth(cones.flatMap(([x,y,r])=>ngon(7,r*1.45,R()*TAU).map(([u,v])=>[x+u,y+v])).sort((p,q)=>Math.atan2(p[1],p[0])-Math.atan2(q[1],q[0])));
  for(const[x,y,r]of cones)ScenicBrush.tallShadow(L,x,y,r,r*2.2);
  fill(L,skirt,rgb(pick(tones),.62),mat(146,40));ink(L,skirt,1.4,'#1a121c99');
  for(const[x,y,r]of cones.sort((p,q)=>p[2]-q[2]))cbCone(L,x,y,r,pick(tones))}});

registerScenicProp('stalactites',{cat:'cavern',name:'Stalactites (overhead)',desc:'Ceiling formations. The map shows only the wet drip marks on the floor; the hanging cones are a separate overhead sprite drawn above tokens.',
 params:{tone:{def:'limestone',values:Object.keys(CAVE),desc:'mineral colour'}},n:4,box:150,turn:TAU,foot:[120,120],
 sprites:{overhead:{make:o=>spriteLayer(160,160,L=>{const tones=CAVE[o.tone||'limestone'];for(let i=0;i<8;i++){const a=R()*TAU,d=rr(0,48),x=Math.cos(a)*d,y=Math.sin(a)*d,r=rr(8,16);cbCone(L,x,y,r,pick(tones).map(v=>Math.min(255,v*1.35)),{lean:.1,ridges:10,ink:1})}},91),at:[0,0],motion:'still',alpha:.8}},
 place:'Over open cave floor. Paint the drip marks with the map; put(\'stalactites.overhead\',x,y,{alpha:.7}) in draw() so tokens pass beneath. Does not block movement.',
 make:(L,o)=>{for(let i=0;i<10;i++){const a=R()*TAU,d=rr(0,50),x=Math.cos(a)*d,y=Math.sin(a)*d,r=rr(4,9),p=ScenicBrush.blobPath(x,y,r*1.6,9,.25);
   fill(L,p,'#0a0a1430','rgba(136,170,0,.19)');fill(L,circle(x,y,r*.5),'#dfe8ea50','rgba(146,255,0,.31)');ink(L,circle(x,y,r*.75),.8,'#eef2ee50','rgba(150,150,0,.31)')}}});

registerScenicProp('cavePillar',{cat:'cavern',name:'Cave column',desc:'A stalagmite grown into the ceiling: a fluted column on spreading skirts of flowstone, broken through at the top, where it met the ceiling.',
 params:{tone:{def:'limestone',values:Object.keys(CAVE),desc:'mineral colour'}},n:4,box:180,shade:[16,24],foot:[110,110],
 place:'Free-standing in large caverns, or at a passage edge. Blocks movement and sight: give it occludeRun or a hit circle if it matters. Two squares.',
 make:(L,o)=>{const tones=CAVE[o.tone||'limestone'],c=pick(tones),R0=rr(46,52);ScenicBrush.tallShadow(L,0,0,R0*.7,R0*2.4);
   // seen from above: uneven terraces of flowstone stepping up and inward, their rims dripping, to a shaft cut through where the ceiling would be
   const a0=R()*TAU,lean=(r,j,k)=>smooth(Array.from({length:16},(_,i)=>{const a=i/16*TAU,d=r*(1+.09*Math.sin(2*a+a0)+.06*Math.sin(3*a-a0*2+k)+rr(-j,j));return[Math.cos(a)*d-k*2.2,Math.sin(a)*d-k*2.8]}));
   const step=(r,k,v,top,drop)=>{const p=lean(r,.045,k),x=-k*2.2,y=-k*2.8;dropShadow(L,p,drop);fill(L,p,rgb(c,v),mat(top,60));clipTo(L,p,()=>{
     // flat light on the upper left, flat shade on the lower right
     L.a.save();L.a.translate(-r*.13,-r*.16);const e=box(-200,-200,400,400);e.addPath(lean(r*.98,.03,k));L.a.fillStyle='rgba(26,12,30,.27)';L.a.fill(e,'evenodd');L.a.restore();
     // flutes: short uneven runs down from the rim, some with a lit edge
     for(let i=0,g=0,b=0;i<r*.36;i++){if(!g--){g=1+(R()*4|0);b=R()*TAU}b+=rr(.09,.17);const a=b,l=r*rr(.05,.24),q=line([x+Math.cos(a)*r*1.12,y+Math.sin(a)*r*1.12],[x+Math.cos(a+rr(-.04,.04))*(r*.99-l),y+Math.sin(a)*(r*.99-l)]);ink(L,q,rr(1.1,2.1),'#1a1016b8',mat(top-26,20));if(Math.cos(a+2.3)>.1){L.a.save();L.a.translate(1.7,.9);ink(L,q,1,'rgba(255,242,214,.4)');L.a.restore()}}
     for(let i=0;i<r/4;i++){const a=R()*TAU,d=r*Math.sqrt(R())*.9;fill(L,circle(x+Math.cos(a)*d,y+Math.sin(a)*d,rr(.7,1.6)),R()<.6?'#1a101680':rgb(c,1.3))}});ink(L,p,2.1)};
   step(R0*1.2,0,.64,132,8);step(R0*.95,1,.82,162,7);step(R0*.73,2,.98,192,8);
   const X=-7,Y=-9,p=lean(R0*.5,.03,3.2),g=ScenicBrush.blobPath(X,Y,R0*.4,14,.05);dropShadow(L,p,15);fill(L,p,rgb(c,.76),mat(236,40));ink(L,p,2);
   // the break: facets of pale, crystalline rock, never rings
   const f=poly(ngon(9,R0*.41,R()*TAU).map(v=>[X+v[0]*rr(.84,1.1),Y+v[1]*rr(.84,1.1)]));fill(L,f,rgb(c,1.14),mat(250,70));clipTo(L,f,()=>{const u=[X+rr(-5,5),Y+rr(-5,5)],w=ngon(5,R0*.6,R()*TAU).map(v=>[X+v[0],Y+v[1]]);w.forEach((v,k)=>{const z=w[(k+1)%5],a=Math.atan2((v[1]+z[1])/2-Y,(v[0]+z[0])/2-X),q=poly([u,v,z]);fill(L,q,Math.cos(a+2.3)>0?'rgba(255,246,226,.26)':'rgba(30,14,32,.24)');ink(L,line(u,v),1.2,'#1a1016a0')});for(let k=0;k<7;k++){const x=X+rr(-15,15),y=Y+rr(-15,15),r=rr(1,2.2);fill(L,poly([[x,y-r*1.5],[x+r,y],[x,y+r*1.5],[x-r,y]]),'#fffaf0c0',mat(255,250))}});ink(L,f,1.5)}});

registerScenicProp('flowstone',{cat:'cavern',name:'Flowstone',desc:'A sheet of mineral poured across the floor in rows of scalloped terraces, wet and glistening.',
 params:{tone:{def:'limestone',values:Object.keys(CAVE),desc:'mineral colour'}},n:4,box:[210,170],turn:TAU,mirror:true,foot:[170,130],
 place:'Against cave walls or spilling from a column. It does not block; treat it as slippery or difficult terrain if you wish. About 3 x 2 squares.',
 make:(L,o)=>{const tones=CAVE[o.tone||'limestone'],c=pick(tones);
  const out=smooth(Array.from({length:22},(_,i)=>{const a=i/22*TAU,rx=86*rr(.86,1.04),ry=62*rr(.82,1.06);return[Math.cos(a)*rx,Math.sin(a)*ry+Math.max(0,Math.sin(a))*rr(0,10)]}));
  dropShadow(L,out,8);const g=L.a.createLinearGradient(0,-66,0,70);g.addColorStop(0,rgb(c,1.18));g.addColorStop(1,rgb(c,.7));fill(L,out,g,mat(178,80));
  clipTo(L,out,()=>{for(let y=-56;y<70;y+=rr(17,23)){const f=(y+60)/130;let x=-100;const pts=[[x,y]];
    while(x<100){const w=rr(28,46),d=rr(8,14);pts.push([x+w*.5,y+d]);pts.push([x+w,y]);x+=w}
    const lip=new Path2D();lip.moveTo(...pts[0]);for(let i=1;i+1<pts.length;i+=2)lip.quadraticCurveTo(...pts[i],...pts[i+1]);
    L.a.save();L.a.translate(0,2.6);ink(L,lip,3,'#20141a55');L.a.restore();L.a.save();L.a.translate(0,-2);ink(L,lip,2.6,rgb(c,1.3-f*.2),mat(214-f*30,210));L.a.restore();ink(L,lip,1.4,'#1a121c80',mat(150));ink(L,lip,.8,'#fffaf0b0',mat(240,255))}
   for(let i=0;i<40;i++){const x=rr(-80,80),y=rr(-55,60);fill(L,circle(x,y,rr(.6,1.4)),'#fffcf2b0',mat(240,255))}});
  ink(L,out,2)}});

registerScenicProp('rimstonePool',{cat:'cavern',name:'Rimstone pools',desc:'Stepped gour pools: lobed mineral dams holding still, clear water.',
 params:{tone:{def:'limestone',values:Object.keys(CAVE),desc:'mineral colour'}},n:4,box:[220,180],turn:TAU,mirror:true,foot:[190,150],
 place:'Low points of a cave floor, under drips. Shallow water: no swimming. Overlay a masked water effect in draw() if it should ripple. 3 x 2 squares.',
 make:(L,o)=>{const tones=CAVE[o.tone||'limestone'],c=pick(tones),pools=[[-46,-28,46],[24,-6,52],[-10,44,38]].map(([x,y,r])=>[x+rr(-6,6),y+rr(-6,6),r*rr(.9,1.05)]);
  for(const[x,y,r]of pools){const rim=ScenicBrush.blobPath(x,y,r,15,.14,r*.8),inner=ScenicBrush.blobPath(x+1,y+1,r*.8,15,.08,r*.62);dropShadow(L,rim,8);
   fill(L,rim,rgb(c,.95),mat(176,60));ink(L,rim,2);
   const g=L.a.createRadialGradient(x-r*.2,y-r*.2,r*.1,x,y,r);g.addColorStop(0,'#3f8a92');g.addColorStop(1,'#163842');fill(L,inner,g,mat(112,250));
   clipTo(L,inner,()=>{for(let i=0;i<4;i++){const yy=y+rr(-r*.4,r*.4);ink(L,line([x-r*.4,yy],[x+r*.1,yy-2]),1.2,'#c8f4ff38',mat(118,255))};ink(L,inner,5,'#0a1c2470',mat(100,200))});
   ink(L,inner,1.6,'#0e161c');ink(L,smooth(ngon(15,r*.9,0,r*.72).map(([u,v])=>[x+u,y+v])),1,'#fff6e070',mat(200,180))}}});

registerScenicProp('crystalCluster',{cat:'cavern',name:'Crystal cluster',desc:'Hexagonal crystals breaking from a rock seat; facets catch light, and the glowing version lights itself.',
 source:'Promoted from a campaign crystal painter',
 params:{color:{def:'azure',values:Object.keys(GEM),desc:'crystal colour'},glow:{def:0,values:[0,1],desc:'1: self-lit core (add a light, see glows)'}},
 n:6,box:130,turn:TAU,shade:[5,9],foot:[80,80],gallery:[{color:'amethyst',glow:1},{color:'emerald'},{color:'amber',glow:1}],
 glows:o=>o.glow?[[0,0,1,GEM[o.color||'azure'].map(v=>v/255)]]:[],
 place:'Cave walls and floors, ore seams, magical sites. One square; blocks movement. With glow:1 add light(x,y,60,220,colour,.8).',
 make:(L,o)=>{const c=GEM[o.color||'azure'],gl=o.glow?1:0,seat=ScenicBrush.blobPath(0,0,rr(20,26),9,.2);
  dropShadow(L,seat,8);ScenicBrush.rock(L,seat,-26,-26,52,52,pick(TONE.rock),150,{hatch:2});
  const n=5+(R()*4|0),list=[];for(let i=0;i<n;i++)list.push([R()*TAU,rr(20,46),rr(5.5,10),rr(-7,7),rr(-7,7)]);
  list.sort((p,q)=>Math.sin(p[0])-Math.sin(q[0]));   // back to front: the ones pointing up are behind
  for(const[a,l,w,x,y]of list)at(L,x,y,()=>{
   const tip=[l,0],body=poly([[0,-w],[l*.78,-w],tip,[l*.78,w],[0,w]]);
   if(L.s)castShadow(L,body,5,'#000a');
   fill(L,body,rgb(c,.55),mat(196,230,gl?150:40));
   fill(L,poly([[0,-w],[l*.78,-w],tip,[0,0]]),rgb(c,1.25),mat(222,255,gl?210:70));     // the lit facet
   fill(L,poly([[0,w*.15],[l*.72,w*.2],tip]),rgb(c,.85),mat(206,240,gl?170:50));
   ink(L,line([0,0],tip),.9,'#ffffffa0',mat(240,255,gl?255:90));ink(L,line([w*.4,-w*.7],[l*.6,-w*.6]),.8,'#ffffff70');
   ink(L,body,1.5,'#0c1020')},a)}});

registerScenicProp('geode',{cat:'cavern',name:'Split geode',desc:'A broken stone shell lined with small crystals: two halves, one rolled aside.',
 params:{color:{def:'amethyst',values:Object.keys(GEM),desc:'crystal colour'}},n:4,box:110,turn:TAU,foot:[70,50],
 place:'Treasure dressing in caves and mines; a curiosity on a scholar\'s shelf at scale .6. Under one square.',
 make:(L,o)=>{const c=GEM[o.color||'amethyst'];
  for(const[x,y,r,s]of[[-14,0,22,1],[20,6,17,-1]]){const shell=ScenicBrush.blobPath(x,y,r,12,.08);dropShadow(L,shell,6);ScenicBrush.rock(L,shell,x-r,y-r,2*r,2*r,[120,108,104],170,{hatch:1});
   const inner=ScenicBrush.blobPath(x,y,r*.74,12,.06);fill(L,inner,rgb(c,.35),mat(150,200));ink(L,inner,3,'#f2ecf0',mat(196,40));
   clipTo(L,inner,()=>{for(let i=0;i<70;i++){const a=R()*TAU,d=r*.74*Math.sqrt(R()),px=x+Math.cos(a)*d,py=y+Math.sin(a)*d,k=rr(2,4.5),q=poly(ngon(3,k,R()*TAU).map(([u,v])=>[px+u,py+v]));fill(L,q,rgb(c,rr(.7,1.5)),mat(180+(R()*60|0),255,30));ink(L,q,.5,'#10081880')}});
   ink(L,inner,1.2,'#2a2030');ink(L,shell,2)}}});

registerScenicProp('caveIn',{cat:'cavern',name:'Cave-in',desc:'Fallen ceiling: angular blocks heaped over gravel and dust, the largest cracked through.',
 params:{tone:{def:'dark',values:Object.keys(CAVE),desc:'rock colour'}},n:4,box:200,turn:TAU,mirror:true,foot:[160,140],
 place:'Blocks a passage or narrows it; mark it as difficult terrain or impassable. 2 to 3 squares.',
 make:(L,o)=>{const tones=CAVE[o.tone||'dark'];
  for(let i=0;i<90;i++){const a=R()*TAU,d=rr(20,80)*Math.sqrt(R()),x=Math.cos(a)*d,y=Math.sin(a)*d*.85,r=rr(1.5,4);fill(L,poly(ngon(5,r,R()*TAU).map(([u,v])=>[x+u,y+v])),rgb(pick(tones),rr(.6,1)),mat(150,10))}
  const blocks=[];for(let i=0;i<11;i++){const a=R()*TAU,d=rr(0,58),r=rr(20,40)*(1-d/110);blocks.push([Math.cos(a)*d,Math.sin(a)*d*.8,r])}
  blocks.sort((p,q)=>q[2]-p[2]).reverse();
  for(const[x,y,r]of blocks.sort((p,q)=>p[2]-q[2])){const p=poly(ngon(5+(R()*3|0),r,R()*TAU,r*rr(.7,1)).map(([u,v])=>[x+u+rr(-3,3),y+v+rr(-3,3)]));dropShadow(L,p,10);ScenicBrush.rock(L,p,x-r,y-r,2*r,2*r,pick(tones),rr(170,215),{hatch:3,shine:20});if(r>24)crack(L,x-r*.5,y,r,rr(-.4,.4))}}});
