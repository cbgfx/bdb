// Compiles an adventure folder into a .bdb package for the BDB Runtime Environment (scripts/runtime.mjs builds that page).
//   node build.mjs <dungeon-folder> [output.bdb]          the package: adventure content and artwork, no engine
//   node build.mjs <dungeon-folder> --html [output.html]  a standalone page with the engine inside, for sending to someone
//   node build.mjs <dungeon-folder> --both
// Folder: adventure.json (modular) or dungeon.js (legacy), dungeon.css, library.js, assets/ (images),
//   data/ (JSON made by tools such as trace-map.mjs: data/geometry.json becomes DATA.geometry)
// Both forms are assembled by runtime/compose.mjs. A standalone page never changes; a package gains from runtime updates.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import vm from 'node:vm';import{fileURLToPath,pathToFileURL}from'node:url';
import {adventureContent,readAdventure} from './adventure.mjs';
import {artworkModules,artworkScripts,canonicalArtworkId,composePage,composeSources,modularSource} from '../runtime/compose.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const rd=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n').replace(/^\uFEFF/,'');
const MIME={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
export {canonicalArtworkId};
const json=f=>JSON.parse(rd(f));
export const libraryManifest=()=>json(path.join(ROOT,'library','manifest.json'));
const libraryModule=id=>rd(path.join(ROOT,'library','assets',id+'.js'));
export function artworkSources(requested){
 const manifest=libraryManifest();
 return artworkScripts(manifest,artworkModules(manifest,requested),rd(path.join(ROOT,'library','assets','bindings.js')),libraryModule);
}
/* The framework itself, the same for every adventure: engine, library, spells, materials, DM window and page. */
export function captureFramework(){
 const lib=fs.readdirSync(path.join(ROOT,'library')).filter(f=>f.endsWith('.js')).sort().map(f=>rd(path.join(ROOT,'library',f)));
 const e=f=>rd(path.join(ROOT,'engine',f)),data=f=>rd(path.join(ROOT,'library',f));
 return {version:rd(path.join(ROOT,'VERSION')).trim(),
  engine:[e('paint.js'),e('reuse.js'),e('art.js'),`const CANONICAL_LIQUIDS=${data('liquids.json')};`,...lib,e('light.js'),e('fx.js'),`const CANONICAL_SPELLS=${data('spells.json')};`,e('spells.js'),e('sight.js'),e('sky.js'),e('session.js'),e('resources.js'),e('tiles.js'),e('scene-art.js'),e('map-notes.js'),e('core.js')],
  modularArt:e('modular-art.js'),
  env:[`const CANONICAL_MATERIALS=${data('materials.json')};\nconst CANONICAL_ASSET_MATERIALS=${data('asset-materials.json')};`,e('env.js'),
   `const CANONICAL_ATMOSPHERES=${data('atmospheres.json')};`,e('mechanisms.js')],
  shell:e('shell.html'),dmCss:e('dm.css').replace(/^\uFEFF/,''),mark:fs.readFileSync(path.join(ROOT,'engine','dm-mark.png')).toString('base64')};
}
/* what the runtime page needs to assemble any adventure: every artwork module and the catalog */
export function captureLibrary(){
 const manifest=libraryManifest();
 return {manifest:{modules:manifest.modules,assets:manifest.assets.map(({id,type,module,parameters})=>({id,type,module,parameters}))},
  bindings:rd(path.join(ROOT,'library','assets','bindings.js')),modules:Object.fromEntries(Object.keys(manifest.modules).map(id=>[id,libraryModule(id)]))};
}
// Only the files in data/ are included; nothing in the folder is shown to players unless dungeon.js draws it.
const readData=dir=>{const d=path.join(dir,'data');if(!fs.existsSync(d))return null;const o={};for(const f of fs.readdirSync(d))if(f.endsWith('.json'))o[path.basename(f,'.json')]=json(path.join(d,f));return o};
/* Borrowed floors (adventure.json "from") bring the shared files of their adventure: library.js, artwork.json, data/, assets/ and
   dungeon.css. Everything shares one script, so a name both libraries declare stops the build instead of one silently winning. */
function joinLibraries(list){
 const seen=new Map();
 for(const{home,text}of list)for(const m of text.matchAll(/^(?:(?:async )?function\*? *|class +|const +|let +|var +|PROPS\.)([\w$]+)/gm)){
  if(seen.has(m[1])&&seen.get(m[1])!==home)throw Error(`library.js of ${path.basename(seen.get(m[1]))} and of ${path.basename(home)} both declare ${m[1]}. Rename one of them.`);
  seen.set(m[1],home);
 }
 const joined=list.map(l=>l.text).filter(Boolean).join('\n');
 if(list.length>1)try{new vm.Script(joined)}catch(e){throw Error('The library.js files of '+list.map(l=>path.basename(l.home)).join(' and ')+' do not fit together: '+e.message)}
 return joined;
}
const joinRecords=(records,what,same)=>{const all={};for(const r of records)for(const[k,v]of Object.entries(r||{})){if(Object.hasOwn(all,k)&&!same(all[k],v))throw Error(`Two adventures bring a different ${what} ${k}. Rename one of them.`);all[k]=v}return all};
export function captureBuild(dir,adventure=readAdventure(dir)){
 dir=path.resolve(dir);
 const src=path.join(dir,'dungeon.js');
 if(!adventure&&!fs.existsSync(src))throw Error('No adventure.json or dungeon.js in '+dir);
 const code=adventure?null:rd(src),opt=(f,home=dir)=>fs.existsSync(path.join(home,f))?rd(path.join(home,f)):'';
 const homes=[...(adventure?.borrowed||[]),dir],assets={},files={};
 for(const home of homes){const ad=path.join(home,'assets');if(!fs.existsSync(ad))continue;
  for(const f of fs.readdirSync(ad)){const e=path.extname(f).toLowerCase();if(MIME[e]){const name=path.basename(f,path.extname(f)),bytes=fs.readFileSync(path.join(ad,f));if(files[name]&&home!==homes[0]&&!files[name].bytes.equals(bytes))throw Error(`Two adventures bring a different image ${name}. Rename one of them.`);files[name]={file:f,bytes};assets[name]=`data:${MIME[e]};base64,`+bytes.toString('base64')}}
  if(Object.keys(assets).length&&!fs.existsSync(path.join(ad,'CREDITS.md')))console.warn('WARNING: assets/ has no CREDITS.md. Record the source and licence of each image.')}
 const framework=captureFramework(),artwork=homes.map(h=>opt('artwork.json',h)).filter(Boolean),library=joinLibraries(homes.map(home=>({home,text:opt('library.js',home)})));
 const parts=homes.map(readData),data=parts.some(Boolean)?joinRecords(parts,'data file',(a,b)=>JSON.stringify(a)===JSON.stringify(b)):null;
 const requested=[...new Set([...artwork.flatMap(t=>JSON.parse(t.replace(/^\uFEFF/,''))),...(adventure?.assets||[])])];
 const title=adventure?.cfg.title||(code.match(/title\s*:\s*(['"`])(.*?)\1/)||[])[2]||path.basename(dir);
 const id=adventure?.cfg.id||(code.match(/\bDungeon\(\s*\{\s*id\s*:\s*['"`]([\w-]+)/)||code.match(/\bid\s*:\s*['"`]([\w-]+)/)||[])[1]||path.basename(dir);   // the dungeon's id, not a room's
 return {dir,id,title,adventure,code,framework,library,assets,files,requested,modules:artworkModules(libraryManifest(),requested),
  artworkLib:[...artworkSources(requested),library],dataObject:data,data:data?`const DATA=${JSON.stringify(data)};`:'',css:homes.map(h=>opt('dungeon.css',h)).filter(Boolean).join('\n')};
}
export function build(dir,out,{write=true,prepared=null,compiler=false,bundle=captureBuild(dir)}={}){
 const {adventure,framework,artworkLib,data,code,title,id}=bundle;
 const sources=composeSources({framework,modular:!!adventure,assets:JSON.stringify(bundle.assets),prepared:prepared?JSON.stringify(prepared):'null',compiler,data,
  artwork:artworkLib,source:adventure?modularSource(adventureContent(adventure),{compiler}):code});
 const revision=crypto.createHash('sha256').update(JSON.stringify(sources)).digest('hex');
 const html=composePage(framework,{title,css:bundle.css,revision,sources});
 const bad=html.match(/(?:src|href)\s*=\s*["']https?:|url\(\s*["']?https?:|\bfetch\(|\bimport\(/g);if(bad)throw Error('Output would need the internet: '+bad.join(', '));
 out=path.resolve(out||path.join(bundle.dir,id+'.html'));
 if(write){if(adventure)writeSafely(out,html);else fs.writeFileSync(out,html)}
 const hash=crypto.createHash('sha256').update(html).digest('hex');
 return{out,bytes:Buffer.byteLength(html),sha:hash.slice(0,12),hash,version:framework.version};
}
export function writeSafely(out,content){
 const current=fs.statSync(out,{throwIfNoEntry:false});
 if(current&&!(current.mode&0o222))throw Error('Cannot overwrite read-only output '+out);
 const tmp=out+'.'+crypto.randomUUID()+'.tmp';
 try{fs.writeFileSync(tmp,content,{flag:'wx'});fs.renameSync(tmp,out)}
 finally{fs.rmSync(tmp,{force:true})}
}
export function testDigest(dir,buildHash){
 const hash=crypto.createHash('sha256').update(buildHash);
 for(const file of [path.join(ROOT,'scripts','test.mjs'),path.join(ROOT,'scripts','browser.mjs'),path.join(dir,'test.mjs')]){
  const bytes=fs.readFileSync(file);
  hash.update(String(bytes.length)+':').update(bytes);
 }
 return hash.digest('hex');
}
export const DEFAULT_COLOUR_QUALITY=0.78;
export function validateColourQuality(quality){
 if(!Number.isFinite(quality)||quality<0||quality>1)throw Error('WebP quality must be a number from 0 to 1');
 return quality;
}
export function bakeOptions(args){
 const qualities=args.filter(a=>a==='--quality'||a.startsWith('--quality='));
 if(qualities.length>1||qualities.some(a=>!/^--quality=(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)$/.test(a))){
  throw Error(`Specify WebP quality once as --quality=<0 to 1> (default ${DEFAULT_COLOUR_QUALITY})`);
 }
 return {
  quality:validateColourQuality(qualities.length?Number(qualities[0].slice(10)):DEFAULT_COLOUR_QUALITY),
  bakeTiles:!args.includes('--no-tiles')&&!args.includes('--overview-only'),
  allLevels:args.includes('--all-levels'),
  ...(args.includes('--clean')||process.env.BDB_FRESH?{clean:true}:{})
 };
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
 const args=process.argv.slice(2),pos=args.filter(a=>!a.startsWith('--'));
 if(!pos[0]){console.error('Usage: node build.mjs <dungeon-folder> [output.bdb|output.html] [--html|--both] [--overview-only|--no-tiles] [--all-levels] [--quality=0.78] [--clean] [--no-shared-art]\n       node build.mjs <dungeon-folder> [output.html] --unbaked');process.exit(2)}
 let options;
 try{options=bakeOptions(args)}catch(error){console.error(error.message);process.exit(2)}
 if(args.includes('--unbaked')){
  const r=build(pos[0],pos[1]);console.log(`${r.out}\n${(r.bytes/1024).toFixed(0)} KB, engine ${r.version}, ${r.sha} (unbaked dev build)`);
 }else{
  const format=args.includes('--both')?'both':args.includes('--html')||pos[1]?.endsWith('.html')?'html':'bdb';
  import('./bake.mjs').then(({bake})=>bake(pos[0],pos[1],{...options,format,sharedArt:!args.includes('--no-shared-art')}));
 }
}
