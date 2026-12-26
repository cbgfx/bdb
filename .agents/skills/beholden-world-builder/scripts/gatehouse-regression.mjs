import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {launchFirefox} from './firefox.mjs';
import {bake} from './bake.mjs';
import {buildRuntime} from './runtime.mjs';
import {testArtifacts} from './test-artifacts.mjs';
// builds its own runtime and fixture package into the test artifacts; dist/ is only for what the user plays
const evidence=testArtifacts('gatehouse');
console.log('Artifacts:',evidence);
const pkg=path.join(evidence,'lantern-gatehouse.bwb');await bake(fileURLToPath(new URL('./fixtures/lantern-gatehouse',import.meta.url)),pkg,{quiet:true});
const tavern=path.join(evidence,'destructible-tavern.bwb');await bake(fileURLToPath(new URL('./fixtures/destructible-tavern',import.meta.url)),tavern,{quiet:true,cacheAs:'gatehouse-tavern'});
const d=await launchFirefox(buildRuntime(path.join(evidence,'runtime.html')).out+'?test',{pkg,width:1450,height:950});
const dm=s=>d.clickOn(s,'dm');
const check=async(label,expr)=>{
 for(let i=0;i<50;i++){if(await d.ev(expr).catch(()=>false)){console.log('PASS',label);return} await d.sleep(80)}
 throw Error(label+' '+JSON.stringify({errors:d.errors,floor:await d.ev('scene.id')}));
};
const pos=async(x,y,dm=false)=>d.ev(dm?
 `(()=>{const b=DM.document.getElementById('ovc').getBoundingClientRect();return [b.left+${x}/FW*b.width,b.top+${y}/FH*b.height]})()`:
 `[innerWidth/2+(${x}-view.cx)*scale,innerHeight/2+(${y}-view.cy)*scale]`);
const click=async(x,y)=>d.click(...await pos(x,y));
const right=async(x,y)=>d.rightClick(...await pos(x,y,true),'dm');
async function menu(label){
 const p=await d.dmEv(`(()=>{const b=[...document.querySelectorAll('#dm-ctx-menu button')].find(e=>e.firstElementChild.textContent===${JSON.stringify(label)});if(!b)return null;const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
 assert.ok(p,'Missing menu item '+label);
 await d.click(...p,'dm');
}
try{
 await d.shot(path.join(evidence,'01-approach.png'));
 assert.ok(await d.openDM());
 await click(450,717);
 await check('canonical entrance leaf opens',"ENV.object('entrance').state().o===1");
 await d.ev("ENV.object('entrance').state().o=0;ALL.seen.guard=false;save();requestFrame();0");await d.sleep(900);
 await click(459,745);
 await check('a door listed in an unseen room opens from the side the players have seen',"ENV.object('entrance').state().o===1&&ALL.seen.guard");
 assert.ok(await d.ev("!ALL.seen.store&&!scene.rooms.find(r=>r.id==='gate').hits().some(h=>h.id==='store-panel')"),'concealed panel has no hit');
 await click(374,340);
 await check('click ignites canonical hearth',"ALL.rooms.guard.guardHearthOn");
 await check('hearth effects reach lit animation level',"ANIMS.guard.guardHearthFire>.6");
 await d.shot(path.join(evidence,'02-hearth.png'));
 await click(374,340);
 await check('extinguishing settles the visuals',"!ALL.rooms.guard.guardHearthOn&&ANIMS.guard.guardHearthFire<.16");
 await d.shot(path.join(evidence,'02b-extinguished.png'));
 await d.dmMap();await right(960,440);await menu('Discover');
 await check('DM discovery enables the concealed entrance while room stays fogged',"ENV.object('store-panel').state().disc&&!ALL.seen.store");
 await click(950,440);
 await check('opening the discovered panel reveals the storeroom',"ENV.object('store-panel').state().o&&ALL.seen.store");
 await d.sleep(750);await d.shot(path.join(evidence,'06-discovered-storeroom.png'));
 await right(615,530);await menu('Place marker');await dm('#map-tool-editor [type=submit]');
 await check('marker placed in DM overview',"ALL.mapNotes.length===1");
 const [x,y]=await d.ev('[ALL.mapNotes[0].x,ALL.mapNotes[0].y]');
 await right(x,y);await menu('Edit marker');await dm('#map-tool-editor [name=elevation]');await d.key('5','dm');await dm('#map-tool-editor [type=submit]');
 await check('marker edited',"ALL.mapNotes[0].elevation==='5'");
 await right(x,y);await menu('Remove marker');
 await right(625,508);await menu('Add map note');await dm('#map-tool-editor textarea');await d.key('X','dm');await dm('#map-tool-editor [type=submit]');
 await check('private annotation lives only in DM presentation',"ALL.mapNotes.length===1&&ALL.mapNotes[0].kind==='note'&&!ALL.mapNotes[0].players&&!document.querySelector('#map-tools')");
 await d.shot(path.join(evidence,'03-dm-overview.png'),'dm');
 await dm('#tab-environment');await dm('[data-c="weather:rain"]');
 await check('rain starts outdoors',"ALL.weather==='rain'");
 await d.shot(path.join(evidence,'04-rain.png'));
 await click(795,553);
 await check('canonical lever starts movement',"anim.mech.portcullis.p>0&&anim.mech.portcullis.p<1");
 await check('the grille settles raised',"anim.mech.portcullis.p===1");
 await d.shot(path.join(evidence,'04b-raised-portcullis.png'));
 await click(900,712);
 await check('stairs lead to sheltered undercroft',"scene.id==='undercroft'");
 await d.shot(path.join(evidence,'05-undercroft.png'));
 await dm('#tab-session');await dm('[data-c="exportsave"]');
 let exported;
 for(let i=0;i<50&&!exported;i++){exported=d.downloads().find(f=>f.endsWith('.bwb-save.json'));if(!exported)await d.sleep(80)}
 assert.ok(exported,'save exported from the Session tab');
 await d.reload();
 await check('reload restores floor, discovery, gate and notes',"scene.id==='undercroft'&&ALL.seen.store&&ALL.mapNotes.length===1&&ALL.rooms.gate.mech.portcullis.at==='raised'");
 assert.ok(await d.openDM());
 await dm('#tab-session');await dm('[data-c="importsave"]');await d.setFile('#bwb-save-input',exported,'dm');
 await d.top('window.beforeImport=BWB_RTE.playing.frame');
 await dm('[data-c="importsave:yes"]');
 for(let i=0;i<110&&await d.top('beforeImport.isConnected');i++)await d.sleep(80);
 await d.enter();await check('exported save imports through Firefox',"scene.id==='undercroft'&&ALL.seen.store&&ALL.mapNotes.length===1");
 assert.ok(await d.openDM());
 // a second adventure in the same runtime
 {
 await d.top('window.oldFrame=BWB_RTE.playing.frame');
 await d.enter(tavern,true);
 for(let i=0;i<130&&await d.top('oldFrame.isConnected');i++)await d.sleep(80);
 await d.enter();
 await check('existing Destructible Tavern loads in the same distributed runtime',"CFG.id==='destructible-tavern'");
 assert.ok(await d.top('!oldFrame.isConnected'),'old adventure frame disposed');
 assert.ok(await d.openDM());
 const tavernHearth=()=>d.ev(`JSON.stringify(ALL.rooms)`),lit0=await tavernHearth();await click(1180,175);await d.sleep(300);assert.notEqual(await tavernHearth(),lit0,'existing tavern hearth answers a click');await click(1180,175);
 await dm('#tab-environment');await dm('[data-c="weather:storm"]');
 await check('existing tavern storm starts',"ALL.weather==='storm'");
 await d.dmMap();await right(1401,540);await menu('Discover');
 await check('existing tavern secret entrance is discoverable through its original context action',"ENV.object('wall').state().disc");
 await click(1380,540);
 await check('existing tavern secret door still reveals its storeroom',"ENV.object('wall').state().o&&ALL.seen.storeroom");
 await d.shot(path.join(evidence,'07-existing-tavern.png'));
 }
 assert.deepEqual(d.errors,[]);
 console.log('ALL PASS gatehouse and existing adventure Firefox acceptance');
}finally{await d.close()}

