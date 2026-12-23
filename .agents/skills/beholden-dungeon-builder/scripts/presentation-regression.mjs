// Real Firefox pointer and keyboard acceptance against the distributed offline runtime.
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {launchFirefox} from './firefox.mjs';
import {testArtifacts} from './test-artifacts.mjs';
import {bake} from './bake.mjs';
import {buildRuntime} from './runtime.mjs';

const root=fileURLToPath(new URL('../../../../',import.meta.url));
const evidence=testArtifacts('presentation-firefox');
console.log('Artifacts:',evidence);
// builds its own runtime and fixture package into the test artifacts; dist/ is only for what the user plays
let [pkg,existing=path.join(root,'dungeons/shadow-temple-r1/shadow-temple-r1.bdb')]=process.argv.slice(2).filter(a=>a!=='--show');
if(!pkg){pkg=path.join(evidence,'tabletop-presentation.bdb');await bake(fileURLToPath(new URL('./fixtures/tabletop-presentation',import.meta.url)),pkg,{quiet:true})}
const d=await launchFirefox(buildRuntime(path.join(evidence,'runtime.html')).out+'?test',{pkg,width:1450,height:950,show:process.argv.includes('--show')});
const check=async(label,expression)=>{
 assert.ok(await d.ev(expression),label);console.log('PASS',label);
};
const until=async(label,expression)=>{
 for(let i=0;i<70;i++){if(await d.ev(expression).catch(()=>false)){console.log('PASS',label);return}await d.sleep(80)}
 throw Error(label+' timed out: '+JSON.stringify({errors:d.errors}));
};
const dm=s=>d.clickOn(s,'dm');
const textButton=async(text,where='dm',scope='#dm-ctx-menu')=>{
 const ev=where==='dm'?d.dmEv:d.ev;
 const p=await ev(`(()=>{const b=[...document.querySelectorAll(${JSON.stringify(scope+' button')})].find(b=>b.textContent.trim()===${JSON.stringify(text)});if(!b)return null;b.scrollIntoView({block:'nearest'});const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
 assert.ok(p,'Missing button '+text);
 await d.click(...p,where);
};
const point=async(x,y,where='dm',right=true)=>{
 const p=await d.ev(where==='dm'?`(()=>{const b=DM.document.querySelector('#ovc').getBoundingClientRect();return [b.left+${x}/FW*b.width,b.top+${y}/FH*b.height]})()`:
  `[innerWidth/2+(${x}-view.cx)*scale,innerHeight/2+(${y}-view.cy)*scale]`);
 await (right?d.rightClick:d.click)(...p,where);
};
const fill=async(selector,text,where='dm')=>{
 await d.clickOn(selector,where);
 for(const key of text)await d.key(key,where);
};
const save=(where='dm')=>d.clickOn('#map-tool-editor [type=submit]',where);
const menuAt=async(x,y,label,where='dm')=>{await point(x,y,where);await textButton(label,where)};
const location=async id=>{await dm('#dm-loc-trigger');await dm('[data-loc="'+id+'"]')};
const pixel=(x,y)=>`(()=>{const c=$('grid'),[a,b,r,z]=closeUp()?VIEWR:[0,0,FW,FH];return [...c.getContext('2d').getImageData(Math.round((${x}-a)/(r-a)*c.width),Math.round((${y}-b)/(z-b)*c.height),1,1).data]})()`;
try{
 console.log(await d.ev('navigator.userAgent'));
 assert.ok(await d.openDM(),'DM window opened with Shift+D');
 await menuAt(315,210,'Place marker');
 await d.key('\uE010','dm');
 await d.key('\uE013','dm');
 await dm('#map-tool-editor [name=players]');await save();
 await check('visible grid square snaps to centre on a tiled floor', "TILES.on&&ALL.mapNotes[0]?.kind==='square'&&ALL.mapNotes[0].x%60===30&&ALL.mapNotes[0].y%60===30&&ALL.mapNotes[0].players");
 const [sx,sy]=await d.ev('[ALL.mapNotes[0].x,ALL.mapNotes[0].y]');
 await check('player canvas draws the revealed square',pixel(sx,sy)+'[3]>0');
 await menuAt(sx,sy,'Move marker');
 await point(1455,307,'dm',false);
 await check('marker moves into its new room without revealing it',"ALL.mapNotes[0]?.x===1470&&ALL.mapNotes[0].y===330&&ALL.mapNotes[0].room==='gate'&&!ALL.seen.gate");
 await check('concealed marker is absent from the player render pass',pixel(1470,330)+'[3]===0');
 await point(1270,180,'dm',false);
 await check('revealing a room draws the already-anchored square', 'ALL.seen.gate&&'+pixel(1470,330)+'[3]>0');
 await menuAt(1470,330,'Edit marker');
 await fill('#map-tool-editor [name=text]','Gate');
 await fill('#map-tool-editor [name=elevation]','10 ft');
 await save();
 await check('marker edits preserve shape, position and optional elevation',"ALL.mapNotes[0].text==='Gate'&&ALL.mapNotes[0].elevation==='10 ft'&&ALL.mapNotes[0].x===1470");
 await menuAt(510,240,'Add map note');
 await fill('#map-tool-editor textarea','Secret < 8');
 await save();
 await check('map note is saved as DM-only',"ALL.mapNotes.some(m=>m.kind==='note'&&m.text==='Secret < 8'&&!m.players)&&!document.body.innerText.includes('Secret')");
 await menuAt(1380,270,'Add object note');
 await fill('#map-tool-editor textarea','Lever');
 await save();
 await check('object note keeps the addressable object ID',"ALL.mapNotes.some(m=>m.kind==='note'&&m.object==='lever'&&m.room==='gate')");
 await menuAt(660,240,'Add room note');
 await fill('#map-tool-editor textarea','Hearth');
 await save();
 await check('room note binds to room without a world point',"ALL.mapNotes.some(m=>m.kind==='note'&&m.room==='hearth'&&m.x===null)");
 // the Notes tab: every note in full, and a click on a note's icon opens it there
 await point(510,240,'dm',false);
 await check('clicking a note on the overview opens it in the Notes tab',"dmActiveTab==='dmnotes'&&DM.document.querySelector('.bdb-note.on p').textContent==='Secret < 8'&&ALL.seen.hearth");
 await check('the Notes tab lists every note, with its room or object',"[...DM.document.querySelectorAll('.bdb-note p')].map(p=>p.textContent).sort().join()==='Hearth,Lever,Secret < 8'&&[...DM.document.querySelectorAll('.bdb-note-where')].some(e=>e.textContent==='Gate Room \u00b7 Gate Lever')");
 await d.shot(path.join(evidence,'dm-notes.png'),'dm');
 await dm('.bdb-note.on [data-note-do=edit]');
 await d.shot(path.join(evidence,'dm-note-editor.png'),'dm');
 await check('the note editor is laid out: text box over the full width, buttons below it',"(()=>{const e=DM.document.querySelector('#map-tool-editor'),t=e.querySelector('textarea').getBoundingClientRect(),b=e.querySelector('[type=submit]').getBoundingClientRect(),w=e.querySelector('form').getBoundingClientRect();return Math.abs(t.width-w.width)<2&&b.top>=t.bottom&&t.height>=140})()");
 await dm('#map-tool-editor [type=button]');
 await menuAt(240,240,'Place marker','player');
 await save('player');
 await check('main map places a DM-only marker without any mode toggle',"ALL.mapNotes.filter(m=>!m.players&&m.kind==='pin').length===1");
 await check('private marker stays hidden on the main map while DM notes stay out of player DOM',"!document.querySelector('#map-tool-editor')&&!document.body.innerText.includes('Secret')");
 await d.wheel(650,520,-220);
 await check('zoom leaves stored marker coordinates fixed',"view.z>1&&ALL.mapNotes.some(m=>m.x===1470&&m.y===330)");
 const previousCamera=await d.ev('view.cx');
 await d.drag(780,490,670,490,2);
 await check('right-drag pan keeps the marker anchored in the tiled render pass','view.cx>'+previousCamera+'&&'+pixel(1470,330)+'[3]>0');
 await d.viewport(1200,800);
 await check('resizing Firefox keeps the marker at the same world point','innerWidth===1200&&'+pixel(1470,330)+'[3]>0');
 await d.viewport(1450,850);
 await dm('#tab-session');
 await dm('[data-c="exportsave"]');
 let exported;
 for(let i=0;i<40&&!exported;i++){exported=d.downloads().find(f=>f.endsWith('.bdb-save.json'));if(!exported)await d.sleep(100)}
 assert.ok(exported,'export downloaded');
 assert.equal(JSON.parse(fs.readFileSync(exported)).state.mapNotes.length,5);
 await d.dmMap(); await menuAt(1470,330,'Remove marker');
 await check('remove deletes the square',"!ALL.mapNotes.some(m=>m.kind==='square')");
 await dm('#tab-session');await dm('[data-c="undo"]');
 await check('unified undo restores the marker',"ALL.mapNotes.some(m=>m.kind==='square'&&m.x===1470)");
 await location('room:gate');
 await dm('#tab-interactions');
 // an object the room lists only in hits(): its row menu must survive a right-click on the map, which looks the floor's objects up anew
 const rowMenu=async when=>{
  const at=await d.dmEv(`(()=>{const b=document.querySelector('.bdb-kebab[data-kebab-obj=stairs]');if(!b)return null;b.closest('details').open=true;b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
  assert.ok(at,'the stairs have a row');await d.click(...at,'dm');
  await until('the row menu opens '+when,"(()=>{const m=DM.document.querySelector('#dm-ctx-menu');return !!m&&!m.hidden&&m.querySelector('.bdb-ctx-title').textContent==='Stairs'})()");
  await d.key('\uE00C','dm');
 };
 await rowMenu('at first');
 await point(...await d.ev('[view.cx,view.cy]'),'player');
 await until('right-click on the map opens a menu there',"(()=>{const m=document.querySelector('#dm-ctx-menu');return !!m&&!m.hidden})()");
 await d.key('\uE00C');
 await rowMenu('after a right-click on the map');
 await dm('[data-c="gate>gate"]');
 await until('the DM row raises the gate',"ALL.rooms.gate.open&&ANIMS.gate.gate===1");
 await location('room:vault');
 await until('a location on another floor changes floor',"scene.id==='cistern'");
 await check('gallery markers stay off the cistern render pass',pixel(450,330)+'[3]===0');
 await d.reload();
 await check('save survives a real Firefox reload',"scene.id==='cistern'&&ALL.mapNotes.length===5");
 assert.ok(await d.openDM());
 await dm('#tab-session');await dm('[data-c="importsave"]');await d.setFile('#bdb-save-input',exported,'dm');
 await d.top('window.beforeImport=BDB_RTE.playing.frame');
 await dm('[data-c="importsave:yes"]');
 for(let i=0;i<100&&await d.top('beforeImport.isConnected');i++)await d.sleep(60);
 await d.enter();
 await until('import restores annotations and the exported gallery state',"scene.id==='gallery'&&ALL.mapNotes.some(m=>m.text==='Secret < 8')&&ALL.mapNotes.length===5");
 assert.ok(await d.openDM());await d.dmMap();
 await dm('[data-map-clear="floor"]');
 await check('floor clear preserves all DM annotations',"ALL.mapNotes.length===3&&ALL.mapNotes.every(m=>m.kind==='note')");
 const spellsHeight="DM.document.querySelector('#panel-spells').offsetHeight";
 await dm('[data-fold=spells]');
 await check('a click on a section heading folds it',spellsHeight+"<40&&DM.document.querySelector('[data-fold=spells]').getAttribute('aria-expanded')==='false'");
 await d.closeDM();assert.ok(await d.openDM());
 await check('a folded section stays folded when the DM window reopens',spellsHeight+'<40');
 await dm('#tab-spells');
 await check('going to a folded section opens it',spellsHeight+'>40');
 await d.shot(path.join(evidence,'dm-map.png'),'dm');await d.shot(path.join(evidence,'player-map.png'));
 // Shadow Temple R1 is a personal adventure (dungeons/ is not in the repository): played when present
 if(!fs.existsSync(existing))console.log('SKIPPED existing-adventure checks: '+existing+' is not built');else{
  await d.top('window.oldFrame=BDB_RTE.playing.frame');
  await d.enter(existing,true);
  for(let i=0;i<120&&await d.top('oldFrame.isConnected');i++)await d.sleep(80);
  await d.enter();
  await until('unchanged existing package opens in the distributed runtime',"CFG.id!=='tabletop-presentation'&&ready&&ALL.mapNotes.length===0");
  assert.ok(await d.top('!oldFrame.isConnected'),'old adventure frame disposed');
 }
 console.log('Firefox console:',d.errors);
 assert.ok(!d.errors.some(x=>/TypeError|ReferenceError/.test(x)));
 console.log('ALL PASS tabletop presentation');
}finally{await d.close()}

