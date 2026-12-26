// What a table depends on between and during sessions: undo that survives a restart, save files, dropped files, and packages that are old,
// altered or not what they claim to be. Real clicks, drops, downloads and file dialogs, in the runtime page.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {bake} from './bake.mjs';import {launch} from './browser.mjs';import {buildRuntime} from './runtime.mjs';import {testArtifacts} from './test-artifacts.mjs';import {readZip,writeZip} from '../runtime/package.mjs';import {readBank} from './bank.mjs';
const shots=testArtifacts('session'),at=n=>path.join(shots,n),json=f=>JSON.parse(fs.readFileSync(f,'utf8'));
let n=0;const ok=(name,v,info='')=>{n++;assert.ok(v,name+(info?': '+(typeof info==='string'?info:JSON.stringify(info)):''));console.log('PASS  '+name)};
/* the hall declared in JSON, with a cellar below it; and a room that has a script */
const two=at('src-two');fs.cpSync(fileURLToPath(new URL('./fixtures/declared-hall',import.meta.url)),two,{recursive:true});
{const a=json(two+'/adventure.json');a.id='two-floors';a.title='Two Floors';a.floors.push({id:'cellar',size:[1200,720],ambient:[.5,.5,.5],art:[{id:'stone',file:'ground.js',pass:'terrain',bounds:[0,0,1200,720]}]});a.rooms.push({id:'vault',floor:'cellar'});fs.writeFileSync(two+'/adventure.json',JSON.stringify(a));
 fs.mkdirSync(two+'/floors/cellar');fs.copyFileSync(two+'/floors/ground/ground.js',two+'/floors/cellar/ground.js');fs.mkdirSync(two+'/rooms/vault');fs.writeFileSync(two+'/rooms/vault/room.json',JSON.stringify({name:'Vault',area:[0,0,1200,720],revealed:true,objects:[{id:'stool',asset:'chair',x:600,y:360}]}))}
const lever=at('src-lever');fs.mkdirSync(lever);fs.writeFileSync(lever+'/dungeon.js',`Dungeon({id:'lever-room',title:'Lever Room',state:()=>({pulls:0}),paint(L){flagstones(L,box(0,0,1920,1080),{x:0,y:0,w:1920,h:1080})},hits:()=>[{id:'lever',x:960,y:540,r:60,click(){S.pulls++;save()}}],animating:()=>false});`);
const built=await Promise.all([bake(two,at('two.bwb'),{quiet:true}),bake(lever,at('lever.bwb'),{quiet:true})]);
const runtime=at('runtime.html');buildRuntime(runtime);
const zipOf=async f=>{const z=await readZip(new Blob([fs.readFileSync(at(f))]));return Object.fromEntries(await Promise.all(z.names.map(async k=>[k,Buffer.from(await z.bytes(k))])))};
/* a copy of a package with some files changed by fn(parsed JSON or text) */
const alter=async(from,to,changes)=>{const z=await zipOf(from);for(const[k,fn]of Object.entries(changes)){const j=k.endsWith('.json'),v=z[k]&&(j?JSON.parse(z[k]):String(z[k])),r=fn(v)??v;z[k]=Buffer.from(j?JSON.stringify(r):r)}fs.writeFileSync(at(to),await writeZip(Object.entries(z)))};
{const bank=readBank();let twice=0;for(const f of['two.bwb','lever.bwb'])for(const k of Object.keys(await zipOf(f)))if(k.startsWith('art/')&&bank.files[k.slice(4).split('.')[0]])twice++;ok('no package stores an image the runtime already has',twice===0&&built[0].outputs[0].manifest.requires.sharedImages>0)}

const d=await launch(runtime+'?test',{shots,width:1280,height:720,pkg:at('two.bwb')});
const until=async(e,top)=>{for(let i=0;i<120;i++){if(await(top?d.top:d.ev)(e).catch(()=>false))return true;await d.sleep(50)}return false};
const home=async()=>{await d.top('BWB_RTE.leave()');return until('!BWB_RTE.playing',true)},notice=()=>d.top(`document.querySelector('#notice').textContent`),toast=()=>d.top(`(t=>t.hidden?'':t.textContent)(document.querySelector('#toast'))`);
const answer=async label=>{const p=await d.top(`(()=>{const b=[...document.querySelectorAll('#notice button')].find(b=>b.textContent===${JSON.stringify(label)});if(!b)return null;const r=b.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]})()`);if(!p)throw Error('No answer '+label);await d.tapScreen(...p)};
const labels=()=>d.ev('BWB_UNDO.list().map(e=>e.label).join(" | ")');
try{
 /* ---- one undo list, saved ---- */
 await d.ev(`ALL.seen.yard=true;command('yard>fog');ENV.apply({action:'ignite',ids:['chair-1'],source:'DM'});BWB_SPELLS.cast('light',{origin:[420,300]},{})`);
 const first=await d.ev('BWB_SPELLS.list()[0].id');
 await d.ev(`BWB_SPELLS.cast('light',{origin:[600,300]},{moveId:${JSON.stringify(first)}});ENV.apply({action:'break',ids:['table-west'],source:'DM'});BWB_SPELLS.remove(${JSON.stringify(first)});BWB_SPELLS.place({id:'flash',floor:'ground',shape:{kind:'circle',center:[300,300],radius:60},fill:[1,0,0,.2]})`);
 const before=await labels();
 await d.ev(`goTo('vault')`);await until(`scene.id==='cellar'&&ready`);await d.ev(`ENV.apply({action:'scorch',ids:['stool'],source:'DM'});goTo('hall')`);await until(`scene.id==='ground'&&ready`);
 ok('going to another floor and back adds nothing to the undo list',await labels()===before+' | Scorch Chair',await labels());
 await d.restartBrowser();
 const after=await labels();
 ok('after closing the browser the undo list is the same, without the spell that was never meant to last',after===before.replace(' | Place flash','')+' | Scorch Chair',after);
 const again=await d.ev(`BWB_SPELLS.cast('light',{origin:[200,200]},{}).id`);ok('a spell placed after a restart gets an id of its own',again!==first);
 const steps=[[`!BWB_SPELLS.list().length`,'the new spell'],[`ENV.object('stool').state().s==='intact'`,'damage on the other floor'],[`BWB_SPELLS.list()[0]?.id==='${first}'&&BWB_SPELLS.list()[0].light.position[0]===600`,'the removal of a spell: it is back where it was'],
  [`ENV.object('table-west').state().s==='intact'`,'the broken table'],[`BWB_SPELLS.list()[0]?.light.position[0]===420`,'the move of the spell'],[`!BWB_SPELLS.list().length`,'its placement'],[`ENV.object('chair-1').state().f===0`,'the fire'],[`ALL.seen.yard===true`,'the concealed room']];
 await d.openDM();await d.dmEv(`document.querySelector('#tab-session').click()`);
 for(const[e,what]of steps){await d.dmTap('[data-c="undo"]');ok('Undo in the DM window, newest first: '+what,await until(e),await labels())}
 ok('then nothing is left to undo',!await d.dmEv(`!!document.querySelector('[data-c="undo"]')`)&&await labels()==='');
 await d.ev(`ENV.apply({action:'scorch',ids:['chair-2'],source:'DM'});BWB_SPELLS.cast('light',{origin:[420,300]},{});goTo('yard');inRoom(CFG.rooms.find(r=>r.id==='hall'),resetRoom)`);
 ok('resetting a room forgets its damage, and keeps the spell',await labels()==='Place Light',await labels());
 await d.ev(`resetFloor()`);ok('resetting the floor forgets that as well',await labels()==='');
 await d.ev(`ENV.apply({action:'scorch',ids:['chair-2'],source:'DM'});store();{const k=KEY(),s=JSON.parse(localStorage.getItem(k));delete s.undo;localStorage.setItem(k,JSON.stringify(s));storeLocked=true}`);await d.reload();
 ok('progress saved before the undo list existed still offers its damage for undo',/^Scorch /.test(await labels()),await labels());

 /* ---- save files, through the real buttons ---- */
 await d.ev(`BWB_SPELLS.cast('darkness',{origin:[600,300]},{});command('weather:rain');command('grid');dmLog('<b>kept</b>')`);
 const downloads=at('downloads');fs.mkdirSync(downloads);await d.downloadsTo(downloads);await d.openDM();await d.dmEv(`document.querySelector('#tab-session').click()`);
 await d.dmTap('[data-c="exportsave"]');let file;for(let i=0;i<60&&!file;i++){await d.sleep(100);file=fs.readdirSync(downloads).find(f=>f.endsWith('.json'))}
 ok('Export save downloads a named file',/^two-floors-[\d-]+\.bwb-save\.json$/.test(file||''),String(file));
 const save=json(path.join(downloads,file)),was=await d.ev('JSON.stringify(ALL)');ok('the file holds exactly the progress on screen',JSON.stringify(save.state)===was);
 await d.ev('resetAll()');const reset=await d.ev('JSON.stringify(ALL.rooms)');
 const put=(name,fn)=>{const s=structuredClone(save);fn(s);fs.writeFileSync(at(name),JSON.stringify(s));return at(name)};
 await d.dmChoose('[data-c="importsave"]',put('invalid-view.json',s=>{s.state.view={z:'bad',cx:200,cy:200}}));
 ok('an invalid saved view is rejected before it can replace progress',/invalid map coordinates or zoom/.test(await d.dmText())&&await d.ev('JSON.stringify(ALL.rooms)')===reset);
 await d.dmTap('[data-c="checkpoint"]');
 await d.dmTap('[data-c="importsave:yes"]');
 ok('a checkpoint restores the progress from before a dungeon reset',await until(`ready&&ALL.weather==='rain'&&ENV.object('chair-2').state().s==='scorched'`));
 await d.openDM();await d.dmEv(`document.querySelector('#tab-session').click()`);
 await d.ev('resetAll()');
 await d.dmChoose('[data-c="importsave"]',put('other.json',s=>{s.adventure={id:'x',title:'Other',stateVersion:1}}));
 ok('a save of another adventure is refused in the DM window, and nothing changes',/for "Other"/.test(await d.dmText())&&await d.ev('JSON.stringify(ALL.rooms)')===reset);
 await d.dmChoose('[data-c="importsave"]',put('trap.json',s=>{s.state.log.unshift({room:'hall',at:'00:00',html:'<b class="x">note</b><img src=x onerror="opener.hacked=1;top.hacked=1"><script>top.hacked=1</script>'});s.state.rooms[Object.keys(s.state.rooms)[0]].trap='<b>kept</b><img src=x onerror="opener.hacked=1;top.hacked=1">'}));
 ok('the import asks first',/Replace the current progress/.test(await d.dmText())&&await d.ev('JSON.stringify(ALL.rooms)')===reset);
 await d.dmTap('[data-c="importsave:yes"]');await d.sleep(300);ok('the imported progress is on screen',await until(`ready&&/^(s_)?darkness$/.test(BWB_SPELLS.list()[0]?.spellId||'')&&ALL.weather==='rain'&&gridOn===${save.state.grid}&&ENV.object('chair-2').state().s==='scorched'`));
 ok('with its undo list',/Place Darkness$/.test(await labels()),await labels());
 await d.openDM();await d.sleep(500);ok('a save file cannot bring in code, in the log or in room state',await d.ev(`ALL.log.some(l=>l.html==='<b class="x">note</b>')&&Object.values(ALL.rooms).some(r=>r.trap==='<b>kept</b>')`)&&!await d.top('!!window.hacked')&&!await d.ev('!!window.hacked'),await d.ev('ALL.log[0].html'));

 /* ---- dropped files ---- */
 fs.writeFileSync(at('wrong.bwb'),'not a package');fs.writeFileSync(at('page.html'),'<p>');
 for(const[f,re,what]of[['wrong.bwb',/not a \.bwb/,'a broken file'],['page.html',/standalone adventure page/,'a standalone page'],[path.relative(shots,path.join(downloads,file)),/Import save/,'a save file']]){
  await d.drop(at(f));await until(`!document.querySelector('#toast').hidden`,true);ok(`${what} dropped during play is explained, and play goes on`,re.test(await toast())&&await d.ev(`ready&&CFG.id==='two-floors'`),await toast())}
 await d.drop(at('wrong.bwb'),[200,300],'dm');ok('a file dropped on the DM window does not replace it',/Two Floors/.test(await d.dmText()));
 await d.drop(at('lever.bwb'));ok('a scripted adventure dropped during play opens directly',await until(`ready&&CFG.id==='lever-room'`));
 await home();await d.drop(at('two.bwb'));ok('an adventure dropped on the start page opens, with its progress',await until(`ready&&CFG.id==='two-floors'&&BWB_SPELLS.list().length===1`));

 /* ---- package updates, identity, age ---- */
 await home();
 await alter('lever.bwb','altered.bwb',{'scripts/adventure.js':s=>s+'\n// changed'});
 await d.drop(at('altered.bwb'));ok('a scripted package update opens directly',await until(`ready&&CFG.id==='lever-room'`));await home();
 await alter('two.bwb','same-id.bwb',{'bwb.json':m=>{m.adventure.title='A Different Place'}});
 await d.drop(at('same-id.bwb'));ok('another adventure with the same identity is pointed out',await until(`/same identity as "Two Floors"/.test(document.querySelector('#notice').textContent)`,true));await d.shot('01-identity');await answer('Cancel');
 ok('and Cancel leaves the first one as it was',/Two Floors/.test(await d.top(`document.querySelector('#list').textContent`))&&!/Different/.test(await d.top(`document.querySelector('#list').textContent`)));
 const evil='top.hacked=1';
 await alter('two.bwb','smuggled.bwb',{'bwb.json':m=>{m.adventure.id=m.adventure.title='smuggled'},'adventure.json':a=>{a.config.id='smuggled';a.floors[0].reuse=evil;a.floors[0].parts=[{bounds:[0,0,9,9],seed:evil,code:evil,data:0}];
   const r=a.rooms[0];r.code=evil;r.sprites[0].code=evil;r.notes=`<p>kept</p><img src=x onerror="${evil}"><svg onload="${evil}"><script>${evil}</script></svg><a href="javascript:${evil}">link</a><iframe srcdoc="<script>${evil}</script>"></iframe>`},
  'data.json':()=>({x:`</script><script>${evil}</script>`}),'style.css':()=>`</style><script>${evil}</script>`});
 await d.drop(at('smuggled.bwb'));ok('a package without scripts opens without a question',await until(`ready&&CFG.id==='smuggled'`),await notice()+d.errors.join(' // '));
 await d.openDM();await d.sleep(600);ok('and nothing hidden in its texts, data or styles runs',/kept/.test(await d.dmText())&&!await d.top('!!window.hacked'));
 await home();
 for(const[file,m,re]of[['new.bwb',m=>{m.schema=9;m.compiledWith='0.9.0'},/format 9.*newer.*Use a newer BWB Runtime.*Compiled with BWB 0\.9\.0/],['old.bwb',m=>{m.schema=0},/format 0.*no longer reads.*Compile the adventure again.*progress stays/],['oldapi.bwb',m=>{m.requires.api=0},/interface 0.*no longer supported.*Compile the adventure again/],['empty.bwb',m=>{m.source='script'},/neither rooms nor a script/]]){
  await alter('two.bwb',file,{'bwb.json':m});await d.top(`document.querySelector('#notice').textContent=''`);await d.drop(at(file));await until(`document.querySelector('#notice').textContent`,true);ok('refused with the reason and what to do: '+file,re.test(await notice()),await notice())}

 /* ---- the last floor asked for wins: the artwork of the first is held back until the second request is made ---- */
 await home();await d.drop(at('two.bwb'));await until(`ready&&CFG.id==='two-floors'`);await d.ev(`goTo('hall')`);await until(`scene.id==='ground'`);
 const hold=next=>d.ev(`(async()=>{const was=warmArtworkRead;let release;cancelScenePreparation();SCENE_ART.entries.delete('cellar');
  warmArtworkRead=sc=>new Promise(r=>{release=()=>was(sc).then(r)});goTo('vault');const asked=!!release;${next};release?.();warmArtworkRead=was;await new Promise(r=>setTimeout(r,800));return asked+' '+scene.id})()`);
 {const got=[await hold(`goTo('hall')`),await hold('resetAll()'),await hold('')];
 ok('a floor still loading does not appear after the current one is asked for again',got[0]==='true ground',got);
 ok('nor after a dungeon reset',got[1]==='true ground',got);ok('left alone, it does appear',got[2]==='true cellar',got)}

 /* ---- a save the browser kept but nobody can read ---- */
 await d.ev(`localStorage.setItem(KEY(),'{"rooms":{"hall":');storeLocked=true`);await d.reload();
 const warned=()=>d.ev(`$('save-warning').textContent`);
 ok('a damaged save is announced on the map, also once progress is saved again',/damaged/.test(await warned())&&await d.ev(`store(),plainObject(JSON.parse(localStorage.getItem(KEY())).rooms)`)&&/damaged/.test(await warned()),await warned());
 ok('its text is kept',await d.ev(`localStorage.getItem(KEY()+':damaged')`)==='{"rooms":{"hall":');
 await d.openDM();await d.sleep(400);ok('the DM window says what can be done',/damaged and could not be read.*copy was kept.*Restore checkpoint/.test(await d.dmText()),await d.dmText());
 await d.shot('02-damaged-save');await d.reload();ok('the next start is quiet again',!await warned(),await warned());
 await home();

 /* ---- offline is enforced ---- */
 await d.drop(at('lever.bwb'));await until(`ready&&CFG.id==='lever-room'`);const quiet=d.errors.length;
 ok('adventure code cannot reach a network',await d.ev(`(async()=>{const tries=[()=>fetch('https://example.invalid/'),()=>new Promise((y,n)=>{const i=new Image();i.onload=y;i.onerror=n;i.src='https://example.invalid/x.png'}),()=>new Promise((y,n)=>{const w=new WebSocket('wss://example.invalid/');w.onopen=y;w.onerror=n})];let out=0;const seen=[];addEventListener('securitypolicyviolation',e=>seen.push(e.effectiveDirective));for(const t of tries)await t().then(()=>out++,()=>{});await new Promise(r=>setTimeout(r,200));return out===0&&seen.length===3})()`));
 ok('nothing else was reported as an error',quiet===0,d.errors.slice(0,quiet).join('\n'));
}finally{d.downloadSocket?.close();await d.close()}
console.log(`\nALL PASS (${n}), pictures in ${shots}`);
