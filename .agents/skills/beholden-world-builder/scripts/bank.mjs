// Prepares the runtime's shared artwork: the canonical objects listed in library/bank.json, in every state they can reach.
//   node scripts/bank.mjs [--check]
// library/bank/<hash>.webp|png are the images; library/bank/index.json names them. An image no recipe uses any
// more is dropped, so rebuild the adventures that share a repainted asset: the runtime refuses a package whose shared pictures are gone.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
import {captureFramework,artworkSources,writeSafely} from './build.mjs';
import {objectRecipe,objectStates,sharedDecals,digest} from './adventure.mjs';
import {imageFile} from './pack.mjs';
const ROOT=fileURLToPath(new URL('../library/',import.meta.url)),DIR=path.join(ROOT,'bank'),INDEX=path.join(DIR,'index.json');
export const readBank=()=>fs.existsSync(INDEX)?JSON.parse(fs.readFileSync(INDEX,'utf8')):{schema:1,files:{},current:{}};
export const bankImage=(bank,hash)=>fs.readFileSync(path.join(DIR,hash+'.'+bank.files[hash]));
export function bankRecipes(){
 const {objects}=JSON.parse(fs.readFileSync(path.join(ROOT,'bank.json'),'utf8')),sprites=sharedDecals();
 for(const o of objects){const object=objectRecipe(o);
  for(const state of objectStates(object).states.filter(s=>!objectStates(object).made(s)))sprites.push({id:`${object.asset}-${digest(object).slice(0,10)}:${state}`,code:'return declaredSprite(data);',data:{object,state}})}
 return {sprites,assets:[...new Set(['brokenFurniture',...objects.map(o=>o.asset)])]};
}
export async function updateBank({write=true,quiet=false}={}){
 const {sprites,assets}=bankRecipes(),id='shared-art',framework=captureFramework();
 const adventure={cfg:{id,title:'Shared artwork',floors:[{id:'bank',size:[60,60]}]},assets,
  floors:[{id:'bank',layout:{w:60,h:60,q:2,tiled:false},reuse:true,parts:[],sprites:sprites.map(s=>({room:'room',lazy:true,...s}))}],
  logic:[{room:{id:'room',floor:'bank',area:[0,0,60,60]},links:{},code:null,notes:null}]};
 // its compile cache sits with the other local caches, outside the tracked files
 const bundle={dir:path.join(ROOT,'..'),id,title:'Shared artwork',adventure,framework,artworkLib:[...artworkSources(assets),''],assets:{},data:'',css:'',code:null};
 const {compileAdventure}=await import('./incremental.mjs');
 const {prepared}=await compileAdventure(bundle,{quality:.85,bakeTiles:true,allLevels:false,clean:false});
 const bank=readBank(),was=JSON.stringify(bank),added=[],keep=new Set();bank.current={};
 for(const s of sprites){
  const r=prepared.records[`sprite/bank/room/${s.id}`],put=n=>{if(n==null)return null;const f=imageFile(prepared.blobs[n]);keep.add(f.hash);
   if(!bank.files[f.hash]){bank.files[f.hash]=f.ext;added.push(f.hash);if(write){fs.mkdirSync(DIR,{recursive:true});fs.writeFileSync(path.join(DIR,f.hash+'.'+f.ext),f.bytes)}}return f.hash};
  bank.current[s.id]=[put(r.a),put(r.m)];
 }
 for(const [h,e] of Object.entries(bank.files)){
  if(!keep.has(h)){delete bank.files[h];if(write)fs.rmSync(path.join(DIR,h+'.'+e),{force:true})}
 }
 bank.files=Object.fromEntries(Object.entries(bank.files).sort(([a],[b])=>a<b?-1:1));
 const changed=JSON.stringify(bank)!==was;
 if(write&&changed)writeSafely(INDEX,JSON.stringify(bank,null,1)+'\n');
 const bytes=Object.entries(bank.files).reduce((n,[h,e])=>{const f=path.join(DIR,h+'.'+e);return n+(fs.existsSync(f)?fs.statSync(f).size:0)},0);
 if(!quiet)console.log(`${sprites.length} shared sprites, ${Object.keys(bank.files).length} images, ${(bytes/1048576).toFixed(2)} MB, ${added.length} new`);
 return {bank,added,changed,bytes};
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
 const check=process.argv.includes('--check'),r=await updateBank({write:!check});
 if(check&&r.changed){console.log('The shared artwork is out of date: run node scripts/bank.mjs');process.exit(1)}
}
