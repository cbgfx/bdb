/* Shadow Temple of Doubling, Room 1: the golden reference, rebuilt on the engine (v1.1).
   Changes from v1.0: damage totals go only to the DM log, and the title screen shows the controls. */
const SEALS=[
 {name:'Sun',  glyph:'sun',  color:[1,.74,.25], css:'#ffce5c',dmg:'Radiant'},
 {name:'Moon', glyph:'moon', color:[.72,.7,1],  css:'#cfc8ff',dmg:'Necrotic'},
 {name:'Fire', glyph:'flame',color:[1,.33,.12], css:'#ff7a45',dmg:'Fire'},
 {name:'Frost',glyph:'frost',color:[.3,.75,1],  css:'#7fdcff',dmg:'Cold'}];
const TARGET=[1,-1,-1,1];              // West wing: -1 left, 0 centre, 1 right. East mirrors it.
const CLUES=[
 ['Let the Sun rise in the East.','Let the Moon rest in the West.','Let no flame embrace its twin.'],
 ['Let Fire stand in the same column as the Moon.','Let Frost stand in the same column as the Sun.','Let Sun answer Moon, and Fire answer Frost, across the veil. Four distinct seals must be held, two on either side.']];
const WING_X=[540,1380], ROW_Y=[312,456,600,744], STEP=180;
const pillarX=(id,p)=>WING_X[id>>2]+(id>3?-1:1)*p*STEP;       // ids 0-3 West, 4-7 East

/* ---- map: the west half is painted, then mirrored ---- */
const REGION=[[600,0],[600,120],[840,120],[840,180],[900,180],[900,840],[840,840],[840,900],[600,900],[600,990],[960,990],[960,1080],[420,1080],[420,990],[480,990],[480,900],[240,900],[240,840],[180,840],[180,180],[240,180],[240,120],[480,120],[480,0]];
const TORCHES=[[436,126],[644,126],[188,330],[188,726],[392,894],[688,894],[468,1000]];
const CANDLES=[[352,158],[724,158],[872,456],[872,600],[206,542],[300,868],[740,868]];
const both2=a=>a.flatMap(([x,y])=>[[x,y],[W-x,y]]), ALLT=both2(TORCHES).map((t,i)=>[...t,i*7.3]), ALLC=both2(CANDLES);
function paintTemple(L){
 boulders(L,{x1:1010});
 const floor=poly(REGION);flagstones(L,floor,{x:120,w:840});
 clipTo(L,floor,()=>{ritualCircle(L,540,528);stairs(L,482,92)});
 for(const y of ROW_Y)slideTrack(L,540,y);
 walls(L,[REGION.slice(0,5),REGION.slice(5,11),REGION.slice(12)]);
 for(let y=180;y<840;y+=33){const q=[901,y+1,17,31];stone(L,slab(...q,1,4),...q,[112,96,128],{top:200,shine:60})}   // veil kerb
 fill(L,box(919,150,60,720),'#0b0612',mat(40));
 place(L,'plaque',540,197);
 for(const y of[404,562])place(L,'sarcophagus',227,y+62);
 for(const[y,c]of[[384,[112,40,72]],[528,[78,44,120]],[672,[112,40,72]]])place(L,'rug',843,y,{color:c});
 for(const[x,y,r,color]of[[268,150,20,[150,84,52]],[306,145,15,[126,92,64]],[780,148,21,[94,88,112]],[814,166,14,[150,84,52]],[272,868,19,[94,88,112]],[812,872,21,[150,84,52]],[772,878,14,[126,92,64]],[206,214,15,[126,92,64]]])place(L,'urn',x,y,{r,color});
 for(const[x,y,n]of[[216,812,11],[868,212,8],[330,872,5],[866,806,7],[214,300,4],[700,1034,5]])place(L,'rubble',x,y,{n});
 for(const[x,y]of CANDLES)place(L,'candles',x,y);
 for(const[x,y]of TORCHES)place(L,'torch',x,y);
 for(const[x,y,q]of[[240,180,0],[840,180,1],[840,840,2]])place(L,'cobweb',x,y,{rot:q*TAU/4});
 mirrorLeft(L);
}

/* ---- rules ---- */
const aligned=()=>S.pos.every((v,i)=>v===TARGET[i]);
function validHold(h){                  // four distinct seals; Sun opposite Moon, Fire opposite Frost
 const side=k=>h.find(v=>v%4===k)>>2;
 return h.length===4&&new Set(h.map(v=>v%4)).size===4&&side(0)!==side(1)&&side(2)!==side(3);
}
let judging=0;
const spot=id=>[pillarX(id,anim.x[id%4]),ROW_Y[id%4]], stopJudging=()=>{cancel(judging);judging=0};
function movePillar(i,p){if(S.pos[i]===p)return;S.pos[i]=p;S.held=[];stopJudging();save()}
function toggleHold(id){
 if(S.solved||judging)return;
 S.held=S.held.includes(id)?S.held.filter(v=>v!==id):[...S.held,id];
 if(S.held.includes(id))burst(...spot(id),SEALS[id%4].css,14);
 if(S.held.length===4)judging=later(850,judge);
 save();
}
function judge(){
 judging=0;
 if(aligned()&&validHold(S.held)){S.solved=S.open=true;S.held.forEach(v=>burst(...spot(v),SEALS[v%4].css,40));say('The two doors unlock.')}
 else{backlash();say(aligned()?'The pillars are aligned, but the seals reject your offering.':'The pillars are not in harmony.')}
 save();
}
function backlash(){
 S.fails++;anim.flash=1;shake();
 dmLog('<b>Backlash</b><br>'+S.held.map(id=>{const s=SEALS[id%4];burst(...spot(id),s.css,60);return `${id>3?'East':'West'} ${s.name}: ${roll('2d12').text} ${s.dmg}`}).join('<br>'));
 S.held=[];
}

Dungeon({
 id:'shadow-temple-r1',title:'Shadow Temple of Doubling',subtitle:'The Four Seals',name:'Room 1: The Four Seals',
 state:()=>({pos:[0,0,0,0],held:[],fails:0,solved:false,open:false}),
 secrets:['Sun opposite Moon','Example: West Sun','Alignment:','2d12'],
 seed:7,paint:paintTemple,
 sprites:{...Object.fromEntries(SEALS.map((s,i)=>['pillar'+i,()=>spriteLayer(128,128,L=>PROPS.sealPillar(L,{glyph:s.glyph,color:s.color.map(v=>v*255)}),40+i)])),door:()=>{reseed(77);return doorLeaf()}},
 grid:{area:()=>[poly(REGION),poly(REGION.map(([x,y])=>[W-x,y]))]},
 labels(c){mapLabel(c,'WEST WING',330,52);mapLabel(c,'EAST WING',1590,52)},
 enter(){judging=0;Object.assign(anim,{x:[...S.pos],glow:Array(8).fill(0),door:S.open?1:0,flash:0,drag:null})},
 reset(){judging=0;anim.drag=null},
 hits:()=>[
  ...WING_X.map((x,s)=>({id:'clue'+s,x,y:197,w:236,h:54,click:()=>showClue(CLUES[s])})),
  ...(S.solved?[]:Array.from({length:8},(_,id)=>{const i=id%4,d=id>3?-1:1;return{id:'pillar'+id,x:pillarX(id,S.pos[i]),y:ROW_Y[i],r:58,click:()=>toggleHold(id),
   drag:judging?null:{move:dx=>{anim.drag={i,p:clamp(S.pos[i]+d*dx/STEP,-1,1)}},end:()=>{const p=anim.drag?.p??S.pos[i];anim.drag=null;movePillar(i,Math.round(p)||0)},cancel:()=>anim.drag=null}}}))],
 animating(){
  const off=(v,goal)=>Math.abs(v-goal)>.003;
  return !!anim.drag||anim.flash>.003||S.pos.some((p,i)=>off(anim.x[i],p))||anim.glow.some((g,i)=>off(g,S.held.includes(i)?1:0))||off(anim.door,S.open?1:0);
 },
 update(t,dt){
  const g=anim.drag;for(let i=0;i<4;i++)anim.x[i]=approach(anim.x[i],g?.i===i?g.p:S.pos[i],g?.i===i?24:9,dt);
  for(let i=0;i<8;i++)anim.glow[i]=approach(anim.glow[i],S.held.includes(i)?1:0,6,dt);
  anim.door=approach(anim.door,S.open?1:0,1.5,dt);anim.flash*=Math.exp(-dt*3);
 },
 environmentLights(){for(const[x,y]of ALLT)light(x,y,74,470,[1,.6,.28],1.6*.86*torch)},   // the torches: baked, with the shared flicker
 lights(){   // the veil, the doors and held seals answer the puzzle at once
  for(const y of[220,400,620,800])light(960,y,80,330,[.6,.28,1],.95*(1+anim.flash));
  for(const x of WING_X)light(x,60,60,60+anim.door*330,[1,.78,.42],2.1*anim.door);
  for(let i=0;i<8;i++)light(pillarX(i,anim.x[i%4]),ROW_Y[i%4]+4,72,290,SEALS[i%4].color,2.3*anim.glow[i]);
 },
 draw(){
  for(const x of WING_X)slidingDoors('door',x,72,anim.door,{clip:[x-60,0,x+60,200]});
  for(let i=0;i<8;i++)draw(IMG._shadow,pillarX(i,anim.x[i%4])-78,ROW_Y[i%4]-70,160,160,{glow:0});
  for(let i=0;i<8;i++){const s=116*((anim.drag?.i===i%4?1.05:1)+anim.glow[i]*.03);draw('pillar'+i%4,pillarX(i,anim.x[i%4])-s/2,ROW_Y[i%4]-s/2,s,s,{glow:.3+(hoverId==='pillar'+i?.35:0)+anim.glow[i]*2.4})}
  effect('veil',918,150,84,720,{amt:.95+anim.flash*.9+(S.solved?.35:0),c1:[.2,.07,.42],c2:[.78,.45,1],c3:[.75,.6,1]});
  for(const x of WING_X)effect('mist',x-370,110,740,800,{c1:[.2,.15,.32]});
 },
 atmosphere(t,dt){
  for(const[x,y,p]of ALLT)flame(x,y,p,t,dt);
  for(const[x,y]of ALLC)candleGlow(x,y,t);
  if(Math.random()<dt*9){const d=Math.random()<.5?-1:1;spark({x:960+d*30,y:170+Math.random()*680,vx:d*(8+Math.random()*26),vy:Math.random()*16-8,d:2+Math.random()*2.5,r:1.4+Math.random()*2.2,c:'#b57aff'})}
  // held seals and the solved beams stay lit at the same decorative rate; the burst when a seal is taken is immediate
  for(let i=0;i<8;i++)if(anim.glow[i]>.02){const[x,y]=spot(i);blob(x,y,104+6*Math.sin(t*4+i),SEALS[i%4].css,.42*anim.glow[i]);if(Math.random()<dt*12)spark({x:x+Math.random()*60-30,y:y+Math.random()*60-30,vy:-24-Math.random()*30,d:1+Math.random(),r:1.6+Math.random()*2,c:SEALS[i%4].css})}
  if(S.solved&&S.held.length===4)for(const[a,b]of[[0,1],[2,3]]){const p=S.held.find(v=>v%4===a),q=S.held.find(v=>v%4===b),my=(ROW_Y[a]+ROW_Y[b])/2,g=Math.min(anim.glow[p],anim.glow[q]);beam(...spot(p),960,my,SEALS[a].css,t,g);beam(...spot(q),960,my,SEALS[b].css,t+3,g);blob(960,my,60,'#ffffff',.5*g)}
 },
 dm(){const lab=['Left','Centre','Right'];return `
 <div>Doors: <b class="${S.open?'ok':'no'}">${S.open?'OPEN':'CLOSED'}</b> &nbsp; Puzzle: <b>${S.solved?'solved':'unsolved'}</b> &nbsp; Alignment: <b class="${aligned()?'ok':'no'}">${aligned()?'correct':'incorrect'}</b> &nbsp; Failures: <b>${S.fails}</b></div>
 <h2>Solution</h2><div>1. Slide the pillars to the positions marked &#9733; below.<br>2. Hold four different seals, two per wing, with Sun opposite Moon and Fire opposite Frost.<br>Example: West Sun + West Fire + East Moon + East Frost.<br><i>On failure: 2d12 per held seal, to whoever is holding it. Rolled for you in the log below; players see only the blast.</i></div>
 <h2>Pillars (West wing view; East mirrors it)</h2><table><tr><th>Seal</th><th>Position</th><th>Held</th></tr>${SEALS.map((s,i)=>`<tr><td style="color:${s.css}"><b>${s.name}</b></td><td>${[-1,0,1].map(p=>btn(`pos:${i}:${p}`,lab[p+1]+(TARGET[i]===p?' &#9733;':''),S.pos[i]===p)).join('')}</td><td>${btn('hold:'+i,'West',S.held.includes(i))}${btn('hold:'+(i+4),'East',S.held.includes(i+4))}</td></tr>`).join('')}</table>
 <h2>Overrides</h2>${btn('align','Align pillars')}${btn('release','Release all seals')}${btn('door',S.open?'Close doors':'Open doors')}${btn('solve','Solve puzzle')}
 <h2>Inscriptions</h2>${btn('clue:0','Show West clue')}${btn('clue:1','Show East clue')}<br>${CLUES.map((c,i)=>`<b>${i?'East':'West'}:</b> <i>${c.join(' ')}</i>`).join('<br>')}`},
 commands:{
  pos:(i,p)=>{if(!S.solved)movePillar(i,p)},hold:toggleHold,
  release(){if(S.solved)return;stopJudging();S.held=[];save()},
  align(){if(S.solved)return;stopJudging();S.held=[];S.pos=[...TARGET];save()},
  door(){stopJudging();S.open=!S.open;if(!S.open){S.solved=false;S.held=[]}save()},
  solve(){stopJudging();S.pos=[...TARGET];S.held=[0,2,5,7];S.solved=S.open=true;save()},
  clue:i=>showClue(CLUES[i])
 }
});
