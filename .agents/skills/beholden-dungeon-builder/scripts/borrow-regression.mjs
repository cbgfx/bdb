// A floor borrowed from another adventure ("from" in adventure.json) is the same map: same artwork, rooms and behaviour, one source.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {bake} from './bake.mjs';import {readAdventure} from './adventure.mjs';import {captureBuild} from './build.mjs';import {launch} from './browser.mjs';import {testArtifacts} from './test-artifacts.mjs';
const shots=testArtifacts('borrow'),at=(...p)=>path.join(shots,...p),put=(f,v)=>{fs.mkdirSync(path.dirname(at(f)),{recursive:true});fs.writeFileSync(at(f),typeof v==='string'?v:JSON.stringify(v))};
fs.cpSync(fileURLToPath(new URL('./fixtures/modular-halls',import.meta.url)),at('halls'),{recursive:true});
put('halls/data/lore.json',{word:'lantern'});put('halls/library.js','const hallsWord=()=>DATA.lore.word;\n');
const host=(floor={},extra={})=>({id:'host',title:'Host',floors:[{id:'cellar',size:[720,360],level:-1,art:[{id:'g',file:'g.js',pass:'terrain',bounds:[0,0,720,360]}]},{id:'hall',from:'../halls',...floor}],
 rooms:[{id:'den',floor:'cellar'}],connections:[{id:'up',rooms:['den','west']}],...extra});
put('host/adventure.json',host());put('host/library.js','const denWord="den";\n');
put('host/floors/cellar/g.js','flagstones(L,box(0,0,720,360),{x:0,y:0,w:720,h:360});');
put('host/rooms/den/room.json',{name:'Den',area:[0,0,720,360]});
put('host/rooms/den/logic.js',"return{hits:()=>[{id:'up',x:360,y:180,r:40,click(){goTo(links.up.to)}}]};");
const stairs=fs.readFileSync(at('halls/rooms/east/logic.js'),'utf8');
assert.throws(()=>readAdventure(at('host')),/east relies on links\.stairs/);console.log('PASS a room that relies on a connection left behind is named at build time');
put('halls/rooms/east/logic.js',stairs.replace('links.stairs.data.at','links.stairs?.data.at||[810,226]'));
const pass=t=>console.log('PASS '+t);
const [own,borrowed]=[await bake(at('halls'),at('halls.html'),{quiet:true}),await bake(at('host'),at('host.html'),{quiet:true})];
const art=p=>Object.fromEntries(Object.entries(p.records).filter(([id])=>!/^(ground|stamp)\//.test(id)).map(([id,r])=>[id,[p.blobs[r.a],r.m==null?null:p.blobs[r.m]]]));
{const a=art(own.prepared),b=art(borrowed.prepared),shared=Object.keys(a).filter(id=>id in b);
 assert.ok(shared.some(id=>/hall/.test(id))&&shared.some(id=>/west/.test(id)),'floor and room artwork is present: '+Object.keys(b));
 for(const id of shared)assert.deepEqual(b[id],a[id],id);pass(`${shared.length} borrowed pictures are identical to the original's`)}
{const a=readAdventure(at('host'));
 assert.deepEqual(a.logic.map(l=>l.room.id),['den','west','east']);assert.deepEqual(a.cfg.floors[1].size,[2160,360]);assert.equal(a.cfg.floors[1].from,undefined);
 assert.deepEqual(Object.keys(a.logic[2].links),['arch']);pass('the floor brings its rooms and inner connections, and cuts the stairs that leave it')}
{put('host/adventure.json',host({name:'Hall by night',ambient:[.2,.2,.3]}));const f=readAdventure(at('host')).cfg.floors[1];
 assert.equal(f.name,'Hall by night');assert.deepEqual(f.ambient,[.2,.2,.3]);pass('name and light can differ')}
const refuses=(what,setup,why)=>{setup();assert.throws(()=>captureBuild(at('host')),why,what);put('host/adventure.json',host());put('host/library.js','const denWord="den";\n');pass('refused: '+what)};
refuses('a floor that does not exist there',()=>put('host/adventure.json',host({id:'attic'})),/no floor attic.*hall, below/);
refuses('a missing adventure',()=>put('host/adventure.json',host({from:'../nowhere'})),/nowhere has no adventure/);
refuses('changing the borrowed artwork',()=>put('host/adventure.json',host({size:[600,600]})),/cannot change size/);
refuses('a room of the same id',()=>put('host/adventure.json',host({},{rooms:[{id:'den',floor:'cellar'},{id:'west',floor:'cellar'}]})),/brings a room west/);
refuses('two libraries that declare one name',()=>put('host/library.js','function hallsWord(){}\n'),/both declare hallsWord/);
refuses('two libraries that declare one name later in a line',()=>put('host/library.js','const a=1, hallsWord=2;\n'),/do not fit together.*hallsWord/);
const before=(await bake(at('host'),at('host.html'),{quiet:true})).summary.built;assert.deepEqual(before,[]);
fs.appendFileSync(at('halls/floors/hall/ground.js'),"\nfill(L,box(40,40,60,60),'#aa3322');\n");
const changed=await bake(at('host'),at('host.html'),{quiet:true}),again=await bake(at('halls'),at('halls.html'),{quiet:true});
assert.ok(changed.summary.built.length);{const a=art(again.prepared),b=art(changed.prepared);for(const id of Object.keys(a))if(id in b)assert.deepEqual(b[id],a[id],id)}pass('an edit in the original reaches both at the next build');
const d=await launch(at('host.html'),{shots});
try{await d.sleep(1200);await d.tap('up');await d.sleep(1500);assert.equal(await d.ev('scene.id'),'hall');assert.equal(await d.ev('hallsWord()+denWord'),'lanternden');
 await d.shot('hall');assert.equal(d.errors.length,0,String(d.errors));pass('played: the way up leads onto the borrowed floor, whose library and data came along')}finally{await d.close()}
console.log('ALL PASS borrowed floors in '+shots);
