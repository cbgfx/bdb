/* Modular authors share the normal room model. Static paint sources are bounded, individually seeded and ordered by layer. */
function modularPainter(parts){
 return function* (L){
  const view=L.artBounds||viewOf(L);
  for(const [bounds,seed,paint,data] of parts){
   if(view&&(bounds[0]+bounds[2]<=view[0]||bounds[1]+bounds[3]<=view[1]||bounds[0]>=view[2]||bounds[1]>=view[3]))continue;
   const clip=box(...bounds);
   for(const c of [L.a,L.m]){c.save();c.clip(clip)}
   const firstWall=SIGHT.walls.length,plan=L.plan;
   // A modular chunk may skip earlier painters. Their legacy region indices cannot be shared.
   L.plan=null;
   try{
    reseed(seed);paint(L,data);
    if(SIGHT.rec){
     const [x,y,w,h]=bounds;
     const inside=(a,b)=>a>=x-.001&&a<=x+w+.001&&b>=y-.001&&b<=y+h+.001;
     for(let i=firstWall;i<SIGHT.walls.length;i++){
      const [ax,ay,bx,by]=SIGHT.walls[i];
      if(!inside(ax,ay)||!inside(bx,by))throw Error('Static wall escapes artwork bounds '+bounds.join(', '));
     }
    }
   }
   finally{L.plan=plan;L.a.restore();L.m.restore()}
   yield;
  }
 };
}
/* A package carries prepared artwork instead of painters */
const preparedOnly=()=>{throw Error('This artwork is missing from the adventure package')};
/* ---- rooms declared in JSON ------------------------------------------------------
   room.json may name working fixtures (assemblies), destructible objects and lamps; they need no logic.js.
   scripts/adventure.mjs prepares their artwork under the names used here. */
const DECLARED_ASSEMBLIES={hearth:o=>hearthAssembly(o)};
function declaredObject(o){
 const {asset,options={}}=o;
 if(o.kind==='window'||o.kind==='wall'||o.kind==='secretDoor')return {...o,...options};
 return {...o,paint:o.kind==='door'?ENV_ART.fromSprite(assetSprite(asset,o.part||'leaf',options))
  :o.part?L=>paintAssetPart(L,asset,o.part,0,0,options):L=>place(L,asset,0,0,options)};
}
function declaredSprite({object,state,decal}){
 if(decal!==undefined)return ENV_ART.decals([decal.split(':')[2]])[decal]();
 const o=declaredObject(object);
 return ENV_ART.sprites({...o,physical:ENV_MATERIALS.resolve(o)})[`env:${o.id}:${state}`]();
}
function declaredHooks(meta){
 const list=[];
 if(meta.objects?.length)list.push(ENV.set({host:meta.id,objects:meta.objects.map(declaredObject),...(meta.spreadRadius?{spreadRadius:meta.spreadRadius}:{})}).room());
 if(meta.lamps?.length)list.push({
  animating:()=>false,
  environmentLights(){for(const l of meta.lamps)light(l.x,l.y,l.z??74,l.radius??420,l.color??[1,.6,.28],(l.power??1.3)*.86*torch)},
  atmosphere(t,dt){meta.lamps.forEach((l,i)=>{if(l.flame)flame(l.x,l.y,i*3.1,t,dt,l.flame===true?1:l.flame)})}
 });
 // mechanisms and scene-state overlays: their artwork and masks are prepared by the compiler under mech:<id>
 if(meta.mechanisms?.length||meta.overlays?.length)list.push(BDB_MECH.hooks(meta.id,meta.mechanisms||[],{overlays:meta.overlays||[]}));
 return list;
}
/* joinHooks (several sources of hooks for one room) lives in engine/mechanisms.js, which every page loads */
function modularRoom(meta,hooks,sprites,notes,lazySprites={}){
 const {assemblies=[]}=meta;meta={...meta};delete meta.assemblies;
 if(typeof BDB_COMPILER==='undefined'){
  const declared=declaredHooks(meta).map(({sprites,lazySprites,...h})=>h);
  if(declared.length)hooks=joinHooks([...declared,hooks]);
  if(assemblies.length)hooks={...hooks,assemblies:[...assemblies.map(o=>{
   const make=DECLARED_ASSEMBLIES[o.type];if(!make)throw Error('Room '+meta.id+' names an unknown assembly: '+o.type);return make(o)}),...(hooks.assemblies||[])]};
 }
 for(const key of ['id','floor','area','shape','paint','sprites','lazySprites']){
  if(Object.hasOwn(hooks,key))throw Error('Room '+meta.id+' declares '+key+' in adventure.json or its artwork files');
 }
 return {state:()=>({}),...hooks,...meta,sprites,...(Object.keys(lazySprites).length?{lazySprites}:{}),...(notes===null?{}:{dmNotes:notes}),modular:true};
}

/* Merge independent object defaults by stable authored ID, including newly added objects. */
function mergeModularState(defaults,saved){
 const merged={...defaults,...saved};
 if(defaults.objects){
  merged.objects=Object.fromEntries(Object.entries(defaults.objects).map(([id,state])=>{
   const prior=saved?.objects?.[id];
   return [id,prior&&typeof prior==='object'&&!Array.isArray(prior)?{...state,...prior}:state];
  }));
 }
 return merged;
}
