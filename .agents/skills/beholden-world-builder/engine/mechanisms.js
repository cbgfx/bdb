/* ============================================================================
   MECHANISMS  (engine/mechanisms.js): one declarative contract for everything in a place that
   moves, fills, glows or changes state, and the named scene states built on it.
   Types: transform (portcullis, platform, elevator, drawbridge, trapdoor, sliding wall, rotating
   pillar or chamber, bridge, lever, plate), liquid (water, lava, acid, blood, magical liquids: one
   implementation, library/liquids.json), aura (corruption, consecration, instability, haunting:
   existing lights, particles and masked effects, library/atmospheres.json), lights (a group of
   cue lights). Each instance has a stable id, discrete stops, a saved state (S.mech[id]), actions,
   conditions and outputs that drive other mechanisms, fog, ENV objects and adventure
   events. Propagation is synchronous and deterministic; loops are detected and stopped.
   See "Mechanisms" and "Scene states" in references/engine-api.md.
   ========================================================================== */

/* ---- rules: pure functions. scripts/adventure.mjs runs this part in Node to validate packages ---- */
const MECH_RULES=(()=>{
 const ID=/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/;
 const TYPES={
  transform:{defaults:[{id:'closed',at:0},{id:'open',at:1}],speed:.6,easing:'smooth',layer:'interactive'},
  liquid:{defaults:[{id:'empty',level:0},{id:'full',level:1}],speed:.12,easing:'linear',layer:'terrain'},
  aura:{defaults:[{id:'off',level:0},{id:'on',level:1}],speed:.5,easing:'smooth',layer:'lighting'},
  lights:{defaults:[{id:'off',level:0},{id:'on',level:1}],speed:4,easing:'smooth',layer:'lighting'}
 };
 const ACTIONS=['set','next','prev','toggle','lock','unlock','reset'];
 const MOTIONS=['slide','rotate','hinge','elevate','path','tilt'];
 const EASINGS=['linear','smooth','heavy','snap'];
 const OUTPUTS=['mech','reveal','conceal','event','command','log','object','overlay','scene','shake'];
 const num=v=>typeof v==='number'&&Number.isFinite(v);
 const pt=p=>Array.isArray(p)&&p.length===2&&p.every(num);
 /* stops, normalised: [{id,label,verb,at}] where at is the motion parameter (transform) or level (others) */
 function stops(spec){
  const t=TYPES[spec.type],list=Array.isArray(spec.stops)&&spec.stops.length?spec.stops:t?.defaults||[];
  return list.map((s,i,a)=>{
   const o=typeof s==='string'?{id:s}:s;
   const at=num(o.at)?o.at:num(o.level)?o.level:(a.length>1?i/(a.length-1):0);
   return{...o,id:String(o.id),label:o.label||String(o.id).replace(/[-_]/g,' ').replace(/^./,c=>c.toUpperCase()),at};
  });
 }
 const stopIndex=(spec,id)=>stops(spec).findIndex(s=>s.id===id);
 const startOf=spec=>{const s=stops(spec);return s.some(x=>x.id===spec.start)?spec.start:s[0]?.id};
 const fresh=spec=>({at:startOf(spec),locked:!!spec.locked});
 /* every handler as [event, output] */
 const outputs=spec=>Object.entries(spec.on||{}).flatMap(([ev,list])=>[].concat(list).map(o=>[ev,o]));
 const eventsOf=spec=>['change','blocked','locked','unlocked',...stops(spec).flatMap(s=>['reach:'+s.id,'leave:'+s.id])];
 /* a condition: {mech,at|not|locked} {object,state} {revealed} {overlay,shown}. read gives the live facts */
 function holds(c,read){
  if(c.mech!==undefined){
   const m=read.mech(c.mech);if(!m)return false;
   if(c.at!==undefined&&![].concat(c.at).includes(m.at))return false;
   if(c.not!==undefined&&[].concat(c.not).includes(m.at))return false;
   if(c.locked!==undefined&&!!m.locked!==!!c.locked)return false;
   return true;
  }
  if(c.object!==undefined){const s=read.object(c.object);return s!=null&&(c.state===undefined||[].concat(c.state).includes(s))&&(c.not===undefined||![].concat(c.not).includes(s))}
  if(c.revealed!==undefined)return read.revealed(c.revealed)===(c.is??true);
  if(c.overlay!==undefined)return read.overlay(c.overlay)===(c.shown??true);
  return false;
 }
 const allHold=(list,read)=>[].concat(list||[]).every(c=>holds(c,read));
 /* conditions guarding an action: requires:[...] for every movement, or requires:{set:[...],toggle:[...]} */
 const guards=(spec,action)=>{const r=spec.requires;if(!r)return[];if(Array.isArray(r))return['lock','unlock','reset'].includes(action)?[]:r;return[].concat(r[action]||r.any||[])};
 function regionBox(g){
  if(!g)return null;
  if(Array.isArray(g))g={rects:g};
  if(g.rects){const r=g.rects;return[Math.min(...r.map(a=>a[0])),Math.min(...r.map(a=>a[1])),Math.max(...r.map(a=>a[0]+a[2])),Math.max(...r.map(a=>a[1]+a[3]))]}
  if(g.polygon){const p=g.polygon;return[Math.min(...p.map(a=>a[0])),Math.min(...p.map(a=>a[1])),Math.max(...p.map(a=>a[0])),Math.max(...p.map(a=>a[1]))]}
  if(g.circle){const[x,y,r]=g.circle;return[x-r,y-r,x+r,y+r]}
  return null;
 }
 function regionOK(g){
  if(Array.isArray(g))g={rects:g};
  if(!g||typeof g!=='object')return false;
  if(g.rects)return Array.isArray(g.rects)&&g.rects.length>0&&g.rects.every(r=>Array.isArray(r)&&r.length===4&&r.every(num)&&r[2]>0&&r[3]>0);
  if(g.polygon)return Array.isArray(g.polygon)&&g.polygon.length>=3&&g.polygon.every(pt);
  if(g.circle)return Array.isArray(g.circle)&&g.circle.length===3&&g.circle.every(num)&&g.circle[2]>0;
  return false;
 }
 function inRegion(g,x,y){
  if(Array.isArray(g))g={rects:g};
  if(g.rects)return g.rects.some(([a,b,w,h])=>x>=a&&x<=a+w&&y>=b&&y<=b+h);
  if(g.circle){const[cx,cy,r]=g.circle;return Math.hypot(x-cx,y-cy)<=r}
  const p=g.polygon;let inside=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++){const[xi,yi]=p[i],[xj,yj]=p[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside}
  return inside;
 }
 /* the pose of a transform at parameter p: {x,y,rot,z,alpha,sx,sy}. Motions apply in order, then poses written on stops */
 function pose(spec,p){
  const o={x:spec.x||0,y:spec.y||0,rot:spec.rot||0,z:spec.z||0,alpha:1,sx:1,sy:1};
  for(const m of [].concat(spec.motion||[])){
   if(m.kind==='slide'){const[dx,dy]=m.by||[0,0];o.x+=dx*p;o.y+=dy*p}
   else if(m.kind==='rotate'||m.kind==='hinge'){
    const a=(m.angle??Math.PI/2)*p,[px,py]=m.pivot||[o.x,o.y],dx=o.x-px,dy=o.y-py;
    o.x=px+dx*Math.cos(a)-dy*Math.sin(a);o.y=py+dx*Math.sin(a)+dy*Math.cos(a);o.rot+=a;
   }
   else if(m.kind==='elevate')o.z+=(m.height??60)*p;
   else if(m.kind==='path'){
    const pts=m.points,seg=[];let total=0;
    for(let i=1;i<pts.length;i++){const l=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);seg.push(l);total+=l}
    let d=Math.max(0,Math.min(1,p))*total,i=0;while(i<seg.length-1&&d>seg[i]){d-=seg[i];i++}
    const a=pts[i],b=pts[i+1],k=seg[i]?d/seg[i]:0;o.x=a[0]+(b[0]-a[0])*k;o.y=a[1]+(b[1]-a[1])*k;
    if(m.orient)o.rot=(spec.rot||0)+Math.atan2(b[1]-a[1],b[0]-a[0]);
   }
   else if(m.kind==='tilt'){
    // a leaf hinged along one edge rises towards upright: seen from above it is its projection, and its centre rises
    const a=(m.angle??Math.PI/2)*p,len=m.length??60,c=Math.cos(a),edge=m.edge||'top';
    const along=edge==='top'||edge==='bottom'?'sy':'sx',sign=edge==='top'||edge==='left'?-1:1,shift=sign*(1-c)*len/2;
    o[along]*=Math.max(.12,c);
    const lx=along==='sx'?shift:0,ly=along==='sy'?shift:0;
    o.x+=lx*Math.cos(o.rot)-ly*Math.sin(o.rot);o.y+=lx*Math.sin(o.rot)+ly*Math.cos(o.rot);o.z+=Math.sin(a)*len/2;
   }
  }
  const st=stops(spec);
  if(st.some(s=>['x','y','rot','z','alpha'].some(f=>s[f]!==undefined))){
   let i=0;while(i<st.length-2&&p>st[i+1].at)i++;
   const a=st[i],b=st[Math.min(i+1,st.length-1)],span=b.at-a.at,k=span?Math.max(0,Math.min(1,(p-a.at)/span)):0;
   for(const f of['x','y','rot','z','alpha'])if(a[f]!==undefined||b[f]!==undefined){const u=a[f]??o[f],v=b[f]??o[f];o[f]=u+(v-u)*k}
  }
  return o;
 }
 /* Validate a whole adventure's mechanisms. ctx: {rooms:[ids], objects:[ids], liquids:[names], atmospheres:[names], overlays:[ids], scenes:[ids]}.
    Returns {errors, warnings, cycles}. A cycle made only of 'set' converges (the second visit changes nothing);
    one through toggle, next or prev would run away and is reported as an error. */
 function validate(list,ctx={}){
  const errors=[],warnings=[],byId=new Map(),has=(k,v)=>!ctx[k]||ctx[k].includes(v);
  for(const s of list){
   const where='mechanism '+(s?.id??'?');
   if(!s||typeof s.id!=='string'||!ID.test(s.id)){errors.push(where+': needs an id of letters, digits, _ and -');continue}
   if(byId.has(s.id)){errors.push(where+': two mechanisms share this id');continue}
   byId.set(s.id,s);
   if(!TYPES[s.type]){errors.push(where+': unknown type '+s.type+' (transform, liquid, aura, lights)');continue}
   const st=stops(s),ids=st.map(x=>x.id);
   if(st.length<2)errors.push(where+': needs at least two stops');
   if(new Set(ids).size!==ids.length)errors.push(where+': two stops share an id');
   if(st.some(x=>!num(x.at)))errors.push(where+': stop positions must be numbers');
   if(s.start!==undefined&&!ids.includes(s.start))errors.push(where+': start '+s.start+' is not one of its stops');
   if(s.easing!==undefined&&!EASINGS.includes(s.easing))errors.push(where+': easing must be '+EASINGS.join(', '));
   if(s.speed!==undefined&&!(num(s.speed)&&s.speed>0))errors.push(where+': speed must be a positive number');
   if(s.limits!==undefined&&(!Array.isArray(s.limits)||s.limits.length!==2||s.limits.some(l=>!ids.includes(l))))errors.push(where+': limits names two of its stops');
   if(s.type==='transform'){
    if(!num(s.x)||!num(s.y))errors.push(where+': needs x and y');
    for(const m of [].concat(s.motion||[])){
     if(!MOTIONS.includes(m?.kind)){errors.push(where+': unknown motion '+m?.kind+' ('+MOTIONS.join(', ')+')');continue}
     if(m.kind==='path'&&!(Array.isArray(m.points)&&m.points.length>=2&&m.points.every(pt)))errors.push(where+': a path needs two or more [x,y] points');
     if(m.kind==='hinge'&&!pt(m.pivot))errors.push(where+': a hinge needs its pivot [x,y]');
     if(m.kind==='slide'&&!pt(m.by))errors.push(where+': a slide needs by:[dx,dy]');
    }
    if(!s.sprite&&!s.asset)errors.push(where+': name its artwork with sprite or asset');
    if(s.chains!==undefined&&!(Array.isArray(s.chains)&&s.chains.every(c=>pt(c?.from)&&pt(c?.to))))errors.push(where+': chains is a list of {from:[x,y] on the map, to:[x,y] on the object, from its centre}');
    if(s.passage&&!(Array.isArray(s.passage.line)&&s.passage.line.length===2&&s.passage.line.every(pt)))errors.push(where+': passage needs line:[[x,y],[x,y]]');
   }
   if(s.type==='liquid'||s.type==='aura'){
    if(!s.region&&!s.room)errors.push(where+': needs a region (or room, for an aura)');
    if(s.region&&!regionOK(s.region))errors.push(where+': region must be rects, polygon or circle');
    if(s.room!==undefined&&!has('rooms',s.room))errors.push(where+': unknown room '+s.room);
    const pool=s.type==='liquid'?'liquids':'atmospheres';
    if(s.preset===undefined||!has(pool,s.preset))errors.push(where+': unknown '+(s.type==='liquid'?'liquid':'atmosphere')+' preset '+s.preset);
    if(s.source!==undefined&&!pt(s.source))errors.push(where+': source must be [x,y]');
   }
   for(const c of [s.colour,...stops(s).map(st=>st.colour)])if(c!==undefined&&!(Array.isArray(c)&&c.length===3&&c.every(num))&&!(typeof c==='string'&&(!ctx.tints||ctx.tints.includes(c))))errors.push(where+': colour '+JSON.stringify(c)+' is neither [r,g,b] nor a tint ('+(ctx.tints||[]).join(', ')+')');
   if(s.type==='lights'&&!(Array.isArray(s.lights)&&s.lights.length&&s.lights.every(l=>num(l.x)&&num(l.y))))errors.push(where+': needs lights:[{x,y,...}]');
   if(s.hit&&s.hit.stops!==undefined&&(!Array.isArray(s.hit.stops)||s.hit.stops.length<2||s.hit.stops.some(x=>!ids.includes(x))||s.hit.action!==undefined))errors.push(where+': hit stops lists two or more of its stops, and replaces hit action');
   if(s.hit&&s.hit.action!==undefined&&!ACTIONS.includes(s.hit.action)&&!ids.includes(s.hit.action))errors.push(where+': hit action '+s.hit.action+' is neither an action nor a stop');
  }
  const checkCond=(where,c)=>{
   if(!c||typeof c!=='object'){errors.push(where+': a condition must be an object');return}
   if(c.mech!==undefined){const t=byId.get(c.mech);if(!t){errors.push(where+': condition names an unknown mechanism '+c.mech);return}
    const ids=stops(t).map(x=>x.id);for(const v of[...[].concat(c.at??[]),...[].concat(c.not??[])])if(!ids.includes(v))errors.push(where+': '+c.mech+' has no stop '+v)}
   else if(c.object!==undefined){if(!has('objects',c.object))errors.push(where+': condition names an unknown object '+c.object)}
   else if(c.revealed!==undefined){if(!has('rooms',c.revealed))errors.push(where+': condition names an unknown room '+c.revealed)}
   else if(c.overlay!==undefined){if(!has('overlays',c.overlay))errors.push(where+': condition names an unknown overlay '+c.overlay)}
   else errors.push(where+': a condition names a mechanism, object, revealed room or overlay');
  };
  const edges=new Map();
  for(const s of byId.values()){
   const evs=eventsOf(s);
   const r=s.requires;if(r)for(const c of Array.isArray(r)?r:Object.values(r).flat())checkCond('mechanism '+s.id+' requires',c);
   for(const[ev,o]of outputs(s)){
    const where='mechanism '+s.id+' on '+ev;
    if(!evs.includes(ev)){errors.push(where+': no such event (change, blocked, locked, unlocked, reach:<stop>, leave:<stop>)');continue}
    if(!o||typeof o!=='object'){errors.push(where+': an output must be an object');continue}
    const kind=OUTPUTS.find(k=>o[k]!==undefined);
    if(!kind){errors.push(where+': an output names one of '+OUTPUTS.join(', '));continue}
    for(const c of[].concat(o.when||[]))checkCond(where+' when',c);
    if(kind==='mech'){
     const t=byId.get(o.mech);if(!t){errors.push(where+': unknown mechanism '+o.mech);continue}
     const action=o.action||(o.stop!==undefined?'set':'toggle');
     if(!ACTIONS.includes(action)){errors.push(where+': unknown action '+action);continue}
     if(action==='set'&&!stops(t).some(x=>x.id===o.stop))errors.push(where+': '+o.mech+' has no stop '+o.stop);
     if(!edges.has(s.id))edges.set(s.id,[]);edges.get(s.id).push({to:o.mech,action,ev});
    }
    else if((kind==='reveal'||kind==='conceal')&&!has('rooms',o[kind]))errors.push(where+': unknown room '+o[kind]);
    else if(kind==='object'){if(!has('objects',o.object))errors.push(where+': unknown object '+o.object);if(typeof o.action!=='string')errors.push(where+': an object output needs its ENV action')}
    else if(kind==='overlay'&&!has('overlays',o.overlay))errors.push(where+': unknown overlay '+o.overlay);
    else if(kind==='scene'&&!has('scenes',o.scene))errors.push(where+': unknown scene state '+o.scene);
    else if((kind==='event'||kind==='command'||kind==='log')&&typeof o[kind]!=='string')errors.push(where+': '+kind+' must be text');
   }
  }
  // cycles in the trigger graph
  const cycles=[],state=new Map(),stack=[];
  const visit=id=>{
   state.set(id,1);stack.push(id);
   for(const e of edges.get(id)||[]){
    if(state.get(e.to)===1){const i=stack.indexOf(e.to),path=[...stack.slice(i),e.to];cycles.push(path)}
    else if(!state.get(e.to))visit(e.to);
   }
   stack.pop();state.set(id,2);
  };
  for(const id of edges.keys())if(!state.get(id))visit(id);
  for(const path of cycles){
   const steps=path.slice(0,-1).map((id,i)=>(edges.get(id)||[]).filter(e=>e.to===path[i+1]));
   const runaway=steps.every(list=>list.some(e=>e.action!=='set'&&e.action!=='lock'&&e.action!=='unlock'));
   (runaway?errors:warnings).push('trigger cycle '+path.join(' → ')+(runaway?': each step toggles or steps, so it would never settle':': it settles, because a repeated set changes nothing'));
  }
  return{errors,warnings,cycles};
 }
 /* Scene states: [{id,name,set:{mechanisms:{id:stop|{stop,locked}},objects:{id:state},overlays:{id:true|false}}}]. The first is the base. */
 function validateScenes(scenes,ctx={}){
  const errors=[],seen=new Set(),has=(k,v)=>!ctx[k]||ctx[k].includes(v);
  if(!Array.isArray(scenes)){errors.push('scenes must be an array');return{errors}}
  const mechs=new Map((ctx.mechanisms||[]).map(m=>[m.id,m]));
  for(const s of scenes){
   if(!s||typeof s.id!=='string'||!ID.test(s.id)){errors.push('a scene state needs an id of letters, digits, _ and -');continue}
   if(seen.has(s.id)){errors.push('two scene states are called '+s.id);continue}seen.add(s.id);
   const set=s.set||{};
   for(const k of Object.keys(set))if(!['mechanisms','objects','overlays'].includes(k))errors.push('scene '+s.id+': set takes mechanisms, objects and overlays, not '+k);
   for(const[id,v]of Object.entries(set.mechanisms||{})){
    const m=mechs.get(id);if(!m){errors.push('scene '+s.id+': unknown mechanism '+id);continue}
    const stop=typeof v==='string'?v:v?.stop;
    if(stop!==undefined&&!stops(m).some(x=>x.id===stop))errors.push('scene '+s.id+': '+id+' has no stop '+stop);
   }
   for(const id of Object.keys(set.objects||{}))if(!has('objects',id))errors.push('scene '+s.id+': unknown object '+id);
   for(const id of Object.keys(set.overlays||{}))if(!has('overlays',id))errors.push('scene '+s.id+': unknown overlay '+id);
  }
  if(scenes[0]?.set&&Object.keys(scenes[0].set).length)errors.push('scene '+scenes[0].id+' is the base state: leave its set empty and author the map as it');
  return{errors};
 }
 return{ID,TYPES,ACTIONS,MOTIONS,EASINGS,OUTPUTS,stops,stopIndex,startOf,fresh,outputs,eventsOf,holds,allHold,guards,regionBox,regionOK,inRegion,pose,validate,validateScenes};
})();

/* ---- runtime ---------------------------------------------------------------------------------- */
/* several sources of hooks for one room: lists join, layers join by kind, states and commands merge, everything else runs in turn */
function joinHooks(list){
 list=list.filter(h=>Object.keys(h).length);if(list.length<2)return list[0]||{};
 const out={},value=(h,v)=>typeof v==='function'?v.call(h):v||[];
 for(const key of new Set(list.flatMap(Object.keys))){
  const own=list.filter(h=>Object.hasOwn(h,key));
  if(own.length===1){out[key]=own[0][key];continue}
  if(key==='dmObjects')out[key]=()=>{   // a room's own row for a destructible object (same envId) and the object's row are one
   const rows=[];for(const row of own.flatMap(h=>value(h,h[key]))){
    const i=row?.envId?rows.findIndex(r=>r?.envId===row.envId):-1;if(i<0){rows.push(row);continue}
    const env=rows[i];rows[i]={...env,...row,status:env.modified?env.status:row.status??env.status,actions:[...(row.actions||[]),...(env.actions||[])]};
   }
   return rows}
  else if(['hits','doors'].includes(key))out[key]=()=>own.flatMap(h=>value(h,h[key]));
  else if(key==='assemblies'||key==='secrets')out[key]=own.flatMap(h=>h[key]);
  else if(key==='state')out[key]=()=>Object.assign({},...own.map(h=>h.state()));
  else if(key==='commands')out[key]=Object.assign({},...own.map(h=>h.commands));
  else if(key==='sprites'||key==='lazySprites')out[key]=Object.assign({},...own.map(h=>typeof h[key]==='function'?h[key]():h[key]));
  else if(key==='layers')out[key]=Object.fromEntries([...new Set(own.flatMap(h=>Object.keys(h.layers)))].map(k=>[k,()=>own.flatMap(h=>value(h,h.layers[k]))]));
  else if(key==='animating')out[key]=()=>own.some(h=>h.animating());
  else if(['dm','dmStatus','dmNotes','dmHandouts','dmEnvironment','dmDiagnostics'].includes(key))out[key]=()=>own.map(h=>typeof h[key]==='function'?h[key]():h[key]).join('');
  else if(typeof own[0][key]==='function')out[key]=(...a)=>{for(const h of own)h[key](...a)};
  else out[key]=own[own.length-1][key];
 }
 return out;
}
const MECH_LIQUIDS=typeof CANONICAL_LIQUIDS==='object'?CANONICAL_LIQUIDS.presets:{};
/* the moving surface of a liquid preset, for a room that shapes it with a mask of its own: liquidSurface('astral',0,0,FW,FH,{mask:'voidMask'}) in draw() */
function liquidSurface(preset,x,y,w,h,{mask,look,amt=1,flow,source,front=0,depth=1}={}){
 const P=typeof preset==='string'?{...MECH_LIQUIDS[preset],...look}:preset,lit=P.emission>=.99?1:.55+.45*torch,col=c=>c.map(v=>v*lit);
 effect(P.surface||'liquid',x,y,w,h,{mask,amt,k:P.opacity??.75,c1:col(P.deep),c2:col(P.shallow),c3:P.highlight.map(v=>v*(.6+.4*lit)),
  p1:[...(flow||P.flow||[0,0]),P.distortion??.5,P.ripples??0],p2:[P.reflection??0,P.emission??0,P.scale??1,P.crust??0],p3:[...(source||[0,0]),front,depth]});
}
const MECH_ATMOSPHERES=typeof CANONICAL_ATMOSPHERES==='object'?CANONICAL_ATMOSPHERES.presets:{};
const MECH_TINTS=typeof CANONICAL_ATMOSPHERES==='object'?CANONICAL_ATMOSPHERES.tints||{}:{};
/* the artwork a declared transform names: a canonical asset part, or a whole prop. The compiler prepares it under mech:<id> */
function mechanismSprite({asset,part,options={},size=[100,100]}){
 if(part)return assetSprite(asset,part,options)();
 return spriteLayer(Math.ceil(size[0]+24),Math.ceil(size[1]+24),L=>place(L,asset,0,0,options));
}
/* the opacity mask of a liquid or aura region, in its own box (mechanismMaskBox) */
const mechanismMaskBox=(region,soft=4)=>{const b=MECH_RULES.regionBox(region),p=Math.ceil(soft*2+2);return[Math.floor(b[0])-p,Math.floor(b[1])-p,Math.ceil(b[2]-b[0])+2*p,Math.ceil(b[3]-b[1])+2*p]};
function mechanismMask({region,soft=4}){
 if(Array.isArray(region))region={rects:region};
 const[x,y,w,h]=mechanismMaskBox(region,soft);
 return maskOf(()=>{
  const p=new Path2D();
  if(region.rects)for(const[a,b,c,d]of region.rects)p.rect(a-x,b-y,c,d);
  else if(region.circle){const[cx,cy,r]=region.circle;p.arc(cx-x,cy-y,r,0,TAU)}
  else{region.polygon.forEach(([a,b],i)=>i?p.lineTo(a-x,b-y):p.moveTo(a-x,b-y));p.closePath()}
  return p;
 },w,h,soft)();
}
const BWB_MECH=window.BWB_MECH=(()=>{
 const R_=MECH_RULES,REG=new Map(),LISTEN=new Map(),TRACE=[],PROBLEMS={errors:[],warnings:[],runtime:[]};
 const MAX_STEPS=256;
 let validated=false,busy=0;
 const EASE={linear:u=>u,smooth:u=>u*u*(3-2*u),heavy:u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2,snap:()=>1};
 const floorOf=host=>SCENES.find(s=>s.rooms.some(r=>r.id===host))?.id;
 const json=v=>JSON.stringify(v??null);
 const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
 /* ---- state ---- */
 function stateOf(m,st=roomState(m.host)){
  st.mech??={};
  let s=st.mech[m.id];
  if(!s||typeof s!=='object'){s=st.mech[m.id]=R_.fresh(m.spec)}
  if(!m.stops.some(x=>x.id===s.at))s.at=R_.startOf(m.spec);   // a stop removed after release
  return s;
 }
 const read={
  mech:id=>{const m=REG.get(id);return m?stateOf(m):null},
  object:id=>{const ob=typeof ENV==='object'?ENV.object(id):null;return ob?ob.state().s:null},
  revealed:id=>!!ALL.seen?.[id],
  overlay:id=>{const o=OVERLAYS.get(id);return o?!!roomState(o.host).overlays?.[o.id]:false}
 };
 const OVERLAYS=new Map();
 const goalOf=m=>{const st=stateOf(m);return m.stops.find(x=>x.id===st.at).at};
 /* ---- registration ---- */
 function register(host,specs){
  for(const spec of specs||[]){
   if(REG.has(spec.id))throw Error('Two mechanisms are called '+spec.id+'; give each its own id');
   const t=R_.TYPES[spec.type];if(!t)throw Error('Mechanism '+spec.id+' has an unknown type '+spec.type);
   const m={id:spec.id,host,spec,type:spec.type,stops:R_.stops(spec),speed:spec.speed??t.speed,ease:EASE[spec.easing||t.easing]||EASE.smooth,inputs:[]};
   if(spec.type==='liquid')m.preset={...MECH_LIQUIDS[spec.preset],...(spec.look||{})};
   if(spec.type==='aura')m.preset={...MECH_ATMOSPHERES[spec.preset],...(spec.look||{})};
   REG.set(spec.id,m);
  }
 }
 function validateAll(){
  if(validated)return;validated=true;
  const list=[...REG.values()].map(m=>m.spec);
  const objects=typeof ENV==='object'?ENV.query({anyFloor:true}).map(o=>o.id):undefined;
  const res=R_.validate(list,{rooms:CFG.rooms.map(r=>r.id),objects,liquids:Object.keys(MECH_LIQUIDS),atmospheres:Object.keys(MECH_ATMOSPHERES),overlays:[...OVERLAYS.keys()],scenes:(CFG.scenes||[]).map(s=>s.id)});
  const sc=CFG.scenes?R_.validateScenes(CFG.scenes,{mechanisms:list,objects,overlays:[...OVERLAYS.keys()]}):{errors:[]};
  PROBLEMS.errors=[...res.errors,...sc.errors];PROBLEMS.warnings=res.warnings;
  for(const m of REG.values())m.inputs=[];
  for(const m of REG.values())for(const[ev,o]of R_.outputs(m.spec))if(o.mech&&REG.has(o.mech))REG.get(o.mech).inputs.push(m.id+' '+ev);
  for(const e of PROBLEMS.errors)console.warn('BWB mechanisms: '+e);
 }
 /* ---- motion ---- */
 const A=m=>{let a;inRoom(m.host,()=>{a=anim});a.mech??={};return a.mech};
 function track(m,a=A(m)){
  const goal=goalOf(m);let t=a[m.id];
  if(!t){t=a[m.id]={p:goal,from:goal,to:goal,u:1,jolt:0}}
  // flight:true (darts, bolts, a thrown blade) is seen only while it flies forward; going back re-arms it at once, unseen
  if(!t.dragging&&t.to!==goal){if(m.spec.flight&&goal<t.p){t.p=t.from=t.to=goal;t.u=1}else{t.from=t.p;t.to=goal;t.u=0}}
  return t;
 }
 const moving=m=>{const t=track(m);return !!t.dragging||t.p!==t.to||t.jolt>0};
 function advance(m,dt){
  const t=track(m);
  if(!t.dragging&&t.p!==t.to){
   const span=Math.abs(t.to-t.from)||1e-6;t.u=Math.min(1,t.u+dt*m.speed/span);
   t.p=t.u>=1?t.to:t.from+(t.to-t.from)*m.ease(t.u);
  }
  if(t.jolt){t.jolt*=Math.exp(-dt*7);if(t.jolt<.003)t.jolt=0}
 }
 /* ---- events and outputs ---- */
 function on(name,fn){if(!LISTEN.has(name))LISTEN.set(name,new Set());LISTEN.get(name).add(fn);return()=>LISTEN.get(name)?.delete(fn)}
 function emit(name,detail){for(const k of[name,'*'])for(const fn of LISTEN.get(k)||[])try{fn(detail)}catch(e){console.warn('BWB mechanism listener:',e)}
  try{dispatchEvent(new CustomEvent('bwb:mechanism',{detail}))}catch{}}
 function centre(m){
  if(m.type==='transform'){const p=R_.pose(m.spec,track(m).p);return[p.x,p.y]}
  if(m.type==='lights'){const l=m.spec.lights;return[l.reduce((s,x)=>s+x.x,0)/l.length,l.reduce((s,x)=>s+x.y,0)/l.length]}
  const b=R_.regionBox(regionOf(m));return b?[(b[0]+b[2])/2,(b[1]+b[3])/2]:[0,0];
 }
 function regionOf(m){
  if(m.spec.region)return Array.isArray(m.spec.region)?{rects:m.spec.region}:m.spec.region;
  const r=CFG.rooms.find(x=>x.id===(m.spec.room||m.host));return{rects:shapeOf(r)};
 }
 /* ---- transactions: one action and everything it sets off, recorded as one undo step ---- */
 function touch(tx,room,path,write){
  const key=room+'|'+path.join('.');
  const base=path[0]==='seen'?ALL.seen:roomState(room);
  const get=()=>{let o=base;for(const k of path.slice(path[0]==='seen'?1:0))o=o?.[k];return clone(o)};
  if(!tx.patch.has(key))tx.patch.set(key,{room,path,before:get()});
  write();
  tx.patch.get(key).after=get();
 }
 function setPath(room,path,value){
  const seen=path[0]==='seen',base=seen?ALL.seen:roomState(room),keys=seen?path.slice(1):path;
  let o=base;for(const k of keys.slice(0,-1))o=o[k]??={};
  if(value===undefined)delete o[keys.at(-1)];else o[keys.at(-1)]=clone(value);
 }
 function perform(tx,job){
  const m=REG.get(job.id);if(!m){tx.problems.push('unknown mechanism '+job.id);return}
  const st=stateOf(m),i=m.stops.findIndex(x=>x.id===st.at),n=m.stops.length;
  let j=i,lock=st.locked;
  switch(job.action){
   case'set':j=m.stops.findIndex(x=>x.id===job.arg);if(j<0){tx.problems.push(m.id+' has no stop '+job.arg);return}break;
   case'next':j=m.spec.cycle?(i+1)%n:Math.min(n-1,i+1);break;
   case'prev':j=m.spec.cycle?(i-1+n)%n:Math.max(0,i-1);break;
   case'toggle':j=n===2?1-i:(i+1)%n;break;
   case'lock':lock=true;break;
   case'unlock':lock=false;break;
   case'reset':j=Math.max(0,m.stops.findIndex(x=>x.id===R_.startOf(m.spec)));lock=!!m.spec.locked;break;
   default:tx.problems.push('unknown action '+job.action);return;
  }
  const events=[];
  if(j!==i&&job.action!=='reset'){
   let why=null;
   if(st.locked)why='locked';
   else if(m.spec.limits){const[a,b]=m.spec.limits.map(id=>m.stops.findIndex(x=>x.id===id)),lo=Math.min(a,b),hi=Math.max(a,b);if(j<lo||j>hi)why='at its limit'}
   if(!why&&m.spec.reversible===false&&j<i)why='it cannot go back';
   if(!why&&!R_.allHold(R_.guards(m.spec,job.action),read))why='a condition is not met';
   if(why){tx.blocked.push({id:m.id,why,source:job.source});events.push('blocked');const t=track(m);t.jolt=1;return fire(tx,m,events,job)}
  }
  if(j===i&&lock===st.locked)return;
  touch(tx,m.host,['mech',m.id],()=>{st.at=m.stops[j].id;st.locked=lock;if(job.quiet)st.quiet=1;else delete st.quiet});
  if(j!==i)events.push('change','leave:'+m.stops[i].id,'reach:'+m.stops[j].id);
  if(lock!==!!(tx.patch.get(m.host+'|mech.'+m.id).before?.locked))events.push(lock?'locked':'unlocked');
  tx.trail.push({id:m.id,from:m.stops[i].id,to:m.stops[j].id,locked:lock,cause:job.via||job.source});
  fire(tx,m,events,job);
 }
 function fire(tx,m,events,job){
  for(const ev of events){
   tx.events.push({id:m.id,event:ev});
   for(const o of[].concat(m.spec.on?.[ev]||[])){
    if(!R_.allHold(o.when,read))continue;
    if(o.once){const k=ev+':'+R_.OUTPUTS.filter(x=>o[x]!==undefined).map(x=>x+'='+o[x]).join(',');const st=stateOf(m);if((st.done||[]).includes(k))continue;touch(tx,m.host,['mech',m.id],()=>{st.done=[...(st.done||[]),k]})}
    if(o.mech!==undefined)tx.queue.push({id:o.mech,action:o.action||(o.stop!==undefined?'set':'toggle'),arg:o.stop,via:m.id+' '+ev,depth:job.depth+1,quiet:job.quiet,source:job.source});
    else if(o.reveal!==undefined||o.conceal!==undefined){const r=o.reveal??o.conceal,v=o.reveal!==undefined;if(!!ALL.seen[r]!==v)touch(tx,r,['seen',r],()=>{ALL.seen[r]=v})}
    else if(o.overlay!==undefined)setOverlay(tx,o.overlay,o.show??true);
    else if(o.object!==undefined)tx.after.push(()=>ENV.apply({action:o.action,ids:[o.object],source:'Mechanism',...(o.force?{force:true,authorize:[o.object]}:{})}));
    else if(o.scene!==undefined)tx.after.push(()=>SCENE_STATES.apply(o.scene,{source:'Mechanism'}));
    else tx.effects.push({m,o,ev});
   }
  }
 }
 function setOverlay(tx,id,show){const o=OVERLAYS.get(id);if(!o)return tx.problems.push('unknown overlay '+id);const st=roomState(o.host);if(!!st.overlays?.[o.id]===!!show)return;touch(tx,o.host,['overlays',o.id],()=>{st.overlays??={};st.overlays[o.id]=!!show})}
 function newTx(label,source){return{label,source,queue:[],patch:new Map(),events:[],effects:[],after:[],trail:[],blocked:[],problems:[],loops:[]}}
 function run(tx){
  const done=new Set();let steps=0;
  while(tx.queue.length){
   const job=tx.queue.shift();
   if(++steps>MAX_STEPS){tx.loops.push('more than '+MAX_STEPS+' steps');tx.queue.length=0;break}
   const key=job.id+'|'+job.action+'|'+(job.arg??'');
   // a repeated set to the stop it already holds is how a two-way link (a lift and its gauge) settles: not a loop
   if(done.has(key)&&job.action==='set'&&REG.has(job.id)&&stateOf(REG.get(job.id)).at===job.arg)continue;
   if(done.has(key)){tx.loops.push((job.via?job.via+' → ':'')+job.id+' '+job.action+(job.arg?' '+job.arg:''));continue}
   done.add(key);perform(tx,job);
  }
 }
 function commit(tx){
  const patch=[...tx.patch.values()].filter(p=>json(p.before)!==json(p.after));
  BWB_UNDO.group(tx.label,()=>{
   if(patch.length)BWB_UNDO.push({kind:'mech',id:tx.trail[0]?.id??null,label:tx.label,data:{patch}});
   for(const f of tx.after)try{f()}catch(e){tx.problems.push(String(e.message||e))}
  });
  for(const{m,o,ev}of tx.effects){
   if(o.event!==undefined)emit('event:'+o.event,{type:'event',name:o.event,data:o.data??null,from:m.id,trigger:ev});
   else if(o.log!==undefined)inRoom(m.host,()=>dmLog(dmEscape(o.log)));
   else if(o.shake)shake();
   else if(o.command!==undefined)try{command(o.command)}catch(e){tx.problems.push(String(e.message||e))}
  }
  for(const e of tx.events)emit(e.id+':'+e.event,{type:'mechanism',...e,source:tx.source});
  for(const b of tx.blocked)if(b.source!=='player')inRoom(REG.get(b.id).host,()=>dmLog(dmEscape(REG.get(b.id).spec.name||b.id)+': did not move ('+b.why+')'));
  for(const l of tx.loops){const msg='Mechanism loop stopped: '+l;PROBLEMS.runtime.push(msg);console.warn('BWB mechanisms: '+msg);dmLog('<b>'+dmEscape(msg)+'</b>. Check the outputs of these mechanisms.')}
  for(const p of tx.problems){PROBLEMS.runtime.push(p);console.warn('BWB mechanisms: '+p)}
  TRACE.push({label:tx.label,source:tx.source,trail:tx.trail,blocked:tx.blocked,loops:tx.loops,events:tx.events.map(e=>e.id+':'+e.event)});if(TRACE.length>32)TRACE.shift();
  if(patch.length||tx.blocked.length)save();
  return{changed:tx.trail,blocked:tx.blocked,loops:tx.loops,problems:tx.problems,events:tx.events};
 }
 /* act(id, action, stop): the one way anything changes a mechanism: players, the DM, outputs and scripts */
 function act(id,action,arg,opts={}){
  validateAll();
  const m=REG.get(id);if(!m){console.warn('BWB mechanisms: unknown mechanism '+id);return null}
  if(busy){/* an output's command or listener calling back in: join the running transaction */busy.queue.push({id,action,arg,via:'script',depth:0,source:opts.source||'script'});return null}
  const label=opts.label||(m.spec.name||m.id)+': '+(action==='set'?(m.stops.find(s=>s.id===arg)?.label||arg):action);
  const tx=newTx(label,opts.source||'DM');tx.quiet=!!opts.quiet;
  tx.queue.push({id,action,arg,depth:0,source:tx.source,quiet:opts.quiet});
  busy=tx;try{run(tx)}finally{busy=0}
  return commit(tx);
 }
 BWB_UNDO.handle('mech',{
  live:d=>d.patch.every(p=>{let o=p.path[0]==='seen'?ALL.seen:roomState(p.room);for(const k of p.path.slice(p.path[0]==='seen'?1:0))o=o?.[k];return json(o)===json(p.after)}),
  undo(d){for(const p of[...d.patch].reverse())setPath(p.room,p.path,p.before);settleObjects(d.patch);save();return{patch:d.patch.length}}
 });
 const settleObjects=patch=>{for(const p of patch)if(p.path[0]==='env'&&typeof ENV==='object'){const ob=ENV.object(p.path[2]);if(ob?.set?.settle)ob.set.settle([ob.set.spriteFor(ob)])}};
 /* ---- drawing ---- */
 const spriteFor=m=>m.spec.sprite||('mech:'+m.id);
 const maskFor=m=>'mech:'+m.id+':mask';
 function drawTransform(m,t){
  const tr=track(m),p=R_.pose(m.spec,tr.p),s=sceneSprite(roomOf(m),spriteFor(m));if(!s||p.alpha<=.004||m.spec.flight&&tr.p===tr.to)return;
  // height reads three ways, never by scaling: an oblique shift north (parallax), a shadow that separates south-east,
  // and for solid lifts and columns (sides:true) dark side walls from the footprint up to the raised top
  const k=(m.spec.scale??1)/Q,w=s.w*k*p.sx,h=s.h*k*p.sy,jx=tr.jolt?Math.sin(t*55)*3*tr.jolt:0,z=p.z,glow=m.spec.glow??.1;
  const lift=z>0?z*(m.spec.parallax??.12):0,x=p.x+jx,y=p.y-lift;
  if(z>.5){
   // raised: the shadow separates towards the south-east and softens; the object itself catches a little more light
   const off=Math.min(78,z*.44),e=1.3,dark=.82*Math.max(.35,1-z/520);
   effect('silhouette',x+off-w*e/2,p.y+off*1.25-h*e/2,w*e,h*e,{mask:s,rot:p.rot,k:dark,amt:p.alpha,p1:[e,.008+Math.min(.03,z/5000),0,0]});
  }else if(m.spec.shadow!==false&&z>=-.5)effect('silhouette',x+3-w*.6,y+4-h*.6,w*1.2,h*1.2,{mask:s,rot:p.rot,k:.55,amt:p.alpha,p1:[1.2,.006,0,0]});
  if(lift>1&&m.spec.sides){const n=Math.min(10,Math.ceil(lift/2.5));for(let i=0;i<n;i++)effect('silhouette',x-w/2,y+lift*(1-i/n)-h/2,w,h,{mask:s,rot:p.rot,k:.55,amt:p.alpha,p1:[1,0,0,0]})}
  draw(s,x-w/2,y-h/2,w,h,{rot:p.rot,glow:glow+(z>0?Math.min(.45,z/320):0),alpha:p.alpha,clip:m.spec.clip});
  if(m.spec.chains)drawChains(m,p,x,y);
  // sunken: the object sits in shadow below the floor
  if(z<-.5)effect('silhouette',x-w*.525,y-h*.525,w*1.05,h*1.05,{mask:s,rot:p.rot,k:Math.min(.8,-z/140),amt:p.alpha,p1:[1.05,.004,0,0]});
 }
 /* chains from fixed anchors to points on the object (local to its centre, before the pose): a drawbridge's lifting chains
    shorten and swing as the deck rises. Links are the library linkedChain run, laid end to end, never stretched */
 function drawChains(m,p,x,y){
  const s=sceneSprite(roomOf(m),'mech:chain');if(!s)return;
  const k=(m.spec.chainScale??.5)/Q,L=s.w*k,H=s.h*k,c=Math.cos(p.rot),sn=Math.sin(p.rot);
  for(const ch of m.spec.chains){
   const lx=ch.to[0]*p.sx,ly=ch.to[1]*p.sy,tx=x+lx*c-ly*sn,ty=y+lx*sn+ly*c,[fx0,fy0]=ch.from,dx=tx-fx0,dy=ty-fy0,len=Math.hypot(dx,dy);if(len<2)continue;
   const a=Math.atan2(dy,dx),n=Math.max(1,Math.round(len/L)),step=len/n;
   for(let i=0;i<n;i++){const u=(i+.5)/n,cx=fx0+dx*u,cy=fy0+dy*u;
    effect('silhouette',cx+5-step*.55,cy+7-H*.55,step*1.1,H*1.1,{mask:s,rot:a,k:.5,amt:p.alpha,p1:[1.1,.006,0,0]});
    draw(s,cx-step/2,cy-H/2,step,H,{rot:a,glow:.1,alpha:p.alpha})}
  }
 }
 /* a fixture drawn by its lights (a brazier, a lamp stand): its coals glow with the level, so an unlit one goes dark.
    flame:true adds the fire shader's tongues, which lean north as raised things do in this projection */
 function drawLights(m,t){
  const lv=track(m).p,sp=m.spec;
  // offOptions paints the cold fixture (dark coals); the lit artwork fades in over it with the level
  if(sp.asset){const[cx,cy]=centre(m),x=sp.x??cx,y=sp.y??cy,k=(sp.scale??1)/Q,put=(s,al,g)=>{if(s&&al>.004)draw(s,x-s.w*k/2,y-s.h*k/2,s.w*k,s.h*k,{rot:sp.rot||0,glow:g,alpha:al})};
   const off=sp.offOptions&&sceneSprite(roomOf(m),spriteFor(m)+':off');if(off)put(off,1,.08);put(sceneSprite(roomOf(m),spriteFor(m)),off?lv:1,.08+1.25*lv)}
  if(sp.flame&&lv>.03)sp.lights.forEach((l,i)=>{const z=(l.flame===true?1:l.flame||1)*(.55+.45*lv),W=46*z,H=64*z;
   effect('fire',l.x-W/2,l.y-H*.56,W,H,{amt:Math.min(1,lv*1.4)*(.6+.4*torch),k:i*3.7+l.x*.01,...fireColours(tintOf(m))})});
 }
 const fireColours=c=>c?{c1:c.map(v=>v*.7),c2:c.map(v=>v+(1-v)*.3),c3:c.map(v=>v+(1-v)*.75)}:{c1:[.85,.18,.03],c2:[1,.55,.1],c3:[1,.93,.62]};
 function drawLiquid(m){
  const lv=track(m).p;if(lv<.002)return;
  const s=sceneSprite(roomOf(m),maskFor(m));if(!s)return;
  const P=m.preset,[x,y,w,h]=mechanismMaskBox(regionOf(m),m.spec.soft??4);
  const first=m.stops.find(st=>st.at>0)?.at||1,cover=Math.min(1,lv/first),depth=first>=1?lv:Math.max(0,Math.min(1,(lv-first)/(1-first)));
  let front=0,amt=1;
  if(m.spec.source&&cover<1){const[sx,sy]=m.spec.source;front=Math.max(Math.hypot(x-sx,y-sy),Math.hypot(x+w-sx,y-sy),Math.hypot(x-sx,y+h-sy),Math.hypot(x+w-sx,y+h-sy))*cover+48*cover}
  else if(cover<1)amt=cover;
  liquidSurface(P,x,y,w,h,{mask:s,amt,flow:m.spec.flow,source:m.spec.source,front,depth});
  if(P.mist)effect('mist',x,y,w,h,{mask:s,c1:P.mist.colour,amt:(P.mist.amount??1)*cover});
 }
 function drawAura(m){
  const lv=track(m).p;if(lv<.002)return;
  const P=lookOf(m);if(!P.mist&&!P.caustics&&!P.glow)return;
  const s=sceneSprite(roomOf(m),maskFor(m));if(!s)return;
  const[x,y,w,h]=mechanismMaskBox(regionOf(m),m.spec.soft??18);
  if(P.mist||P.glow)effect('aura',x,y,w,h,{mask:s,c1:P.mist?.colour||[0,0,0],c2:P.glow?.colour||[0,0,0],amt:1,p1:[P.mist?(P.mist.amount??1)*lv:0,P.glow?(P.glow.amount??1)*lv:0,0,0]});
  if(P.caustics)effect('caustics',x,y,w,h,{mask:s,c1:P.caustics.colour,amt:(P.caustics.amount??1)*lv});
 }
 const roomOf=m=>CFG.rooms.find(r=>r.id===m.host);
 /* colour: the goal stop's, else the spec's; a tint name (library/atmospheres.json tints) or [r,g,b] 0..1. It recolours an aura's
    light, motes, mist and glow, or a light group's lights and flames, so corruption can be purple, green or crimson by stop */
 const tintOf=m=>{const c=m.stops.find(s=>s.id===stateOf(m).at)?.colour??m.spec.colour;return Array.isArray(c)?c:c?MECH_TINTS[c]||null:null};
 const hexOf=c=>'#'+c.map(v=>Math.round(Math.max(0,Math.min(1,v))*255).toString(16).padStart(2,'0')).join('');
 const tinted=new Map();
 function lookOf(m){
  const c=tintOf(m);if(!c)return m.preset;const k=m.id+':'+c;let P=tinted.get(k);
  if(!P){const b=m.preset,w=f=>c.map(v=>v+(1-v)*f);P={...b,light:b.light&&{...b.light,colour:c},particles:b.particles&&{...b.particles,colour:hexOf(w(.45))},mist:b.mist&&{...b.mist,colour:c.map(v=>v*.32)},glow:b.glow&&{...b.glow,colour:c.map(v=>v*.85)},caustics:b.caustics&&{...b.caustics,colour:c}};tinted.set(k,P)}
  return P;
 }
 /* cue lights spread over a region: at most four, on a grid of `spacing` */
 function regionLights(m,spec,level){
  const g=regionOf(m),[x0,y0,x1,y1]=R_.regionBox(g),sp=spec.spacing??380,nx=Math.max(1,Math.min(3,Math.round((x1-x0)/sp))),ny=Math.max(1,Math.min(3,Math.round((y1-y0)/sp)));
  const pts=[];for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const px=x0+(i+.5)*(x1-x0)/nx,py=y0+(j+.5)*(y1-y0)/ny;if(R_.inRegion(g,px,py))pts.push([px,py])}
  if(!pts.length)pts.push([(x0+x1)/2,(y0+y1)/2]);
  for(const[px,py]of pts.slice(0,4))light(px,py,spec.height??50,spec.radius??340,spec.colour,(spec.strength??1)*level);
 }
 function particles(m,dt,P,level){
  const q=P.particles;if(!q||level<.05)return;
  const g=regionOf(m),[x0,y0,x1,y1]=R_.regionBox(g),area=(x1-x0)*(y1-y0),rate=Math.min(14,(q.rate??1)*area/100000*level+.4*level);
  let n=Math.floor(rate*dt+Math.random());
  while(n-->0){
   let px,py,ok=false;for(let i=0;i<6&&!ok;i++){px=x0+Math.random()*(x1-x0);py=y0+Math.random()*(y1-y0);ok=R_.inRegion(g,px,py)}
   if(!ok)continue;
   const kind=q.kind||'motes',jit=q.jitter??0;
   if(kind==='bubbles')spark({x:px,y:py,vx:0,vy:0,d:.6+Math.random()*.4,r:1.2+Math.random()*1.4,c:q.colour});
   else if(kind==='embers')spark({x:px,y:py,vx:(Math.random()-.5)*6,vy:-6-Math.random()*8,d:.9,r:1.4,c:q.colour});
   else spark({x:px,y:py,vx:(q.vx??0)+(Math.random()-.5)*jit,vy:(q.vy??-10)+(Math.random()-.5)*jit,d:q.life??2,r:q.r??1.6,c:q.colour});
  }
 }
 /* ---- hooks for one room ---- */
 function hooks(host,specs=[],opts={}){
  if(!specs.length&&!(opts.overlays||[]).length)return{};
  register(host,specs);
  for(const o of opts.overlays||[]){if(OVERLAYS.has(o.id))throw Error('Two overlays are called '+o.id);OVERLAYS.set(o.id,{...o,host})}
  const mine=()=>specs.map(s=>REG.get(s.id));
  const kind=t=>mine().filter(m=>m.type===t);
  const out={
   state:()=>({mech:Object.fromEntries(specs.map(s=>[s.id,R_.fresh(s)])),...(opts.overlays?.length?{overlays:{}}:{})}),
   enter(){validateAll();const a=anim.mech={};for(const m of mine()){const g=goalOf(m);a[m.id]={p:g,from:g,to:g,u:1,jolt:0}}},
   animating:()=>mine().some(moving),
   update(t,dt){for(const m of mine())advance(m,dt)},
   lights(){
    for(const m of mine()){
     const lv=track(m).p;
     if(m.type==='lights'){const c=tintOf(m);for(const l of m.spec.lights)light(l.x,l.y,l.z??60,l.radius??380,c||l.colour||[1,.85,.6],(l.strength??1.2)*lv*(l.torch===false?1:torch))}
     else if(m.type==='liquid'&&m.preset.light&&lv>.01)regionLights(m,m.preset.light,Math.min(1,lv/(m.stops.find(s=>s.at>0)?.at||1)));
     else if(m.type==='aura'&&m.preset.light&&lv>.01)regionLights(m,lookOf(m).light,lv);
     else if(m.type==='transform'&&m.spec.light){const p=R_.pose(m.spec,lv),l=m.spec.light;light(p.x+(l.dx||0),p.y+(l.dy||0),(l.z??60)+p.z,l.radius??260,l.colour||[1,.8,.5],(l.strength??1)*(l.stops?(l.stops[stateOf(m).at]??0):1))}
    }
   },
   drawTerrain(){for(const m of kind('liquid'))drawLiquid(m)},
   draw(t){
    const list=kind('transform').filter(m=>m.spec.layer!=='overhead').sort((a,b)=>R_.pose(a.spec,track(a).p).z-R_.pose(b.spec,track(b).p).z);
    for(const m of list)drawTransform(m,t);
    for(const m of kind('aura'))drawAura(m);
    for(const m of kind('lights'))drawLights(m,t);
   },
   drawOverhead(t){for(const m of kind('transform').filter(m=>m.spec.layer==='overhead'))drawTransform(m,t)},
   atmosphere(t,dt){
    for(const m of kind('liquid'))particles(m,dt,m.preset,Math.min(1,track(m).p/(m.stops.find(s=>s.at>0)?.at||1)));
    for(const m of kind('aura'))particles(m,dt,lookOf(m),track(m).p);
    // the tongues are the fire shader (drawLights); here only the halo and the rising embers
    for(const m of kind('lights'))if(m.spec.flame){const lv=track(m).p,c=tintOf(m),halo=c?hexOf(c):'#ff7a1e',ember=c?hexOf(c.map(v=>v+(1-v)*.5)):'#ffb347';if(lv>.05)m.spec.lights.forEach(l=>{const z=l.flame===true?1:l.flame||1;blob(l.x,l.y-6*z,62*z*lv,halo,.26*torch*lv);if(Math.random()<dt*2.2*z*lv)spark({x:l.x+rr(-8,8)*z,y:l.y-10*z,vx:rr(-12,12),vy:-22-R()*24,d:1.2+R(),r:1.2+R()*1.3,c:ember})})}
   },
   doors:()=>kind('transform').filter(m=>m.spec.passage).map(m=>{
    const p=track(m).p,pa=m.spec.passage,lo=m.stops[0].at,hi=m.stops.at(-1).at,f=hi===lo?0:(p-lo)/(hi-lo),open=Math.max(0,Math.min(1,pa.invert?1-f:f));
    return{a:pa.line[0],b:pa.line[1],open:open<.01?0:open,...(stateOf(m).quiet||pa.reveal===false?{reveal:false}:{})};
   }),
   hits:()=>mine().filter(m=>m.spec.hit).map(m=>{
    const h=m.spec.hit,p=m.type==='transform'?R_.pose(m.spec,track(m).p):null,x=h.x??p?.x??centre(m)[0],y=h.y??p?.y??centre(m)[1];
    const action=h.action||(m.stops.length===2?'toggle':'next'),isStop=m.stops.some(s=>s.id===action);
    const out={id:'mech-'+m.id,label:m.spec.name||m.id,x,y,...(h.w?{w:h.w,h:h.h}:{r:h.r??40}),click:()=>h.stops?act(m.id,'set',clickStop(m).id,{source:'player'}):act(m.id,isStop?'set':action,isStop?action:undefined,{source:'player'})};
    if(h.drag&&m.type==='transform'){
     const mot=[].concat(m.spec.motion||[]).find(k=>k.kind==='path'||k.kind==='slide');
     if(mot){
      const proj=(px,py)=>{
       if(mot.kind==='slide'){const[dx,dy]=mot.by||[0,0],l2=dx*dx+dy*dy;return l2?Math.max(0,Math.min(1,((px-(m.spec.x||0))*dx+(py-(m.spec.y||0))*dy)/l2)):0}
       const pts=mot.points,lens=[];let total=0;
       for(let i=1;i<pts.length;i++){const l=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);lens.push(l);total+=l}
       let bestD=1e18,bestP=0,acc=0;
       for(let i=0;i<lens.length;i++){
        const[ax,ay]=pts[i],[bx,by]=pts[i+1],dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy||1;
        const u=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/l2)),d=Math.hypot(px-(ax+dx*u),py-(ay+dy*u));
        if(d<bestD){bestD=d;bestP=total?(acc+lens[i]*u)/total:0}acc+=lens[i];
       }
       return bestP;
      };
      let dragP=null;
      out.drag={
       start(){const tr=track(m);tr.dragging=true;dragP=tr.p},
       move(_dx,_dy,px,py){if(stateOf(m).locked)return;const v=proj(px,py),tr=track(m);tr.dragging=true;dragP=v;tr.p=tr.from=tr.to=v;tr.u=1;requestFrame()},
       end(_dx,_dy,px,py){
        const tr=track(m);tr.dragging=false;
        if(stateOf(m).locked){dragP=null;return}
        const v=proj(px,py);dragP=null;
        let near=m.stops[0],best=1e9;for(const s of m.stops){const d=Math.abs(s.at-v);if(d<best){best=d;near=s}}
        tr.p=v;tr.from=v;tr.to=near.at;tr.u=0;
        act(m.id,'set',near.id,{source:'player'});requestFrame();
       },
       cancel(){const tr=track(m);tr.dragging=false;if(dragP==null)return;dragP=null;const g=goalOf(m);tr.from=tr.p;tr.to=g;tr.u=0;requestFrame()}
      };
     }
    }
    return out;
   }),
   dmObjects:()=>mine().filter(m=>m.spec.dm!==false).map(m=>dmRow(m)),
   layers:{terrain:()=>overlayItems(host,'terrain'),architecture:()=>overlayItems(host,'architecture'),furniture:()=>overlayItems(host,'furniture'),overhead:()=>overlayItems(host,'overhead')}
  };
  if(opts.sprites)out.sprites=Object.fromEntries(specs.flatMap(s=>{
   const list=[];
   if(s.type==='transform'&&s.asset&&!s.sprite)list.push(['mech:'+s.id,()=>mechanismSprite({asset:s.asset,part:s.part,options:s.options,size:s.size})]);
   if(s.type==='lights'&&s.asset&&!s.sprite){list.push(['mech:'+s.id,()=>mechanismSprite({asset:s.asset,part:s.part,options:s.options,size:s.size})]);if(s.offOptions)list.push(['mech:'+s.id+':off',()=>mechanismSprite({asset:s.asset,part:s.part,options:{...s.options,...s.offOptions},size:s.size})])}
   if(s.type==='transform'&&s.chains?.length)list.push(['mech:chain',()=>mechanismSprite({asset:'linkedChain',part:'run'})]);
   if((s.type==='liquid'||s.type==='aura')&&(s.region||s.room))list.push(['mech:'+s.id+':mask',()=>mechanismMask({region:s.region||{rects:shapeOf(CFG.rooms.find(r=>r.id===(s.room||host)))},soft:s.soft??(s.type==='aura'?18:4)})]);
   return list;
  }));
  return out;
 }
 function overlayItems(host,layer){
  const st=roomState(host);
  return [...OVERLAYS.values()].filter(o=>o.host===host&&(o.layer||'terrain')===layer&&st?.overlays?.[o.id]).map(o=>({id:'overlay-'+o.id,sprite:o.sprite,x:o.x,y:o.y,rot:o.rot||0,...(o.w?{w:o.w,h:o.h}:{})}));
 }
 /* ---- DM ---- */
 const verbOf=(m,to)=>to.verb||(m.type==='transform'?'Move to '+to.label.toLowerCase():'Set '+to.label.toLowerCase());
 /* hit.stops: the stops a click alternates between; from any other stop it goes to the first of them */
 const clickStop=m=>{const l=m.spec.hit.stops,id=l[(l.indexOf(stateOf(m).at)+1)%l.length];return m.stops.find(s=>s.id===id)};
 function dmRow(m){
  const st=stateOf(m),cur=m.stops.find(s=>s.id===st.at),i=m.stops.indexOf(cur),[x,y]=centre(m);
  const nextStop=m.spec.hit?.stops?clickStop(m):m.stops.length===2?m.stops[1-i]:m.stops[Math.min(m.stops.length-1,i+1)]===cur?m.stops[0]:m.stops[i+1];
  const modified=st.at!==R_.startOf(m.spec)||!!st.locked!==!!m.spec.locked;
  const b=m.type==='transform'?null:R_.regionBox(regionOf(m));
  return{id:'mech:'+m.id,mechId:m.id,name:m.spec.name||m.id,x,y,size:b?[b[2]-b[0],b[3]-b[1]]:m.spec.size||[60,60],rot:m.type==='transform'?R_.pose(m.spec,goalOf(m)).rot:0,
   layer:m.spec.layer&&m.spec.layer!=='overhead'?m.spec.layer:R_.TYPES[m.type].layer,kind:m.type,cmdRoom:m.host,modified,hitIds:m.spec.hit?['mech-'+m.id]:[],
   status:cur.label+(st.locked?' · locked':''),tone:st.locked?'accent':modified?'warn':'',
   effects:m.type==='liquid'&&m.preset.interactions?.hazard?[m.preset.name]:[],
   inspect:inspect(m),
   actions:st.locked?[{cmd:'mech:unlock:'+m.id,label:'Unlock',primary:true}]:[{cmd:'mech:set:'+m.id+':'+nextStop.id,label:verbOf(m,nextStop),primary:true,active:i>0}]};
 }
 function describeOut(o){
  const k=R_.OUTPUTS.find(x=>o[x]!==undefined),w=o.when?' (if '+[].concat(o.when).map(c=>Object.entries(c).map(([a,b])=>a+' '+b).join(' ')).join(', ')+')':'';
  if(k==='mech')return o.mech+' '+(o.action||(o.stop!==undefined?'set':'toggle'))+(o.stop?' '+o.stop:'')+w;
  return k+' '+(typeof o[k]==='string'?o[k]:'')+w;
 }
 function inspect(m){
  const st=stateOf(m),rows=[['Type',m.type+(m.preset?.name?' · '+m.preset.name:'')],['State',m.stops.find(s=>s.id===st.at).label+(st.locked?', locked':'')],['Stops',m.stops.map(s=>s.label).join(' · ')]];
  const req=m.spec.requires;if(req)rows.push(['Requires',(Array.isArray(req)?req:Object.values(req).flat()).map(c=>Object.entries(c).map(([a,b])=>a+' '+b).join(' ')).join('; ')]);
  if(m.inputs.length)rows.push(['Triggered by',m.inputs.join('; ')]);
  const outs=R_.outputs(m.spec);if(outs.length)rows.push(['Outputs',outs.map(([ev,o])=>ev+' → '+describeOut(o)).join('; ')]);
  if(m.preset?.interactions)rows.push(['Interactions',Object.entries(m.preset.interactions).map(([k,v])=>k+(v===true?'':': '+[].concat(v).join('/'))).join(', ')]);
  return{name:m.spec.name||m.id,rows,summary:m.spec.note||''};
 }
 if(typeof DM_ACTIONS==='object')DM_ACTIONS.register(target=>{
  const id=target?.object?.mechId;const m=id&&REG.get(id);if(!m)return[];
  const st=stateOf(m),out=[];
  for(const s of m.stops)if(s.id!==st.at)out.push({label:verbOf(m,s),group:'Mechanism',disabled:!!st.locked,run:()=>act(m.id,'set',s.id)});
  out.push(st.locked?{label:'Unlock',group:'Mechanism',run:()=>act(m.id,'unlock')}:{label:'Lock',group:'Mechanism',run:()=>act(m.id,'lock')});
  if(st.at!==R_.startOf(m.spec)||!!st.locked!==!!m.spec.locked)out.push({label:'Return to start',group:'Mechanism',run:()=>act(m.id,'reset')});
  if(typeof dmShowInspect==='function'&&DM&&!DM.closed&&target.doc===DM.document)out.push({label:'Inspect',group:'Details',run:()=>dmShowInspect(inspect(m))});
  return out;
 });
 if(typeof CORE==='object')Object.assign(CORE,{
  mech(action,id,arg){act(String(id),action,arg===undefined?undefined:String(arg))},
  scenestate(id){SCENE_STATES.command(id)}
 });
 const list=floor=>[...REG.values()].filter(m=>!floor||floorOf(m.host)===floor).map(m=>({id:m.id,type:m.type,host:m.host,floor:floorOf(m.host),...stateOf(m),stops:m.stops.map(s=>s.id)}));
 return Object.freeze({hooks,register,act,on,emit,list,validateAll,
  state:id=>{const m=REG.get(id);return m?{...stateOf(m)}:null},
  pose:id=>{const m=REG.get(id);return m?.type==='transform'?R_.pose(m.spec,track(m).p):null},
  level:id=>{const m=REG.get(id);return m?track(m).p:null},
  get:id=>REG.get(id)?.spec||null,
  overlay:id=>read.overlay(id),
  setOverlay(id,show){const tx=newTx('Overlay '+id,'DM');setOverlay(tx,id,show);return commit(tx)},
  problems:()=>({errors:[...PROBLEMS.errors],warnings:[...PROBLEMS.warnings],runtime:[...PROBLEMS.runtime]}),
  trace:()=>TRACE.slice(),
  internals:{read,touch,setPath,newTx,commit,run,stateOf,settleObjects,OVERLAYS,REG}
 });
})();
/* A scripted room (dungeon.js) gains its declared mechanisms and overlays: rooms:[withMechanisms({id,...,mechanisms:[...]})] */
function withMechanisms(r){
 const {mechanisms=[],overlays=[],...own}=r;
 const h=BWB_MECH.hooks(r.id,mechanisms,{sprites:true,overlays});
 const sprites={...(h.sprites||{}),...(own.sprites||{})};delete h.sprites;
 return {...joinHooks([h,own]),sprites};
}

/* ---- scene states: named configurations of a place, made of incremental overrides ----------------
   CFG.scenes (adventure.json "scenes"): the first is the base, authored as the map is; each other names only what changes.
   Applying one changes only keys some scene names (mechanisms, ENV objects, overlays). A key that play changed since the
   last scene set it is kept, not reset. Fog, the log, spells and anything no scene names are never touched. One undo step. */
const SCENE_STATES=window.SCENE_STATES=(()=>{
 const R_=MECH_RULES,I=()=>BWB_MECH.internals;
 let pending=null;
 const scenes=()=>Array.isArray(CFG?.scenes)?CFG.scenes:[];
 const byId=id=>scenes().find(s=>s.id===id);
 const json=v=>JSON.stringify(v??null);
 /* every key some scene names: [{key,kind,id,host}] */
 function owned(){
  const keys=new Map();
  for(const s of scenes())for(const[kind,map]of Object.entries(s.set||{}))for(const id of Object.keys(map)){
   const key=kind+':'+id;if(keys.has(key))continue;
   let host=null;
   if(kind==='mechanisms')host=I().REG.get(id)?.host;
   else if(kind==='objects')host=typeof ENV==='object'?ENV.object(id)?.host:null;
   else if(kind==='overlays')host=I().OVERLAYS.get(id)?.host;
   if(host)keys.set(key,{key,kind,id,host});
  }
  return[...keys.values()];
 }
 const value=(k,v)=>k.kind==='mechanisms'?(typeof v==='string'?{at:v}:{at:v.stop??R_.startOf(I().REG.get(k.id).spec),locked:v.locked}):k.kind==='objects'?(typeof v==='string'?v:v.s):!!v;
 function base(k){
  if(k.kind==='mechanisms'){const s=I().REG.get(k.id).spec;return{at:R_.startOf(s),locked:!!s.locked}}
  return k.kind==='objects'?'intact':false;
 }
 function current(k){
  if(k.kind==='mechanisms'){const s=I().stateOf(I().REG.get(k.id));return{at:s.at,locked:!!s.locked}}
  if(k.kind==='objects')return ENV.object(k.id).state().s;
  return !!roomState(k.host).overlays?.[k.id];
 }
 const same=(k,a,b)=>k.kind==='mechanisms'?a.at===b.at&&(a.locked===undefined||b.locked===undefined||!!a.locked===!!b.locked):json(a)===json(b);
 const record=host=>roomState(host)?.sceneState||null;
 /* the scene applied most recently, or the base */
 function active(){
  let best=null;for(const r of CFG.rooms){const s=record(r.id);if(s&&(!best||s.at>best.at))best=s}
  return best&&byId(best.id)?best.id:scenes()[0]?.id??null;
 }
 const label=k=>{
  if(k.kind==='mechanisms'){const s=I().REG.get(k.id).spec;return s.name||k.id}
  if(k.kind==='objects'){const o=ENV.object(k.id);return o?.name||k.id}
  return 'Artwork '+k.id;
 };
 const show=(k,v)=>k.kind==='mechanisms'?(I().REG.get(k.id).spec.stops?R_.stops(I().REG.get(k.id).spec).find(s=>s.id===v.at)?.label:v.at)+(v.locked?', locked':''):k.kind==='objects'?v:(v?'shown':'hidden');
 /* what applying a scene would do: changes, and keys kept because play changed them */
 function preview(id){
  const s=byId(id);if(!s)return null;
  const changes=[],kept=[];
  for(const k of owned()){
   const explicit=s.set?.[k.kind]&&Object.hasOwn(s.set[k.kind],k.id);
   const want=explicit?value(k,s.set[k.kind][k.id]):base(k),now=current(k);
   const last=record(k.host)?.set?.[k.key];
   if(!explicit){
    if(last===undefined)continue;                              // no scene has set it: play owns it
    if(!same(k,now,value(k,last))){if(!same(k,now,want))kept.push({key:k.key,label:label(k),now:show(k,now)});continue}
   }
   if(!same(k,now,{...want,locked:want.locked??now.locked}))changes.push({key:k.key,k,label:label(k),from:show(k,now),to:show(k,want),want});
   else changes.push({key:k.key,k,label:label(k),from:show(k,now),to:show(k,want),want,unchanged:true});
  }
  return{id,name:s.name||id,changes:changes.filter(c=>!c.unchanged),settled:changes,kept};
 }
 function apply(id,opts={}){
  const pv=preview(id);if(!pv)return null;
  const tx=I().newTx('Scene: '+pv.name,opts.source||'DM'),touched=new Set();
  for(const c of pv.settled){
   const k=c.k;touched.add(k.host);
   if(k.kind==='mechanisms'){
    const m=I().REG.get(k.id),st=I().stateOf(m),locked=c.want.locked??st.locked;
    if(st.at!==c.want.at||!!st.locked!==!!locked)I().touch(tx,k.host,['mech',k.id],()=>{st.at=c.want.at;st.locked=!!locked;st.quiet=1});
   }else if(k.kind==='objects'){
    const ob=ENV.object(k.id);if(ob.state().s!==c.want)I().touch(tx,k.host,['env','o',k.id],()=>{Object.assign(ob.state(),{s:c.want,f:0,b:0,o:0,disc:c.want==='discovered'?1:ob.state().disc||0})});
   }else{
    const st=roomState(k.host);if(!!st.overlays?.[k.id]!==!!c.want)I().touch(tx,k.host,['overlays',k.id],()=>{st.overlays??={};st.overlays[k.id]=!!c.want});
   }
  }
  // each room remembers what this scene set, so the next one can tell play from narrative
  const at=Date.now(),first=CFG.rooms[0].id;
  for(const host of new Set([...touched,first,...owned().map(k=>k.host)])){
   const set=Object.fromEntries(pv.settled.filter(c=>c.k.host===host).map(c=>[c.key,c.k.kind==='mechanisms'?c.want.at:c.want]));
   I().touch(tx,host,['sceneState'],()=>{roomState(host).sceneState={id,at,set}});
  }
  tx.trail.push({id:'scene:'+id,from:active(),to:id,cause:tx.source});tx.quiet=true;
  const res=I().commit(tx);
  I().settleObjects([...tx.patch.values()]);
  BWB_MECH.emit('scene:'+id,{type:'scene',id,changes:pv.changes.map(c=>c.key),kept:pv.kept.map(c=>c.key)});
  return{...res,changes:pv.changes.map(({key,from,to})=>({key,from,to})),kept:pv.kept};
 }
 /* DM: one row of buttons in the Environment tab; applies immediately (Undo in Session reverses it) */
 function command(id){
  if(id===active()&&!preview(id)?.changes.length)return;
  apply(id);
 }
 function dmHtml(){
  const list=scenes();if(list.length<2)return'';
  const cur=active();
  return '<div class="bwb-group"><div class="bwb-env-row"><span class="bwb-env-label">Scene</span>'+list.map(s=>btn('scenestate:'+s.id,dmEscape(s.name||s.id),cur===s.id,cur===s.id?'bwb-env-on':'')).join('')+'</div></div>';
 }
 return Object.freeze({list:()=>scenes().map(s=>({id:s.id,name:s.name||s.id})),active,preview:id=>{const p=preview(id);return p&&{id:p.id,name:p.name,changes:p.changes.map(({key,from,to})=>({key,from,to})),kept:p.kept}},apply,command,dmHtml,owned:()=>owned().map(({key,host})=>({key,host}))});
})();
