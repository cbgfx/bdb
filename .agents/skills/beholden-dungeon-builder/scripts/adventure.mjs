import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

export const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const validId = /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/;
const boundsOK = box => Array.isArray(box) && box.length === 4 && box.every(Number.isFinite) && box[2] > 0 && box[3] > 0;
const fail = message => { throw Error('adventure.json: '+message) };
const read = file => fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
const passes = ['terrain','architecture','furniture'];

function index(items, label) {
 if (!Array.isArray(items)) fail(label+' must be an array');
 const found = new Map();
 for (const item of items) {
  if (typeof item?.id !== 'string' || !validId.test(item.id) || Object.hasOwn(Object.prototype,item.id) || found.has(item.id)) {
   fail('invalid or duplicate '+label+' ID '+item?.id);
  }
  found.set(item.id,item);
 }
 return found;
}
function source(folder, file, extension) {
 if (typeof file !== 'string' || !validId.test(path.basename(file,extension)) || file !== path.basename(file) || !file.endsWith(extension)) {
  fail('expected a local '+extension+' filename in '+folder);
 }
 return read(path.join(folder,file));
}
function providedData(owner,folder){
 if(owner.data!==undefined&&owner.dataFile!==undefined)fail('choose data or dataFile for '+owner.id);
 return owner.dataFile===undefined?owner.data:JSON.parse(source(folder,owner.dataFile,'.json'));
}
function layout([w,h]) {
 const tiled = w*h > 1920*1080 || Math.max(w,h)>1920;
 let q=2;
 if (tiled) while (Math.max(w,h)*q>2048) q/=2;
 return {w,h,q,tiled};
}
const without = (obj,keys) => Object.fromEntries(Object.entries(obj).filter(([key])=>!keys.includes(key)));

/* ---- rooms declared in JSON: placements, assemblies and objects name canonical assets; their artwork is prepared here ---- */
const skill=name=>read(fileURLToPath(new URL('../'+name,import.meta.url)));
let materials,catalog,rules;
/* the engine's own mechanism rules (engine/mechanisms.js, the part before its runtime), so build and play agree */
export function mechanismRules(){
 rules??={rules:vm.runInNewContext(skill('engine/mechanisms.js').split('/* ---- runtime')[0]+';MECH_RULES'),
  liquids:Object.keys(JSON.parse(skill('library/liquids.json')).presets),atmospheres:Object.keys(JSON.parse(skill('library/atmospheres.json')).presets),tints:Object.keys(JSON.parse(skill('library/atmospheres.json')).tints||{})};
 return rules;
}
function canonical(){
 // the engine's own rules decide which damage states exist, so the compiler and the runtime cannot disagree
 materials??=vm.runInNewContext(`const CANONICAL_MATERIALS=${skill('library/materials.json')};const CANONICAL_ASSET_MATERIALS=${skill('library/asset-materials.json')};${skill('engine/env.js').split('const ENV_ART=')[0]};ENV_MATERIALS`);
 catalog??=new Map(JSON.parse(skill('library/manifest.json')).assets.map(a=>[a.id,a]));
 return {materials,catalog};
}
const DECLARED_SPRITE='return declaredSprite(data);';
/* one object in the form every copy shares: the artwork of thirty chairs is prepared, stored and uploaded once */
export function objectRecipe(o){
 const {catalog}=canonical(),a=catalog.get(o.asset);
 if(!a)fail('unknown asset '+o.asset);
 const kind=o.kind||'furniture',part=o.part||(kind==='door'?'leaf':undefined),size=o.size||a.components.find(c=>c.id===part)?.dimensions||a.dimensions;
 return JSON.parse(JSON.stringify({id:'shared',asset:o.asset,kind,part:o.part,options:o.options||{},size,
  materials:o.materials,componentMasks:o.componentMasks,shineKeeps:o.shineKeeps,protection:o.protection==='indestructible'?o.protection:undefined,
  breaks:o.breaks,allowForceBurn:o.allowForceBurn,allowForceBreak:o.allowForceBreak,w:o.w,len:o.len,tone:o.tone,breach:o.breach,stub:o.stub,debrisSide:o.debrisSide,variant:o.variant,below:o.below,hole:o.hole,fallDir:o.fallDir}));
}
export function objectStates(recipe){
 const {materials}=canonical(),physical=materials.resolve(recipe);
 return {burns:physical.flammability>=2,states:materials.states(recipe.kind).filter(s=>materials.reachable({...recipe,physical},s)),made:s=>materials.made(recipe.kind,s)};
}
function declared(r,known,rooms){
 const parts=[],sprites=[],assets=new Set(),{catalog}=canonical(),listed=(key)=>{const v=r[key]??[];if(!Array.isArray(v))fail(`${key} of room ${r.id} must be an array`);return v};
 const point=(o,what)=>{if(!Number.isFinite(o.x)||!Number.isFinite(o.y))fail(`${what} in room ${r.id} needs x and y`)};
 for(const [i,p] of listed('placements').entries()){
  const a=catalog.get(p.asset);if(!a)fail(`room ${r.id} places an unknown asset ${p.asset}`);point(p,'placement '+p.asset);assets.add(p.asset);
  const part=p.part&&a.components.find(c=>c.id===p.part);if(p.part&&!part)fail(`${p.asset} has no part ${p.part}`);
  const [w,h]=part?.dimensions||a.dimensions,o={...p.options,...(p.rot!==undefined?{rot:p.rot}:{}),...(p.scale!==undefined?{scale:p.scale}:{})};
  const reach=Math.hypot(Math.max(w,o.w||0,2*(o.r||0)),Math.max(h,o.h||0,o.d||0,2*(o.r||0)))/2*(p.scale||1)+60;
  parts.push({id:'placement-'+i,pass:p.pass||'furniture',bounds:[p.x-reach,p.y-reach,2*reach,2*reach],data:{...p,options:o},
   code:'data.part?paintAssetPart(L,data.asset,data.part,data.x,data.y,data.options):place(L,data.asset,data.x,data.y,data.options);'});
 }
 for(const a of listed('assemblies')){
  if(a.type!=='hearth')fail(`room ${r.id} names an unknown assembly ${a.type}`);point(a,'hearth');
  const id=a.id||'fireplace',reach=Math.hypot(a.w||150,a.d||70)+60;
  parts.push({id:'assembly-'+id,pass:'furniture',bounds:[a.x-reach,a.y-reach,2*reach,2*reach],data:a,code:'hearthAssembly(data).paint(L);'});
  for(const name of [id+'_coals',...(a.chimney?[id+'_chimney']:[])])sprites.push({id:name,lazy:false,code:'return hearthAssembly(data.o).sprites()[data.name]();',data:{o:a,name}});
 }
 let burns=false;
 const objects=listed('objects').map(o=>{
  if(typeof o.id!=='string'||!validId.test(o.id)||known.has(o.id))fail('invalid or duplicate object ID '+o.id);
  known.add(o.id);const recipe=objectRecipe(o),s=objectStates(recipe);burns||=s.burns;assets.add(o.asset);
  if(!o.line)point(o,'object '+o.id);
  for(const state of s.states)sprites.push({id:`env:${o.id}:${state}`,lazy:state!=='intact',...(s.made(state)?{made:true}:{}),code:DECLARED_SPRITE,data:{object:recipe,state}});
  return {name:catalog.get(o.asset).name,...o,kind:recipe.kind,size:recipe.size};
 });
 if(burns)for(let v=0;v<4;v++)sprites.push({id:`env:decal:scorch:${v}`,lazy:true,code:DECLARED_SPRITE,data:{decal:`env:decal:scorch:${v}`}});
 for(const l of listed('lamps'))point(l,'lamp');
 // mechanisms: the artwork a transform or a lights fixture names, the links of its chains, and the mask of a liquid or aura region, prepared once like any sprite
 const mechanisms=listed('mechanisms').map(m=>({...m}));
 for(const m of mechanisms){
  if(typeof m?.id!=='string'||!validId.test(m.id))fail(`room ${r.id} has a mechanism without a valid id`);
  if((m.type==='transform'||m.type==='lights')&&m.asset&&!m.sprite){
   const a=catalog.get(m.asset);if(!a)fail(`mechanism ${m.id} names an unknown asset ${m.asset}`);
   const part=m.part&&a.components.find(c=>c.id===m.part);if(m.part&&!part)fail(`${m.asset} has no part ${m.part}`);
   if(a.type==='assembly'&&!part)fail(`mechanism ${m.id}: ${m.asset} is an assembly; name its moving part`);
   assets.add(m.asset);
   sprites.push({id:'mech:'+m.id,lazy:false,code:'return mechanismSprite(data);',data:{asset:m.asset,part:m.part,options:m.options||{},size:m.size||part?.dimensions||a.dimensions}});
   if(m.type==='lights'&&m.offOptions)sprites.push({id:'mech:'+m.id+':off',lazy:false,code:'return mechanismSprite(data);',data:{asset:m.asset,part:m.part,options:{...m.options,...m.offOptions},size:m.size||part?.dimensions||a.dimensions}});
  }
  // chains are laid from the library linkedChain run, one sprite for the room
  if(m.type==='transform'&&m.chains?.length&&!sprites.some(s=>s.id==='mech:chain')){assets.add('linkedChain');sprites.push({id:'mech:chain',lazy:false,code:'return mechanismSprite(data);',data:{asset:'linkedChain',part:'run',options:{},size:catalog.get('linkedChain')?.components.find(c=>c.id==='run')?.dimensions}})}
  if((m.type==='liquid'||m.type==='aura')&&(m.region||m.room)){
   const owner=rooms.get(m.room||r.id);if(!owner)fail(`mechanism ${m.id} names an unknown room ${m.room}`);
   const region=m.region||{rects:owner.shape||[owner.area]};
   sprites.push({id:'mech:'+m.id+':mask',lazy:false,code:'return mechanismMask(data);',data:{region,soft:m.soft??(m.type==='aura'?18:4)}});
  }
 }
 const overlays=listed('overlays');
 for(const o of overlays){
  if(typeof o?.id!=='string'||!validId.test(o.id))fail(`room ${r.id} has an overlay without a valid id`);
  if(typeof o.sprite!=='string'||!(r.sprites||[]).some(sp=>sp.id===o.sprite))fail(`overlay ${o.id} names no sprite of room ${r.id}`);
  point(o,'overlay '+o.id);
 }
 if(objects.length)assets.add('brokenFurniture');   // what destroyed furniture is painted with
 return {parts,sprites,assets,objects,mechanisms,overlays};
}
export const sharedDecals=()=>[0,1,2,3].map(v=>({id:`env:decal:scorch:${v}`,code:DECLARED_SPRITE,data:{decal:`env:decal:scorch:${v}`}}));

/* A floor with "from":"<folder of another modular adventure>" is that adventure's own floor: its settings, artwork, rooms and the
   connections between them are read from there on every build, so the place has one source and both adventures show the same map.
   IDs stay as they are, because artwork is seeded by them. Connections that leave the floor are cut; borrowed rooms see no link for them. */
const SHAPES_ART=['size','art','data','dataFile','reuse'];
function borrow(cfg,dir){
 const homes=new Map(),folders=[],absent=new Map();
 for(const [i,f] of (Array.isArray(cfg.floors)?cfg.floors:[]).entries()){
  if(f?.from===undefined)continue;
  if(typeof f.from!=='string'||!f.from)fail('from of floor '+f.id+' must be the folder of another adventure');
  const home=path.resolve(dir,f.from),file=path.join(home,'adventure.json');
  if(home===path.resolve(dir))fail('floor '+f.id+' cannot be borrowed from its own adventure');
  if(!fs.existsSync(file)||fs.existsSync(path.join(home,'dungeon.js')))fail('floor '+f.id+' can only be borrowed from a modular adventure, and '+f.from+' has no adventure.json in use');
  const other=JSON.parse(read(file)),own=other.floors.find(x=>x.id===f.id);
  if(!own)fail(f.from+' has no floor '+f.id+'. Its floors: '+other.floors.map(x=>x.id).join(', '));
  if(own.from!==undefined)fail('floor '+f.id+' is itself borrowed there; borrow it from '+own.from+' of '+f.from);
  const fixed=SHAPES_ART.filter(k=>f[k]!==undefined);
  if(fixed.length)fail('borrowed floor '+f.id+' cannot change '+fixed.join(', ')+'; edit it in '+f.from);
  const {from,...settings}=f,rooms=other.rooms.filter(r=>r.floor===f.id),here=new Set(rooms.map(r=>r.id));
  for(const r of rooms)if(cfg.rooms.some(x=>x.id===r.id))fail('borrowed floor '+f.id+' brings a room '+r.id+', and this adventure already has one');
  cfg.floors[i]={...own,...settings};homes.set('floors/'+f.id,home);
  for(const r of rooms){cfg.rooms.push(r);homes.set('rooms/'+r.id,home);absent.set(r.id,{rooms:other.rooms.filter(x=>!here.has(x.id)).map(x=>x.id),links:(other.connections??[]).filter(c=>c.rooms.includes(r.id)&&!c.rooms.every(id=>here.has(id))).map(c=>c.id)})}
  for(const c of other.connections??[]){
   if(!c.rooms.every(id=>here.has(id)))continue;
   if((cfg.connections??[]).some(x=>x.id===c.id))fail('borrowed floor '+f.id+' brings a connection '+c.id+', and this adventure already has one');
   (cfg.connections??=[]).push(c);homes.set('connections/'+c.id,home);
  }
  if(!folders.includes(home))folders.push(home);
 }
 return {at:(kind,id)=>path.join(homes.get(kind+'/'+id)??dir,kind,id),folders,absent};
}
export function readAdventure(dir) {
 const file=path.join(dir,'adventure.json');
 // Earlier projects may already have an unrelated adventure.json alongside their entry point.
 if (!fs.existsSync(file) || fs.existsSync(path.join(dir,'dungeon.js'))) return null;
 const cfg=JSON.parse(read(file));
 index([cfg],'adventure');
 if (typeof cfg.title !== 'string' || !cfg.title.trim()) fail('title is required');
 const borrowed=borrow(cfg,dir),at=borrowed.at;
 const floors=index(cfg.floors,'floor');
 const roomIndex=index(cfg.rooms,'room'),rooms=new Map();
 for(const {id,floor,...extra} of roomIndex.values()){
  if(Object.keys(extra).length)fail('put room '+id+' settings in rooms/'+id+'/room.json');
  const local=JSON.parse(read(path.join(at('rooms',id),'room.json')));
  if(local.id!==undefined||local.floor!==undefined)fail('room IDs and floor membership belong in adventure.json');
  rooms.set(id,{...local,id,floor});
 }
 const connections=index(cfg.connections??[],'connection');
 for(const c of connections.values()){
  c.data=providedData(c,at('connections',c.id));
  delete c.dataFile;
 }
 if (!floors.size || !rooms.size) fail('at least one floor and room are required');
 const work = new Map(), known = new Set(), assets = new Set(), allMechanisms = [], allOverlays = [];
 function artwork(item, folder, owner) {
  const shared=providedData(item,folder);
  return [...index(item.art??[],'artwork').values()].map(part=>{
   if (!boundsOK(part.bounds) || !passes.includes(part.pass)) fail('invalid bounds or pass for '+owner+'/'+part.id);
   const code=source(folder,part.file,'.js');
   const data=providedData(part,folder)??shared??null;
   const id=owner+'/'+part.id;
   const seed=parseInt(digest(id).slice(0,8),16)|0;
   return {id, code, data, seed, bounds:part.bounds, pass:passes.indexOf(part.pass)};
  });
 }
 for (const f of floors.values()) {
  if (!Array.isArray(f.size) || f.size.length!==2 || f.size.some(n=>!Number.isSafeInteger(n)||n<1||n%60!==0)) {
   fail(f.id+' size must be two positive multiples of the 60-unit grid');
  }
  if (f.cacheArtwork===false) fail(f.id+' uses modular artwork and requires baking');
  const folder=at('floors',f.id);
  work.set(f.id,{id:f.id, layout:layout(f.size), reuse:f.reuse??true,
   parts:artwork(f,folder,'floor/'+f.id), sprites:[]});
 }
 // a floor above ground that says nothing about the sky gets no weather, daylight or moonlight: easily missed, so the build says so
 for(const f of floors.values())if((f.level??0)>=0&&f.sky===undefined&&![...rooms.values()].some(r=>r.floor===f.id&&r.sky!==undefined))
  console.warn(`Note: floor "${f.id}" is above ground but does not declare "sky", so weather and day or night change nothing there. Open air: "sky":{}. Fully enclosed: "sky":false.`);
 for (const r of rooms.values()) {
  if (!floors.has(r.floor) || floors.has(r.id) || !boundsOK(r.area) ||
      (r.shape!==undefined&&(!Array.isArray(r.shape)||!r.shape.length||!r.shape.every(boundsOK)))) {
   fail('invalid floor, ID or geometry for room '+r.id);
  }
  const floor=work.get(r.floor),folder=at('rooms',r.id);
  floor.parts.push(...artwork(r,folder,'room/'+r.id));
  const own=declared(r,known,rooms);own.assets.forEach(a=>assets.add(a));if(own.objects.length)r.objects=own.objects;
  for(const m of own.mechanisms)allMechanisms.push(m);for(const o of own.overlays)allOverlays.push(o.id);
  floor.parts.push(...own.parts.map(p=>{const id='room/'+r.id+'/'+p.id;return {...p,id,pass:passes.indexOf(p.pass),seed:parseInt(digest(id).slice(0,8),16)|0}}));
  floor.sprites.push(...own.sprites.map(sp=>({room:r.id,...sp})));
  for (const sp of index(r.sprites??[],'sprite').values()) {
   floor.sprites.push({room:r.id,id:sp.id,lazy:sp.lazy===true,code:source(folder,sp.file,'.js'),data:providedData(sp,folder)??null});
  }
 }
 for (const c of connections.values()) {
  if (!Array.isArray(c.rooms) || c.rooms.length!==2 || c.rooms[0]===c.rooms[1] || c.rooms.some(id=>!rooms.has(id))) {
   fail('connection '+c.id+' must join two different room IDs');
  }
  const [a,b]=c.rooms.map(id=>rooms.get(id));
  if (a.floor!==b.floor && c.art?.length) fail('cross-floor connections cannot own floor artwork');
  const folder=at('connections',c.id);
  work.get(a.floor).parts.push(...artwork(c,folder,'connection/'+c.id));
 }
 for(const f of work.values()) {
  if (![...rooms.values()].some(r=>r.floor===f.id)) fail('floor '+f.id+' has no rooms');
  f.parts.sort((a,b)=>a.pass-b.pass);
 }
 // every mechanism and scene state of the adventure, checked with the engine's rules: names, stops, references, cycles
 const scripted=[...rooms.keys()].some(id=>fs.existsSync(path.join(at('rooms',id),'logic.js')));
 if(allMechanisms.length||cfg.scenes!==undefined){
  const {rules,liquids,atmospheres,tints}=mechanismRules(),ctx={rooms:[...rooms.keys()],liquids,atmospheres,tints,overlays:allOverlays,scenes:(cfg.scenes||[]).map(s=>s?.id),...(scripted?{}:{objects:[...known]})};
  const checked=rules.validate(allMechanisms,ctx),scenes=cfg.scenes!==undefined?rules.validateScenes(cfg.scenes,{...ctx,mechanisms:allMechanisms}):{errors:[]};
  const errors=[...checked.errors,...scenes.errors];
  if(errors.length)fail('mechanisms and scene states:\n  '+errors.join('\n  '));
  if(checked.warnings.length)console.log('Mechanisms: '+checked.warnings.join('; '));
 }
 const logic=[];
 for (const r of rooms.values()) {
  const folder=at('rooms',r.id), file=path.join(folder,'logic.js'), notes=path.join(folder,'notes.html');
  const gone=borrowed.absent.get(r.id),text=gone&&fs.existsSync(file)?read(file):'',left=(gone?.rooms??[]).filter(id=>!rooms.has(id)&&new RegExp('[\'"`]'+id+'[\'"`]').test(text));
  // a room whose code never asks whether a cut link is there would stop the page
  const assumed=(gone?.links??[]).filter(id=>text.includes('links.'+id)&&!new RegExp('!links\\.'+id+'\\b|links\\.'+id+'(\\?|\\s*&&)').test(text));
  if(assumed.length)fail(`borrowed room ${r.id} relies on ${assumed.map(id=>'links.'+id).join(', ')}, a connection to a room that does not come along. Let its logic.js ask first: links.${assumed[0]}&&... or links.${assumed[0]}?.to`);
  if(left.length)console.warn(`Note: borrowed room "${r.id}" names ${left.join(', ')}, which did not come along. In its logic.js use links.<connection>?.to, which is absent here.`);
  logic.push({
   room:without(r,['art','sprites','placements']),
   links:Object.fromEntries([...connections.values()].filter(c=>c.rooms.includes(r.id))
    .map(c=>[c.id,{...without(c,['art']),to:c.rooms.find(id=>id!==r.id)}])),
   code:fs.existsSync(file)?read(file):null,
   notes:fs.existsSync(notes)?read(notes):null
  });
 }
 return {cfg,floors:[...work.values()],logic,assets:[...assets],borrowed:borrowed.folders};
}

/* what runtime/compose.mjs turns into a Dungeon() call */
export function adventureContent({cfg,floors,logic}){
 return {config:without(cfg,['floors','rooms','connections']),
  floors:floors.map(f=>({meta:without(cfg.floors.find(({id})=>id===f.id),['art']),reuse:f.reuse,layout:f.layout,parts:f.parts})),
  rooms:logic.map(r=>({...r,sprites:floors.find(f=>f.id===r.room.floor).sprites.filter(sp=>sp.room===r.room.id)}))};
}
