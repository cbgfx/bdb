// .bwa adventures: made on the start page, played across maps with one DM window, saved as a whole. Real Firefox, real clicks and files.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {bake} from './bake.mjs';import {readAdventure} from './adventure.mjs';import {launchFirefox,hasFirefox} from './firefox.mjs';import {buildRuntime} from './runtime.mjs';import {testArtifacts} from './test-artifacts.mjs';import {readPlan,writePlan,freshPlanId} from '../runtime/plan.mjs';
const shots=testArtifacts('adventure'),at=(...p)=>path.join(shots,...p),put=(f,v)=>{fs.mkdirSync(path.dirname(at(f)),{recursive:true});fs.writeFileSync(at(f),typeof v==='string'?v:JSON.stringify(v))};
let n=0;const ok=(name,v,info='')=>{n++;assert.ok(v,name+(info===''?'':': '+(typeof info==='string'?info:JSON.stringify(info))));console.log('PASS  '+name)};
/* ---- two maps that know nothing of each other ---- */
const ground="flagstones(L,box(0,0,data.w,data.h),{x:0,y:0,w:data.w,h:data.h});",floor=(id,name,w,h,extra={})=>({id,name,size:[w,h],ambient:[.6,.6,.6],art:[{id:'g',file:'g.js',pass:'terrain',bounds:[0,0,w,h],data:{w,h}}],...extra});
put('pier/adventure.json',{id:'test-pier',title:'Test Pier',floors:[floor('dock','Dock',1920,1080,{sky:{start:'day'},fog:true}),floor('cellar','Cellar',1200,720,{level:-1})],rooms:[{id:'quay',floor:'dock'},{id:'shed',floor:'dock'},{id:'vault',floor:'cellar'}],
 exits:[{id:'boat',name:'Rowing boat',floor:'dock',x:300,y:300,scripted:true}]});
for(const f of['dock','cellar'])put(`pier/floors/${f}/g.js`,ground);
put('pier/rooms/quay/room.json',{name:'Quay',area:[0,0,1200,1080],revealed:true,objects:[{id:'stool',asset:'chair',x:600,y:800}]});put('pier/rooms/shed/room.json',{name:'Shed',area:[1200,0,720,1080]});put('pier/rooms/vault/room.json',{name:'Vault',area:[0,0,1200,720],revealed:true});
put('pier/rooms/quay/logic.js',"return{state:()=>({pulls:0}),animating:()=>false,hits:()=>[{id:'lever',x:900,y:300,r:50,click(){S.pulls++;save()}},...(exitOpen('boat')?[{id:'boat',x:300,y:300,r:60,click(){takeExit('boat')}}]:[])]};");
put('pier/rooms/quay/notes.html','<p><strong>Old note:</strong> The pier&rsquo;s own note.</p><ul><li>one</li><li>two</li></ul>');
put('inn/adventure.json',{id:'test-inn',title:'Test Inn',floors:[floor('tap','Taproom',1920,1080,{sky:{indoors:[[0,0,1920,1080]]}})],rooms:[{id:'bar',floor:'tap'}],exits:[{id:'door',name:'Front door',floor:'tap',x:960,y:1000}]});
put('inn/floors/tap/g.js',ground);put('inn/rooms/bar/room.json',{name:'Bar',area:[0,0,1920,1080],revealed:true,objects:[{id:'chair-a',asset:'chair',x:600,y:500}]});
await Promise.all([bake(at('pier'),at('test-pier.bwb'),{quiet:true}),bake(at('inn'),at('test-inn.bwb'),{quiet:true})]);
for(const[what,change,re]of[['on no floor',{floor:'attic'},/names no floor/],['outside its floor',{x:5000},/needs x and y/],['without a name',{name:''},/needs a name/]]){
 const cfg=JSON.parse(fs.readFileSync(at('pier/adventure.json'),'utf8'));fs.cpSync(at('pier'),at('bad'),{recursive:true});Object.assign(cfg.exits[0],change);put('bad/adventure.json',cfg);
 let m='';try{readAdventure(at('bad'))}catch(e){m=e.message}ok('the build refuses a way out '+what,re.test(m),m)}
/* ---- the file ---- */
const plan={format:'bwa',schema:1,id:'road-trip',title:'Road <Trip>',start:{night:true,weather:'rain'},places:[{id:'a',map:'test-pier',title:'The Pier'},{id:'b',map:'test-inn',title:'The Inn'},{id:'c',map:'test-inn',title:'The Second Inn'}],
 links:[{id:'l1',a:{place:'a',exit:'boat'},b:{place:'b',exit:'door'},both:true,label:'Down to the pier'},{id:'l2',a:{place:'a',floor:'dock',x:900,y:700},b:{place:'c',floor:'tap',x:300,y:300},both:false,label:''},{id:'l3',a:{place:'a',floor:'dock',x:1500,y:700},b:{place:'c',floor:'tap',x:900,y:300},both:true,label:''}],
 notes:[{id:'n1',place:null,room:null,title:'Premise',text:'**Bold** <img src=x onerror=alert(1)>\n\n- first\n- second'},{id:'n2',place:'a',room:'quay',title:'',text:'Adventure note about the quay'}],
 encounters:[{id:'e1',place:'a',floor:'dock',x:600,y:500,name:'Pier Bandits',creatures:'- 4 bandits',text:'They hide.'}]};
{const again=readPlan(JSON.parse(writePlan(plan)));ok('a .bwa reads back as it was written',JSON.stringify(again)===JSON.stringify(readPlan(plan))&&again.title==='Road <Trip>');
 ok('a .bwa stays small and holds no map',writePlan(plan).length<2500);
 const no=(what,change,re)=>{const p=JSON.parse(JSON.stringify(plan));change(p);let m='';try{readPlan(p)}catch(e){m=e.message}ok('refused: '+what,re.test(m),m)};
 no('another kind of file',p=>{p.format='x'},/not a \.bwa/);no('a newer format',p=>{p.schema=9},/newer/);no('no maps',p=>{p.places=[]},/no maps/);no('a connection to nowhere',p=>{p.links[0].b={place:'zz',exit:'door'}},/leads nowhere/);no('two things with one id',p=>{p.notes[1].id='n1'},/damaged note/);
 ok('unknown fields are left out',!('evil' in readPlan({...plan,evil:1})));ok('ids are readable and never taken twice',freshPlanId('Éa & the Sea!')==='ea-the-sea'&&freshPlanId('X',id=>id==='x')==='x-2')}
if(!hasFirefox()){console.log('NOT RUN: Firefox is missing');process.exit(0)}
put('road-trip.bwa',writePlan(plan));buildRuntime(at('runtime.html'));
const d=await launchFirefox(at('runtime.html')+'?test',{width:1280,height:800,pkg:at('test-pier.bwb')});
const J=async(e,w='ev')=>JSON.parse(await d[w](`JSON.stringify(${e})`)??'null'),until=async(e,w='ev',ms=15000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await J(e,w).catch(()=>false))return true;await d.sleep(60)}return false};
const files=(...f)=>d.setFile("#file",f.map(x=>at(x)),"top"),inside=async e=>{for(let i=0;i<200;i++){await d.inside();if(await J(`ready&&(${e})`).catch(()=>false))return true;await d.sleep(60)}return false};
const pos=(x,y)=>J(`(()=>{if(TILES.on)return[innerWidth/2+(${x}-view.cx)*scale,innerHeight/2+(${y}-view.cy)*scale];const b=$('hit').getBoundingClientRect();return[b.left+${x}*b.width/FW,b.top+${y}*b.height/FH]})()`),tap=async(x,y)=>{await d.click(...await pos(x,y));await d.sleep(150)};
const topClick=async(sel,text)=>{const p=await J(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>!${JSON.stringify(text||'')}||e.textContent.trim()===${JSON.stringify(text||'')});if(!e)return null;e.scrollIntoView({block:'center'});const b=e.getBoundingClientRect();return[b.left+b.width/2,b.top+b.height/2]})()`,'top');if(!p)throw Error('No '+sel+' '+(text||''));await d.click(...p,'top');await d.sleep(150)};
const list=()=>J(`[...document.querySelectorAll('#list li')].map(l=>[l.className,l.querySelector('b').textContent,l.querySelector('button').textContent])`,'top');
const leave=async()=>{await d.top('BWB_RTE.leave()');await d.inside();return until('!BWB_RTE.playing','top')};
const shot=(name,w)=>d.shot(at(name+'.png'),w);
try{
 /* ---- a map on its own is as it always was ---- */
 ok('on its own a map keeps its own notes and has no way out',!await J("exitOpen('boat')")&&!await J("takeExit('boat')")&&await J("allHits().map(h=>h.id).join()==='lever'"));
 await d.openDM();ok('and its own notes show in the DM window',await J(`/The pier.s own note/.test(document.querySelector('#notes').textContent)`,'dmEv'));
 await tap(900,300);await until("ALL.rooms.quay.pulls===1");await d.closeDM();await leave();
 /* ---- files ---- */
 await files('road-trip.bwa');ok('an adventure whose map is missing says which',await until(`/needs a map.*The Inn \\(test-inn\\.bwb\\)/.test(document.querySelector('#notice').textContent)`,'top'),await d.top(`document.querySelector('#notice').textContent`));
 await files('test-inn.bwb');ok('dropping that map opens the adventure on its first map',await inside("CFG.id==='test-pier'&&TRIP.place==='a'"));
 ok('its progress is apart from the map played alone',await J('ALL.rooms.quay.pulls')===0);
 ok('time and weather come from the adventure',await J("ALL.night===true&&ALL.weather==='rain'"));
 /* ---- the DM window ---- */
 await d.openDM();const dmText=s=>J(`document.querySelector(${JSON.stringify(s)}).textContent`,'dmEv');
 const notes=await dmText('#notes');ok("the adventure's notes replace the map's own",/Adventure note about the quay/.test(notes)&&!/own note/.test(notes),notes);
 ok('note text is never markup',await J(`!document.querySelector('#notes img')&&!!document.querySelector('#notes strong')&&document.querySelectorAll('#notes li').length>=2`,'dmEv'));
 ok('encounters are listed, and only there',/Pier Bandits/.test(notes)&&!/Pier Bandits/.test(await d.ev('document.body.innerText')));
 await d.clickOn('[data-encounter-done="e1"]','dm');ok('an encounter can be ticked off',await until("TRIP.state.done.join()==='e1'"));
 await d.sleep(700);await shot('01-pier');await shot('02-pier-dm','dm');
 /* ---- pins ---- */
 const pins=await J("allHits().map(h=>h.id)");ok("the map shows its own boat and the pin in the revealed room, not the one in the hidden shed",pins.includes('boat')&&pins.includes('way:l2')&&!pins.includes('way:l1')&&!pins.includes('way:l3'),pins);
 await d.ev('ALL.seen.shed=true;0');ok('the hidden pin appears once its room is revealed',await until("allHits().some(h=>h.id==='way:l3')"));await d.ev('ALL.seen.shed=false;0');
 await d.dmEv(`window.__mark='same window';0`);const dmPlace=await J('[screenX,screenY,innerWidth,innerHeight]','dmEv');
 await tap(900,300);await tap(300,300);
 ok('a click on the boat leads to the other map',await inside("CFG.id==='test-inn'&&TRIP.place==='b'"));
 ok('the DM window stays open: the same window, in the same place',await until(`window.__mark==='same window'&&document.querySelectorAll('.bwb-tabpanel').length===7`,'dmEv')&&(await J('[screenX,screenY,innerWidth,innerHeight]','dmEv')).join()===dmPlace.join()&&(await d.windows())===2);
 ok('and shows the new map',await until(`/Bar/.test(document.querySelector('#dm-loc-list').textContent)&&!/Quay/.test(document.querySelector('#dm-loc-list').textContent)`,'dmEv'));
 ok('the view opens on the way in',await J('Math.abs(view.cx-960)<330&&view.cy>600&&view.z>1.2'),await J('view'));
 ok('time and weather came along',await J("ALL.night===true&&ALL.weather==='rain'"));
 await d.clickOn('[data-c^="daynight:"]','dm');await until('!ALL.night');await d.dm('weather:snow');ok('and change for the whole adventure',await until("TRIP.state.night===false&&TRIP.state.weather==='snow'"));
 ok('the taken-over window works: one click, one change',await J('!ALL.night'));await d.sleep(600);await shot('03-inn');await shot('04-inn-dm','dm');
 await d.ev("ENV.apply({action:'ignite',ids:['chair-a'],source:'DM'});0");
 ok('a chair set alight burns',await until("ENV.query({}).some(o=>o.id==='chair-a'&&o.burning)"));
 ok('the way back is a pin, as this map has nothing of its own there',(await J("allHits().map(h=>h.id)")).includes('way:l1'));
 {const p=await J("(()=>{const o=allHits().find(h=>h.id==='way:l1');return[o.x,o.y]})()");await tap(...p)}
 ok('and leads back, with the lever as it was left',await inside("TRIP.place==='a'&&ALL.rooms.quay.pulls===1")&&await J("!ALL.night&&ALL.weather==='snow'"));
 /* from the DM's own map: a click asks first */
 const oc=(x,y)=>J(`(()=>{const v=opener?.closed===false&&0;const c=document.querySelector('#ovc'),b=c.getBoundingClientRect();return[b.left+${x}/1920*b.width,b.top+${y}/1080*b.height]})()`,'dmEv');
 await d.sleep(500);await d.click(...await oc(1500,700),'dm');ok("a pin on the DM's map asks before it travels",await until(`/Travel to The Second Inn/.test(document.querySelector('#dm-ctx-menu').textContent)`,'dmEv')&&await J("TRIP.place==='a'"));
 await d.clickOn('#dm-ctx-menu [data-ctx-idx="0"]','dm');ok('then travels',await inside("TRIP.place==='c'"));
 ok('the same map used twice has its own progress each time',await J("!ENV.query({}).some(o=>o.id==='chair-a'&&o.burning)"));
 ok('a one-way connection has no way back',(await J("TRIP_TOOLS.ways().map(w=>w.id)")).join()==='l3');
 await d.clickOn('#dm-loc-trigger','dm');await d.clickOn('.bwb-loc-place[data-place="b"]','dm');ok("any map can be opened from the DM's Location list, as it was left",await inside("TRIP.place==='b'&&ENV.query({}).some(o=>o.id==='chair-a'&&o.burning)"));
 await d.reload();ok('a refresh returns to the same map of the adventure',await inside("TRIP.place==='b'&&ENV.query({}).some(o=>o.id==='chair-a'&&o.burning)"));
 /* ---- saves of the whole adventure ---- */
 if(!await d.adoptDM())await d.openDM();
 const save=await d.ev('saveFile()');{const s=JSON.parse(save);ok('a save holds every map of the adventure',s.format==='bwa-save'&&Object.keys(s.maps).sort().join()==='a:test-pier:v1,b:test-inn:v1,c:test-inn:v1')}
 await d.dm('resettrip');ok('resetting the adventure asks first',await J(`/Start the whole adventure again/.test(document.querySelector('#session').textContent)`,'dmEv'));await d.dm('resettrip:yes');
 ok('then starts it again on the first map, DM window still open',await inside("TRIP.place==='a'&&ALL.rooms.quay.pulls===0&&ALL.night&&ALL.weather==='rain'&&!TRIP.state.done.length&&!!DM&&!DM.closed"));
 fs.writeFileSync(at('save.json'),save);
 const tell=t=>d.ev(`(()=>{try{readSaveFile(${JSON.stringify(t)});return'accepted'}catch(e){return e.message}})()`);
 ok('a save of a single map or another adventure is refused in plain words',/single map/.test(await tell('{"format":"bwb-save","schema":1}'))&&/for "Other"/.test(await tell(JSON.stringify({...JSON.parse(save),adventure:{id:'other',title:'Other'}}))));
 const bad=JSON.parse(save);bad.maps['b:test-inn:v1'].log=[{room:'bar',at:'1',html:'<img src=x onerror=window.pwned=1>hello'}];
 await d.ev(`applySave(readSaveFile(${JSON.stringify(JSON.stringify(bad))}));0`);
 ok('importing a save brings every map back',await inside("TRIP.place==='b'&&ENV.query({}).some(o=>o.id==='chair-a'&&o.burning)&&ALL.weather==='snow'"));
 ok('nothing in a save can run',!await J('ALL.log.some(l=>/<img/.test(l.html))||!!window.pwned'));
 await d.ev("TRIP.travel('a',null);0");ok('the others come back as they are opened',await inside("TRIP.place==='a'&&ALL.rooms.quay.pulls===1&&TRIP.state.done.join()==='e1'"));
 /* ---- a newer copy of a map while playing ---- */
 put('pier/rooms/quay/room.json',{name:'New Quay',area:[0,0,1200,1080],revealed:true,objects:[{id:'stool',asset:'chair',x:600,y:800}]});await bake(at('pier'),at('test-pier.bwb'),{quiet:true});
 await d.top(`BWB_RTE.open(new File([Uint8Array.from(atob(${JSON.stringify(fs.readFileSync(at('test-pier.bwb')).toString('base64'))}),c=>c.charCodeAt(0))],'test-pier.bwb'));0`);
 ok('a newer copy of the open map takes its place, progress kept',await inside("CFG.rooms[0].name==='New Quay'&&ALL.rooms.quay.pulls===1&&TRIP.place==='a'"));
 await leave();
 {const l=await list();ok('the list shows adventures first, named and coloured apart from maps',l.length===3&&l[0].join('|')==='bwa|Adventure: Road <Trip>|Resume'&&l.slice(1).every(x=>x[0]==='bwb'),l)}
 {const y=await J('(()=>{scrollTo(0,1e6);const y=scrollY,f=document.querySelector("footer").getBoundingClientRect(),l=document.querySelector("#list").getBoundingClientRect();scrollTo(0,0);return[y,f.top-l.bottom,getComputedStyle(document.body).overflowY]})()','top');ok('a long list scrolls, and the footer stays below it',y[1]>=0&&y[2]==='visible',y)}
 await shot('05-start','top');
 /* ---- Create Adventure ---- */
 await topClick('#create');ok('Create Adventure opens an empty page',await until(`document.body.classList.contains('editing')&&!!document.querySelector('#ed-title')`,'top'));
 await topClick('.ed-foot button','Save');ok('it asks for a name',await J(`/name first/.test(document.querySelector('#notice').textContent)`,'top'));
 await topClick('#ed-title');await d.type('My Tour','top');
 await until(`document.querySelectorAll('.ed-shelf button').length===3`,'top');await topClick('.ed-shelf button','+ Test Inn');await until(`document.querySelectorAll('.ed-stops li').length===1`,'top');
 await files('test-pier.bwb');ok('maps come from the shelf or from files, and a file does not close the page',await until(`document.querySelectorAll('.ed-stops li').length===2`,'top')&&!await d.top('!!BWB_RTE.playing'));
 ok('the name typed before is still there',await d.top(`document.querySelector('#ed-title').value`)==='My Tour');
 const stops=()=>J(`[...document.querySelectorAll('.ed-stops li code')].map(e=>e.textContent)`,'top');
 await topClick('.ed-stops li:last-child button[title="Move up"]');ok('maps can be put in order',(await stops()).join()==='test-pier.bwb,test-inn.bwb',await stops());
 ok('each map shows its picture',await until(`document.querySelectorAll('.ed-board').length===3&&[...document.querySelectorAll('.ed-board img')].every(i=>i.naturalWidth>1000)`,'top',40000));
 ok('taking pictures leaves no frame behind and saves nothing',await J(`!document.querySelector('iframe')&&!Object.keys(localStorage).some(k=>/fresh/.test(k))`,'top'));
 await shot('06-editor','top');
 const board=async(i,x,y)=>{const p=await J(`(()=>{const e=document.querySelectorAll('.ed-board')[${i}];e.scrollIntoView({block:'center'});const b=e.querySelector('.ed-inner').getBoundingClientRect();return[b.left+${x}*b.width,b.top+${y}*b.height]})()`,'top');await d.click(...p,'top');await d.sleep(120)};
 await topClick('.ed-board .ed-pin.exit');await board(1,.25,.5);await topClick('button','Connect');
 ok('an exit of a map joins a spot on another',await until(`document.querySelectorAll('.ed-pin.link').length===2&&/Test Pier ⇄ Test Inn/.test(document.querySelector('#editor').textContent)`,'top'));
 await board(2,.5,.5);await d.type('Rat King','top');ok('a click adds an encounter',await J(`document.querySelectorAll('.ed-pin.fight').length===1`,'top'));
 await topClick('button',"Copy the maps' own notes");ok("the maps' own notes can be copied in",await until(`[...document.querySelectorAll('#editor textarea')].some(t=>/^\\*\\*Old note:\\*\\* The pier.s own note\\.\\n\\n- one\\n- two$/.test(t.value))`,'top'),await J(`[...document.querySelectorAll('#editor textarea')].map(t=>t.value)`,'top'));
 await d.top('scrollTo(0,700)');await d.sleep(200);await shot('07-editor-connect','top');
 await topClick('.ed-head button');ok('closing asks about unsaved changes',await J(`/not saved/.test(document.querySelector('#notice').textContent)`,'top'));await topClick('#notice button','Cancel');
 await topClick('.ed-foot button','Download .bwa');let got=[];for(let i=0;i<60&&!got.length;i++){await d.sleep(100);got=d.downloads().filter(f=>/my-tour\.bwa$/.test(f))}
 const mine=got.length?readPlan(JSON.parse(fs.readFileSync(got[0],'utf8'))):null;
 ok('the .bwa file holds what was made',mine?.title==='My Tour'&&mine.places.map(p=>p.map).join()==='test-pier,test-inn'&&mine.links[0].a.exit==='boat'&&Math.abs(mine.links[0].b.x-480)<8&&mine.encounters[0].name==='Rat King'&&Math.abs(mine.encounters[0].x-960)<8&&mine.notes.length===1,mine);
 await topClick('.ed-foot button','Save and play');ok('Save and play opens it',await inside("TRIP.plan.id==='my-tour'&&CFG.id==='test-pier'"));
 await tap(300,300);ok('and the new connection works',await inside("CFG.id==='test-inn'&&view.cx<760"));
 await leave();await topClick('#list li.bwb button','Remove');ok('removing a map an adventure uses asks first',await J(`/cannot be played without it/.test(document.querySelector('#notice').textContent)`,'top')&&(await list()).length===4);
 ok('no errors in any window',!d.errors.length,d.errors.join('\n'));
}catch(e){await shot('failed','top').catch(()=>{});console.log('Firefox said: '+d.errors.join('\n'));throw e}finally{await d.close()}
console.log(`\nALL PASS (${n}), pictures in ${shots}`);
