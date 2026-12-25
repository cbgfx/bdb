/* Incremental baking uses fixed world-aligned chunks and the existing prepared artwork format. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {build} from './build.mjs';
import {digest} from './adventure.mjs';
import {paintCode,usedStart,USED_HELPER} from './paint-trace.mjs';
import {launch,findBrowser} from './browser.mjs';
import {ENCODE_HELPER,readLargeString,finalizeLossless,roundWalls,chooseBackdrops,sharedStamps,stampsNear,artRecord} from './artwork-codec.mjs';

const TILE=512, PAD=16, MAX_DETAIL=2;
const pngOrWebp = item => finalizeLossless(item).url;
function readCacheFile(file){
 const gz=file+'.gz';
 if(fs.existsSync(gz))return JSON.parse(zlib.gunzipSync(fs.readFileSync(gz)).toString('utf8'));
 return JSON.parse(fs.readFileSync(file,'utf8'));
}
function writeCacheFile(file,obj){
 const gz=file+'.gz',tmp=gz+'.'+randomUUID()+'.tmp';
 try{
  fs.writeFileSync(tmp,zlib.gzipSync(Buffer.from(JSON.stringify(obj)),{level:6}),{flag:'wx'});
  fs.renameSync(tmp,gz);
  if(fs.existsSync(file))fs.rmSync(file,{force:true});
 }finally{fs.rmSync(tmp,{force:true})}
}
/* Finished artwork is kept so that an edit repaints only what it touches. It can always be painted again, so it lives with this
   computer's other caches instead of in the adventure folder, and all adventures together stay under one limit: the ones built
   longest ago go first. Copies in the temporary folder (tests) keep theirs beside them. BDB_CACHE chooses another place. */
const CACHE_LIMIT=300*1048576,CACHE_REST=3600e3;
const within=(parent,child)=>{const r=path.relative(parent,child);return !r.startsWith('..')&&!path.isAbsolute(r)};
export function cacheHome(){
 return process.env.BDB_CACHE||path.join(process.env.LOCALAPPDATA||process.env.XDG_CACHE_HOME||path.join(os.homedir(),'.cache'),'bdb-build');
}
export function cacheFolder(dir){
 dir=path.resolve(dir);
 const real=p=>{try{return fs.realpathSync.native(p)}catch{return path.resolve(p)}};
 if(!process.env.BDB_CACHE&&within(real(os.tmpdir()),real(dir)))return path.join(dir,'.bdb-cache');
 return path.join(cacheHome(),path.basename(dir).replace(/[^\w-]+/g,'_')+'-'+digest(process.platform==='win32'?dir.toLowerCase():dir).slice(0,12));
}
/* where a build keeps its artwork. A test that writes its fixture anew each time names it with cacheAs, so that the same paint is
   not compiled on every run. The pictures still depend on everything they show and on the code that paints them */
const folderOf=bundle=>bundle.cacheAs?path.join(cacheHome(),'test-'+bundle.cacheAs+'-'+digest(bundle.cacheAs).slice(0,12)):cacheFolder(bundle.dir);
/* after a build: marks this adventure as just used, removes the cache older versions left in its folder, and keeps to the limit */
function settleCache(bundle){
 const mine=folderOf(bundle),old=path.join(path.resolve(bundle.dir),'.bdb-cache');
 if(mine===old)return;
 fs.rmSync(old,{recursive:true,force:true});
 try{fs.utimesSync(mine,new Date(),new Date())}catch{}
 const home=cacheHome(),kept=[];
 for(const e of fs.existsSync(home)?fs.readdirSync(home,{withFileTypes:true}):[]){
  if(!e.isDirectory()||!/-[0-9a-f]{12}$/.test(e.name))continue;
  try{
   const at=path.join(home,e.name),size=fs.readdirSync(at,{recursive:true,withFileTypes:true}).reduce((n,f)=>n+(f.isFile()?fs.statSync(path.join(f.parentPath??f.path,f.name)).size:0),0);
   kept.push({at,size,used:fs.statSync(at).mtimeMs});
  }catch{}   // another build is changing it
 }
 let total=kept.reduce((n,k)=>n+k.size,0);
 for(const k of kept.sort((a,b)=>a.used-b.used)){
  if(total<=CACHE_LIMIT)break;
  if(k.at===mine||Date.now()-k.used<CACHE_REST)continue;   // it may be building now
  try{fs.rmSync(k.at,{recursive:true,force:true});total-=k.size}catch{}
 }
}
function cache(bundle,clean,summary,code){
 const root=path.join(folderOf(bundle),'artwork'),written=new Set(),used=new Set(),running=new Map();
 if(clean)fs.rmSync(root,{recursive:true,force:true});
 // render() gives {result, uses}. The same picture asked for twice at once is painted once
 const fn=async (id,key,render)=>{
  used.add(key);
  while(running.has(key))await running.get(key);
  let done;running.set(key,new Promise(r=>done=r));
  try{return await one(id,key,render)}finally{running.delete(key);done()}
 };
 const one=async (id,key,render)=>{
  const file=path.join(root,key+'.json');
  if(!clean||written.has(key)){
   try{
    const {hash,uses,result}=readCacheFile(file);
    if(digest(result)===hash&&code.same(uses)){
     summary.reused.push(id);
     return result;
    }
   }catch(error){if(error.code!=='ENOENT'&&!(error instanceof SyntaxError)&&!(error instanceof TypeError))throw error}
  }
  const {result,uses}=await render();
  fs.mkdirSync(root,{recursive:true});
  writeCacheFile(file,{hash:digest(result),uses,result});
  written.add(key);
  summary.built.push(id);
  return result;
 };
 fn.keep=key=>used.add(key);
 fn.prune=()=>{
  if(!fs.existsSync(root))return 0;
  let removed=0;
  for(const name of fs.readdirSync(root)){
   const key=name.endsWith('.json.gz')?name.slice(0,-8):name.endsWith('.json')?name.slice(0,-5):null;
   if(!key||!used.has(key)){
    fs.rmSync(path.join(root,name),{recursive:true,force:true});
    removed++;
   }
  }
  return removed;
 };
 return fn;
}
function chunks(f,q,detail,scope){
 const width=Math.floor(f.layout.w*q),height=Math.floor(f.layout.h*q),halo=Math.ceil(3*.8*q)+2;
 const pad=detail?PAD:0,items=[];
 for(let y=0;y<height;y+=TILE)for(let x=0;x<width;x+=TILE){
  const area=[x-pad,y-pad,(detail?TILE:Math.min(TILE,width-x))+2*pad,(detail?TILE:Math.min(TILE,height-y))+2*pad];
  const [left,top,w,h]=area;
  const parts=f.parts.filter(({bounds:[a,b,c,d]})=>a*q<left+w+halo&&b*q<top+h+halo&&(a+c)*q>left-halo&&(b+d)*q>top-halo);
  const type=detail?'tile':'overview';
  items.push({id:`${type}/${f.id}/${q}/${x/TILE}/${y/TILE}`,x,y,area,
   key:digest([scope,type,q,area,f.layout.w,f.layout.h,f.reuse,parts])});
 }
 return items;
}
function levels(f,all){
 const {q,w,h}=f.layout;
 if(!all)return [Math.ceil(w/256)*Math.ceil(h/256)<=256?MAX_DETAIL:Math.max(q*2,1)];
 const result=[];
 for(let level=q*2;level<=MAX_DETAIL;level*=2)result.push(level);
 return result;
}
/* what every picture depends on, whoever painted it: the browser, and the build's own steps from paint to stored picture */
function fingerprint(){
 const browser=findBrowser(),st=fs.statSync(browser);
 const source=name=>fs.readFileSync(fileURLToPath(new URL(name,import.meta.url)),'utf8');
 return digest([...['./incremental.mjs','./paint-trace.mjs','./artwork-codec.mjs','./bake.mjs','../runtime/compose.mjs'].map(source),browser,st.size,st.mtimeMs,process.platform,process.arch,process.versions.zlib]);
}
/* the engine, the library and the adventure's own library, split so that a picture can name what it used (paint-trace.mjs), and the
   bundle for a page that takes note of it */
function traced(bundle){
 const {framework,artworkLib}=bundle,{engine,modularArt,env}=framework,code=paintCode([...engine,modularArt,...env,...artworkLib]),list=[...code.sources];
 const take=n=>list.splice(0,n),noted={engine:take(engine.length),modularArt:take(1)[0],env:take(env.length)};
 noted.engine[0]=usedStart(code.size)+noted.engine[0];
 return {code,bundle:{...bundle,framework:{...framework,...noted},artworkLib:list}};
}
/* Compiler pages, up to PAGES at once: another starts only when enough pictures wait to repay it. BDB_PAGES sets the number */
const PAGES=Math.max(1,+process.env.BDB_PAGES||Math.min(6,Math.floor(os.availableParallelism()/4))),WORTH=6;
function compilerPages(bundle){
 const idle=[],waiting=[],pages=[],starting=new Set();let tmp,file,closed=false;
 const open=()=>{
  if(!file){tmp=fs.mkdtempSync(path.join(os.tmpdir(),'bdb-incremental-'));file=build(bundle.dir,path.join(tmp,'compiler.html'),{bundle,compiler:true}).out}
  const start=launch(file,{shots:tmp}).then(async d=>{pages.push(d);await d.ev(ENCODE_HELPER+BROWSER_HELPER+USED_HELPER);d.floors=new Set();d.stamps=new Set();return d});
  starting.add(start);start.then(d=>{starting.delete(start);give(d)},error=>{starting.delete(start);closed=true;for(const w of waiting.splice(0))w.reject(error)});
 };
 const give=d=>{const next=waiting.shift();if(next)next.resolve(d);else idle.push(d)};
 const page=()=>{
  if(closed)return Promise.reject(Error('The build was stopped'));
  if(idle.length)return Promise.resolve(idle.pop());
  return new Promise((resolve,reject)=>{waiting.push({resolve,reject});const n=pages.length+starting.size;if(!n||n<PAGES&&waiting.length>=WORTH*n)open()});
 };
 return {
  async use(work){const d=await page();try{return await work(d)}finally{give(d)}},
  errors:()=>pages.flatMap(d=>d.errors),
  async close(){closed=true;for(const w of waiting.splice(0))w.reject(Error('The build was stopped'));await Promise.allSettled([...starting]);await Promise.all(pages.map(d=>d.close()));if(tmp)fs.rmSync(tmp,{recursive:true,force:true})}
 };
}
const BROWSER_HELPER=`
window.__bdbFloor=id=>{
 const sc=sceneOf(id),entry={...sceneArtLayout(sc),walls:[],plan:{i:0,seeds:[],next:[],record:false}};
 return {sc,entry};
};
window.__bdbRaw=async data=>window.__bdbToB64(new Uint8Array(await new Response(
 new Blob([data]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()));
window.__bdbPixels=(floor,[x,y,w,h],q,record)=>{
 const {sc,entry}=window.__bdbFloor(floor);
 REUSE.grounds=[];
 const pixels=withSceneArt(sc,entry,record,()=>paintArea(x/q,y/q,w/q,h/q,q,false,TILES.M));
 return {...pixels,w,h,walls:entry.walls,grounds:REUSE.grounds};
};
window.__bdbStartMap=(w,h)=>{
 window.__bdbMap=Array.from({length:2},()=>{
  const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true});
 });
};
window.__bdbAddMap=async(x,y,{w,h,a,m})=>{
 for(const [i,url] of [a,m].entries()){
  const stream=new Blob([Uint8Array.from(atob(url),c=>c.charCodeAt(0))]).stream();
  const data=new Uint8ClampedArray(await new Response(stream.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  window.__bdbMap[i].putImageData(new ImageData(data,w,h),x,y);
 }
};
`;

export async function compileAdventure(bundle,{quality,bakeTiles,allLevels,clean}){
 const summary={built:[],reused:[],floors:0,sprites:0,tiles:0,deduped:0};
 const records={},blobs=[],seen=new Map(),tileLevels={},prepared={version:2,quality,tilesBaked:bakeTiles,tileLevels,blobs,records};
 const {code,bundle:noted}=traced(bundle),pages=compilerPages(noted),cached=cache(bundle,clean,summary,code);
 const base=fingerprint(),colour=digest([base,quality]);
 // runs work on a compiler page and notes which code it used
 const painted=work=>pages.use(async d=>{await d.ev('window.__bdbUses()');const result=await work(d);return {result,uses:code.uses(await d.ev('window.__bdbUsed()'))}});
 const evaluate=async (d,expression)=>{
  await d.ev(expression);
  const value=JSON.parse(await readLargeString(d,'window.__bdbOutput'));
  await d.ev('window.__bdbOutput=""');
  return value;
 };
 function intern(url){
  if(url===null)return null;
  const existing=seen.get(url);
  if(existing!==undefined){summary.deduped++;return existing}
  const index=blobs.length;
  seen.set(url,index);blobs.push(url);
  return index;
 }
 const areas=[],lists={},book={floors:{},art:{}},artIds={},all=list=>Promise.all(list);
 const register=(id,record)=>{records[id]=artRecord(intern,record)};
 const floors=bundle.adventure.floors,list=(d,f)=>{d.floors.add(f.id);return evaluate(d,`window.__bdbOutput=JSON.stringify(window.__bdbStampList(${JSON.stringify(f.id)}))`)};
 // a compiler page holds a floor's stamps once something on that floor has to be encoded there
 const holdStamps=async (d,id)=>{
  if(d.stamps.has(id)||!book.floors[id])return;
  d.stamps.add(id);const ops=book.floors[id],pics=Object.fromEntries(ops.filter(op=>op.id).map(op=>[op.id,book.art[op.id]]));
  await d.ev(`window.__bdbLoadStamps(${JSON.stringify(id)},${JSON.stringify(ops)},${JSON.stringify(pics)})`);
  await d.ev('window.__bdbKeep()');
 };
 const near=(id,[x,y,w,h])=>book.floors[id]?stampsNear(book.floors[id],[x,y,w,h]).map(({near,...op})=>op.id?[op,artIds[op.id]]:op):[];
 try{
  await all(floors.filter(f=>f.parts.length).map(async f=>{lists[f.id]=await cached('stamps/'+f.id,digest([base,'stamps',f.layout,f.reuse,f.parts]),()=>painted(d=>list(d,f)))}));
  book.floors=sharedStamps(Object.fromEntries(floors.filter(f=>lists[f.id]).map(f=>[f.id,lists[f.id]])));
  // as detailed as the most detailed picture of any floor
  const res=Math.max(1,...floors.map(f=>f.layout.tiled&&bakeTiles?Math.max(...levels(f,allLevels)):f.layout.q)),from=new Map();
  for(const f of floors)for(const {id} of book.floors[f.id]||[])if(id&&!from.has(id))from.set(id,f);
  await all([...from].map(async ([id,f])=>{
   // stampArt() pictures are painted by the adventure's own parts, which no trace covers
   const art=await cached('stamp/'+id,digest([base,'stamp',id,res,...(id.startsWith('own:')?[f.parts]:[])]),()=>painted(async d=>{
    if(!d.floors.has(f.id))await list(d,f);
    await d.ev(`window.__bdbUses(),window.__bdbTake(window.__bdbPics.get(${JSON.stringify(id)}))`);
    return evaluate(d,`(async()=>{window.__bdbOutput=JSON.stringify(await window.__bdbEncodeStamp(${JSON.stringify(id)},${res}))})()`);
   }));
   book.art[id]=art;artIds[id]=digest(art);
  }));
  const finished=await all(floors.map(async f=>{
   const {q,w,h,tiled}=f.layout;
   const overview=chunks(f,q,false,base),mapId='map/'+f.id;
   const stamped=!tiled&&book.floors[f.id];   // the small map of a tiled floor is one picture, so that it is there at once
   const piece=c=>cached(c.id,c.key,()=>painted(d=>evaluate(d,`(async()=>{
      const p=window.__bdbPixels(${JSON.stringify(f.id)},${JSON.stringify(c.area)},${q},true);
      window.__bdbOutput=JSON.stringify({w:p.w,h:p.h,walls:p.walls,grounds:p.grounds,
       a:await window.__bdbRaw(p.a.data),m:await window.__bdbRaw(p.m.data)});
     })()`)));
   const drawMap=async()=>{
    const raws=await all(overview.map(piece)),pw=Math.floor(w*q),ph=Math.floor(h*q),walls=new Map(),grounds=new Map();
    for(const raw of raws){
     for(const wall of roundWalls(raw.walls))walls.set(JSON.stringify(wall),wall);
     for(const g of raw.grounds)grounds.set(JSON.stringify(g),g);
    }
    // the map is made of its pieces, so it is out of date whenever one of them is
    return cached(mapId,digest([colour,mapId,raws.map(digest),stamped?near(f.id,[0,0,w,h]):[]]),()=>painted(async d=>{
     if(stamped)await holdStamps(d,f.id);
     await d.ev(`window.__bdbStartMap(${pw},${ph})`);
     for(const [i,{w,h,a,m}] of raws.entries())await d.ev(`window.__bdbAddMap(${overview[i].x},${overview[i].y},${JSON.stringify({w,h,a,m})})`);
     const encoded=await evaluate(d,`(async()=>{
      const [a,m]=window.__bdbMap;
      REUSE.grounds=${JSON.stringify([...grounds.values()])};
      const px=c=>c.getImageData(0,0,${pw},${ph});
      window.__bdbOutput=JSON.stringify(await window.__bdbEncodeArea({a:px(a),m:px(m)},0,0,${q},${quality},true,${JSON.stringify(stamped?f.id:null)}));
      a.canvas.width=m.canvas.width=0;
     })()`);
     return {...encoded,meta:{q,walls:[...walls.values()],plan:tiled?{i:0,seeds:[],next:[],record:false}:null}};
    }));
   };
   const sprites=f.sprites.filter(sp=>!sp.made).map(async sp=>{   // the runtime makes the others from the whole object
    const id=`sprite/${f.id}/${sp.room}/${sp.id}`;
    return [id,await cached(id,digest([base,'sprite',f.layout.w,f.layout.h,sp.code,sp.data]),()=>painted(async d=>{
     const encoded=await evaluate(d,`(async()=>{
      const {sc,entry}=window.__bdbFloor(${JSON.stringify(f.id)}),r=sc.rooms.find(r=>r.id===${JSON.stringify(sp.room)});
      const L=withSceneArt(sc,entry,false,()=>{setRoom(r);reseed(40);return (r.sprites?.[${JSON.stringify(sp.id)}]||r.lazySprites[${JSON.stringify(sp.id)}])()});
      const a=L.m?await window.__bdbEncodeColour(L.a.canvas,0.85):await window.__bdbEncodeLossless(L.a.canvas),m=L.m?await window.__bdbEncodeMaterial(L.m.canvas):null;
      window.__bdbOutput=JSON.stringify({w:L.a.canvas.width,h:L.a.canvas.height,a,m});
      L.a.canvas.width=0;if(L.m)L.m.canvas.width=0;
     })()`);
     return {a:encoded.a.url||pngOrWebp(encoded.a),m:encoded.m?(encoded.m.url||pngOrWebp(encoded.m)):null,w:encoded.w,h:encoded.h};
    }))];
   });
   const detail=tiled&&bakeTiles?tileLevels[f.id]=levels(f,allLevels):[];
   const tiles=detail.flatMap(level=>chunks(f,level,true,colour).map(async c=>{
    const around=near(f.id,c.area.map(v=>v/level));
    return {...await cached(c.id,around.length?digest([c.key,around]):c.key,()=>painted(async d=>{
     await holdStamps(d,f.id);
     return evaluate(d,`(async()=>{
      const p=window.__bdbPixels(${JSON.stringify(f.id)},${JSON.stringify(c.area)},${level},false);
      window.__bdbOutput=JSON.stringify(await window.__bdbEncodeArea(p,${c.area[0]/level},${c.area[1]/level},${level},${quality},false,${JSON.stringify(f.id)}));
     })()`);
    })),id:c.id};
   }));
   const [map,done,drawn]=await all([drawMap(),all(sprites),all(tiles)]);
   return {map:{...map,id:mapId},sprites:done,tiles:drawn};
  }));
  // in the order of the adventure, whatever finished first
  for(const {map,sprites,tiles} of finished){
   areas.push(map,...tiles);summary.floors++;summary.tiles+=tiles.length;summary.sprites+=sprites.length;
   for(const [id,sprite] of sprites)register(id,sprite);
  }
  const stamps=await chooseBackdrops(areas,plate=>cached('ground/'+JSON.stringify(plate),digest([colour,'ground',plate]),
   ()=>painted(d=>evaluate(d,`(async()=>{window.__bdbOutput=JSON.stringify(await window.__bdbEncodePlate(${JSON.stringify(plate)},${quality}))})()`))),register,book);
  if(Object.keys(stamps).length)prepared.stamps=stamps;
  if(pages.errors().length)throw Error(pages.errors().join('\n'));
  cached.prune();settleCache(bundle);
 }finally{
  await pages.close();
 }
 const count=prefix=>summary.built.filter(key=>key.startsWith(prefix+'/')).length;
 return {prepared,summary,
  identity:{id:bundle.id,title:bundle.title,subtitle:bundle.adventure.cfg.subtitle,stateVersion:bundle.adventure.cfg.stateVersion||1},
  report:`Compiled ${count('map')} maps, ${count('overview')} overview pieces, ${count('tile')} detail tiles and ${count('sprite')} sprites. Reused ${summary.reused.length} records. Deduplicated ${summary.deduped} image references.`};
}
/* A dungeon.js adventure has no parts to compile apart, so its finished artwork is kept whole until anything in it changes.
   Only the newest is kept. */
export async function wholeArtwork(bundle,settings,clean,render){
 const root=folderOf(bundle),file=path.join(root,'whole.json'),{code,bundle:noted}=traced(bundle),key=digest([fingerprint(),bundle.code,bundle.data,Object.entries(bundle.assets),settings]);
 if(clean)fs.rmSync(root,{recursive:true,force:true});
 if(!clean)try{const {key:was,hash,uses,result}=readCacheFile(file);if(was===key&&digest(result)===hash&&code.same(uses)){settleCache(bundle);return {...result,reused:true}}}
 catch(error){if(error.code!=='ENOENT'&&!(error instanceof SyntaxError)&&!(error instanceof TypeError))throw error}
 const {ran,...result}=await render(noted);
 fs.mkdirSync(root,{recursive:true});
 writeCacheFile(file,{key,hash:digest(result),uses:code.uses(ran),result});
 settleCache(bundle);
 return result;
}
