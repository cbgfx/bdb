// Packs a dungeon folder into one offline HTML file.
//   node build.mjs <dungeon-folder> [output.html]
// Folder: dungeon.js (required), dungeon.css, library.js (extra drawing code), assets/ (images),
//   data/ (JSON made by tools such as trace-map.mjs: data/geometry.json becomes DATA.geometry)
// The engine and library are COPIED INTO the output, so later changes here never affect finished dungeons.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import{fileURLToPath,pathToFileURL}from'node:url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const rd=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n').replace(/^ï»¿/,'');
const MIME={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
export function canonicalArtworkId(id){
 return id.replace(/^codex\./,'').replace(/-([a-z])/g,(_,c)=>c.toUpperCase());
}
export function artworkSources(requested){
 if(!Array.isArray(requested)||requested.some(id=>typeof id!=='string'))throw Error('Artwork selection must be an array of asset or module IDs');
 if(!requested.length)return [];
 const dir=path.join(ROOT,'library'),manifest=JSON.parse(rd(path.join(dir,'manifest.json')));
 const assets=new Map(manifest.assets.map(a=>[a.id,a])),ordered=new Set(),visiting=new Set();
 const visit=id=>{
  if(ordered.has(id))return;
  if(!Object.hasOwn(manifest.modules,id))throw Error('Unknown artwork module '+id);
  if(visiting.has(id))throw Error('Artwork dependency cycle at '+id);
  visiting.add(id);
  for(const dep of manifest.modules[id])visit(dep);
  visiting.delete(id);ordered.add(id);
 };
 for(const id of requested){
  const a=assets.get(id)||assets.get(canonicalArtworkId(id));
  if(!a||!a.type.startsWith('legacy-'))visit(a?.module??id);
 }
 const selected=manifest.assets.filter(a=>ordered.has(a.module));
 return ordered.size?[
  canonicalArtworkId.toString(),
  `const ASSET_CATALOG=new Map(${JSON.stringify(selected.map(a=>[a.id,{id:a.id,type:a.type,parameters:a.parameters}]))});`,
  rd(path.join(dir,'assets','bindings.js')),
  ...[...ordered].map(id=>rd(path.join(dir,'assets',id+'.js'))),
  'bindAssetCatalog([...ASSET_CATALOG].map(([id,a])=>({...a,id})));'
 ]:[];
}
// Only the files in data/ are included; nothing in the folder is shown to players unless dungeon.js draws it.
const dataJs=dir=>{const d=path.join(dir,'data');if(!fs.existsSync(d))return'';const o={};for(const f of fs.readdirSync(d))if(f.endsWith('.json'))o[path.basename(f,'.json')]=JSON.parse(rd(path.join(d,f)));return`const DATA=${JSON.stringify(o)};`};
export function build(dir,out,{write=true,prepared=null}={}){
 dir=path.resolve(dir);const src=path.join(dir,'dungeon.js');if(!fs.existsSync(src))throw Error('No dungeon.js in '+dir);
 const code=rd(src),title=(code.match(/title\s*:\s*(['"`])(.*?)\1/)||[])[2]||path.basename(dir),opt=f=>fs.existsSync(path.join(dir,f))?rd(path.join(dir,f)):'';
 const assets={},ad=path.join(dir,'assets');
 if(fs.existsSync(ad)){for(const f of fs.readdirSync(ad)){const e=path.extname(f).toLowerCase();if(MIME[e])assets[path.basename(f,path.extname(f))]=`data:${MIME[e]};base64,`+fs.readFileSync(path.join(ad,f)).toString('base64')}
  if(Object.keys(assets).length&&!fs.existsSync(path.join(ad,'CREDITS.md')))console.warn('WARNING: assets/ has no CREDITS.md. Record the source and licence of each image.')}
 const lib=fs.readdirSync(path.join(ROOT,'library')).filter(f=>f.endsWith('.js')).sort().map(f=>rd(path.join(ROOT,'library',f)));
 const e=f=>rd(path.join(ROOT,'engine',f)),version=rd(path.join(ROOT,'VERSION')).trim();
 const artwork=opt('artwork.json');
 const sources=[e('paint.js'),e('reuse.js'),e('art.js'),...lib,e('light.js'),e('fx.js'),e('sight.js'),e('sky.js'),e('resources.js'),e('tiles.js'),e('scene-art.js'),e('core.js'),`const ASSETS=${JSON.stringify(assets)};`,`const PREPARED_ART=${prepared?JSON.stringify(prepared):'null'};`,dataJs(dir),...artworkSources(artwork?JSON.parse(artwork.replace(/^\uFEFF/,'')):[]),opt('library.js'),code];
 const revision=crypto.createHash('sha256').update(JSON.stringify(sources)).digest('hex');
 const js=[`/* Built with Beholden Dungeon Builder ${version} */`,`const ARTWORK_REVISION=${JSON.stringify(revision)};`,...sources].join('\n').replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--');
 const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
 const html=e('shell.html').replace('{{TITLE}}',()=>esc(title)).replace('{{CSS}}',()=>opt('dungeon.css')).replace('{{JS}}',()=>js)
  .replace('{{DM_CSS}}',()=>e('dm.css').replace(/^\uFEFF/,''))
  .replace('{{DM_MARK}}',()=>'data:image/png;base64,'+fs.readFileSync(path.join(ROOT,'engine','dm-mark.png')).toString('base64'));
 const bad=html.match(/(?:src|href)\s*=\s*["']https?:|url\(\s*["']?https?:|\bfetch\(|\bimport\(/g);if(bad)throw Error('Output would need the internet: '+bad.join(', '));
 const id=(code.match(/\bDungeon\(\s*\{\s*id\s*:\s*['"`]([\w-]+)/)||code.match(/\bid\s*:\s*['"`]([\w-]+)/)||[])[1]||path.basename(dir);   // the dungeon's id, not a room's
 out=path.resolve(out||path.join(dir,id+'.html'));if(write)fs.writeFileSync(out,html);
 const hash=crypto.createHash('sha256').update(html).digest('hex');
 return{out,bytes:Buffer.byteLength(html),sha:hash.slice(0,12),hash,version};
}
export function testDigest(dir,buildHash){
 const hash=crypto.createHash('sha256').update(buildHash);
 for(const file of [path.join(ROOT,'scripts','test.mjs'),path.join(ROOT,'scripts','browser.mjs'),path.join(dir,'test.mjs')]){
  const bytes=fs.readFileSync(file);
  hash.update(String(bytes.length)+':').update(bytes);
 }
 return hash.digest('hex');
}
export const DEFAULT_COLOUR_QUALITY=0.85;
export function validateColourQuality(quality){
 if(!Number.isFinite(quality)||quality<0||quality>1)throw Error('WebP quality must be a number from 0 to 1');
 return quality;
}
export function bakeOptions(args){
 const qualities=args.filter(a=>a==='--quality'||a.startsWith('--quality='));
 if(qualities.length>1||qualities.some(a=>!/^--quality=(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)$/.test(a))){
  throw Error('Specify WebP quality once as --quality=<0 to 1> (default 0.85)');
 }
 return {
  quality:validateColourQuality(qualities.length?Number(qualities[0].slice(10)):DEFAULT_COLOUR_QUALITY),
  bakeTiles:!args.includes('--no-tiles')&&!args.includes('--overview-only'),
  allLevels:args.includes('--all-levels')
 };
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
 const args=process.argv.slice(2),pos=args.filter(a=>!a.startsWith('--'));
 if(!pos[0]){console.error('Usage: node build.mjs <dungeon-folder> [output.html] [--unbaked] [--overview-only|--no-tiles] [--all-levels] [--quality=0.85]');process.exit(2)}
 let options;
 try{options=bakeOptions(args)}catch(error){console.error(error.message);process.exit(2)}
 if(args.includes('--unbaked')){
  const r=build(pos[0],pos[1]);console.log(`${r.out}\n${(r.bytes/1024).toFixed(0)} KB, engine ${r.version}, ${r.sha} (unbaked dev build)`);
 }else{
  import('./bake.mjs').then(({bake})=>bake(pos[0],pos[1],options));
 }
}
