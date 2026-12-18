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
function modularRoom(meta,hooks,sprites,notes,lazySprites={}){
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
