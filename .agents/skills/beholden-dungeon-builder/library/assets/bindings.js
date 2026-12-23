/* Catalog bindings for the existing painter, reusable cache and room sprite callbacks. */
const ASSET_PARTS=new Map(), ASSET_FIXTURES=new Map(), ASSET_OCCLUDERS=new Map();
const artworkDiagnostics=new Set(), artworkPlacement=new Set(['rot','scale','v','unique']);
function artworkWarning(message){
 if(artworkDiagnostics.has(message)||artworkDiagnostics.size>=128)return;
 artworkDiagnostics.add(message);console.warn(message);
}
function artworkTransform(id,o,n){
 const parsed={...o};
 for(const [key,valid,expected] of [
  ['scale',v=>Number.isFinite(v)&&v>0,'a finite number greater than zero'],
  ['rot',Number.isFinite,'a finite angle in radians'],
  ['v',v=>Number.isInteger(v)&&v>=0&&v<n,`an integer from 0 to ${n-1}`],
  ['unique',v=>typeof v==='boolean','a boolean']
 ]){
  if(o[key]===undefined||valid(o[key]))continue;
  artworkWarning(`Artwork ${id}.${key}: expected ${expected}; ignoring the invalid placement option.`);
  delete parsed[key];
 }
 return parsed;
}
function registerAssetPart(id,part,factory){
 const key=id+'.'+part;
 if(ASSET_PARTS.has(key))throw Error('Duplicate artwork component '+key);
 ASSET_PARTS.set(key,factory);
}
function registerScenicProp(id,spec){
 if(Object.hasOwn(PROPS,id))throw Error('Duplicate artwork '+id);
 PROPS[id]=spec.make;
 const {n,box,turn,vary,mirror,shade,sizeBy,free}=spec;
 reusableProp(id,{n:n??4,box,turn:turn??0,vary:vary??0,mirror:!!mirror,shade:shade??[2,6],sizeBy,free});
 for(const [name,part] of Object.entries(spec.sprites||{}))registerAssetPart(id,name,o=>()=>part.make(o));
 if(spec.flames||spec.glows||spec.smoke)ASSET_FIXTURES.set(id,{flames:spec.flames,glows:spec.glows,smoke:spec.smoke});
}
function registerAssembly(_category,id,_name,_description,finishes,parts){
 for(const [name,box,_motion,make] of parts){
  const key=id+'.'+name;
  reusable(key,{box,n:finishes.length,shade:null,key:()=>({}),make:(L,_,i)=>make(L,i)});
  registerAssetPart(id,name,o=>()=>{
   const index=Math.max(0,finishes.indexOf(o.variant));
   const v=variant(key,{},index);
   return spriteLayer(...box,L=>{L.a.drawImage(v.a,...v.box);L.m.drawImage(v.m,...v.box)});
  });
 }
}
function assetOptions(a,o){
 const options={};
 for(const [key,value] of Object.entries(o)){
  if(value!==undefined&&!Object.hasOwn(a.parameters,key)&&!artworkPlacement.has(key))
   artworkWarning(`Artwork ${a.id}: unsupported option "${key}". See library/manifest.json.`);
 }
 for(const [key,domain] of Object.entries(a.parameters)){
  const input=o[key];
  let value=domain.default, expected;
  if(input!==undefined){
   if(domain.kind==='scale'){
    if(Number.isFinite(input)&&input>0)value=input;
    else expected='a finite number greater than zero';
   }else if(domain.kind==='bounded'){
    if(Number.isFinite(input)&&input>=domain.min&&input<=domain.max&&(!domain.integer||Number.isInteger(input)))value=input;
    else expected=`${domain.integer?'an integer':'a finite number'} from ${domain.min} to ${domain.max}`;
   }else{
    const keyOfValue=canonicalArtworkOptions(input);
    const match=domain.values.findIndex(v=>canonicalArtworkOptions(v)===keyOfValue);
    if(match>=0)value=domain.values[match];
    else expected=domain.values.map(v=>JSON.stringify(v)).join(', ');
   }
  }
  if(expected)artworkWarning(`Artwork ${a.id}.${key}: expected ${expected}; using default ${JSON.stringify(domain.default)}.`);
  if(value!=null&&!(domain.useGeneratorDefault&&value===domain.default))options[key]=value;
 }
 return options;
}
function bindAssetCatalog(entries){
 for(const a of entries){
  if(a.type!=='prop')continue;
  const paint=PROPS[a.id],kind=REUSE.kinds[a.id];
  if(!paint||!kind)throw Error('Missing artwork registration '+a.id);
  kind.options=o=>({...assetOptions(a,o),...Object.fromEntries(Object.entries(artworkTransform(a.id,o,kind.n)).filter(([k])=>artworkPlacement.has(k)))});
  const make=kind.make,size=kind.size,box=kind.box;
  kind.key=o=>Object.fromEntries(Object.entries(assetOptions(a,o)).filter(([k])=>a.parameters[k].kind!=='scale'));
  kind.make=(L,o,i)=>make(L,assetOptions(a,o),i);
  if(size)kind.size=o=>size(assetOptions(a,o));
  kind.box=o=>{
   const opts=assetOptions(a,o),base=typeof box==='function'?box(opts):box,[w,h]=typeof base==='number'?[base,base]:base;
   const growth=k=>a.parameters[k]?.kind==='bounded'?Math.max(1,opts[k]/a.parameters[k].default):1;
   const radius=growth('r');
   return [Math.ceil(w*radius*growth('w')),Math.ceil(h*radius*growth('h'))];
  };
 }
}
/* Place one assembly component. x/y are that component's centre; offsets are in the manifest. */
function paintAssetPart(L,id,part,x,y,o={}){
 id=canonicalArtworkId(id);part=canonicalArtworkId(part);
 const a=ASSET_CATALOG.get(id),key=id+'.'+part,K=REUSE.kinds[key];
 if(a?.type!=='assembly'||!K)throw Error('Unknown assembly component '+key);
 const index=a.parameters.variant.values.indexOf(assetOptions(a,o).variant);
 const {rot,scale}=artworkTransform(id,o,K.n);
 stamp(L,key,x,y,{rot,scale,v:index});
 // masonry that belongs to the part blocks light and sight, as the wall around it does
 if(SIGHT.rec&&ASSET_OCCLUDERS.has(key)){
  const c=Math.cos(rot||0)*(scale||1),s=Math.sin(rot||0)*(scale||1);
  for(const [ax,ay,bx,by] of ASSET_OCCLUDERS.get(key))SIGHT.walls.push([x+ax*c-ay*s,y+ax*s+ay*c,x+bx*c-by*s,y+bx*s+by*c]);
 }
}
/* Assign the returned callback to room.sprites. The engine owns its texture lifetime. */
function assetSprite(id,part,o={}){
 id=canonicalArtworkId(id);part=canonicalArtworkId(part);
 const a=ASSET_CATALOG.get(id),f=ASSET_PARTS.get(id+'.'+part);
 if(!a||!f)throw Error('Unknown artwork sprite '+id+'.'+part);
 const opts=assetOptions(a,o);
 return ()=>{
  const before=seed;
  try{reseed(hashText(id+'.'+part));return f(opts)()}
  finally{seed=before}
 };
}
/* Fixture points are room-owned light/flame/smoke inputs in world coordinates. */
function assetFixturePoints(id,type,x,y,o={}){
 id=canonicalArtworkId(id);
 const a=ASSET_CATALOG.get(id),fixture=ASSET_FIXTURES.get(id);
 if(!a||!['flames','glows','smoke'].includes(type)||!fixture?.[type])return [];
 const c=Math.cos(o.rot||0),s=Math.sin(o.rot||0),scale=o.scale||1;
 return fixture[type](assetOptions(a,o)).map(([px,py,...data])=>[
  x+(px*c-py*s)*scale,y+(px*s+py*c)*scale,...data
 ]);
}
