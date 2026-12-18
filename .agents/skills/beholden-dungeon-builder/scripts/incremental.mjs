/* Incremental baking uses fixed world-aligned chunks and the existing prepared artwork format. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {build} from './build.mjs';
import {digest} from './adventure.mjs';
import {launch,findBrowser} from './browser.mjs';
import {ENCODE_HELPER,readLargeString,finalizeLossless} from './artwork-codec.mjs';

const TILE=512, PAD=16, MAX_DETAIL=2;
const pngOrWebp = item => finalizeLossless(item).url;
function cache(dir,clean,summary){
 const root=path.join(dir,'.bdb-cache','artwork'),written=new Set();
 return async (id,key,render)=>{
  const file=path.join(root,key+'.json');
  if(!clean||written.has(key)){
   try{
    const {hash,result}=JSON.parse(fs.readFileSync(file,'utf8'));
    if(digest(result)===hash){
     summary.reused.push(id);
     return result;
    }
   }catch(error){if(error.code!=='ENOENT'&&!(error instanceof SyntaxError)&&!(error instanceof TypeError))throw error}
  }
  const result=await render();
  fs.mkdirSync(root,{recursive:true});
  const tmp=file+'.'+randomUUID()+'.tmp';
  try{
   fs.writeFileSync(tmp,JSON.stringify({hash:digest(result),result}),{flag:'wx'});
   fs.renameSync(tmp,file);
  }finally{fs.rmSync(tmp,{force:true})}
  written.add(key);
  summary.built.push(id);
  return result;
 };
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
function fingerprint(bundle){
 const browser=findBrowser(),st=fs.statSync(browser);
 const source=name=>fs.readFileSync(fileURLToPath(new URL(name,import.meta.url)),'utf8');
 return digest([bundle.engine,bundle.artworkLib,source('./incremental.mjs'),source('./adventure.mjs'),
  source('./artwork-codec.mjs'),source('./browser.mjs'),browser,st.size,st.mtimeMs,process.platform,process.arch,process.versions.zlib]);
}
const BROWSER_HELPER=`
window.__bdbFloor=id=>{
 const sc=sceneOf(id),entry={...sceneArtLayout(sc),walls:[],plan:{i:0,seeds:[],next:[],record:false}};
 return {sc,entry};
};
window.__bdbCanvas=id=>{
 const c=document.createElement('canvas');
 c.width=id.width;c.height=id.height;c.getContext('2d').putImageData(id,0,0);
 return c;
};
window.__bdbRaw=async data=>window.__bdbToB64(new Uint8Array(await new Response(
 new Blob([data]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()));
window.__bdbPixels=(floor,[x,y,w,h],q,record)=>{
 const {sc,entry}=window.__bdbFloor(floor);
 const pixels=withSceneArt(sc,entry,record,()=>paintArea(x/q,y/q,w/q,h/q,q,false,TILES.M));
 return {...pixels,w,h,walls:entry.walls};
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

export async function bakeAdventure(bundle,out,{quality,bakeTiles,allLevels,quiet,clean,tStart}){
 const summary={built:[],reused:[],floors:0,sprites:0,tiles:0,deduped:0,exactLossless:true};
 const records={},blobs=[],seen=new Map(),tileLevels={};
 const cached=cache(bundle.dir,clean,summary);
 const base=fingerprint(bundle),colour=digest([base,quality]);
 let browser,tmp;
 const getBrowser=async()=>{
  if(browser)return browser;
  tmp=fs.mkdtempSync(path.join(os.tmpdir(),'bdb-incremental-'));
  const file=build(bundle.dir,path.join(tmp,'compiler.html'),{bundle,compiler:true}).out;
  browser=await launch(file,{shots:tmp});
  await browser.ev(ENCODE_HELPER+BROWSER_HELPER);
  return browser;
 };
 const evaluate=async expression=>{
  const d=await getBrowser();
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
 function register(id,{a,m,w,h,meta=null}){
  records[id]={a:intern(a),m:intern(m),w,h,meta};
 }
 try{
  for(const f of bundle.adventure.floors){
   const {q,w,h,tiled}=f.layout;
   const overview=chunks(f,q,false,base),mapId='map/'+f.id;
   const map=await cached(mapId,digest([colour,mapId,overview.map(c=>c.key)]),async()=>{
    const d=await getBrowser(),pw=Math.floor(w*q),ph=Math.floor(h*q),walls=new Map();
    await d.ev(`window.__bdbStartMap(${pw},${ph})`);
    for(const piece of overview){
     const raw=await cached(piece.id,piece.key,()=>evaluate(`(async()=>{
      const p=window.__bdbPixels(${JSON.stringify(f.id)},${JSON.stringify(piece.area)},${q},true);
      window.__bdbOutput=JSON.stringify({w:p.w,h:p.h,walls:p.walls,
       a:await window.__bdbRaw(p.a.data),m:await window.__bdbRaw(p.m.data)});
     })()`));
     for(const wall of raw.walls)walls.set(JSON.stringify(wall),wall);
     const {w,h,a,m}=raw;
     await d.ev(`window.__bdbAddMap(${piece.x},${piece.y},${JSON.stringify({w,h,a,m})})`);
    }
    const encoded=await evaluate(`(async()=>{
     const [a,m]=window.__bdbMap;
     window.__bdbOutput=JSON.stringify({a:await window.__bdbEncodeColour(a.canvas,${quality}),
      m:await window.__bdbEncodeLossless(m.canvas)});
     a.canvas.width=m.canvas.width=0;
    })()`);
    return {a:encoded.a.url,m:pngOrWebp(encoded.m),w:pw,h:ph,
     meta:{q,walls:[...walls.values()],plan:tiled?{i:0,seeds:[],next:[],record:false}:null}};
   });
   register(mapId,map);summary.floors++;
   for(const sp of f.sprites){
    const id=`sprite/${f.id}/${sp.room}/${sp.id}`;
    const sprite=await cached(id,digest([base,'sprite',f.layout.w,f.layout.h,sp.code,sp.data]),async()=>{
     const encoded=await evaluate(`(async()=>{
      const {sc,entry}=window.__bdbFloor(${JSON.stringify(f.id)}),r=sc.rooms.find(r=>r.id===${JSON.stringify(sp.room)});
      const L=withSceneArt(sc,entry,false,()=>{setRoom(r);reseed(40);return (r.sprites?.[${JSON.stringify(sp.id)}]||r.lazySprites[${JSON.stringify(sp.id)}])()});
      const a=await window.__bdbEncodeLossless(L.a.canvas),m=L.m?await window.__bdbEncodeLossless(L.m.canvas):null;
      window.__bdbOutput=JSON.stringify({w:a.w,h:a.h,a,m});
      L.a.canvas.width=0;if(L.m)L.m.canvas.width=0;
     })()`);
     return {a:pngOrWebp(encoded.a),m:encoded.m?pngOrWebp(encoded.m):null,w:encoded.w,h:encoded.h};
    });
    register(id,sprite);summary.sprites++;
   }
   if(!tiled||!bakeTiles)continue;
   const detail=tileLevels[f.id]=levels(f,allLevels);
   for(const level of detail)for(const piece of chunks(f,level,true,colour)){
    const tile=await cached(piece.id,piece.key,async()=>{
     const encoded=await evaluate(`(async()=>{
      const p=window.__bdbPixels(${JSON.stringify(f.id)},${JSON.stringify(piece.area)},${level},false);
      const a=window.__bdbCanvas(p.a),m=window.__bdbCanvas(p.m);
      window.__bdbOutput=JSON.stringify({w:p.w,h:p.h,a:await window.__bdbEncodeColour(a,${quality}),
       m:await window.__bdbEncodeLossless(m)});
      a.width=m.width=0;
     })()`);
     return {a:encoded.a.url,m:pngOrWebp(encoded.m),w:encoded.w,h:encoded.h};
    });
    register(piece.id,tile);summary.tiles++;
   }
  }
  if(browser?.errors.length)throw Error(browser.errors.join('\n'));
 }finally{
  if(browser)await browser.close();
  if(tmp)fs.rmSync(tmp,{recursive:true,force:true});
 }
 const prepared={version:2,quality,tilesBaked:bakeTiles,tileLevels,blobs,records};
 const result=build(bundle.dir,out,{bundle,prepared});
 const elapsedMs=Date.now()-tStart;
 if(!quiet){
  const count=prefix=>summary.built.filter(key=>key.startsWith(prefix+'/')).length;
  console.log(`Built ${result.out} in ${elapsedMs} ms. Compiled ${count('map')} maps, ${count('overview')} overview pieces, ${count('tile')} detail tiles and ${count('sprite')} sprites. Reused ${summary.reused.length} records. Deduplicated ${summary.deduped} image references.`);
 }
 return {...result,summary,elapsedMs,prepared};
}
