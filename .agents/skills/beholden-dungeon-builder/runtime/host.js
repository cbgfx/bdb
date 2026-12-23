/* The runtime page. It opens a .bdb package, puts it together with the one engine it carries, and shows it in a frame of its own.
   One adventure, one frame: removing the frame ends everything that adventure started. The engine talks back through
   frameElement.bdbHost (engine/session.js). No network, no server: packages and progress stay in this browser. */
const $=id=>document.getElementById(id),part=id=>JSON.parse($(id).textContent);
const bytesOf=text=>{const s=atob(text),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u};
const unpack=async id=>JSON.parse(await new Response(new Blob([bytesOf($(id).textContent)]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
const [framework,library]=await Promise.all([unpack('framework'),unpack('library')]),SHARED=new Set(library.shared),query=new URLSearchParams(location.search);
const debug=query.has('test'),RESUME='bdb-runtime:open',KEEP=15;
let playing=null,opening=0,cancelPrompt=null,cancelMount=null;
/* ---- shared artwork: decoded from the page only when an adventure first asks for it ---- */
let bank=null;const bankBlobs=new Map();
function sharedImage(hash){
 let b=bankBlobs.get(hash);if(b)return b;
 bank??=part('shared');const[type,data]=bank[hash];
 bankBlobs.set(hash,b=new Blob([bytesOf(data)],{type:'image/'+type}));return b;
}
/* ---- recent adventures: the packages themselves, kept by this browser where it allows that ---- */
const db=new Promise(resolve=>{try{const r=indexedDB.open('bdb-runtime',1);r.onupgradeneeded=()=>{r.result.createObjectStore('adventures',{keyPath:'id'});r.result.createObjectStore('files')};r.onsuccess=()=>resolve(r.result);r.onerror=r.onblocked=()=>resolve(null)}catch{resolve(null)}});
async function stored(mode,run){
 const d=await db;if(!d)return null;
 return new Promise(resolve=>{try{const tx=d.transaction(['adventures','files'],mode),out=run(tx.objectStore('adventures'),tx.objectStore('files'));tx.oncomplete=()=>resolve(out?.result??true);tx.onerror=tx.onabort=()=>resolve(null)}catch{resolve(null)}});
}
const recents=async()=>((await stored('readonly',a=>a.getAll()))||[]).sort((x,y)=>y.openedAt-x.openedAt);
async function remember(entry,blob){
 const ok=await stored('readwrite',(a,f)=>{a.put(entry);if(blob)f.put(blob,entry.id)});
 const old=(await recents()).slice(KEEP);if(old.length)await stored('readwrite',(a,f)=>{for(const o of old){a.delete(o.id);f.delete(o.id)}});
 return!!ok;
}
const progressKey=a=>`bdb:${a.id}:v${a.stateVersion}`,hasProgress=a=>{try{return!!localStorage.getItem(progressKey(a))}catch{return false}};
/* ---- the start page ---- */
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const button=(textContent,onclick,className='bdb-button')=>el('button',{type:'button',textContent,onclick,className});
function notice(text,buttons=[],error=false){const n=$('notice');n.hidden=!text;n.className=error?'error':'';n.replaceChildren(...(text?[el('p',{textContent:text}),...(buttons.length?[el('div',{className:'row'},...buttons)]:[])]:[]))}
const size=b=>b<1048576?Math.max(1,Math.round(b/1024))+' KB':(b/1048576).toFixed(1)+' MB';
async function showList(){
 const all=(await recents()).slice(0,KEEP);
 $('recent').hidden=!all.length;
 $('list').replaceChildren(...all.map(adventure=>{
  const saved=hasProgress(adventure);
  const opened=new Date(adventure.openedAt).toLocaleString([],{dateStyle:'medium',timeStyle:'short'});
  const details=`${saved?'Progress saved':'Not started'} · last opened ${opened} · ${size(adventure.bytes)}`;
  const remove=button('Remove',async()=>{
   await stored('readwrite',(entries,files)=>{
    entries.delete(adventure.id);
    files.delete(adventure.id);
   });
   showList();
  },'bdb-button bdb-ghost');
  remove.title='Take it off this list. Saved progress is kept.';
  return el('li',{},el('div',{className:'who'},
   el('b',{textContent:adventure.title}),el('span',{textContent:details})),
   button(saved?'Resume':'Open',()=>openRecent(adventure.id)),remove);
 }));
}
/* ---- opening ---- */
async function openRecent(id){
 const turn=beginOpen();
 const entry=await stored('readonly',entries=>entries.get(id));
 const blob=await stored('readonly',(_,files)=>files.get(id));
 if(turn!==opening)return;
 if(entry?.id!==id||!(blob instanceof Blob)){
  notice('This browser no longer has that adventure. Open its .bdb file again.',[],true);
  sessionStorage.removeItem(RESUME);
  return showList();
 }
 return open(blob,turn,{cacheFile:false});
}
async function openFile(file){
 if(!file)return;
 const turn=beginOpen();
 if(/\.html?$/i.test(file.name))return refuse('That is a standalone adventure page. Open it directly in the browser, or compile the adventure to a .bdb file.');
 if(/\.json$/i.test(file.name))return refuse('That is not an adventure. To use a save file, open its adventure, then choose Import save in the Session tab of the DM window.');
 // a private copy: the file can be recompiled or moved while it is being played
 let copy;try{copy=new Blob([await file.arrayBuffer()])}catch{if(turn===opening)refuse('The file could not be read.');return}
 if(turn===opening)return open(copy,turn);
}
function beginOpen(){
 cancelPrompt?.(false);cancelMount?.();notice('');
 return ++opening;
}
function confirmOpen(text){
 return new Promise(resolve=>{
  const finish=value=>{cancelPrompt=null;notice('');resolve(value)};
  cancelPrompt=finish;
  notice(text,[button('Continue',()=>finish(true),'bdb-button main'),button('Cancel',()=>finish(false),'bdb-button bdb-ghost')]);
 });
}
async function open(blob,turn,{cacheFile=true}={}){
 const t0=performance.now();
 let pkg;
 try{
  pkg=await openPackage(blob,{version:framework.version,modules:Object.keys(library.modules),shared:h=>SHARED.has(h)});
  const a=pkg.manifest.adventure;
  if(turn!==opening)return;
  const known=(await recents()).find(r=>r.id===a.id);
  if(turn!==opening)return;
  if(known&&known.title!==a.title&&!await confirmOpen(`"${a.title}" has the same identity as "${known.title}", which you opened before. Continue to use its saved progress, or cancel and give the adventure its own id.`))return;
  if(turn!==opening)return;
  const page=await assemble(pkg);
  if(turn!==opening||!await mount(pkg,page,blob,t0))return;
  const ok=await remember({id:a.id,title:a.title,stateVersion:a.stateVersion,build:a.build,bytes:blob.size,openedAt:Date.now()},cacheFile?blob:null);
  if(ok&&playing?.pkg===pkg)sessionStorage.setItem(RESUME,a.id);
  return true;
 }catch(e){if(turn!==opening)return;console.info('BDB could not open the package:',e);refuse(e.name==='PackageError'?e.message:'The adventure could not be opened: '+e.message)}
 finally{if(pkg!==playing?.pkg)releaseAssets(pkg)}
}
/* a wrong file must not end the game on screen */
let toastT=0;
function refuse(message){
 if(!playing){notice(message,[],true);return}
 const t=$('toast');t.textContent=message;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{t.hidden=true},9000);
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
function mount(pkg,page,blob,t0){
 const{zip,art,manifest:{adventure:a}}=pkg,frame=document.createElement('iframe');
 const read=async h=>{const f=`art/${h}.${art.files[h]}`;return zip.has(f)?new Blob([await zip.bytes(f)],{type:'image/'+art.files[h]}):sharedImage(h)};
 const candidate={id:a.id,frame,pkg,blob,mounted:false},previous=playing;
 if(previous?.id===a.id)previous.frame.contentWindow.eval('store()');
 frame.className='adventure-frame staging';frame.title=a.title;frame.allow='fullscreen';frame.inert=true;
 if(previous)previous.frame.inert=true;
 return new Promise((resolve,reject)=>{
  const settle=()=>{
   clearTimeout(timer);cancelMount=null;
   if(previous)previous.frame.inert=false;
  };
  const discard=()=>{settle();frame.bdbHost=null;frame.remove()};
  const failed=message=>{discard();reject(Object.assign(Error(`"${a.title}" could not start: ${message}`),{name:'PackageError'}))};
  const timer=setTimeout(()=>failed('Startup timed out.'),60000);
  cancelMount=()=>{discard();resolve(false)};
  frame.bdbHost={document,staging:true,diag:query.get('diag')==='1',assets:pkg.assets,prepared:{version:2,tilesBaked:art.tilesBaked,tileLevels:art.tileLevels,records:art.records,stamps:art.stamps,read},
   leave:()=>{if(playing===candidate)leave()},acceptDrops,
   failed:message=>{if(frame.bdbHost?.staging)failed(message)},
   ready(){
    if(!frame.bdbHost?.staging)return;
    settle();
    if(previous)unmount(previous);
    playing=candidate;
    candidate.mounted=true;
    candidate.openMs=Math.round(performance.now()-t0);
    frame.bdbHost.staging=false;frame.id='adventure';frame.classList.remove('staging');frame.inert=false;
    document.body.classList.add('playing');document.title=a.title;frame.contentWindow.focus();
    resolve(true);
   },
   reopen:()=>open(blob,beginOpen(),{cacheFile:false})};
  frame.onload=()=>acceptDrops(frame.contentWindow);
  frame.srcdoc=page;document.body.append(frame);
 });
}
/* save, stop and forget the adventure on screen */
function unmount(p){
 try{p.frame.contentWindow.eval('disposeAdventure()')}catch(e){console.info('BDB: the adventure did not close cleanly',e)}
 releaseAssets(p.pkg);
 p.frame.bdbHost=null;p.frame.remove();
}
function leave(){
 beginOpen();
 const p=playing;if(!p)return;playing=null;unmount(p);
 sessionStorage.removeItem(RESUME);document.body.classList.remove('playing');document.title='BDB Runtime';showList();
}
function acceptDrops(w){
 const over=on=>document.body.classList.toggle('over',on),files=e=>[...(e.dataTransfer?.types||[])].includes('Files');
 w.addEventListener('dragover',e=>{if(files(e)){e.preventDefault();over(true)}});
 w.addEventListener('dragleave',e=>{if(!e.relatedTarget)over(false)});
 w.addEventListener('drop',e=>{if(!files(e))return;e.preventDefault();over(false);openFile(e.dataTransfer.files[0])});
}
acceptDrops(window);
$('open').onclick=()=>$('file').click();
$('file').onchange=()=>{const f=$('file').files[0];$('file').value='';openFile(f)};
for(const id of ['guide','about'])$('show-'+id).onclick=() => $(id).showModal();
$('runtime-version').textContent='v'+framework.version;
$('package-format').textContent=BDB_SCHEMA;
$('copyright-year').textContent=new Date().getFullYear();
window.BDB_RTE={version:framework.version,schema:BDB_SCHEMA,api:BDB_API,get playing(){return playing},open:openFile,openRecent,leave};
const again=sessionStorage.getItem(RESUME);
showList().then(()=>{if(again)openRecent(again)}).finally(()=>{window.BDB_RTE_READY=true});
