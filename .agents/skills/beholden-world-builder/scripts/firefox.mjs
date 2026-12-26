// Drives Firefox through WebDriver BiDi, for the measurements that matter on a Firefox table machine.
// It offers the part of browser.mjs's driver that scale-benchmark.mjs uses: ev, errors, idle, openDM, dm, close, pid, profile.
// Headless by default; pass {show:true} for a real window, which is what to measure on the table machine. FIREFOX_PATH overrides the search.
import{spawn}from'node:child_process';import fs from'node:fs';import os from'node:os';import path from'node:path';import{pathToFileURL,fileURLToPath}from'node:url';
import{sleep}from'./browser.mjs';
function findFirefox(){
 const c=[process.env.FIREFOX_PATH,'C:/Program Files/Mozilla Firefox/firefox.exe','C:/Program Files (x86)/Mozilla Firefox/firefox.exe','/Applications/Firefox.app/Contents/MacOS/firefox','/usr/bin/firefox','/usr/lib/firefox/firefox','/snap/bin/firefox'];
 const b=c.find(f=>f&&fs.existsSync(f));if(!b)throw Error('No Firefox found. Set FIREFOX_PATH.');return b;
}
export const hasFirefox=()=>{try{return!!findFirefox()}catch{return false}};
// Firefox on Windows holds this file until it is almost gone
const unlocked=async prof=>{if(process.platform==='win32')for(let i=0;i<240;i++){try{fs.rmSync(path.join(prof,'parent.lock'),{force:true});return}catch{await sleep(250)}}};
export async function launchFirefox(file,{show=false,width=1920,height=1080,ready='ready',profile=null,pkg=null,retried=false}={}){
 const prof=profile||fs.mkdtempSync(path.join(os.tmpdir(),'bwb-ff-'));
 fs.writeFileSync(path.join(prof,'user.js'),['dom.disable_open_during_load',false,'browser.shell.checkDefaultBrowser',false,'datareporting.policy.dataSubmissionEnabled',false,'browser.aboutwelcome.enabled',false,'browser.download.folderList',2,'browser.download.dir',path.join(prof,'downloads'),'browser.download.useDownloadDir',true,'browser.download.always_ask_before_handling_new_types',false,'browser.download.alwaysOpenPanel',false,'widget.windows.window_occlusion_tracking.enabled',false,...(show?[]:['full-screen-api.allow-trusted-requests-only',false])].reduce((s,v,i,a)=>i%2?s:s+`user_pref(${JSON.stringify(v)},${JSON.stringify(a[i+1])});\n`,''));
 const ch=spawn(findFirefox(),[...(show?[]:['--headless']),'--remote-debugging-port','0','--no-remote','--profile',prof,'--width',String(width),'--height',String(height),'--window-size',`${width},${height}`],{stdio:['ignore','ignore','pipe']});
 const url=await new Promise((ok,no)=>{let t='';const to=setTimeout(()=>no(Error('Firefox did not start')),30000);ch.stderr.on('data',b=>{t+=b;const m=t.match(/WebDriver BiDi listening on (ws:\/\/\S+)/);if(m){clearTimeout(to);ok(m[1])}})});
 const ws=new WebSocket(url.replace(/\/$/,'')+'/session');await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 let id=0;const w=new Map(),errors=[];
 ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&w.has(d.id)){w.get(d.id)(d);w.delete(d.id)}else if(d.method==='log.entryAdded'&&/error|warn/.test(d.params.level))errors.push(d.params.text)};
 const send=(method,params={})=>new Promise((ok,no)=>{w.set(++id,d=>d.type==='error'?no(Error(method+': '+d.error+' '+d.message)):ok(d.result));ws.send(JSON.stringify({id,method,params}))});
 await send('session.new',{capabilities:{alwaysMatch:{unhandledPromptBehavior:{default:'ignore',file:'dismiss'}}}});   // file dialogs never open; setFile answers them
 await send('session.subscribe',{events:['log.entryAdded']});
 let outer=null;for(let i=0;!outer&&i<100;i++){outer=(await send('browsingContext.getTree')).contexts[0]?.context||null;if(!outer)await sleep(50)}   // the first tab can come after the session
 // now and then Firefox starts with no tab, or no window at all: open a tab, else start it once more, rather than fail the run
 if(!outer)outer=(await send('browsingContext.create',{type:'tab'}).catch(()=>null))?.context||null;
 if(!outer){await Promise.race([send('browser.close').catch(()=>0),sleep(3000)]);await unlocked(prof);if(ch.exitCode===null)await Promise.race([new Promise(r=>ch.once('exit',r)),sleep(15000)]);try{ch.kill();ws.close()}catch{}if(!retried){await sleep(1500);return launchFirefox(file,{show,width,height,ready,profile,pkg,retried:true})}   // the same profile: a new one would have lost the saves a reopened session looks for
  throw Error('Firefox opened no tab')}
 let dmCtx=null,player=outer;
 const evIn=async(context,e)=>{const r=await send('script.evaluate',{expression:e,target:{context},awaitPromise:true,userActivation:true,resultOwnership:'none'});if(r.type==='exception')throw Error(e.slice(0,200)+' -> '+r.exceptionDetails.text);return unwrap(r.result)};
 const ev=e=>evIn(player,pkg&&player!==outer?`HOST.eval(${JSON.stringify(e)})`:e),top=e=>evIn(outer,e),ctxOf=w=>{if(w==='top')return outer;if(w!=='dm')return player;if(!dmCtx)throw Error('Call openDM first');return dmCtx};
 await send('browsingContext.navigate',{context:player,url:pathToFileURL(path.resolve(file.split('?')[0])).href+(file.includes('?')?'?'+file.split('?')[1]:''),wait:'complete'});
 // with pkg: the runtime's start page, as a person uses it. choose: pick the file even if the adventure is in the list
 const inside=async()=>{const tree=(await send('browsingContext.getTree',{root:outer})).contexts[0];player=tree.children?.[0]?.context||outer;return player!==outer};
 const press=async s=>{const at=JSON.parse(await top(`(()=>{const e=document.querySelector(${JSON.stringify(s)});if(!e)return'null';const b=e.getBoundingClientRect();return JSON.stringify([b.left+b.width/2,b.top+b.height/2])})()`));if(!at)return false;
  await send('input.performActions',{context:outer,actions:[{type:'pointer',id:'m',parameters:{pointerType:'mouse'},actions:[{type:'pointerMove',x:Math.round(at[0]),y:Math.round(at[1])},{type:'pointerDown',button:0},{type:'pointerUp',button:0}]}]});return true};
 const enter=async(f=pkg,choose=false)=>{if(!pkg)return;player=outer;
  for(let i=0;i<100&&!await top('!!window.BWB_RTE_READY').catch(()=>false);i++)await sleep(100);
  if(choose||!(await top('!!BWB_RTE.playing')||await top(`!!sessionStorage.getItem('bwb-runtime:open')`))){
   if(choose||!await press('#list button')){const{nodes}=await send('browsingContext.locateNodes',{context:outer,locator:{type:'css',value:'#file'}});await send('input.setFiles',{context:outer,element:{sharedId:nodes[0].sharedId},files:[path.resolve(f)]})}
  }
  for(let i=0;i<150;i++){if(await top('!!BWB_RTE.playing')&&await inside())return;if(await top(`document.querySelector('#notice').className==='error'`))throw Error(await top(`document.querySelector('#notice').textContent`));if(await press('#notice button.main'))await sleep(300);await sleep(100)}
 };
 await enter();
 for(let i=0;;i++){await sleep(400);if(await ev(ready).catch(()=>false))break;if(i>160)throw Error('Dungeon never became ready: '+errors.join('\n'))}
 let native=null,nativePs=null;const replies=[];
 const d={
  ev,top,enter,press,dmEv:e=>{if(!dmCtx)throw Error('Call openDM first');return evIn(dmCtx,e)},get errors(){return errors},sleep,profile:prof,get pid(){return ch.pid},
  // Real pointer input in either window ('player' or 'dm'), through Firefox's own event pipeline. steps: {move:[x,y]}, {down:button}, {up:button}, {pause:ms}
  async pointer(steps,where='player'){if(native){let p=[0,0];for(const s of steps){if(s.move)await native(where,'move',...p=s.move);else if(s.pause)await sleep(s.pause);else await native(where,(s.down??s.up)===2?(s.down!=null?'rdown':'rup'):(s.down!=null?'ldown':'lup'),...p);await sleep(s.ms??10)}await sleep(150);return}await send('input.performActions',{context:ctxOf(where),actions:[{type:'pointer',id:'m',parameters:{pointerType:'mouse'},actions:steps.map(s=>s.move?{type:'pointerMove',x:Math.round(s.move[0]),y:Math.round(s.move[1]),duration:s.ms??10}:s.down!=null?{type:'pointerDown',button:s.down}:s.up!=null?{type:'pointerUp',button:s.up}:{type:'pause',duration:s.pause})}]});await sleep(120)},
  move:(x,y,where)=>d.pointer([{move:[x,y]}],where),
  click:(x,y,where)=>d.pointer([{move:[x,y]},{down:0},{up:0}],where),
  rightClick:(x,y,where)=>d.pointer([{move:[x,y]},{down:2},{pause:40},{up:2}],where),
  drag:(x0,y0,x1,y1,button=0,where)=>d.pointer([{move:[x0,y0]},{down:button},...Array.from({length:8},(_,i)=>({move:[x0+(x1-x0)*(i+1)/8,y0+(y1-y0)*(i+1)/8],ms:20})),{up:button}],where),
  downloads:()=>fs.existsSync(path.join(prof,'downloads'))?fs.readdirSync(path.join(prof,'downloads')).filter(f=>!f.endsWith('.part')).map(f=>path.join(prof,'downloads',f)):[],
  async setFile(selector,file,where='player'){const context=ctxOf(where),{nodes}=await send('browsingContext.locateNodes',{context,locator:{type:'css',value:selector}});await send('input.setFiles',{context,element:{sharedId:nodes[0].sharedId},files:[file].flat().map(f=>path.resolve(f))});await sleep(300)},
  async type(text,where='player'){await send('input.performActions',{context:ctxOf(where),actions:[{type:'key',id:'k',actions:[...text].flatMap(value=>[{type:'keyDown',value},{type:'keyUp',value}])}]});await sleep(120)},
  inside,windows:async()=>(await send('browsingContext.getTree')).contexts.length,   // inside(): follow the runtime to the map it shows now
  async wheel(x,y,deltaY,where='player'){await send('input.performActions',{context:ctxOf(where),actions:[{type:'wheel',id:'w',actions:[{type:'scroll',x:Math.round(x),y:Math.round(y),deltaX:0,deltaY}]}]});await sleep(150)},
  async key(value,where='player'){await send('input.performActions',{context:ctxOf(where),actions:[{type:'key',id:'k',actions:[{type:'keyDown',value},{type:'keyUp',value}]}]});await sleep(120)},
  // clicks the centre of an element with the pointer; fails when it is missing, hidden, or covered by something else
  async clickOn(selector,where='player',button=0){
   if(where==='dm'&&/^(#tab-|\[data-tab)/.test(selector)&&await evIn(dmCtx,`document.body.classList.contains('bwb-wide')`)){await evIn(dmCtx,`document.querySelector(${JSON.stringify(selector)}).click()`);return}   // no tabs in a wide DM window
   const q=JSON.stringify(selector),r=JSON.parse(await evIn(ctxOf(where),`(()=>{const e=document.querySelector(${q});if(!e)return'null';e.scrollIntoView({block:'nearest'});const b=e.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2,t=document.elementFromPoint(x,y);return JSON.stringify({x,y,ok:!!t&&(e===t||e.contains(t))})})()`));
   if(!r)throw Error('No element '+selector);if(!r.ok)throw Error('Element is covered or hidden: '+selector);await(button===2?d.rightClick(r.x,r.y,where):d.click(r.x,r.y,where))},
  // Windows only, with show:true. From here on the pointer helpers post native mouse messages, which Firefox handles as a person's mouse:
  // contextmenu comes after the release. WebDriver input gives the order of Linux and macOS instead: contextmenu on the press. Test both.
  async nativeMouse(on=true){if(!on){native=null;return}if(process.platform!=='win32'||!show)throw Error('Native mouse input needs Windows and {show:true}');
   if(!nativePs){nativePs=spawn('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',fileURLToPath(new URL('native-mouse.ps1',import.meta.url)),'-RootPid',String(ch.pid)],{stdio:['pipe','pipe','inherit']});nativePs.stdout.on('data',b=>{for(const l of String(b).split(/\r?\n/))if(l)replies.shift()?.(l)});await new Promise((r,j)=>{replies.push(r);nativePs.once('exit',()=>j(Error('native-mouse.ps1 stopped')))})}
   // a new window moves its page as its toolbars settle: wait until it has stood still for 1.5 s, or the first click lands beside its target
   for(let still=0,last='',i=0;still<6&&i<60;i++){const p=await ev('[mozInnerScreenX,mozInnerScreenY,innerWidth,innerHeight,document.hasFocus()].join()');still=p===last?still+1:0;last=p;await sleep(250)}
   native=async(where,kind,x,y)=>{const[sx,sy,k,title]=JSON.parse(await evIn(ctxOf(where),'JSON.stringify([mozInnerScreenX,mozInnerScreenY,devicePixelRatio,document.title])'));const r=await new Promise(r=>{replies.push(r);nativePs.stdin.write([title,kind,Math.round((sx+x)*k),Math.round((sy+y)*k)].join('|')+'\n')});if(r!=='ok')throw Error('Native input: '+r+' for '+title)}},
  async shot(out,where='player'){const r=await send('browsingContext.captureScreenshot',{context:where==='dm'?ctxOf(where):outer});fs.writeFileSync(out,Buffer.from(r.data,'base64'))},
  // mean brightness of what the window really shows, for the box [x,y,w,h]. Never judge light by calling frame(): that skips the player's baked lighting
  async brightness([x,y,width,height],where='player'){const r=await send('browsingContext.captureScreenshot',{context:where==='dm'?ctxOf(where):outer,clip:{type:'box',x,y,width,height}});return d.ev(`(async()=>{const i=new Image();i.src='data:image/png;base64,${r.data}';await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);const p=g.getImageData(0,0,c.width,c.height).data;let s=0;for(let k=0;k<p.length;k+=4)s+=p[k]+p[k+1]+p[k+2];return s/(p.length*.75)})()`)},
  async viewport(width,height){await send('browsingContext.setViewport',{context:outer,viewport:{width,height}});await sleep(160)},
  activate:(where='player')=>send('browsingContext.activate',{context:where==='dm'?ctxOf(where):outer}),
  async reload(){await send('browsingContext.reload',{context:outer,wait:'complete'});await enter();for(let i=0;;i++){await sleep(400);if(await ev(ready).catch(()=>false))break;if(i>160)throw Error('Dungeon never became ready after reload')}},
  async closeDM(){if(dmCtx)await send('browsingContext.close',{context:dmCtx});dmCtx=null;await sleep(300)},
  async adoptDM(){dmCtx=(await send('browsingContext.getTree')).contexts.map(c=>c.context).find(c=>c!==outer)||null;return!!dmCtx},
  idle:async()=>{   // as browser.mjs: paints and full-floor shading passes over one second, once mechanisms have settled
   await ev(`new Promise(r=>{const t=performance.now();(function f(){!scene.rooms.some(r=>r.animating&&inRoom(r,()=>r.animating()))||performance.now()-t>15000?r():setTimeout(f,100)})()})`);await sleep(400);
   const[paints,shading]=JSON.parse(await ev(`new Promise(r=>{let n=0,f=0;const o=frame,od=draw;frame=(...a)=>{n++;return o(...a)};draw=(m,...a)=>{if(m===IMG._map||m?.floor)f++;return od(m,...a)};setTimeout(()=>{frame=o;draw=od;r(JSON.stringify([n,f]))},1000)})`));
   return{paints,shading};
  },
  async openDM(){   // the real Shift+D key, as a person opens it
   await send('input.performActions',{context:player,actions:[{type:'key',id:'k',actions:[{type:'keyDown',value:'\uE008'},{type:'keyDown',value:'D'},{type:'keyUp',value:'D'},{type:'keyUp',value:'\uE008'}]}]});await sleep(1200);
   dmCtx=(await send('browsingContext.getTree')).contexts.map(c=>c.context).find(c=>c!==outer)||null;return!!dmCtx},
  async dmMap(){if(!await evIn(dmCtx,`document.getElementById('tab-map').hidden`))await d.clickOn('#tab-map','dm')},   // a wide DM window always shows the map and has no Map tab
  async dm(cmd){if(!dmCtx)throw Error('Call openDM first');if(!await evIn(dmCtx,`(()=>{const b=document.querySelector('[data-c="${cmd}"]');b?.click();return!!b})()`))throw Error('No DM button '+cmd);await sleep(80)},
  async close({keepProfile=false}={}){nativePs?.kill();try{await Promise.race([send('browser.close'),sleep(3000)])}catch{}
   // an orderly exit writes localStorage to disk; a kill loses the last seconds. Firefox holds its lock file until it is almost done: wait for the process itself too
   if(keepProfile){
    const t=Date.now();await unlocked(prof);
    if(ch.exitCode===null)await Promise.race([new Promise(r=>ch.once('exit',r)),sleep(60000)]);
    if(Date.now()-t>10000)console.log('Firefox took '+Math.round((Date.now()-t)/1000)+' s to quit')}
   try{ch.kill()}catch{}await sleep(1000);if(!keepProfile)for(let i=0;i<5;i++){try{fs.rmSync(prof,{recursive:true,force:true});break}catch{await sleep(500)}}}
 };
 return d;
}
// BiDi returns typed values; the benchmark only needs primitives and JSON strings
function unwrap(v){if(!v)return v;if(v.type==='undefined'||v.type==='null')return null;if(v.type==='array')return v.value.map(unwrap);if(v.type==='object')return Object.fromEntries(v.value.map(([k,x])=>[typeof k==='string'?k:unwrap(k),unwrap(x)]));return v.value}
