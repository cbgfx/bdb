/* The Woodland Cottage: the Phase 3 acceptance map, given day and night in Phase 5 (the original is releases/v1).
   A small timber-framed cottage at the edge of a wood: furnished room, garden, dirt path.
   Sun by day, moon by night out of doors. Indoors is always lit; sun or moon also falls in through the windows and the open door.
   The lantern burns at night.
   The DM lifts the thatched roof to show the inside. Players open the door and tend the hearth.
   Neutral wording only: who lives here is the DM's to decide. */
const IN=[520,300,600,420];                               // the room inside the walls
const ROOF=[464,244,712,532],PAD=70;                       // thatch, a little past the outer walls
const DOOR=[840,741],HINGE=[812,741],HEARTH=[555,510],CHIMNEY=[445,510],LANTERN=[905,800],CANDLE=[884,458];
const WINDOWS=[[700,300,0],[960,300,0],[1120,510,TAU/4],[640,720,TAU/2]];   // wall point, turn (outside = the turn's top)
const smoke=()=>.6*clamp((anim.fire-.25)/.75);                              // none from banked embers
const out=([x,y,r],d)=>[x+Math.sin(r)*d,y-Math.cos(r)*d];                    // a point d units outside a window
const FIRE=[1,.6,.3],WARM=[1,.7,.42],SMOKE=[TAU/2+.45,440,230];   // drifts west-north-west, over the wood
const WOOD=smooth([[-60,-60],[1980,-60],[1980,110],[1760,150],[1520,196],[1280,186],[1020,212],[760,196],[560,226],[408,300],[372,450],[396,640],[338,820],[430,1000],[500,1140],[-60,1140]]);

Dungeon({
 id:'woodland-cottage',title:'The Woodland Cottage',subtitle:'At the edge of the wood',
 seed:31,
 ambient:[.66,.61,.56],                                    // indoors: the room's own lamps, assumed, at any hour (the DM's light level); outside is the sky's
 occlusion:true,                                           // walls stop the hearth's light; the sun comes in by the windows
 sky:{cover:()=>anim.roof,                                 // rain and snow land on the roof while it is on
  indoors:[IN],windows:WINDOWS.map(([x,y,r])=>[[x-Math.cos(r)*28,y-Math.sin(r)*28],[x+Math.cos(r)*28,y+Math.sin(r)*28]])},
 state:()=>({roof:true,door:false,fire:true}),
 secrets:['lift the roof to show the players'],
 paint(L){
  meadow(L,box(0,0,W,H));
  leafLitter(L,WOOD);
  // paths: from the door to the south-east, a branch to the garden gate, walks between the beds
  dirtPath(L,[[840,780],[846,880],[930,958],[1150,992],[1400,1012],[1640,1060],[1800,1120]],{w:86});
  dirtPath(L,[[1210,1000],[1300,930],[1365,860],[1365,790]],{w:52,pebbles:40});
  dirtPath(L,[[1365,800],[1365,640]],{w:44,pebbles:60});dirtPath(L,[[1252,628],[1712,628]],{w:40,pebbles:60});
  // garden: beds in rows, herbs, a wattle fence with a gate gap
  for(const[x,crop]of[[1262,'cabbage'],[1404,'leek'],[1500,'carrot'],[1596,'bean']])gardenBed(L,x,322,76,272,{crop});
  gardenBed(L,1260,666,74,108,{crop:'herb',rows:2});gardenBed(L,1440,666,264,100,{crop:'cabbage',rows:3});
  fence(L,[[1328,800],[1230,800],[1230,282],[1730,282],[1730,800],[1402,800]]);
  for(const[x,y]of[[1250,860],[1520,850],[1700,846],[1760,520],[1770,330]])place(L,'flowers',x,y,{n:8});
  // cottage: cast shadow, floor, threshold, hearth, walls, windows
  L.a.save();L.a.filter=`blur(${12*Q}px)`;fill(L,box(486+26,266+10,684,504,8),'#05070c90');L.a.restore();
  planks(L,box(...IN),{x:IN[0],y:IN[1],w:IN[2],h:IN[3],dir:'h',board:30});
  for(const q of[[808,718,64,46],[796,762,88,30]]){dropShadow(L,slab(...q),6);stone(L,slab(...q,1.4,5),...q,[134,126,118],{top:175,ink:2,hatch:2})}
  place(L,'hearth',...HEARTH,{rot:-TAU/4});
  cottageWalls(L,[[810,720],[520,720],[520,300],[1120,300],[1120,720],[870,720]]);
  for(const[x,y,r]of WINDOWS)place(L,'window',x,y,{rot:r});
  // furnishings
  place(L,'rug',672,510,{w:92,h:150,color:[120,58,44],trim:'#d8a860'});
  place(L,'longTable',850,470,{w:160,h:64,n:5});
  for(const[x,y]of[[790,418],[866,416],[800,524],[900,526]])place(L,'stool',x,y);place(L,'chair',952,470,{rot:TAU/4});
  place(L,'candles',...CANDLE,{scale:.7});
  place(L,'bed',1080,372,{color:[70,90,120]});place(L,'chest',1080,470,{color:[118,70,42]});
  place(L,'dresser',830,318,{w:130});place(L,'waterButt',604,604,{r:14});
  for(const[x,y,r]of[[1088,682,20],[1046,694,18]])place(L,'barrel',x,y,{r});
  place(L,'crate',1086,622,{size:36,rot:-.2});place(L,'crate',994,690,{size:40,rot:.12});
  // outside the cottage
  place(L,'woodpile',684,790,{w:170});place(L,'stump',560,876,{r:24,axe:true});
  for(let i=0;i<24;i++)at(L,560+rr(-55,55),876+rr(-40,40),()=>{const q=box(-4,-1.4,rr(6,11),2.8,1);fill(L,q,'#d8b888',mat(150));ink(L,q,.8)},R()*TAU);
  place(L,'waterButt',1192,744,{r:26});place(L,'lantern',...LANTERN);
  for(const[x,y]of[[960,790],[1060,792],[500,700],[500,380]])place(L,'flowers',x,y,{n:7,spread:18});
  for(const[x,y,r]of[[420,860,28],[1180,250,30],[1820,660,34],[1700,920,30]])place(L,'bush',x,y,{r});
  // the wood
  for(const[x,y,r]of[[300,1010,24],[450,240,26],[620,170,22],[1180,170,24],[210,560,28],[330,330,22]])place(L,'fern',x,y,{r});
  place(L,'log',260,760,{l:140,rot:.4});place(L,'stump',1480,150,{r:22});place(L,'stump',150,860,{r:20});
  for(const[x,y]of[[240,720],[1380,160],[120,420]])place(L,'mushrooms',x,y,{n:4,color:[176,140,104],glow:0});
  for(const[x,y,r,kind]of[[-20,60,150],[150,20,120,'pine'],[330,90,130],[560,40,120],[760,60,110,'pine'],[980,40,130],[1210,70,110],[1400,30,120,'pine'],[1600,70,100],[1820,40,120],[1930,190,100,'pine'],
   [60,250,130,'pine'],[220,200,110],[40,470,140],[220,420,100,'pine'],[100,680,130],[250,620,90,'pine'],[40,900,140],[220,920,110,'pine'],[340,1080,110],[120,1100,120],[1880,980,110,'pine']])
   place(L,'tree',x,y,{r,kind,shadow:[r*.55,r*.18]});
 },
 sprites:{
  roof:()=>thatchRoof(ROOF[2],ROOF[3],{pad:PAD,sun:'west'}),
  chimney:()=>chimneyTop(70,84),
  coals:()=>coals(84,52),
  glass:()=>windowGlass(56),
  door:()=>spriteLayer(66,16,L=>{const b=box(-30,-6,60,12,2);dropShadow(L,b,5);for(let i=0;i<4;i++){const q=[-30+i*15,-6,14.6,12];wood(L,box(...q,1),...q,[112,74,46],{top:200,ink:1.2,knots:0})}for(const x of[-18,12])iron(L,line([x,-6],[x,6]),2.6,220);fill(L,circle(22,0,3),rgb(TONE.iron),mat(240,220));ink(L,b,2)},5)
 },
 doors:()=>[{a:[810,732],b:[870,732],open:anim.door}],
 enter(){Object.assign(anim,{roof:S.roof?1:0,door:S.door?1:0,fire:S.fire?1:.12})},
 hits:()=>[{id:'door',x:DOOR[0],y:DOOR[1],w:72,h:60,click:toggleDoor},...(S.roof?[]:[{id:'hearth',x:HEARTH[0]+10,y:HEARTH[1],r:58,click:toggleFire}])],
 update(t,dt){anim.roof=approach(anim.roof,S.roof?1:0,2.2,dt);anim.door=approach(anim.door,S.door?1:0,5,dt);anim.fire=approach(anim.fire,S.fire?1:.12,1.2,dt)},
 lights(t){
  const f=anim.fire*flick(t,1)*torch,inside=1-.85*anim.roof;
  light(HEARTH[0]+40,HEARTH[1],50,540,FIRE,2*f*inside);
  light(...CANDLE,40,190,WARM,.9*flick(t,4)*torch*inside);
  WINDOWS.forEach((w,i)=>light(...out(w,100),30,190,WARM,.9*f));
  light(DOOR[0],DOOR[1]+70,34,330,WARM,1.5*f*anim.door);
  light(...LANTERN,70,330,[1,.68,.38],1.3*flick(t,7)*torch*lampLit(...LANTERN));   // out by day
 },
 draw(t){
  put('coals',...HEARTH,{rot:-TAU/4,glow:.15+1.4*anim.fire*flick(t,1),alpha:.3+.7*anim.fire});
  const dim=.3+.7*(1-SKY.d);   // firelight in the glass is lost in daylight
  WINDOWS.forEach(w=>put('glass',...out(w,21),{rot:w[2],glow:.05+1.2*anim.fire*flick(t,2)*dim,alpha:.15+.85*anim.fire*dim}));
  const a=-anim.door*TAU*.24;put('door',HINGE[0]+Math.cos(a)*29,HINGE[1]+Math.sin(a)*29,{rot:a,glow:hoverId==='door'?1.5:.35});
  if(anim.roof>.01)draw('roof',ROOF[0]-PAD,ROOF[1]-PAD,ROOF[2]+PAD*2,ROOF[3]+PAD*2,{alpha:anim.roof,glow:0,sky:1});
  put('chimney',...CHIMNEY,{glow:.2,sky:1});
  const[sa,sl,sw]=SMOKE,cx=CHIMNEY[0]+Math.cos(sa)*sl/2,cy=CHIMNEY[1]+Math.sin(sa)*sl/2;effect('smoke',cx-sl/2,cy-sw/2,sl,sw,{rot:sa,amt:1,k:smoke(),c1:[.62,.58,.62]});
 },
 fx(t,dt){
  const show=1-anim.roof;
  if(show>.05&&anim.fire>.15)flame(HEARTH[0]+6,HEARTH[1],1,t,dt,1.25*anim.fire*show);
  if(show>.05)candleGlow(...CANDLE,t);
  blob(HEARTH[0]+6,HEARTH[1],60,'#ff7a2a',.35*anim.fire*show);
  WINDOWS.forEach(w=>blob(...out(w,70),70,'#ffb060',.16*anim.fire*torch*(1-SKY.d)));
  if(anim.door>.05)blob(DOOR[0],DOOR[1]+40,90,'#ffb060',.3*anim.door*anim.fire*torch);
  if(lampLit(...LANTERN)>.05)flame(...LANTERN,7,t,dt,.42*lampLit(...LANTERN));
  if(anim.fire>.5&&Math.random()<dt*1.2)spark({x:CHIMNEY[0]+Math.random()*10-5,y:CHIMNEY[1],vx:30+Math.random()*30,vy:-8+Math.random()*16,d:1.6,r:1.4,c:'#ffb347'});
  const night=1-SKY.d;   // fireflies after dark, in fair weather
  if(night>.3&&ALL.weather==='clear'){motes(1240,700,520,380,dt,{rate:1.6*night,c:'#d8ff86',r:1.3,life:3,spread:12});motes(380,700,500,360,dt,{rate:night,c:'#d8ff86',r:1.2,life:3,spread:12})}
 },
 dm:()=>`<div>Roof: <b class="${S.roof?'no':'ok'}">${S.roof?'ON':'LIFTED'}</b> &nbsp; Door: <b>${S.door?'open':'closed'}</b> &nbsp; Hearth: <b>${S.fire?'lit':'banked'}</b></div>
 <h2>Controls</h2>${btn('roof',S.roof?'Lift the roof':'Put the roof back',!S.roof)}
 <div>Lift the roof to show the players the inside of the cottage; put it back when they leave. The door and the hearth are clicked on the map.</div>`,
 commands:{roof(){S.roof=!S.roof;save()}}
});
function toggleDoor(){S.door=!S.door;save()}
function toggleFire(){S.fire=!S.fire;if(S.fire)burst(HEARTH[0]+6,HEARTH[1],'#ffb347',14,{from:10});save()}
