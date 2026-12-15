/* The Tidewell: turn four mirrors so moonlight touches all of them and reaches the lens. Wrong paths flood the room. */
const OUT=[[900,1080],[900,990],[720,990],[480,750],[480,600],[390,600],[390,690],[90,690],[90,390],[390,390],[390,480],[480,480],[480,330],[720,90],[1200,90],[1440,330],[1440,480],[1530,480],[1530,390],[1830,390],[1830,690],[1530,690],[1530,600],[1440,600],[1440,750],[1200,990],[1020,990],[1020,1080]];
const HALL=()=>poly([[900,1080],[900,990],[720,990],[480,750],[480,600],[390,600],[390,480],[480,480],[480,330],[720,90],[1200,90],[1440,330],[1440,480],[1530,480],[1530,600],[1440,600],[1440,750],[1200,990],[1020,990],[1020,1080]]);
const POOL=[960,540,165], SRC={x:600,y:300,kind:'source'}, LENS={x:1320,y:300,kind:'lens'}, LEVER=[960,200];
const MOON=[[760,300,'North-west'],[1160,300,'North-east'],[1160,780,'South-east'],[760,780,'South-west']];
const EYES=[[760,150,0],[1160,150,0],[1320,780,TAU/8*3],[1160,930,TAU/2],[760,930,TAU/2],[600,780,-TAU/8*3]];
const ANSWER=[1,3,3,1], TURN=['&#8212;','&#9586;','|','&#9585;'];         // each step turns a mirror 45 degrees
const TORCH=[[640,192],[1280,192],[512,700],[1408,700],[868,1012],[1052,1012]], LAMPS=[[120,420],[360,660],[1800,420],[1560,660]];
const DEPTH=['dry','ankle deep','knee deep (difficult terrain)','waist deep (difficult terrain, Small creatures swim)'];
const NOTES=[['Light that has not knelt to every moon is light untaught.','The eyes of the drowned drink whatever is wasted.','Open the lantern, and be judged.'],
 ['The first moon bows the light down toward the door.','The last moon sends it on at the height where it was born.','I have turned the mirrors all night. My boots are wet.']];

/* follow the beam. Mirror angle a = step*45deg; a beam at angle d leaves at 2a-d; edge-on light passes by. */
function trace(m){
 const nodes=[SRC,LENS,...MOON.map(([x,y],i)=>({x,y,kind:'moon',i})),...EYES.map(([x,y],i)=>({x,y,kind:'eye',i}))];
 let x=SRC.x,y=SRC.y,d=0;const pts=[[x,y]],seen=new Set();
 for(let n=0;n<14;n++){
  const c=Math.round(Math.cos(d*TAU/8)),s=Math.round(Math.sin(d*TAU/8));
  const hit=nodes.map(o=>({o,f:(o.x-x)*c+(o.y-y)*s,p:Math.abs((o.x-x)*s-(o.y-y)*c)})).filter(q=>q.f>1&&q.p<20).sort((a,b)=>a.f-b.f)[0];
  if(!hit)return{pts,end:{kind:'wall'},seen};
  x=hit.o.x;y=hit.o.y;pts.push([x,y]);if(hit.o.kind!=='moon')return{pts,end:hit.o,seen};
  const a=m[hit.o.i];if((d-a+8)%4!==0){d=((2*a-d)%8+8)%8;seen.add(hit.o.i)}
 }
 return{pts,end:{kind:'loop'},seen};
}
const isRight=r=>r.end.kind==='lens'&&r.seen.size===4;
const pathLen=p=>p.slice(1).reduce((a,q,i)=>a+Math.hypot(q[0]-p[i][0],q[1]-p[i][1]),0);
let firing=false;
function turnMoon(i,to){if(firing||S.solved)return;S.moons[i]=to??(S.moons[i]+1)%4;ripple(MOON[i][0],MOON[i][1],'#8fe6ff',{speed:90,life:.6,width:2});save()}
function fire(){
 if(firing||S.solved)return;firing=true;const r=trace(S.moons);anim.shot={pts:r.pts,born:now,len:pathLen(r.pts)};say('The lantern opens.');
 later(anim.shot.len/1100*1000+250,()=>judge(r));save();
}
function judge(r){
 const[x,y]=r.pts[r.pts.length-1];
 if(isRight(r)){S.solved=true;S.flood=0;firing=false;anim.flash=.8;burst(x,y,'#bff4ff',70);shake();say('The well drinks the moonlight. The waters fall away.');later(900,()=>ripple(960,540,'#bff4ff',{speed:260,life:2,width:7}));save();return}
 S.tries++;anim.flash=.5;shake();burst(x,y,'#6fdcff',70,{speed:260});
 if(r.end.kind==='source'){dmLog(`<b>Backflash at the lantern.</b> Whoever pulled the lever: ${roll('2d8').text} Radiant`);say('The light returns, furious, to its maker.')}
 else{
  S.flood=Math.min(3,S.flood+1);anim.eye=r.end.kind==='eye'?r.end.i:-1;anim.eyeHeat=1;for(let i=0;i<3;i++)later(i*220,()=>ripple(x,y,'#6fdcff',{speed:210,life:1.4,width:6}));
  const c=roll('3d8');dmLog(`<b>Surge ${S.tries}:</b> the water is now ${DEPTH[S.flood]}. Each creature in the hall: DC 14 Constitution save, ${c.text} Cold, or ${Math.floor(c.total/2)} on a success`);
  say(r.end.kind==='lens'?'The lens clouds over. This light is untaught.':'Stone eyes drink the light. The water rises.');
 }
 later(1100,()=>{firing=false;anim.shot=null;save()});save();
}

function paintTidewell(L){
 boulders(L,{tones:[[58,70,80],[50,62,74],[66,78,84]],gap:'#070a0e'});
 planks(L,box(90,390,300,300),{x:90,y:390,w:300,h:300,tone:TONE.darkwood});cobbles(L,box(1530,390,300,300),{x:1530,y:390,w:300,h:300,tone:[[104,112,112],[92,102,106]]});
 flagstones(L,HALL(),{x:360,w:1200,tone:TONE.teal,cracks:.3,shine:60});
 ringTiles(L,960,540,240,284,30,{tone:[[150,140,118],[138,130,112],[160,148,122]],shine:60});ritualCircle(L,960,540,360);
 for(const[x,y]of[[960,272],[960,808],[692,540],[1228,540]])at(L,x,y,()=>{stone(L,circle(0,0,25),-25,-25,50,50,[60,70,84],{top:160,shine:70});bronze(L,circle(0,0,25),3);const g=GLYPHS.moon();ink(L,g,4);fill(L,g,'#d9c58e',mat(190,160,40))},0,.95);
 // channel lines between mirrors, so the beam's grid is readable
 for(const p of[line([640,300],[1280,300]),line([640,780],[1280,780]),line([760,190],[760,890]),line([1160,190],[1160,890])])engrave(L,p,3);
 spiralStair(L,...POOL);ringTiles(L,960,540,165,205,22,{tone:[[150,160,160],[132,146,150],[164,170,164]],top:215,shine:80});bronze(L,circle(960,540,168),5,225);
 wallPath(L,OUT,{quoins:true,tone:[[150,158,152],[134,146,144],[164,168,156],[126,138,140]]});
 // hall
 place(L,'plaque',960,132,{w:250,color:[96,112,124]});place(L,'leverBase',...LEVER,{color:[96,108,112]});
 for(const[x,y,r]of EYES)place(L,'gargoyle',x,y,{rot:r,color:[104,120,124]});
 for(const[x,y,r,color]of[[560,692,18,[70,104,120]],[534,640,13,[150,84,52]],[1362,690,20,[70,104,120]],[1392,640,14,[120,96,70]]])place(L,'urn',x,y,{r,color});
 for(const[x,y,n]of[[540,420,6],[1382,408,7],[940,960,4],[836,940,5]])place(L,'rubble',x,y,{n,tone:TONE.teal});
 for(const[x,y]of[[520,380],[1400,440],[1082,958],[700,868]])place(L,'mushrooms',x,y,{n:4});
 // west: the astronomer's study
 place(L,'rug',240,545,{w:190,h:120,color:[40,62,104]});place(L,'bookshelf',190,410,{w:170});place(L,'bookshelf',326,410,{w:80});place(L,'longTable',235,545,{w:150,h:56,n:3});place(L,'papers',250,545,{n:6});place(L,'chair',215,488);place(L,'chair',265,600,{rot:TAU/2});
 place(L,'bed',125,626);place(L,'chest',330,668,{scale:.8});place(L,'papers',320,470,{n:3});place(L,'candles',180,540);
 // east: the pump store
 pipe(L,[[1560,420],[1690,420],[1690,480],[1815,480]],{w:13});place(L,'barrel',1800,560);place(L,'barrel',1796,612,{r:21});place(L,'barrel',1752,590);place(L,'barrelSide',1640,652,{rot:.15});place(L,'crate',1792,664,{size:46});place(L,'crate',1735,655,{size:40,rot:.3});place(L,'sack',1584,560);place(L,'sack',1576,520,{scale:.85});place(L,'mushrooms',1690,560,{n:6});place(L,'bones',1620,470);
 for(const[x,y]of[...TORCH,...LAMPS])place(L,'torch',x,y);
 for(const[x,y,q]of[[390,390,1],[1530,390,0],[1830,690,2]])place(L,'cobweb',x,y,{rot:q*TAU/4});
}

Dungeon({
 id:'tidewell',title:'The Tidewell',subtitle:'Where the drowned keep their astronomers',name:'The Tidewell',
 state:()=>({moons:[2,0,1,0],flood:0,tries:0,solved:false}),
 secrets:['touch all four mirrors','DC 14','marked'],
 seed:31,paint:paintTidewell,ambient:[.32,.42,.54],
 sprites:{
  moon:()=>spriteLayer(120,120,L=>PROPS.mirror(L,{}),3),lever:()=>spriteLayer(110,110,L=>PROPS.leverArm(L,{color:[60,170,200]}),4),
  source:()=>spriteLayer(110,130,L=>PROPS.crystal(L,{color:[190,225,255]}),5),
  lens:()=>spriteLayer(130,130,L=>{stone(L,circle(0,0,48),-48,-48,96,96,[104,116,122],{top:150,ink:3});bronze(L,circle(0,0,38),8,225);const g=L.a.createRadialGradient(-8,-10,2,0,0,32);g.addColorStop(0,'#f4feff');g.addColorStop(.4,'#69b9d6');g.addColorStop(1,'#163a58');fill(L,circle(0,0,32),g,mat(225,255,150));ink(L,circle(0,0,32),2.4);for(let i=0;i<4;i++)at(L,0,0,()=>{const b=box(36,-7,20,14,3);fill(L,b,rgb(TONE.bronze,.9),mat(225,200));ink(L,b,2.2)},i*TAU/4)},6),
  hallMask:maskOf(()=>poly(OUT)),poolMask:maskOf(()=>circle(170,170,164),340,340,2)},
 grid:{area:()=>[HALL(),box(90,390,300,300),box(1530,390,300,300)]},
 enter(){firing=false;Object.assign(anim,{moon:S.moons.map(a=>a*TAU/8),flood:S.flood,pool:S.solved?0:1,flash:0,lever:0,shot:null,eye:-1,eyeHeat:0})},
 reset(){firing=false;Object.assign(anim,{shot:null,eye:-1,eyeHeat:0})},
 hits:()=>[{id:'plaque',x:960,y:132,w:254,h:54,click:()=>showClue(NOTES[0],'metal')},{id:'notes',x:250,y:545,w:150,h:62,click:()=>showClue(NOTES[1],'parchment')},
  ...(S.solved?[]:[...MOON.map(([x,y],i)=>({id:'moon'+i,x,y,r:52,click:()=>turnMoon(i)})),{id:'lever',x:LEVER[0],y:LEVER[1],w:60,h:84,click:fire}])],
 animating(){return firing||growing()||anim.flash>0||anim.eyeHeat>0||moonTurn().some(d=>Math.abs(d)>1e-6)||anim.flood!==(S.solved?0:S.flood)||anim.pool!==(S.solved?0:1)||anim.lever!==(firing||S.solved?1:0)},
 update(t,dt){
  moonTurn().forEach((d,i)=>{anim.moon[i]+=Math.abs(d)<.002?d:d*(1-Math.exp(-dt*9))});
  anim.flood=settle(anim.flood,S.solved?0:S.flood,.9,dt);anim.pool=settle(anim.pool,S.solved?0:1,.8,dt);
  anim.lever=settle(anim.lever,firing||S.solved?1:0,8,dt);anim.flash=settle(anim.flash,0,3,dt);anim.eyeHeat=settle(anim.eyeHeat,0,1.2,dt);
 },
 environmentLights(){TORCH.forEach(([x,y])=>light(x,y,74,380,[1,.62,.3],1.25*.86*torch));LAMPS.forEach(([x,y])=>light(x,y,80,330,[1,.66,.34],1.5*.86*torch))},
 lights(){
  light(960,540,60,430,[.15,.75,.95],.9*anim.pool);light(960,540,90,520,[1,.82,.5],1.9*(1-anim.pool));
  light(SRC.x,SRC.y-14,80,300,[.7,.88,1],1.2+anim.lever*1.2);light(LENS.x,LENS.y,80,320,[.5,.85,1],S.solved?2.6:.35);
  if(anim.eye>=0)light(EYES[anim.eye][0],EYES[anim.eye][1],80,380,[.3,.85,1],3*anim.eyeHeat);
  const p=beamPts();if(p)for(const[x,y]of p.slice(1,-1))light(x,y,70,260,[.65,.88,1],1.5);
 },
 draw(t){
  if(anim.flood>.01){const f=anim.flood/3;effect('water',0,0,W,H,{mask:'hallMask',amt:Math.min(1,anim.flood)*(.3+f*.2),k:.25+f*.5,c1:[.03,.2,.28],c2:[.16,.6,.72],c3:[.4,.85,.95]})}
  if(anim.pool>.01)effect('water',790,370,340,340,{mask:'poolMask',amt:anim.pool*.62,k:1.3,c1:[.02,.17,.28],c2:[.15,.75,.9],c3:[.6,1,1]});
  const v=anim.pool*(1-anim.pool)*4;if(v>.03)effect('portal',800,380,320,320,{amt:v*.8,c1:[.02,.15,.22],c2:[.2,.8,.95],c3:[.7,1,1]});
  if(S.solved)effect('rays',760,340,400,400,{amt:(1-anim.pool)*.5,c1:[1,.8,.45]});
  put('lever',LEVER[0],LEVER[1],{rot:anim.lever*TAU/2,glow:hoverId==='lever'?1.6:.6,scale:.8});
  put('source',SRC.x,SRC.y-10,{glow:.7+anim.lever*1.6,shadow:true});put('lens',LENS.x,LENS.y,{glow:S.solved?2.2:.45,shadow:true});
  MOON.forEach(([x,y],i)=>put('moon',x,y,{rot:anim.moon[i],glow:hoverId==='moon'+i?1.6:.5,shadow:true}));
 },
 // the beam in flight and a struck gargoyle follow the lever; the rest is scenery, drawn at the slower decorative rate
 fx(t,dt){
  if(anim.eye>=0&&anim.eyeHeat>0)blob(EYES[anim.eye][0],EYES[anim.eye][1],150,'#7fe8ff',anim.eyeHeat);
  if(growing())drawBeam(t,dt);
 },
 atmosphere(t,dt){
  TORCH.forEach(([x,y],i)=>flame(x,y,i*5.1,t,dt));LAMPS.forEach(([x,y],i)=>flame(x,y,i*9.7,t,dt));candleGlow(180,540,t);
  for(const[x,y]of EYES)blob(x,y,50,'#4fd0ff',.2+.07*Math.sin(t*2+x));
  blob(SRC.x,SRC.y-14,70,'#cfeaff',.35+.1*Math.sin(t*2));motes(500,120,920,840,dt,{rate:9,c:'#9fe8ff',vy:-5});
  if(anim.pool>.5&&Math.random()<dt*.9)ripple(960+(Math.random()-.5)*150,540+(Math.random()-.5)*150,'#7fd8ee',{speed:34,life:1.3,width:1.4,from:3});
  if(anim.flood>.4&&Math.random()<dt*2*anim.flood)ripple(620+Math.random()*680,200+Math.random()*700,'#7fd8ee',{speed:40,life:1.2,width:1.2,from:3});
  if(!growing())drawBeam(t,dt);   // once it has reached its end the beam is scenery, and the solved beam stays lit
 },
 dm(){return`<div>Puzzle: <b class="${S.solved?'ok':'no'}">${S.solved?'SOLVED, pool drained':'unsolved'}</b> &nbsp; Water: <b>${DEPTH[S.flood]}</b> &nbsp; Failed attempts: <b>${S.tries}</b></div>
 <h2>Solution</h2><div>Turn each mirror to the angle marked &#9733;, then pull the lever. The beam must touch all four mirrors before it reaches the lens.<br>Current setting leads to: <b>${{lens:isRight(trace(S.moons))?'the lens, correctly':'the lens, but it skips a mirror (fails)',eye:'a gargoyle (fails)',source:'back at the lantern (backflash)',wall:'a wall (fails)',loop:'an endless loop (fails)'}[trace(S.moons).end.kind]}</b><br><i>Each failure raises the water one level and deals 3d8 Cold, DC 14 Constitution for half. A beam sent back to the lantern instead deals 2d8 Radiant to the lever puller. Rolls appear in the log below.</i></div>
 <h2>Mirrors</h2><table>${MOON.map((m,i)=>`<tr><td><b>${m[2]}</b></td><td>${TURN.map((s,a)=>btn(`turn:${i}:${a}`,s+(ANSWER[i]===a?' &#9733;':''),S.moons[i]===a)).join('')}</td></tr>`).join('')}</table>
 <h2>Overrides</h2>${btn('fire','Pull lever')}${btn('align','Set mirrors to solution')}${btn('solve','Solve: drain the pool')}${btn('undo','Refill the pool')}<br>${btn('flood:-1','Lower water')}${btn('flood:1','Raise water')}
 <h2>Clues</h2>${btn('note:0','Show plaque')}${btn('note:1','Show astronomer\'s notes')}<br><b>Plaque (north wall):</b> <i>${NOTES[0].join(' ')}</i><br><b>Notes (study table):</b> <i>${NOTES[1].join(' ')}</i>`},
 commands:{turn:(i,a)=>turnMoon(i,a),fire,align(){if(firing||S.solved)return;S.moons=[...ANSWER];save()},
  solve(){cancelAll();firing=false;anim.shot=null;S.moons=[...ANSWER];S.solved=true;S.flood=0;save()},undo(){cancelAll();firing=false;anim.shot=null;S.solved=false;save()},
  flood(d){S.flood=clamp(S.flood+d,0,3);save()},note:i=>showClue(NOTES[i],i?'parchment':'metal')}
});
/* the beam is still travelling from the lantern */
const growing=()=>!!anim.shot&&(now-anim.shot.born)*1100<anim.shot.len;
/* approach a goal, then land on it exactly so the room can go still */
const settle=(v,goal,speed,dt)=>Math.abs(goal-v)<.003?goal:approach(v,goal,speed,dt);
/* how far each mirror still has to turn; a mirror looks the same after half a turn */
const moonTurn=()=>S.moons.map((a,i)=>{let d=a*TAU/8-anim.moon[i];d-=Math.round(d/(TAU/2))*(TAU/2);return d});
function drawBeam(t,dt){
 const p=beamPts();if(!p)return;
 for(let i=1;i<p.length;i++)beam(...p[i-1],...p[i],'#a9dcff',t+i,1,{jitter:.35,width:1.15});for(const[x,y]of p.slice(1))blob(x,y,60,'#e6f6ff',.75);
 const[x,y]=p[p.length-1];if(Math.random()<dt*50)burst(x,y,'#cfeeff',1,{from:4});
}
/* the visible part of the beam: grows along its path, then stays lit once solved */
function beamPts(){
 if(S.solved&&!anim.shot)return trace(S.moons).pts;if(!anim.shot)return null;let left=(now-anim.shot.born)*1100;const p=anim.shot.pts,o=[p[0]];
 for(let i=1;i<p.length;i++){const l=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);if(left<l){const k=left/l;o.push([lerp(p[i-1][0],p[i][0],k),lerp(p[i-1][1],p[i][1],k)]);return o}o.push(p[i]);left-=l}return o;
}
