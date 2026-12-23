// Writes a compiled adventure as a .bdb package: content, scripts and the artwork that is its own. See references/runtime.md.
import crypto from 'node:crypto';import fs from 'node:fs';import path from 'node:path';
import {adventureContent} from './adventure.mjs';import {writeSafely} from './build.mjs';import {readBank} from './bank.mjs';
import {BDB_SCHEMA,BDB_API,packageEntryName,writeZip} from '../runtime/package.mjs';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
/* an image as a file named by its content */
export function imageFile(url){
 const m=/^data:image\/(webp|png);base64,/.exec(url);if(!m)throw Error('Unexpected image encoding');
 const bytes=Buffer.from(url.slice(m[0].length),'base64');return {hash:sha(bytes).slice(0,32),ext:m[1],bytes};
}
export async function pack(bundle,{prepared,identity},out,{sharedArt=true}={}){
 const files=new Map(),add=(name,v)=>{
  if(!packageEntryName(name))throw Error('Unsupported adventure filename: '+name);
  files.set(name,typeof v==='string'?Buffer.from(v):Buffer.isBuffer(v)?v:Buffer.from(JSON.stringify(v)));
 };
 const bank=sharedArt?readBank():{files:{}},images=prepared.blobs.map(imageFile),art={tilesBaked:prepared.tilesBaked,tileLevels:prepared.tileLevels,quality:prepared.quality,files:{},records:{}},scripts=[];
 let own=0,shared=0,sharedBytes=0;
 for(const i of images){if(art.files[i.hash])continue;art.files[i.hash]=i.ext;if(bank.files[i.hash]){shared++;sharedBytes+=i.bytes.length}else{add(`art/${i.hash}.${i.ext}`,i.bytes);own+=i.bytes.length}}
 for(const[id,r]of Object.entries(prepared.records))art.records[id]={...r,a:images[r.a].hash,m:r.m==null?null:images[r.m].hash,...(r.s==null?{}:{s:images[r.s].hash})};
 if(prepared.stamps)art.stamps=prepared.stamps;
 add('art.json',art);
 const script=(name,code)=>{add(name,code);scripts.push(name)},a=bundle.adventure;
 if(bundle.library)script('scripts/library.js',bundle.library);
 if(a){
  const c=adventureContent(a);
  add('adventure.json',{config:c.config,floors:c.floors.map(({parts,...f})=>f),rooms:c.rooms.map(({code,sprites,...r})=>({...r,sprites:sprites.map(({id,lazy})=>({id,lazy}))}))});
  for(const r of c.rooms)if(r.code)script(`scripts/rooms/${r.room.id}.js`,r.code);
 }else script('scripts/adventure.js',bundle.code);
 if(bundle.dataObject)add('data.json',bundle.dataObject);
 if(bundle.css)add('style.css',bundle.css);
 for(const[name,f]of Object.entries(bundle.files))add('assets/'+name+path.extname(f.file).toLowerCase(),f.bytes);
 const text=JSON.stringify(a??'')+bundle.library+(bundle.code||''),rooms=a?.logic.map(l=>l.room)||[];
 const features=[['modular',!!a],['tiled',Object.keys(prepared.tileLevels).length>0],['declared-rooms',rooms.some(r=>r.objects||r.assemblies||r.lamps||r.mechanisms||r.overlays)],
  ['mechanisms',rooms.some(r=>r.mechanisms?.length||r.overlays?.length)||/\b(withMechanisms|BDB_MECH)\b/.test(text)],['scene-states',Array.isArray(a?.cfg?.scenes)||/\bSCENE_STATES\b|\bscenes\s*:\s*\[/.test(bundle.code||'')],
  ['destruction',/\bENV\b/.test(text)||rooms.some(r=>r.objects)],['fog',/"?fog"?\s*:/.test(text)],['sky',/"?sky"?\s*:/.test(text)],['spells',/\bBDB_SPELLS\b/.test(text)],
  ['repeating-ground',Object.values(prepared.records).some(r=>r.u)],['laid-floors',Object.values(prepared.records).some(r=>r.o)],['stamps',!!prepared.stamps],['assemblies',/\b(hearthAssembly|assemblies)\b/.test(text)]].filter(f=>f[1]).map(f=>f[0]);
 const build=sha(Buffer.concat([...files].flatMap(([n,b])=>[Buffer.from(n+'\0'+b.length+'\0'),b]))).slice(0,16);
 const manifest={format:'bdb-adventure',schema:BDB_SCHEMA,adventure:{...identity,build},requires:{api:BDB_API,features,modules:bundle.modules,sharedImages:shared},source:a?'modular':'script',scripts,compiledWith:bundle.framework.version};
 const zip=await writeZip([['bdb.json',Buffer.from(JSON.stringify(manifest,null,1))],...files]);
 out=path.resolve(out||path.join(bundle.dir,identity.id+'.bdb'));writeSafely(out,zip);
 const text2=[...files].filter(([n])=>!n.startsWith('art/')).reduce((n,[,b])=>n+b.length,0);
 return {out,bytes:zip.length,hash:sha(zip),manifest,parts:{ownImages:own,sharedImages:sharedBytes,contentUncompressed:text2},
  note:`${(own/1048576).toFixed(2)} MB own artwork, ${shared} shared images by reference (${(sharedBytes/1024).toFixed(0)} KB not stored), ${scripts.length?scripts.length+' script(s)':'no scripts'}`};
}
