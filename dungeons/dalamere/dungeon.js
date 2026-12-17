/* Dalamere: the Tower of Thinking, the Shadow Temple of Doubling, and a trading town in the Astral Sea.
   Floors in travel order: antechamber (Melvin's battle map), portal chamber, doubled temple, merged temple, town.
   The temple exists twice: 'temple' (two realities, West and East, split by a veil) and 'merged' (after the key
   is taken). Both are painted ahead of time; the collapse is a change of floor, saved in the sanctum's state. */

/* ================================================================ shared ==== */
const ELEM=[
 {name:'Sun',  glyph:'sun',  color:[1,.74,.25], css:'#ffce5c',dmg:'Radiant'},
 {name:'Moon', glyph:'moon', color:[.72,.7,1],  css:'#cfc8ff',dmg:'Necrotic'},
 {name:'Fire', glyph:'flame',color:[1,.33,.12], css:'#ff7a45',dmg:'Fire'},
 {name:'Frost',glyph:'frost',color:[.3,.75,1],  css:'#7fdcff',dmg:'Cold'}];
const MAGIKITE=[.66,.34,1], MK='#b67cff';
const TW=1560,TH=1260,AX=780;                       // the temple floors; the veil stands on x = 780
const mx=x=>TW-x, mirrorRun=run=>run.map(([x,y])=>[TW-x,y]).reverse();
const SIDES=['W','E'], SIDE_NAME={W:'West',E:'East'}, other=v=>v==='W'?'E':'W';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const collapsed=()=>!!roomState('sanctum').collapsed;
let arriving=false;                                  // the collapse has just carried the players to the merged temple
const torchesAt=list=>list.flatMap(([x,y,rot])=>assetFixturePoints('wallTorch','flames',x,y,{rot}));
const fireBowlFlames=list=>list.flatMap(([x,y])=>assetFixturePoints('fireBowl','flames',x,y));

/* ============================================ Floor 1: the antechamber ==== */
const ANTE_RUN=[[900,960],[180,960],[180,720],[60,720],[60,420],[180,420],[180,180],[840,180],[840,60],[1080,60],[1080,180],[1740,180],[1740,420],[1860,420],[1860,720],[1740,720],[1740,960],[1020,960]];
const ANTE_PILLARS=[[480,390],[480,750],[1440,390],[1440,750]];
const ANTE_BOWLS=[[720,300],[1200,300],[300,840],[1620,840]];
const ANTE_CELLS=[[250,450],[1670,450],[250,690],[1670,690]];
const ANTE_BAYS=[[120,570],[1800,570]];
const ENGINE=[960,570];
function paintAntechamber(L){
 const floor=poly(ANTE_RUN);
 flagstones(L,floor,{x:60,y:60,w:1800,h:900,tone:[[96,88,104],[88,82,98],[104,94,108],[92,84,96]],cracks:.3});
 clipTo(L,floor,()=>{
  ritualCircle(L,ENGINE[0],ENGINE[1],270);
  // Magikite conduits inlaid in the floor: from the engine to the bays and to the stair
  for(const[a,b]of[[[ENGINE[0]-118,ENGINE[1]],[150,570]],[[ENGINE[0]+118,ENGINE[1]],[1770,570]],[[ENGINE[0],ENGINE[1]-118],[960,190]]]){
   const p=line(a,b);ink(L,p,16,'#120a1a',mat(70));ink(L,p,10,rgb([70,48,96]),mat(110));ink(L,p,4,'#c79bff',mat(120,80,230));
   const d=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let s=40;s<d;s+=80){const x=a[0]+(b[0]-a[0])*s/d,y=a[1]+(b[1]-a[1])*s/d;fill(L,box(x-9,y-9,18,18,3),rgb(TONE.bronze,.7),mat(200,180));ink(L,box(x-9,y-9,18,18,3),1.6)}}
  // the engine's restless energy has split the stone
  for(let i=0;i<7;i++){const a=i/7*TAU+rr(-.2,.2);dlFracture(L,ENGINE[0]+Math.cos(a)*126,ENGINE[1]+Math.sin(a)*126,rr(90,170),a,2.6)}
  // the stair alcove
  stairs(L,870,156,180,5,[96,88,104]);
 });
 walls(L,[ANTE_RUN],{tone:[[120,108,124],[110,100,118],[128,114,128],[104,96,112]]});
 // barbarian heritage: hides, weapons, armour and banners against the walls
 dlHide(L,960,840,250,130,0,[128,94,62]);
 dlHide(L,660,770,180,104,.25,[104,80,58]);
 dlHide(L,1260,770,180,104,-.25,[140,108,74]);
 for(const x of[450,1470])place(L,'weaponRack',x,206,{w:124});
 for(const x of[700,1220])place(L,'weaponRack',x,934,{w:110,rot:TAU/2});
 for(const x of[420,1500])place(L,'armourStand',x,932,{rot:TAU/2});
 for(const x of[300,1320])place(L,'templeBanner',x,265,{color:'crimson',emblem:'flame'});
 for(const x of[600,1620])place(L,'templeBanner',x,265,{color:'violet',emblem:'eye'});
 // arcane engineering: Magikite installations in the side bays, conduit junctions, receptacles
 for(const[x,y]of ANTE_BAYS){reseed(31+x);dlCluster(L,x,y,1.25,x<960?0:TAU/2)}
 for(const[x,y]of ANTE_CELLS)place(L,'energyReceptacle',x,y,{color:'violet'});
 for(const[x,y]of[[960,300],[400,570],[1520,570]])place(L,'arcaneConduit',x,y,{color:'violet',arms:2,rot:x===960?TAU/4:0});
 for(const[x,y]of ANTE_PILLARS)place(L,'arcanePillar',x,y,{color:'violet'});
 for(const[x,y]of ANTE_BOWLS)place(L,'fireBowl',x,y,{stone:'dark'});
 for(const[x,y,r]of[[1682,902,2],[238,902,3],[880,110,0],[1040,110,1]]){reseed(70+r);dlCluster(L,x,y,x>800&&x<1100?.55:.8,TAU/8+r*TAU/4+TAU/2)}
 for(const[x,y,n]of[[560,880,6],[1330,880,5],[600,320,4],[1360,320,7]])place(L,'rubble',x,y,{n});
 dlDoorClosed(L,960,956,120);
 dlEngine(L,ENGINE[0],ENGINE[1]);
}
const anteRoom={
 id:'antechamber',floor:'ante',name:'Tower of Thinking: Antechamber',area:[180,180,1560,780],seed:11,revealed:true,
 state:()=>({stairs:false}),
 secrets:['Open the stairs when the party may climb'],
 paint:paintAntechamber,
 bounds:[0,0,1920,1080],
 sprites:{runes:assetSprite('arcanePillar','runes',{color:'violet'}),core:assetSprite('energyReceptacle','core',{color:'violet'})},
 grid:{area:()=>poly(ANTE_RUN)},
 enter(){Object.assign(anim,{open:S.stairs?1:0,flare:0})},
 hits:()=>[{id:'stairsUp',x:960,y:118,w:220,h:118,label:'Staircase up',click(){if(S.stairs)goTo('portalChamber');else anim.flare=1}}],
 animating(){return Math.abs(anim.open-(S.stairs?1:0))>.003||anim.flare>.01},
 update(t,dt){anim.open=approach(anim.open,S.stairs?1:0,1.6,dt);anim.flare*=Math.exp(-dt*3)},
 environmentLights(){
  for(const[x,y,s]of fireBowlFlames(ANTE_BOWLS))light(x,y,80,480,[1,.6,.3],1.5*s*.86*torch);
  light(ENGINE[0],ENGINE[1],90,560,MAGIKITE,1.7,true);
  for(const[x,y]of ANTE_BAYS)light(x,y,70,360,MAGIKITE,1.4,true);
  for(const[x,y]of ANTE_PILLARS)light(x,y,110,260,[.6,.38,1],.7,true);
 },
 lights(){light(960,150,70,260,[.62,.4,1],(1-anim.open)*1.2+anim.flare*1.6);if(anim.open>.02)light(960,110,60,240,[1,.82,.6],1.1*anim.open)},
 draw(t){
  for(const[x,y]of ANTE_PILLARS)put('runes',x,y,{rot:t*.35,alpha:.75,glow:1.2});
  for(const[x,y]of ANTE_CELLS)put('core',x,y,{alpha:.95,glow:1.1+.25*Math.sin(t*2+x)});
  const k=1-anim.open;if(k>.01)effect('shield',846,96,228,118,{amt:(.9+anim.flare*1.2)*k,c1:[.42,.2,.8],c2:[.85,.6,1]});
 },
 atmosphere(t,dt){
  for(const[x,y,s]of fireBowlFlames(ANTE_BOWLS))flame(x,y,x*.01,t,dt,s);
  blob(ENGINE[0],ENGINE[1],150+10*Math.sin(t*2.2),MK,.32);blob(ENGINE[0],ENGINE[1],40,'#f0e0ff',.5);
  for(const[x,y]of ANTE_BAYS)blob(x,y,90+8*Math.sin(t*1.7+x),MK,.28);
  if(Math.random()<dt*6){const a=Math.random()*TAU;spark({x:ENGINE[0]+Math.cos(a)*40,y:ENGINE[1]+Math.sin(a)*40,vx:Math.cos(a)*60,vy:Math.sin(a)*60,d:1.2,r:2,c:MK})}
  motes(840,200,240,600,dt,{rate:2,c:'#b98cff',vy:-8,r:1.6,life:4});
 },
 dmStatus:()=>`Stairs: <b class="${S.stairs?'ok':'no'}">${S.stairs?'open':'sealed'}</b>`,
 dm:()=>`<div>${S.stairs?'The staircase is open: players climb to the Portal Chamber by clicking it.':'The stairs are sealed by the barrier.'} Open the stairs when the party may climb.</div>${btn('stairs',S.stairs?'Seal the stairs':'Open the stairs',S.stairs)}`,
 dmNotes:()=>`Battle map for Melvin "Little Thinker" Korrak. No creatures are placed or run by the map.`,
 commands:{stairs(){S.stairs=!S.stairs;save()}}
};

/* ========================================= Floor 2: the portal chamber ==== */
const PC=[960,540], PR=450, RING=[960,570], RING_R=136, DOORWAY=[960,262], DOWN=[960,890], DOOR_K=1.45, PC_BOWLS=[[730,262],[1190,262]];
const PC_CRYSTALS=[[640,330],[1280,330],[590,620],[1330,620],[720,830],[1200,830]];
const circlePts=(cx,cy,r,n=48)=>Array.from({length:n},(_,i)=>[cx+Math.cos(i/n*TAU)*r,cy+Math.sin(i/n*TAU)*r]);
function paintPortalChamber(L){
 const disc=circle(PC[0],PC[1],PR);
 flagstones(L,disc,{x:510,y:90,w:900,h:900,tone:[[92,84,104],[84,78,98],[100,90,112]]});
 clipTo(L,disc,()=>{
  for(let k=0;k<5;k++)ringTiles(L,PC[0],PC[1],200+k*50,250+k*50,24+k*6,{tone:[[92,84,104],[84,78,98],[100,90,112]],top:150});
  ringTiles(L,PC[0],PC[1],RING_R+40,200,20,{tone:[[100,92,112],[90,84,104]],top:160});
  // the chamber does not agree with itself: a ghost of the floor rings lies askew
  L.a.save();L.a.globalAlpha=.22;for(let k=0;k<3;k++)ink(L,circle(PC[0]+18,PC[1]-10,260+k*60),3,'#d6b8ff');L.a.restore();
  for(let i=0;i<9;i++){const a=i/9*TAU+.2;dlFracture(L,RING[0]+Math.cos(a)*(RING_R+44),RING[1]+Math.sin(a)*(RING_R+44),rr(80,170),a,2.4)}
  spiralStair(L,DOWN[0],DOWN[1],62);
 });
 wallPath(L,circlePts(PC[0],PC[1],PR),{closed:true,quoins:false,tone:[[118,106,126],[108,98,120],[126,112,130]]});
 // architectural distortion: shifted, translucent doubles of the wall
 L.a.save();L.a.globalAlpha=.5;for(const[a0,a1,dx,dy]of[[-2.75,-2.05,24,-16],[.25,.95,-22,14],[1.95,2.65,18,20]]){const pts=[];for(let a=a0;a<=a1;a+=.06)pts.push([PC[0]+Math.cos(a)*(PR+21)+dx,PC[1]+Math.sin(a)*(PR+21)+dy]);ink(L,line(...pts),40,'#7a6a90',mat(200,40,60));ink(L,line(...pts),2,'#e2ccff')}L.a.restore();
 dlPortalRing(L,RING[0],RING[1],RING_R);
 for(const[x,y]of PC_CRYSTALS){reseed(x+y);dlCluster(L,x,y,1.1,Math.atan2(y-RING[1],x-RING[0]))}
 for(const[x,y]of[[720,420],[1200,420]])place(L,'obelisk',x,y,{runes:'violet',stone:'dark'});
 for(const[x,y]of PC_BOWLS)place(L,'fireBowl',x,y,{stone:'dark'});
 // the doorway's footing: a worn threshold slab under the projections
 at(L,DOORWAY[0],DOORWAY[1],()=>{const b=slab(-120,-30,240,74,1.4,6);dropShadow(L,b,14);stone(L,b,-120,-30,240,74,[70,62,80],{top:150,ink:2.6,hatch:6})});
}
const portalRoom={
 id:'portalChamber',floor:'portal',name:'Tower of Thinking: Portal Chamber',area:[510,90,900,900],seed:21,revealed:true,
 state:()=>({gyre:false}),
 secrets:['treats it as the Gyre being used'],
 paint:paintPortalChamber,
 sprites:{doorway:()=>spriteLayer(240,140,L=>dlDoorway(L),23)},
 grid:{area:()=>circle(PC[0],PC[1],PR)},
 enter(){Object.assign(anim,{align:S.gyre?1:0,surge:0});if(S.gyre)prepareFloor(collapsed()?'merged':'temple')},
 hits:()=>[
  ...(S.gyre?[]:[{id:'doubledDoorway',x:DOORWAY[0],y:DOORWAY[1],w:300,h:130,label:'Doubling doorway',click:useGyre}]),
  ...(S.gyre&&anim.align>.97?[{id:'portal',x:RING[0],y:RING[1],r:RING_R,label:'Enter the portal',click:()=>goTo(collapsed()?'mOpposites':'opposites')}]:[]),
  {id:'stairsDown',x:DOWN[0],y:DOWN[1],r:62,label:'Stairs down',click:()=>goTo('antechamber')}],
 animating(){return Math.abs(anim.align-(S.gyre?1:0))>.003||anim.surge>.01},
 update(t,dt){anim.align=S.gyre?Math.min(1,anim.align+dt/3.2):approach(anim.align,0,4,dt);anim.surge*=Math.exp(-dt*1.4)},
 environmentLights(){for(const[x,y]of PC_CRYSTALS)light(x,y,70,300,MAGIKITE,1.15,true);light(PC[0],PC[1],200,700,[.6,.5,.9],.5,true);for(const[x,y,s]of fireBowlFlames(PC_BOWLS))light(x,y,80,420,[1,.6,.3],1.4*s*.86*torch)},
 lights(){
  const a=anim.align,mid=Math.sin(Math.PI*a);
  light(DOORWAY[0],DOORWAY[1]+30,80,320,[.7,.45,1],1.2+mid*2.2+anim.surge);
  if(a>.5)light(RING[0],RING[1],100,420,[.72,.5,1],2.2*(a-.5)*2);
 },
 draw(t){
  const a=anim.align,sep=(1-a)*(20+16*Math.sin(t*1.1))+Math.sin(Math.PI*a)*6*Math.sin(t*23),[x,y]=DOORWAY;
  effect('veil',x-60,y-30,120,52,{amt:.35+Math.sin(Math.PI*a)*1.8+(a>.99?.6:0),c1:[.25,.08,.45],c2:[.8,.5,1],c3:[.9,.75,1],rot:TAU/4});
  if(a<.999){put('doorway',x-sep,y,{scale:DOOR_K,alpha:.78,glow:.7});put('doorway',x+sep,y,{scale:DOOR_K,alpha:.62,glow:.9});if((1-a)>.2)put('doorway',x+sep*.4,y-sep*.5,{scale:DOOR_K,alpha:.25*(1-a),glow:1.2})}
  else put('doorway',x,y,{scale:DOOR_K,glow:.9});
  const s=RING_R*2-6;effect('portal',RING[0]-s/2,RING[1]-s/2,s,s,{amt:a>.5?(a-.5)*2*1.1:.12});
 },
 atmosphere(t,dt){
  for(const[x,y]of PC_CRYSTALS)blob(x,y,70+6*Math.sin(t*2+x),MK,.26);
  for(const[x,y,s]of fireBowlFlames(PC_BOWLS))flame(x,y,x*.01,t,dt,s);
  if(anim.align>.02)blob(DOORWAY[0],DOORWAY[1]+4,70,'#c9a2ff',.38*anim.align);
  if(Math.random()<dt*5){const a=Math.random()*TAU;spark({x:RING[0]+Math.cos(a)*(RING_R+10),y:RING[1]+Math.sin(a)*(RING_R+10),vx:-Math.sin(a)*40,vy:Math.cos(a)*40,d:1.5,r:1.8,c:'#c9a2ff'})}
  if(Math.random()<dt*3)spark({x:DOORWAY[0]+(Math.random()-.5)*200,y:DOORWAY[1]+(Math.random()-.5)*60,vx:(Math.random()-.5)*50,vy:-20,d:1.2,r:1.6,c:'#e0c8ff'});
  motes(560,150,800,800,dt,{rate:3,c:'#cbb2ff',vy:-6,r:1.4,life:5});
 },
 dmStatus:()=>`Doorway: <b class="${S.gyre?'ok':'no'}">${S.gyre?'stabilised; portal open':'doubling; portal inert'}</b>`,
 dm:()=>`<div>${S.gyre?'The Gyre has been used. Clicking the portal takes the party to the Shadow Temple.':'The Nyxfall Gyre has not been used; the doorway keeps doubling and the portal is inert.'} When a player clicks the doubling doorway, the map treats it as the Gyre being used there.</div>${btn('gyre','Use the Gyre now',S.gyre)}${btn('ungyre','Return the doorway to doubling')}${btn('enter','Send players through the portal')}`,
 commands:{gyre(){if(!S.gyre)useGyre()},ungyre(){S.gyre=false;save()},enter(){goTo(collapsed()?'mOpposites':'opposites')}}
};
function useGyre(){if(S.gyre)return;S.gyre=true;anim.surge=1.5;shake();burst(DOORWAY[0],DOORWAY[1],'#c9a2ff',36);ripple(DOORWAY[0],DOORWAY[1],'#b67cff',{speed:300,life:1.4});later(3300,()=>{burst(RING[0],RING[1],'#d9c2ff',50);ripple(RING[0],RING[1],'#c9a2ff',{speed:260,life:1.6})});dmLog('The Nyxfall Gyre was used at the doubling doorway.');prepareFloor(collapsed()?'merged':'temple');save()}

/* ======================================= Floor 3: the doubled temple ==== */
const W_OPP=[120,660,600,420], W_WGT=[120,300,600,300], KEYROOM=[420,60,720,180], CORR=[540,1140,480,60];
const E_OPP=[840,660,600,420], E_WGT=[840,300,600,300];
const VEIL=[720,282,120,840];
const TRACK_X=360,STEP=120,ROWS=[765,855,945,1035],PILLAR=88;
const TARGET=[1,-1,-1,1];                         // West: Sun right, Moon left, Fire left, Frost right; East mirrors
const pillarX=(id,p)=>id<4?TRACK_X+p*STEP:mx(TRACK_X+p*STEP);   // ids 0-3 West, 4-7 East; p is the West position
const OPP_DOOR={W:240,E:mx(240)}, GATE={W:600,E:mx(600)}, CORR_DOOR={W:660,E:mx(660)};
const CLUE={
 W:['Let the Sun rise in the East.','Let the Moon rest in the West.','Let no flame embrace its twin.'],
 E:['Let Fire stand beneath the Moon.','Let Frost stand beneath the Sun.','Only in opposition shall harmony be found.']};
const WCLUE={W:['Though we are two, our burden is one.','Let neither bear more than the other.'],
 E:['What one carries, the other relinquishes.','Let no burden be carried twice.'],
 X:['Three burdens shall raise each gate.','He who misjudges the burden shall bear it.','Each failure shall weigh twice as much as the last.']};
const PLAQUE={W:[630,704],E:[mx(630),704]}, WPLAQUE={W:[330,322],E:[mx(330),322]}, XPLAQUE={W:[330,578],E:[mx(330),578]};
const OPP_TORCH=[[420,682,0],[142,900,-TAU/4],[mx(420),682,0],[mx(142),900,TAU/4]];
const WGT_TORCH=[[142,450,-TAU/4],[470,322,0],[mx(142),450,TAU/4],[mx(470),322,0]];
const ENTRY=[780,1221];
const templeTone=[[96,88,104],[88,82,100],[104,94,110],[84,78,94]], templeWall=[[110,100,122],[100,92,116],[118,106,128],[94,88,110]];

const pillarTrack=(L,x,y)=>at(L,x,y,()=>slideTrack(L,0,0,{half:178/.8,stops:[-STEP/.8,0,STEP/.8]}),0,.8);
function veilSlot(L,x,y,w,h){
 for(let yy=y;yy<y+h;yy+=33){for(const xx of[x,x+w-18]){const q=[xx+1,yy+1,17,31];stone(L,slab(...q,1,4),...q,[96,84,118],{top:200,shine:60})}}
 fill(L,box(x+18,y,w-36,h),'#0b0612',mat(40));
 for(let yy=y+20;yy<y+h;yy+=60)engrave(L,line([x+w/2-14,yy],[x+w/2,yy+14],[x+w/2+14,yy]),1.4);
}
function oppositesHalf(L,v){
 const X=v==='W'?(x=>x):mx,[ox,oy,ow,oh]=v==='W'?W_OPP:E_OPP,floor=box(ox,oy,ow,oh);
 flagstones(L,floor,{x:ox,y:oy,w:ow,h:oh,tone:templeTone});
 clipTo(L,floor,()=>{for(const y of ROWS)pillarTrack(L,X(TRACK_X),y)});
 place(L,'plaque',...PLAQUE[v],{w:172,h:42});
 for(const[x,y,r]of[[150,690,0],[150,1050,3]])place(L,'cobweb',X(x),y,{rot:(v==='W'?r:{0:1,3:2}[r])*TAU/4});
 place(L,'rubble',X(680),880,{n:4});
 for(const[x,y]of[[640,790],[640,1000]])place(L,'urn',X(x),y,{r:18,color:[94,88,112]});
}
function weightsHalf(L,v){
 const X=v==='W'?(x=>x):mx,[ox,oy,ow,oh]=v==='W'?W_WGT:E_WGT,floor=box(ox,oy,ow,oh);
 flagstones(L,floor,{x:ox,y:oy,w:ow,h:oh,tone:templeTone});
 clipTo(L,floor,()=>{
  // worn arc where the cradle swings, and the sockets where the weights rest
  engrave(L,circle(GATE[v],CRADLE_Y+17,74),2.2);engrave(L,circle(GATE[v],CRADLE_Y+17,82),1.2);
  for(const ch of'ABCDEF'){const[x,y]=WHOME[v][ch];fill(L,circle(x,y,34),'#1d1622',mat(110));engrave(L,circle(x,y,36),1.6)}
 });
 place(L,'plaque',...WPLAQUE[v],{w:200,h:40});
 place(L,'plaque',...XPLAQUE[v],{w:200,h:40});
 paintAssetPart(L,'portcullis','guides',GATE[v],300,{variant:'black iron'});
 dlPulleyHousing(L,GATE[v],340);
 place(L,'cobweb',X(140),320,{rot:v==='W'?0:TAU/4});
 place(L,'rubble',X(690),580,{n:4});
}
function sanctumPaint(L,merged){
 const[ox,oy,ow,oh]=KEYROOM,floor=box(ox,oy,ow,oh);
 flagstones(L,floor,{x:ox,y:oy,w:ow,h:oh,tone:templeTone});
 clipTo(L,floor,()=>{ringTiles(L,780,150,74,104,18,{tone:[[90,80,104],[80,72,96]],top:150});for(let i=0;i<10;i++){const a=i/10*TAU+.3;dlFracture(L,780+Math.cos(a)*108,150+Math.sin(a)*108,rr(60,130),a,2.2)}});
 dlPedestal(L,780,150);
 for(const[x,y,d]of[[500,110,.4],[1060,110,2.7],[520,200,-.3],[1040,200,3.4],[660,90,1.2],[900,90,1.9]]){reseed(x*3+y);dlCluster(L,x,y,.9,d)}
}
function paintTemple(L){
 for(const v of SIDES){oppositesHalf(L,v);weightsHalf(L,v)}
 sanctumPaint(L,false);
 const cor=box(...CORR);flagstones(L,cor,{x:CORR[0],y:CORR[1],w:CORR[2],h:CORR[3],tone:templeTone});
 // walls: the veil stands where the halves would meet, so the halves have no inner wall
 const T={tone:templeWall};
 walls(L,[[[546,240],[420,240],[420,60],[1140,60],[1140,240],[1014,240]],[[906,240],[654,240]]],T);
 for(const v of SIDES){const f=v==='W'?(r=>r):mirrorRun;
  walls(L,[f([[654,300],[720,300]]),f([[720,600],[300,600]]),f([[180,600],[120,600],[120,300],[546,300]])],T);
  walls(L,[f([[300,660],[720,660]]),f([[720,1080],[708,1080]]),f([[612,1080],[120,1080],[120,660],[180,660]])],T);
 }
 walls(L,[[[720,1200],[540,1200],[540,1140],[612,1140]],[[708,1140],[852,1140]],[[948,1140],[1020,1140],[1020,1200],[840,1200]]],T);
 veilSlot(L,...VEIL);
 paintAssetPart(L,'masonryArch','body',ENTRY[0],ENTRY[1],{variant:'blue-grey'});
 for(const[x,y,r]of[...OPP_TORCH,...WGT_TORCH])place(L,'wallTorch',x,y,{rot:r,metal:'iron'});
}
/* ---- Chamber of Opposites: rules ---- */
const aligned=pos=>pos.every((p,i)=>p===TARGET[i]);
function validHold(h){            // four distinct elements; Sun and Moon in opposite versions, Fire and Frost in opposite versions
 const side=k=>h.find(v=>v%4===k)>>2;
 return h.length===4&&new Set(h.map(v=>v%4)).size===4&&side(0)!==side(1)&&side(2)!==side(3);
}
const punished=(h,pos)=>validHold(h)?h.filter(id=>pos[id%4]!==TARGET[id%4]):[...h];   // who is hurt when the four are judged
let judging=0;
const pillarAt=id=>[pillarX(id,anim.x[id%4]),ROWS[id%4]];
const pname=id=>`${SIDE_NAME[id<4?'W':'E']} ${ELEM[id%4].name}`;
function movePillar(i,p){if(S.pos[i]===p)return;S.pos[i]=p;save()}
function engage(id){
 if(S.solved||judging)return;
 S.held=S.held.includes(id)?S.held.filter(v=>v!==id):[...S.held,id];
 if(S.held.includes(id)){burst(...pillarAt(id),ELEM[id%4].css,14);burst(...pillarAt(id^4),ELEM[id%4].css,6)}
 if(S.held.length===4)judging=later(900,judgePillars);
 save();
}
function judgePillars(){
 judging=0;const h=S.held;
 if(validHold(h)&&aligned(S.pos)){
  S.solved=S.open=true;for(let id=0;id<8;id++)burst(...pillarAt(id),ELEM[id%4].css,30);anim.flash=.6;
  dmLog('<b>Chamber of Opposites solved.</b> Both doors to the Chamber of Weights open.');
 }else{
  const hurt=punished(h,S.pos);S.fails++;anim.flash=1;shake();
  const lines=hurt.map(id=>{const e=ELEM[id%4];anim.fail[id]=1;burst(...pillarAt(id),e.css,60);ripple(...pillarAt(id),e.css,{speed:240,life:1});return`${pname(id)} pillar: ${roll('2d12').text} ${e.dmg}`});
  const why=validHold(h)?'Combination valid, pillars misaligned':'Combination invalid';
  S.log.unshift({n:S.fails,why,lines});S.log.length=Math.min(S.log.length,12);
  dmLog(`<b>Opposites backlash #${S.fails}</b> (${why}; engaged: ${h.map(pname).join(', ')})<br>`+lines.join('<br>'));
 }
 S.held=[];save();
}
const oppRoom={
 id:'opposites',floor:'temple',name:'Chamber of Opposites',area:[120,660,1320,420],seed:31,revealed:true,
 shape:[W_OPP,E_OPP,CORR],
 state:()=>({pos:[0,0,0,0],held:[],fails:0,solved:false,open:false,log:[]}),
 secrets:['Correct configuration','Valid combinations','2d12 to each'],
 paint:L=>{},                       // the floor paint draws the whole temple
 sprites:{...Object.fromEntries(ELEM.map((e,i)=>['pillar'+i,()=>spriteLayer(128,128,L=>PROPS.sealPillar(L,{glyph:e.glyph,color:e.color.map(v=>v*255),stone:[108,98,116]}),40+i)])),door:()=>{reseed(77);return doorLeaf(TONE.iron)}},
 labels(c){mapLabel(c,'WEST',420,1110,{size:20,color:'#cdb6ff'});mapLabel(c,'EAST',mx(420),1110,{size:20,color:'#cdb6ff'})},
 enter(){
  judging=0;Object.assign(anim,{x:[...S.pos],glow:Array(8).fill(0),echo:Array(8).fill(0),fail:Array(8).fill(0),door:S.open?1:0,flash:0,drag:null,collapse:0});
  if(collapsed()&&!arriving){const to={opposites:'mOpposites',weights:'mWeights',sanctum:'mSanctum'}[ALL.room]||'mOpposites';later(30,()=>goTo(to));return}
  if(S.held.length===4&&!S.solved)judging=later(900,judgePillars);   // a judgement interrupted by a refresh or a change of floor
  prepareFloor('merged');
 },
 reset(){judging=0;anim.drag=null},
 hits:()=>[
  ...SIDES.map(v=>({id:'oppPlaque'+v,x:PLAQUE[v][0],y:PLAQUE[v][1],w:180,h:56,label:`${SIDE_NAME[v]} inscription`,click:()=>showClue(CLUE[v])})),
  ...(S.solved?[]:Array.from({length:8},(_,id)=>{const i=id%4,d=id>3?-1:1;return{id:'pillar'+(id<4?'W':'E')+ELEM[i].name,x:pillarX(id,S.pos[i]),y:ROWS[i],r:46,label:pname(id)+' pillar',click:()=>engage(id),
   drag:judging?null:{move:dx=>{anim.drag={i,p:clamp(S.pos[i]+d*dx/STEP,-1,1)}},end:()=>{const p=anim.drag?.p??S.pos[i];anim.drag=null;movePillar(i,Math.round(p)||0)},cancel:()=>anim.drag=null}}})),
  {id:'templeEntrance',x:ENTRY[0],y:ENTRY[1]-6,w:120,h:70,label:'Entrance portal',click:()=>goTo('portalChamber')}],
 doors:()=>SIDES.map(v=>({a:[OPP_DOOR[v]-60,630],b:[OPP_DOOR[v]+60,630],open:anim.door})),
 animating(){
  const off=(a,b)=>Math.abs(a-b)>.003;
  return !!anim.drag||anim.flash>.003||S.pos.some((p,i)=>off(anim.x[i],p))||anim.glow.some((g,id)=>off(g,glowGoal(id)))||anim.echo.some((g,id)=>off(g,echoGoal(id)))||anim.fail.some(f=>f>.003)||off(anim.door,S.open?1:0);
 },
 update(t,dt){
  const g=anim.drag;for(let i=0;i<4;i++)anim.x[i]=approach(anim.x[i],g?.i===i?g.p:S.pos[i],g?.i===i?24:9,dt);
  for(let id=0;id<8;id++){anim.glow[id]=approach(anim.glow[id],glowGoal(id),6,dt);anim.echo[id]=approach(anim.echo[id],echoGoal(id),5,dt);anim.fail[id]*=Math.exp(-dt*2.2);if(anim.fail[id]<.003)anim.fail[id]=0}
  anim.door=approach(anim.door,S.open?1:0,1.4,dt);anim.flash*=Math.exp(-dt*3);if(anim.flash<.003)anim.flash=0;
 },
 environmentLights(){for(const[x,y]of torchesAt(OPP_TORCH))light(x,y,74,420,[1,.6,.28],1.5*.86*torch)},
 lights(){
  for(const y of[420,700,980])light(AX,y,80,340,[.6,.3,1],.9*(1+anim.flash)+2.5*sanctumSurge());
  for(const v of SIDES)if(anim.door>.02)light(OPP_DOOR[v],630,60,60+anim.door*260,[1,.8,.5],1.6*anim.door);
  for(let id=0;id<8;id++){const k=Math.max(anim.glow[id],anim.echo[id]*.4,anim.fail[id]*1.4);if(k>.02)light(...pillarAt(id),72,250,ELEM[id%4].color,2.1*k)}
 },
 draw(t){
  for(const v of SIDES)slidingDoors('door',OPP_DOOR[v],604,anim.door,{w:120,clip:[OPP_DOOR[v]-60,590,OPP_DOOR[v]+60,680]});
  for(let id=0;id<8;id++){const[x,y]=pillarAt(id);draw(IMG._shadow,x-74,y-66,150,150,{glow:0})}
  for(let id=0;id<8;id++){const[x,y]=pillarAt(id),i=id%4,press=anim.glow[id],s=PILLAR*((anim.drag?.i===i?1.05:1)-press*.03);
   draw('pillar'+i,x-s/2,y-s/2,s,s,{glow:.3+(hoverId===oppHit(id)?.35:0)+press*2.4+anim.echo[id]*.9+anim.fail[id]*3})}
  const surge=sanctumSurge();
  effect('veil',VEIL[0]+6,VEIL[1],VEIL[2]-12,VEIL[3],{amt:1+anim.flash*.8+(S.solved?.25:0)+surge*2.5,c1:[.2,.07,.42],c2:[.78,.45,1],c3:[.85,.7,1]});
  effect('mist',120,660,1320,420,{c1:[.18,.13,.3]});
  effect('portal',ENTRY[0]-48,ENTRY[1]-44,96,96,{amt:.55});
 },
 atmosphere(t,dt){
  for(const[x,y]of torchesAt(OPP_TORCH))flame(x,y,x*.013,t,dt,.8);
  if(Math.random()<dt*14){const d=Math.random()<.5?-1:1;spark({x:AX+d*44,y:300+Math.random()*800,vx:d*(10+Math.random()*30),vy:Math.random()*16-8,d:2+Math.random()*2.5,r:1.4+Math.random()*2.2,c:'#b57aff'})}
  for(let id=0;id<8;id++){const[x,y]=pillarAt(id),e=ELEM[id%4];
   if(anim.glow[id]>.02){blob(x,y,80+5*Math.sin(t*4+id),e.css,.4*anim.glow[id]);if(Math.random()<dt*10)spark({x:x+Math.random()*50-25,y:y+Math.random()*50-25,vy:-24-Math.random()*30,d:1+Math.random(),r:1.6+Math.random()*2,c:e.css})}
   else if(anim.echo[id]>.02)blob(x,y,60,e.css,.16*anim.echo[id]);
   if(S.solved)blob(x,y,58,e.css,.18);}
  blob(ENTRY[0],ENTRY[1]-10,70,'#a77cff',.3);
 },
 fx(t,dt){   // the elements lash out while a backlash fades
  for(let id=0;id<8;id++){const f=anim.fail[id];if(f<.05)continue;const[x,y]=pillarAt(id),i=id%4;
   if(i===2)flame(x,y-8,id,t,dt,1.6*f,['#ff4a10','#ff9a3a','#fff0b8','#ff6a12']);
   else if(Math.random()<dt*40*f)spark({x:x+(Math.random()-.5)*70,y:y+(Math.random()-.5)*70,vx:(Math.random()-.5)*120,vy:(i===0?-1:1)*Math.random()*80,d:.9,r:2+Math.random()*2.4,c:i===0?'#fff0a0':i===1?'#9b8cff':'#cfefff'})}
 },
 dmStatus:()=>`Opposites: <b class="${S.solved?'ok':'no'}">${S.solved?'solved':'unsolved'}</b> · doors <b>${S.open?'open':'closed'}</b> · alignment <b class="${aligned(S.pos)?'ok':'no'}">${aligned(S.pos)?'correct':'incorrect'}</b> · engaged ${S.held.length}/4 · failures ${S.fails}`,
 dm(){const lab=['Left','Centre','Right'];return `
 <h2>Correct configuration</h2><div>West: Sun Right, Moon Left, Fire Left, Frost Right. East mirrors it: Sun Left, Moon Right, Fire Right, Frost Left. Moving one pillar moves its twin.</div>
 <div>Valid combinations: engage four buttons at once, all four elements, Sun and Moon in opposite versions, Fire and Frost in opposite versions. Example: West Sun + West Fire + East Moon + East Frost. Any of the four such sets opens the doors once the pillars are aligned.</div>
 <div><i>Failure: 2d12 to each pillar operator hurt (Sun Radiant, Moon Necrotic, Fire Fire, Frost Cold). Invalid combination: all four engaged pillars. Valid combination with pillars out of place: only the engaged pillars whose element is out of place. Rolled in the log; players see only the blast.</i></div>
 <h2>Pillars (West view; East mirrors)</h2><table><tr><th>Pillar</th><th>Position</th><th>Engaged</th></tr>${ELEM.map((e,i)=>`<tr><td style="color:${e.css}"><b>${e.name}</b></td><td>${[-1,0,1].map(p=>btn(`pos:${i}:${p}`,lab[p+1]+(TARGET[i]===p?' &#9733;':''),S.pos[i]===p)).join('')}</td><td>${btn('hold:'+i,'West',S.held.includes(i))}${btn('hold:'+(i+4),'East',S.held.includes(i+4))}</td></tr>`).join('')}</table>
 <h2>Overrides</h2>${btn('align','Align pillars')}${btn('release','Release all buttons')}${btn('door',S.open?'Close doors to Weights':'Open doors to Weights',S.open)}${btn('solve','Solve puzzle')}${btn('resetPuzzle','Reset puzzle (keeps the map revealed)')}
 <h2>Damage history</h2>${S.log.length?S.log.map(l=>`<div><b>#${l.n}</b> ${esc(l.why)}<br>${l.lines.join('<br>')}</div>`).join(''):'<div>None yet.</div>'}`},
 dmHandouts:()=>`${btn('clue:W','Show West inscription')}${btn('clue:E','Show East inscription')}<div><b>West:</b> <i>${CLUE.W.join(' ')}</i><br><b>East:</b> <i>${CLUE.E.join(' ')}</i></div>`,
 commands:{
  pos:(i,p)=>{if(!S.solved)movePillar(i,p)},hold:id=>engage(id),
  release(){if(S.solved)return;cancel(judging);judging=0;S.held=[];save()},
  align(){if(S.solved)return;S.pos=[...TARGET];save()},
  door(){S.open=!S.open;save()},
  solve(){cancel(judging);judging=0;S.pos=[...TARGET];S.held=[];S.solved=S.open=true;save()},
  resetPuzzle(){cancel(judging);judging=0;Object.assign(S,oppRoom.state());anim.drag=null;save()},
  clue:v=>showClue(CLUE[v])
 }
};
const glowGoal=id=>S.held.includes(id)?1:roomState('opposites').solved?.35:0;
const echoGoal=id=>S.held.includes(id^4)&&!S.held.includes(id)?1:0;
const oppHit=id=>'pillar'+(id<4?'W':'E')+ELEM[id%4].name;

/* ---- Chamber of Weights: rules ---- */
const VAL={A:46,B:17,C:73,D:59,E:23,F:38}, NEED=128, LETTERS=Object.keys(VAL);
const HOMEW={A:[200,390],F:[310,390],C:[420,390],E:[200,510],B:[310,510],D:[420,510]};   // not in order of weight
const WHOME={W:HOMEW,E:Object.fromEntries(LETTERS.map(c=>[c,[mx(HOMEW[c][0]),HOMEW[c][1]]]))};
const CRADLE_Y=470,SLOT=[[-26,-12],[26,-12],[0,28]],FLOOR_SCALE=.78,CRADLE_SCALE=.62;
const dice=n=>[1,2,4][Math.min(n,3)-1];           // failure n: 1d6, 2d6, then 4d6 from the third
const isLoaded=(s,v,c)=>s.load[v].includes(c);
const weightless=(s,v,c)=>{const o=other(v);return isLoaded(s,o,c)&&(!isLoaded(s,v,c)||s.ord[o+c]<s.ord[v+c])};
const total=(s,v)=>s.load[v].reduce((t,c)=>t+(weightless(s,v,c)?0:VAL[c]),0);
const gateGoal=(s,v)=>{if(s.solved)return 1;const n=s.load[v].length,t=total(s,v);if(!n||t>NEED)return 0;if(n===3&&t===NEED)return 1;return .12+.5*t/NEED};
const bothCorrect=s=>SIDES.every(v=>s.load[v].length===3&&total(s,v)===NEED);
let weighing=0;
function loadWeight(v,c){
 if(S.solved||weighing)return;
 if(isLoaded(S,v,c)){S.load[v]=S.load[v].filter(x=>x!==c);delete S.ord[v+c];afterChange(null);save();return}
 if(S.load[v].length>=3){anim.refuse[v]=1;return}
 S.load[v].push(c);S.ord[v+c]=++S.n;
 const[x,y]=slotAt(v,S.load[v].length-1);burst(x,y,'#c8b48a',10);
 if(S.load[v].length===3)weighing=later(1100,()=>{weighing=0;judgeWeights(v)});
 else afterChange(v);
 save();
}
function afterChange(v){if(v&&total(S,v)>NEED){anim.slam[v]=1;shake();burst(GATE[v],300,'#bfb4a0',24)}if(bothCorrect(S))solveWeights()}
function judgeWeights(v){
 if(total(S,v)===NEED){burst(GATE[v],300,'#e9d9ff',28);if(bothCorrect(S))solveWeights();save();return}
 S.fails++;const n=dice(S.fails),rolls=Array.from({length:5},()=>roll(n,6));
 S.log.unshift({n:S.fails,v,dice:n+'d6',loaded:[...S.load[v]],rolls:rolls.map(r=>r.total)});S.log.length=Math.min(S.log.length,12);
 dmLog(`<b>Weights failure #${S.fails}</b> in the ${SIDE_NAME[v]} chamber (${S.load[v].join(', ')}): ${n}d6 Force to each character there. Rolled for five characters: ${rolls.map(r=>r.total).join(', ')}<br>`+rolls.map((r,i)=>`${i+1}: ${r.text}`).join('<br>'));
 S.load={W:[],E:[]};S.ord={};
 for(const s of SIDES){anim.slam[s]=1;burst(GATE[s],300,'#d8d0c0',30)}
 anim.force=1;ripple(GATE[v],460,'#d6e6ff',{speed:420,life:1.1,width:10});ripple(GATE[v],460,'#ffffff',{speed:260,life:.9});shake();
 save();
}
function solveWeights(){if(S.solved)return;S.solved=true;for(const v of SIDES){burst(GATE[v],300,'#f0e2ff',40);ripple(GATE[v],300,'#c9a2ff',{speed:260,life:1.3})}dmLog('<b>Chamber of Weights solved.</b> Both gates are raised and locked open.')}
const slotAt=(v,i)=>[GATE[v]+SLOT[i][0],CRADLE_Y+SLOT[i][1]+(anim.gate?.[v]??0)*34];
const weightGoal=(v,c)=>{const i=S.load[v].indexOf(c);return i<0?[...WHOME[v][c],FLOOR_SCALE]:[...slotAt(v,i),CRADLE_SCALE]};
const wkey=(v,c)=>v+c;
const wgtRoom={
 id:'weights',floor:'temple',name:'Chamber of Weights',area:[120,300,1320,300],seed:41,
 shape:[W_WGT,E_WGT],
 state:()=>({load:{W:[],E:[]},ord:{},n:0,fails:0,log:[],solved:false}),
 secrets:['Hidden values','Pulley totals','B + C + F'],
 paint:L=>{},
 sprites:{
  ...Object.fromEntries(LETTERS.flatMap(c=>[['w'+c,()=>spriteLayer(116,116,L=>dlWeight(L,c),60+c.charCodeAt(0))],['g'+c,()=>spriteLayer(116,116,L=>{dlWeight(L,c);L.a.save();L.a.globalCompositeOperation='source-atop';L.a.fillStyle='#958cb0b8';L.a.fillRect(-58,-58,116,116);L.a.restore()},60+c.charCodeAt(0))]])),
  cradle:()=>spriteLayer(160,160,L=>dlCradle(L),71),
  wheel:()=>spriteLayer(90,90,L=>{const r=36;dropShadow(L,circle(0,0,r),8);fill(L,circle(0,0,r),'#1a141c',mat(90));iron(L,circle(0,0,r-4),7,228);for(let k=0;k<6;k++){const a=k/6*TAU;iron(L,line([0,0],[Math.cos(a)*(r-6),Math.sin(a)*(r-6)]),4,215)}fill(L,circle(0,0,8),rgb(TONE.bronze),mat(240,210));ink(L,circle(0,0,8),2)},72),
  lattice:assetSprite('portcullis','lattice',{variant:'black iron'}),
  chain:assetSprite('linkedChain','run',{variant:'blackened'})},
 enter(){weighing=0;Object.assign(anim,{gate:{W:gateGoal(S,'W'),E:gateGoal(S,'E')},slam:{W:0,E:0},refuse:{W:0,E:0},force:0,drag:null,p:{},g:{}});
  for(const v of SIDES)for(const c of LETTERS){anim.p[wkey(v,c)]=weightGoal(v,c);anim.g[wkey(v,c)]=weightless(S,v,c)?1:0}
  const pending=S.solved?null:SIDES.find(v=>S.load[v].length===3&&total(S,v)!==NEED);   // a judgement interrupted by a refresh or a change of floor
  if(pending)weighing=later(900,()=>{weighing=0;judgeWeights(pending)})},
 reset(){weighing=0;anim.drag=null},
 hits:()=>[
  ...SIDES.flatMap(v=>[
   {id:'wPlaque'+v,x:WPLAQUE[v][0],y:WPLAQUE[v][1],w:200,h:50,label:`${SIDE_NAME[v]} inscription`,click:()=>showClue(WCLUE[v])},
   {id:'xPlaque'+v,x:XPLAQUE[v][0],y:XPLAQUE[v][1],w:200,h:50,label:'Inscription',click:()=>showClue(WCLUE.X)}]),
  ...(S.solved?[]:SIDES.flatMap(v=>LETTERS.map(c=>{const[x,y,s]=anim.p[wkey(v,c)]||weightGoal(v,c);return{id:'weight'+v+c,x,y,r:s>.7?36:26,label:`${SIDE_NAME[v]} weight ${c}`,click:()=>loadWeight(v,c),
   drag:weighing?null:{move:(dx,dy,px,py)=>{anim.drag={v,c,x:px,y:py}},end:(dx,dy,px,py)=>{anim.drag=null;const near=Math.hypot(px-GATE[v],py-CRADLE_Y)<92;if(near!==isLoaded(S,v,c))loadWeight(v,c)},cancel:()=>anim.drag=null}}})))],
 doors:()=>SIDES.map(v=>({a:[GATE[v]-54,270],b:[GATE[v]+54,270],open:S.solved?anim.gate[v]:0})),
 animating(){
  const off=(a,b)=>Math.abs(a-b)>.003;if(anim.drag||anim.force>.003)return true;
  for(const v of SIDES){if(off(anim.gate[v],gateGoal(S,v))||anim.slam[v]>.003||anim.refuse[v]>.003)return true;
   for(const c of LETTERS){const p=anim.p[wkey(v,c)],q=weightGoal(v,c);if(off(p[0],q[0])||off(p[1],q[1])||off(p[2],q[2])||off(anim.g[wkey(v,c)],weightless(S,v,c)?1:0))return true}}
  return false;
 },
 update(t,dt){
  for(const v of SIDES){const goal=gateGoal(S,v),up=goal>anim.gate[v];anim.gate[v]=up?approach(anim.gate[v],goal,2.2,dt):approach(anim.gate[v],goal,18,dt);
   anim.slam[v]*=Math.exp(-dt*4);if(anim.slam[v]<.003)anim.slam[v]=0;anim.refuse[v]*=Math.exp(-dt*5);if(anim.refuse[v]<.003)anim.refuse[v]=0;
   for(const c of LETTERS){const k=wkey(v,c),p=anim.p[k],q=weightGoal(v,c);for(let i=0;i<3;i++)p[i]=approach(p[i],q[i],7,dt);anim.g[k]=approach(anim.g[k],weightless(S,v,c)?1:0,4,dt)}}
  anim.force*=Math.exp(-dt*2.5);if(anim.force<.003)anim.force=0;
 },
 environmentLights(){for(const[x,y]of torchesAt(WGT_TORCH))light(x,y,74,420,[1,.6,.28],1.5*.86*torch)},
 lights(){for(const v of SIDES){const g=anim.gate[v];if(g>.02)light(GATE[v],268,60,80+g*220,[.8,.6,1],1.4*g)}if(anim.force>.02)light(AX,450,90,600,[.75,.85,1],2.5*anim.force)},
 draw(t){
  for(const v of SIDES){
   const g=anim.gate[v],gx=GATE[v],cy=CRADLE_Y+g*34,jig=anim.slam[v]*6*Math.sin(t*60),ref=anim.refuse[v]*4*Math.sin(t*50);
   // gate: the lattice lifts into the wall slot
   draw('lattice',gx-64,300-24-g*46+jig,128,49,{clip:[gx-64,268,gx+64,345],glow:0});
   put('wheel',gx,340,{rot:g*TAU*1.3});
   put('cradle',gx+ref,cy+jig,{shadow:true});
   drawChain(gx,300,330);drawChain(gx+ref,374,cy+jig);
   const onCradle=[],onFloor=[];for(const c of LETTERS)(isLoaded(S,v,c)?onCradle:onFloor).push(c);
   for(const c of[...onFloor,...onCradle]){if(anim.drag&&anim.drag.v===v&&anim.drag.c===c)continue;drawWeight(v,c,hoverId==='weight'+v+c)}
  }
  if(anim.drag){const{v,c,x,y}=anim.drag;drawWeight(v,c,true,[x,y,FLOOR_SCALE*1.08])}
  for(const v of SIDES)effect('mist',v==='W'?120:840,300,600,300,{c1:[.16,.12,.26]});
 },
 atmosphere(t,dt){
  for(const[x,y]of torchesAt(WGT_TORCH))flame(x,y,x*.017,t,dt,.8);
  for(const v of SIDES)for(const c of LETTERS){const k=anim.g[wkey(v,c)];if(k>.3&&Math.random()<dt*2*k){const p=anim.p[wkey(v,c)];spark({x:p[0]+(Math.random()-.5)*40,y:p[1]+(Math.random()-.5)*40,vy:-14,d:1.6,r:1.6,c:'#b9a6e0'})}}
  if(S.solved)for(const v of SIDES)blob(GATE[v],280,60,'#b67cff',.28);
 },
 dmStatus:()=>`Weights: <b class="${S.solved?'ok':'no'}">${S.solved?'solved, gates locked open':'unsolved'}</b> · West ${wDesc('W')} · East ${wDesc('E')} · failures ${S.fails} (next: ${dice(S.fails+1)}d6)`,
 dm(){const row=v=>`<tr><td><b>${SIDE_NAME[v]}</b></td><td>${LETTERS.map(c=>btn(`load:${v}:${c}`,c+(weightless(S,v,c)?'&#8320;':''),isLoaded(S,v,c))).join('')}</td><td><b>${total(S,v)}</b> / ${NEED}</td><td>${gateWord(S,v)}</td></tr>`;return `
 <h2>Hidden values</h2><div>${LETTERS.map(c=>`${c} ${VAL[c]}`).join(' · ')} (total 256, each pulley needs ${NEED}).</div>
 <div>Solutions: one version B + C + F, the other A + D + E. Either way round. No pair reaches 128, so every success uses three weights with weight.</div>
 <div><i>Loading a weight makes its twin in the other version weightless (faded) until it is taken off. The third weight on a cradle judges that version. Wrong: both gates slam, every weight returns to the floor, and each character in that version takes Force damage: 1d6, then 2d6, then 4d6 from the third failure on. One or two weights never hurt.</i></div>
 <h2>Pulley totals</h2><table><tr><th>Version</th><th>Weights (lit = on the cradle, &#8320; = weightless)</th><th>Total</th><th>Gate</th></tr>${row('W')}${row('E')}</table>
 <h2>Overrides</h2>${btn('solve','Solve: load both and raise the gates')}${btn('gates',S.solved?'Lower the gates (unsolve)':'Raise and lock the gates',S.solved)}${btn('clear','Return all weights to the floor')}${btn('fails:0','Reset failure counter')}${btn('resetPuzzle','Reset puzzle (keeps the map revealed)')}
 <h2>Failure counter and damage history</h2><div>Failures: <b>${S.fails}</b>. Next failure: <b>${dice(S.fails+1)}d6</b> Force.</div>${S.log.length?S.log.map(l=>`<div><b>#${l.n}</b> ${SIDE_NAME[l.v]} (${l.loaded.join(', ')}): ${l.dice} Force, rolled ${l.rolls.join(', ')}</div>`).join(''):'<div>None yet.</div>'}`},
 dmHandouts:()=>`${btn('clue:W','Show West inscription')}${btn('clue:E','Show East inscription')}${btn('clue:X','Show the gate inscription')}<div><b>West:</b> <i>${WCLUE.W.join(' ')}</i><br><b>East:</b> <i>${WCLUE.E.join(' ')}</i><br><b>Both chambers:</b> <i>${WCLUE.X.join(' ')}</i></div>`,
 commands:{
  load:(v,c)=>{if(S.solved)return;cancel(weighing);weighing=0;if(isLoaded(S,v,c)){S.load[v]=S.load[v].filter(x=>x!==c);delete S.ord[v+c]}else if(S.load[v].length<3){S.load[v].push(c);S.ord[v+c]=++S.n}if(bothCorrect(S))solveWeights();save()},
  solve(){cancel(weighing);weighing=0;S.load={W:['B','C','F'],E:['A','D','E']};S.ord={};for(const v of SIDES)for(const c of S.load[v])S.ord[v+c]=++S.n;S.solved=true;save()},
  gates(){S.solved=!S.solved;save()},
  clear(){cancel(weighing);weighing=0;S.load={W:[],E:[]};S.ord={};save()},
  fails:n=>{S.fails=n;save()},
  resetPuzzle(){cancel(weighing);weighing=0;Object.assign(S,wgtRoom.state());anim.drag=null;save()},
  clue:k=>showClue(WCLUE[k])
 }
};
const gateWord=(s,v)=>{if(s.solved)return'locked open';const n=s.load[v].length,t=total(s,v);if(!n)return'shut';if(t>NEED)return'slammed (overweight)';if(n===3&&t===NEED)return'fully raised';return'partly raised'};
const wDesc=v=>{const s=roomState('weights');return `${s.load[v].join('')||'empty'} = ${total(s,v)}`};
/* a hanging chain, drawn as overlapping short runs of the canonical chain turned upright */
function drawChain(x,y0,y1){const len=y1-y0;if(len<4)return;const n=Math.max(1,Math.ceil(len/52)),step=len/n;for(let i=0;i<n;i++)put('chain',x,y0+step*(i+.5),{rot:TAU/4,scale:Math.min(.56,(step+8)/108),glow:0})}
function drawWeight(v,c,hover,at){
 const k=wkey(v,c),[x,y,s]=at||anim.p[k],g=anim.g[k];
 if(!at&&s>.7)draw(IMG._shadow,x-40,y-34,80,80,{glow:0});
 if(g<.99)put('w'+c,x,y,{scale:s,alpha:1-g*.92,glow:hover?.5:.15});
 if(g>.01)put('g'+c,x,y,{scale:s,alpha:g*.62,glow:.25});
}

/* ---- the Chamber of the Deadman's Key ---- */
const sanctumSurge=()=>{const a=ANIMS.sanctum?.collapse||0;return a>0&&a<1?Math.sin(Math.PI*a):0};
function takeKey(){
 if(S.taken)return;S.taken=S.collapsed=true;save();
 anim.collapse=.001;dmLog("<b>The Deadman's Key was taken.</b> The realities collapse into one.");
 burst(780,150,'#f0e0ff',50);shake();
 for(const[ms,fn]of[[700,()=>{shake();burst(AX,700,'#b67cff',60)}],[1500,()=>{shake();for(const v of SIDES)burst(GATE[v],300,'#c9a2ff',40)}],[2300,()=>{shake();burst(AX,450,'#ffffff',80)}],[3100,()=>{shake();burst(AX,900,'#e0c8ff',80)}]])later(ms,fn);
 later(4000,()=>{arriving=true;goTo('mSanctum')});
}
const sanctumRoom={
 id:'sanctum',floor:'temple',name:"Chamber of the Deadman's Key",area:KEYROOM,seed:51,
 state:()=>({taken:false,collapsed:false}),
 secrets:['Taking the key collapses'],
 paint:L=>{},
 sprites:{key:()=>spriteLayer(120,70,L=>dlKey(L),81)},
 enter(){anim.collapse=0;anim.hover=0},
 hits:()=>S.taken?[]:[{id:'deadmansKey',x:780,y:150,r:48,label:"The Deadman's Key",click:takeKey}],
 animating(){return anim.collapse>0&&anim.collapse<1},
 update(t,dt){if(anim.collapse>0)anim.collapse=Math.min(1,anim.collapse+dt/4)},
 environmentLights(){for(const[x,y]of[[500,110],[1060,110],[520,200],[1040,200]])light(x,y,60,240,MAGIKITE,1,true)},
 lights(){light(780,150,90,330,[.78,.55,1],1.3+4*sanctumSurge()+(S.taken?0:.6))},
 draw(t){
  if(!S.taken)put('key',780,150+Math.sin(t*1.4)*2,{glow:.6+(hoverId==='deadmansKey'?.6:0),shadow:true});
  const a=anim.collapse;if(a>0&&a<1){const k=Math.sin(Math.PI*a);
   effect('veil',AX-60-a*700,60,120+a*1400,1140,{amt:k*2.4,c1:[.3,.1,.55],c2:[.9,.6,1],c3:[1,.9,1]});
   effect('portal',780-200-a*300,150-200-a*300,400+a*600,400+a*600,{amt:k*1.6})}
 },
 atmosphere(t,dt){
  blob(780,150,120+12*Math.sin(t*1.6),MK,.3);
  for(const[x,y]of[[500,110],[1060,110],[520,200],[1040,200],[660,90],[900,90]])if(Math.random()<dt*1.5)spark({x,y,vx:(Math.random()-.5)*40,vy:-30,d:1.4,r:1.8,c:'#d2b4ff'});
  if(!S.taken)motes(700,90,160,120,dt,{rate:3,c:'#e8d6ff',vy:-10,r:1.4,life:3});
 },
 dmStatus:()=>`Key: <b>${S.taken?'taken':'on the pedestal'}</b> · temple <b>${S.collapsed?'merged':'doubled'}</b>`,
 dm:()=>`<div>Taking the key collapses the doubled temple into one, permanently: the players are carried to the merged temple, and the entrance then leads to the Astral Sea.</div>${btn('take',"Take the key (play the collapse)")}${btn('collapse','Collapse reality now')}`,
 commands:{take:()=>takeKey(),collapse(){S.taken=S.collapsed=true;save();goTo('mSanctum')}}
};

/* ========================================= Floor 3b: the merged temple ==== */
const M_OPP=[300,660,960,420], M_WGT=[300,300,960,300], M_VEST=[720,1080,120,120];
const M_TRACK=780, M_PLAQUE=[1080,704], M_WPLAQUE=[1080,578], M_DOOR=480;
const M_TORCH=[[620,682,0],[940,682,0],[322,900,-TAU/4],[1238,900,TAU/4],[322,450,-TAU/4],[1238,450,TAU/4]];
function paintMerged(L){
 const T={tone:templeWall};
 // Chamber of Opposites, one reality: pillars set in their solved places
 const opp=box(...M_OPP);flagstones(L,opp,{x:M_OPP[0],y:M_OPP[1],w:M_OPP[2],h:M_OPP[3],tone:templeTone});
 const ves=box(...M_VEST);flagstones(L,ves,{x:M_VEST[0],y:M_VEST[1],w:M_VEST[2],h:M_VEST[3],tone:templeTone});
 clipTo(L,opp,()=>{for(const y of ROWS)pillarTrack(L,M_TRACK,y)});
 place(L,'plaque',...M_PLAQUE,{w:172,h:42});
 for(let i=0;i<4;i++){const x=M_TRACK+TARGET[i]*STEP,y=ROWS[i];at(L,x,y,()=>{dropShadow(L,circle(0,0,46),16);PROPS.sealPillar(L,{glyph:ELEM[i].glyph,color:ELEM[i].color.map(v=>v*255),stone:[108,98,116]})},0,PILLAR/116)}
 // Chamber of Weights, one reality: one gate, raised, all six burdens on one cradle
 const wg=box(...M_WGT);flagstones(L,wg,{x:M_WGT[0],y:M_WGT[1],w:M_WGT[2],h:M_WGT[3],tone:templeTone});
 clipTo(L,wg,()=>{engrave(L,circle(AX,CRADLE_Y+17,74),2.2);engrave(L,circle(AX,CRADLE_Y+17,82),1.2)});
 place(L,'plaque',...M_WPLAQUE,{w:200,h:40});
 paintAssetPart(L,'portcullis','guides',AX,300,{variant:'black iron'});
 dlPulleyHousing(L,AX,340);
 sanctumPaint(L,true);
 // walls
 walls(L,[[[726,240],[420,240],[420,60],[1140,60],[1140,240],[834,240]]],T);
 walls(L,[[[420,600],[300,600],[300,300],[726,300]],[[834,300],[1260,300],[1260,600],[540,600]]],T);
 walls(L,[[[720,1080],[300,1080],[300,660],[420,660]],[[540,660],[1260,660],[1260,1080],[840,1080]]],T);
 walls(L,[[[720,1200],[720,1080]],[[840,1080],[840,1200]]],T);
 paintAssetPart(L,'masonryArch','body',ENTRY[0],ENTRY[1],{variant:'blue-grey'});
 for(const[x,y,r]of M_TORCH)place(L,'wallTorch',x,y,{rot:r,metal:'iron'});
 for(const[x,y,n]of[[340,1050,6],[1220,700,4],[340,560,5]])place(L,'rubble',x,y,{n});
 for(const[x,y]of[[1220,1040],[340,700]])place(L,'urn',x,y,{r:18,color:[94,88,112]});
}
const MERGED_CLUE=[...CLUE.W,...CLUE.E], MERGED_WCLUE=[...WCLUE.W,...WCLUE.E,...WCLUE.X];
const mOppRoom={
 id:'mOpposites',floor:'merged',name:'Chamber of Opposites',area:M_OPP,seed:61,revealed:true,shape:[M_OPP,M_VEST],
 state:()=>({}),
 paint:L=>{},
 sprites:{door:()=>{reseed(77);return doorLeaf(TONE.iron)}},
 enter(){anim.flash=0;if(collapsed())prepareFloor('town');else prepareFloor('temple')},
 hits:()=>[{id:'mPlaque',x:M_PLAQUE[0],y:M_PLAQUE[1],w:180,h:56,label:'Inscription',click:()=>showClue(MERGED_CLUE)},
  {id:'templeExit',x:ENTRY[0],y:ENTRY[1]-6,w:120,h:70,label:'Temple exit',click:()=>goTo('town')}],
 doors:()=>[{a:[M_DOOR-60,630],b:[M_DOOR+60,630],open:1}],
 animating(){return false},
 environmentLights(){for(const[x,y]of torchesAt(M_TORCH))light(x,y,74,420,[1,.6,.28],1.5*.86*torch);for(let i=0;i<4;i++)light(M_TRACK+TARGET[i]*STEP,ROWS[i],72,200,ELEM[i].color,.9,true);light(ENTRY[0],ENTRY[1]-30,70,260,[.75,.75,.95],1.4,true)},
 draw(t){slidingDoors('door',M_DOOR,604,1,{w:120,clip:[M_DOOR-60,590,M_DOOR+60,680]});effect('portal',ENTRY[0]-48,ENTRY[1]-44,96,96,{amt:.7,c1:[.75,.75,.9]});effect('mist',300,660,960,420,{c1:[.18,.15,.26]})},
 atmosphere(t,dt){for(const[x,y]of torchesAt(M_TORCH))flame(x,y,x*.011,t,dt,.8);for(let i=0;i<4;i++)blob(M_TRACK+TARGET[i]*STEP,ROWS[i],58,ELEM[i].css,.2);blob(ENTRY[0],ENTRY[1]-10,80,'#d9d9ff',.3);motes(720,1080,120,120,dt,{rate:2,c:'#e6e6ff',vy:-12,r:1.4,life:3})},
 dmStatus:()=>`Temple: <b class="${collapsed()?'ok':'no'}">${collapsed()?'merged (permanent)':'NOT collapsed: you are previewing the merged temple'}</b>`,
 dm:()=>collapsed()?`<div>One reality. Both puzzles stay solved. The exit arch at the bottom now leads to the Astral Sea trading town.</div>${btn('town','Send players to the town')}`:`<div>The key has not been taken. Players see the merged temple only while you preview it.</div>${btn('collapse','Collapse reality now')}${btn('back','Back to the doubled temple')}`,
 commands:{town:()=>goTo('town'),collapse(){inRoom('sanctum',()=>{S.taken=S.collapsed=true;save()});save()},back:()=>goTo('opposites')}
};
const mWgtRoom={
 id:'mWeights',floor:'merged',name:'Chamber of Weights',area:M_WGT,seed:62,revealed:true,
 state:()=>({}),
 paint:L=>{},
 sprites:{...Object.fromEntries(LETTERS.map(c=>['w'+c,()=>spriteLayer(116,116,L=>dlWeight(L,c),60+c.charCodeAt(0))])),cradle:()=>spriteLayer(160,160,L=>dlCradle(L),71),
  wheel:()=>spriteLayer(90,90,L=>{const r=36;dropShadow(L,circle(0,0,r),8);fill(L,circle(0,0,r),'#1a141c',mat(90));iron(L,circle(0,0,r-4),7,228);for(let k=0;k<6;k++){const a=k/6*TAU;iron(L,line([0,0],[Math.cos(a)*(r-6),Math.sin(a)*(r-6)]),4,215)}fill(L,circle(0,0,8),rgb(TONE.bronze),mat(240,210));ink(L,circle(0,0,8),2)},72),
  lattice:assetSprite('portcullis','lattice',{variant:'black iron'}),chain:assetSprite('linkedChain','run',{variant:'blackened'})},
 hits:()=>[{id:'mwPlaque',x:M_WPLAQUE[0],y:M_WPLAQUE[1],w:200,h:50,label:'Inscription',click:()=>showClue(MERGED_WCLUE)}],
 doors:()=>[{a:[AX-54,270],b:[AX+54,270],open:1}],
 animating(){return false},
 lights(){light(AX,268,60,300,[.8,.6,1],1.2)},
 draw(){
  const cy=CRADLE_Y+34;draw('lattice',AX-64,300-24-46,128,49,{clip:[AX-64,268,AX+64,345],glow:0});
  put('wheel',AX,340,{rot:1.3*TAU});put('cradle',AX,cy,{shadow:true});
  LETTERS.forEach((c,i)=>{const a=i/6*TAU-TAU/4+TAU/12,r=40;put('w'+c,AX+Math.cos(a)*r,cy+Math.sin(a)*r,{scale:.42,glow:.2})});
  drawChain(AX,300,330);drawChain(AX,374,cy);
  effect('mist',300,300,960,300,{c1:[.16,.13,.24]});
 }
};
const mSanRoom={
 id:'mSanctum',floor:'merged',name:"Chamber of the Deadman's Key",area:KEYROOM,seed:63,revealed:true,
 state:()=>({}),
 paint:L=>{},
 enter(){anim.flash=0;if(collapsed())prepareFloor('town');if(arriving){arriving=false;anim.flash=1;anim.settle=1;later(60,()=>{burst(780,150,'#f4eaff',70);ripple(780,150,'#e0c8ff',{speed:420,life:1.6,width:12});ripple(AX,700,'#c9a2ff',{speed:500,life:2});shake()})}else anim.settle=0},
 animating(){return anim.flash>.003||anim.settle>.003},
 update(t,dt){anim.flash*=Math.exp(-dt*1.6);if(anim.flash<.003)anim.flash=0;anim.settle*=Math.exp(-dt*1.2);if(anim.settle<.003)anim.settle=0},
 environmentLights(){for(const[x,y]of[[500,110],[1060,110],[520,200],[1040,200]])light(x,y,60,240,MAGIKITE,1,true);light(780,150,90,300,[.78,.6,1],1,true)},
 lights(){if(anim.settle>.02)light(780,500,120,900,[.85,.75,1],3*anim.settle)},
 draw(){if(anim.settle>.01)effect('veil',AX-60-anim.settle*500,60,120+anim.settle*1000,1140,{amt:anim.settle*1.6,c1:[.3,.12,.55],c2:[.9,.7,1],c3:[1,.95,1]})},
 atmosphere(t,dt){blob(780,150,80,MK,.18);for(const[x,y]of[[500,110],[1060,110],[520,200],[1040,200]])if(Math.random()<dt)spark({x,y,vx:(Math.random()-.5)*30,vy:-24,d:1.4,r:1.6,c:'#d2b4ff'})},
 dmStatus:()=>`Key: <b>taken</b>; the pedestal is empty.`,
 dm:()=>`<div>Restoring the doubled temple undoes the collapse (for mistakes only). Puzzle states are kept.</div>${btn('restore','Restore the doubled temple')}`,
 commands:{restore(){inRoom('sanctum',()=>{S.taken=S.collapsed=false;save()});goTo('opposites')}}
};

/* ============================================ Floor 4: the Astral Sea town ==== */
/* Compact street-level urban waterfront block at true 5-ft battlemap scale (60 u = 5 ft).
   West/North/South edges continue off-map to imply a larger settlement; East opens onto the Astral Sea & docks. */
const BLOCK=[[-40,-40],[1310,-40],[1360,240],[1330,550],[1260,840],[1080,990],[820,1060],[540,1120],[-40,1120]];
const PIER=[1320,550], SHIPS=[[1655,345,-.04,0],[1645,765,.05,1]], ARCH=[190,550];
const TOWN_LAMPS=[[380,440],[380,660],[640,340],[920,340],[640,760],[960,760],[1170,440],[1170,660],[1460,492],[1460,608]];
const STALLS=[
 [610,415,134,68,0,[154,50,54],[234,218,186]],
 [955,415,134,68,0,[52,86,144],[228,224,214]],
 [610,695,134,68,TAU/2,[68,122,74],[232,222,194]],
 [955,695,134,68,TAU/2,[162,114,44],[238,228,198]]
];
function paintTown(L){
 dlAstralSky(L,W,H);
 // distant drifting astral rocks out in the silver void
 for(const[x,y,s]of[[1840,120,44],[1690,995,52],[1430,975,28],[1875,555,26]]){
  reseed(x+y);dlFloatingRock(L,ngon(7,s,R(),s*.72).map(([a,b])=>[a+x,b+y]),{depth:s*.65});
 }
 reseed(19);
 const land=dlFloatingRock(L,BLOCK,{depth:74});
 // weathered urban cobblestone base across the entire street-level block
 clipTo(L,land,()=>{
  cobbles(L,land,{x:0,y:0,w:1400,h:1080,tone:[[142,138,148],[130,126,138],[152,146,154],[122,120,132]],size:28});
  // dressed flagstone market square & commercial plaza pavement
  const plaza=box(495,330,585,440,18);
  flagstones(L,plaza,{x:480,y:300,w:660,h:480,tone:[[156,150,158],[144,140,150],[166,158,164]],cracks:.18,shine:48});
  ink(L,plaza,4,'#4c4658',mat(158));
  // raised stone apron under the arrival arch
  const archPad=box(95,435,190,230,14);
  flagstones(L,archPad,{x:60,y:420,w:240,h:240,tone:[[134,126,148],[122,116,138],[144,136,156]],cracks:.22,shine:55});
  ink(L,archPad,3.4,'#3c344c',mat(162));
  // stone waterfront quay kerb along the east & south-east astral cliff edge
  const quayEdge=[[1304,-20],[1352,240],[1324,475]];
  const quayEdgeS=[[1324,625],[1254,835],[1074,982],[815,1052],[540,1105]];
  for(const run of[quayEdge,quayEdgeS]){
   const kp=dlStrip(run,26);
   stone(L,kp,520,-20,860,1140,[154,148,160],{top:186,ink:2.6,hatch:4,shine:36});
  }
 });

 // Astral docking quay jutting out over the silver void between the two vessels
 for(let x=PIER[0];x<1780;x+=120)paintAssetPart(L,'pierDeck','span',x+60,PIER[1],{variant:'silvered timber'});
 for(const x of[1410,1560,1710])for(const y of[PIER[1]-54,PIER[1]+54])paintAssetPart(L,'mooringBitts','body',x,y,{variant:'silvered timber'});
 paintAssetPart(L,'hempCoil','coil',1515,PIER[1]-18,{variant:'salt-bleached'});
 paintAssetPart(L,'stockAnchor','body',1258,690,{variant:'salt worn',rot:.45});
 for(const[x,y]of[[1235,425],[1282,445],[1205,735],[1248,770],[1625,530]])place(L,'supplyCrate',x,y,{rot:R()*.35});
 for(const[x,y]of[[1272,388],[1222,382],[1162,762],[1120,790]])place(L,'uprightBarrel',x,y,{r:22});

 // 5 detailed, true-scale buildings (22-38 ft across) extending past north/west/south edges to imply a continuing city
 const buildings=[
  [-30,-30,360,365,[90,98,128]],       // NW Merchant Hall (continues off W & N)
  [380,-30,275,295,[152,84,66]],       // N-Central Shopfront (continues off N)
  [925,-30,335,330,[108,96,138]],      // NE Harbourmaster's Warehouse (continues off N)
  [-30,715,435,395,[126,72,62]],       // SW Corner Inn / Tavern (continues off W & S)
  [655,815,355,295,[94,114,98]]        // S-Central Trader's Rowhouse (continues off S)
 ];
 for(const[x,y,w,h,c]of buildings)dlRoof(L,x,y,w,h,{tone:c,cx:w>340?.74:.32,cy:y<0?.68:.32});
 // Harbourmaster's circular watch-turret spire overlooking the docks
 dlConeRoof(L,1225,275,78,[114,98,154]);
 // Inn signboard & welcoming street-side benches / barrels
 place(L,'tavernSign',280,702,{});
 place(L,'noticeBoard',465,280,{w:92});
 place(L,'bench',575,288,{w:94});
 place(L,'bench',145,700,{w:94});
 place(L,'uprightBarrel',415,760,{r:22});
 place(L,'uprightBarrel',422,810,{r:20});

 // Street-level market square: central well, 4 striped stalls, produce baskets, benches
 paintAssetPart(L,'drawWell','ring',780,550,{variant:'blue-grey'});
 paintAssetPart(L,'drawWell','beam',780,530,{variant:'blue-grey'});
 for(const[x,y,w,h,r,c1,c2]of STALLS){
  dlStall(L,x,y,w,h,r,c1,c2);
  const dy=r? -52 : 52;
  place(L,'produceBasket',x-34,y+dy,{r:17});
  place(L,'produceBasket',x+32,y+dy,{r:16});
 }
 place(L,'bench',780,408,{w:98});
 place(L,'bench',780,692,{w:98});

 // Planter trees & warm street lanterns
 for(const[x,y,r]of[[410,360,44],[1065,865,48]])place(L,'tree',x,y,{r});
 for(const[x,y]of TOWN_LAMPS)place(L,'lantern',x,y,{});

 // The glowing arrival archway at the western plaza entry
 paintAssetPart(L,'masonryArch','body',ARCH[0],ARCH[1],{variant:'blue-grey',rot:-TAU/4});
}
const townRoom={
 id:'town',floor:'town',name:'Astral Sea: Trading Town',area:[0,0,1920,1080],seed:91,revealed:true,
 state:()=>({}),
 paint:L=>{},
 sprites:{ship0:()=>spriteLayer(400,200,L=>dlShip(L,{hull:[110,76,50],sail:[236,236,248]}),93),ship1:()=>spriteLayer(400,200,L=>dlShip(L,{hull:[84,70,62],sail:[220,214,240]}),94)},
 grid:{area:()=>smooth(BLOCK)},
 hits:()=>[{id:'arrivalArch',x:ARCH[0],y:ARCH[1],w:96,h:160,label:'The temple archway',click:()=>goTo(collapsed()?'mOpposites':'opposites')}],
 animating(){return false},
 environmentLights(){for(const[x,y]of TOWN_LAMPS)light(x,y,74,260,[1,.78,.5],1.15*.86*torch);light(ARCH[0],ARCH[1],80,290,[.8,.8,1],1.35,true);for(const[x,y]of SHIPS)light(x+150,y,60,190,[.75,.9,1],.95,true)},
 draw(t){
  SHIPS.forEach(([x,y,rot,i])=>put('ship'+i,x+Math.sin(t*.5+i)*3,y+Math.sin(t*.8+i*2)*4,{rot:rot+Math.sin(t*.6+i)*.012,scale:.92,shadow:false}));
  effect('portal',ARCH[0]-36,ARCH[1]-52,72,104,{amt:.62,c1:[.8,.8,.95]});
 },
 atmosphere(t,dt){
  for(const[x,y]of TOWN_LAMPS)blob(x,y,38,'#ffd090',.22);
  motes(0,0,1920,1080,dt,{rate:6,c:'#ffffff',vx:6,vy:-3,r:1.4,life:7});
  for(const[x,y]of SHIPS)blob(x+135,y,34,'#bfe8ff',.25);
  blob(ARCH[0],ARCH[1],74,'#dcdcff',.28);
 },
 dmStatus:()=>`Players are in the Astral Sea trading town.`,
 dm:()=>`<div>A street-level waterfront market block in the Astral Sea. Nothing here is scripted. The archway leads back to the merged temple.</div>${btn('temple','Send players back to the temple')}`,
 commands:{temple:()=>goTo(collapsed()?'mOpposites':'opposites')}
};

/* ================================================================ dungeon ==== */
Dungeon({
 id:'dalamere',title:'Dalamere',subtitle:'The Shadow Temple of Doubling',
 floors:[
  {id:'ante',name:'Tower of Thinking: Antechamber',level:0,ambient:[.4,.36,.5],seed:3,paint:L=>boulders(L,{tones:[[60,54,66],[52,48,60],[66,58,70]]})},
  {id:'portal',name:'Tower of Thinking: Portal Chamber',level:1,ambient:[.38,.34,.5],seed:4,paint:L=>boulders(L,{tones:[[60,54,66],[52,48,60],[66,58,70]]})},
  {id:'temple',name:'Shadow Temple (doubled)',level:-1,size:[TW,TH],ambient:[.36,.33,.46],fog:true,occlusion:true,seed:5,grid:{area:()=>[W_OPP,E_OPP,CORR,W_WGT,E_WGT,KEYROOM].map(r=>box(...r))},paint:L=>{boulders(L,{tones:[[54,48,62],[46,42,56],[60,54,68]]});paintTemple(L)}},
  {id:'merged',name:'Shadow Temple (merged)',level:-1,size:[TW,TH],ambient:[.4,.37,.5],occlusion:true,seed:6,grid:{area:()=>[M_OPP,M_VEST,M_WGT,KEYROOM].map(r=>box(...r))},paint:L=>{boulders(L,{tones:[[54,48,62],[46,42,56],[60,54,68]]});paintMerged(L)}},
  {id:'town',name:'Astral Sea: Trading Town',level:0,ambient:[.66,.66,.76],seed:7,paint:paintTown}],
 rooms:[anteRoom,portalRoom,oppRoom,wgtRoom,sanctumRoom,mOppRoom,mWgtRoom,mSanRoom,townRoom]
});
