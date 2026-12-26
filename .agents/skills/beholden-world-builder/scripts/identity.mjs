// Why a place looks the way it does: culture, geography and context, for the author and never for the runtime.
//   node identity.mjs <map-folder>                      what every building and room of a map resolves to, and what to look at
//   node find-asset.mjs smithy --culture dwarf ...      the brief for a place: materials, what it must have, what suits it, what is missing
// The profiles and tags are in library/identity.json, what a place needs in library/search.json, the method in references/identity.md.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const LIB=path.join(path.dirname(fileURLToPath(import.meta.url)),'../library'),read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
let lib;
export function identityLibrary(){return lib??={...read(path.join(LIB,'identity.json')),places:read(path.join(LIB,'search.json')).settings,manifest:new Map(read(path.join(LIB,'manifest.json')).assets.map(a=>[a.id,a]))}}
const list=v=>v===undefined?undefined:Array.isArray(v)?v:[v];
const KEYS=['place','culture','geography','context','exceptions'];
/* the setting a word names: "blacksmith" and "smithy" are one place */
export function placeOf(word,L=identityLibrary()){const w=String(word).toLowerCase();return Object.keys(L.places).find(n=>n===w)??Object.entries(L.places).find(([,s])=>s.also.includes(w))?.[0]}
/* throws on a field that says nothing or says it in the wrong spot. level: map, floor, building, room */
export function checkIdentityFields(o,level,where,fail=m=>{throw Error(m)}){
 const L=identityLibrary();if(o===undefined)return;if(!o||typeof o!=='object'||Array.isArray(o))fail(where+': identity must be an object');
 for(const k of Object.keys(o))if(!KEYS.includes(k)&&!(level==='building'&&k==='name'))fail(`${where}: identity has no field ${k} (${KEYS.join(', ')})`);
 if(level==='floor'&&Object.keys(o).some(k=>k!=='geography'))fail(where+': a floor may only say its geography (a cave under a town)');
 if((level==='building'||level==='room')&&o.geography!==undefined)fail(where+': geography belongs to the map or to a floor; a foreign building still stands in the land it stands in');
 for(const[k,set]of[['culture',L.cultures],['context',L.contexts]])for(const v of list(o[k])??[])if(!Object.hasOwn(set,v))fail(`${where}: unknown ${k} ${v}. There are: ${Object.keys(set).join(', ')}`);
 if(o.culture!==undefined&&!list(o.culture).length)fail(where+': culture names nobody; leave it out, or write universal');
 if(o.geography!==undefined&&(typeof o.geography!=='string'||!Object.hasOwn(L.geographies,o.geography)))fail(`${where}: unknown geography ${o.geography}. There are: ${Object.keys(L.geographies).join(', ')}`);
 if(o.place!==undefined&&!placeOf(o.place,L))fail(`${where}: unknown place ${o.place}. find-asset.mjs --settings lists them`);
 for(const e of list(o.exceptions)??[])if(!L.manifest.has(e?.asset)||typeof e.why!=='string'||!e.why.trim())fail(where+': an exception needs an asset of the library and a why');
}
/* nearest level wins, field by field. Exceptions add up. geography: floor, map, then the home of the map's own people (dwarves: mountains), then temperate */
export function resolveIdentity({map={},floor={},building={},room={}}={}){
 const L=identityLibrary(),near=k=>[room,building,map,L.defaults].find(o=>o?.[k]!==undefined)?.[k];
 return {place:[room,building,map].map(o=>o?.place).find(Boolean),culture:list(near('culture')),geography:floor.geography??map.geography??L.cultures[list(map.culture)?.[0]]?.home??L.defaults.geography,context:list(near('context')),
  exceptions:[map,building,room].flatMap(o=>list(o?.exceptions)??[])};
}
/* takes identity out of what is packed, after checking it. A map is the same bytes with and without it */
export function takeIdentity(cfg,rooms,fail){
 checkIdentityFields(cfg.identity,'map','adventure',fail);
 for(const[id,b]of Object.entries(cfg.buildings??{}))checkIdentityFields(b,'building','building '+id,fail);
 for(const f of cfg.floors??[])checkIdentityFields(f.identity,'floor','floor '+f.id,fail);
 for(const r of rooms){checkIdentityFields(r.identity,'room','room '+r.id,fail);if(r.building!==undefined&&!Object.hasOwn(cfg.buildings??{},r.building))fail(`room ${r.id} is in an unknown building ${r.building}`);delete r.identity;delete r.building}
 delete cfg.identity;delete cfg.buildings;for(const f of cfg.floors??[])delete f.identity;
}
/* why an asset does not suit, or null. options: a look of an asset may belong to a people while the asset does not */
const RANKS=(L,c)=>c.filter(k=>L.contexts[k].kind==='rank').map(k=>L.contexts[k].order);
export function misfit(id,who,options={}){
 const L=identityLibrary(),t=L.assets[id]??{};if(who.exceptions?.some(e=>e.asset===id))return null;
 const c=t.cultures;if(c&&!c.some(k=>who.culture.includes(k)))return `suits ${c.join(', ')}`;
 for(const[k,values]of Object.entries(t.options??{})){const o=values[options[k]];if(o&&!o.some(x=>who.culture.includes(x)))return `its ${k} "${options[k]}" is ${o.join(', ')}`}
 if(t.geographies&&!t.geographies.includes(who.geography))return `belongs to ${t.geographies.join(', ')} country`;
 if(L.geographies[who.geography].avoid?.includes(id))return `out of place in ${who.geography} country`;
 // rank: only what is far above the means of the place. Decay and use never forbid anything
 const own=RANKS(L,t.contexts??[]),have=RANKS(L,who.context);if(own.length&&have.length&&Math.min(...own)-Math.max(...have)>=2)return `speaks of ${t.contexts.join(' or ')}`;
 return null;
}
/* the options that give an asset the look asked for. Land first, then means, then the first people: means choose the finish, they do not turn a dwarven door into someone else's */
export function lookOf(id,who){
 const L=identityLibrary(),a=L.manifest.get(id),people=who.culture[0],p=L.cultures[people],mine=p.options?.[id],means=Object.assign({},...who.context.map(c=>L.contexts[c].options?.[id]??{}));
 const o={...L.geographies[who.geography].options?.[id],...(people==='human'?{...mine,...means}:{...means,...mine})};
 // built-in furniture takes any wood
 const k=a?.type==='legacy-prop'&&/^(chair|stool|roundTable|longTable)$/.test(id)&&a.parameters.color?'color':null;if(k&&!o[k]&&people!=='human'&&p.palette.wood)o[k]=p.palette.wood[0];
 return o;
}
/* the brief for a place */
export function brief(place,who){
 const L=identityLibrary(),name=placeOf(place,L);if(!name)throw Error(`No place called ${place}. find-asset.mjs --settings lists them`);
 const s=L.places[name],full={...who,exceptions:who.exceptions??[]},all=[...new Set([...s.assets.split(' '),...who.culture.flatMap(c=>L.cultures[c].prefer??[]),...(L.geographies[who.geography].add??[]),...who.context.flatMap(c=>L.contexts[c].prefer??[])])].filter(id=>L.manifest.has(id));
 const why=id=>{const t=L.assets[id]??{},r=[];if(s.assets.split(' ').includes(id))r.push('used here');if(who.culture.some(c=>L.cultures[c].prefer?.includes(id)))r.push(who.culture.find(c=>L.cultures[c].prefer?.includes(id)));if(L.geographies[who.geography].add?.includes(id))r.push(who.geography);const c=who.context.find(c=>L.contexts[c].prefer?.includes(id));if(c)r.push(c);return r};
 const score=id=>(s.assets.split(' ').includes(id)?8:0)+(who.culture[0]&&L.cultures[who.culture[0]].prefer?.includes(id)?3:0)+(Object.keys(lookOf(id,full)).length?2:0)+why(id).length;
 const fits=all.map(id=>({id,look:lookOf(id,full),bad:misfit(id,full,lookOf(id,full)),why:why(id),score:score(id)}));
 const needs=(s.needs??[]).map(n=>{const ids=n.split('|'),ok=ids.filter(id=>L.manifest.has(id)&&!misfit(id,full,lookOf(id,full)));const use=ok.find(id=>L.cultures[who.culture[0]].prefer?.includes(id))??ok[0]??null;return{any:ids,use,look:use?lookOf(use,full):{}}});
 return {place:name,who:full,needs,suits:fits.filter(f=>!f.bad&&!needs.some(n=>n.use===f.id)).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)),leave:fits.filter(f=>f.bad),
  missing:needs.filter(n=>!n.use).map(n=>n.any.join(' or ')),plain:who.culture[0]==='human'||who.culture[0]==='universal'?[]:needs.filter(n=>n.use&&!Object.keys(n.look).length&&!(L.assets[n.use]?.cultures)).map(n=>n.use)};
}
export function printBrief(b){
 const L=identityLibrary(),{culture,geography,context}=b.who,say=(k,v)=>v&&console.log(`  ${k}: ${v}`),opt=o=>Object.keys(o).length?' '+JSON.stringify(o):'';
 console.log(`${b.place}: ${culture.join(' with ')}, ${geography}${context.length?', '+context.join(' + '):''}`);
 culture.forEach((c,i)=>{const p=L.cultures[c];console.log(`\n${i?'Accent (about one piece in five)':'People'}: ${c}. ${p.summary}`);if(!i){say('structure',p.structure);say('craft',p.craft);say('ornament',p.ornament);say('layout',p.layout)}say('avoid',p.avoid);if(!i)for(const[k,v]of Object.entries(p.palette))say(k,JSON.stringify(v))});
 const g=L.geographies[geography];console.log(`\nLand: ${geography}. ${g.summary}`);say('building',g.building);say('exterior',g.exterior);say('ground',g.ground);say('plants',g.plants.join(' '));
 const order=[...context].sort((x,y)=>(L.contexts[x].kind==='decay')-(L.contexts[y].kind==='decay'));
 for(const c of order){const p=L.contexts[c];console.log(`\n${c}: ${p.summary}`);say('craft',p.craft);say('layout',p.layout)}
 if(order.length>1&&L.contexts[order.at(-1)].kind==='decay')console.log(`\nRead it as history: built ${order.slice(0,-1).join(' and ')}, then ${order.at(-1)}. Lay it out whole first, then age it.`);
 console.log('\nMust have:');for(const n of b.needs)console.log(n.use?`  ${n.use}${opt(n.look)}${n.any.length>1?`   (or ${n.any.filter(x=>x!==n.use).join(', ')})`:''}`:`  MISSING ${n.any.join(' or ')}`);if(!b.needs.length)console.log('  nothing written down for this place: decide it from its purpose, and add it to library/search.json');
 console.log('\nSuits it, best first:');for(const s of b.suits.slice(0,24))console.log(`  ${s.id}${opt(s.look)}   ${s.why.join(', ')}`);
 if(b.leave.length)console.log('\nLeave out: '+b.leave.map(f=>`${f.id} (${f.bad})`).join('; '));
 if(b.plain.length)console.log(`\nNo ${culture[0]} look yet for: ${b.plain.join(', ')}. The plain one serves; say so in the report.`);
 if(b.missing.length)console.log('\nThe library lacks: '+b.missing.join('; '));
}
/* what the map test names. Questions to look at, not failures. A map without identity is left in peace */
export function checkIdentity(dir){
 const file=path.join(dir,'adventure.json');if(!fs.existsSync(file))return[];
 const cfg=read(file),rooms=(cfg.rooms??[]).map(r=>{const f=path.join(dir,'rooms',r.id,'room.json');return{...(fs.existsSync(f)?read(f):{}),id:r.id,floor:r.floor}});
 if(!cfg.identity&&!cfg.buildings&&!rooms.some(r=>r.identity))return[];
 const L=identityLibrary(),out=[],groups=new Map(),js=d=>fs.existsSync(d)?fs.readdirSync(d).filter(f=>f.endsWith('.js')).map(f=>fs.readFileSync(path.join(d,f),'utf8')).join('\n'):'';
 const named=s=>[...L.manifest.keys()].filter(id=>new RegExp(`['"]${id}['"]|\\b${id}\\(`).test(s)),floorArt=Object.fromEntries((cfg.floors??[]).map(f=>[f.id,named(js(path.join(dir,'floors',f.id)))]));
 for(const r of rooms){
  const building=cfg.buildings?.[r.building],who=resolveIdentity({map:cfg.identity,floor:(cfg.floors??[]).find(f=>f.id===r.floor)?.identity,building,room:r.identity});
  const pieces=[...(r.objects??[]),...(r.placements??[]),...(r.mechanisms??[]).filter(m=>m.asset),...(r.assemblies??[]).map(a=>({asset:a.type}))],count={};
  const seen=new Set();for(const p of pieces){count[p.asset]=(count[p.asset]??0)+1;const bad=misfit(p.asset,who,p.options);if(bad&&!seen.has(p.asset)){seen.add(p.asset);out.push(`${r.id}: ${p.asset} ${bad}; here it is ${who.culture.join(' with ')}, ${who.geography}${who.context.length?', '+who.context.join(' + '):''}. Another piece, or an exception with its reason`)}}
  for(const id of L.ornaments)if(count[id]>4)out.push(`${r.id}: ${count[id]} times ${id}; repeated ornament stops meaning anything`);
  const own=[...Object.keys(count),...named(js(path.join(dir,'rooms',r.id)))],key=r.identity?.place?'room '+r.id:r.building?'building '+r.building:'map';
  const place=r.identity?.place??building?.place??(r.building?undefined:cfg.identity?.place);if(!place)continue;
  const g=groups.get(key)??groups.set(key,{place,who,have:new Set()}).get(key);for(const id of [...own,...(floorArt[r.floor]??[])])g.have.add(id);
 }
 for(const[key,g]of groups)for(const n of L.places[placeOf(g.place,L)].needs??[])if(!n.split('|').some(id=>g.have.has(id)))out.push(`${key}: a ${placeOf(g.place,L)} without ${n.split('|').join(' or ')}`);
 return out;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const dir=path.resolve(process.argv[2]||'.'),cfg=read(path.join(dir,'adventure.json')),show=w=>`${w.place??'-'}: ${w.culture.join(' with ')}, ${w.geography}${w.context.length?', '+w.context.join(' + '):''}`;
 console.log(`${cfg.title}  ${show(resolveIdentity({map:cfg.identity}))}`);
 for(const r of cfg.rooms){const f=read(path.join(dir,'rooms',r.id,'room.json'));console.log(`  ${r.id}${f.building?' ('+f.building+')':''}  ${show(resolveIdentity({map:cfg.identity,floor:cfg.floors.find(x=>x.id===r.floor)?.identity,building:cfg.buildings?.[f.building],room:f.identity}))}`)}
 const l=checkIdentity(dir);console.log(l.length?l.map(s=>'LOOK  '+s).join('\n'):'Nothing to look at');
}
