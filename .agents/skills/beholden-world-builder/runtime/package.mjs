/* The .bwb adventure package: an ordinary ZIP file. The compiler writes it and the runtime page reads it with this one file.
   Images are stored as they are and read one at a time, when the engine asks; text is deflated. Format: references/runtime.md */
// layout of the package, and the functions and hooks adventure scripts may use. A new number means older runtimes cannot play it;
// additions keep the number. OLDEST_*: what this runtime still plays. Raise these only when support is really removed
export const BWB_SCHEMA=1,OLDEST_SCHEMA=1;
export const BWB_API=1,OLDEST_API=1;
export const BWB_FEATURES=['modular','tiled','fog','sky','spells','destruction','assemblies','declared-rooms','mechanisms','scene-states','repeating-ground','laid-floors','stamps'];
const CRC=(()=>{const t=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=c&1?c>>>1^0xEDB88320:c>>>1;t[i]=c>>>0}return t})();
export function crc32(b){let c=-1;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^c>>>8;return(c^-1)>>>0}
const pump=async(bytes,stream)=>new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
const bad=m=>Object.assign(Error(m),{name:'PackageError'});
export function packageEntryName(name){
 const parts=name.split('/');
 if(parts.some(part=>!part.length||part==='.'||part==='..'))return false;
 if(parts[0]==='assets'&&parts.length===2)return !/[\x00-\x1f\x7f\\:*?"<>|]/.test(parts[1]);
 return parts.every(part=>/^[\w.-]+$/.test(part));
}
/* files: [[name, Uint8Array], ...]. The same files always give the same bytes: no dates are written. front: a small picture before
   the ZIP, so that a file manager can show it; every position in the ZIP counts from the start of the file, as if it were not there */
export async function writeZip(files,front=new Uint8Array(0)){
 const enc=new TextEncoder(),parts=[front],dir=[];let at=front.length;
 for(const[name,data]of files){
  const n=enc.encode(name),packed=/\.(webp|png|jpe?g)$/.test(name)?null:await pump(data,new CompressionStream('deflate-raw')),deflate=!!packed&&packed.length<data.length,body=deflate?packed:data;
  const head=(central)=>{const b=new DataView(new ArrayBuffer(central?46:30));let o=0;const u16=v=>{b.setUint16(o,v,true);o+=2},u32=v=>{b.setUint32(o,v,true);o+=4};
   u32(central?0x02014b50:0x04034b50);if(central)u16(20);u16(20);u16(0x800);u16(deflate?8:0);u16(0);u16(0x21);u32(crc);u32(body.length);u32(data.length);u16(n.length);u16(0);
   if(central){u16(0);u16(0);u16(0);u32(0);u32(at)}return new Uint8Array(b.buffer)};
  const crc=crc32(data);dir.push(head(true),n);const local=head(false);parts.push(local,n,body);at+=local.length+n.length+body.length;
 }
 const size=dir.reduce((s,b)=>s+b.length,0),end=new DataView(new ArrayBuffer(22));end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,size,true);end.setUint32(16,at,true);
 if(files.length>65535||at>0xffffffff)throw bad('Adventure package is too large');
 const all=[...parts,...dir,new Uint8Array(end.buffer)],out=new Uint8Array(at+size+22);let o=0;for(const b of all){out.set(b,o);o+=b.length}return out;
}
/* blob: a Blob or File. Only the index is read here */
export async function readZip(blob){
 const view=async(a,n)=>new DataView(await blob.slice(a,a+n).arrayBuffer());
 const tailAt=Math.max(0,blob.size-65557),tail=await view(tailAt,blob.size-tailAt);let e=tail.byteLength-22;
 while(e>=0&&tail.getUint32(e,true)!==0x06054b50)e--;
 if(e<0)throw bad('This file is not a .bwb adventure, or it is damaged');
 const count=tail.getUint16(e+10,true),size=tail.getUint32(e+12,true),start=tail.getUint32(e+16,true),files=new Map(),dec=new TextDecoder();
 if(start+size>blob.size)throw bad('The adventure file is cut short. Copy it again');
 const d=await view(start,size);let o=0;
 for(let i=0;i<count;i++){
  if(o+46>size||d.getUint32(o,true)!==0x02014b50)throw bad('The adventure file has a damaged index');
  const method=d.getUint16(o+10,true),crc=d.getUint32(o+16,true),packed=d.getUint32(o+20,true),length=d.getUint32(o+24,true),n=d.getUint16(o+28,true),skip=d.getUint16(o+30,true)+d.getUint16(o+32,true),at=d.getUint32(o+42,true);
  if(o+46+n+skip>size)throw bad('The adventure file has a damaged index');
  const name=dec.decode(new Uint8Array(d.buffer,o+46,n));
  if(!packageEntryName(name)||files.has(name))throw bad('The adventure file contains an unexpected name: '+name);
  if(method!==0&&method!==8||at+30+n+packed>start||length>268435456)throw bad('The adventure file has a damaged entry: '+name);
  files.set(name,{method,crc,packed,length,at,n});o+=46+n+skip;
 }
 const bytes=async name=>{
  const f=files.get(name);if(!f)throw bad('The adventure file has no '+name);
  const h=await view(f.at,30);if(h.byteLength<30||h.getUint32(0,true)!==0x04034b50)throw bad('The adventure file is damaged at '+name);
  const a=f.at+30+h.getUint16(26,true)+h.getUint16(28,true);let b=new Uint8Array(await blob.slice(a,a+f.packed).arrayBuffer());
  if(f.method)try{b=await pump(b,new DecompressionStream('deflate-raw'))}catch{throw bad('The adventure file is damaged at '+name)}
  if(b.length!==f.length||crc32(b)!==f.crc)throw bad('The adventure file is damaged at '+name);
  return b;
 };
 return{names:[...files.keys()],has:n=>files.has(n),size:n=>files.get(n)?.packed??0,bytes,text:async n=>dec.decode(await bytes(n)),json:async n=>{const t=dec.decode(await bytes(n));try{return JSON.parse(t)}catch{throw bad(n+' in the adventure file is not valid JSON')}}};
}
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v),strings=v=>Array.isArray(v)&&v.every(s=>typeof s==='string');
/* reads and checks everything about a package except its images. runtime: {version, modules:[ids], shared:hash=>bool} */
export async function openPackage(blob,runtime){
 const zip=await readZip(blob);if(!zip.has('bwb.json'))throw bad('This file is not a .bwb adventure: it has no bwb.json');
 const m=await zip.json('bwb.json');
 if(!plain(m)||m.format!=='bwb-adventure'||!Number.isInteger(m.schema))throw bad('This file is not a .bwb adventure');
 const a=m.adventure,need=m.requires;
 const made=`Compiled with BWB ${typeof m.compiledWith==='string'?m.compiledWith.slice(0,20):'(unknown)'}; this is BWB ${runtime.version||'(unknown)'}.`;
 const newer=what=>bad(`${what}. Use a newer BWB Runtime. ${made}`),older=what=>bad(`${what}. Compile the adventure again with the current BWB; its saved progress stays. ${made}`);
 if(m.schema>BWB_SCHEMA)throw newer(`This adventure uses package format ${m.schema}, which is newer than this runtime reads (${BWB_SCHEMA})`);
 if(m.schema<OLDEST_SCHEMA)throw older(`This adventure uses package format ${m.schema}, which this runtime no longer reads (${OLDEST_SCHEMA} or later)`);
 if(!plain(a)||typeof a.id!=='string'||!/^[a-zA-Z0-9][\w-]*$/.test(a.id)||typeof a.title!=='string'||!a.title||!Number.isInteger(a.stateVersion)||typeof a.build!=='string')throw bad('The adventure has no valid identity (id, title, stateVersion, build)');
 if(!plain(need)||!Number.isInteger(need.api)||!strings(need.features)||!strings(need.modules)||!strings(m.scripts)||!['modular','script'].includes(m.source))throw bad('The adventure does not say what it needs from the runtime');
 const t=a.title;
 if(need.api>BWB_API)throw newer(`"${t}" needs runtime interface ${need.api}, which is newer than this runtime offers (${BWB_API})`);
 if(need.api<OLDEST_API)throw older(`"${t}" was made for runtime interface ${need.api}, which is no longer supported (${OLDEST_API} or later)`);
 const features=need.features.filter(f=>!BWB_FEATURES.includes(f)),modules=need.modules.filter(x=>!runtime.modules.includes(x));
 if(features.length)throw newer(`"${t}" needs features this runtime does not have: ${features.join(', ')}`);
 if(modules.length)throw newer(`"${t}" needs artwork modules this runtime does not have: ${modules.join(', ')}`);
 const missing=m.scripts.filter(f=>!zip.has(f));if(missing.length)throw bad('The adventure file has no '+missing[0]);
 if(m.source==='script'&&!m.scripts.includes('scripts/adventure.js'))throw bad('The adventure has neither rooms nor a script');
 const art=await zip.json('art.json'),content=m.source==='modular'?await zip.json('adventure.json'):null;
 if(!plain(art)||!plain(art.records)||!plain(art.files))throw bad('The adventure has no valid artwork list');
 let gone=0;const numbers=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite);
 for(const[id,r]of Object.entries(art.records)){
  if(!plain(r)||!(r.w>0)||!(r.h>0)||!Object.hasOwn(art.files,r.a)||r.m!=null&&!Object.hasOwn(art.files,r.m))throw bad('The artwork list is damaged at '+id);
  const under=r.u==null?[]:[].concat(r.u),marks=[].concat(r.k??r.b);
  if(under.length&&(r.m==null||marks.length!==under.length||under.some((u,i)=>typeof u!=='string'||!Object.hasOwn(art.records,u)||art.records[u]?.m==null||typeof marks[i]!=='string')||r.o!=null&&(!Array.isArray(r.o)||r.o.length!==under.length||r.o.some(o=>!Array.isArray(o)||o.length!==2||!o.every(n=>Number.isInteger(n)&&n>=0)))))throw bad('The artwork list is damaged at '+id);
  if(r.s!=null&&!Object.hasOwn(art.files,r.s)||r.b!=null&&(typeof r.b!=='string'||!numbers(r.at,3))||id.startsWith('stamp/')&&(r.m==null||!numbers(r.box,4)||!numbers(r.mbox,4)||r.s!=null&&!numbers(r.sbox,4)))throw bad('The artwork list is damaged at '+id);
  for(const h of [r.a,r.m,r.s])if(h!=null&&!zip.has(`art/${h}.${art.files[h]}`)&&!runtime.shared(h))gone++;
 }
 if(art.stamps!=null&&!plain(art.stamps))throw bad('The artwork list is damaged at stamps');
 for(const[id,s]of Object.entries(art.stamps||{}))if(!plain(s)||!Array.isArray(s.pics)||!s.pics.every(p=>typeof p==='string'&&p.startsWith('stamp/')&&Object.hasOwn(art.records,p))||!Array.isArray(s.ops)||
  !s.ops.every(op=>Array.isArray(op)&&(op[0]===-1?Array.isArray(op[1])&&op[1].length&&op[1].every(r=>numbers(r,4)):Number.isInteger(op[0])&&op[0]>=0&&op[0]>>1<s.pics.length&&(numbers(op,3)||numbers(op,7))&&(!(op[0]&1)||art.records[s.pics[op[0]>>1]].s!=null))))throw bad('The artwork list is damaged at stamps/'+id);
 if(gone)throw newer(`"${t}" uses ${gone} shared images this runtime does not have`);
 if(m.source==='modular'){
  if(!plain(content)||!plain(content.config)||!Array.isArray(content.floors)||!content.floors.length||!Array.isArray(content.rooms)||!content.rooms.length)throw bad('The adventure has no floors or rooms');
  if(content.floors.some(f=>!plain(f)||!plain(f.meta)||!plain(f.layout))||
     content.rooms.some(r=>!plain(r)||!plain(r.room)||typeof r.room.id!=='string'||
      r.sprites!=null&&(!Array.isArray(r.sprites)||r.sprites.some(sprite=>!plain(sprite)||typeof sprite.id!=='string')))){
   throw bad('The adventure has invalid floor or room data');
  }
 }
 return{manifest:m,zip,art,content,scripted:m.scripts.length>0};
}
