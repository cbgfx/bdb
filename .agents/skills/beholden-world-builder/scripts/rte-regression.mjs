// The BWB Runtime Environment and its .bwb packages: format, checks, switching, saves, shared artwork and runtime updates.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {bake} from './bake.mjs';import {launch} from './browser.mjs';import {buildRuntime} from './runtime.mjs';import {captureFramework} from './build.mjs';
import {testArtifacts} from './test-artifacts.mjs';import {openPackage,readZip,writeZip} from '../runtime/package.mjs';import {readBank} from './bank.mjs';import {addPicture} from './picture.mjs';
const shots=testArtifacts('rte'),at=n=>path.join(shots,n),fixture=n=>fileURLToPath(new URL('./fixtures/'+n,import.meta.url));
const sources={};for(const n of ['declared-hall','modular-halls']){sources[n]=at('src-'+n);fs.cpSync(fixture(n),sources[n],{recursive:true})}
/* a legacy dungeon.js whose own names will be taken by the next runtime */
sources.lever=at('src-lever');fs.mkdirSync(sources.lever);fs.writeFileSync(path.join(sources.lever,'dungeon.js'),`const FUTURE_NAME='mine';let ticks=0;setInterval(()=>{ticks++;localStorage.setItem('probe-ticks',ticks)},50);
Dungeon({id:'lever-room',title:'Lever Room',state:()=>({pulls:0}),paint(L){flagstones(L,box(0,0,1920,1080),{x:0,y:0,w:1920,h:1080,tone:[[118,110,102]]});place(L,'chest',600,500)},
 hits:()=>[{id:'lever',x:960,y:540,r:60,click(){S.pulls++;dmLog(FUTURE_NAME);save()}}],animating:()=>false});`);
fs.mkdirSync(path.join(sources.lever,'assets'));
fs.writeFileSync(path.join(sources.lever,'assets','CREDITS.md'),'Copy of the gallery fixture shield for filename coverage.');
fs.copyFileSync(fileURLToPath(new URL('../examples/gallery/assets/shield.png',import.meta.url)),path.join(sources.lever,'assets','floor plan.png'));
fs.mkdirSync(path.join(sources.lever,'data'));
fs.writeFileSync(path.join(sources.lever,'data','notes.json'),'\uFEFF{"text":"Plan"}');
const opts={quiet:true},[hall]=await Promise.all([bake(sources['declared-hall'],at('hall.bwb'),opts),bake(sources['modular-halls'],at('halls.bwb'),opts),bake(sources.lever,at('lever.bwb'),opts)]);
await bake(sources['declared-hall'],at('hall.html'),opts);
const runtime=at('runtime.html'),framework=captureFramework();buildRuntime(runtime);
let n=0;const ok=(name,v,info='')=>{n++;assert.ok(v,name+(info?': '+info:''));console.log('PASS  '+name)};

/* ---- the package ---- */
const bytes=f=>fs.readFileSync(at(f)),zip=await readZip(new Blob([bytes('hall.bwb')])),names=zip.names,bank=readBank();
ok('the same source compiles to the same package, byte for byte',bytes('hall.bwb').equals((await bake(sources['declared-hall'],at('again.bwb'),opts),bytes('again.bwb'))));
{const all=(await Promise.all(names.filter(f=>!f.startsWith('art/')).map(f=>zip.text(f)))).join('\n');
 ok('a package holds no engine, DM window, spell list or artwork code',!/drawFloor|bwb-header|forceBarrier|planks\(|registerScenicProp/.test(all));}
{const art=await zip.json('art.json'),chairs=Object.keys(art.records).filter(k=>/env:chair-\d+:intact$/.test(k));
 ok('twelve chairs are twelve references to one image, kept by the runtime',chairs.length===12&&new Set(chairs.map(k=>art.records[k].a)).size===1&&!!bank.files[art.records[chairs[0]].a]&&!names.includes('art/'+art.records[chairs[0]].a+'.'+art.files[art.records[chairs[0]].a]));
 ok('an adventure made of JSON only has no scripts',hall.outputs[0].manifest.scripts.length===0);}
/* editing one room */
{const f=path.join(sources['modular-halls'],'rooms/vault/fixtures.js');fs.appendFileSync(f,'\n// touched\n');const r=await bake(sources['modular-halls'],at('halls2.bwb'),opts);
 ok('editing one room compiles only its floor again',r.summary.built.length>0&&r.summary.built.every(k=>/below/.test(k))&&r.summary.reused.some(k=>/hall\//.test(k)),r.summary.built.join());}
/* what a package may not be */
const here={modules:['tavern','storage-details','construction-brushes','entrances'],shared:h=>!!bank.files[h]};here.modules=Object.keys(JSON.parse(fs.readFileSync(fileURLToPath(new URL('../library/manifest.json',import.meta.url)),'utf8').replace(/^\uFEFF/,'')).modules);
const files=async()=>Promise.all(names.map(async f=>[f,await zip.bytes(f)])),changed=async(name,fn)=>writeZip((await files()).map(([f,b])=>[f,f===name?Buffer.from(JSON.stringify(fn(JSON.parse(Buffer.from(b))))):b]));
const refused=async(label,data,re)=>{let e=null;try{await openPackage(new Blob([data]),here)}catch(x){e=x}ok('refused, with the reason: '+label,e?.name==='PackageError'&&re.test(e.message),e?.message)};
const man=fn=>changed('bwb.json',m=>(fn(m),m));
await refused('not a package',Buffer.from('hello there, this is a text file'),/not a \.bwb/);
await refused('half a file',bytes('hall.bwb').subarray(0,40000),/not a \.bwb|damaged|cut short/);
await refused('a newer package format',await man(m=>{m.schema=9}),/format 9.*newer/);
await refused('a newer runtime interface',await man(m=>{m.requires.api=9}),/interface 9.*newer/);
await refused('an unknown feature',await man(m=>{m.requires.features.push('holograms')}),/holograms/);
await refused('an unknown artwork module',await man(m=>{m.requires.modules.push('airships')}),/airships/);
await refused('no identity',await man(m=>{delete m.adventure.id}),/identity/);
await refused('a null manifest',await changed('bwb.json',()=>null),/not a \.bwb adventure/);
await refused('a null artwork list',await changed('art.json',()=>null),/valid artwork list/);
await refused('shared artwork the runtime lacks',await changed('art.json',a=>{const r=Object.values(a.records)[0];a.files.deadbeef='png';r.a='deadbeef';return a}),/shared images/);
await refused('a file name that climbs out',await writeZip([['../x',Buffer.from('x')]]),/unexpected name/);

/* ---- in the browser ---- */
/* the picture for file managers. From here on the hall is played with it */
{const before=await files(),was=bytes('hall.bwb');await addPicture(at('hall.bwb'));const now=bytes('hall.bwb'),z=await readZip(new Blob([now])),at2=now.indexOf(Buffer.from('PK\x03\x04'));
 ok('a map starts with a small JPEG',now[0]===255&&now[1]===216&&now[at2-2]===255&&now[at2-1]===217&&at2>2000&&at2<120000,String(at2));
 ok('and holds the same files as without it',z.names.join()===names.join()&&(await Promise.all(before.map(async([f,b])=>Buffer.from(await z.bytes(f)).equals(Buffer.from(b))))).every(Boolean));
 await addPicture(at('hall.bwb'));ok('adding it again changes nothing',bytes('hall.bwb').equals(now)&&now.length>was.length)}
const d=await launch(runtime+'?test',{shots,width:1280,height:720,pkg:at('hall.bwb')}),until=async(e,top)=>{for(let i=0;i<120;i++){if(await (top?d.top:d.ev)(e).catch(()=>false))return true;await d.sleep(50)}return false};
const leave=async()=>{await d.tapScreen(640,300);const b=await d.ev(`(()=>{const r=$('bAdventures').getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]})()`);await d.tapScreen(...b);return until('!BWB_RTE.playing',true)};
const open=async f=>{await d.enter(at(f),true);return until('ready')};
try{
 ok('an adventure without scripts opens without a question, straight onto the map',await d.ev('started')&&!await d.top(`document.querySelector('#notice').textContent`));
 await d.top(`(async()=>{
  let finish;
  const old=BWB_RTE.open({name:'first.bwb',arrayBuffer:()=>new Promise(resolve=>{finish=resolve})});
  await BWB_RTE.open(new File(['{}'],'second.json'));
  finish(new TextEncoder().encode('invalid package').buffer);await old;
 })()`);
 ok('an older file finishing late cannot override the newer request',await d.top(`document.querySelector('#toast').textContent.includes('To use a save file')`));
 await d.sleep(1200);await d.shot('01-declared');
 const gpu=await d.ev(`(()=>{const e=SCENE_ART.entries.get('ground').images.hall,k=Object.keys(e).filter(k=>/^env:chair-/.test(k));return[k.length,new Set(k.map(x=>e[x].a)).size,PREPARED_STATE.paintCalls+PREPARED_STATE.spritePaintCalls,PREPARED_STATE.errors.length]})()`);
 ok('the twelve chairs share one texture on the graphics card, and nothing is painted at run time',gpu.join()==='12,1,0,0',gpu.join());
 const pixels=`(()=>{frame(5000);const w=gl.canvas.width,h=gl.canvas.height,b=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,b);let x=2166136261;for(let i=0;i<b.length;i++)x=Math.imul(x^b[i],16777619);return w+'x'+h+':'+(x>>>0)})()`,still=`(()=>{scene.rooms.forEach(r=>r.animating=()=>false);resetAll();resize(true);Object.keys(ANIMS).forEach(k=>{if('hearthFire'in ANIMS[k])ANIMS[k].hearthFire=1});parts=[];return ${pixels}})()`;
 const inRuntime=await d.ev(still);
 await d.tap('fireplace');ok('a hearth named in JSON goes out at a click',await until(`ALL.rooms.hall.hearthOn===false`));
 await d.openDM();await d.ev(`command('hall>env:ignite:chair-3'),command('hall>env:burn:chair-3')`);
 ok('a chair named in JSON burns, and its siblings do not',await until(`ALL.rooms.hall.env.o['chair-3'].s==='charred'&&ALL.rooms.hall.env.o['chair-4'].s==='intact'`));
 ok('its charred picture is made once from the shared whole one',await until(`PREPARED_STATE.made>0&&PREPARED_STATE.madeMax<1000&&!!SCENE_ART.entries.get('ground').images.hall['env:chair-3:charred']&&PREPARED_STATE.errors.length===0`));
 ok('a shared texture counts once toward the memory budget, and the count is exact',await d.ev(`(()=>{const e=SCENE_ART.entries.get('ground'),all=new Set(Object.values(e.images).flatMap(Object.values));return e.bytes===[...all].reduce((n,s)=>n+spriteBytes(s),0)+spriteBytes(e.map)})()`));
 ok('notes reach the DM window',/one picture of a chair/.test(await d.dmEv('document.body.textContent')));
 await d.dmShot('02-dm');

 /* save files */
 const save=await d.ev('saveFile()'),tell=e=>d.ev(`(()=>{try{readSaveFile(${JSON.stringify(e)});return'accepted'}catch(e){return e.message}})()`),alter=fn=>{const s=JSON.parse(save);fn(s);return JSON.stringify(s)};
 ok('a save file of this adventure is accepted',await tell(save)==='accepted');
 ok('a save of another adventure is refused by name',/for "Other"/.test(await tell(alter(s=>{s.adventure={id:'other',title:'Other',stateVersion:1}}))));
 ok('a save of another state version is refused',/version 7/.test(await tell(alter(s=>{s.adventure.stateVersion=7}))));
 ok('a damaged save is refused',/damaged/.test(await tell(alter(s=>{s.state.rooms=[]})))&&/not a BWB save/.test(await tell('{')));
 await d.ev('resetAll()');ok('after a reset the chair is whole',await d.ev(`ALL.rooms.hall.env.o['chair-3'].s`)==='intact');
 await d.ev(`applySave(readSaveFile(${JSON.stringify(save)}))`).catch(()=>{}); // it opens the adventure again
  ok('importing the save brings the charred chair and the cold hearth back',await until(`ready&&ALL.rooms.hall.env.o['chair-3'].s==='charred'&&ALL.rooms.hall.hearthOn===false`));

 /* switching */
 await leave();ok('leaving returns to the start page, with the adventure listed as in progress',/The Declared Hall[\s\S]*Progress saved[\s\S]*Resume/.test(await d.top('document.body.innerText')));
 await d.shot('03-start');
 await open('lever.bwb');await d.tap('lever');ok('a scripted adventure runs in the same runtime',await until('S.pulls===1'));
 ok('an asset with spaces and BOM-prefixed JSON survive the build and open',await d.ev(`!!ART['floor plan']&&DATA.notes.text==='Plan'`));
 ok('its state is its own',await d.ev(`Object.keys(localStorage).filter(k=>/^bwb:(lever-room|declared-hall):v1$/.test(k)).length`)===2&&!await d.ev(`'env' in S`));
 await d.openDM();await d.sleep(300);await leave();
 const ticks=await d.top(`localStorage.getItem('probe-ticks')`);await d.sleep(500);
 ok('leaving stops the adventure\'s own timers and closes its DM window',ticks===await d.top(`localStorage.getItem('probe-ticks')`)&&!await d.top('!!document.querySelector("iframe")')&&await d.windows()===1);
 for(let i=0;i<9;i++){await open(['halls.bwb','hall.bwb','lever.bwb'][i%3]);if(i%3===2)ok(`round ${i/3+1|0} of switching: one frame, one graphics context, progress intact`,await d.top('document.querySelectorAll("iframe").length')===1&&d.frames()===2&&await d.ev('S.pulls')===1&&!await d.ev('gl.isContextLost()'));await leave()}
 ok('no warning about leaked graphics contexts or anything else',!d.errors.length,d.errors.join('\n'));

 /* trouble inside a package */
 const broken=async(code)=>{const z=await readZip(new Blob([bytes('lever.bwb')]));fs.writeFileSync(at('broken.bwb'),await writeZip(await Promise.all(z.names.map(async f=>[f,f==='scripts/adventure.js'?Buffer.from(code):f==='bwb.json'?Buffer.from((await z.text(f)).replace(/"build": "\w+"/,'"build": "'+code.length+'"').replace('lever-room','broken-room')):await z.bytes(f)]))));let m='';await d.enter(at('broken.bwb'),true).catch(e=>{m=e.message});return await until(`document.querySelector('#notice').className==='error'`,true)?d.top(`document.querySelector('#notice').textContent`):m};
 ok('a script that does not parse is named',/scripts\/adventure\.js/.test(await broken('const = 3')));
 ok('a script that fails at the start returns to the start page with the reason',/could not start.*no such thing/.test(await broken(`throw Error('no such thing')`)));
 await open('lever.bwb');
 await d.openDM();await d.sleep(300);
 const played=await d.ev('performance.timeOrigin');
 await d.drop(at('broken.bwb'));
 ok('a replacement that fails to start leaves the first map and DM window running',
  await until(`document.querySelector('#toast').textContent.includes('no such thing')`,true)&&
  await d.ev('performance.timeOrigin')===played&&await d.windows()===2);
 await leave();
 const expected=d.errors.length;

 /* refresh, restart, and a newer runtime in the same place */
 await open('lever.bwb');await d.reload();ok('a refresh returns to the same adventure and state',await d.ev('CFG.id+S.pulls')==='lever-room1');
 const was=fs.statSync(at('lever.bwb')).mtimeMs;
 buildRuntime(runtime,{framework:{...framework,version:framework.version+'+next',engine:[...framework.engine,`const FUTURE_NAME='the engine';CORE.future=()=>dmLog('from the new runtime');`]}});
 await d.reload();await d.ev(`command('future')`);
 ok('the same package gains what a newer runtime brings, without being compiled again',await d.ev(`ALL.log[0].html`)==='from the new runtime'&&fs.statSync(at('lever.bwb')).mtimeMs===was);
 ok('a new engine name does not disturb an adventure that uses the same name',await d.ev(`FUTURE_NAME`)==='mine');
 ok('and progress is kept',await d.ev('S.pulls')===1);
 await d.restartBrowser();ok('after closing the browser, Resume brings the adventure back as it was',await d.ev('CFG.id+S.pulls')==='lever-room1');
 ok('nothing was requested from a network',!d.requests.some(u=>/^(https?|wss?):/.test(u)));
 await d.open(at('hall.html'));
 ok('the standalone export draws exactly the same picture as the package',await d.plain(still)===inRuntime);
}finally{await d.close()}
console.log(`\nALL PASS (${n}), pictures in ${shots}`);
