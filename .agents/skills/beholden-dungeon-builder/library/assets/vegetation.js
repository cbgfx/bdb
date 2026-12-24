/* ---- Vegetation and fungi ---------------------------------------------------------------------
   The canonical library already has tree (oak, pine), bush, fern, flowers, stump, log and small
   mushrooms. These complement them: giant and shelf fungi, glowing caps, puffballs, vines, reeds,
   lily pads, brambles, moss and tall grass. */
const CAPS={rust:{c:[156,74,48],spot:[232,214,184]},violet:{c:[118,84,92],spot:[226,212,188]},ivory:{c:[204,192,164],spot:[140,104,74]},
 glow:{c:[52,96,128],spot:[150,250,230],glow:200}};

registerScenicProp('giantMushroom',{cat:'vegetation',name:'Giant mushroom',desc:'A towering fungus seen from above: a domed, spotted cap over a ring of gills, with young caps at its foot.',
 source:'Promoted from a campaign cave vegetation painter',
 params:{cap:{def:'violet',values:Object.keys(CAPS),desc:'cap colouring; glow has luminous spots'},r:{def:60,range:[30,110],desc:'cap radius in units (scales the artwork, no new variants)'}},
 n:5,box:200,shade:[16,22],sizeBy:['r',60,70],foot:[140,140],
 glows:o=>o.cap==='glow'?[[0,0,1,[.4,1,.9]]]:[],
 gallery:[{cap:'rust'},{cap:'ivory'},{cap:'glow'}],
 place:'Underdark forests and fungal caverns; scatter several sizes together. The cap is overhead: tokens may stand under it. 2 to 4 squares.',
 make:(L,o)=>{const k=CAPS[o.cap||'violet'],c=k.c,r=o.r||60,p=smooth(ngon(16,r,R()*TAU,r*rr(.9,1)).map(q=>[q[0]*rr(.93,1.06),q[1]*rr(.93,1.06)]));
  ScenicBrush.tallShadow(L,0,0,r*.55,r*1.6);
  for(let i=0;i<3;i++){const a=R()*TAU,d=r*rr(1,1.15),s=r*rr(.12,.2),x=Math.cos(a)*d,y=Math.sin(a)*d,q=ScenicBrush.blobPath(x,y,s,9,.08);dropShadow(L,q,6);ScenicBrush.dome(L,q,x,y,s,c,{top:200});ink(L,q,1.4)}
  dropShadow(L,p,24);fill(L,p,rgb(c,.42),mat(200));
  for(let i=0;i<64;i++){const a=i/64*TAU+rr(-.02,.02);ink(L,line([Math.cos(a)*r*.7,Math.sin(a)*r*.7],[Math.cos(a)*r*1.02,Math.sin(a)*r*1.02]),1,rgb(c,.28),mat(194))}
  const top=smooth(ngon(16,r*.9,R()*TAU,r*.88).map(q=>[q[0]*rr(.96,1.04)-r*.04,q[1]*rr(.96,1.04)-r*.05]));
  ScenicBrush.dome(L,top,-r*.04,-r*.05,r*.9,c,{top:248,shine:70});
  clipTo(L,top,()=>{for(let i=0;i<12;i++){const a=R()*TAU,d=rr(.08,.72)*r,s=rr(.04,.1)*r;fill(L,smooth(ngon(7,s,R()*TAU,s*.8).map(q=>[q[0]+Math.cos(a)*d,q[1]+Math.sin(a)*d])),rgb(k.spot,.95),mat(244,60,k.glow||0))}
   for(let i=0;i<22;i++){const a=R()*TAU,d=rr(.2,.85)*r;ink(L,line([Math.cos(a)*d,Math.sin(a)*d],[Math.cos(a+.08)*(d+rr(4,9)),Math.sin(a+.08)*(d+rr(4,9))]),.8,rgb(c,.6))}});
  ink(L,top,1.6,rgb(c,.4));ink(L,p,2.4)}});

registerScenicProp('shelfFungus',{cat:'vegetation',name:'Shelf fungus',desc:'Tiers of bracket fungi fanning out from rotten wood or a damp wall, ridged and banded.',
 params:{tone:{def:'ochre',values:['ochre','rust','pale'],desc:'colour'}},n:4,box:90,turn:TAU,foot:[60,40],
 place:'On stumps, logs and the foot of damp walls; the flat edge (top of the artwork) goes against the wood or wall. Rotate to suit.',
 make:(L,o)=>{const c={ochre:[196,148,78],rust:[168,88,52],pale:[214,200,170]}[o.tone||'ochre'],n=3+(R()*3|0);
  // broad shelves first, smaller ones over the gaps; every one grows from the same line at the top
  const row=[[-21,17],[21,15],[0,21],[-34,8],[-11,12],[13,13],[35,8],[2,8.5]].slice(0,5+n-2);
  for(const[X,r0]of row){const x=X+rr(-3,3),r=r0*rr(.92,1.1),y=-13,edge=k=>{const p=new Path2D(),m=12;p.moveTo(x-r*k,y);for(let i=1;i<=m;i++){const a=Math.PI*(1-(i-.5)/m),b=Math.PI*(1-i/m),u=k*(1+.07*k);p.quadraticCurveTo(x+Math.cos(a)*r*u*1.04,y+Math.sin(a)*r*u*1.12,x+Math.cos(b)*r*k,y+Math.sin(b)*r*k*1.02)}p.closePath();return p},p=edge(1);
   Inked.body(L,p,c.map(v=>Math.min(255,v*1.28+18)),190+r0*.6,{d:.8,ink:1.8,drop:6,shine:30});for(const[k,q]of[[.84,1.02],[.64,.8],[.42,1.06],[.22,.7]]){const e=edge(k);fill(L,e,rgb(c,q),mat(196+r0*.6,30));ink(L,e,.8,rgb(c,.42))}}}});

registerScenicProp('glowcaps',{cat:'vegetation',name:'Glowcaps',desc:'A clump of slender mushrooms whose caps shine with their own cold light.',
 params:{color:{def:'cyan',values:['cyan','violet','green','amber'],desc:'light colour'}},n:6,box:96,turn:TAU,foot:[56,56],
 gallery:[{color:'violet'},{color:'amber'}],
 glows:o=>[[0,0,1,{cyan:[.4,.95,1],violet:[.75,.5,1],green:[.55,1,.5],amber:[1,.75,.35]}[o.color||'cyan']]],
 place:'Fungal light source for caves and dark forests. Add light(x,y,40,150,colour,.6) per clump, or a few per room. Under one square; does not block.',
 make:(L,o)=>{const c={cyan:[90,230,240],violet:[190,130,255],green:[140,250,120],amber:[255,196,90]}[o.color||'cyan'];
  const caps=[];for(let i=0;i<6+(R()*5|0);i++){const a=R()*TAU,d=rr(0,22);caps.push([Math.cos(a)*d,Math.sin(a)*d,rr(4.5,10)])}
  caps.sort((p,q)=>p[1]-q[1]);
  /* slender caps: a dark gilled skirt, a bell lit from within, brightest at the lip where the light escapes */
  for(const[x,y,r]of caps){const e=rr(-3,3),stem=line([x,y+r*.3],[x+e*.6,y+r],[x+e,y+r*1.5]);dropShadow(L,circle(x+1,y+2,r),5);ink(L,stem,r*.28+1.8,INK,mat(130));ink(L,stem,r*.28,rgb(c.map(v=>v*.5+110)),mat(165,20,110));
   const p=ScenicBrush.blobPath(x,y,r,11,.07);fill(L,p,rgb(c,.4),mat(186,40,150));clipTo(L,p,()=>{for(let k=0;k<20;k++){const a=k/20*TAU;ink(L,line([x+Math.cos(a)*r*.62,y+Math.sin(a)*r*.62],[x+Math.cos(a)*r*1.1,y+Math.sin(a)*r*1.1]),.8,rgb(c.map(v=>v+(255-v)*.35)))}});
   const t=ScenicBrush.blobPath(x-r*.04,y-r*.08,r*.8,11,.05),g=L.a.createRadialGradient(x-r*.24,y-r*.34,r*.05,x,y,r*.84);g.addColorStop(0,rgb(c.map(v=>v+(255-v)*.75)));g.addColorStop(.28,rgb(c,1.02));g.addColorStop(.76,rgb(c,.55));g.addColorStop(1,rgb(c,.86));
   fill(L,t,g,mat(214,80,215));clipTo(L,t,()=>{for(let k=0;k<7;k++){const a=k/7*TAU+rr(-.2,.2);ink(L,line([x+Math.cos(a)*r*.25,y+Math.sin(a)*r*.25],[x+Math.cos(a)*r*.78,y+Math.sin(a)*r*.78]),.6,rgb(c,.4))}});
   ink(L,t,.9,rgb(c,.28));ink(L,p,1.4,'#08141a')}}});

registerScenicProp('puffballs',{cat:'vegetation',name:'Puffballs',desc:'Round pale puffballs in a cluster; one has burst, leaving a dusting of brown spores.',
 n:4,box:90,turn:TAU,foot:[56,50],
 place:'Damp woodland floor, cave floors, graveyards. Under one square.',
 make:(L,o)=>{for(let i=0;i<40;i++){const a=R()*TAU,d=rr(4,26);fill(L,circle(Math.cos(a)*d+8,Math.sin(a)*d+6,rr(.6,1.6)),'#7a5a3460',mat(140))}
  const n=3+(R()*3|0);for(let i=0;i<n;i++){const a=R()*TAU,d=i?rr(10,20):0,x=Math.cos(a)*d,y=Math.sin(a)*d,r=i?rr(5,9):rr(10,13),p=ScenicBrush.blobPath(x,y,r,10,.06);
   dropShadow(L,p,6);ScenicBrush.dome(L,p,x,y,r,[222,214,196],{top:215,shine:30,hi:1.12,lo:.62});
   if(i===1){fill(L,ScenicBrush.blobPath(x+r*.1,y-r*.1,r*.42,7,.2),'#5a3e24',mat(150));ink(L,ScenicBrush.blobPath(x+r*.1,y-r*.1,r*.46,7,.2),1.2,'#e8e0d0')}
   clipTo(L,p,()=>{for(let k=0;k<6;k++)fill(L,circle(x+rr(-r,r),y+rr(-r,r),rr(.6,1.2)),'#9a8a6a80')});ink(L,p,1.5)}}});

registerScenicProp('vines',{cat:'vegetation',name:'Creeping vines',desc:'A run of creeping vine: twisting stems and broad leaves trailing across stone or earth.',
 params:{tone:{def:'green',values:['green','dark','autumn'],desc:'leaf colour'}},n:4,box:[220,100],turn:TAU,mirror:true,foot:[180,50],
 place:'Along the foot of ruined walls, over rubble, across a doorway. Chain several runs end to end with small turns. 3 squares long.',
 make:(L,o)=>{const c={green:[84,128,64],dark:[52,86,58],autumn:[168,104,52]}[o.tone||'green'];
  for(let s=0;s<2;s++){const pts=[];let y=rr(-8,8);for(let x=-90;x<=90;x+=15){y+=rr(-6,6);y=clamp(y,-18,18);pts.push([x,y])}
   const stem=line(...pts);ScenicBrush.softShadow(L,stem,6,'#000a');ink(L,stem,4.6,INK,mat(150));ink(L,stem,2.8,'#6a7a3c',mat(175,20));
   for(let i=0;i<pts.length-1;i++)for(const side of[-1,1]){if(R()<.25)continue;const[x,y]=pts[i],a=side*rr(.8,1.6)+rr(-.3,.3),l=rr(13,21),lx=x+Math.cos(a)*l*.4,ly=y+Math.sin(a)*l*.9;
    at(L,lx,ly,()=>{const p=new Path2D();p.moveTo(-l*.5,0);p.quadraticCurveTo(0,-l*.42,l*.5,0);p.quadraticCurveTo(0,l*.42,-l*.5,0);fill(L,p,rgb(c,rr(.8,1.2)),mat(190,40));ink(L,line([-l*.45,0],[l*.4,0]),.7,'#1a280f90');ink(L,p,1.2,'#0c160a')},a+rr(-.4,.4))}}}});

registerScenicProp('reeds',{cat:'vegetation',name:'Reeds and cattails',desc:'A clump of tall reeds with brown cattail heads, for the edges of water and marsh.',
 n:4,box:110,turn:TAU,foot:[70,70],
 place:'Along shores, pools and marshes; half in, half out of the water. Light cover. About one square.',
 make:(L,o)=>{ScenicBrush.softShadow(L,circle(0,0,24),12);const n=34+(R()*10|0);
  for(let i=0;i<n;i++){const a=R()*TAU,l=rr(18,44),b=rr(-.3,.3),e=[Math.cos(a)*l,Math.sin(a)*l],m=[Math.cos(a+b)*l*.5,Math.sin(a+b)*l*.5],p=line([0,0],m,e);
   ink(L,p,2.6,'#0c140a',mat(150));ink(L,p,1.5,rgb([116,142,72],rr(.7,1.2)),mat(170+(l|0),30))}
  for(let i=0;i<6;i++){const a=R()*TAU,d=rr(10,30),x=Math.cos(a)*d,y=Math.sin(a)*d,p=box(-3.6,-10,7.2,20,3.6);at(L,x,y,()=>{fill(L,p,'#5a321a',mat(220,40));fill(L,box(-1.8,-8,2.6,15,1.3),'#a0683c60');ink(L,p,1.4);ink(L,line([0,-10],[0,-15]),1.2,'#b8a070')},a+Math.PI/2)}}});

registerScenicProp('lilyPads',{cat:'vegetation',name:'Lily pads',desc:'Floating lily pads, each with its notch, and now and then a pale flower.',
 n:4,box:130,turn:TAU,foot:[100,90],
 place:'On still water: ponds, flooded halls, rimstone pools. Paint under any water effect so it reads beneath the surface, or above it to float.',
 make:(L,o)=>{for(let i=0;i<5+(R()*3|0);i++){const a=R()*TAU,d=rr(0,40),x=Math.cos(a)*d,y=Math.sin(a)*d,r=rr(9,16),t=R()*TAU;
  at(L,x,y,()=>{const p=new Path2D();p.moveTo(0,0);p.arc(0,0,r,.35,TAU-.05);p.closePath();fill(L,p,'#0a161090');
   const g=L.a.createRadialGradient(-r*.3,-r*.3,1,0,0,r);g.addColorStop(0,'#7cae58');g.addColorStop(1,'#3c6a34');fill(L,p,g,mat(160,140));
   for(let k=0;k<7;k++){const u=.5+k*.8;ink(L,line([0,0],[Math.cos(u)*r*.85,Math.sin(u)*r*.85]),.6,'#24401c90')}ink(L,p,1.2,'#0a1608')},t);
  if(R()<.3){for(let k=0;k<8;k++){const u=k/8*TAU;fill(L,smooth([[x,y],[x+Math.cos(u-.3)*6,y+Math.sin(u-.3)*6],[x+Math.cos(u)*9,y+Math.sin(u)*9],[x+Math.cos(u+.3)*6,y+Math.sin(u+.3)*6]]),k%2?'#f4e8f0':'#e8c0d8',mat(205,60))}fill(L,circle(x,y,2.4),'#f2c840',mat(215))}}}});

registerScenicProp('brambles',{cat:'vegetation',name:'Brambles',desc:'A thorny tangle of arching canes with small leaves and dark berries.',
 n:4,box:140,turn:TAU,mirror:true,foot:[110,90],
 place:'Hedge gaps, ruin edges, overgrown paths. Difficult terrain; tears cloth. About two squares.',
 make:(L,o)=>{ScenicBrush.softShadow(L,ScenicBrush.blobPath(0,0,40,10,.2,32),16,'#000a');
  // canes that arch from the middle or right across and root again, with leaves in threes, thorns and berries
  const canes=[];for(let i=0;i<10;i++){const a=i/10*TAU+rr(-.25,.25),b=a+(i%3?rr(.5,1.1):rr(2.3,2.9)),r=rr(8,18),q=rr(44,56),A=i%3?[Math.cos(a)*r,Math.sin(a)*r*.8]:[Math.cos(a)*q,Math.sin(a)*q*.8],B=[Math.cos(b)*q,Math.sin(b)*q*.8],C=[Math.cos((a+b)/2)*q*(i%3?.95:.25)+rr(-6,6),Math.sin((a+b)/2)*q*(i%3?.8:.2)+rr(-6,6)];canes.push(t=>{const u=1-t;return[u*u*A[0]+2*u*t*C[0]+t*t*B[0],u*u*A[1]+2*u*t*C[1]+t*t*B[1]]})}
  canes.forEach((f,i)=>{const pts=[];for(let k=0;k<=14;k++)pts.push(f(k/14));const top=176+i*5;for(let k=1;k<14;k++){const[x,y]=pts[k],[X,Y]=pts[k+1],a=Math.atan2(Y-y,X-x)+(k%2?1:-1)*1.15;ink(L,line([x,y],[x+Math.cos(a)*4.4,y+Math.sin(a)*4.4]),1.6,INK);ink(L,line([x,y],[x+Math.cos(a)*3.4,y+Math.sin(a)*3.4]),.7,'#e2b48c')}Inked.rod(L,line(...pts),2.3,[138,66,62].map(v=>v*rr(.88,1.15)),top,{k:.9});
   for(const t of[.2,.42,.64,.84,1]){const[x,y]=f(t),[X,Y]=f(t-.04),a=Math.atan2(y-Y,x-X)+(t===1?0:R()<.5?1.2:-1.2),g=[84,134,62].map(v=>v*rr(.82,1.14));for(const e of[-.85,.85,0])at(L,x,y,()=>Inked.leaf(L,e?rr(7,8.6):rr(9,11),g,.42,top+6),a+e)}
   if(i%2){const[x,y]=f(rr(.45,.75));for(let k=0;k<5;k++){const b=[x+Math.cos(k*TAU/5)*3.2,y+Math.sin(k*TAU/5)*3.2];at(L,...b,()=>Food.plum(L,2.5,k%4?[74,34,86]:[186,40,62]))}at(L,x,y,()=>Food.plum(L,2.5,[92,44,104]))}})}});

registerScenicProp('mossCarpet',{cat:'vegetation',name:'Moss patch',desc:'A soft cushion of moss with a feathered edge, lighter on top, for stone and old wood.',
 params:{tone:{def:'green',values:['green','gold','grey'],desc:'colour'}},n:4,box:130,turn:TAU,mirror:true,foot:[100,80],
 place:'On flagstones, walls, roots, tombs and statues: anywhere damp and old. Flat; does not block. Overlap several.',
 make:(L,o)=>{const c={green:[86,118,58],gold:[150,140,62],grey:[118,124,104]}[o.tone||'green'],blobs=[];for(let i=0;i<7;i++){const a=R()*TAU,d=rr(0,26);blobs.push([Math.cos(a)*d,Math.sin(a)*d*.8,rr(14,24)])}
  for(const[x,y,r]of blobs){const p=ScenicBrush.blobPath(x,y,r,12,.22);fill(L,p,rgb(c,.62),mat(152,20))}
  for(const[x,y,r]of blobs){const p=ScenicBrush.blobPath(x-1,y-1,r*.8,12,.2);fill(L,p,rgb(c,.86),mat(166,25))}
  for(let i=0;i<420;i++){const a=R()*TAU,d=rr(0,40)*Math.sqrt(R()),x=Math.cos(a)*d,y=Math.sin(a)*d*.8,lit=(x+y)<0;fill(L,circle(x,y,rr(.7,1.6)),rgb(c,lit?rr(1.05,1.45):rr(.5,.85)),mat(lit?176:160,lit?30:10))}
  for(let i=0;i<14;i++){const a=R()*TAU,d=rr(30,46),x=Math.cos(a)*d,y=Math.sin(a)*d*.8;ink(L,line([x,y],[x+Math.cos(a)*rr(3,7),y+Math.sin(a)*rr(3,7)]),1,rgb(c,.9),mat(160))}}});

registerScenicProp('tallGrass',{cat:'vegetation',name:'Tall grass',desc:'A tussock of long grass blades arching out from a dense centre, with a few seed heads.',
 params:{tone:{def:'green',values:['green','dry','frost'],desc:'season'}},n:6,box:110,turn:TAU,mirror:true,foot:[70,70],
 place:'Meadow edges, ruins, cave mouths, graves. Light cover. About one square; scatter in drifts.',
 make:(L,o)=>{const c={green:[112,146,62],dry:[190,162,94],frost:[176,196,186]}[o.tone||'green'],tip={green:[196,176,104],dry:[150,108,62],frost:[222,232,236]}[o.tone||'green'];ScenicBrush.softShadow(L,circle(0,0,27),12);
   // rings of blades: long dark ones lie outward, short bright ones stand in the middle
   for(const[n,l0,l1,w,k,top]of[[32,26,47,1.9,.8,150],[30,19,39,2,1,172],[24,12,29,2,1.2,196],[14,6,18,1.9,1.42,216]]){const s=R()*TAU;for(let i=0;i<n;i++){const a=s+i/n*TAU+rr(-.3,.3),d=rr(1,10);ScenicBrush.blade(L,Math.cos(a)*d,Math.sin(a)*d,a,rr(l0,l1),w,rr(-.95,.95),rgb(c,k*(1+.16*Math.cos(a+2.4))*rr(.92,1.08)),top,1.7)}
    // seed heads ride on their own stems between the rings
    if(top===150)for(let i=0;i<5;i++){const a=s+i/5*TAU+rr(-.55,.55),l=rr(20,35),b=rr(-.3,.3),X=Math.cos(a+b)*l,Y=Math.sin(a+b)*l,q=new Path2D(),t=a+b*1.7;q.moveTo(0,0);q.quadraticCurveTo(Math.cos(a)*l*.5,Math.sin(a)*l*.5,X,Y);ink(L,q,2.6,'#0c140ae0',mat(170));ink(L,q,1.2,rgb(c,1.1),mat(184));for(let j=0;j<5;j++)for(const e of[-1,1])inkLeaf(L,X+Math.cos(t)*j*2.1,Y+Math.sin(t)*j*2.1,t+e*(.62-j*.09),4.2,tip,rr(.86,1.12),206,{ink:1})}}}});
