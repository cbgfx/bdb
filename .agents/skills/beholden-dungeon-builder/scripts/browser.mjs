// Drives a real Chrome/Edge/Chromium through its debugging port. No packages needed (Node 22+).
import{spawn}from'node:child_process';import fs from'node:fs';import os from'node:os';import path from'node:path';import{pathToFileURL}from'node:url';
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export function findBrowser(){
 const h=os.homedir(),c=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',path.join(h,'AppData/Local/Google/Chrome/Application/chrome.exe'),'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'];
 for(const d of['.cache/ms-playwright','Library/Caches/ms-playwright','AppData/Local/ms-playwright']){const p=path.join(h,d);if(fs.existsSync(p))for(const v of fs.readdirSync(p))if(/^chromium-/.test(v))c.push(path.join(p,v,'chrome-linux/chrome'),path.join(p,v,'chrome-win/chrome.exe'),path.join(p,v,'chrome-win64/chrome.exe'))}
 const b=c.find(f=>f&&fs.existsSync(f));if(!b)throw Error('No Chrome, Edge or Chromium found. Set CHROME_PATH.');return b;
}
async function attach(t){
 const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});let id=0;const w=new Map(),events=new Map(),errors=[],requests=[];
 ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id){w.get(d.id)?.(d);w.delete(d.id)}else if(d.method==='Runtime.exceptionThrown')errors.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text);else if(d.method==='Runtime.consoleAPICalled'&&/error|warn/.test(d.params.type))errors.push(d.params.args.map(a=>a.value).join(' '));else if(d.method==='Network.requestWillBeSent')requests.push(d.params.request.url);
  const listener=events.get(d.method);if(listener){events.delete(d.method);listener(d.params)}
 };
 const send=(method,params={})=>new Promise(r=>{w.set(++id,r);ws.send(JSON.stringify({id,method,params}))});for(const m of['Runtime','Page','Network'])await send(m+'.enable');
 const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true,userGesture:true});if(r.error)throw Error(r.error.message);if(r.result.exceptionDetails)throw Error(e.slice(0,200)+' -> '+(r.result.exceptionDetails.exception?.description||r.result.exceptionDetails.text));return r.result.result.value};
 return{send,ev,errors,requests,once:method=>new Promise(resolve=>events.set(method,resolve))};
}
/* open a built dungeon. Returns d, the driver handed to test.mjs files. */
/* test browsers left behind by a run that crashed or was stopped: removed once they are an hour old */
export async function launch(file,{shots,width=1920,height=1080,ready='ready'}={}){
 const prof=fs.mkdtempSync(path.join(os.tmpdir(),'bdb-'));let ch,port,first,p,old=[],oldReq=[];
 const pages=async()=>(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).filter(t=>t.type==='page');
 // start (or start again) the browser on the same profile, so its saved storage is what a real restart would find
 const start=async()=>{fs.rmSync(path.join(prof,'DevToolsActivePort'),{force:true});port=null;
  ch=spawn(findBrowser(),['--headless=new','--remote-debugging-port=0','--user-data-dir='+prof,`--window-size=${width},${height}`,'--disable-popup-blocking','--no-first-run','--enable-unsafe-swiftshader',...(process.platform==='linux'?['--no-sandbox']:[]),'about:blank'],{stdio:'ignore'});
  for(let i=0;i<80&&!port;i++){await sleep(250);try{port=fs.readFileSync(path.join(prof,'DevToolsActivePort'),'utf8').split('\n')[0]}catch{}}if(!port)throw Error('Browser did not start');
  first=(await pages())[0];p=await attach(first);await p.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false})};
 await start();
 if(shots)fs.mkdirSync(shots,{recursive:true});const url=pathToFileURL(path.resolve(file)).href;
 const settle=async()=>{for(let i=0;i<160;i++){await sleep(400);try{if(await p.ev(ready))return;const m=await p.ev(`$('ts').textContent`);if(/could not start/.test(m))throw Error('FATAL '+m)}catch(e){if(/FATAL/.test(e.message))throw e}}throw Error('Dungeon never became ready: '+p.errors.join('\n'))};
 const k=()=>p.ev(`(()=>{if(typeof TILES==='object'&&TILES.on)return[innerWidth/2-view.cx*scale,innerHeight/2-view.cy*scale,scale];const b=$('hit').getBoundingClientRect();return[b.left,b.top,b.width/(typeof FW==='number'?FW:W)]})()`);   // window position of map point 0,0, and pixels per unit
 const mouse=async(type,x,y)=>{const[a,b,s]=await k();await p.send('Input.dispatchMouseEvent',{type,x:a+x*s,y:b+y*s,button:type==='mouseMoved'?'none':'left',buttons:type==='mouseReleased'?0:1,clickCount:1})};
 const where=async id=>{const o=await p.ev(`(()=>{const o=(typeof allHits==='function'?allHits():(room.hits?.()||[]).filter(Boolean)).find(o=>String(o.id)===${JSON.stringify(String(id))});return o&&[o.x,o.y]})()`);if(!o)throw Error('Nothing interactive called '+id);return o};
 let bad=0,dm=null;const results=[];
 const d={
  ev:e=>p.ev(e),get errors(){return[...old,...p.errors]},get requests(){return[...oldReq,...p.requests]},sleep,
  async trace(){
   const started=await p.send('Tracing.start',{transferMode:'ReturnAsStream',categories:'blink.user_timing,devtools.timeline,cc,gpu'});
   if(started.error)throw Error(started.error.message);
   return async file=>{
    const completed=p.once('Tracing.tracingComplete');
    await p.send('Tracing.end');
    const {stream}=await completed;
    const fd=fs.openSync(file,'wx');
    try{
     for(;;){
      const {result,error}=await p.send('IO.read',{handle:stream,size:1048576});
      if(error)throw Error(error.message);
      fs.writeSync(fd,Buffer.from(result.data,result.base64Encoded?'base64':'utf8'));
      if(result.eof)break;
     }
    }finally{fs.closeSync(fd);await p.send('IO.close',{handle:stream})}
   };
  },
  artifactPath(name){
   if(!shots||!/^[\w.-]+$/.test(name)||name==='.'||name==='..')throw Error('Expected a filename inside the test output directory');
   return path.join(shots,name);
  },
  state:()=>p.ev('JSON.parse(JSON.stringify(S))'),
  stateOf:id=>p.ev(`JSON.parse(JSON.stringify(ALL.rooms[${JSON.stringify(id)}]))`),   // any room's saved state, on any floor
  // waits (up to 15 s) for every mechanism on this floor to settle, then counts over one second:
  // paints, full-floor material shading passes, rooms without animating(), rooms still animating
  idle:async()=>{
   await p.ev(`new Promise(r=>{const t=performance.now();(function f(){!scene.rooms.some(r=>r.animating&&inRoom(r,()=>r.animating()))||performance.now()-t>15000?r():setTimeout(f,100)})()})`);await sleep(400);
   const[paints,shading,legacy,moving]=JSON.parse(await p.ev(`new Promise(r=>{let n=0,f=0;const o=frame,od=draw;frame=(...a)=>{n++;return o(...a)};draw=(m,...a)=>{if(m===IMG._map||m?.floor)f++;return od(m,...a)};setTimeout(()=>{frame=o;draw=od;r(JSON.stringify([n,f,scene.rooms.filter(r=>!r.animating&&(r.update||r.lights||r.draw||r.fx||r.doors)).map(r=>r.id),scene.rooms.filter(r=>r.animating&&inRoom(r,()=>r.animating())).map(r=>r.id)]))},1000)})`));
   return{paints,shading,legacy,moving,still:!legacy.length&&!moving.length&&paints<=36&&shading===0};
  },
  check(name,ok,info=''){if(!ok)bad++;results.push({name,ok:!!ok});console.log((ok?'PASS  ':'FAIL  ')+name+(ok||info===''?'':'   '+info));return!!ok},
  async tapAt(x,y){await mouse('mouseMoved',x,y);await mouse('mousePressed',x,y);await mouse('mouseReleased',x,y);await sleep(80)},
  async tapScreen(x,y){for(const type of['mouseMoved','mousePressed','mouseReleased'])await p.send('Input.dispatchMouseEvent',{type,x,y,button:type==='mouseMoved'?'none':'left',buttons:type==='mouseReleased'?0:1,clickCount:1});await sleep(80)},   // window pixels, for the page's own buttons
  async rightTap(x,y){const[a,b,s]=await k(),at={x:a+x*s,y:b+y*s};for(const[type,buttons]of[['mouseMoved',0],['mousePressed',2],['mouseReleased',0]])await p.send('Input.dispatchMouseEvent',{type,...at,button:type==='mouseMoved'?'none':'right',buttons,clickCount:1});await sleep(150)},   // real right-click on the map, in world units
  async tap(id){await d.tapAt(...await where(id))},                             // real mouse click on a hits() object
  async drag(id,dx,dy=0){const[x,y]=await where(id);await mouse('mouseMoved',x,y);await mouse('mousePressed',x,y);for(let i=1;i<=8;i++)await mouse('mouseMoved',x+dx*i/8,y+dy*i/8);await mouse('mouseReleased',x+dx,y+dy);await sleep(80)},
  async wheel(x,y,deltaY){await p.send('Input.dispatchMouseEvent',{type:'mouseWheel',x,y,deltaX:0,deltaY});await sleep(120)},   // window pixels
  async rightDrag(x,y,dx,dy){const m=(type,k,b)=>p.send('Input.dispatchMouseEvent',{type,x:x+dx*k,y:y+dy*k,button:'right',buttons:b,clickCount:1});await m('mousePressed',0,2);for(let i=1;i<=6;i++)await m('mouseMoved',i/6,2);await m('mouseReleased',1,0);await sleep(120)},
  async key(key,shift=false){const code='Key'+key.toUpperCase();for(const type of['keyDown','keyUp'])await p.send('Input.dispatchKeyEvent',{type,key:shift?key.toUpperCase():key,code,modifiers:shift?8:0,windowsVirtualKeyCode:key.toUpperCase().charCodeAt(0)});await sleep(120)},
  async shot(name){const r=await p.send('Page.captureScreenshot',{format:'png'});const f=path.join(shots||'.',name+'.png');fs.writeFileSync(f,Buffer.from(r.result.data,'base64'));return f},
  // close the whole browser the way a person does (it saves its storage), start it again on the same profile, open the same file
  async restartBrowser(){old.push(...p.errors);oldReq.push(...p.requests);const v=await(await fetch(`http://127.0.0.1:${port}/json/version`)).json(),ws=new WebSocket(v.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
   const gone=new Promise(r=>ch.once('exit',r));ws.send(JSON.stringify({id:1,method:'Browser.close'}));await Promise.race([gone,sleep(15000)]);if(ch.exitCode===null)throw Error('Browser did not close');
   dm=null;await start();await p.send('Page.navigate',{url});await settle();await sleep(1800)},
  // open another built dungeon in the same browser (same storage), or the one under test with no argument
  async open(other){dm=null;await p.send('Page.navigate',{url:other?pathToFileURL(path.resolve(other)).href:url});await sleep(400);await settle();await sleep(1500)},
  async reload(){await p.send('Page.reload');await sleep(600);await settle();dm=null;await p.ev('begin()');await sleep(1800)},
  async openDM(){await d.key('d',true);await sleep(900);const t=(await pages()).find(t=>t.id!==first.id);if(!t)return false;dm=await attach(t);return true},
  async dm(cmd){if(!dm)throw Error('Call openDM first');const ok=await dm.ev(`(()=>{const b=document.querySelector('[data-c="${cmd}"]');if(b){b.click();return true}const row=[...document.querySelectorAll('.bdb-obj-row[data-ctx-cmds]')].find(el=>el.dataset.ctxCmds.split(' ').includes(${JSON.stringify(cmd)}));if(row){const k=row.querySelector('.bdb-kebab');if(k){k.click();const mi=document.querySelector('#dm-ctx-menu [data-c="${cmd}"]');if(mi){mi.click();return true}}}const m=/^(floor|room):(\\d+)$/.exec(${JSON.stringify(cmd)});if(m){const it=document.querySelector('[data-loc="floor:'+m[2]+'"]');if(it){it.click();return true}}const r=/^([^>]+)>reset$/.exec(${JSON.stringify(cmd)});if(r){const it=document.querySelector('[data-loc="room:'+r[1]+'"]');if(it){it.click();const rb=document.querySelector('[data-c="'+r[1]+'>reset"]');if(rb){rb.click();return true}}}return false})()`);if(!ok)throw Error('No DM button '+cmd);await sleep(80)},  // clicks the real control (button, context menu, or location picker)
  // real pointer click in the DM window, on the centre of an element or at [x,y]; fails when the element is missing, hidden or covered
  async dmTap(target,button='left'){if(!dm)throw Error('Call openDM first');
   let at=target;if(typeof target==='string'){at=await dm.ev(`(()=>{const e=document.querySelector(${JSON.stringify(target)});if(!e)return null;e.scrollIntoView({block:'nearest'});const b=e.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2,t=document.elementFromPoint(x,y);return t&&(e===t||e.contains(t))?[x,y]:'covered'})()`);if(!Array.isArray(at))throw Error('DM element '+(at||'missing')+': '+target)}
   for(const[type,buttons]of[['mouseMoved',0],['mousePressed',button==='right'?2:1],['mouseReleased',0]])await dm.send('Input.dispatchMouseEvent',{type,x:at[0],y:at[1],button:type==='mouseMoved'?'none':button,buttons,clickCount:1});await sleep(120)},
  dmText:()=>dm.ev(`document.querySelector('.bdb-tabpanel')?document.body.textContent:document.body.innerText`),dmEv:e=>dm.ev(e),
  async dmShot(name){await dm.send('Emulation.setDeviceMetricsOverride',{width:900,height:1100,deviceScaleFactor:1,mobile:false});await sleep(200);const r=await dm.send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(shots||'.',name+'.png'),Buffer.from(r.result.data,'base64'))},
  playerText:()=>p.ev('document.body.innerText'),
  get failed(){return bad},results,get pid(){return ch.pid},profile:prof,   // for measuring the browser's own memory
  async close(){try{ch.kill()}catch{}await sleep(700);for(let i=0;i<5;i++){try{fs.rmSync(prof,{recursive:true,force:true});break}catch{await sleep(500)}}}
 };
 await p.send('Page.navigate',{url});try{await settle()}catch(e){await d.close();throw e}return d;
}
