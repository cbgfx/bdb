/* Look up canonical artwork before painting anything new.
     node scripts/find-asset.mjs hide rug pelt       search by whole words, with synonyms
     node scripts/find-asset.mjs throne room          everything that suits a setting (--settings lists them all)
     node scripts/find-asset.mjs masonryArch          one asset: how to call it, options, parts
     node scripts/find-asset.mjs smithy --culture dwarf --geography mountain --context abandoned,wealthy
                                                      the brief for a place: materials, must-haves, what suits it, what is missing
     node scripts/find-asset.mjs --fn stone meadow    a painter's signature and the options its source reads
   Flags: --all (no limit), --json (raw manifest entries).
   Reads the live library/manifest.json and the engine and library source every time. Synonyms and settings: library/search.json. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {searchAssets} from './asset-search.mjs';
import {brief,printBrief,checkIdentityFields,resolveIdentity} from './identity.mjs';

const ROOT=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,'library','manifest.json'),'utf8'));
const raw=process.argv.slice(2),asked={};
for(const k of['culture','geography','context']){const i=raw.findIndex(a=>a==='--'+k||a.startsWith('--'+k+'='));if(i<0)continue;const inline=raw[i].includes('=');asked[k]=(inline?raw[i].slice(k.length+3):raw[i+1]??'').split(',').filter(Boolean);raw.splice(i,inline?1:2)}
const args=raw,flags=new Set(args.filter(a=>a.startsWith('--'))),words=args.filter(a=>!a.startsWith('--'));
if(!words.length&&!flags.has('--settings')){console.log(fs.readFileSync(fileURLToPath(import.meta.url),'utf8').match(/\/\*([\s\S]*?)\*\//)[1].replace(/^ {0,3}/gm,'').trim());process.exit(0)}

/* ---- a place with an identity ---- */
if(Object.keys(asked).length){
 if(!words.length){console.error('Name the place too: find-asset.mjs smithy --culture dwarf');process.exit(1)}
 const map={...asked,...(asked.geography?{geography:asked.geography[0]}:{})};
 try{checkIdentityFields(map,'map','asked for');const b=brief(words.join(' '),resolveIdentity({map}));if(flags.has('--json'))console.log(JSON.stringify(b,null,1));else printBrief(b)}catch(e){console.error(e.message);process.exit(1)}
 process.exit(0);
}

/* ---- source lookup (engine/*.js, library/*.js, library/assets/*.js) ---- */
const sourceFiles=['engine','library',path.join('library','assets')].flatMap(d=>fs.readdirSync(path.join(ROOT,d)).filter(f=>f.endsWith('.js')).map(f=>path.join(d,f)));
const sources=sourceFiles.map(f=>({f:f.replace(/\\/g,'/'),s:fs.readFileSync(path.join(ROOT,f),'utf8')}));
function bodyFrom(s,i){const open=s.indexOf('{',i);if(open<0)return'';let d=0;for(let k=open;k<s.length;k++){if(s[k]==='{')d++;else if(s[k]==='}'&&--d===0)return s.slice(open,k+1)}return s.slice(open)}
function findSource(name){
 const n=name.replace(/^PROPS\./,''),pats=[new RegExp(`function\\s+${n}\\s*\\(([^)]*)\\)`),new RegExp(`(?:const|let)\\s+${n}\\s*=\\s*(?:function\\s*)?\\(([^)]*)\\)\\s*=>`),new RegExp(`PROPS\\.${n}\\s*=\\s*(?:function\\s*)?\\(([^)]*)\\)`),new RegExp(`(?:^|[,{\\s])${n}\\s*:\\s*(?:function\\s*)?\\(([^)]*)\\)\\s*=>`,'m'),new RegExp(`registerScenicProp\\('${n}'`)];
 for(const {f,s} of sources)for(const p of pats){const m=p.exec(s);if(!m)continue;
  const line=s.slice(0,m.index).split('\n').length,body=bodyFrom(s,m.index+m[0].length-1).slice(0,6000);
  const opts=new Set([...body.matchAll(/\bo\.(\w+)/g)].map(x=>x[1]));
  for(const d of body.matchAll(/\{([\w\s,:=.'"\[\]-]+)\}\s*=\s*o\b/g))for(const k of d[1].split(','))opts.add(k.split(/[:=]/)[0].trim());
  return {file:f,line,params:m[1]??null,options:[...opts].filter(Boolean)};}
 return null;
}

/* ---- how to call each type ---- */
const fmt=v=>typeof v==='string'?`'${v}'`:JSON.stringify(v);
function usage(a){
 const id=a.id,p=a.parameters||{},firstOpt=Object.entries(p).slice(0,2).map(([k,d])=>`${k}:${fmt(d.default)}`).join(',');
 const o=firstOpt?`{${firstOpt}}`:'{}',parts=(a.components||[]).map(c=>c.id);
 if(a.type==='assembly')return [`paintAssetPart(L,'${id}','${parts[0]}',x,y,{variant:${fmt(p.variant?.default)},rot})   in paint`,`assetSprite('${id}','${parts[0]}',{variant:${fmt(p.variant?.default)}})   in sprites, for a moving part`,`NOTE not place(): an assembly is not a prop ("No prop called ${id}")`];
 if(a.type==='prop'){const u=[`place(L,'${id}',x,y,${o.replace(/}$/,firstOpt?',rot,scale}':'rot,scale}')})   in paint`];for(const c of parts)u.push(`assetSprite('${id}','${c}',${o})   moving part "${c}" (${a.components.find(x=>x.id===c).motion})`);return u}
 if(a.type==='legacy-prop')return [`place(L,'${id}',x,y,{...,rot,scale})   built in; options are the painter's own (see source below)`];
 return [`${a.generator}(L, ...)   a painter with its own signature (see source below)`];
}
const needsArtworkJson=a=>a.type==='prop'||a.type==='assembly';

function show(a){
 const dim=a.dimensions?`${a.dimensions.join('x')} units`:'',foot=a.footprint?`, footprint ${a.footprint.join('x')}`:'';
 console.log(`\n${a.id}  [${a.type}]  ${a.category} · module ${a.module}`);
 console.log(`  ${a.description}`);
 for(const u of usage(a))console.log(u.startsWith('NOTE ')?'  note: '+u.slice(5):'  use: '+u);
 if(needsArtworkJson(a))console.log(`  artwork.json: include "${a.id}"`);
 for(const [k,d] of Object.entries(a.parameters||{})){
  const dom=d.kind==='bounded'?`${d.min} to ${d.max}${d.integer?' (whole)':''}`:d.kind==='scale'?'any positive number':(d.values||[]).map(fmt).join(' | ');
  console.log(`  option ${k} = ${dom}  (default ${fmt(d.default)})${a.type.startsWith('legacy')?'  [gallery presets; the painter accepts other values]':''}${d.description?' — '+d.description:''}`);
 }
 for(const c of a.components||[])console.log(`  part ${c.id}: ${(c.dimensions||[]).join('x')}, ${c.motion}`);
 if(dim)console.log(`  size: ${dim}${foot}; ${a.variants?.count??1} painted variant(s)`);
 if(a.placement&&!/^See the canonical/.test(a.placement))console.log(`  placement: ${a.placement}`);
 if(a.type.startsWith('legacy')){const s=findSource(a.generator);if(s)console.log(`  source: ${s.file}:${s.line}  (${s.params??''})${s.options.length?'  reads o.'+s.options.join(', o.'):''}`)}
}

/* ---- --fn: painter signatures ---- */
if(flags.has('--fn')){
 for(const w of words){const s=findSource(w);console.log(s?`${w}(${s.params??''})   ${s.file}:${s.line}${s.options.length?'\n  options read: '+s.options.join(', '):''}`:`${w}: not found in engine/ or library/`)}
 process.exit(0);
}

/* ---- search ---- */
const data=JSON.parse(fs.readFileSync(path.join(ROOT,'library','search.json'),'utf8')),total=manifest.assets.length;
if(flags.has('--settings')){for(const [name,s] of Object.entries(data.settings))console.log(`${name}${s.also.length?' ('+s.also.join(', ')+')':''}: ${s.assets}`);process.exit(0)}
const found=searchAssets(manifest.assets,data,words.join(' ')),exact=manifest.assets.filter(a=>words.some(w=>a.id.toLowerCase()===w.toLowerCase()));
const ranked=[...exact,...found.hits.map(h=>h.a).filter(a=>!exact.includes(a))],limit=flags.has('--all')?Infinity:exact.length+(exact.length?4:12),hits=ranked.slice(0,limit);
if(flags.has('--json')){console.log(JSON.stringify(hits,null,1));process.exit(0)}
if(!hits.length){
 console.log(`Nothing in the manifest (${total} assets) matches: ${words.join(' ')}`);
 for(const w of words){const s=findSource(w);if(s)console.log(`\n${w} is a painter, not a catalog asset: ${w}(${s.params??''})  ${s.file}:${s.line}${s.options.length?'\n  options read: '+s.options.join(', '):''}`)}
 console.log('Try a broader word (category or material), --settings for the lists by place, or --fn <name> for a painter.');
 process.exit(0);
}
for(const name of found.settings)console.log(`Setting "${name}": ${data.settings[name].assets}\n`);
console.log(`${hits.length} of ${total} assets${ranked.length>limit?` (${ranked.length-limit} more: --all)`:''}`);
if(!exact.length&&found.hits[0].score<6)console.log('No asset is called that. These only mention it:');
for(const a of exact.length?exact:hits)show(a);
if(exact.length&&hits.length>exact.length)console.log(`\nAlso related: ${hits.slice(exact.length).map(a=>`${a.id} [${a.type}]`).join(', ')}`);
