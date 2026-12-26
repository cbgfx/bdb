import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {artworkSources} from './build.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/^\uFEFF/,'');
export const manifest=JSON.parse(read('library/manifest.json')),search=JSON.parse(read('library/search.json'));
export function validateManifest(){
 const ids=new Set(),categories=new Set();
 for(const a of manifest.assets){
  if(ids.has(a.id)||!/^[a-z][a-zA-Z0-9]*$/.test(a.id))throw Error('Duplicate or invalid asset ID '+a.id);
  ids.add(a.id);categories.add(a.category);
  if(!a.name||!a.category||!a.description||!a.placement||!a.generator||
   !Array.isArray(a.dimensions)||a.dimensions.length!==2||a.dimensions.some(n=>!(Number.isFinite(n)&&n>0))||
   !Number.isInteger(a.variants.count)||a.variants.count<1||a.variants.count>12||!a.material.colour||!a.material.relief||
   !Number.isFinite(a.estimatedBytes)||a.estimatedBytes<=0)throw Error('Invalid asset '+a.id);
  for(const [key,p] of Object.entries(a.parameters)){
   const valid=p.kind==='enum'?p.values?.some(x=>JSON.stringify(x)===JSON.stringify(p.default)):
    p.kind==='scale'?Number.isFinite(p.default)&&p.default>0:
    p.kind==='bounded'&&[p.min,p.max,p.default].every(Number.isFinite)&&p.min<=p.default&&p.default<=p.max&&
     (!p.integer||[p.min,p.max,p.default].every(Number.isInteger));
   if(!valid)throw Error('Invalid option '+a.id+'.'+key);
  }
  if(new Set(a.components.map(c=>c.id)).size!==a.components.length||a.components.some(c=>!/^[a-z][a-zA-Z0-9]*$/.test(c.id)||c.pivot.length!==2||c.dimensions.some(n=>!(n>0))))throw Error('Invalid components '+a.id);
  if(a.type.startsWith('legacy-')&&a.module.endsWith('.js'))read('library/'+a.module);   // a painter may also live in a pack of library/assets
  else{
   if(!Object.hasOwn(manifest.modules,a.module)||JSON.stringify(a.dependencies)!==JSON.stringify(manifest.modules[a.module]))throw Error('Invalid module '+a.id);
   if(a.dependencies.some(dep=>!Object.hasOwn(manifest.modules,dep)))throw Error('Missing dependency '+a.id);
  }
 }
 for(const [name,list] of [...Object.entries(search.synonyms),...Object.entries(search.settings).map(([k,s])=>[k,s.assets.split(' ')])])for(const id of list)if(!ids.has(id))throw Error('search.json: '+name+' names an unknown asset '+id);
 artworkSources(Object.keys(manifest.modules));
 return {assets:ids.size,categories:categories.size};
}
export function buildGallery(output=path.join(root,'library','gallery.html')){
 validateManifest();
 const engine=['paint','reuse','light','sight','sky'].map(f=>read('engine/'+f+'.js'));
 const legacy=['const CANONICAL_LIQUIDS='+read('library/liquids.json')+';',...['architecture','countryside','food','inked','liquids','mechanisms','props'].map(f=>read('library/'+f+'.js'))];
 const js=["const $=id=>document.getElementById(id); const scene=null,SCENES=[]; let now=0;",...engine,...legacy,...artworkSources(Object.keys(manifest.modules)),
  'const CATALOG='+JSON.stringify(manifest.assets)+',SEARCH='+JSON.stringify(search)+';',read('scripts/asset-search.mjs').replace(/^export /gm,''),read('library/review/demo-scenes.js'),read('library/review/gallery.js')].join('\n').replace(/<\/script/gi,'<\\/script');
 const css=read('engine/dm.css').split('}')[0]+'}'+read('library/review/gallery.css');
 const html=read('library/review/gallery-template.html').replace('/* CSS */',()=>css).replace('/* JS */',()=>js)
  .replace('%%MARK%%',()=>fs.readFileSync(path.join(root,'engine','dm-mark.png')).toString('base64'));
 fs.writeFileSync(output,html);
 return {output,bytes:Buffer.byteLength(html)};
}
if(import.meta.url===new URL('file:///'+process.argv[1]?.replace(/\\/g,'/')).href||process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(buildGallery());
