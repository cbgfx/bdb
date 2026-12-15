/* The Hidden Shrine: the Phase 4 acceptance map. One underground floor, four chambers.
   Fog of war: only the Entrance Hall is revealed at the start. Opening a door reveals the room beyond; the DM can reveal or conceal any room.
   Walls and closed doors block light and sight. Opening a door lets light through and reveals
   the whole room beyond. A secret door in the Nave's north wall is plain wall until the
   DM marks it found; behind it a secret passage leads to a concealed reliquary.
   Neutral wording only: what the shrine holds is the DM's to decide. */
const WALL=[[150,140,150],[138,128,142],[160,148,154],[128,120,136]];
const TORCH=[1,.6,.28],torchLight=(pts,t,k=0)=>pts.forEach(([x,y],i)=>light(x,y,74,470,TORCH,1.6*flick(t,i*7.3+k)*torch));
const WEST=[759,630],EAST=[1419,630],SECRET=[1230,279];   // doors: west into the Nave, east into the Chapel, the secret door
/* two iron leaves that slide into a north-south wall (x = wall middle) */
function sideDoors(x,y,k,hover){const q=k*58,s={glow:hover?1.2:0,clip:[x-21,y-60,x+21,y+60],rot:TAU/4};draw('door',x-30,y-30-q-15,60,30,s);draw('door',x-30,y+30+q-15,60,30,s)}
const pillar=(L,x,y)=>{dropShadow(L,box(x-40,y-40,80,80,6),16);stone(L,slab(x-40,y-40,80,80,1.4,8),x-40,y-40,80,80,[120,110,122],{top:170,ink:2.6});dropShadow(L,circle(x,y,29),10);stone(L,circle(x,y,29),x-29,y-29,58,58,[150,140,150],{top:236,ink:2.6,hatch:3,shine:40});ink(L,circle(x,y,22),1.6,'#1a1220',mat(200))};
const altar=(L,x,y)=>{const b=slab(x-80,y-40,160,80,1.6,6);dropShadow(L,b,18);stone(L,b,x-80,y-40,160,80,[132,120,128],{top:205,ink:3});const c=slab(x-60,y-30,120,60,1,3);cloth(L,c,x-60,y-30,120,60,[96,40,64],220);ink(L,c,2);ink(L,box(x-52,y-22,104,44,2),1.6,'#d8a860');place(L,'candles',x-48,y-18,{scale:.8});place(L,'candles',x+44,y+14,{scale:.8});fill(L,circle(x,y,14),rgb(TONE.bronze,.8),mat(225,200));bronze(L,circle(x,y,13),3,235)};

/* ---- Entrance Hall, with the corridor to the Nave ---- */
const HALL_T=[[390,420],[180,630],[600,780]];
const hall={
 id:'hall',name:'Entrance Hall',floor:'shrine',area:[180,420,420,420],seed:21,revealed:true,
 shape:[[180,420,420,420],[600,570,150,120]],
 grid:{area:()=>[box(180,420,420,420),box(600,570,180,120)]},
 state:()=>({door:false}),
 secrets:['opening the iron door reveals the Nave'],
 paint(L){
  flagstones(L,box(180,420,420,420),{x:180,y:420,w:480,h:480,cracks:.4});cobbles(L,box(600,570,180,120),{x:600,y:570,w:180,h:120});
  spiralStair(L,300,540,80,16,[110,104,116]);
  walls(L,[[[780,690],[600,690],[600,840],[180,840],[180,420],[600,420],[600,570],[780,570]]],{tone:WALL});
  place(L,'gargoyle',540,480,{rot:TAU*.375,eyes:'#ffb04a'});
  for(const[x,y,r,color]of[[220,800,18,[150,84,52]],[560,806,15,[94,88,112]],[580,460,14,[126,92,64]]])place(L,'urn',x,y,{r,color});
  for(const[x,y,n]of[[420,780,6],[240,460,4],[700,670,3]])place(L,'rubble',x,y,{n});
  place(L,'bones',470,700);place(L,'candles',380,520);for(const[x,y]of HALL_T)place(L,'torch',x,y);
  for(const[x,y,q]of[[180,420,0],[600,420,1],[180,840,3]])place(L,'cobweb',x,y,{rot:q*TAU/4});
 },
 sprites:{door:()=>doorLeaf(TONE.iron)},
 enter(){anim.door=S.door?1:0},
 doors:()=>[{a:[768,570],b:[768,690],open:anim.door}],
 hits:()=>[{id:'door',x:WEST[0],y:WEST[1],w:60,h:120,click:()=>{S.door=!S.door;save()}}],
 update(t,dt){anim.door=approach(anim.door,S.door?1:0,3,dt)},
 lights(t){torchLight(HALL_T,t);light(380,520,40,170,[1,.7,.4],.8*flick(t,9)*torch)},
 draw(){sideDoors(...WEST,anim.door,hoverId==='door')},
 fx(t,dt){HALL_T.forEach(([x,y],i)=>flame(x,y,i*7.3,t,dt));candleGlow(380,520,t)},
 dm:()=>`<div>Door to the Nave: <b>${S.door?'open':'closed'}</b></div>${btn('door',S.door?'Close the door':'Open the door',S.door)}
 <div>The players start here, by the stair. Opening the iron door reveals the whole Nave and lets its light into this hall.</div>`,
 commands:{door(){S.door=!S.door;save()}}
};

/* ---- the concealed reliquary and the secret passage that leads to it. Painted before the Nave, whose floor covers any spill */
const REL_C=[1620,170];
const reliquary={
 id:'reliquary',name:'Hidden Reliquary',floor:'shrine',area:[1500,60,240,240],seed:24,
 shape:[[1500,60,240,240],[1260,120,240,60],[1200,120,60,138]],
 grid:{area:()=>[box(1500,60,240,240),box(1260,120,240,60),box(1200,120,60,180)]},
 state:()=>({}),
 secrets:['reached only through the secret door'],
 paint(L){
  flagstones(L,box(1500,60,240,240),{x:1500,y:60,w:240,h:240,tone:TONE.obsidian.map(c=>c.map(v=>v*1.8)),cracks:.3,shine:50});
  cobbles(L,box(1260,120,240,60),{x:1260,y:120,w:240,h:60,size:24});cobbles(L,box(1200,120,60,180),{x:1200,y:120,w:60,h:180,size:24});
  walls(L,[[[1200,300],[1200,120],[1500,120],[1500,60],[1740,60],[1740,300],[1500,300],[1500,180],[1260,180],[1260,300]]],{tone:WALL});   // runs on into the Nave wall, which paints over the ends, so no gap lets light past
  place(L,'crystal',...REL_C,{color:[120,190,255]});place(L,'chest',1690,260,{color:[96,60,40]});
  for(const[x,y,r]of[[1530,90,16],[1712,92,14],[1530,270,15]])place(L,'urn',x,y,{r,color:[94,88,112]});
  place(L,'papers',1560,240);place(L,'bones',1680,130,{skull:false,n:3});
  for(const[x,y,n]of[[1230,200,3],[1380,150,4]])place(L,'rubble',x,y,{n});
  for(const[x,y,q]of[[1500,60,0],[1740,60,1],[1740,300,2],[1200,120,0]])place(L,'cobweb',x,y,{rot:q*TAU/4});
 },
 lights(t){light(...REL_C,70,520,[.35,.62,1],1.7*(.9+.1*Math.sin(t*1.7)));light(1560,240,40,160,[1,.7,.4],.6*flick(t,3)*torch)},
 fx(t,dt){blob(...REL_C,70,'#7fc8ff',.35+.1*Math.sin(t*1.7));if(Math.random()<dt*3)spark({x:REL_C[0]+Math.random()*30-15,y:REL_C[1]+Math.random()*20-10,vy:-14,d:1.6,r:1.5,c:'#9fdcff'});candleGlow(1560,240,t)},
 dm:()=>`<div>A small chamber with a glowing crystal and a chest, reached only through the secret door in the Nave's north wall and the narrow passage behind it. Opening the secret door reveals it with the passage.</div>`
};

/* ---- the Nave, with the secret door in its north wall and the corridor to the Chapel ---- */
const NAVE_T=[[780,420],[780,800],[1320,420],[1320,800]],BRAZ=[[930,600],[1170,600]];
const nave={
 id:'nave',name:'Nave',floor:'shrine',area:[780,300,540,600],seed:22,
 shape:[[780,300,540,600],[1320,570,90,120]],
 grid:{area:()=>[box(780,300,540,600),box(1320,570,120,120)]},
 state:()=>({door:false,found:false,secret:false}),
 secrets:['secret door in the north wall'],
 paint(L){
  flagstones(L,box(780,300,540,600),{x:780,y:300,w:600,h:600,cracks:.3});cobbles(L,box(1320,570,120,120),{x:1320,y:570,w:120,h:120});
  ritualCircle(L,1050,600,230);
  // one unbroken wall is painted, so the secret door's stones match their neighbours exactly. Only the real walls block sight.
  walls(L,[[[780,570],[780,300],[1320,300],[1320,570]],[[1320,690],[1320,900],[780,900],[780,690]]],{tone:WALL,occlude:false});
  occludeRun([[780,570],[780,300],[1200,300]]);occludeRun([[1260,300],[1320,300],[1320,570]]);occludeRun([[1320,690],[1320,900],[780,900],[780,690]]);
  for(const[x,y]of[[900,420],[1200,420],[900,780],[1200,780]])pillar(L,x,y);
  altar(L,1050,600);for(const[x,y]of BRAZ)place(L,'brazier',x,y);
  place(L,'rug',1050,800,{w:110,h:120,color:[86,42,64]});
  for(const[x,y]of[[830,350],[1270,350],[830,850],[1270,850]])place(L,'gargoyle',x,y,{rot:Math.atan2(600-y,1050-x)-TAU/4,eyes:'#ffb04a'});
  for(const[x,y,r]of[[1290,660,15],[812,500,16],[1100,870,14]])place(L,'urn',x,y,{r,color:[150,84,52]});
  for(const[x,y,n]of[[1000,340,5],[860,620,4],[1280,520,4]])place(L,'rubble',x,y,{n});
  for(const[x,y]of NAVE_T)place(L,'torch',x,y);
 },
 sprites:{
  door:()=>doorLeaf(TONE.iron),
  seam:()=>spriteLayer(80,60,L=>{for(const x of[-30,30]){const q=line([x,-22],[x+rr(-1,1),-8],[x+rr(-1,1),8],[x,22]);L.a.save();L.a.translate(1.2,0);ink(L,q,1.4,'#fff0d23a');L.a.restore();ink(L,q,2.6,'#08050ae0',mat(60))}ink(L,line([-30,21],[30,21]),2,'#08050aa0',mat(70));fill(L,box(-4,-3,8,6,1),'#06040a',mat(40));ink(L,box(-4,-3,8,6,1),1,'#c8b89a66')},6),
  gap:()=>spriteLayer(64,46,L=>{cobbles(L,box(-30,-23,60,46),{x:-30,y:-23,w:60,h:46,size:24});for(const x of[-30,30])ink(L,line([x,-23],[x,23]),2.4,'#08050a',mat(60))},7),
  slab:()=>spriteLayer(70,52,L=>{at(L,-30,21,()=>wallSlab(L,60,{tone:WALL}))},8)},
 enter(){Object.assign(anim,{door:S.door?1:0,secret:S.secret?1:0})},
 doors:()=>[{a:[1428,570],b:[1428,690],open:anim.door},{a:[1200,288],b:[1260,288],open:anim.secret}],
 hits:()=>[{id:'door',x:EAST[0],y:EAST[1],w:60,h:120,click:()=>{S.door=!S.door;save()}},...(S.found?[{id:'secret',x:SECRET[0],y:SECRET[1],w:72,h:56,click:toggleSecret}]:[])],
 update(t,dt){anim.door=approach(anim.door,S.door?1:0,3,dt);anim.secret=approach(anim.secret,S.secret?1:0,2,dt)},
 lights(t){torchLight(NAVE_T,t,3);BRAZ.forEach(([x,y],i)=>light(x,y,80,430,[1,.58,.26],1.9*flick(t,i*3+2)*torch));light(1050,600,40,220,[1,.72,.42],.9*flick(t,5)*torch)},
 draw(){
  sideDoors(...EAST,anim.door,hoverId==='door');
  const g=hoverId==='secret'?1.3:0;
  if(anim.secret>.01){put('gap',...SECRET,{glow:0});if(anim.secret<.99)put('slab',SECRET[0]+60*anim.secret,SECRET[1],{glow:g,clip:[1200,250,1260,310]})}
  else if(S.found)put('seam',...SECRET,{glow:g});
 },
 fx(t,dt){NAVE_T.forEach(([x,y],i)=>flame(x,y,i*7.3+3,t,dt));BRAZ.forEach(([x,y],i)=>flame(x,y,i*2+1,t,dt,1.5));candleGlow(1002,582,t);candleGlow(1094,614,t)},
 dm:()=>`<div>Door to the Chapel: <b>${S.door?'open':'closed'}</b> &nbsp; Secret door: <b class="${S.found?'ok':'no'}">${S.found?'found':'not found'}</b>, <b>${S.secret?'open':'closed'}</b></div>
 ${btn('door',S.door?'Close the Chapel door':'Open the Chapel door',S.door)}${btn('found',S.found?'Hide the secret door again':'Secret door found',S.found)}${btn('secret',S.secret?'Close the secret door':'Open the secret door',S.secret)}
 <div>The secret door in the north wall, east of centre, looks exactly like the wall around it. When the players find it, press <i>Secret door found</i>: a faint seam appears and they can open it themselves. Opening it reveals the narrow passage behind it and the Hidden Reliquary.</div>`,
 commands:{door(){S.door=!S.door;save()},found(){S.found=!S.found;if(!S.found)S.secret=false;save()},secret(){S.found=true;toggleSecret()}}
};
function toggleSecret(){S.secret=!S.secret;if(S.secret)dmLog('<b>Nave:</b> the secret door has been opened.');save()}

/* ---- the Chapel, east of the Nave ---- */
const CH_T=[[1590,480],[1740,700]];
const chapel={
 id:'chapel',name:'Chapel',floor:'shrine',area:[1440,480,300,300],seed:23,
 state:()=>({}),
 secrets:['a quiet side chapel'],
 paint(L){
  flagstones(L,box(1440,480,300,300),{x:1440,y:480,w:360,h:360,tone:TONE.wall.map(c=>c.map(v=>v*.82)),cracks:.3});
  walls(L,[[[1320,570],[1440,570],[1440,480],[1740,480],[1740,780],[1440,780],[1440,690],[1320,690]]],{tone:WALL});
  place(L,'rug',1600,640,{w:110,h:150,color:[60,70,104],trim:'#c8a860'});
  const b=slab(1650,580,60,120,1.4,5);dropShadow(L,b,14);stone(L,b,1650,580,60,120,[140,128,132],{top:205,ink:2.6});place(L,'candles',1680,610,{scale:.8});place(L,'candles',1676,670,{scale:.7});
  place(L,'bookshelf',1560,505,{w:130});place(L,'chest',1500,740,{color:[110,64,40]});place(L,'papers',1690,520);
  for(const[x,y,q]of[[1740,480,1],[1740,780,2]])place(L,'cobweb',x,y,{rot:q*TAU/4});for(const[x,y]of CH_T)place(L,'torch',x,y);
 },
 lights(t){torchLight(CH_T,t,6);light(1680,640,40,200,[1,.72,.42],.9*flick(t,8)*torch)},
 fx(t,dt){CH_T.forEach(([x,y],i)=>flame(x,y,i*7.3+6,t,dt));candleGlow(1680,610,t);candleGlow(1676,670,t)},
 dm:()=>`<div>A quiet side chapel with a small altar, shelves and a chest. Its contents are yours to decide.</div>`
};

Dungeon({
 id:'hidden-shrine',title:'The Hidden Shrine',subtitle:'Below the hill, behind the wall',
 floors:[{id:'shrine',name:'Shrine',level:-1,ambient:[.3,.3,.42],fog:true,occlusion:true,paint:L=>boulders(L)}],
 rooms:[hall,reliquary,nave,chapel]
});
