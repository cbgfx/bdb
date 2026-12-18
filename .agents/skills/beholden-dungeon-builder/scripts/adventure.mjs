import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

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

export function readAdventure(dir) {
 const file=path.join(dir,'adventure.json');
 // Earlier projects may already have an unrelated adventure.json alongside their entry point.
 if (!fs.existsSync(file) || fs.existsSync(path.join(dir,'dungeon.js'))) return null;
 const cfg=JSON.parse(read(file));
 index([cfg],'adventure');
 if (typeof cfg.title !== 'string' || !cfg.title.trim()) fail('title is required');
 const floors=index(cfg.floors,'floor');
 const roomIndex=index(cfg.rooms,'room'),rooms=new Map();
 for(const {id,floor,...extra} of roomIndex.values()){
  if(Object.keys(extra).length)fail('put room '+id+' settings in rooms/'+id+'/room.json');
  const local=JSON.parse(read(path.join(dir,'rooms',id,'room.json')));
  if(local.id!==undefined||local.floor!==undefined)fail('room IDs and floor membership belong in adventure.json');
  rooms.set(id,{...local,id,floor});
 }
 const connections=index(cfg.connections??[],'connection');
 for(const c of connections.values()){
  c.data=providedData(c,path.join(dir,'connections',c.id));
  delete c.dataFile;
 }
 if (!floors.size || !rooms.size) fail('at least one floor and room are required');
 const work = new Map();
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
  const folder=path.join(dir,'floors',f.id);
  work.set(f.id,{id:f.id, layout:layout(f.size), reuse:f.reuse??true,
   parts:artwork(f,folder,'floor/'+f.id), sprites:[]});
 }
 for (const r of rooms.values()) {
  if (!floors.has(r.floor) || floors.has(r.id) || !boundsOK(r.area) ||
      (r.shape!==undefined&&(!Array.isArray(r.shape)||!r.shape.length||!r.shape.every(boundsOK)))) {
   fail('invalid floor, ID or geometry for room '+r.id);
  }
  const floor=work.get(r.floor),folder=path.join(dir,'rooms',r.id);
  floor.parts.push(...artwork(r,folder,'room/'+r.id));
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
  const folder=path.join(dir,'connections',c.id);
  work.get(a.floor).parts.push(...artwork(c,folder,'connection/'+c.id));
 }
 for(const f of work.values()) {
  if (![...rooms.values()].some(r=>r.floor===f.id)) fail('floor '+f.id+' has no rooms');
  f.parts.sort((a,b)=>a.pass-b.pass);
 }
 const logic=[];
 for (const r of rooms.values()) {
  const folder=path.join(dir,'rooms',r.id), file=path.join(folder,'logic.js'), notes=path.join(folder,'notes.html');
  logic.push({
   room:without(r,['art','sprites']),
   links:Object.fromEntries([...connections.values()].filter(c=>c.rooms.includes(r.id))
    .map(c=>[c.id,{...without(c,['art']),to:c.rooms.find(id=>id!==r.id)}])),
   code:fs.existsSync(file)?read(file):'return {};',
   notes:fs.existsSync(notes)?read(notes):null
  });
 }
 return {cfg,floors:[...work.values()],logic};
}

const painter=(code,args)=>`((${args})=>{\n${code}\n})`;
// Common painter helpers stay in scope. Mutable adventure bindings do not form part of an art recipe.
const artPainter=(code,args)=>painter(
 'const CFG=undefined, room=undefined, scene=undefined, S=undefined, ALL=undefined, DATA=undefined, anim=undefined, IMG=undefined;\n'+code,args);

export function adventureSource(adventure, compiler) {
 const {cfg,floors,logic}=adventure;
 const floorSource=floors.map(f=>{
  const meta=without(cfg.floors.find(({id})=>id===f.id),['art']);
  const parts=f.parts.map(({bounds,seed,code,data})=>
   `[${JSON.stringify(bounds)},${seed},${artPainter(code,'L, data')},${JSON.stringify(data)}]`);
  return `{...${JSON.stringify(meta)},reuse:${f.reuse},artLayout:${JSON.stringify(f.layout)},paint:modularPainter([${parts}])}`;
 });
 const roomSource=logic.map(({room,links,notes,code})=>{
  const roomSprites=floors.find(f=>f.id===room.floor).sprites.filter(sp=>sp.room===room.id);
  const fmt=list=>list.map(sp=>`${JSON.stringify(sp.id)}:()=>${artPainter(sp.code,'data')}(${JSON.stringify(sp.data)})`);
  const sprites=fmt(roomSprites.filter(sp=>!sp.lazy)),lazySprites=fmt(roomSprites.filter(sp=>sp.lazy));
  const hooks=compiler?'{}':`${painter(code,'meta, links')}(${JSON.stringify(room)},${JSON.stringify(links)})`;
  return `modularRoom(${JSON.stringify(room)},${hooks},{${sprites}},${JSON.stringify(compiler?null:notes)},{${lazySprites}})`;
 });
 const config=JSON.stringify(without(cfg,['floors','rooms','connections']));
 return `Dungeon({...${config},floors:[${floorSource.join(',\n')}],rooms:[${roomSource.join(',\n')}]});`;
}
