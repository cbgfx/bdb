/* The runtime page. It opens a .bwb package, puts it together with the one engine it carries, and shows it in a frame of its own.
   One adventure, one frame: removing the frame ends everything that adventure started. The engine talks back through
   frameElement.bwbHost (engine/session.js). No network, no server: packages and progress stay in this browser. */
const $=id=>document.getElementById(id),part=id=>JSON.parse($(id).textContent);
const bytesOf=text=>{const s=atob(text),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u};
const unpack=async id=>JSON.parse(await new Response(new Blob([bytesOf($(id).textContent)]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
const [framework,library]=await Promise.all([unpack('framework'),unpack('library')]),SHARED=new Set(library.shared),query=new URLSearchParams(location.search);
const debug=query.has('test'),RESUME='bwb-runtime:open';
let playing=null,opening=0,cancelPrompt=null,cancelMount=null;
/* ---- shared artwork: decoded from the page only when an adventure first asks for it ---- */
let bank=null;const bankBlobs=new Map();
function sharedImage(hash){
 let b=bankBlobs.get(hash);if(b)return b;
 bank??=part('shared');const[type,data]=bank[hash];
 bankBlobs.set(hash,b=new Blob([bytesOf(data)],{type:'image/'+type}));return b;
}
/* ---- the shelf: every map (.bwb) and adventure (.bwa) opened here, kept by this browser until it is removed ---- */
const db=new Promise(resolve=>{try{const r=indexedDB.open('bwb-runtime',1);r.onupgradeneeded=()=>{r.result.createObjectStore('adventures',{keyPath:'id'});r.result.createObjectStore('files')};r.onsuccess=()=>resolve(r.result);r.onerror=r.onblocked=()=>resolve(null)}catch{resolve(null)}});
async function stored(mode,run){
 const d=await db;if(!d)return null;
 return new Promise(resolve=>{try{const tx=d.transaction(['adventures','files'],mode),out=run(tx.objectStore('adventures'),tx.objectStore('files'));tx.oncomplete=()=>resolve(out?.result??true);tx.onerror=tx.onabort=()=>resolve(null)}catch{resolve(null)}});
}
const shelf=async()=>((await stored('readonly',a=>a.getAll()))||[]).sort((x,y)=>y.openedAt-x.openedAt);
const entryOf=id=>stored('readonly',a=>a.get(id)),fileOf=id=>stored('readonly',(_,f)=>f.get(id));
const remember=async(entry,blob)=>!!await stored('readwrite',(a,f)=>{a.put(entry);if(blob)f.put(blob,entry.id)});
const progressKey=a=>a.kind==='bwa'?a.id:`bwb:${a.id}:v${a.stateVersion}`,hasProgress=a=>{try{return!!localStorage.getItem(progressKey(a))}catch{return false}};
/* ---- the start page ---- */
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const button=(textContent,onclick,className='bwb-button')=>el('button',{type:'button',textContent,onclick,className});
function notice(text,buttons=[],error=false){const n=$('notice');n.hidden=!text;n.className=error?'error':'';n.replaceChildren(...(text?[el('p',{textContent:text}),...(buttons.length?[el('div',{className:'row'},...buttons)]:[])]:[]))}
const size=b=>b<1048576?Math.max(1,Math.round(b/1024))+' KB':(b/1048576).toFixed(1)+' MB';
async function showList(){
 const all=(await shelf()).sort((a,b)=>(b.kind==='bwa')-(a.kind==='bwa'));   // adventures first, each kind by when it was last opened
 $('recent').hidden=!all.length;
 $('list').replaceChildren(...all.map(entry=>{
  const saved=hasProgress(entry),bwa=entry.kind==='bwa',opened=new Date(entry.openedAt).toLocaleString([],{dateStyle:'medium',timeStyle:'short'});
  const details=`${bwa?entry.plan.places.map(p=>p.title).join(' → '):'Map'} · ${saved?'Progress saved':'Not started'} · last opened ${opened}${bwa?'':' · '+size(entry.bytes)}`;
  const remove=button('Remove',async()=>{
   const users=bwa?[]:all.filter(e=>e.kind==='bwa'&&e.plan.places.some(p=>p.map===entry.id));
   if(users.length){beginOpen();scrollTo(0,0);if(!await confirmOpen(`${users.map(u=>`"${u.title}"`).join(' and ')} ${users.length>1?'use':'uses'} this map and cannot be played without it. Remove it anyway?`))return}
   await stored('readwrite',(entries,files)=>{entries.delete(entry.id);files.delete(entry.id);files.delete('pictures:'+entry.id)});
   showList();
  },'bwb-button bwb-ghost');
  remove.title='Take it off this list. Saved progress is kept.';
  return el('li',{className:bwa?'bwa':'bwb'},el('div',{className:'who'},el('b',{textContent:(bwa?'Adventure: ':'')+entry.title}),el('span',{textContent:details})),
   button(saved?'Resume':'Open',()=>openRecent(entry.id)),...(bwa?[button('Edit',()=>editAdventure(entry.plan),'bwb-button bwb-ghost')]:[]),remove);
 }));
}
/* ---- opening ---- */
async function openRecent(id){
 if(id.startsWith('bwa:'))return openAdventure(id.slice(4));
 const turn=beginOpen();
 const entry=await entryOf(id),blob=await fileOf(id);
 if(turn!==opening)return;
 if(entry?.id!==id||!(blob instanceof Blob)){
  notice('This browser no longer has that map. Open its .bwb file again.',[],true);
  sessionStorage.removeItem(RESUME);
  return showList();
 }
 return open(blob,turn,{cacheFile:false});
}
const readMap=blob=>openPackage(blob,{version:framework.version,modules:Object.keys(library.modules),shared:h=>SHARED.has(h)});
/* one file from the person: checked, not yet kept */
async function receive(file){
 const no=m=>Object.assign(Error(m),{name:'PackageError'});
 if(/\.html?$/i.test(file.name))throw no('That is a standalone adventure page. Open it directly in the browser, or compile the adventure to a .bwb file.');
 if(/\.json$/i.test(file.name))throw no('That is not an adventure. To use a save file, open its adventure, then choose Import save in the Session tab of the DM window.');
 // a private copy: the file can be recompiled or moved while it is being played
 let blob;try{blob=new Blob([await file.arrayBuffer()])}catch{throw no('The file could not be read.')}
 if(!/\.bwa$/i.test(file.name))return{blob,pkg:await readMap(blob)};
 let raw;try{raw=JSON.parse((await blob.text()).replace(/^\uFEFF/,''))}catch{throw no('This file is not a .bwa adventure, or it is damaged.')}
 return{plan:readPlan(raw)};
}
const sameName=async pkg=>{const a=pkg.manifest.adventure,known=await entryOf(a.id);return!known||known===true||known.title===a.title||confirmOpen(`"${a.title}" has the same identity as "${known.title}", which you opened before. Continue to use its saved progress, or cancel and give the map its own id.`)};
async function keepMap({pkg,blob}){
 const a=pkg.manifest.adventure,known=await entryOf(a.id);
 return remember({id:a.id,title:a.title,stateVersion:a.stateVersion,build:a.build,bytes:blob.size,openedAt:known?.openedAt||Date.now()},blob);
}
/* files chosen or dropped, any number: one map opens at once; maps with an adventure, or for the one being made or played, are put on the shelf */
async function openFiles(files){
 files=[...files].filter(Boolean);if(!files.length)return;
 const turn=beginOpen(),got=[],problems=[];
 for(const f of files){
  try{got.push(await receive(f))}catch(e){if(e.name!=='PackageError')console.info('BWB could not read the file:',e);problems.push((files.length>1?f.name+': ':'')+(e.name==='PackageError'?e.message:'The adventure could not be opened: '+e.message))}
  if(turn!==opening)return;
 }
 const maps=got.filter(g=>g.pkg),plans=got.filter(g=>g.plan).map(g=>g.plan),trip=playing?.trip;
 if(maps.length===1&&!plans.length&&!problems.length&&!editing()&&!waiting?.maps.has(maps[0].pkg.manifest.adventure.id)&&!trip?.plan.places.some(p=>p.map===maps[0].pkg.manifest.adventure.id))return open(maps[0].blob,turn,{pkg:maps[0].pkg});
 const kept=[];
 for(const m of maps){const ok=await sameName(m.pkg);if(turn!==opening)return;if(!ok)continue;if(!await keepMap(m))problems.push(`This browser has no room to keep "${m.pkg.manifest.adventure.title}".`);else kept.push(m.pkg.manifest.adventure);if(turn!==opening)return}
 for(const p of plans)if(!await keepPlan(p,(await entryOf(tripKey(p.id)))?.openedAt))problems.push(`This browser has no room to keep "${p.title}".`);
 if(turn!==opening)return;
 await showList();
 if(problems.length)refuse(problems.join(' '));
 if(editing()){if(kept.length)addToAdventure(kept);if(plans.length&&!problems.length)notice(`"${plans.map(p=>p.title).join('", "')}" is now in your list.`);return}
 if(plans.length===1)return problems.length?undefined:openAdventure(plans[0].id);
 if(kept.some(a=>waiting?.maps.has(a.id)))return openAdventure(waiting.id);
 if(trip&&kept.some(a=>a.id===trip.plan.places.find(p=>p.id===trip.place).map))return travel(trip.plan,trip.state,trip.place,null);
 const names=[...kept,...plans].map(a=>a.title);if(names.length&&!problems.length)tell(names.length>1?`${names.length} files are now in your list.`:`"${names[0]}" is up to date.`);
}
function beginOpen(){
 cancelPrompt?.(false);cancelMount?.();notice('');
 return ++opening;
}
function confirmOpen(text){
 return new Promise(resolve=>{
  const finish=value=>{cancelPrompt=null;notice('');resolve(value)};
  cancelPrompt=finish;
  notice(text,[button('Continue',()=>finish(true),'bwb-button main'),button('Cancel',()=>finish(false),'bwb-button bwb-ghost')]);
 });
}
async function open(blob,turn,{cacheFile=true,pkg=null,trip=null}={}){
 const t0=performance.now();
 try{
  pkg??=await readMap(blob);
  const a=pkg.manifest.adventure;
  if(turn!==opening)return;
  if(!trip&&!await sameName(pkg)||turn!==opening)return;
  const page=await assemble(pkg);
  if(turn!==opening||!await mount(pkg,page,blob,t0,trip&&makeTrip(trip)))return;
  if(trip){sessionStorage.setItem(RESUME,tripKey(trip.plan.id));await keepPlan(trip.plan);return true}
  const ok=await remember({id:a.id,title:a.title,stateVersion:a.stateVersion,build:a.build,bytes:blob.size,openedAt:Date.now()},cacheFile?blob:null);
  if(ok&&playing?.pkg===pkg)sessionStorage.setItem(RESUME,a.id);
  return true;
 }catch(e){if(turn!==opening)return;console.info('BWB could not open the package:',e);refuse(e.name==='PackageError'?e.message:'The adventure could not be opened: '+e.message)}
 finally{if(pkg&&pkg!==playing?.pkg)releaseAssets(pkg)}
}
/* a wrong file must not end the game on screen */
let toastT=0;
function refuse(message){tell(message,true)}
function tell(message,error=false){
 if(!playing){notice(message,[],error);return}
 const t=$('toast');t.className=error?'error':'';t.textContent=message;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{t.hidden=true},9000);
}
/* Keep declarative package content inert. */
function inert(v){
 if(Array.isArray(v))return v.map(inert);
 if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,inert(x)]));
 if(typeof v!=='string'||!v.includes('<'))return v;
 const t=document.createElement('template');t.innerHTML=v;
 for(const e of t.content.querySelectorAll('script,style,iframe,frame,object,embed,link,meta,base,form,template,animate,animateTransform,animateMotion,set,foreignObject'))e.remove();
 for(const e of t.content.querySelectorAll('*'))for(const a of [...e.attributes])
  if(/^on|^(srcdoc|srcset|action|formaction|ping)$/i.test(a.name)||/^(src|href|xlink:href)$/i.test(a.name)&&!/^(#|data:image\/|blob:)/i.test(a.value))e.removeAttribute(a.name);
 return t.innerHTML;
}
/* the same page a standalone export contains, with two differences: artwork is read from the package, and the adventure's own
   code sits in a block, so a name the engine gains later can never clash with one the adventure already uses */
async function assemble(pkg){
 const{manifest:m,zip}=pkg,code={},safe=pkg.scripted?v=>v:inert;
 // only data is taken from adventure.json: code comes from the listed scripts and nowhere else
 const content=pkg.content&&safe({config:pkg.content.config,floors:pkg.content.floors.map(f=>({meta:f.meta,reuse:f.reuse===true,layout:f.layout})),
  rooms:pkg.content.rooms.map(r=>({room:r.room,links:r.links,notes:r.notes,sprites:(r.sprites||[]).map(({id,lazy})=>({id,lazy}))}))});
 for(const f of m.scripts){code[f]=await zip.text(f);
  try{new Function(f.startsWith('scripts/rooms/')?'meta':'','"use strict";'+(f.startsWith('scripts/rooms/')?code[f]:`{${code[f]}\n}`))}catch(e){throw Object.assign(Error(`"${m.adventure.title}" has an error in ${f}: ${e.message}`),{name:'PackageError'})}}
 const own=content?modularSource({...content,rooms:content.rooms.map(r=>({...r,code:code[`scripts/rooms/${r.room.id}.js`]}))}):code['scripts/adventure.js'];
 const sources=composeSources({framework,modular:!!content,assets:'HOST.assets',prepared:'HOST.prepared',data:zip.has('data.json')?`const DATA=${JSON.stringify(safe(await zip.json('data.json')))};`:'',
  artwork:artworkScripts(library.manifest,artworkModules(library.manifest,m.requires.modules),library.bindings,id=>library.modules[id]),
  source:`{\n${code['scripts/library.js']||''}\n${own}\n${debug?'HOST.eval=code=>eval(code);\n':''}}`});
 pkg.assets={};for(const f of zip.names.filter(n=>n.startsWith('assets/')))pkg.assets[f.slice(7).replace(/\.\w+$/,'')]=URL.createObjectURL(new Blob([await zip.bytes(f)],{type:'image/'+f.split('.').pop().replace('jpg','jpeg')}));
 return composePage(framework,{title:m.adventure.title,css:zip.has('style.css')?await zip.text('style.css'):'',revision:framework.version+'|'+m.adventure.build,sources});
}
const releaseAssets=pkg=>{if(!pkg?.assets)return;for(const u of Object.values(pkg.assets))URL.revokeObjectURL(u);pkg.assets=null};
function preparedOf({zip,art}){
 const read=async h=>{const f=`art/${h}.${art.files[h]}`;return zip.has(f)?new Blob([await zip.bytes(f)],{type:'image/'+art.files[h]}):sharedImage(h)};
 return{version:2,tilesBaked:art.tilesBaked,tileLevels:art.tileLevels,records:art.records,stamps:art.stamps,read};
}
function mount(pkg,page,blob,t0,trip=null){
 const{manifest:{adventure:a}}=pkg,frame=document.createElement('iframe'),title=trip?trip.plan.title:a.title;
 const candidate={id:a.id,trip,frame,pkg,blob,mounted:false},previous=playing;
 if(previous)try{previous.frame.contentWindow.eval('store()')}catch{}
 frame.className='adventure-frame staging';frame.title=a.title;frame.allow='fullscreen';frame.inert=true;
 if(previous)previous.frame.inert=true;
 return new Promise((resolve,reject)=>{
  const settle=()=>{
   clearTimeout(timer);cancelMount=null;
   if(previous)previous.frame.inert=false;
  };
  const discard=()=>{settle();frame.bwbHost=null;frame.remove()};
  const failed=message=>{discard();reject(Object.assign(Error(`"${a.title}" could not start: ${message}`),{name:'PackageError'}))};
  const timer=setTimeout(()=>failed('Startup timed out.'),60000);
  cancelMount=()=>{discard();resolve(false)};
  frame.bwbHost={document,staging:true,diag:query.get('diag')==='1',assets:pkg.assets,prepared:preparedOf(pkg),trip,
   leave:()=>{if(playing===candidate)leave()},acceptDrops,
   failed:message=>{if(frame.bwbHost?.staging)failed(message)},
   ready(){
    if(!frame.bwbHost?.staging)return;
    settle();
    // the next map of the same adventure takes over the DM window, which stays open
    if(trip&&previous?.trip?.plan.id===trip.plan.id)try{trip.adopt=previous.frame.contentWindow.eval('releaseDM()')}catch(e){console.info('BWB: the DM window could not be kept',e)}
    if(previous)unmount(previous);
    waiting=null;playing=candidate;if(trip){trip.state.place=trip.place;trip.store()}
    candidate.mounted=true;
    candidate.openMs=Math.round(performance.now()-t0);
    frame.bwbHost.staging=false;frame.id='adventure';frame.classList.remove('staging');frame.inert=false;
    document.body.classList.add('playing');document.title=title;frame.contentWindow.focus();
    resolve(true);
   },
   reopen:()=>trip?travel(trip.plan,trip.state,trip.place,null):open(blob,beginOpen(),{cacheFile:false})};
  frame.onload=()=>acceptDrops(frame.contentWindow);
  frame.srcdoc=page;document.body.append(frame);
 });
}
/* save, stop and forget the adventure on screen */
function unmount(p){
 try{p.frame.contentWindow.eval('disposeAdventure()')}catch(e){console.info('BWB: the adventure did not close cleanly',e)}
 releaseAssets(p.pkg);
 p.frame.bwbHost=null;p.frame.remove();
}
function leave(){
 beginOpen();
 const p=playing;if(!p)return;playing=null;unmount(p);
 sessionStorage.removeItem(RESUME);document.body.classList.remove('playing');document.title='BWB Runtime';showList();
}
function acceptDrops(w){
 const over=on=>document.body.classList.toggle('over',on),files=e=>[...(e.dataTransfer?.types||[])].includes('Files');
 w.addEventListener('dragover',e=>{if(files(e)){e.preventDefault();over(true)}});
 w.addEventListener('dragleave',e=>{if(!e.relatedTarget)over(false)});
 w.addEventListener('drop',e=>{if(!files(e))return;e.preventDefault();over(false);openFiles(e.dataTransfer.files)});
}
acceptDrops(window);
$('open').onclick=()=>$('file').click();
$('file').onchange=()=>{const f=[...$('file').files];$('file').value='';openFiles(f)};
$('create').onclick=()=>editAdventure(null);
for(const id of ['guide','about'])$('show-'+id).onclick=() => $(id).showModal();
$('runtime-version').textContent='v'+framework.version;
$('package-format').textContent=BWB_SCHEMA;
$('copyright-year').textContent=new Date().getFullYear();
window.BWB_RTE={version:framework.version,schema:BWB_SCHEMA,api:BWB_API,get playing(){return playing},open:f=>openFiles([f].flat()),openRecent,leave,pictures:picturesOf};
const again=sessionStorage.getItem(RESUME);
showList().then(()=>{if(again)openRecent(again)}).finally(()=>{window.BWB_RTE_READY=true});
