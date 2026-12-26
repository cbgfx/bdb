/* ============================================================================
   SPELLS (engine/spells.js): Runtime effects defined in library/spells.json.
   Lives in the BWB Runtime Environment so all compatible .bwb packages inherit
   the full D&D 2024 spell catalog automatically without recompilation.
   ========================================================================== */
const SPELL_EFFECTS=new Map(),spellListeners=new Set(),spellHistory=[];
const SPELL_CATALOG=new Map(),CANONICAL_SPELL_IDS=new Set(),spellBursts=[],SPELL_ART_CACHE=new Map();
let activeSpells=[],spellLightSegments=[],spellLightKey='',spellExpiryTimer=0,spellPreview=null,spellTargetFloor=null;
let spellProgram=null,spellBuffer=null,spellOrder=0,spellIdSeq=0,spellStoneSprite=null;
let spellTarget=null; // {spellId, floor, moveId, cfg, anchor, point, angle, shape, cells}

const SPELL_UPF=12;   // 1 ft = 12 world units
const SPELL_GRID=60;  // 5 ft = 60 world units
const SPELL_LIGHT_COLORS={
 warm:[1.0,.92,.76],daylight:[1.0,.98,.92],silver:[.82,.90,1.0],amber:[1.0,.76,.38],violet:[.82,.64,1.0]
};
const SPELL_HUT_COLORS={
 indigo:'rgba(34,30,68,0.86)',slate:'rgba(52,60,74,0.86)',forest:'rgba(30,56,42,0.86)',sand:'rgba(96,82,60,0.86)'
};
const orderedSpells=()=>[...SPELL_EFFECTS.values()].sort((a,b)=>a.order-b.order);
const spellPoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const spellCross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);

function initSpellCatalog(){
 if(typeof CANONICAL_SPELLS==='object'&&Array.isArray(CANONICAL_SPELLS?.spells)){
  for(const def of CANONICAL_SPELLS.spells)if(def?.id){
   CANONICAL_SPELL_IDS.add(def.id);
   SPELL_CATALOG.set(def.id,structuredClone(def));
  }
 }
}
initSpellCatalog();
const canonicalSpellId=id=>CANONICAL_SPELL_IDS.has(id)?id:
 CANONICAL_SPELL_IDS.has('s_'+id)?'s_'+id:
 CANONICAL_SPELL_IDS.has('s_'+id.replace(/[A-Z]/g,c=>'_'+c.toLowerCase()))?'s_'+id.replace(/[A-Z]/g,c=>'_'+c.toLowerCase()):null;
function spellCatalogList(){
 const out=new Map(SPELL_CATALOG);
 if(typeof DATA==='object'&&Array.isArray(DATA?.spells)){
  for(const def of DATA.spells)if(typeof def?.id==='string'&&!canonicalSpellId(def.id))out.set(def.id,structuredClone(def));
 }
 return [...out.values()].map(d=>structuredClone(d));
}
function spellDef(id){
 if(typeof id!=='string'||!id)return null;
 const canonical=canonicalSpellId(id);
 if(canonical)return structuredClone(SPELL_CATALOG.get(canonical));
 if(typeof DATA==='object'&&Array.isArray(DATA?.spells)){
  const custom=DATA.spells.find(d=>d?.id===id);
  if(custom)return structuredClone(custom);
 }
 const base=SPELL_CATALOG.get(id)||SPELL_CATALOG.get('s_'+id);
 return base?structuredClone(base):null;
}

function spellPolygon(shape){
 if(shape?.kind==='circle'&&spellPoint(shape.center)&&Number.isFinite(shape.radius)&&shape.radius>0)
  return Array.from({length:48},(_,i)=>{
   const t=i*TAU/48;return [shape.center[0]+Math.cos(t)*shape.radius,shape.center[1]+Math.sin(t)*shape.radius];
  });
 const p=shape?.points;
 if(shape?.kind!=='polygon'||!Array.isArray(p)||p.length<3||!p.every(spellPoint))throw Error('Spell shape requires a circle or convex polygon');
 const winding=Math.sign(spellCross(p[0],p[1],p[2]));
 if(!winding||p.some((a,i)=>{
  const b=p[(i+1)%p.length];
  return a[0]===b[0]&&a[1]===b[1]||p.some(c=>spellCross(a,b,c)*winding<0);
 }))throw Error('Spell polygon requires ordered, convex vertices');
 return p;
}
function spellNumbers(values,count,capped){
 return Array.isArray(values)&&values.length===count&&values.every(n=>Number.isFinite(n)&&n>=0&&(!capped||n<=1));
}
function spellEntry(spec){
 if(typeof spec?.id!=='string'||!spec.id.trim()||!SCENES.some(f=>f.id===spec.floor))
  throw Error('Spell effect needs a stable ID and a valid floor ID');
 const points=spellPolygon(spec.shape);
 if(!points.every(p=>spellPoint(p)&&p.every(v=>Number.isFinite(Math.fround(v)))))throw Error('Spell vertices exceed coordinate range');
 const expiresAt=spec.durationMs===undefined?(spec.expiresAt??null):Date.now()+spec.durationMs;
 if(expiresAt!==null&&(!Number.isFinite(expiresAt)||expiresAt<=0)||
    spec.durationMs!==undefined&&(!Number.isFinite(spec.durationMs)||spec.durationMs<=0)||
    spec.fill!=null&&!spellNumbers(spec.fill,4,true)||
    spec.attenuation!==undefined&&!spellNumbers([spec.attenuation],1,true))
  throw Error('Invalid spell duration, fill or attenuation');
 const lamp=spec.light;
 if(lamp&&(!spellPoint(lamp.position)||!spellNumbers(lamp.colour,3,true)||
    !spellNumbers([lamp.height,lamp.radius,lamp.strength],3,false)||lamp.radius<1))throw Error('Invalid spell area light');
 if(spec.interaction!=null&&typeof spec.interaction!=='string')throw Error('Spell interaction must be an authored tag');
 const raw={
  id:spec.id,floor:spec.floor,label:String(spec.label??spec.id),persistent:spec.persistent===true,expiresAt,
  shape:spec.shape.kind==='circle'?{kind:'circle',center:spec.shape.center,radius:spec.shape.radius}:{kind:'polygon',points},
  blocks:{light:spec.blocks?.light===true,sight:spec.blocks?.sight===true,movement:spec.blocks?.movement===true},
  fill:spec.fill??null,attenuation:spec.attenuation??1,interaction:spec.interaction??null,
  light:lamp?{position:lamp.position,height:lamp.height,radius:lamp.radius,colour:lamp.colour,strength:lamp.strength}:null
 };
 for(const k of ['spellId','visual','variant','colorName']){if(spec[k])raw[k]=String(spec[k])}
 for(const k of ['covered','camouflaged','suppressLights','difficultTerrain','flammable','nonflammable','sunlight','dispersedByWind','immuneToLightDispel']){if(spec[k]===true)raw[k]=true}
 for(const k of ['castLevel','angle','segments','lengthFt','widthFt','radiusFt','brightFt','dimFt','sizeFt']){if(Number.isFinite(spec[k]))raw[k]=spec[k]}
 if(Array.isArray(spec.cells))raw.cells=structuredClone(spec.cells);
 if(spec.meta&&typeof spec.meta==='object')raw.meta=structuredClone(spec.meta);
 const record=structuredClone(raw),vertices=new Float32Array(points.flat()),segments=points.map((p,i)=>[...p,...points[(i+1)%points.length]]);
 const geometry=spellPolygon(record.shape);
 let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
 for(const [x,y] of geometry){left=Math.min(x,left);top=Math.min(y,top);right=Math.max(x,right);bottom=Math.max(y,bottom)}
 return {record,points:geometry,vertices,segments,bounds:[left,top,right,bottom]};
}
function spellActivate(floor){
 const hadLightBarrier=spellLightSegments.length>0;
 if(spellPreview&&spellPreview.floor!==floor)spellPreview=null;
 if(spellTargetFloor!==floor)spellTargetFloor=null;
 if(spellTarget&&spellTarget.floor&&spellTarget.floor!==floor)spellTarget=null;
 activeSpells=orderedSpells().filter(e=>e.record.floor===floor);
 spellLightSegments=activeSpells.filter(e=>e.record.blocks.light&&!e.record.covered).flatMap(e=>e.segments);
 spellLightKey=spellLightSegments.length?JSON.stringify(spellLightSegments):'';
 if(hadLightBarrier&&!lightOcclusionOn())releaseOcc();
 if(spellStoneSprite&&!activeSpells.some(e=>e.record.visual==='wallOfStone')){
  freeSprite(spellStoneSprite);spellStoneSprite=null;
 }
}
function spellNotify(before,after,cause){
 const change={before:before?structuredClone(before.record):null,after:after?structuredClone(after.record):null,cause};
 for(const listener of spellListeners){
  try{listener(structuredClone(change))}catch(error){console.error('BWB spell change listener failed',error)}
 }
 return change;
}
function spellPersist(){
 const records=orderedSpells().map(e=>e.record).filter(r=>r.persistent);
 if(records.length)ALL.spells=records;else delete ALL.spells;
}
function spellSchedule(){
 clearTimeout(spellExpiryTimer);
 const due=Math.min(Infinity,...[...SPELL_EFFECTS.values()].map(e=>e.record.expiresAt??Infinity));
 if(due<Infinity)spellExpiryTimer=setTimeout(spellExpire,Math.min(2147483647,Math.max(0,due-Date.now())));
}
function spellRefresh(entries){
 spellPersist();spellSchedule();
 if(entries.some(e=>e?.record.floor===scene?.id)){
  spellActivate(scene.id);OVT=-1;save();
 }else if(entries.some(e=>e?.record.persistent))store();
}
function spellExpire(){
 const expired=[...SPELL_EFFECTS.values()].filter(e=>e.record.expiresAt!==null&&e.record.expiresAt<=Date.now());
 for(const e of expired)SPELL_EFFECTS.delete(e.record.id);
 if(expired.length){
  spellRefresh(expired);
  for(const e of expired)spellNotify(e,null,'expire');
 }else spellSchedule();
}
function spellSyncSeq(id){
 const m=typeof id==='string'&&id.match(/-(\d+)$/);
 if(m)spellIdSeq=Math.max(spellIdSeq,Number(m[1]));
}
function spellSyncSeqFromUndo(list){
 for(const e of Array.isArray(list)?list:[]){
  if(e?.items)spellSyncSeqFromUndo(e.items);
  else if(e?.kind==='spell'){spellSyncSeq(e.id);spellSyncSeq(e.data?.id)}
 }
}
function spellLoad(records){
 SPELL_EFFECTS.clear();spellOrder=0;spellHistory.length=0;spellPreview=null;spellTargetFloor=null;spellTarget=null;spellBursts.length=0;
 for(const raw of Array.isArray(records)?records:[]){
  try{
   const e=spellEntry(raw);
   spellSyncSeq(e.record.id);
   if(e.record.persistent&&(e.record.expiresAt===null||e.record.expiresAt>Date.now())){e.order=++spellOrder;SPELL_EFFECTS.set(e.record.id,e)}
  }catch{/* An invalid saved effect must not prevent the map from loading. */}
 }
 if(typeof ALL==='object'&&Array.isArray(ALL?.undo))spellSyncSeqFromUndo(ALL.undo);
 if(SPELL_EFFECTS.size)spellPersist();
 spellSchedule();
}
function spellReset(floor){
 const cleared=[...SPELL_EFFECTS.values()].filter(e=>!floor||e.record.floor===floor);
 if(spellPreview&&(!floor||spellPreview.floor===floor)){spellPreview=null;paintOverview();}
 if(spellTarget&&(!floor||spellTarget.floor===floor)){spellTarget=null;paintOverview();}
 for(let i=spellBursts.length-1;i>=0;i--)if(!floor||spellBursts[i].floor===floor)spellBursts.splice(i,1);
 if(!floor)spellHistory.length=0;
 else for(let i=spellHistory.length-1;i>=0;i--){
  const {before,after}=spellHistory[i];
  if(before?.record.floor===floor||after?.record.floor===floor)spellHistory.splice(i,1);
 }
 if(typeof BWB_UNDO==='object'&&typeof BWB_UNDO.drop==='function'){
  BWB_UNDO.drop(e=>e.kind==='spell'&&(!floor||e.data?.before?.floor===floor||e.data?.after?.floor===floor));
 }
 if(!cleared.length)return;
 for(const e of cleared)SPELL_EFFECTS.delete(e.record.id);
 spellPersist();spellSchedule();spellActivate(scene?.id);OVT=-1;
 for(const e of cleared)spellNotify(e,null,'reset');
}
const SPELL_UNDO={
 keep:d=>!!(d?.before?.persistent||d?.after?.persistent),
 live(d){
  if(!d||typeof d.id!=='string')return false;
  const cur=SPELL_EFFECTS.get(d.id)?.record||null;
  if(!d.after)return cur===null;
  return !!cur&&JSON.stringify(cur)===JSON.stringify(d.after);
 },
 undo(d){
  if(d.before&&d.before.expiresAt!=null&&d.before.expiresAt<=Date.now())return null;
  const entry=d.before?spellEntry(d.before):null;
  if(entry&&Number.isFinite(d.order))entry.order=d.order;
  return spellCommit(d.id,entry,'undo');
 }
};
function spellCommit(id,next,cause){
 const before=SPELL_EFFECTS.get(id);
 if(!before&&!next)return null;
 if(next){
  if(cause==='place')next.order=before?.order??++spellOrder;
  SPELL_EFFECTS.set(id,next);
 }else SPELL_EFFECTS.delete(id);
 if(cause==='place'||cause==='remove'){
  spellHistory.push({id,before,after:next});
  if(spellHistory.length>32)spellHistory.shift();
  if(typeof BWB_UNDO==='object'&&typeof BWB_UNDO.push==='function'){
   const label=next?(before?`Update ${next.record.label||next.record.id}`:`Place ${next.record.label||next.record.id}`):`Remove ${before.record.label||before.record.id}`;
   BWB_UNDO.push({kind:'spell',id,label,data:{id,order:before?.order??null,before:before?structuredClone(before.record):null,after:next?structuredClone(next.record):null}});
  }
 }
 spellRefresh([before,next]);
 return spellNotify(before,next,cause);
}
function spellContains(e,x,y){
 const [a,b,c,d]=e.bounds;
 if(x<a||y<b||x>c||y>d)return false;
 let sign=0;
 for(const [x0,y0,x1,y1] of e.segments){
  const side=Math.sign((x1-x0)*(y-y0)-(y1-y0)*(x-x0));
  if(sign&&side&&sign!==side)return false;
  if(side)sign=side;
 }
 return true;
}
function spellSegmentIntersects(a,b,s){
 const c=[s[0],s[1]],d=[s[2],s[3]],p=spellCross(a,b,c),q=spellCross(a,b,d),r=spellCross(c,d,a),t=spellCross(c,d,b);
 const inBox=(point,x,y)=>[0,1].every(i=>point[i]>=Math.min(x[i],y[i])&&point[i]<=Math.max(x[i],y[i]));
 return (p*q<0&&r*t<0)||(!p&&inBox(c,a,b))||(!q&&inBox(d,a,b))||(!r&&inBox(a,c,d))||(!t&&inBox(b,c,d));
}
function spellShapesOverlap(a,b){
 const [ax0,ay0,ax1,ay1]=a.bounds,[bx0,by0,bx1,by1]=b.bounds;
 if(ax1<bx0||bx1<ax0||ay1<by0||by1<ay0)return false;
 if(a.points.some(p=>spellContains(b,p[0],p[1]))||b.points.some(p=>spellContains(a,p[0],p[1])))return true;
 return a.segments.some(sa=>b.segments.some(sb=>spellSegmentIntersects([sa[0],sa[1]],[sa[2],sa[3]],sb)));
}
const spellSnapshot=e=>structuredClone(e.record);
function spellSightBlocked(a,b){
 return activeSpells.some(e=>e.record.blocks.sight&&!e.record.covered&&
  (spellContains(e,...a)||spellContains(e,...b)||e.segments.some(s=>spellSegmentIntersects(a,b,s))));
}
const spellObscuresPoint=(x,y)=>activeSpells.some(e=>e.record.blocks.sight&&!e.record.covered&&spellContains(e,x,y));

/* ---- Rules-defined Geometry & D&D 2024 Grid Coverage ---- */
function spellEffectiveRadiusFt(def,opts={}){
 const base=def.radiusFt??10;
 if(def.radiusPerLevelFt&&Array.isArray(def.castLevels)){
  const lv=Math.max(def.level,Number(opts.castLevel??def.level));
  return base+(lv-def.level)*def.radiusPerLevelFt;
 }
 return base;
}
function spellEffectiveSizeFt(def,opts={}){
 const variant=opts.variant||def.defaultVariant||null;
 if(def.variantSizes&&variant&&def.variantSizes[variant])return def.variantSizes[variant];
 return def.sizeFt??20;
}
function spellRectPoly(cx,cy,len,wid,angle){
 const c=Math.cos(angle),s=Math.sin(angle),hl=len/2,hw=wid/2;
 const pt=(u,v)=>[cx+u*c-v*s,cy+u*s+v*c];
 return {kind:'polygon',points:[pt(-hl,-hw),pt(hl,-hw),pt(hl,hw),pt(-hl,hw)]};
}
function spellSnapPoint(x,y,def,snap=true){
 if(!snap)return [x,y];
 if(def?.snapMode==='center'){
  return [Math.floor(x/SPELL_GRID)*SPELL_GRID+SPELL_GRID/2,Math.floor(y/SPELL_GRID)*SPELL_GRID+SPELL_GRID/2];
 }
 return [Math.round(x/SPELL_GRID)*SPELL_GRID,Math.round(y/SPELL_GRID)*SPELL_GRID];
}
function spellSnapAngle(angle,snap=true){
 if(!snap)return angle;
 const step=Math.PI/4;
 return Math.round(angle/step)*step;
}
function spellBuildShape(def,origin,opts={}){
 const [ox,oy]=origin;
 const variant=opts.variant||def.defaultVariant||null;
 const angle=Number.isFinite(opts.angle)?opts.angle:0;
 const sh=def.shape;
 if(sh==='circle'||sh==='sphere'||sh==='cylinder'||sh==='emanation'||variant==='sphere'||variant==='hemisphere'||variant==='ring'){
  const rFt=spellEffectiveRadiusFt(def,opts);
  return {kind:'circle',center:[ox,oy],radius:rFt*SPELL_UPF};
 }
 if(sh==='square'||sh==='cube'){
  const s=spellEffectiveSizeFt(def,opts)*SPELL_UPF;
  return spellRectPoly(ox,oy,s,s,angle);
 }
 if(sh==='cone'){
  const len=(def.lengthFt??15)*SPELL_UPF,hw=len/2,c=Math.cos(angle),s=Math.sin(angle);
  return {kind:'polygon',points:[[ox,oy],[ox+len*c-hw*s,oy+len*s+hw*c],[ox+len*c+hw*s,oy+len*s-hw*c]]};
 }
 if(sh==='line'){
  const len=(def.lengthFt??60)*SPELL_UPF,wid=(def.widthFt??10)*SPELL_UPF;
  return spellRectPoly(ox+Math.cos(angle)*len/2,oy+Math.sin(angle)*len/2,len,wid,angle);
 }
 if(sh==='wall'){
  const segs=Math.max(def.minSegments||1,Math.min(def.maxSegments||10,Math.round(Number(opts.segments??def.segments??4))));
  const len=segs*(def.segmentFt??10)*SPELL_UPF;
  const wid=Math.max(14,(def.thicknessFt??2)*SPELL_UPF);
  const cx=opts.centered?ox:ox+Math.cos(angle)*len/2;
  const cy=opts.centered?oy:oy+Math.sin(angle)*len/2;
  return spellRectPoly(cx,cy,len,wid,angle);
 }
 return {kind:'circle',center:[ox,oy],radius:180};
}
function spellCellArea(points,x,y){
 let clipped=points;
 for(const [axis,edge,sign] of [[0,x,1],[0,x+SPELL_GRID,-1],[1,y,1],[1,y+SPELL_GRID,-1]]){
  const next=[];
  for(let i=0;i<clipped.length;i++){
   const a=clipped[i],b=clipped[(i+1)%clipped.length];
   const insideA=sign*(a[axis]-edge)>=0,insideB=sign*(b[axis]-edge)>=0;
   if(insideA)next.push(a);
   if(insideA!==insideB){
    const t=(edge-a[axis])/(b[axis]-a[axis]);
    next.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
   }
  }
  clipped=next;
  if(clipped.length<3)return 0;
 }
 let twiceArea=0;
 for(let i=0;i<clipped.length;i++){
  const a=clipped[i],b=clipped[(i+1)%clipped.length];
  twiceArea+=(a[0]-x)*(b[1]-y)-(b[0]-x)*(a[1]-y);
 }
 return Math.abs(twiceArea)/2;
}
function spellAffectedSquares(def,origin,shape,opts={}){
 const variant=opts.variant||def?.defaultVariant||null;
 if(def?.shape==='wall'&&variant!=='sphere'&&variant!=='hemisphere'&&variant!=='ring')return [];
 // Use a finer arc for grid coverage than for the render mesh.
 const pts=shape.kind==='circle'?Array.from({length:192},(_,i)=>{
  const a=i*TAU/192;
  return [shape.center[0]+Math.cos(a)*shape.radius,shape.center[1]+Math.sin(a)*shape.radius];
 }):spellPolygon(shape);
 let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
 for(const [x,y] of pts){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
 const gx0=Math.max(0,Math.floor(x0/SPELL_GRID)*SPELL_GRID);
 const gy0=Math.max(0,Math.floor(y0/SPELL_GRID)*SPELL_GRID);
 const gx1=Math.min(FW-SPELL_GRID,Math.floor(x1/SPELL_GRID)*SPELL_GRID);
 const gy1=Math.min(FH-SPELL_GRID,Math.floor(y1/SPELL_GRID)*SPELL_GRID);
 const checkCover=def?.respectCover===true&&typeof clearLine==='function';
 const brightR=def?.brightFt?def.brightFt*SPELL_UPF:null;
 const cells=[];
 for(let gy=gy0;gy<=gy1;gy+=SPELL_GRID){
  for(let gx=gx0;gx<=gx1;gx+=SPELL_GRID){
   const cx=gx+SPELL_GRID/2,cy=gy+SPELL_GRID/2;
   if(shape.kind==='circle'){
    const dx=Math.abs(cx-shape.center[0]),dy=Math.abs(cy-shape.center[1]),half=SPELL_GRID/2;
    if(Math.hypot(Math.max(0,dx-half),Math.max(0,dy-half))>=shape.radius)continue;
    if(Math.hypot(dx+half,dy+half)>shape.radius&&spellCellArea(pts,gx,gy)+1e-7<SPELL_GRID*SPELL_GRID/2)continue;
   }else if(spellCellArea(pts,gx,gy)+1e-7<SPELL_GRID*SPELL_GRID/2)continue;
   if(checkCover&&!clearLine(origin[0],origin[1],cx,cy))continue;
   const tier=brightR&&Math.hypot(cx-origin[0],cy-origin[1])>brightR+0.5?'dim':'primary';
   cells.push([gx,gy,tier]);
  }
 }
 return cells;
}

/* ---- Transient one-shot bursts (Fireball, Web Burn) ---- */
function spawnSpellBurst(kind,floor,data){
 const t0=performance.now()/1000;
 spellBursts.push({kind,floor,start:t0,...data});
 if(kind==='fireball'&&floor===scene?.id){
  const [x,y]=data.origin,r=data.radius||240;
  ripple(x,y,'#ffcf6e',{from:14,speed:r*2.1,life:.58,width:6});
  ripple(x,y,'#ff6a18',{from:8,speed:r*1.4,life:.76,width:11});
  burst(x,y,'#ff9838',38,{speed:r*1.35,from:12});
  burst(x,y,'#fff0b0',20,{speed:r*.92,from:6});
 }else if(kind==='webBurn'&&floor===scene?.id){
  const [x,y]=data.origin,r=data.radius||120;
  burst(x,y,'#ff9c38',24,{speed:r*.9,from:r*.25});
  burst(x,y,'#fff0b8',12,{speed:r*.6,from:r*.15});
 }
 requestFrame();
}
function spellAnimating(){
 const t=performance.now()/1000;
 for(let i=spellBursts.length-1;i>=0;i--){
  if(t-spellBursts[i].start>=spellBursts[i].duration)spellBursts.splice(i,1);
 }
 return spellBursts.some(b=>b.floor===scene?.id);
}
const ANIMATED_VISUALS=new Set(['wallOfForce','forcecage','darkness','hungerOfHadar','fogCloud','stinkingCloud','cloudkill','sleetStorm','incendiaryCloud','doomtide','wallOfFire','flamingSphere','gustOfWind','windWall','spiritGuardians','blackTentacles','dancingLights','continualFlame','moonbeam','grease','entangle']);
function spellAmbient(){
 return activeSpells.some(e=>!e.record.covered&&ANIMATED_VISUALS.has(e.record.visual));
}

/* ---- Summaries, Inspect Info & Verified Interactions ---- */
/* the room a spell lies in, or mostly in, by its shape; empty on a floor of one room and outside every room */
function spellRoomName(sp){
 const rooms=SCENES.find(s=>s.id===sp.floor)?.rooms||[];if(rooms.length<2)return'';
 const pts=spellPolygon(sp.shape),cx=pts.reduce((n,p)=>n+p[0],0)/pts.length,cy=pts.reduce((n,p)=>n+p[1],0)/pts.length,hits=new Map();
 for(const p of pts)for(const u of[0,.25,.5,.75,.97]){
  const r=rooms.find(r=>inRects(shapeOf(r),cx+(p[0]-cx)*u,cy+(p[1]-cy)*u));if(r)hits.set(r,(hits.get(r)||0)+1);
 }
 const r=[...hits].sort((a,b)=>b[1]-a[1])[0]?.[0];return r?r.name||r.id:'';
}
function spellSummaryMeta(sp){
 const parts=[];
 if(sp.visual==='light'||sp.visual==='continualFlame'||sp.visual==='daylight'){
  const b=sp.brightFt??20,d=sp.dimFt??20;
  parts.push(`${b}/${b+d}-ft ${sp.sunlight?'sunlight':'light'}`);
 }else if(sp.visual==='dancingLights'){
  parts.push(sp.variant==='humanoid'?'humanoid · 10-ft dim':'4 orbs · 10-ft dim');
 }else if(sp.visual==='forcecage'){
  parts.push(sp.variant==='box'?'10-ft solid box':'20-ft barred cage');
 }else if(sp.variant==='sphere'||sp.variant==='hemisphere'||sp.variant==='ring'){
  parts.push(`${sp.radiusFt??10}-ft ${sp.variant}`);
 }else if(sp.segments){
  parts.push(`${sp.segments*10}-ft wall`);
 }else if(sp.lengthFt&&sp.widthFt){
  parts.push(`${sp.lengthFt}\u00d7${sp.widthFt}-ft line`);
 }else if(sp.radiusFt){
  parts.push(`${sp.radiusFt}-ft radius`);
 }else if(sp.sizeFt){
  parts.push(`${sp.sizeFt}-ft square`);
 }
 if(sp.castLevel&&spellDef(sp.spellId)&&sp.castLevel>spellDef(sp.spellId).level)parts.push(`Lv ${sp.castLevel}`);
 if(sp.covered)parts.push('covered');
 if(sp.camouflaged)parts.push('camouflaged');
 if(sp.difficultTerrain)parts.push('difficult');
 return parts.join(' \u00b7 ');
}
function spellInspectData(sp){
 const def=spellDef(sp.spellId);
 const props=[];
 if(sp.blocks?.movement)props.push('Blocks movement');
 if(sp.blocks?.sight)props.push('Blocks sight / heavily obscured');
 if(sp.blocks?.light)props.push('Blocks light');
 if(sp.suppressLights)props.push('Suppresses nonmagical light & obscures flames');
 if(sp.sunlight)props.push('Sunlight');
 if(sp.difficultTerrain)props.push('Difficult terrain');
 if(sp.flammable)props.push('Flammable (burns away with fire)');
 if(sp.nonflammable)props.push('Explicitly nonflammable');
 if(sp.dispersedByWind)props.push('Dispersed by strong wind');
 if(sp.covered)props.push('Currently covered (suppressed)');
 if(sp.camouflaged)props.push('Camouflaged (DM-only until revealed)');
 if(!props.length)props.push('Visual / tactical area (no solid barrier)');
 const lv=sp.castLevel??def?.level??0;
 const head=def?(lv===0?`Cantrip ${def.school}`:`Level ${lv} ${def.school}`):'Spell effect';
 return {
  name:sp.label,
  status:spellSummaryMeta(sp)||'Active',
  layer:'spells',
  summary:def?.notes||'',
  rows:[
   ['Classification',head],
   ['Footprint',spellSummaryMeta(sp)+(sp.cells?.length?` (${sp.cells.length} squares)`:'')],
   ['Properties',props.join(' · ')]
  ]
 };
}

/* Apply verified Light / Darkness / Daylight dispel rules when placing a spell (inside unified BWB_UNDO.group). */
function resolveLightDarknessInteractions(def,entry,{existing=false}={}){
 const record=entry.record,removed=[];
 for(const other of orderedSpells()){
  const prev=other.record;
  if(prev.id===record.id)continue;
  if(!existing&&def.recastEndsPrior&&spellDef(prev.spellId)?.id===def.id){
   spellCommit(prev.id,null,'remove');
   removed.push(prev.label);
   continue;
  }
  if(prev.floor!==record.floor||prev.covered||record.covered||!spellShapesOverlap(entry,other))continue;
  const priorDef=spellDef(prev.spellId);
  const dispels=(source,target)=>{
   if(!source)return false;
   const level=target.castLevel??spellDef(target.spellId)?.level;
   if(level==null)return false;
   return source.dispelsLightUpTo!=null&&target.light&&level<=source.dispelsLightUpTo||
    source.dispelsDarknessUpTo!=null&&target.suppressLights&&!target.immuneToLightDispel&&level<=source.dispelsDarknessUpTo;
  };
  if(dispels(def,prev)){
   spellCommit(prev.id,null,'remove');
   removed.push(prev.label);
  }else if(dispels(priorDef,record)){
   spellCommit(record.id,null,'remove');
   removed.push(record.label);
   break;
  }
 }

 return removed;
}

function castCanonicalSpell(spellId,placement,opts={}){
 if(!ready||!scene)throw Error('Open the map before placing spells');
 const def=spellDef(spellId);
 if(!def)throw Error('Unknown spell '+spellId);
 const floor=placement.floor||scene.id;
 const origin=placement.origin||[placement.x,placement.y];
 const angle=Number.isFinite(placement.angle)?placement.angle:(Number.isFinite(opts.angle)?opts.angle:0);
 const variant=opts.variant||def.defaultVariant||null;
 const colorName=opts.colorName||def.defaultColor||null;
 const castLevel=Number.isFinite(opts.castLevel)?Number(opts.castLevel):def.level;
 const shape=placement.shape||spellBuildShape(def,origin,{...opts,angle,variant,castLevel});
 const cells=spellAffectedSquares(def,origin,shape,{...opts,variant,castLevel});
 const moveId=opts.moveId||null;
 if(!moveId&&typeof ALL==='object'&&Array.isArray(ALL?.undo))spellSyncSeqFromUndo(ALL.undo);
 const id=moveId||`${def.id}-${++spellIdSeq}`;

 // Instantaneous spell (Fireball): trigger visual burst + immediately apply reversible ignition to eligible flammables/Webs
 if(!def.persistent){
  const tempEntry=spellEntry({id:'tmp-'+id,floor,label:def.name,persistent:false,shape});
  if(def.visual==='fireball'){
   const r=shape.kind==='circle'?shape.radius:240;
   spawnSpellBurst('fireball',floor,{origin:shape.kind==='circle'?shape.center:origin,radius:r,duration:1.55});
   const webIds=orderedSpells().filter(e=>e.record.floor===floor&&e.record.flammable&&spellShapesOverlap(e,tempEntry)).map(e=>e.record.id);
   let envRes=null,burned=[];
   const applyIgnition=()=>{
    for(const wid of webIds){
     const e=SPELL_EFFECTS.get(wid);if(!e)continue;
     const [x0,y0,x1,y1]=e.bounds;
     spawnSpellBurst('webBurn',floor,{origin:[(x0+x1)/2,(y0+y1)/2],radius:Math.hypot(x1-x0,y1-y0)/2,duration:.95,points:e.points});
     spellCommit(wid,null,'remove');
     burned.push(e.record.label);
    }
    if(def.env&&typeof ENV==='object'){
     envRes=ENV.applySpell({id,floor,label:def.name,shape,interaction:def.env.action,env:def.env,respectCover:def.respectCover});
    }
   };
   if(typeof BWB_UNDO==='object'&&typeof BWB_UNDO.group==='function')BWB_UNDO.group(`${def.name} ignition`,applyIgnition);
   else applyIgnition();
   const envCount=envRes?.changed?.length||0;
   if(typeof dmLog==='function'&&room)dmLog(`Cast <b>${def.name}</b>`+(envCount||burned.length?` · ignited ${[envCount?`${envCount} object${envCount===1?'':'s'}`:'',burned.length?`${burned.length} Web`:''].filter(Boolean).join(' & ')}`:''));
   if(typeof drawDM==='function')drawDM();
  }
  if(def.visual==='sunburst'){
   spawnSpellBurst('sunburst',floor,{origin:shape.center,radius:shape.radius,duration:1.2});
   const endDarkness=()=>{
    for(const e of orderedSpells()){
     if(e.record.floor!==floor||e.record.covered||!e.record.suppressLights||!spellDef(e.record.spellId))continue;
     if(spellShapesOverlap(tempEntry,e))spellCommit(e.record.id,null,'remove');
    }
   };
   if(typeof BWB_UNDO==='object'&&BWB_UNDO.group)BWB_UNDO.group('Sunburst dispel',endDarkness);
   else endDarkness();
   if(typeof drawDM==='function')drawDM();
  }
  return {id,spell:null,cells};
 }

 // Persistent spell
 const isCircle=shape.kind==='circle';
 const rFt=isCircle?Math.round(shape.radius/SPELL_UPF*10)/10:undefined;
 const lightRadiusFt=def.brightFt||def.dimFt?(def.brightFt||0)+(def.dimFt||0):0;
 const lightCol=def.visual==='daylight'?[1.0,.97,.88]:def.visual==='flamingSphere'||def.visual==='continualFlame'?[1.0,.64,.24]:def.visual==='moonbeam'?[.76,.86,1.0]:(SPELL_LIGHT_COLORS[colorName]||SPELL_LIGHT_COLORS.warm);
 const lightSpec=lightRadiusFt>0?{
  position:[origin[0],origin[1]],
  height:def.visual==='daylight'?130:78,
  radius:lightRadiusFt*SPELL_UPF,
  colour:lightCol,
  strength:def.lightStrength??1.4
 }:null;
 const spec={
  id,floor,label:opts.label||def.name,persistent:true,expiresAt:null,
  shape,
  blocks:{...(def.blocks||{})},
  fill:def.fill??null,
  attenuation:def.attenuation??1,
  light:lightSpec,
  spellId:def.id,
  visual:def.visual||null,
  variant:variant||undefined,
  colorName:colorName||undefined,
  castLevel,
  covered:!!opts.covered,
  camouflaged:opts.camouflaged!==undefined?!!opts.camouflaged:!!def.allowCamouflage,
  suppressLights:!!def.suppressLights,
  difficultTerrain:!!def.difficultTerrain,
  flammable:!!def.flammable,
  nonflammable:!!def.nonflammable,
  sunlight:!!def.sunlight,
  dispersedByWind:!!def.dispersedByWind,
  immuneToLightDispel:!!def.immuneToLightDispel,
  angle,
  segments:def.shape==='wall'&&variant!=='sphere'&&variant!=='hemisphere'&&variant!=='ring'?Math.max(def.minSegments||1,Math.min(def.maxSegments||10,Math.round(Number(opts.segments??def.segments??4)))):undefined,
  radiusFt:rFt,
  brightFt:def.brightFt,
  dimFt:def.dimFt,
  sizeFt:(def.shape==='square'||def.shape==='cube')?spellEffectiveSizeFt(def,opts):undefined,
  lengthFt:def.shape==='line'||def.shape==='cone'?def.lengthFt:undefined,
  widthFt:def.shape==='line'?def.widthFt:undefined,
  cells
 };
 const undoLabel=moveId?`Move ${def.name}`:`Place ${def.name}`;
 let placedEntry=null,dispelled=[];
 const runPlace=()=>{
  const entry=spellEntry(spec);
  spellCommit(id,entry,'place');
  placedEntry=entry;
  dispelled=resolveLightDarknessInteractions(def,entry,{existing:!!moveId});
 };
 if(typeof BWB_UNDO==='object'&&typeof BWB_UNDO.group==='function')BWB_UNDO.group(undoLabel,runPlace);
 else runPlace();
 /* flames the spell puts out stay out: undoing or removing the spell never relights them, so dousing records no undo */
 const runDouse=()=>{
  const entry=placedEntry;
  if(def.env&&typeof ENV==='object')ENV.applySpell({id,floor,label:def.name,shape,interaction:'extinguish',env:def.env});
  const sc=SCENES.find(s=>s.id===floor);
  if(sc){
   for(const r of sc.rooms){
    inRoom(r,()=>{
     const list=typeof r.dmObjects==='function'?r.dmObjects():(Array.isArray(r.dmObjects)?r.dmObjects:[]);
     const hits=typeof r.hits==='function'?r.hits():[];
     for(const obj of list){
      const h=hits.find(x=>x.id===obj.id);
      const ox=typeof obj.x==='number'?obj.x:h?.x, oy=typeof obj.y==='number'?obj.y:h?.y;
      if(typeof ox!=='number'||typeof oy!=='number'||!spellContains(entry,ox,oy))continue;
      const acts=typeof dmObjectActions==='function'?dmObjectActions(r,obj):(obj.actions||[]);
      const ext=acts.find(a=>/^extinguish$/i.test(String(a.label||'')));
      if(ext){
       try{
        if(typeof ext.run==='function')ext.run();
        else if(ext.cmd)command(String(ext.cmd).includes('>')?ext.cmd:`${r.id}>${ext.cmd}`);
        burst(ox,oy,'#cbd5e1',18,{speed:55});
       }catch{}
      }
     }
    });
   }
  }
 };
 if(def.dousesFlames&&placedEntry){if(typeof BWB_UNDO?.untracked==='function')BWB_UNDO.untracked(runDouse);else runDouse()}
 if(typeof dmLog==='function'&&room)dmLog(`${moveId?'Moved':'Placed'} <b>${def.name}</b>`+(dispelled.length?` · dispelled ${dispelled.join(', ')}`:''));
 if(typeof drawDM==='function')drawDM();
 return {id,spell:placedEntry&&SPELL_EFFECTS.has(id)?spellSnapshot(placedEntry):null,cells,dispelled};
}

/* ---- DM Targeting controller ---- */
function spellTargetIsDirectional(def,cfg){
 if(!def)return false;
 const variant=cfg?.variant||def.defaultVariant||null;
 if(variant==='sphere'||variant==='hemisphere'||variant==='ring')return false;
 return def.targeting==='line'||def.targeting==='wall'||def.targeting==='cone';
}
function spellUpdateTargetPreview(x,y){
 if(!spellTarget||!scene)return;
 const def=spellDef(spellTarget.spellId);if(!def)return;
 const snap=spellTarget.cfg.snap!==false;
 const [px,py]=spellSnapPoint(x,y,def,snap);
 spellTarget.point=[px,py];
 const dir=spellTargetIsDirectional(def,spellTarget.cfg);
 let origin=[px,py],angle=spellTarget.angle;
 if(dir&&spellTarget.anchor){
  origin=spellTarget.anchor;
  const dx=px-origin[0],dy=py-origin[1];
  if(Math.hypot(dx,dy)>4)angle=spellSnapAngle(Math.atan2(dy,dx),snap);
  spellTarget.angle=angle;
 }
 const centered=!!spellTarget.moveId&&!dir;
 const shape=spellBuildShape(def,origin,{...spellTarget.cfg,angle,centered});
 const cells=spellAffectedSquares(def,origin,shape,spellTarget.cfg);
 spellTarget.shape=shape;spellTarget.cells=cells;
 const variant=spellTarget.cfg.variant||def.defaultVariant||null;
 spellPreview={
  floor:scene.id,
  points:structuredClone(spellPolygon(shape)),
  cells,origin,angle,anchored:!!spellTarget.anchor,
  isWall:def.shape==='wall'&&variant!=='sphere'&&variant!=='hemisphere'&&variant!=='ring',
  segments:spellTarget.cfg.segments??def.segments??4,
  isLight:def.visual==='light'||def.visual==='daylight'||def.visual==='continualFlame',
  isFire:def.visual==='fireball'||def.visual==='wallOfFire'||def.visual==='flamingSphere',
  label:def.name
 };
 paintOverview();requestFrame();
}
function spellCommitTargetClick(x,y){
 if(!spellTarget||!scene)return false;
 const def=spellDef(spellTarget.spellId);if(!def)return false;
 const snap=spellTarget.cfg.snap!==false;
 const [px,py]=spellSnapPoint(x,y,def,snap);
 const dir=spellTargetIsDirectional(def,spellTarget.cfg);
 if(dir&&!spellTarget.anchor){
  spellTarget.anchor=[px,py];
  spellUpdateTargetPreview(px+Math.cos(spellTarget.angle)*120,py+Math.sin(spellTarget.angle)*120);
  if(typeof drawDM==='function')drawDM();
  return true;
 }
 const origin=dir&&spellTarget.anchor?spellTarget.anchor:[px,py];
 let angle=spellTarget.angle;
 if(dir&&spellTarget.anchor){
  const dx=px-origin[0],dy=py-origin[1];
  if(Math.hypot(dx,dy)>4)angle=spellSnapAngle(Math.atan2(dy,dx),snap);
 }
 const {spellId,moveId,cfg}=spellTarget;
 spellCancelTargeting();
 castCanonicalSpell(spellId,{floor:scene.id,origin,angle},{...cfg,moveId});
 return true;
}
function spellRotateTarget(deltaRad){
 if(!spellTarget)return;
 spellTarget.angle=(spellTarget.angle+deltaRad+TAU)%TAU;
 if(spellTarget.point)spellUpdateTargetPreview(spellTarget.point[0],spellTarget.point[1]);
 if(typeof drawDM==='function')drawDM();
}
function spellStartTargeting(cfg){
 if(!ready||!scene)return false;
 const def=spellDef(cfg?.spellId);if(!def)return false;
 spellTarget={
  spellId:def.id,floor:scene.id,moveId:cfg.moveId||null,
  cfg:{snap:true,...cfg},anchor:null,point:null,
  angle:Number.isFinite(cfg.angle)?cfg.angle:0,shape:null,cells:[]
 };
 spellTargetFloor=scene.id;
 if(DM&&!DM.closed)OV=true;
 spellPreview=null;
 OVT=-1;if(typeof drawDM==='function')drawDM();requestFrame();
 return true;
}
function spellCancelTargeting(){
 if(!spellTarget&&!spellPreview&&!spellTargetFloor)return false;
 spellTarget=null;spellPreview=null;spellTargetFloor=null;
 if(typeof ovOn==='function'&&!ovOn())OV=false;
 paintOverview();if(typeof drawDM==='function')drawDM();requestFrame();
 return true;
}

const BWB_SPELLS=window.BWB_SPELLS=Object.freeze({
 catalog:spellCatalogList,
 get:spellDef,
 register(def){
  if(!def||typeof def.id!=='string'||!def.id.trim()||!def.name)throw Error('Spell definition requires id and name');
  if(canonicalSpellId(def.id))throw Error('Cannot replace canonical runtime spell: '+def.id);
  SPELL_CATALOG.set(def.id,structuredClone(def));
  if(typeof drawDM==='function')drawDM();
  return structuredClone(def);
 },
 buildShape:spellBuildShape,
 affectedSquares:spellAffectedSquares,
 cast:castCanonicalSpell,
 startTargeting:spellStartTargeting,
 cancelTargeting:spellCancelTargeting,
 targetingState:()=>spellTarget?{spellId:spellTarget.spellId,moveId:spellTarget.moveId,anchored:!!spellTarget.anchor,angle:spellTarget.angle,cells:spellTarget.cells.slice(),cfg:{...spellTarget.cfg}}:null,
 rotateTarget:spellRotateTarget,
 updateTargetPreview:spellUpdateTargetPreview,
 commitTargetClick:spellCommitTargetClick,
 place(spec){
  if(!ready)throw Error('Open the map before placing spell effects');
  const e=spellEntry(spec);
  if(e.record.expiresAt!==null&&e.record.expiresAt<=Date.now())throw Error('Spell effect is already expired');
  return spellCommit(e.record.id,e,'place');
 },
 remove(id){return spellCommit(id,null,'remove')},
 undo(){
  if(typeof BWB_UNDO==='object'&&typeof BWB_UNDO.undoLast==='function'){
   const r=BWB_UNDO.undoLast('spell');
   if(r)return r.result;
  }
  while(spellHistory.length){
   const {id,before,after}=spellHistory.pop();
   if(SPELL_EFFECTS.get(id)!==(after??undefined))continue;
   if(before?.record.expiresAt!=null&&before.record.expiresAt<=Date.now())continue;
   return spellCommit(id,before,'undo');
  }
  return null;
 },
 list(floor){return orderedSpells().filter(e=>floor===undefined||e.record.floor===floor).map(spellSnapshot)},
 at(floor,x,y){return orderedSpells().filter(e=>e.record.floor===floor&&spellContains(e,x,y)).map(spellSnapshot)},
 blocksMovement(floor,a,b){
  return [...SPELL_EFFECTS.values()].some(e=>e.record.floor===floor&&e.record.blocks.movement&&!e.record.covered&&
   (spellContains(e,...a)||spellContains(e,...b)||e.segments.some(s=>spellSegmentIntersects(a,b,s))));
 },
 subscribe(listener){
  if(typeof listener!=='function')throw Error('Spell listener must be a function');
  spellListeners.add(listener);return ()=>spellListeners.delete(listener);
 },
 targeting(enabled){
  if(enabled){
   if(!scene||!DM||DM.closed)return false;
   spellTargetFloor=scene.id;OV=true;
  }else{
   spellTarget=null;spellTargetFloor=null;spellPreview=null;if(!ovOn())OV=false;
  }
  OVT=-1;drawDM();requestFrame();return true;
 },
 preview(spec){
  if(!spec){spellPreview=null}
  else{
   if(!scene||spec.floor!==scene.id)throw Error('Spell preview must be on the displayed floor');
   spellPreview={floor:spec.floor,points:structuredClone(spellPolygon(spec.shape))};
  }
  paintOverview();requestFrame();
 },
 overviewPoint(clientX,clientY){
  const canvas=DM&&!DM.closed&&DM.document.getElementById('ovc');
  if(!canvas||!OV)return null;
  const box=canvas.getBoundingClientRect();
  if(!box.width||!box.height)return null;
  const[x,y]=overviewPoint({clientX,clientY},canvas);
  return x>=0&&y>=0&&x<=FW&&y<=FH?{floor:scene.id,x,y}:null;
 }
});

/* ---- Darkness light suppression & spell lights ---- */
function applySpellLightSuppression(){
 const darks=activeSpells.filter(e=>e.record.suppressLights&&!e.record.covered);
 if(!darks.length||!LRa.length)return;
 for(let i=LRa.length-1;i>=0;i--){
  const lx=LPa[i*3],ly=LPa[i*3+1];
  if(darks.some(d=>spellContains(d,lx,ly))){
   LPa.splice(i*3,3);LCa.splice(i*3,3);LRa.splice(i,1);steadySlots.splice(i,1);
  }
 }
}
function spellLights(){
 for(const e of activeSpells){
  const l=e.record.light;
  if(l&&!e.record.covered&&(TILES.on||LRa.length<NL))light(...l.position,l.height,l.radius,l.colour,l.strength,true);
 }
 const t=performance.now()/1000;
 for(const b of spellBursts){
  if(b.floor!==scene?.id)continue;
  const age=t-b.start;if(age<0||age>=b.duration)continue;
  const u=age/b.duration;
  if(b.kind==='fireball'){
   const k=u<.25?u/.25:Math.pow(1-(u-.25)/.75,1.55);
   light(b.origin[0],b.origin[1],95,b.radius*2.2,[1,.56,.2],2.4*k,true);
  }else if(b.kind==='webBurn'){
   const k=Math.sin(u*Math.PI);
   light(b.origin[0],b.origin[1],60,b.radius*1.6,[1,.52,.18],1.5*k,true);
  }
 }
 applySpellLightSuppression();
}

/* ---- WebGL Layer: Wall of Stone masonry, Wall of Force / Forcecage membrane, Clouds, Wall of Fire ---- */
function ensureSpellStoneSprite(){
 if(spellStoneSprite)return spellStoneSprite;
 const L=layer(128,44);
 reseed(8421);
 fill(L,box(4,1,120,42),INK,mat(150));
 at(L,4,43,()=>wallSlab(L,120,{tone:[[116,112,106],[104,100,94],[124,119,112]]}));
 spellStoneSprite=sprite(L);
 return spellStoneSprite;
}
function drawWallOfStone(e){
 const sp=ensureSpellStoneSprite(),p=e.points;
 const dx=p[1][0]-p[0][0],dy=p[1][1]-p[0][1],len=Math.hypot(dx,dy),wid=Math.hypot(p[3][0]-p[0][0],p[3][1]-p[0][1]);
 const ang=Math.atan2(dy,dx),cx=(p[0][0]+p[2][0])/2,cy=(p[0][1]+p[2][1])/2;
 const segs=Math.max(1,Math.round(len/120)),segLen=len/segs;
 for(let i=0;i<segs;i++){
  const off=-len/2+(i+.5)*segLen;
  draw(sp,cx+Math.cos(ang)*off-segLen/2-2,cy+Math.sin(ang)*off-wid/2-2,segLen+4,wid+4,{rot:ang,glow:0});
 }
}
function drawForceBarrierGL(e){
 const sh=e.record.shape,variant=e.record.variant||'panel';
 const cols={c1:[.22,.36,.96],c2:[.58,.38,1.0],c3:[.86,.78,1.0],amt:.78};
 if((variant==='sphere'||variant==='hemisphere')&&sh.kind==='circle'){
  const [cx,cy]=sh.center,r=sh.radius;
  effect('forceBarrier',cx-r,cy-r,r*2,r*2,{...cols,k:variant==='hemisphere'?2:1});
 }else if(e.record.visual==='forcecage'){
  const [x0,y0,x1,y1]=e.bounds;
  effect('forceBarrier',x0,y0,x1-x0,y1-y0,{...cols,k:0,amt:.55});
 }else{
  const p=e.points,dx=p[1][0]-p[0][0],dy=p[1][1]-p[0][1];
  const len=Math.hypot(dx,dy),wid=Math.max(24,Math.hypot(p[3][0]-p[0][0],p[3][1]-p[0][1])*1.55);
  const ang=Math.atan2(dy,dx),cx=(p[0][0]+p[2][0])/2,cy=(p[0][1]+p[2][1])/2;
  effect('forceBarrier',cx-len/2,cy-wid/2,len,wid,{...cols,rot:ang,k:0});
 }
}
function drawCloudGL(e){
 const sh=e.record.shape,v=e.record.visual;
 const palettes={
  fogCloud:{c1:[.58,.64,.72],c2:[.82,.86,.92],c3:[.95,.97,1],k:.86},
  stinkingCloud:{c1:[.38,.44,.14],c2:[.68,.72,.22],c3:[.86,.90,.40],k:.88},
  cloudkill:{c1:[.24,.42,.14],c2:[.52,.74,.20],c3:[.78,.92,.34],k:.92},
  incendiaryCloud:{c1:[.25,.14,.12],c2:[.44,.23,.16],c3:[.96,.44,.13],k:.94},
  doomtide:{c1:[.05,.02,.11],c2:[.18,.07,.28],c3:[.52,.18,.44],k:.96}
 };
 const pal=palettes[v];if(!pal||sh.kind!=='circle')return;
 const [cx,cy]=sh.center,r=sh.radius;
 effect('spellCloud',cx-r,cy-r,r*2,r*2,{...pal,amt:1});
}
function drawWallOfFireGL(e){
 const sh=e.record.shape,cols={c1:[.78,.18,.04],c2:[1.0,.52,.08],c3:[1.0,.90,.45],amt:1};
 if(e.record.variant==='ring'&&sh.kind==='circle'){
  const [cx,cy]=sh.center,r=sh.radius;
  const segs=16,segLen=TAU*r/segs+6;
  for(let i=0;i<segs;i++){
   const a=i/segs*TAU,sx=cx+Math.cos(a)*r,sy=cy+Math.sin(a)*r;
   effect('spellCloud',sx-segLen/2,sy-16,segLen,32,{...cols,rot:a+Math.PI/2,k:2});
  }
 }else{
  const p=e.points,dx=p[1][0]-p[0][0],dy=p[1][1]-p[0][1],len=Math.hypot(dx,dy),ang=Math.atan2(dy,dx);
  const cx=(p[0][0]+p[2][0])/2,cy=(p[0][1]+p[2][1])/2;
  effect('spellCloud',cx-len/2,cy-18,len,36,{...cols,rot:ang,k:2});
 }
}
/* ---- Cached Hand-Painted Lit Spell Sprites (built once via BWB layer()+sprite(), lit dynamically in WebGL) ---- */
/* painted once per kind during play; the shared random seed is restored so later artwork keeps its sequence */
function ensureSpellArt(kind){
 if(SPELL_ART_CACHE.has(kind))return SPELL_ART_CACHE.get(kind);
 const seed0=seed;try{return paintSpellArt(kind)}finally{seed=seed0}
}
function paintSpellArt(kind){
 let sp=null;
 if(kind==='grease'){
  // Hand-painted glossy dark-amber tar/oil puddle with mirror-wet specular material (mat 146, 248)
  const L=layer(240,240);reseed(9101);
  at(L,120,120,()=>{
   const pts=[];
   for(let i=0;i<22;i++){
    const a=i/22*TAU,rad=84+Math.sin(a*3+.7)*14+Math.cos(a*5-1.2)*10+rr(-5,5);
    pts.push([Math.cos(a)*rad,Math.sin(a)*rad]);
   }
   const p=smooth(pts);
   dropShadow(L,p,8);
   const g=L.a.createRadialGradient(-18,-18,8,0,0,104);
   g.addColorStop(0,'#241a0ee0');g.addColorStop(.52,'#342412d8');g.addColorStop(.86,'#1e150cc2');g.addColorStop(1,'#140e0880');
   fill(L,p,g,mat(146,248));
   clipTo(L,p,()=>{
    for(const [col,ox,oy,rx,ry,rot] of [
     ['rgba(58,136,134,0.28)',-26,-18,38,16,.38],
     ['rgba(116,66,148,0.24)',24,-10,34,14,-.44],
     ['rgba(176,136,58,0.28)',-8,28,42,16,.2],
     ['rgba(68,142,92,0.22)',26,22,28,12,-.3]
    ]){
     L.a.save();L.a.translate(ox,oy);L.a.rotate(rot);L.a.fillStyle=col;
     L.a.beginPath();L.a.ellipse(0,0,rx,ry,0,0,TAU);L.a.fill();L.a.restore();
    }
    for(const [ox,oy,rx,ry,rot] of [[-32,-30,22,7,.5],[24,-34,16,6,-.3],[-22,34,24,7,.22],[34,14,15,5,-.65]]){
     L.a.save();L.a.translate(ox,oy);L.a.rotate(rot);L.a.strokeStyle='rgba(255,244,212,0.44)';L.a.lineWidth=2.6;L.a.lineCap='round';
     L.a.beginPath();L.a.ellipse(0,0,rx,ry,0,.1,Math.PI*.9);L.a.stroke();L.a.restore();
    }
   });
   ink(L,p,2.2,'#0c0804b0',mat(150,235));
   for(let i=0;i<7;i++){
    const a=i/7*TAU+.4,d=96+rr(4,14),dr=rr(4,9);
    fill(L,circle(Math.cos(a)*d,Math.sin(a)*d,dr),'#24190dd4',mat(144,245));
    ink(L,circle(Math.cos(a)*d,Math.sin(a)*d,dr),1.4,'#0e0a0590');
   }
  });
  sp=sprite(L);
 }else if(kind==='entangle'){
  // Hand-painted gnarled woody roots, thorny briar vines & layered foliage clusters (lit dynamically!)
  const L=layer(320,320);reseed(9202);
  at(L,160,160,()=>{
   const mg=L.a.createRadialGradient(0,0,12,0,0,148);
   mg.addColorStop(0,'rgba(22,42,18,0.52)');mg.addColorStop(.68,'rgba(28,50,22,0.34)');mg.addColorStop(1,'rgba(20,36,16,0)');
   fill(L,circle(0,0,148),mg,mat(132,12));
   for(let i=0;i<16;i++){
    const a=i/16*TAU+rr(-.12,.12),r0=rr(8,28),r1=rr(112,148);
    const sx=Math.cos(a)*r0,sy=Math.sin(a)*r0;
    const c1x=Math.cos(a+.48)*r1*.44,c1y=Math.sin(a+.48)*r1*.44;
    const c2x=Math.cos(a-.42)*r1*.78,c2y=Math.sin(a-.42)*r1*.78;
    const ex=Math.cos(a+.15)*r1,ey=Math.sin(a+.15)*r1;
    const vp=new Path2D();vp.moveTo(sx,sy);vp.bezierCurveTo(c1x,c1y,c2x,c2y,ex,ey);
    const w=i%3===0?6.5:4.6;
    L.a.save();L.a.translate(3,4);ink(L,vp,w+2.5,'#09140888',mat(120));L.a.restore();
    ink(L,vp,w+2.2,'#142410',mat(176,18));
    ink(L,vp,w,i%2?'#446834':'#56783c',mat(186,24));
    ink(L,vp,w*.34,'#8ab458a8',mat(196,30));
    for(const u of [.28,.54,.78]){
     const t1=1-u;
     const lx=t1*t1*t1*sx+3*t1*t1*u*c1x+3*t1*u*u*c2x+u*u*u*ex;
     const ly=t1*t1*t1*sy+3*t1*t1*u*c1y+3*t1*u*u*c2y+u*u*u*ey;
     for(const side of [-1,1]){
      const la=a+side*rr(.65,1.25),lw=rr(9,14),lh=rr(4,6);
      at(L,lx+Math.cos(la)*7,ly+Math.sin(la)*7,()=>{
       const lp=smooth([[-lw*.5,0],[0,-lh],[lw*.6,0],[0,lh]]);
       dropShadow(L,lp,4);
       fill(L,lp,side>0?'#3b7834':'#52923e',mat(192,28));
       ink(L,lp,1.4,'#142810');
       ink(L,line([-lw*.3,0],[lw*.35,0]),1,'#96c86490',mat(198));
      },la);
     }
    }
   }
  });
  sp=sprite(L);
 }else if(kind==='tentaclesBase'){
  // Hand-painted dark eldritch rift & glistening coiled base for Evard's Black Tentacles
  const L=layer(320,320);reseed(9303);
  at(L,160,160,()=>{
   const g=L.a.createRadialGradient(0,0,10,0,0,142);
   g.addColorStop(0,'rgba(8,4,16,0.92)');g.addColorStop(.45,'rgba(18,10,34,0.72)');g.addColorStop(.82,'rgba(24,14,42,0.28)');g.addColorStop(1,'rgba(14,8,24,0)');
   fill(L,circle(0,0,142),g,mat(104,60));
   for(let i=0;i<10;i++){
    const a=i/10*TAU+rr(-.18,.18),pts=[[Math.cos(a)*24,Math.sin(a)*24]];
    let px=pts[0][0],py=pts[0][1],ang=a;
    for(let k=0;k<5;k++){ang+=rr(-.38,.38);px+=Math.cos(ang)*rr(18,26);py+=Math.sin(ang)*rr(18,26);pts.push([px,py])}
    ink(L,line(...pts),3.2,'#08040ee0',mat(96));
    ink(L,line(...pts),1.2,'#5e3a8880',mat(140,80));
   }
  });
  sp=sprite(L);
 }
 if(sp)SPELL_ART_CACHE.set(kind,sp);
 return sp;
}
function drawSpellLitSprite(e,kind){
 const sp=ensureSpellArt(kind);if(!sp)return;
 const [x0,y0,x1,y1]=e.bounds;
 draw(sp,x0,y0,x1-x0,y1-y0,{glow:0});
}
function drawSleetStormGL(e){
 const sh=e.record.shape;if(sh.kind!=='circle')return;
 const [cx,cy]=sh.center,r=sh.radius;
 effect('sleetStorm',cx-r,cy-r,r*2,r*2,{c1:[.54,.72,.88],c2:[.82,.92,1],c3:[.96,.99,1],amt:1,k:1});
}
function drawVoidStormGL(e){
 const sh=e.record.shape;if(sh.kind!=='circle')return;
 const [cx,cy]=sh.center,r=sh.radius,isDoom=e.record.visual==='doomtide';
 if(isDoom)effect('voidStorm',cx-r,cy-r,r*2,r*2,{c1:[.05,.02,.10],c2:[.22,.06,.30],c3:[.72,.20,.48],amt:1,k:1});
 else effect('voidStorm',cx-r,cy-r,r*2,r*2,{c1:[.02,.01,.05],c2:[.28,.10,.46],c3:[.42,.82,1.0],amt:1,k:0});
}
function drawSpiritAuraGL(e){
 const sh=e.record.shape;if(sh.kind!=='circle')return;
 const [cx,cy]=sh.center,r=sh.radius,v=e.record.variant||'angelic';
 const pal=v==='fiendish'
  ?{c1:[.65,.12,.14],c2:[.96,.30,.22],c3:[1.0,.82,.65],k:0}
  :v==='fey'
  ?{c1:[.12,.58,.46],c2:[.32,.88,.68],c3:[.86,1.0,.94],k:1}
  :{c1:[.72,.54,.14],c2:[.98,.82,.34],c3:[1.0,.98,.84],k:1};
 effect('spiritAura',cx-r,cy-r,r*2,r*2,{...pal,amt:1});
}
function drawMoonbeamGL(e){
 const pos=e.record.light?.position||[(e.bounds[0]+e.bounds[2])/2,(e.bounds[1]+e.bounds[3])/2];
 const r=96;
 effect('moonbeam',pos[0]-r,pos[1]-r,r*2,r*2,{c1:[.38,.58,.92],c2:[.76,.88,1.0],c3:[.98,.99,1.0],amt:1,k:1});
}
function drawSpells(entireMap=false){
 if(!activeSpells.length)return;
 const inView=e=>{const [x,y,r,b]=e.bounds;return entireMap||r>=VIEWR[0]&&b>=VIEWR[1]&&x<=VIEWR[2]&&y<=VIEWR[3]};
 // First pass: lit material sprites (Wall of Stone, Grease, Entangle, Tentacles Rift) while P1 lighting shader is active!
 for(const e of activeSpells){
  if(!inView(e)||e.record.covered)continue;
  const v=e.record.visual;
  if(v==='wallOfStone')drawWallOfStone(e);
  else if(v==='grease')drawSpellLitSprite(e,'grease');
  else if(v==='entangle')drawSpellLitSprite(e,'entangle');
  else if(v==='blackTentacles')drawSpellLitSprite(e,'tentaclesBase');
 }
 // Second pass: localized GPU effect shaders (Wall of Force, Clouds, Sleet Storm, Void Storms, Spirit Aura, Moonbeam, Wall of Fire)
 for(const e of activeSpells){
  if(!inView(e)||e.record.covered)continue;
  const v=e.record.visual;
  if(v==='wallOfForce'||v==='forcecage')drawForceBarrierGL(e);
  else if(v==='fogCloud'||v==='stinkingCloud'||v==='cloudkill'||v==='incendiaryCloud')drawCloudGL(e);
  else if(v==='sleetStorm')drawSleetStormGL(e);
  else if(v==='hungerOfHadar'||v==='doomtide')drawVoidStormGL(e);
  else if(v==='spiritGuardians')drawSpiritAuraGL(e);
  else if(v==='moonbeam')drawMoonbeamGL(e);
  else if(v==='wallOfFire')drawWallOfFireGL(e);
 }
 const visible=activeSpells.filter(e=>!e.record.covered&&e.record.visual!=='hungerOfHadar'&&e.record.visual!=='doomtide'&&(e.record.fill?.[3]||e.record.attenuation<1)&&inView(e));
 if(!visible.length)return;
 if(!spellProgram){
  spellProgram=prog(progStart(
   'precision highp float;varying vec2 w;uniform vec2 size;uniform vec4 tint;void main(){if(any(lessThan(w,vec2(0.)))||any(greaterThan(w,size)))discard;gl_FragColor=tint;}',
   'attribute vec2 p;varying vec2 w;uniform vec4 cam;void main(){w=p;vec2 xy=(p-cam.xy)*cam.zw;gl_Position=vec4(xy.x-1.,1.-xy.y,0.,1.);}'));
  spellBuffer=gl.createBuffer();
 }
 const {p,u}=spellProgram;
 gl.useProgram(p);gl.uniform4f(u.cam,...CAM);gl.uniform2f(u.size,FW,FH);
 gl.bindBuffer(gl.ARRAY_BUFFER,spellBuffer);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 for(const e of visible){
  const {attenuation,fill}=e.record;
  gl.bufferData(gl.ARRAY_BUFFER,e.vertices,gl.STREAM_DRAW);
  if(attenuation<1){gl.uniform4f(u.tint,0,0,0,1-attenuation);gl.drawArrays(gl.TRIANGLE_FAN,0,e.points.length)}
  if(fill?.[3]){const [r,g,b,a]=fill;gl.uniform4f(u.tint,r*a,g*a,b*a,a);gl.drawArrays(gl.TRIANGLE_FAN,0,e.points.length)}
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,QB);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
}

/* ---- 2D FX Layer: Distinct visual treatments for every approved spell ---- */
function spellPath(ctx,points){
 ctx.beginPath();
 for(let i=0;i<points.length;i++)i?ctx.lineTo(points[i][0],points[i][1]):ctx.moveTo(points[i][0],points[i][1]);
 ctx.closePath();
}
function spellFxNeeded(){
 return activeSpells.some(e=>!!e.record.visual||e.record.suppressLights)||
  spellBursts.some(b=>b.floor===scene?.id)||
  (!!spellTarget&&!!spellPreview);
}
function drawWebOverlay(ctx,e){
 const p=e.points,[x0,y0,x1,y1]=e.bounds,cx=(x0+x1)/2,cy=(y0+y1)/2,rad=Math.hypot(x1-x0,y1-y0)/2;
 ctx.save();spellPath(ctx,p);ctx.clip();
 const g=ctx.createRadialGradient(cx,cy,rad*.05,cx,cy,rad*.95);
 g.addColorStop(0,'rgba(236,242,248,0.16)');g.addColorStop(.65,'rgba(222,230,240,0.08)');g.addColorStop(1,'rgba(215,224,236,0.02)');
 ctx.fillStyle=g;ctx.fillRect(x0,y0,x1-x0,y1-y0);
 ctx.strokeStyle='rgba(238,242,248,0.54)';ctx.lineWidth=1.5;
 const spokes=14;
 for(let i=0;i<spokes;i++){
  const a=i/spokes*TAU+(i%3)*.08;
  ctx.beginPath();ctx.moveTo(cx,cy);
  ctx.quadraticCurveTo(cx+Math.cos(a+.14)*rad*.52,cy+Math.sin(a+.14)*rad*.52,cx+Math.cos(a)*rad*1.12,cy+Math.sin(a)*rad*1.12);
  ctx.stroke();
 }
 for(let r=rad*.16;r<rad*.96;r+=rad*.15){
  ctx.strokeStyle=r<rad*.55?'rgba(246,248,252,0.48)':'rgba(226,232,242,0.34)';ctx.lineWidth=1.15;ctx.beginPath();
  for(let i=0;i<=spokes;i++){
   const a=i/spokes*TAU,a2=(i+1)/spokes*TAU;
   const xA=cx+Math.cos(a)*r,yA=cy+Math.sin(a)*r,xM=cx+Math.cos((a+a2)/2)*r*.84,yM=cy+Math.sin((a+a2)/2)*r*.84;
   i===0?ctx.moveTo(xA,yA):ctx.quadraticCurveTo(xM,yM,xA,yA);
  }
  ctx.stroke();
 }
 ctx.restore();
}
function drawSpikeGrowthOverlay(ctx,e){
 const sh=e.record.shape;if(sh.kind!=='circle')return;
 const [cx,cy]=sh.center,r=sh.radius;
 if(e.record.camouflaged){
  ctx.save();ctx.strokeStyle='rgba(163,230,53,0.55)';ctx.lineWidth=2;ctx.setLineDash([7,5]);
  ctx.beginPath();ctx.arc(cx,cy,r,0,TAU);ctx.stroke();ctx.restore();
  return;
 }
 ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,TAU);ctx.clip();
 ctx.fillStyle='rgba(58,46,24,0.16)';ctx.fillRect(cx-r,cy-r,r*2,r*2);
 for(let i=0;i<44;i++){
  const a=i*2.399,d=Math.sqrt((i+.5)/44)*(r-14),x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d;
  ctx.strokeStyle=i%2?'rgba(104,82,46,0.78)':'rgba(74,108,44,0.72)';ctx.lineWidth=2.2;
  ctx.beginPath();ctx.moveTo(x-7,y+5);ctx.lineTo(x,y-8);ctx.lineTo(x+7,y+5);ctx.stroke();
 }
 ctx.restore();
}
function drawBlackTentaclesOverlay(ctx,e,t){
 // Smoothly shaded, glistening volumetric obsidian-violet tentacles writhing from the lit abyssal rift
 const p=e.points,[x0,y0,x1,y1]=e.bounds,cx=(x0+x1)/2,cy=(y0+y1)/2,rad=Math.hypot(x1-x0,y1-y0)*.50;
 ctx.save();spellPath(ctx,p);ctx.clip();
 ctx.lineCap='round';ctx.lineJoin='round';
 for(let i=0;i<12;i++){
  const a=i/12*TAU+(i%3)*.11,baseR=10+(i%3)*14,len=rad*(.64+(i%4)*.10);
  const bx=cx+Math.cos(a)*baseR,by=cy+Math.sin(a)*baseR;
  const pts=[];
  for(let s=0;s<=8;s++){
   const u=s/8,sw=Math.sin(t*2.1+i*1.5-u*3.8)*(7+u*22);
   const nx=-Math.sin(a),ny=Math.cos(a);
   pts.push([bx+Math.cos(a)*len*u+nx*sw,by+Math.sin(a)*len*u+ny*sw]);
  }
  ctx.save();ctx.translate(4,6);
  for(let s=0;s<8;s++){
   const w=13*(1-(s/8)*.82);
   ctx.strokeStyle='rgba(4,2,10,0.52)';ctx.lineWidth=w+4;
   ctx.beginPath();ctx.moveTo(...pts[s]);ctx.lineTo(...pts[s+1]);ctx.stroke();
  }
  ctx.restore();
  for(let s=0;s<8;s++){
   const u=s/8,w=12.5*(1-u*.82);
   ctx.strokeStyle='#0d0814';ctx.lineWidth=w+2.4;
   ctx.beginPath();ctx.moveTo(...pts[s]);ctx.lineTo(...pts[s+1]);ctx.stroke();
   ctx.strokeStyle='#241638';ctx.lineWidth=w;
   ctx.beginPath();ctx.moveTo(...pts[s]);ctx.lineTo(...pts[s+1]);ctx.stroke();
   ctx.strokeStyle='rgba(154,122,204,0.42)';ctx.lineWidth=Math.max(1,w*.22);
   ctx.beginPath();ctx.moveTo(pts[s][0]-1.2,pts[s][1]-1.2);ctx.lineTo(pts[s+1][0]-1.2,pts[s+1][1]-1.2);ctx.stroke();
  }
 }
 ctx.restore();
}
function drawWallOfIceOverlay(ctx,e){
 const sh=e.record.shape;
 ctx.save();
 if(sh.kind==='circle'){
  const [cx,cy]=sh.center,r=sh.radius;
  const g=ctx.createRadialGradient(cx-r*.2,cy-r*.2,r*.1,cx,cy,r);
  g.addColorStop(0,'rgba(196,234,255,0.22)');g.addColorStop(.78,'rgba(148,212,248,0.48)');g.addColorStop(1,'rgba(224,246,255,0.82)');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,r,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(232,248,255,0.88)';ctx.lineWidth=3.5;ctx.stroke();
 }else{
  spellPath(ctx,e.points);
  ctx.fillStyle='rgba(176,226,252,0.72)';ctx.fill();
  ctx.strokeStyle='rgba(236,249,255,0.92)';ctx.lineWidth=2.8;ctx.stroke();
  ctx.clip();
  const [x0,y0,x1,y1]=e.bounds;
  ctx.strokeStyle='rgba(255,255,255,0.48)';ctx.lineWidth=1.4;
  for(let x=x0;x<x1;x+=28){ctx.beginPath();ctx.moveTo(x,y0);ctx.lineTo(x+18,y1);ctx.stroke()}
 }
 ctx.restore();
}
function drawWallOfThornsOverlay(ctx,e){
 const sh=e.record.shape;
 ctx.save();
 if(sh.kind==='circle'){
  const [cx,cy]=sh.center,r=sh.radius;
  ctx.strokeStyle='rgba(36,68,30,0.86)';ctx.lineWidth=38;ctx.beginPath();ctx.arc(cx,cy,r,0,TAU);ctx.stroke();
  ctx.strokeStyle='rgba(74,116,46,0.68)';ctx.lineWidth=14;ctx.setLineDash([12,8]);ctx.stroke();
 }else{
  spellPath(ctx,e.points);ctx.fillStyle='rgba(34,62,28,0.84)';ctx.fill();
  ctx.strokeStyle='rgba(22,36,18,0.92)';ctx.lineWidth=2.5;ctx.stroke();
  ctx.clip();
  const [x0,y0,x1,y1]=e.bounds;
  for(let i=0;i<26;i++){
   const sx=x0+(x1-x0)*(i/26),sy=y0+(y1-y0)*((i*37%100)/100);
   ctx.strokeStyle=i%2?'rgba(92,134,54,0.72)':'rgba(98,74,42,0.68)';ctx.lineWidth=2.2;
   ctx.beginPath();ctx.moveTo(sx-14,sy-10);ctx.lineTo(sx+16,sy+12);ctx.stroke();
  }
 }
 ctx.restore();
}
function drawWindOverlay(ctx,e,t){
 const p=e.points,dx=p[1][0]-p[0][0],dy=p[1][1]-p[0][1],len=Math.hypot(dx,dy),wid=Math.hypot(p[3][0]-p[0][0],p[3][1]-p[0][1]);
 const ang=Math.atan2(dy,dx),cx=(p[0][0]+p[2][0])/2,cy=(p[0][1]+p[2][1])/2;
 ctx.save();ctx.translate(cx,cy);ctx.rotate(ang);
 ctx.fillStyle='rgba(186,230,253,0.10)';ctx.fillRect(-len/2,-wid/2,len,wid);
 const lanes=Math.max(3,Math.round(wid/20));
 for(let i=0;i<lanes;i++){
  const y=-wid/2+(i+.5)*wid/lanes;
  const phase=((t*180+i*47)%len)-len/2;
  ctx.strokeStyle='rgba(224,242,254,0.52)';ctx.lineWidth=1.8;
  ctx.beginPath();
  for(let s=0;s<90;s+=10){
   const x=-len/2+((phase+len/2+s)%len);
   const wy=y+Math.sin((x+t*140)*.04)*4;
   s===0?ctx.moveTo(x,wy):ctx.lineTo(x,wy);
  }
  ctx.stroke();
 }
 ctx.restore();
}
function drawDancingLightsOverlay(ctx,e,pos,t){
 // Soft layered volumetric glowing mist-apparition (no sharp vector cutout!)
 const [cx,cy]=pos;
 const colMap={warm:'#fde68a',cool:'#bae6fd',violet:'#d8b4fe',emerald:'#6ee7b7',crimson:'#fda4af'};
 const col=colMap[e.record.colorName]||'#fde68a';
 ctx.save();ctx.globalCompositeOperation='lighter';
 if(e.record.variant==='humanoid'){
  const bob=Math.sin(t*2.1)*3.5,sway=Math.sin(t*1.4)*2.5;
  blob(cx+sway,cy+bob,56,col,.30);
  blob(cx+sway,cy+bob+14,32,col,.28);
  blob(cx+sway-12,cy+bob+2,20,col,.24);
  blob(cx+sway+12,cy+bob+2,20,col,.24);
  blob(cx+sway,cy+bob-16,18,col,.52);
  blob(cx+sway,cy+bob-16,9,'#ffffff',.78);
  blob(cx+sway,cy+bob+2,13,'#ffffff',.48);
  for(let i=0;i<3;i++){
   const a=i/3*TAU+t*1.8;
   blob(cx+Math.cos(a)*24,cy+bob+Math.sin(a)*16,7,'#ffffff',.48);
  }
 }else{
  for(let i=0;i<4;i++){
   const a=i/4*TAU+t*.95,d=26+Math.sin(t*2+i)*4;
   const ox=cx+Math.cos(a)*d,oy=cy+Math.sin(a)*d;
   blob(ox,oy,24,col,.52);blob(ox,oy,8,'#ffffff',.85);
  }
 }
 ctx.restore();
}
function drawPreviewGeometry(ctx,pr,lwScale){
 if(Array.isArray(pr.cells)&&pr.cells.length){
  for(const [gx,gy,tier] of pr.cells){
   ctx.fillStyle=pr.isFire?'rgba(251,146,60,0.24)':pr.isLight?(tier==='dim'?'rgba(251,191,36,0.10)':'rgba(251,191,36,0.24)'):'rgba(167,139,250,0.22)';
   ctx.strokeStyle=pr.isFire?'rgba(253,186,116,0.56)':pr.isLight?(tier==='dim'?'rgba(251,191,36,0.28)':'rgba(251,191,36,0.52)'):'rgba(216,180,254,0.48)';
   ctx.lineWidth=1.2/lwScale;ctx.setLineDash([]);
   ctx.fillRect(gx+1,gy+1,SPELL_GRID-2,SPELL_GRID-2);ctx.strokeRect(gx+1,gy+1,SPELL_GRID-2,SPELL_GRID-2);
  }
 }
 spellPath(ctx,pr.points);
 if(!pr.cells?.length){ctx.fillStyle=pr.isWall?'rgba(167,139,250,0.32)':'#a26cf044';ctx.fill()}
 ctx.strokeStyle=pr.isFire?'#fed7aa':pr.isLight?'#fde68a':'#edd4ff';
 ctx.lineWidth=2.2/lwScale;ctx.setLineDash([6/lwScale,4/lwScale]);ctx.stroke();
 if(pr.isWall&&pr.points.length===4&&pr.segments>1){
  ctx.setLineDash([]);ctx.strokeStyle='#fbbf24cc';ctx.lineWidth=1.6/lwScale;
  const [p0,p1,p2,p3]=pr.points;
  for(let i=1;i<pr.segments;i++){
   const u=i/pr.segments;ctx.beginPath();
   ctx.moveTo(p0[0]+(p1[0]-p0[0])*u,p0[1]+(p1[1]-p0[1])*u);
   ctx.lineTo(p3[0]+(p2[0]-p3[0])*u,p3[1]+(p2[1]-p3[1])*u);ctx.stroke();
  }
 }
 if(pr.origin){
  const [ox,oy]=pr.origin;ctx.setLineDash([]);ctx.fillStyle='#fbbf24';
  ctx.beginPath();ctx.arc(ox,oy,4.5/lwScale,0,TAU);ctx.fill();
 }
}
function drawSpellPreview(ctx,scale,vx=0,vy=0){
 if(!spellPreview)return;
 ctx.save();ctx.setTransform(scale,0,0,scale,-vx*scale,-vy*scale);drawPreviewGeometry(ctx,spellPreview,scale);ctx.restore();
}
/* the outline while aiming on the player's screen; drawn after the DM's picture is taken, so it is never part of it */
function drawSpellAim(){
 if(!spellTarget||!spellPreview||spellPreview.floor!==scene?.id)return;
 fx.save();fx.globalCompositeOperation='source-over';fx.globalAlpha=1;drawPreviewGeometry(fx,spellPreview,1);fx.restore();
}
function drawSpellFx(t,dt){
 fx.save();fx.globalCompositeOperation='source-over';fx.globalAlpha=1;
 for(const e of activeSpells){
  const [x,y,r,b]=e.bounds;
  if(r<VIEWR[0]||b<VIEWR[1]||x>VIEWR[2]||y>VIEWR[3])continue;
  const v=e.record.visual;
  if(e.record.covered){
   fx.save();spellPath(fx,e.points);fx.strokeStyle='rgba(160,180,220,0.45)';fx.lineWidth=1.5;fx.setLineDash([5,5]);fx.stroke();fx.restore();
   continue;
  }
  if(v==='web')drawWebOverlay(fx,e);
  else if(v==='spikeGrowth')drawSpikeGrowthOverlay(fx,e);
  else if(v==='blackTentacles')drawBlackTentaclesOverlay(fx,e,t);
  else if(v==='wallOfIce')drawWallOfIceOverlay(fx,e);
  else if(v==='wallOfThorns')drawWallOfThornsOverlay(fx,e);
  else if(v==='gustOfWind'||v==='windWall')drawWindOverlay(fx,e,t);
  else if(v==='silence'&&e.record.shape.kind==='circle'){
   const [cx,cy]=e.record.shape.center,rad=e.record.shape.radius;
   fx.save();fx.strokeStyle='rgba(148,197,255,0.42)';fx.lineWidth=2.2;fx.setLineDash([10,6]);
   fx.beginPath();fx.arc(cx,cy,rad,0,TAU);fx.stroke();fx.restore();
  }else if(v==='tinyHut'&&e.record.shape.kind==='circle'){
   const [cx,cy]=e.record.shape.center,rad=e.record.shape.radius;
   fx.save();fx.fillStyle=SPELL_HUT_COLORS[e.record.colorName]||SPELL_HUT_COLORS.indigo;
   fx.beginPath();fx.arc(cx,cy,rad,0,TAU);fx.fill();
   fx.strokeStyle='rgba(196,181,253,0.58)';fx.lineWidth=2.6;fx.stroke();fx.restore();
  }else if(v==='forcecage'&&e.record.variant==='cage'){
   fx.save();spellPath(fx,e.points);fx.strokeStyle='rgba(196,181,253,0.78)';fx.lineWidth=2.6;fx.stroke();
   const [x0,y0,x1,y1]=e.bounds;fx.strokeStyle='rgba(167,139,250,0.45)';fx.lineWidth=1.4;
   for(let gx=x0+24;gx<x1;gx+=24){fx.beginPath();fx.moveTo(gx,y0);fx.lineTo(gx,y1);fx.stroke()}
   fx.restore();
  }else if(v==='light'||v==='daylight'||v==='continualFlame'||v==='moonbeam'||v==='flamingSphere'||v==='dancingLights'){
   const pos=e.record.light?.position||[(x+r)/2,(y+b)/2];
   fx.save();fx.globalCompositeOperation='lighter';
   if(v==='dancingLights'){
    drawDancingLightsOverlay(fx,e,pos,t);
   }else if(v==='flamingSphere'){
    blob(pos[0],pos[1],34+4*Math.sin(t*7),'#ff7818',.78);blob(pos[0],pos[1],18,'#fff0b0',.92);
   }else if(v==='moonbeam'){
    if(dt&&Math.random()<dt*6){const a=Math.random()*TAU,d=Math.random()*54;ambientFx=true;try{spark({x:pos[0]+Math.cos(a)*d,y:pos[1]+Math.sin(a)*d,vx:(Math.random()-.5)*8,vy:-16-Math.random()*18,d:1.3,r:1.6,c:'#e0f2fe'})}finally{ambientFx=false}}
   }else if(v==='continualFlame'){
    blob(pos[0],pos[1],28,'#ff9438',.62);blob(pos[0],pos[1],11,'#fff2c6',.9);
   }else{
    const col=v==='daylight'?'#fff9db':'#fff2c6';
    blob(pos[0],pos[1],v==='daylight'?44:24,col,.52);blob(pos[0],pos[1],10,'#ffffff',.88);
   }
   fx.restore();
  }else if(v==='wallOfForce'&&dt&&Math.random()<dt*3.2){
   const sh=e.record.shape,vr=e.record.variant||'panel';
   let mx2,my2;
   if((vr==='sphere'||vr==='hemisphere')&&sh.kind==='circle'){const a=Math.random()*TAU;mx2=sh.center[0]+Math.cos(a)*sh.radius;my2=sh.center[1]+Math.sin(a)*sh.radius}
   else{const p=e.points,u=Math.random();mx2=p[0][0]+(p[1][0]-p[0][0])*u;my2=p[0][1]+(p[1][1]-p[0][1])*u}
   ambientFx=true;try{spark({x:mx2,y:my2,vx:(Math.random()-.5)*14,vy:(Math.random()-.5)*14,d:1.2,r:1.2,c:'#c4b5fd'})}finally{ambientFx=false}
  }
 }
 fx.restore();
 if(spellBursts.length){
  fx.save();fx.globalCompositeOperation='lighter';
  for(const b of spellBursts){
   if(b.floor!==scene?.id)continue;
   const age=t-b.start;if(age<0||age>=b.duration)continue;
   const u=age/b.duration;
   if(b.kind==='fireball'){
    const [cx,cy]=b.origin,grow=Math.min(1,u/.24),fade=u<.32?1:Math.pow(1-(u-.32)/.68,1.45);
    const rad=b.radius*(.18+.82*Math.sin(grow*Math.PI/2));
    const g=fx.createRadialGradient(cx,cy,rad*.05,cx,cy,rad);
    g.addColorStop(0,`rgba(255,250,210,${.94*fade})`);g.addColorStop(.34,`rgba(255,176,56,${.80*fade})`);
    g.addColorStop(.72,`rgba(235,72,18,${.48*fade})`);g.addColorStop(1,'rgba(140,24,8,0)');
    fx.fillStyle=g;fx.beginPath();fx.arc(cx,cy,rad,0,TAU);fx.fill();
    for(let i=0;i<7;i++){
     const a=i/7*TAU+u*1.8,dist=rad*(.32+.24*Math.sin(i*2.1+u*6));
     blob(cx+Math.cos(a)*dist,cy+Math.sin(a)*dist,rad*.35*(.6+.4*(1-u)),i%2?'#ff7818':'#ffd166',.52*fade);
    }
   }else if(b.kind==='sunburst'){
    const [cx,cy]=b.origin,fade=(1-u)**2,reach=b.radius*Math.min(1,.15+u*4);
    fx.save();fx.globalAlpha=fade;fx.strokeStyle='#fff6bc';fx.lineWidth=4;
    for(let i=0;i<24;i++){
     const a=TAU*i/24,inner=reach*(i%2?.19:.08),outer=reach*(i%2?.75:1);
     fx.beginPath();fx.moveTo(cx+Math.cos(a)*inner,cy+Math.sin(a)*inner);
     fx.lineTo(cx+Math.cos(a)*outer,cy+Math.sin(a)*outer);fx.stroke();
    }
    blob(cx,cy,reach*.5,'#fff5d5',.8);
    fx.restore();
   }else if(b.kind==='webBurn'){
    const fade=Math.sin(u*Math.PI);
    if(b.points){spellPath(fx,b.points);fx.fillStyle=`rgba(255,120,24,${.24*fade})`;fx.fill()}
    blob(b.origin[0],b.origin[1],b.radius*.85,'#ff8c24',.55*fade);
   }
  }
  fx.restore();
 }
}
function drawDarknessObscure(t){
 // Obscure FX-canvas flames/particles inside magical darkness (Darkness & Hunger of Hadar)
 const darks=activeSpells.filter(e=>e.record.suppressLights&&!e.record.covered&&e.record.visual!=='doomtide');
 if(!darks.length)return;
 fx.save();fx.globalCompositeOperation='source-over';fx.globalAlpha=1;
 for(const e of darks){
  const [x,y,r,b]=e.bounds;
  if(r<VIEWR[0]||b<VIEWR[1]||x>VIEWR[2]||y>VIEWR[3])continue;
  const sh=e.record.shape,isHadar=e.record.visual==='hungerOfHadar';
  if(sh.kind==='circle'){
   const [cx,cy]=sh.center,rad=sh.radius;
   if(isHadar){
    // Erase only FX-canvas flames inside Hunger of Hadar so the GPU voidStorm shader shows cleanly underneath
    fx.save();fx.globalCompositeOperation='destination-out';
    const eg=fx.createRadialGradient(cx,cy,rad*.55,cx,cy,rad*.96);
    eg.addColorStop(0,'rgba(0,0,0,1)');eg.addColorStop(1,'rgba(0,0,0,0)');
    fx.fillStyle=eg;fx.beginPath();fx.arc(cx,cy,rad*.96,0,TAU);fx.fill();fx.restore();
   }else{
    const g=fx.createRadialGradient(cx,cy,Math.max(4,rad*.80),cx,cy,rad+8);
    g.addColorStop(0,'rgba(7,4,15,0.96)');g.addColorStop(.82,'rgba(11,6,24,0.92)');
    g.addColorStop(.94,'rgba(44,24,88,0.44)');g.addColorStop(1,'rgba(16,8,34,0)');
    fx.fillStyle=g;fx.beginPath();fx.arc(cx,cy,rad+8,0,TAU);fx.fill();
   }
  }else if(!isHadar){
   spellPath(fx,e.points);fx.fillStyle='rgba(7,4,15,0.95)';fx.fill();
  }
 }
 fx.restore();
}

/* ---- Audited DM_ACTIONS for Active Spells (Move, Rotate, Cover/Reveal, Inspect, Remove) ---- */
function registerSpellDmActions(){
 if(typeof DM_ACTIONS!=='object')return;
 DM_ACTIONS.register(target=>{
  if(target.kind!=='spell')return [];
  const sp=SPELL_EFFECTS.get(target.id)?.record;
  if(!sp)return [];
  const def=spellDef(sp.spellId);
  const out=[];
  if(def){
   out.push({
    label:'Move',
    run:()=>{
     spellStartTargeting({
      spellId:def.id,moveId:sp.id,
      segments:sp.segments??def.segments,variant:sp.variant??def.defaultVariant,
      colorName:sp.colorName??def.defaultColor,castLevel:sp.castLevel??def.level,
      angle:sp.angle??0,covered:!!sp.covered,camouflaged:!!sp.camouflaged,snap:true
     });
    }
   });
   const canRotate=sp.shape.kind==='polygon'&&(def.shape==='wall'||def.shape==='cube'||def.shape==='square'||def.shape==='cone'||def.shape==='line')&&sp.variant!=='sphere'&&sp.variant!=='hemisphere'&&sp.variant!=='ring';
   if(canRotate){
    out.push({
     label:'Rotate 45\u00b0',
     run:()=>{
      const pts=sp.shape.points;
      const cx=pts.reduce((s,p)=>s+p[0],0)/pts.length,cy=pts.reduce((s,p)=>s+p[1],0)/pts.length;
      const nextAngle=((sp.angle||0)+Math.PI/4)%TAU;
      const nextShape=spellBuildShape(def,[cx,cy],{...sp,angle:nextAngle,centered:true});
      BWB_SPELLS.place({...sp,angle:nextAngle,shape:nextShape});
     }
    });
   }
   if(def.allowCover){
    out.push({
     label:sp.covered?'Uncover source':'Cover source',
     run:()=>{
      const next=spellEntry({...sp,covered:!sp.covered});
      const change=()=>{
       spellCommit(sp.id,next,'place');
       if(!next.record.covered)resolveLightDarknessInteractions(def,next,{existing:true});
      };
      if(typeof BWB_UNDO==='object'&&BWB_UNDO.group)BWB_UNDO.group(sp.covered?'Uncover '+sp.label:'Cover '+sp.label,change);
      else change();
     }
    });
   }
   if(def.allowCamouflage){
    out.push({
     label:sp.camouflaged?'Reveal spikes':'Camouflage spikes',
     run:()=>{const next=structuredClone(sp);next.camouflaged=!sp.camouflaged;BWB_SPELLS.place(next)}
    });
   }
   if(def.dispersesWind){
    const e=SPELL_EFFECTS.get(sp.id);
    const clouds=e?orderedSpells().filter(c=>c.record.floor===sp.floor&&c.record.dispersedByWind&&spellShapesOverlap(e,c)):[];
    if(clouds.length){
     out.push({
      label:`Disperse ${clouds.length} cloud${clouds.length>1?'s':''}`,
      run:()=>{
       const runDisp=()=>{for(const c of clouds)spellCommit(c.record.id,null,'remove')};
       if(typeof BWB_UNDO==='object'&&BWB_UNDO.group)BWB_UNDO.group('Disperse clouds',runDisp);else runDisp();
      }
     });
    }
   }
  }
  if(sp.flammable){
   out.push({
    label:'Burn away Web',danger:true,
    run:()=>{
     const e=SPELL_EFFECTS.get(sp.id);if(!e)return;
     const [x0,y0,x1,y1]=e.bounds;
     spawnSpellBurst('webBurn',sp.floor,{origin:[(x0+x1)/2,(y0+y1)/2],radius:Math.hypot(x1-x0,y1-y0)/2,duration:.95,points:e.points});
     BWB_SPELLS.remove(sp.id);
    }
   });
  }
  if(typeof dmShowInspect==='function'){
   out.push({
    label:'Inspect',
    run:()=>dmShowInspect(spellInspectData(sp),target.doc)
   });
  }
  out.push({label:'Remove',danger:true,run:()=>BWB_SPELLS.remove(sp.id)});
  return out;
 });
}
