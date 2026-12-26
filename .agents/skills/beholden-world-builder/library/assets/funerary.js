/* ---- Crypts and burial sites ------------------------------------------------------------------------
   Complements the canonical sarcophagus, urn, plaque, bones and candles: coffins, broken tombs, grave
   markers, ledger stones, bone piles, single skulls, skeletons, ossuary niches, wreaths and funerary jars. */
const BONE='#dccfae',BONEK=[220,207,174];
function cbSkull(L,x,y,s=1,rot=0,o={}){at(L,x,y,()=>{const p=smooth([[-9,-7],[0,-12],[9,-7],[9.5,3],[5,8],[4,12],[-4,12],[-5,8],[-9.5,3]]);if(o.shadow!==false)dropShadow(L,p,5);
 const g=L.a.createRadialGradient(-3,-6,1,0,0,13);g.addColorStop(0,'#f4ead0');g.addColorStop(1,'#b8a880');fill(L,p,g,mat(226,60));ink(L,p,1.7);
 for(const sx of[-4,4])fill(L,smooth([[sx-3,-1],[sx,-3.2],[sx+3,-1],[sx+2.4,2.4],[sx-2.4,2.4]]),'#140c10',mat(110));fill(L,poly([[0,4],[-1.6,7.4],[1.6,7.4]]),'#140c10',mat(120));
 for(let i=-3;i<=3;i+=1.5)ink(L,line([i,9.5],[i,11.5]),.7,'#3a2c20');if(o.crack)ink(L,line([2,-11],[4,-6],[2,-3]),.8,'#3a2c20')},rot,s)}
function cbBone(L,x,y,l,rot,w=2.2){at(L,x,y,()=>{const p=smooth([[-l,-w],[-l-3.6,-w-2.6],[-l-4.6,0],[-l-3.6,w+2.6],[-l,w],[l,w],[l+3.6,w+2.6],[l+4.6,0],[l+3.6,-w-2.6],[l,-w]]);fill(L,p,BONE,mat(200,40));ink(L,line([-l,-w*.4],[l,-w*.4]),.7,'#fff8e880');ink(L,p,1.4)},rot)}

registerScenicProp('coffin',{cat:'crypt',name:'Wooden coffin',desc:'A six-sided wooden coffin with iron handles: lid nailed shut, or pried aside to show the remains.',
 params:{lid:{def:'closed',values:['closed','open'],desc:'closed, or the lid shoved aside'},wood:{def:'oak',values:['oak','dark'],desc:'timber'}},
 n:3,box:[200,170],foot:[60,124],gallery:[{lid:'open',wood:'dark'}],
 place:'Crypt shelves and floors, a chapel bier, a fresh grave. Head at the top. One square wide, two long; the open lid adds a square to one side.',
 make:(L,o)=>{const c=o.wood==='dark'?pick(TONE.darkwood):pick(TONE.wood),sh=[[-20,-60],[20,-60],[30,-34],[22,60],[-22,60],[-30,-34]],b=poly(sh);dropShadow(L,b,14);
  const open=o.lid==='open';
  if(open){wood(L,b,-30,-60,60,120,c,{top:200,ink:2.6});const inner=poly(sh.map(([x,y])=>[x*.82,y*.9]));fill(L,inner,'#1c1210',mat(110));
   clipTo(L,inner,()=>{fill(L,inner,'#4a3a40',mat(120));cloth(L,inner,-26,-56,52,110,[96,84,92],90);cbSkull(L,0,-38,1,0);ink(L,line([0,-26],[0,24]),3,'#cfc2a0',mat(170));
    for(let k=0;k<5;k++){const y=-20+k*6.5;cbBone(L,-8,y,5,.25,1.3);cbBone(L,8,y,5,-.25,1.3)}cbBone(L,-7,36,12,1.45,1.8);cbBone(L,7,36,12,1.65,1.8);for(const s of[-1,1])cbBone(L,s*16,-2,11,1.3*s,1.6)});
   ink(L,inner,2,INK);L.a.save();L.a.clip(inner);ink(L,inner,8,'#00000060');L.a.restore();
   at(L,46,8,()=>{const l=poly(sh);dropShadow(L,l,10);wood(L,l,-30,-60,60,120,c.map(v=>v*1.08),{top:205,ink:2.6});ink(L,poly(sh.map(([x,y])=>[x*.8,y*.86])),1.4,'#1c100a90');for(const[x,y]of[[-18,-50],[18,-50],[-22,50],[22,50]])fill(L,circle(x,y,1.8),'#8a8a90',mat(220,200))},.32)}
  else{wood(L,b,-30,-60,60,120,c,{top:188,ink:2.8});const lid=poly(sh.map(([x,y])=>[x*.84,y*.9]));wood(L,lid,-26,-54,52,108,c.map(v=>v*1.1),{top:214,ink:1.8});
   ink(L,line([0,-46],[0,42]),1.2,'#1c100a70');ink(L,line([-14,-18],[14,-18]),1.2,'#1c100a70');for(const[x,y]of[[-18,-50],[18,-50],[-22,50],[22,50],[-24,-32],[24,-32]])fill(L,circle(x*.9,y*.9,1.7),'#8a8a90',mat(226,210))}
  for(const s of[-1,1])for(const y of[-10,24]){const h=line([s*30.5,y-6],[s*34,y-6],[s*34,y+6],[s*30.5,y+6]);if(!open||s<0)iron(L,h,2,206)}}});

registerScenicProp('brokenTomb',{cat:'crypt',name:'Broken tomb',desc:'A stone sarcophagus whose lid has cracked in two and slid aside; a corner is smashed and bones spill out.',
 params:{stone:{def:'grey',values:['grey','marble','dark'],desc:'stone'}},n:3,box:[190,190],foot:[110,140],
 place:'Plundered crypts, a tomb a creature broke out of, an earthquake-struck vault. Blocks movement; 2 x 2 squares with the fallen lid.',
 make:(L,o)=>{const t=ScenicBrush.tones[o.stone||'grey'],c=pick(t),b=slab(-34,-64,68,128,1.4,6);dropShadow(L,b,18);stone(L,b,-34,-64,68,128,c.map(v=>v*.88),{top:180,ink:3});
  const well=poly([[-26,-56],[26,-56],[26,40],[12,58],[-26,56]]);fill(L,well,'#140e12',mat(90));
  clipTo(L,well,()=>{fill(L,well,'#2a2224',mat(110));cbSkull(L,-4,-36,1.1,.3);for(let i=0;i<9;i++)cbBone(L,rr(-16,16),rr(-20,44),rr(6,12),R()*TAU,1.6);for(let i=0;i<30;i++)fill(L,circle(rr(-24,24),rr(-50,50),rr(.8,2)),'#4a4044',mat(130))});
  ink(L,well,1.8);
  fill(L,poly([[18,52],[38,64],[30,72],[12,66]]),'#140e12',mat(80));   // the broken corner
  for(let i=0;i<6;i++){const x=rr(30,58),y=rr(46,78),r=rr(4,9),p=poly(ngon(5,r,R()*TAU).map(([u,v])=>[x+u,y+v]));dropShadow(L,p,5);stone(L,p,x-r,y-r,2*r,2*r,c.map(v=>v*.9),{top:170,hatch:0})}
  at(L,28,-30,()=>{const h=slab(-26,-34,52,58,1.6,5);dropShadow(L,h,12);stone(L,h,-26,-34,52,58,c.map(v=>v*1.06),{top:226,hatch:2,shine:30});ink(L,line([-18,-20],[18,10]),2.4,'#1a1218',mat(150));crack(L,0,0,20)},.5);
  at(L,-46,30,()=>{const h=slab(-26,-30,52,54,1.6,5);dropShadow(L,h,12);stone(L,h,-26,-30,52,54,c.map(v=>v*1.02),{top:206,hatch:2});crack(L,0,-10,24)},-.35);
  for(let i=0;i<3;i++)cbBone(L,rr(-60,-30),rr(60,80),rr(7,11),R()*TAU,1.8)}});

registerScenicProp('gravestone',{cat:'crypt',name:'Gravestone',desc:'A headstone above a grave: a weathered upright stone and the low mound or slab in front of it.',
 params:{style:{def:'rounded',values:['rounded','pointed','fallen'],desc:'headstone shape, or toppled'},grave:{def:'mound',values:['mound','slab'],desc:'earth mound or a stone slab'}},
 n:4,box:[100,170],foot:[64,130],gallery:[{style:'pointed',grave:'slab'},{style:'fallen'}],
 place:'Graveyards in rows, a lonely hilltop grave, a chapel yard. The headstone is at the top. Mound is difficult terrain; one square by two.',
 make:(L,o)=>{const g=o.grave||'mound',st=o.style||'rounded',c=pick(ScenicBrush.tones.grey);
  if(g==='mound'){const m=ScenicBrush.blobPath(0,24,28,12,.08,46);dropShadow(L,m,10);const gr=L.a.createRadialGradient(-8,12,2,0,24,52);gr.addColorStop(0,'#6a5640');gr.addColorStop(1,'#3a2e24');fill(L,m,gr,mat(176,10));
   clipTo(L,m,()=>{for(let i=0;i<90;i++)fill(L,circle(rr(-28,28),rr(-24,70),rr(.6,2)),pick(['#7a6650','#2a2018','#8a7a5a']));for(let i=0;i<14;i++){const x=rr(-26,26),y=rr(-20,68);ink(L,line([x,y],[x+rr(-3,3),y-rr(3,6)]),1.2,'#6a8a44',mat(190))}});ink(L,m,1.8)}
  else{const s=slab(-26,-14,52,88,1,4);dropShadow(L,s,10);stone(L,s,-26,-14,52,88,c,{top:170,ink:2.4,hatch:2});engrave(L,box(-18,-6,36,72,2),1.2);engrave(L,line([-10,30],[10,30]),1.4);engrave(L,line([0,20],[0,46]),1.4)}
  const head=st==='pointed'?poly([[-26,-44],[0,-56],[26,-44],[26,-28],[-26,-28]]):st==='fallen'?null:smooth([[-26,-28],[-26,-44],[-18,-54],[0,-57],[18,-54],[26,-44],[26,-28]]);
  if(head){ScenicBrush.tallShadow(L,0,-40,20,40);dropShadow(L,head,12);stone(L,head,-26,-57,52,29,c.map(v=>v*1.1),{top:236,ink:2.6,hatch:1});ink(L,line([-22,-34],[22,-34]),1.2,'#ffffff28');fill(L,ScenicBrush.blobPath(rr(-12,12),-40,rr(3,6),7,.3),'#9aa86c90',mat(240))}
  else at(L,14,-14,()=>{const p=slab(-24,-16,48,62,1.2,8);dropShadow(L,p,10);stone(L,p,-24,-16,48,62,c,{top:196,ink:2.6,hatch:2});engrave(L,line([-12,0],[12,0]),1.4);engrave(L,line([-10,10],[10,10]),1.2);engrave(L,line([-12,20],[8,20]),1.2);crack(L,-10,26,18)},.6)}});

registerScenicProp('ledgerStone',{cat:'crypt',name:'Ledger stone',desc:'A grave slab set flush into the floor, its border carved and its inscription worn by feet.',
 params:{mark:{def:'skull',values:['skull','star','sun','moon'],desc:'carved device'}},n:4,box:[90,150],turn:0,foot:[60,120],
 place:'Set into crypt, chapel and cloister floors, in rows. Flat: does not block. One square by two; put it in the floor paint after flagstones.',
 make:(L,o)=>{const c=pick(ScenicBrush.tones.grey),p=slab(-29,-59,58,118,.8,3);fill(L,p,'#0c080e',mat(120));stone(L,slab(-27,-57,54,114,.8,3),-27,-57,54,114,c.map(v=>v*1.04),{top:150,ink:2,hatch:3});
  engrave(L,box(-21,-51,42,102,3),1.6);ScenicBrush.glyph(L,o.mark||'skull',0,-30,.55);for(let y=0;y<34;y+=8)engrave(L,line([-14,y],[rr(4,14),y]),1.2);
  for(let i=0;i<3;i++)crack(L,rr(-20,20),rr(-50,50),rr(10,20));const g=L.a.createRadialGradient(0,10,0,0,10,48);g.addColorStop(0,'#ffffff18');g.addColorStop(1,'#ffffff00');fill(L,p,g,null)}});

registerScenicProp('bonePile',{cat:'crypt',name:'Bone pile',desc:'A heap of long bones and skulls, the larger bones crossing on top, the smallest scattered at the edge.',
 params:{size:{def:'large',values:['small','large'],desc:'small: a corner heap; large: an ossuary heap or lair midden'}},n:4,box:150,turn:TAU,foot:[100,100],gallery:[{size:'small'}],
 place:'Lairs, ossuaries, charnel pits, under a necromancer\'s table. Difficult terrain. Large is two squares; small is one.',
 make:(L,o)=>{const big=o.size!=='small',r=big?46:24;ScenicBrush.softShadow(L,ScenicBrush.blobPath(0,0,r,10,.15),16,'#000a');
  fill(L,ScenicBrush.blobPath(0,0,r*.8,10,.2),'#3a3028',mat(150));
  const n=big?34:12;for(let i=0;i<n;i++){const a=R()*TAU,d=r*Math.sqrt(R())*.9;cbBone(L,Math.cos(a)*d,Math.sin(a)*d,rr(6,13)*(big?1:.8),R()*TAU,rr(1.6,2.4))}
  const sk=big?6:2;for(let i=0;i<sk;i++){const a=R()*TAU,d=r*rr(0,.6);cbSkull(L,Math.cos(a)*d,Math.sin(a)*d,rr(.85,1.1),R()*TAU,{crack:R()<.4})}
  for(let i=0;i<(big?8:3);i++){const a=R()*TAU,d=r*rr(.2,.7);cbBone(L,Math.cos(a)*d,Math.sin(a)*d,rr(10,15),R()*TAU,2.4)}
  for(let i=0;i<(big?40:14);i++){const a=R()*TAU,d=r*rr(.8,1.3);fill(L,circle(Math.cos(a)*d,Math.sin(a)*d,rr(.8,2)),BONE,mat(180))}}});

registerScenicProp('skull',{cat:'crypt',name:'Skull',desc:'A single human skull, some with a cracked crown or a missing jaw.',
 n:4,box:44,turn:TAU,foot:[22,26],
 place:'Anywhere grim: a shelf, a niche, a doorstep, a pike. Small: four fit in a square. Scale 1.6 for a giant or ogre.',
 make:(L,o)=>{cbSkull(L,0,0,1.15,0,{crack:R()<.5})}});

registerScenicProp('skeleton',{cat:'crypt',name:'Skeleton',desc:'The bones of a person lying where they fell: skull, ribs, spine, pelvis and limbs, a little disarranged.',
 params:{gear:{def:'none',values:['none','sword','rags'],desc:'something left with the body'}},n:4,box:[110,160],turn:TAU,mirror:true,foot:[70,120],gallery:[{gear:'sword'},{gear:'rags'}],
 place:'Dead ends, trapped corridors, beside a fallen door, in an open coffin. Does not block. One square by two; head at the top.',
 make:(L,o)=>at(L,0,-3,()=>{const g=o.gear||'none',side=R()<.5?-1:1;
   if(g==='rags'){const p=ScenicBrush.blobPath(0,6,25,13,.2,42);fill(L,p,'#5c5046',mat(136,6));clipTo(L,p,()=>{for(let i=0;i<9;i++){const x=rr(-22,22),q=new Path2D();q.moveTo(x,-40);q.quadraticCurveTo(x+rr(-9,9),0,x+rr(-5,5),50);ink(L,q,1.6,i%2?'#2a201cb0':'#8a7a68a0')}});ink(L,p,1.8)}
   ScenicBrush.softShadow(L,smooth([[-9,-52],[9,-52],[17,-26],[14,14],[14,58],[-14,58],[-14,14],[-17,-26]]),8,'#0007');
   const stroke=(p,w)=>{ink(L,p,w+1.9,INK,mat(170));ink(L,p,w,BONE,mat(204,40))},bone=(a,b,w)=>cbBone(L,(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(2,Math.hypot(b[0]-a[0],b[1]-a[1])/2-3.6),Math.atan2(b[1]-a[1],b[0]-a[0]),w),pair=(a,b,w)=>{const t=Math.atan2(b[1]-a[1],b[0]-a[0]),x=-Math.sin(t)*2.1,y=Math.cos(t)*2.1;stroke(line([a[0]-x,a[1]-y],[b[0]-x*.6,b[1]-y*.6]),w*.8);stroke(line([a[0]+x,a[1]+y],[b[0]+x*.6,b[1]+y*.6]),w)};
   const fan=(p,t,n,l,sp)=>{stroke(circle(...p,1.5),1.6);for(let i=0;i<n;i++){const a=t+(i-(n-1)/2)*sp,e=l*(1-Math.abs(i-(n-1)/2)*.09)*rr(.9,1.08);stroke(line([p[0]+Math.cos(a)*2.6,p[1]+Math.sin(a)*2.6],[p[0]+Math.cos(a+.06)*e*.55,p[1]+Math.sin(a+.06)*e*.55],[p[0]+Math.cos(a+rr(-.15,.25))*e,p[1]+Math.sin(a+.15)*e]),1.15)}};
   // legs and arms first, the trunk over their joints
   for(const s of[-1,1]){const hp=[s*8.5,20],kn=[s*(12+rr(-2,4)+(s===side?5:0)),40+rr(-2,1)],ft=[s*(10+rr(-2,4)),61+rr(-2,1)];pair(kn,ft,2);fan([ft[0]+s*.8,ft[1]+2],TAU/4-s*rr(.25,.6),5,8.5,.2);bone(hp,kn,1.9);fill(L,circle(...kn,2.5),BONE,mat(214,40));ink(L,circle(...kn,2.5),1.2);
    const sh=[s*15.5,-27],el=s===side?[s*rr(25,28),-12+rr(-3,3)]:[s*rr(20,23),-7+rr(-2,2)],wr=s===side?[s*rr(27,31),-31+rr(-4,3)]:[s*rr(18,24),12+rr(-2,3)];pair(el,wr,1.7);fan(wr,Math.atan2(wr[1]-el[1],wr[0]-el[0])+rr(-.2,.2),5,9,.27);bone(sh,el,1.6)}
   // shoulder blades and the dark of the chest under the ribs
   for(const s of[-1,1]){const q=smooth([[s*6,-28],[s*15,-29],[s*14,-22],[s*8,-13]]);fill(L,q,rgb(BONEK,.72),mat(170,30));ink(L,q,1.3)}const ch=smooth([[-6,-29],[6,-29],[13,-20],[13,-8],[7,1],[-7,1],[-13,-8],[-13,-20]]);fill(L,ch,'rgba(24,14,20,.72)');
   // pelvis
   for(const s of[-1,1]){const q=smooth([[s*2,12],[s*9,8.5],[s*13.5,12],[s*11.5,18],[s*8,20],[s*7,24.5],[s*2.6,23.6],[s*4.4,18]]);fill(L,q,BONE,mat(202,40));ink(L,q,1.6);fill(L,circle(s*6.6,20.4,1.5),'#1a1014')}
   for(let y=-34;y<11;y+=4.2){const q=box(-2.5,y,5,3.5,1.2);fill(L,q,rgb(BONEK,.92),mat(190,30));ink(L,q,1.1)}{const q=poly([[-3.4,10],[3.4,10],[0,20]]);fill(L,q,BONE,mat(204,40));ink(L,q,1.3)}
   // ribs sweep down from the spine and forward to the breastbone
   for(let i=6;i>=0;i--){const y=-28+i*4.1,w=[9,12,13.6,14.2,14,12.6,10][i];for(const s of[-1,1]){const q=new Path2D();q.moveTo(s*2.4,y);q.bezierCurveTo(s*w*.9,y-3.4,s*(w+1.6),y+3,s*(w-.6),y+5.6);if(i<5)q.quadraticCurveTo(s*w*.6,y+7.6,s*2.6,y+4.6);stroke(q,1.7)}}
   {const q=poly([[-2.8,-27],[2.8,-27],[1.7,-22],[2.2,-10],[0,-5.6],[-2.2,-10],[-1.7,-22]]);fill(L,q,BONE,mat(214,40));ink(L,q,1.3)}for(const s of[-1,1]){const q=new Path2D();q.moveTo(s*2.4,-27.6);q.quadraticCurveTo(s*9,-32,s*15.5,-28);stroke(q,1.8)}
   cbSkull(L,rr(-1.5,1.5),-44,1.06,rr(-.35,.35));
   if(g==='sword')at(L,-side*31,10,()=>{const bl=poly([[-2.8,-34],[2.8,-34],[2.5,28],[0,36],[-2.5,28]]);dropShadow(L,bl,5);fill(L,bl,rgb(TONE.iron,1.2),mat(220,230));fill(L,poly([[0,-34],[2.8,-34],[2.5,28],[0,36]]),'rgba(20,20,40,.28)');ink(L,line([0,-31],[0,26]),.9,'#ffffff90');ink(L,bl,1.6);
    iron(L,line([-9,-35],[9,-35]),3,214);ink(L,line([0,-37],[0,-47]),4.8,INK,mat(180));ink(L,line([0,-37],[0,-46]),2.8,'#6a4428',mat(200,30));fill(L,circle(0,-49,3.2),rgb(TONE.iron),mat(226,220));ink(L,circle(0,-49,3.2),1.2)},-side*.2)},0,.88)});

registerScenicProp('ossuaryNiche',{cat:'crypt',name:'Ossuary niche',desc:'A wall niche packed with skulls set in rows between stacked long bones, as in a catacomb.',
 n:3,box:[160,80],foot:[130,44],
 place:'Along catacomb walls, the back (top) edge against the wall. Repeat side by side for a long gallery. Two squares long.',
 make:(L,o)=>{const b=box(-64,-20,128,40,3);dropShadow(L,b,10);stone(L,b,-64,-20,128,40,pick(ScenicBrush.tones.dark),{top:200,ink:2.6});const n=box(-58,-16,116,30,2);fill(L,n,'#100a0e',mat(120));
  clipTo(L,n,()=>{for(let y=-10;y<14;y+=7)for(let x=-56;x<60;x+=6){cbBone(L,x,y,1.6,Math.PI/2,1.4)}
   for(let i=0;i<8;i++){const x=-50+i*14.3,y=rr(-2,2);cbSkull(L,x,y,.72,rr(-.15,.15),{shadow:false})}});
  ink(L,n,1.6);for(const x of[-62,62])fill(L,box(x-3,-22,6,44,1),rgb(pick(ScenicBrush.tones.dark),1.1),mat(230))}});

registerScenicProp('funeraryWreath',{cat:'crypt',name:'Funeral wreath',desc:'A wreath of dried leaves and pale flowers bound with a ribbon, left on a grave or tomb.',
 params:{ribbon:{def:'black',values:['black','crimson','white'],desc:'ribbon colour'}},n:4,box:70,turn:TAU,foot:[44,44],
 place:'On tombs, graves, coffins and memorial plaques, or hung on a crypt door. Small; scenery only.',
 make:(L,o)=>{const rb={black:'#1a1418',crimson:'#8a1c28',white:'#e8e0d4'}[o.ribbon||'black'];ScenicBrush.softShadow(L,circle(0,0,18),8);
  for(let i=0;i<46;i++){const a=i/46*TAU+rr(-.05,.05),d=rr(13,19),x=Math.cos(a)*d,y=Math.sin(a)*d,q=new Path2D();q.ellipse(x,y,4.6,2.2,a+Math.PI/2+rr(-.5,.5),0,TAU);fill(L,q,rgb(pick([[96,104,62],[120,108,64],[82,86,54],[138,112,70]]),rr(.8,1.15)),mat(196,30));ink(L,q,.7,'#14100a')}
  for(let i=0;i<9;i++){const a=R()*TAU,x=Math.cos(a)*16,y=Math.sin(a)*16;for(let k=0;k<5;k++){const u=k/5*TAU;fill(L,circle(x+Math.cos(u)*2,y+Math.sin(u)*2,1.5),'#ece4d4',mat(206))}fill(L,circle(x,y,1),'#c8a040')}
  const r1=poly([[0,14],[-8,30],[-3,30],[0,22],[3,30],[8,30]]);fill(L,r1,rb,mat(205,60));ink(L,r1,1);fill(L,smooth([[-7,12],[0,16],[7,12],[0,19]]),rb,mat(210,60));ink(L,smooth([[-7,12],[0,16],[7,12],[0,19]]),1)}});

registerScenicProp('canopicJars',{cat:'crypt',name:'Funerary jars',desc:'Four lidded funerary jars of glazed clay, each lid carved as a different head, on a low stone shelf.',
 n:3,box:[130,80],foot:[100,44],
 place:'In burial chambers beside the sarcophagus or on a shelf against the wall (the shelf\'s back is at the top). Under two squares.',
 make:(L,o)=>{const sh=box(-50,-18,100,36,3);dropShadow(L,sh,10);stone(L,sh,-50,-18,100,36,pick(ScenicBrush.tones.grey),{top:180,ink:2.4,hatch:1});
  const glazes=[[86,120,124],[150,104,62],[110,96,140],[140,130,96]];
  for(let i=0;i<4;i++){const x=-36+i*24,c=glazes[i],p=circle(x,0,11);dropShadow(L,p,6);ScenicBrush.dome(L,p,x,0,11,c,{top:216,shine:150});ink(L,p,1.8);
   const lid=ScenicBrush.blobPath(x,-1,6.5,8,.12);fill(L,lid,rgb([200,180,140]),mat(232,60));ink(L,lid,1.2);
   if(i===0){for(const s of[-1,1])fill(L,poly([[x+s*3,-5],[x+s*7,-11],[x+s*5,-3]]),rgb([200,180,140]),mat(236));}
   else if(i===1)fill(L,poly([[x-2,1],[x,6],[x+2,1]]),'#8a6040',mat(236));else if(i===2){for(const s of[-1,1])fill(L,circle(x+s*5,-5,2.4),rgb([200,180,140]),mat(236))}
   for(const s of[-1,1])fill(L,circle(x+s*2.2,-2,.9),'#1a1210');ink(L,circle(x,0,8.6),.9,'#1a121060')}}});
