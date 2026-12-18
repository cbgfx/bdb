// Drives Firefox through WebDriver BiDi, for the measurements that matter on a Firefox table machine.
// It offers the part of browser.mjs's driver that scale-benchmark.mjs uses: ev, errors, idle, openDM, dm, close, pid, profile.
// Headless by default; pass {show:true} for a real window, which is what to measure on the table machine. FIREFOX_PATH overrides the search.
import{spawn}from'node:child_process';import fs from'node:fs';import os from'node:os';import path from'node:path';import{pathToFileURL}from'node:url';
import{sleep}from'./browser.mjs';
function findFirefox(){
 const c=[process.env.FIREFOX_PATH,'C:/Program Files/Mozilla Firefox/firefox.exe','C:/Program Files (x86)/Mozilla Firefox/firefox.exe','/Applications/Firefox.app/Contents/MacOS/firefox','/usr/bin/firefox','/usr/lib/firefox/firefox','/snap/bin/firefox'];
 const b=c.find(f=>f&&fs.existsSync(f));if(!b)throw Error('No Firefox found. Set FIREFOX_PATH.');return b;
}
export async function launchFirefox(file,{show=false,width=1920,height=1080,ready='ready'}={}){
 const prof=fs.mkdtempSync(path.join(os.tmpdir(),'bdb-ff-'));
 fs.writeFileSync(path.join(prof,'user.js'),['dom.disable_open_during_load',false,'browser.shell.checkDefaultBrowser',false,'datareporting.policy.dataSubmissionEnabled',false,'browser.aboutwelcome.enabled',false].reduce((s,v,i,a)=>i%2?s:s+`user_pref(${JSON.stringify(v)},${JSON.stringify(a[i+1])});\n`,''));
 const ch=spawn(findFirefox(),[...(show?[]:['--headless']),'--remote-debugging-port','0','--no-remote','--profile',prof,'--width',String(width),'--height',String(height),'--window-size',`${width},${height}`],{stdio:['ignore','ignore','pipe']});
 const url=await new Promise((ok,no)=>{let t='';const to=setTimeout(()=>no(Error('Firefox did not start')),30000);ch.stderr.on('data',b=>{t+=b;const m=t.match(/WebDriver BiDi listening on (ws:\/\/\S+)/);if(m){clearTimeout(to);ok(m[1])}})});
 const ws=new WebSocket(url.replace(/\/$/,'')+'/session');await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 let id=0;const w=new Map(),errors=[];
 ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&w.has(d.id)){w.get(d.id)(d);w.delete(d.id)}else if(d.method==='log.entryAdded'&&/error|warn/.test(d.params.level))errors.push(d.params.text)};
 const send=(method,params={})=>new Promise((ok,no)=>{w.set(++id,d=>d.type==='error'?no(Error(method+': '+d.error+' '+d.message)):ok(d.result));ws.send(JSON.stringify({id,method,params}))});
 await send('session.new',{capabilities:{}});await send('session.subscribe',{events:['log.entryAdded']});
 const player=(await send('browsingContext.getTree')).contexts[0].context;let dmCtx=null;
 const evIn=async(context,e)=>{const r=await send('script.evaluate',{expression:e,target:{context},awaitPromise:true,userActivation:true,resultOwnership:'none'});if(r.type==='exception')throw Error(e.slice(0,200)+' -> '+r.exceptionDetails.text);return unwrap(r.result)};
 const ev=e=>evIn(player,e);
 await send('browsingContext.navigate',{context:player,url:pathToFileURL(path.resolve(file)).href,wait:'complete'});
 for(let i=0;;i++){await sleep(400);if(await ev(ready).catch(()=>false))break;if(i>160)throw Error('Dungeon never became ready: '+errors.join('\n'))}
 const d={
  ev,dmEv:e=>{if(!dmCtx)throw Error('Call openDM first');return evIn(dmCtx,e)},get errors(){return errors},sleep,profile:prof,get pid(){return ch.pid},
  async move(x,y){await send('input.performActions',{context:player,actions:[{type:'pointer',id:'m',parameters:{pointerType:'mouse'},actions:[{type:'pointerMove',x:Math.round(x),y:Math.round(y),duration:10}]}]});await sleep(60)},
  async click(x,y){await send('input.performActions',{context:player,actions:[{type:'pointer',id:'m',parameters:{pointerType:'mouse'},actions:[{type:'pointerMove',x:Math.round(x),y:Math.round(y),duration:10},{type:'pointerDown',button:0},{type:'pointerUp',button:0}]}]});await sleep(120)},
  async rightClick(x,y){await send('input.performActions',{context:player,actions:[{type:'pointer',id:'m',parameters:{pointerType:'mouse'},actions:[{type:'pointerMove',x:Math.round(x),y:Math.round(y),duration:10},{type:'pointerDown',button:2},{type:'pointerUp',button:2}]}]});await sleep(120)},
  idle:async()=>{   // as browser.mjs: paints and full-floor shading passes over one second, once mechanisms have settled
   await ev(`new Promise(r=>{const t=performance.now();(function f(){!scene.rooms.some(r=>r.animating&&inRoom(r,()=>r.animating()))||performance.now()-t>15000?r():setTimeout(f,100)})()})`);await sleep(400);
   const[paints,shading]=JSON.parse(await ev(`new Promise(r=>{let n=0,f=0;const o=frame,od=draw;frame=(...a)=>{n++;return o(...a)};draw=(m,...a)=>{if(m===IMG._map||m?.floor)f++;return od(m,...a)};setTimeout(()=>{frame=o;draw=od;r(JSON.stringify([n,f]))},1000)})`));
   return{paints,shading};
  },
  async openDM(){   // the real Shift+D key, as a person opens it
   await send('input.performActions',{context:player,actions:[{type:'key',id:'k',actions:[{type:'keyDown',value:'\uE008'},{type:'keyDown',value:'D'},{type:'keyUp',value:'D'},{type:'keyUp',value:'\uE008'}]}]});await sleep(1200);
   dmCtx=(await send('browsingContext.getTree')).contexts.map(c=>c.context).find(c=>c!==player)||null;return!!dmCtx},
  async dm(cmd){if(!dmCtx)throw Error('Call openDM first');if(!await evIn(dmCtx,`(()=>{const b=document.querySelector('[data-c="${cmd}"]');b?.click();return!!b})()`))throw Error('No DM button '+cmd);await sleep(80)},
  async close(){try{await Promise.race([send('browser.close'),sleep(3000)])}catch{}try{ch.kill()}catch{}await sleep(1000);for(let i=0;i<5;i++){try{fs.rmSync(prof,{recursive:true,force:true});break}catch{await sleep(500)}}}
 };
 return d;
}
// BiDi returns typed values; the benchmark only needs primitives and JSON strings
function unwrap(v){if(!v)return v;if(v.type==='undefined'||v.type==='null')return null;if(v.type==='array')return v.value.map(unwrap);if(v.type==='object')return Object.fromEntries(v.value.map(([k,x])=>[typeof k==='string'?k:unwrap(k),unwrap(x)]));return v.value}
