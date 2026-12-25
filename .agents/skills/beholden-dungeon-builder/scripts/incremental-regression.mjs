import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {bake} from './bake.mjs';
import {captureBuild} from './build.mjs';
import {compileAdventure} from './incremental.mjs';
import {paintCode} from './paint-trace.mjs';
import {launch} from './browser.mjs';
import {testArtifacts} from './test-artifacts.mjs';

const shots=testArtifacts('incremental');
const dir=path.join(shots,'source'),html=path.join(shots,'halls.html');
fs.cpSync(fileURLToPath(new URL('./fixtures/modular-halls',import.meta.url)),dir,{recursive:true});
const manifest=path.join(dir,'adventure.json'),project=JSON.parse(fs.readFileSync(manifest,'utf8'));
const save=()=>fs.writeFileSync(manifest,JSON.stringify(project,null,2));
const edit=(name,before,after)=>{
 const file=path.join(dir,name),text=fs.readFileSync(file,'utf8');
 assert.ok(text.includes(before),name);
 fs.writeFileSync(file,text.replace(before,after));
};
const timings=[];
const measure=async (change,options={})=>{
 const result=await bake(dir,html,{quiet:true,...options});
 const {built,reused,deduped}=result.summary;
 timings.push({change,ms:result.elapsedMs,compiled:built.length,reused:reused.length,deduped});
 if(timings.length<=6)console.log(change,result.elapsedMs+' ms',JSON.stringify(built));
 return result;
};
const record=(p,id)=>{
 const r=p.records[id];
 return r&&{...r,a:p.blobs[r.a],m:r.m===null?null:p.blobs[r.m]};
};
/* the floor pictures a build stores: a new room can make one worth storing, and tiles that show it then point to it */
const grounds=p=>Object.keys(p.records).filter(id=>id.startsWith('ground/')).map(id=>record(p,id).a).sort().join();
function unchanged(before,after,expected){
 const same=grounds(before.prepared)===grounds(after.prepared);
 assert.deepEqual(after.summary.built.filter(id=>!id.startsWith('stamp/')).sort(),expected.toSorted());   // an edit can make a stone common enough to store once
 for(const id of Object.keys(before.prepared.records)){
  if(/^(ground|stamp)\//.test(id)||!same&&(before.prepared.records[id].u||after.prepared.records[id]?.u))continue;
  if(!expected.includes(id))assert.deepEqual(record(after.prepared,id),record(before.prepared,id),id);
 }
}
// how a source is split, and what counts as a change to a picture (paint-trace.mjs)
{
 const source=(a='1',b='2',tone='3',extra='')=>`/* a note */
const TONES={dark:${tone}},LOOK=/[{"'/]\\/\\(/g;
function used(x){return helper(x)+TONES.dark} // }
const helper=x=>x+${a};
function idle(){return \`\${[1].map(v=>{return v})} }\`+${b}}
const BOX=(()=>{const kept=1;
 function open(){return used(kept)}
 function shut(){return ${b}}
 return {open,shut}})();
${extra}`;
 const code=paintCode([source()]),number=key=>code.pieces.find(p=>p.kind==='run'&&p.key===key).id;
 assert.deepEqual(code.pieces.filter(p=>p.kind==='run').map(p=>p.key).sort(),['BOX/open','BOX/shut','helper','idle','used']);
 const uses=code.uses(['used','helper','BOX/open'].map(number)),same=(...a)=>paintCode([source(...a)]).same(uses);
 assert.ok(same(),'the same code');
 assert.ok(same('1','9'),'functions that did not run');
 assert.ok(same('1','2','3','function another(){return 5}'),'a new function nothing used names');
 assert.ok(paintCode([source().replace('a note','another').replace('// }','')]).same(uses),'comments');
 assert.ok(!same('8'),'a function that ran');
 assert.ok(!same('1','2','7'),'a constant it names');
 assert.ok(!same('1','2','3','TONES.dark=4;'),'a statement of its own');
 assert.ok(!paintCode([source().replace('kept=1','kept=2')]).same(uses),'what lies between the functions of a module');
 assert.ok(!paintCode([source().replace('return {open','function helper(){} return {open')]).same(uses),'a new function under a name it uses');
 assert.equal(paintCode(['function broken( {']).sources[0],'function broken( {','a source that cannot be split is left as it is');
}
const cold=await measure('Cold build',{clean:true});
assert.ok(cold.summary.tiles>0);
assert.ok(cold.summary.deduped>0);
assert.deepEqual(cold.prepared.records['sprite/hall/west/plate'],cold.prepared.records['sprite/hall/east/plate']);
const warm=await measure('Unchanged rebuild');
unchanged(cold,warm,[]);
assert.equal(warm.hash,cold.hash);

// an edit to the engine or the library repaints what used it, and gives what a clean build gives
{
 const edited=(find,change)=>{const b=captureBuild(dir);let n=0;const swap=t=>t.includes(find)?(n++,t.replace(find,()=>change)):t;b.framework.engine=b.framework.engine.map(swap);b.framework.env=b.framework.env.map(swap);assert.equal(n,1,find);return b};
 const compile=(b,clean)=>compileAdventure(b,{quality:.78,bakeTiles:true,allLevels:false,clean});
 const screen=await compile(edited('function dmFold(d,id,fold){','function dmFold(d,id,fold){if(!d)return;'),false);
 assert.deepEqual(screen.summary.built,[],'the DM window is in no picture');
 const wall=edited('function wallBlock(L,q,tone,inner,hor){','function wallBlock(L,q,tone,inner,hor){tone=tone.map(c=>c.map?c.map(v=>v*.7):c*.7);');
 const part=await compile(wall,false),built=part.summary.built.length;
 assert.ok(built>0&&part.summary.reused.length>0,'only the pictures with walls: '+built+' of '+cold.summary.built.length);
 assert.notDeepEqual(part.prepared,cold.prepared);
 const whole=await compile(wall,true);
 assert.deepEqual(part.prepared,whole.prepared,'a build that reuses pictures and a clean one are the same');
 console.log('An edited wall painter painted '+built+' of '+whole.summary.built.length+' pictures again');
 unchanged(cold,await bake(dir,html,{quiet:true,clean:true}),cold.summary.built);
}

const d=await launch(html,{shots,width:1280,height:720});
const until=async expression=>{
 for(let i=0;i<100;i++){
  if(await d.ev(expression))return;
  await d.sleep(50);
 }
 throw Error('Timed out waiting for '+expression);
};
try{
 await d.shot('01-cold-hall');
 await d.tap('lever');
 assert.equal(await d.ev("roomState('west').objects.lever.pulls"),1);
 assert.equal(await d.ev("roomState('east').hatch"),true);
 await d.ev('window.__passage=[performance.timeOrigin,scene,SCENE_ART.entries.get(scene.id).map,gl.canvas,view.z,view.cx,view.cy]');
 await d.tap('eastArch');
 assert.equal(await d.ev('room.id'),'east');
 assert.ok(await d.ev('[performance.timeOrigin,scene,SCENE_ART.entries.get(scene.id).map,gl.canvas,view.z,view.cx,view.cy].every((v,i)=>v===__passage[i])'));
 await d.tap('stairsDown');
 await until("scene.id==='below'");
 await d.tap('keystone');
 await d.shot('02-vault');

 edit('rooms/west/furniture.js','w:98','w:104');
 const furniture=await measure('Furniture modification');
 unchanged(warm,furniture,['stamps/hall','map/hall','overview/hall/0.5/0/0','tile/hall/2/0/0']);
 assert.notDeepEqual(record(warm.prepared,'tile/hall/2/0/0'),record(furniture.prepared,'tile/hall/2/0/0'));
 assert.deepEqual(warm.prepared.records['map/hall'].meta.walls,furniture.prepared.records['map/hall'].meta.walls);

 const boundaryFile=path.join(dir,'connections/arch/geometry.json');
 const arch=JSON.parse(fs.readFileSync(boundaryFile,'utf8'));
 arch.runs[0][1][1]=114;arch.door[0][1]=114;
 fs.writeFileSync(boundaryFile,JSON.stringify(arch,null,2));
 const wall=await measure('Shared wall modification');
 unchanged(furniture,wall,['stamps/hall','map/hall','overview/hall/0.5/0/0','tile/hall/2/1/0','tile/hall/2/1/1','tile/hall/2/2/0','tile/hall/2/2/1']);
 assert.notDeepEqual(wall.prepared.records['map/hall'].meta.walls,furniture.prepared.records['map/hall'].meta.walls);
 assert.equal(wall.prepared.records['map/hall'].meta.walls.length,2);

 edit('rooms/west/logic.js','const step=1','const step=2');
 edit('rooms/west/logic.js','lever:{pulls:0}','lever:{pulls:0,labelVisible:true},marker:{enabled:true}');
 const logic=await measure('Puzzle logic modification');
 unchanged(wall,logic,[]);
 assert.notEqual(wall.hash,logic.hash);
 edit('rooms/west/notes.html','opens the stair hatch','unlocks the stair hatch');
 const notes=await bake(dir,html,{quiet:true});
 unchanged(logic,notes,[]);
 assert.notEqual(logic.hash,notes.hash);

 const annex={name:'Annex',revealed:true,area:[960,24,240,312],
  art:[{id:'floor',file:'floor.js',pass:'terrain',bounds:[960,24,240,312],data:[960,24,240,312]}]};
 project.rooms.push({id:'annex',floor:'hall'});
 project.connections.push({id:'annexPassage',rooms:['east','annex']});
 save();
 fs.mkdirSync(path.join(dir,'rooms','annex'));
 fs.writeFileSync(path.join(dir,'rooms/annex/room.json'),JSON.stringify(annex,null,2));
 fs.copyFileSync(path.join(dir,'rooms/east/floor.js'),path.join(dir,'rooms/annex/floor.js'));
 fs.writeFileSync(path.join(dir,'rooms/annex/logic.js'),`return {
  hits:()=>[{id:'eastHall',x:988,y:160,r:20,click:()=>goTo(links.annexPassage.to)}]
 };`);
 edit('rooms/east/logic.js',"{id:'westArch'", "...(links.annexPassage?[{id:'annexDoor',x:929,y:160,r:20,click:()=>goTo(links.annexPassage.to)}]:[]),\n  {id:'westArch'");
 const added=await measure('Add connected room');
 unchanged(notes,added,['stamps/hall','map/hall','overview/hall/0.5/0/0','overview/hall/0.5/1/0',
  'tile/hall/2/3/0','tile/hall/2/3/1','tile/hall/2/4/0','tile/hall/2/4/1']);

 await d.reload();
 assert.equal(await d.ev('room.id'),'vault');
 assert.ok(await d.ev('S.objects.keystone.used'));
 assert.deepEqual(await d.ev("roomState('west').objects"),{lever:{pulls:1,labelVisible:true},marker:{enabled:true}});
 assert.equal(await d.ev("roomState('east').hatch"),true);
 await d.tap('stairsUp');
 await until("room.id==='east'");
 await d.tap('annexDoor');
 assert.equal(await d.ev('room.id'),'annex');
 await d.tap('eastHall');
 await d.tap('westArch');
 await d.tap('lever');
 assert.equal(await d.ev('S.objects.lever.pulls'),3);
 assert.ok(await d.openDM());
 assert.ok((await d.dmEv("document.getElementById('notes').textContent")).includes('unlocks the stair hatch'));
 await d.ev('DM.close();Object.assign(view,{z:4,cx:450,cy:168});viewChanged()');
 await until("tileLevel()===2&&tilesIn(2,VIEWR,0).every(([x,y])=>TILES.map.has(tileKey(scene.id,2,x,y)))");
 const seam=await d.ev(`(async()=>{
  const tiles=await Promise.all([0,1].map(x=>readArtwork(artworkKey('tile','hall',2,x,0))));
  const m0=tiles.map(({m})=>m.width);
  const sides=tiles.map(({a,m},i)=>{
   const canvas=Object.assign(document.createElement('canvas'),{width:m.width,height:m.height});
   const context=canvas.getContext('2d');
   context.drawImage(m,0,0);
   releaseDecodedImage(a);releaseDecodedImage(m);
   // Material maps are stored smaller than their tile, so the shared strip is measured in their own pixels.
   const k=m0[i]/(TILES.T+2*TILES.A);
   return context.getImageData(i===0?TILES.T*k:0,2*TILES.A*k,2*TILES.A*k,(TILES.T-2*TILES.A)*k).data;
  });
  return {size:m0,pixels:sides[0].length,max:sides[0].reduce((max,value,i)=>Math.max(max,Math.abs(value-sides[1][i])),0)};
 })()`);
 console.log('Tile seam',JSON.stringify(seam));
 assert.ok(seam.pixels>0&&seam.max<=6,'overlap exceeds the existing 6/255 tile seam budget: '+JSON.stringify(seam));
 await d.shot('03-incremental-detail');
 assert.ok(await d.ev('TILES.bytes<=TILES.budget&&SCENE_ART.bytes<=SCENE_ART.budget'));
 assert.deepEqual(await d.ev('[PREPARED_STATE.paintCalls,PREPARED_STATE.spritePaintCalls,PREPARED_STATE.tilePaintCalls,PREPARED_STATE.fallbacks]'),[0,0,0,[]]);
 assert.ok(!d.requests.some(url=>/^(https?|wss?):/.test(url)));
 assert.deepEqual(d.errors,[]);

 const clean=await measure('Clean equivalence',{clean:true});
 assert.deepEqual(added.prepared,clean.prepared);
 assert.equal(added.hash,clean.hash,'clean and incremental HTML must be byte-identical');

 // Removing the last addition never resurrects its art, interaction, or stale room state.
 project.rooms.pop();project.connections.pop();save();
 const removed=await measure('Remove connected room');
 assert.deepEqual(removed.prepared,notes.prepared);
 await d.reload();
 assert.equal(await d.ev("CFG.rooms.some(r=>r.id==='annex')"),false);
}finally{
 fs.writeFileSync(path.join(shots,'timings.json'),JSON.stringify(timings,null,2));
 await d.close();
}
console.log('ALL PASS modular room dependencies, incremental equivalence and saved state in '+shots);
