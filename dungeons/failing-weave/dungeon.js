/* The Failing Weave: a cave level traced from the adventure's map (Dungeon of the Mad Mage, Level 4, with the
   Tarentha overlay "G2C5 - The Failing Weave"). Geometry: data/geometry.json and data/areas.json, made by
   scripts/trace-map.mjs from the map and import/seeds.json. Area notes: data/notes.json, made by
   scripts/read-adventure.mjs from the Beholden export; shown only in the DM window.
   The DM controls only what the source itself sets up: the two hidden arch gates (10, 11C), the result of the boat
   check at the Memory-Lake (16B) and the finale at the island (16A). Encounters, treasure, conditions and every other
   rule stay with the DM and Beholden. */
const NOTES=DATA.notes,AREAS=DATA.areas;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
// a seeded sequence of its own for choosing where scenery stands, so these choices never use the painter's numbers
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function spots(a,n,need,where=onLand){const r=rng(hashText(a.id)),out=[],sq=a.shape;let tries=0;
 while(out.length<n&&tries++<n*60){const q=sq[r()*sq.length|0],x=q[0]+r()*q[2],y=q[1]+r()*q[3];
  if(where(x,y)&&(where!==onLand||clearance(x,y,need+15)>need)&&out.every(p=>Math.hypot(p[0]-x,p[1]-y)>need*1.4))out.push([x,y,r()])}
 return out}
const GLOW={teal:[90,200,190],green:[150,220,120],violet:[170,120,230],blue:[130,190,255]};
// What each area holds, from its notes and the map: [prop, how many, options, glows]
const DRESS={
 '1':[['zurkh',7,{color:[120,86,96]},0,40],['mushrooms',14,{color:GLOW.teal},1]],
 '2':[['zurkh',5,{color:[96,120,80]},0,40],['mushrooms',12,{color:GLOW.green},1]],
 '3':[['mushrooms',16,{color:GLOW.violet},1],['zurkh',3,{color:[110,80,130]},0,40]],
 '4':[['mushrooms',4,{color:GLOW.violet},1]],
 '5':[['crystals',14,{color:GLOW.blue},1],['rock',6,{}]],
 '6':[['rock',16,{}],['rubble',6,{}]],
 '7':[['zurkh',4,{color:[120,100,80]},0,40],['mushrooms',8,{color:GLOW.teal},1]],
 '8':[['rubble',18,{}],['rock',10,{}]],
 '9':[['rock',8,{}],['rubble',6,{}],['web',3,{r:44}]],
 '10':[['web',10,{r:80}],['bones',3,{}]],
 '11A':[['zurkh',8,{color:[196,120,64],spot:[240,190,140],spots:5},0,40],['crate',4,{}],['sack',4,{}],['barrel',3,{}]],
 '11B':[['chest',1,{}],['papers',2,{}],['sack',2,{}]],
 '11C':[['rock',3,{}]],
 '12A':[['rock',12,{}],['bones',3,{}]],
 '12B':[['rock',6,{}]],
 '13':[['zurkh',0,{color:[96,74,104]},0,0,'GROVE'],['log',0,{r:16},0,0,'FALLEN'],['mushrooms',10,{color:GLOW.violet},1],['bones',1,{}]],
 '14':[['rock',4,{}]],
 '15':[['bones',4,{}],['rubble',4,{}]],
 '16A':[['bones',2,{}]],
 '16C':[['chest',1,{}],['urn',3,{}]],
 '17':[['rock',3,{}]],
 '19':[['bones',5,{}]],
 '20':[['sack',4,{}],['crate',2,{}],['rubble',4,{}]],
 '21A':[['urn',3,{}]],
 '21B':[['bones',6,{}]],
 '22':[['zurkh',8,{color:[110,96,70]},0,40],['mushrooms',12,{color:GLOW.green},1],['bones',3,{}]],
 '23':[['bones',10,{}]],
 '24A':[['rubble',4,{}],['bones',2,{}]],'24B':[['bones',8,{}]],'24C':[['sack',3,{}],['rubble',3,{}]],'24D':[['bones',6,{}]],'24E':[['rock',4,{}],['rubble',3,{}]]};
// Area 13: the zurkhwood canopies and the two fallen trunks where the map draws them (source pixels x 1.2), [x,y,turn,size]
const FIXED={GROVE:[[5175,3025,70],[5342,3058,58],[5008,3167,63],[5137,3142,58],[5363,3180,58],[5167,3275,75],[4992,3475,67],[5258,3483,67],[5137,3542,58],[4797,3653,58],[4950,3655,80],[5175,3725,75],[5008,3820,53],[4825,3892,75],[5163,3880,58],[5220,3947,53],[5108,4000,50],[4780,4053,62]].map(([x,y,r],i)=>[x*1.2,y*1.2,i*.37%1,r*1.2]),
 FALLEN:[[6355,3840,82/360,200],[5950,4865,118/360,210]]};
const SIZE={zurkh:o=>o.r||60,crystals:()=>26,web:o=>o.r||70,chest:()=>40,crate:()=>30,barrel:()=>26,sack:()=>24};
// set pieces where the map draws them (world units)
// 12B: the crevasse lies across the passage; the log crosses it from floor to floor, as the map draws them
const CREVASSE=[4790,3480],LOGDIR=Math.atan2(3631-3370,4933-4604),GAP=crevassePath(...CREVASSE,LOGDIR);VOIDS.push(GAP);
const BRIDGE=[-1,1].map(s=>{for(let d=60;d<600;d+=10){const x=CREVASSE[0]+s*Math.cos(LOGDIR)*d,y=CREVASSE[1]+s*Math.sin(LOGDIR)*d;if(onLand(x,y))return[x,y]}return CREVASSE});   // where the floor resumes on each side
const LOG=BRIDGE.map(([x,y],i)=>{const s=i?1:-1;return[x+s*Math.cos(LOGDIR)*50,y+s*Math.sin(LOGDIR)*50]});   // the log rests on both ledges
const GATE10=[6287,1626,-.93,100],GATE11C=[6102,2855,.46,130],ISLAND=[4098,5196];
const BOAT=(()=>{for(let d=0;d<400;d+=20)for(let k=0;k<16;k++){const x=3800+Math.cos(k/16*TAU)*d,y=4580+Math.sin(k/16*TAU)*d;if(onWater(x,y)&&clearance(x,y)>=0)return[x,y]}return[3800,4580]})();
const AT={};
function area(a){
 const id=a.id,n=NOTES[id],x0=Math.min(...a.shape.map(r=>r[0])),y0=Math.min(...a.shape.map(r=>r[1])),
  x1=Math.max(...a.shape.map(r=>r[0]+r[2])),y1=Math.max(...a.shape.map(r=>r[1]+r[3]));
 const dress=(DRESS[id]||[]).map(([k,c,o,glow,need,fixed])=>({k,o,glow,at:fixed?FIXED[fixed]:spots(a,c,need||(SIZE[k]?SIZE[k](o):20))}));
 AT[id]=dress;
 const lights=dress.filter(d=>d.glow).flatMap(d=>d.at.filter((_,i)=>i%3===0).map(p=>[p[0],p[1],d.o.color]));
 const room={id:'a'+id.toLowerCase(),name:id==='river'?'River of Memory':`${id}. ${n.title}`,floor:'l4',area:[x0,y0,x1-x0,y1-y0],shape:a.shape,
  seed:hashText(id)%9973,revealed:id==='1',
  grid:{area:()=>a.shape.map(r=>box(...r))},
  state:()=>({}),
  paint(L){for(const d of dress)for(const[x,y,r,size]of d.at)place(L,d.k,x,y,{...d.o,...(size?{[d.k==='log'?'l':'r']:size}:{}),rot:r*TAU})},
  environmentLights(){for(const[x,y,c]of lights)light(x,y,30,200,c.map(v=>v/255),.5)},
  dmNotes:()=>notesHtml(id)};
 return room}
// notes for a whole area split into lettered parts (16, 24) are shown with each part
const whole=id=>{const g=id.replace(/[A-Z]$/,'');return g!==id&&NOTES[g]&&!AREAS.some(a=>a.id===g)?`<p><b>Area ${g}: ${esc(NOTES[g].title)}</b>${NOTES[g].overlay?' / '+esc(NOTES[g].overlay):''}</p><p>${esc(NOTES[g].text)}</p>`:''};
function notesHtml(id){const n=NOTES[id];if(!n)return NOTES._general.map(g=>`<details><summary>${esc(g.title)}</summary><p>${esc(g.text).replace(/\n/g,'<br>')}</p></details>`).join('');
 return whole(id)+`<p><b>${esc(n.title)}</b>${n.overlay?' / '+esc(n.overlay):''}</p><p>${esc(n.text).replace(/\n/g,'<br>')}</p>`+
  (n.encounters.length?`<p class="no">In Beholden: ${n.encounters.map(esc).join('; ')}</p>`:'')}
const rooms=AREAS.map(area),R_={};for(const r of rooms)R_[r.id]=r;
// 10 and 11C: hidden arch gates (the gate rules stay with the DM)
for(const[id,g]of[['a10',GATE10],['a11c',GATE11C]])Object.assign(R_[id],{
 state:()=>({gate:false}),
 sprites:{gate:()=>archGate(g[3])},
 enter(){anim.gate=S.gate?1:0},
 animating(){return Math.abs(anim.gate-(S.gate?1:0))>.003},
 update(t,dt){anim.gate=approach(anim.gate,S.gate?1:0,2,dt)},
 draw(){if(anim.gate>.01)put('gate',g[0],g[1],{rot:g[2],alpha:anim.gate})},
 commands:{gate(){S.gate=!S.gate;save();dmLog(`<b>${room.name}:</b> arch gate ${S.gate?'found':'hidden again'}.`)}},
 dmStatus:()=>`<div>Arch gate: ${S.gate?'<span class="ok">found</span>':'hidden'}</div>`,
 dm:()=>btn('gate:',S.gate?'Hide the arch gate':'Arch gate found',S.gate)});
// 12A/12B: the crevasse and the log bridge, painted with 12B
{const r=R_.a12b,p=r.paint;r.bounds=[4400,3150,700,700];r.paint=L=>{crevasse(L,GAP,...CREVASSE);p(L);logBridge(L,...LOG)}}
// 16A: the island, the petrified otyugh and the finale
Object.assign(R_.a16a,{
 state:()=>({fracture:false}),bounds:[ISLAND[0]-400,ISLAND[1]-400,800,800],
 paint(L){otyugh(L,ISLAND[0]+30,ISLAND[1]-10);for(const d of AT['16A'])for(const[x,y,r]of d.at)place(L,d.k,x,y,{...d.o,rot:r*TAU})},
 sprites:{fracture},
 enter(){anim.f=S.fracture?1:0},
 animating(){return Math.abs(anim.f-(S.fracture?1:0))>.003},
 update(t,dt){anim.f=approach(anim.f,S.fracture?1:0,.8,dt)},
 draw(){if(anim.f>.01)put('fracture',ISLAND[0],ISLAND[1]+40,{alpha:anim.f,glow:anim.f})},
 lights(){if(anim.f>.01)light(ISLAND[0],ISLAND[1]+40,60,420,[.6,.4,1],1.6*anim.f)},
 atmosphere(t,dt){if(anim.f<.05)return;for(let i=0;i<26;i++){const k=(t*.05+i/26)%1,a=i*2.4+t*.35*(1+k),r=520*(1-k)+60;blob(ISLAND[0]+Math.cos(a)*r,ISLAND[1]+40+Math.sin(a)*r*.8,10+14*k,i%3?'#b9a2ff':'#e8f4ff',.5*anim.f*Math.sin(k*Math.PI))}},
 commands:{finale(){S.fracture=!S.fracture;save();dmLog(S.fracture?'<b>16A:</b> the fracture into the Shadow Temple is revealed. The adventure ends here.':'<b>16A:</b> fracture hidden again.')}},
 dmStatus:()=>`<div>Fracture: ${S.fracture?'<span class="ok">revealed</span>':'hidden'}</div>`,
 dm:()=>btn('finale:',S.fracture?'Hide the fracture':'Reveal the fracture (finale)',S.fracture)});
// 16B: the boat check. The DM rolls; these buttons only record the result the source gives for it.
const BOATS=['nothing manifests; they can spend another 5 minutes and try again','it manifests, but unstable; everyone starts the crossing with disadvantage on their first Memory Concentration save','the boat resolves fully and can carry the party'];
Object.assign(R_.a16b,{
 state:()=>({boat:-1}),
 sprites:{boat:memoryBoat},
 enter(){anim.b=S.boat>0?1:0},
 animating(){return Math.abs(anim.b-(S.boat>0?1:0))>.003},
 update(t,dt){anim.b=approach(anim.b,S.boat>0?1:0,1.2,dt)},
 draw(){if(anim.b>.01&&S.boat!==1)put('boat',BOAT[0],BOAT[1],{rot:-.3,alpha:.9*anim.b,glow:.6*anim.b})},
 atmosphere(t){if(anim.b>.01&&S.boat===1){const f=.45+.35*Math.sin(t*5.3)*Math.sin(t*1.7);put('boat',BOAT[0]+Math.sin(t*2.1)*4,BOAT[1],{rot:-.3,alpha:f*anim.b,glow:.5*anim.b})}},
 lights(){if(anim.b>.01)light(BOAT[0],BOAT[1],40,260,[.6,.8,1],.8*anim.b)},
 commands:{boat(n){S.boat=n;save();dmLog(n<0?'<b>16B:</b> the boat is gone.':`<b>16B boat check:</b> ${['0-1','2','3+'][n]} successes: ${BOATS[n]}.`)}},
 dm:()=>`<p><b>Boat check</b> (each participating PC, DC 13 Wisdom). Result: ${S.boat<0?'not made':esc(BOATS[S.boat])}</p>`+
  btn('boat:2','3+ successes',S.boat===2)+btn('boat:1','2 successes',S.boat===1)+btn('boat:0','0-1 successes',S.boat===0)+btn('boat:-1','No boat',S.boat<0)});
// Objects the notes name but the map does not draw, placed where they make sense: rafts on 14's shore, the damaged
// rowboat at the water's edge in 18, Klaabu's statue in the middle of 21A. Scenery only; capacity and rules stay unset.
const scan=(a,ok,score)=>{let best=null,bs=-1e9;for(const r of a.shape)for(let x=r[0]+10;x<r[0]+r[2];x+=20)for(let y=r[1]+10;y<r[1]+r[3];y+=20)if(ok(x,y)){const s=score(x,y);if(s>bs){bs=s;best=[x,y]}}return best};
const nearWater=(x,y,d)=>[0,1,2,3,4,5,6,7].some(k=>onWater(x+Math.cos(k*TAU/8)*d,y+Math.sin(k*TAU/8)*d));
const shoreDir=(x,y)=>{let bx=0,by=0;for(let k=0;k<16;k++){const c=Math.cos(k*TAU/16),s=Math.sin(k*TAU/16);if(onWater(x+c*120,y+s*120)){bx+=c;by+=s}}return Math.atan2(by,bx)};
const A_=id=>AREAS.find(a=>a.id===id);
const waterDist=(x,y)=>{for(let d=30;d<=600;d+=30)if(nearWater(x,y,d))return d;return 1e4};
const towards=(x,y,d)=>{let bx=0,by=0;for(let k=0;k<16;k++){const c=Math.cos(k*TAU/16),s=Math.sin(k*TAU/16);if(onWater(x+c*d,y+s*d)){bx+=c;by+=s}}return Math.atan2(by,bx)};
const RAFTS=(()=>{const a=A_('14'),ok=(x,y)=>onLand(x,y)&&clearance(x,y,90)>=60,one=scan(a,ok,(x,y)=>-waterDist(x,y));if(!one)return[];
 const two=scan(a,(x,y)=>ok(x,y)&&Math.hypot(x-one[0],y-one[1])>170,(x,y)=>-waterDist(x,y)-Math.hypot(x-one[0],y-one[1])*.1);return[one,two].filter(Boolean).map(p=>[...p,towards(...p,waterDist(...p)+30)])})();
const ROWBOAT=(()=>{const a=A_('18'),p=scan(a,(x,y)=>onWater(x,y)&&[0,1,2,3,4,5,6,7].some(k=>onLand(x+Math.cos(k*TAU/8)*70,y+Math.sin(k*TAU/8)*70)),(x,y)=>-Math.hypot(x-a.at[0][0],y-a.at[0][1]));return p&&[...p,shoreDir(...p)+Math.PI/2]})();
const STATUE=(()=>{const a=A_('21A');return scan(a,(x,y)=>onLand(x,y)&&clearance(x,y,90)>=75,(x,y)=>clearance(x,y,150)*4-Math.hypot(x-a.at[0][0],y-a.at[0][1])*.2)})();
for(const[id,f]of[['a14',L=>RAFTS.forEach(([x,y,r])=>raft(L,x,y,r+Math.PI/2))],['a18',L=>ROWBOAT&&brokenRowboat(L,...ROWBOAT)],['a21a',L=>STATUE&&klaabu(L,...STATUE)]]){const r=R_[id],p=r.paint;r.paint=L=>{p(L);f(L)}}
// phrases only the DM window may show
R_.a4.secrets=['Memory-Sour Alchemy'];R_.a11c.secrets=['Coin-Fall Gate'];R_.a16a.secrets=['Reveal the fracture','Shadow Temple Threshold'];
Dungeon({id:'bdb-failing-weave',title:'The Failing Weave',subtitle:'Level 4',
 floors:[{id:'l4',name:'The Failing Weave',level:-4,seed:4,size:[WW,HH],ambient:[.6,.58,.66],fog:true,occlusion:true,paint:caveFloor}],
 rooms});
