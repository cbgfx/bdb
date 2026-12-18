/* Floor-scoped spell geometry. The DM supplies gameplay consequences through change listeners. */
const SPELL_EFFECTS=new Map(),spellListeners=new Set(),spellHistory=[];
let activeSpells=[],spellLightSegments=[],spellLightKey='',spellExpiryTimer=0,spellPreview=null,spellTargetFloor=null;
let spellProgram=null,spellBuffer=null,spellOrder=0;
const orderedSpells=()=>[...SPELL_EFFECTS.values()].sort((a,b)=>a.order-b.order);
const spellPoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const spellCross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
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
 // Only the record is serialised. Cached world-space geometry belongs to this session.
 const record=structuredClone(raw),vertices=new Float32Array(points.flat()),segments=points.map((p,i)=>[...p,...points[(i+1)%points.length]]);
 // Rebuild point arrays from the cloned record so callers cannot mutate live geometry.
 const geometry=spellPolygon(record.shape);
 let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
 for(const [x,y] of geometry){left=Math.min(x,left);top=Math.min(y,top);right=Math.max(x,right);bottom=Math.max(y,bottom)}
 return {record,points:geometry,vertices,segments,bounds:[left,top,right,bottom]};
}
function spellActivate(floor){
 const hadLightBarrier=spellLightSegments.length>0;
 if(spellPreview&&spellPreview.floor!==floor)spellPreview=null;
 if(spellTargetFloor!==floor)spellTargetFloor=null;
 activeSpells=orderedSpells().filter(e=>e.record.floor===floor);
 spellLightSegments=activeSpells.filter(e=>e.record.blocks.light).flatMap(e=>e.segments);
 spellLightKey=spellLightSegments.length?JSON.stringify(spellLightSegments):'';
 if(hadLightBarrier&&!lightOcclusionOn())releaseOcc();
}
function spellNotify(before,after,cause){
 const change={before:before?structuredClone(before.record):null,after:after?structuredClone(after.record):null,cause};
 for(const listener of spellListeners){
  try{listener(structuredClone(change))}catch(error){console.error('BDB spell change listener failed',error)}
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
function spellLoad(records){
 SPELL_EFFECTS.clear();spellOrder=0;spellHistory.length=0;spellPreview=null;spellTargetFloor=null;
 for(const raw of Array.isArray(records)?records:[]){
  try{
   const e=spellEntry(raw);
   if(e.record.persistent&&(e.record.expiresAt===null||e.record.expiresAt>Date.now())){e.order=++spellOrder;SPELL_EFFECTS.set(e.record.id,e)}
  }catch{/* An invalid saved effect must not prevent the map from loading. */}
 }
 if(SPELL_EFFECTS.size)spellPersist();
 spellSchedule();
}
function spellReset(floor){
 const cleared=[...SPELL_EFFECTS.values()].filter(e=>!floor||e.record.floor===floor);
 if(spellPreview&&(!floor||spellPreview.floor===floor)){spellPreview=null;OVT=-1;}
 if(!floor)spellHistory.length=0;
 else for(let i=spellHistory.length-1;i>=0;i--){
  const {before,after}=spellHistory[i];
  if(before?.record.floor===floor||after?.record.floor===floor)spellHistory.splice(i,1);
 }
 if(!cleared.length)return;
 for(const e of cleared)SPELL_EFFECTS.delete(e.record.id);
 spellPersist();spellSchedule();spellActivate(scene?.id);OVT=-1;
 for(const e of cleared)spellNotify(e,null,'reset');
}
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
const spellSnapshot=e=>structuredClone(e.record);
function spellSightBlocked(a,b){
 return activeSpells.some(e=>e.record.blocks.sight&&
  (spellContains(e,...a)||spellContains(e,...b)||e.segments.some(s=>spellSegmentIntersects(a,b,s))));
}
const spellObscuresPoint=(x,y)=>activeSpells.some(e=>e.record.blocks.sight&&spellContains(e,x,y));

// The selector and pointer capture belong to the DM UI. This adapter only deals in floor coordinates and records.
const BDB_SPELLS=window.BDB_SPELLS=Object.freeze({
 place(spec){
  if(!ready)throw Error('Open the map before placing spell effects');
  const e=spellEntry(spec);
  if(e.record.expiresAt!==null&&e.record.expiresAt<=Date.now())throw Error('Spell effect is already expired');
  return spellCommit(e.record.id,e,'place');
 },
 remove(id){return spellCommit(id,null,'remove')},
 undo(){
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
  return [...SPELL_EFFECTS.values()].some(e=>e.record.floor===floor&&e.record.blocks.movement&&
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
   spellTargetFloor=null;spellPreview=null;if(!ovOn())OV=false;
  }
  OVT=-1;drawDM();requestFrame();return true;
 },
 preview(spec){
  if(!spec){spellPreview=null}
  else{
   if(!scene||spec.floor!==scene.id)throw Error('Spell preview must be on the displayed floor');
   spellPreview={floor:spec.floor,points:structuredClone(spellPolygon(spec.shape))};
  }
  OVT=-1;requestFrame();
 },
 overviewPoint(clientX,clientY){
  const canvas=DM&&!DM.closed&&DM.document.getElementById('ovc');
  if(!canvas||!OV)return null;
  const box=canvas.getBoundingClientRect();
  if(!box.width||!box.height)return null;
  const x=(clientX-box.left)*FW/box.width,y=(clientY-box.top)*FH/box.height;
  return x>=0&&y>=0&&x<=FW&&y<=FH?{floor:scene.id,x,y}:null;
 }
});
function spellPath(ctx,points){
 ctx.beginPath();
 for(const [x,y] of points)ctx.lineTo(x,y);
 ctx.closePath();
}
function drawSpellPreview(ctx,scale){
 if(!spellPreview)return;
 ctx.save();ctx.setTransform(scale,0,0,scale,0,0);spellPath(ctx,spellPreview.points);
 ctx.fillStyle='#a26cf044';ctx.strokeStyle='#edd4ff';
 ctx.lineWidth=2/scale;ctx.setLineDash([6/scale,4/scale]);ctx.fill();ctx.stroke();ctx.restore();
}
function spellLights(){
 for(const e of activeSpells){
  const l=e.record.light;
  if(l&&(TILES.on||LRa.length<NL))light(...l.position,l.height,l.radius,l.colour,l.strength,true);
 }
}
function drawSpells(entireMap=false){
 if(!activeSpells.length)return;
 const visible=activeSpells.filter(e=>{
  const [x,y,r,b]=e.bounds;
  return (e.record.fill?.[3]||e.record.attenuation<1)&&(entireMap||r>=VIEWR[0]&&b>=VIEWR[1]&&x<=VIEWR[2]&&y<=VIEWR[3]);
 });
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
  if(attenuation<1){
   gl.uniform4f(u.tint,0,0,0,1-attenuation);gl.drawArrays(gl.TRIANGLE_FAN,0,e.points.length);
  }
  if(fill?.[3]){
   const [r,g,b,a]=fill;gl.uniform4f(u.tint,r*a,g*a,b*a,a);gl.drawArrays(gl.TRIANGLE_FAN,0,e.points.length);
  }
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,QB);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
}
