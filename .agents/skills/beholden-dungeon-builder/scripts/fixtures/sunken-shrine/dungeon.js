/* The Sunken Shrine: the Phase 2 acceptance test. Two floors, three chambers.
   Ground floor: the Antechamber and the Sanctum share one map, joined by a gated passage.
   The Antechamber lever raises that gate (same floor, another chamber).
   Below: the Cistern. Turning its valve three times drains the Sanctum pool upstairs (another floor),
   which uncovers a chest. Neutral wording: this is a test environment, not campaign lore. */
const TORCH=[1,.6,.28],torchLight=pts=>pts.forEach(([x,y])=>light(x,y,74,470,TORCH,1.6*.86*torch));   // stationary: baked, with the shared flicker
const moving=(v,goal)=>Math.abs(v-goal)>.003;
const POOL=[1410,540], GATE=[960,540], LEVER=[784,412], DOWN=[330,330], UP=[450,330], VALVE=[1262,336];
const PLAQUE=['The gate answers the hand at its side.','What the well guards, it gives up','when its water is let below.'];
const drained=()=>roomState('cistern').valve>=3;
const WALL_STONE=[[150,140,150],[138,128,142],[160,148,154],[128,120,136]];

/* ---- ground floor: Antechamber (west) ---- */
const ANTE_T=[[620,190],[190,560],[190,800],[830,290],[830,790]];
const ante={
 id:'ante',name:'Antechamber',floor:'ground',area:[180,180,660,720],seed:11,
 grid:{area:()=>[box(180,180,660,720),box(450,900,120,180)]},
 state:()=>({lever:false}),
 secrets:['raises the Sanctum gate'],
 paint(L){
  flagstones(L,box(180,180,660,900),{x:180,y:180,w:660,h:900,cracks:.5});
  spiralStair(L,...DOWN,92,18,[104,98,110]);
  ritualCircle(L,510,600,200);
  walls(L,[[[450,1080],[450,900],[180,900],[180,180],[840,180],[840,480]],[[840,600],[840,900],[570,900],[570,1080]]],{tone:WALL_STONE});
  place(L,'plaque',530,226,{w:250});place(L,'leverBase',...LEVER);
  for(const y of[520,700])place(L,'sarcophagus',236,y+40);
  place(L,'rug',510,600,{w:150,h:220,color:[86,42,64]});
  for(const[x,y,r,color]of[[730,232,20,[150,84,52]],[770,250,14,[94,88,112]],[230,880-20,18,[126,92,64]],[800,856,21,[150,84,52]]])place(L,'urn',x,y,{r,color});
  for(const[x,y,n]of[[214,420,6],[790,560,5],[620,872,7],[420,236,4]])place(L,'rubble',x,y,{n});
  for(const[x,y]of[[380,214],[804,640],[214,640]])place(L,'candles',x,y);
  for(const[x,y]of ANTE_T)place(L,'torch',x,y);
  for(const[x,y,q]of[[180,180,0],[840,180,1],[180,900,3]])place(L,'cobweb',x,y,{rot:q*TAU/4});
 },
 sprites:{lever:()=>spriteLayer(110,110,L=>PROPS.leverArm(L,{}),4)},
 enter(){Object.assign(anim,{lever:S.lever?1:0})},
 hits:()=>[
  {id:'down',x:DOWN[0],y:DOWN[1],r:80,click:()=>goTo('cistern')},
  {id:'plaque',x:530,y:226,w:254,h:54,click:()=>showClue(PLAQUE)},
  {id:'lever',x:LEVER[0],y:LEVER[1],w:60,h:84,click:pullLever}],
 animating(){return moving(anim.lever,S.lever?1:0)},
 update(t,dt){anim.lever=approach(anim.lever,S.lever?1:0,8,dt)},
 environmentLights(){torchLight(ANTE_T)},
 lights(){light(...DOWN,40,200,[.5,.45,.8],hoverId==='down'?1.4:.5)},
 draw(){put('lever',...LEVER,{rot:anim.lever*TAU/2,glow:hoverId==='lever'?1.6:.6,scale:.8})},
 atmosphere(t,dt){ANTE_T.forEach(([x,y],i)=>flame(x,y,i*7.3,t,dt));for(const[x,y]of[[380,214],[804,640],[214,640]])candleGlow(x,y,t)},
 dm:()=>`<div>Gate to the Sanctum: <b class="${S.lever?'ok':'no'}">${S.lever?'RAISED':'DOWN'}</b></div>
 <h2>Controls</h2>${btn('lever',S.lever?'Lower the gate':'Raise the gate',S.lever)}${btn('clue','Show plaque')}
 <div>The lever beside the east passage raises the Sanctum gate. The stair in the north-west corner leads down to the Cistern.<br><b>Plaque:</b> <i>${PLAQUE.join(' ')}</i></div>`,
 commands:{lever:()=>pullLever(),clue:()=>showClue(PLAQUE)}
};
function pullLever(){S.lever=!S.lever;say(S.lever?'Chains rattle beyond the east passage. The gate rises.':'The gate drops back into place.');shake();save()}

/* ---- ground floor: Sanctum (east), with the gated passage ---- */
const SAN_T=[[1240,190],[1580,190],[1730,400],[1730,690],[1240,890],[1580,890]];
const sanctum={
 id:'sanctum',name:'Sanctum',floor:'ground',area:[840,180,900,720],seed:12,
 grid:{area:()=>[box(1080,180,660,720),box(840,480,240,120)]},
 state:()=>({chest:false}),
 secrets:['turn the Cistern valve three times'],
 paint(L){
  cobbles(L,box(840,480,240,120),{x:840,y:480,w:240,h:120});
  flagstones(L,box(1080,180,660,720),{x:1080,y:180,w:660,h:720,tone:TONE.obsidian.map(c=>c.map(v=>v*1.7)),cracks:.3,shine:50});
  ritualCircle(L,...POOL,300);
  pit(L,circle(...POOL,128),{depth:6});
  ringTiles(L,...POOL,128,166,24,{tone:[[150,140,150],[132,124,140],[160,150,156]],top:215,shine:70});bronze(L,circle(...POOL,168),5,225);
  walls(L,[[[840,480],[1080,480],[1080,180],[1740,180],[1740,900],[1080,900],[1080,600],[840,600]]],{tone:WALL_STONE});
  fill(L,box(938,470,44,10,3),'#0b080c',mat(40));fill(L,box(938,600,44,10,3),'#0b080c',mat(40));   // slots the gate slides into
  place(L,'brazier',1410,236);
  for(const[x,y]of[[1150,250],[1670,250],[1150,830],[1670,830]])place(L,'gargoyle',x,y,{rot:Math.atan2(POOL[1]-y,POOL[0]-x)-TAU/4,eyes:'#ffb04a'});
  for(const[x,y,r,color]of[[1690,520,18,[150,84,52]],[1700,566,13,[94,88,112]],[1126,700,17,[126,92,64]]])place(L,'urn',x,y,{r,color});
  for(const[x,y,n]of[[1120,420,5],[1700,860,6],[1000,590,3]])place(L,'rubble',x,y,{n});
  for(const[x,y]of SAN_T)place(L,'torch',x,y);
  for(const[x,y,q]of[[1740,180,1],[1740,900,2]])place(L,'cobweb',x,y,{rot:q*TAU/4});
 },
 sprites:{
  gate:()=>doorLeaf(TONE.iron),
  chest:()=>spriteLayer(90,70,L=>PROPS.chest(L,{color:[110,64,40]}),9),
  chestOpen:()=>spriteLayer(90,70,L=>{PROPS.chest(L,{color:[110,64,40]});const b=box(-27,-17,54,25,3);fill(L,b,'#140c08',mat(70));for(let i=0;i<16;i++){const p=circle(rr(-22,22),rr(-12,4),rr(3,5));fill(L,p,rgb(TONE.gold,rr(.8,1.2)),mat(230,230,60));ink(L,p,1)}fill(L,circle(6,-6,6),'#e04a6a',mat(240,255,180));ink(L,circle(6,-6,6),1.6)},9),
  poolMask:maskOf(()=>circle(140,140,128),280,280,2)},
 enter(){Object.assign(anim,{gate:roomState('ante').lever?1:0,pool:drained()?0:1,gleam:0})},
 hits:()=>drained()&&!S.chest?[{id:'chest',x:POOL[0],y:POOL[1],r:50,click:openChest}]:[],
 animating(){return moving(anim.gate,roomState('ante').lever?1:0)||moving(anim.pool,drained()?0:1)||moving(anim.gleam,S.chest?1:0)},
 update(t,dt){anim.gate=approach(anim.gate,roomState('ante').lever?1:0,1.5,dt);anim.pool=approach(anim.pool,drained()?0:1,.55,dt);anim.gleam=approach(anim.gleam,S.chest?1:0,2,dt)},
 environmentLights(){torchLight(SAN_T);light(1410,236,80,430,[1,.58,.26],2*.86*torch)},
 lights(){
  light(...POOL,60,380,[.25,.6,.95],.9*anim.pool);
  light(...POOL,70,260,[1,.8,.4],2.2*anim.gleam);
 },
 draw(t){
  put(S.chest?'chestOpen':'chest',...POOL,{glow:hoverId==='chest'?1.4:.4+anim.gleam,shadow:true,scale:.9});
  if(anim.pool>.01)effect('water',POOL[0]-140,POOL[1]-140,280,280,{mask:'poolMask',amt:anim.pool*.62,k:.4+anim.pool*1.1,c1:[.02,.12,.22],c2:[.15,.6,.85],c3:[.6,.95,1]});
  const q=anim.gate*58,s={glow:0,clip:[940,480,980,600],rot:TAU/4};   // two iron leaves, 60 long and 30 thick, slide north and south into the walls
  draw('gate',GATE[0]-30,GATE[1]-45-q,60,30,s);draw('gate',GATE[0]-30,GATE[1]+15+q,60,30,s);
 },
 atmosphere(t,dt){
  SAN_T.forEach(([x,y],i)=>flame(x,y,i*7.3+3,t,dt));flame(1410,236,2,t,dt,1.6);
  if(anim.pool>.5&&Math.random()<dt*.8)ripple(POOL[0]+(Math.random()-.5)*150,POOL[1]+(Math.random()-.5)*150,'#7fd8ee',{speed:30,life:1.3,width:1.3,from:3});
  if(anim.gleam>.05){blob(...POOL,90,'#ffcf6a',.35*anim.gleam);if(Math.random()<dt*6)spark({x:POOL[0]+Math.random()*50-25,y:POOL[1]+Math.random()*30-15,vy:-20,d:1.4,r:1.8,c:'#ffd88a'})}
 },
 dm:()=>`<div>Gate: <b class="${roomState('ante').lever?'ok':'no'}">${roomState('ante').lever?'raised':'down'}</b> (the Antechamber lever) &nbsp; Pool: <b class="${drained()?'ok':'no'}">${drained()?'drained':'full'}</b> (the Cistern valve, below) &nbsp; Chest: <b>${S.chest?'open':'closed'}</b></div>
 <h2>Solution</h2><div>Raise the gate with the Antechamber lever, go down to the Cistern and turn the Cistern valve three times. The pool here drains and the chest at its bottom can be opened. Its contents are yours to decide.</div>
 <h2>Controls</h2>${btn('chest',S.chest?'Close the chest':'Open the chest',S.chest)}`,
 commands:{chest(){if(S.chest){S.chest=false;save()}else openChest()}}
};
function openChest(){S.chest=true;burst(...POOL,'#ffd88a',40);say('The chest at the bottom of the pool opens.');dmLog('<b>Sanctum:</b> the chest has been opened.');save()}

/* ---- underground: the Cistern ---- */
const CIS_T=[[620,190],[960,190],[1500,190],[310,620],[1610,620]],CHAN=[420,640,1080,190];
const cistern={
 id:'cistern',name:'Cistern',floor:'under',area:[300,180,1320,720],seed:13,
 state:()=>({valve:0}),
 secrets:['drains the Sanctum pool'],
 paint(L){
  flagstones(L,box(300,180,1320,720),{x:300,y:180,w:1320,h:720,tone:TONE.teal,cracks:.6,shine:60});
  spiralStair(L,...UP,92,18,[96,110,116]);
  pit(L,box(...CHAN,16),{depth:10});
  clipTo(L,box(...CHAN,16),()=>{for(let x=CHAN[0];x<CHAN[0]+CHAN[2];x+=54)stone(L,slab(x+1,CHAN[1]+CHAN[3]-34,52,34,1,3),x+1,CHAN[1]+CHAN[3]-34,52,34,[70,84,90],{top:70,ink:1.8})});
  for(let x=CHAN[0]-8;x<CHAN[0]+CHAN[2]+8;x+=46)for(const y of[CHAN[1]-20,CHAN[1]+CHAN[3]+2]){const q=[x+1,y,44,18];stone(L,slab(...q,1,4),...q,[132,146,148],{top:205,shine:50})}
  walls(L,[[[300,900],[300,180],[1620,180],[1620,900],[300,900]]],{tone:TONE.teal.map(c=>c.map(v=>v*1.25))});
  stone(L,slab(VALVE[0]-52,VALVE[1]-50,104,100,1.2,8),VALVE[0]-52,VALVE[1]-50,104,100,[96,108,112],{top:170,ink:3});
  pipe(L,[[VALVE[0],180],[VALVE[0],VALVE[1]-40]],{w:16});pipe(L,[[VALVE[0]+40,VALVE[1]],[1380,VALVE[1]],[1380,CHAN[1]+20]],{w:16});
  for(const[x,y,r]of[[1480,262,24],[1530,300,22],[1478,316,20]])place(L,'barrel',x,y,{r});place(L,'crate',1548,380,{size:48,rot:.2});place(L,'crate',1500,400,{size:42,rot:-.15});place(L,'sack',1570,440);
  for(const[x,y]of[[700,260],[1060,560]])place(L,'urn',x,y,{r:19,color:[70,104,120]});
  for(const[x,y,n]of[[360,860,6],[1560,240,5],[860,600,4]])place(L,'rubble',x,y,{n,tone:TONE.teal});
  for(const[x,y]of[[1560,860],[350,520],[1180,600]])place(L,'mushrooms',x,y,{n:5});
  place(L,'bones',640,880);for(const[x,y]of CIS_T)place(L,'torch',x,y);
  for(const[x,y,q]of[[300,180,0],[1620,180,1],[1620,900,2],[300,900,3]])place(L,'cobweb',x,y,{rot:q*TAU/4});
 },
 sprites:{valve:()=>spriteLayer(120,120,L=>PROPS.valve(L,{}),5),chanMask:maskOf(()=>box(0,0,1080,190,16),1080,190,2)},
 enter(){Object.assign(anim,{rot:S.valve*TAU/3,level:S.valve/3})},
 hits:()=>[{id:'up',x:UP[0],y:UP[1],r:80,click:()=>goTo('ante')},...(S.valve<3?[{id:'valve',x:VALVE[0],y:VALVE[1],r:56,click:turnValve}]:[])],
 animating(){return moving(anim.rot,S.valve*TAU/3)||moving(anim.level,S.valve/3)},
 update(t,dt){anim.rot=approach(anim.rot,S.valve*TAU/3,4,dt);anim.level=approach(anim.level,S.valve/3,.7,dt)},
 environmentLights(){torchLight(CIS_T)},
 lights(){light(...UP,40,200,[.5,.45,.8],hoverId==='up'?1.4:.5);light(960,CHAN[1]+90,50,520,[.2,.55,.8],.5+anim.level*.9)},
 draw(){
  if(anim.level>.02)effect('water',...CHAN,{mask:'chanMask',amt:.2+.45*anim.level,k:.15+anim.level*.9,c1:[.02,.14,.2],c2:[.12,.55,.7],c3:[.5,.9,1]});
  put('valve',...VALVE,{rot:anim.rot,glow:hoverId==='valve'?1.6:.5,shadow:true});
 },
 atmosphere(t,dt){CIS_T.forEach(([x,y],i)=>flame(x,y,i*7.3+5,t,dt));if(S.valve>0&&Math.random()<dt*S.valve*3)ripple(1380+Math.random()*20-10,CHAN[1]+30,'#8fe6ff',{speed:60,life:1,width:2})},
 dm:()=>`<div>Valve: <b class="${S.valve>=3?'ok':'no'}">${S.valve} of 3 turns</b> &nbsp; The Sanctum pool upstairs is <b>${S.valve>=3?'drained':'full'}</b>.</div>
 <h2>Controls</h2>${btn('turn','Turn the valve once')}${btn('close','Close the valve')}
 <div>Three turns opens the valve fully and drains the Sanctum pool upstairs into the channel here. The stair in the north-west corner leads back up.</div>`,
 commands:{turn:()=>turnValve(),close(){S.valve=0;save()}}
};
function turnValve(){
 if(S.valve>=3)return;S.valve++;ripple(...VALVE,'#8fe6ff',{speed:90,life:.6,width:2});
 if(S.valve===3){say('Far above, water roars away through the stone.');shake();dmLog('<b>Cistern:</b> valve fully open. The Sanctum pool is draining.')}else say('The valve groans a third of a turn.');
 save();
}

Dungeon({
 id:'sunken-shrine',title:'The Sunken Shrine',subtitle:'Two floors, three chambers',
 floors:[
  {id:'ground',name:'Temple',level:0,ambient:[.43,.4,.52],paint:L=>boulders(L),labels(c){mapLabel(c,'ANTECHAMBER',510,110);mapLabel(c,'SANCTUM',1410,110)}},
  {id:'under',name:'Cistern level',level:-1,ambient:[.3,.38,.5],light:.85,paint:L=>boulders(L,{tones:[[58,70,80],[50,62,74],[66,78,84]],gap:'#070a0e'}),labels(c){mapLabel(c,'CISTERN',960,110)}}],
 rooms:[ante,sanctum,cistern]
});
