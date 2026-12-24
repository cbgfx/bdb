// Plays a built page in real Firefox with the mouse, as the DM does at the table. Nothing here dispatches DOM events or calls game functions:
// ev() only reads. Two event orders are played: WebDriver's (contextmenu on the press, as Firefox on Linux) and, with --native on Windows,
// posted Windows mouse messages (contextmenu after the release) in visible Firefox windows.
// Firefox refuses fullscreen to WebDriver input, so only --native plays that part. --show: WebDriver input in visible windows.
//   node interaction-regression.mjs [page.html|adventure.bdb] [--show|--native]      a package is played in a fresh runtime; without a page: builds scripts/fixtures/interaction
// The page needs a revealed room on its first floor with one of room.assemblies, and a DM object with actions.
import path from'node:path';import fs from'node:fs';import{fileURLToPath}from'node:url';
import{launchFirefox,hasFirefox}from'./firefox.mjs';import{build}from'./build.mjs';import{buildRuntime}from'./runtime.mjs';import{testArtifacts}from'./test-artifacts.mjs';
if(!hasFirefox()){console.log('NOT RUN: Firefox is not installed, so real pointer input is untested');process.exit(0)}
const native=process.argv.includes('--native'),show=native||process.argv.includes('--show'),shots=testArtifacts('interaction'+(native?'-native':''));
const page=process.argv.slice(2).find(a=>!a.startsWith('--'))||build(fileURLToPath(new URL('./fixtures/interaction',import.meta.url)),path.join(shots,'dungeon.html')).out;
let bad=0,n=0;const check=async(name,ok,info='')=>{n++;if(!ok)bad++;const log=ok?null:await d.ev('typeof __log==="object"?performance.now()+" now; "+__log.join("  "):null').catch(()=>null);console.log((ok?'PASS  ':'FAIL  ')+name+(ok?'':'   '+(typeof info==='string'?info:JSON.stringify(info)))+(log?'\n      last events: '+log:''))};
const pkg=page.endsWith('.bdb')&&page,file=pkg?path.join(shots,'runtime.html'):page;if(pkg)buildRuntime(file);
const launch=o=>launchFirefox(pkg?file+'?test':file,{show,...(pkg&&{pkg}),...o});
let d=await launch();
const J=async(e,where)=>JSON.parse(await(where==='dm'?d.dmEv:d.ev)(`JSON.stringify(${e})`));
const at=(x,y)=>J(`(()=>{const b=$('hit').getBoundingClientRect();return[b.left+${x}/FW*b.width,b.top+${y}/FH*b.height]})()`);
const over=async(x,y)=>{const b=await J(`(()=>{const b=document.getElementById('ovc').getBoundingClientRect();return[b.left,b.top,b.width,b.height]})()`,'dm'),[w,h]=await J('[FW,FH]');return[b[0]+x/w*b[2],b[1]+y/h*b[3]]};
const menu=where=>J(`(()=>{const m=document.getElementById('dm-ctx-menu');if(!m||m.hidden||getComputedStyle(m).opacity==='0')return null;const b=m.getBoundingClientRect();return b.height>10&&m.contains(document.elementFromPoint(b.left+b.width/2,b.top+8))?m.querySelector('.bdb-ctx-title').textContent:null})()`,where);
const settle=async f=>{let v;for(let i=0;i<20;i++){v=await f();if(v)return v;await d.sleep(120)}return v};   // a loaded machine answers late
const item=async(label,where)=>{const p=await settle(()=>J(`(()=>{const e=[...document.querySelectorAll('#dm-ctx-menu .bdb-ctx-item')].find(e=>e.textContent.trim().startsWith(${JSON.stringify(label)}));if(!e)return null;const b=e.getBoundingClientRect();return[b.left+b.width/2,b.top+b.height/2]})()`,where));if(!p)throw Error('No menu item '+label);await d.click(...p,where);await d.sleep(200)};
const right=async o=>{await d.rightClick(...await at(o.x,o.y));return settle(menu)};
const dismiss=async where=>{await d.key('\uE00C',where);return await menu(where)===null};
const FS=`!!(typeof SCREEN==='object'?SCREEN:document).fullscreenElement`;   // in the runtime the outer page is what goes fullscreen
try{
 if(native)await d.nativeMouse();
 // read-only: which objects to play with
 const{hearth,other}=await J(`(()=>{const r=scene.rooms.find(r=>r.assemblies?.length&&revealed(r)),a=r.assemblies[0],ids=r.assemblies.map(a=>a.id);const o=inRoom(r,()=>(typeof r.dmObjects==='function'?r.dmObjects():r.dmObjects).find(o=>!ids.includes(o.id)&&o.actions?.some(a=>!a.disabled)));return{hearth:{room:r.id,id:a.id,name:a.name,x:a.x,y:a.y,key:a.stateKey},other:{name:o.name,x:o.x,y:o.y}}})()`);
 const lit=()=>J(`!!ALL.rooms[${JSON.stringify(hearth.room)}][${JSON.stringify(hearth.key)}]`);
 const becomes=v=>settle(async()=>await lit()===v);   // the click has reached the game
 const calm=()=>settle(()=>J('!scene.rooms.some(r=>r.animating&&inRoom(r,()=>r.animating()))')).then(()=>d.sleep(1200));
 const glow=async()=>{const[x,y]=await at(hearth.x-60,hearth.y+70),[x1,y1]=await at(hearth.x+60,hearth.y+130);await d.move(5,5);return d.brightness([x,y,x1-x,y1-y])};
 const record=()=>d.ev(`window.__log=[];for(const t of['pointerdown','pointerup','mousedown','mouseup','contextmenu','click','pointercancel','wheel','keydown','resize','blur','focus'])addEventListener(t,e=>{__log.push(Math.round(performance.now())+' '+t+(e.button??'')+'/'+(e.buttons??'')+(e.clientX==null?'':'@'+Math.round(e.clientX)+','+Math.round(e.clientY)+'#'+(e.target.id||e.target.className)));if(__log.length>22)__log.shift()},true);0`);
 await record();
 const guard=n=>d.ev(`window.__native=${n};addEventListener('contextmenu',e=>setTimeout(()=>{if(!e.defaultPrevented)__native++}),true);0`);await guard(0);
 // a covered or minimised window may get no frames: nothing seen in it would mean anything
 const frames=()=>d.ev('new Promise(r=>{let n=0;const f=()=>{if(++n===5)r(true);else requestAnimationFrame(f)};requestAnimationFrame(f);setTimeout(()=>r(false),2500)})');
 if(!await frames()&&!await frames()){console.log('INVALID RUN: Firefox is not painting this window (covered or minimised?). Run again with it in view.');await d.close();process.exit(2)}
 await d.sleep(800);

 // the assembly, by left click, with no DM window
 await check('the hearth starts lit',await lit());
 const on=await glow();await d.shot(path.join(shots,'01-lit.png'));
 await d.click(...await at(hearth.x,hearth.y));await check('a click puts the hearth out',await becomes(false));
 await d.sleep(1500);await calm();const off=await glow();await d.shot(path.join(shots,'02-out.png'));
 await check('the room on screen grows darker with it',off<on*.9,[on,off]);
 await d.click(...await at(hearth.x,hearth.y));await becomes(true);await d.sleep(1500);await calm();const again=await glow();
 await check('a click lights it again, and its light returns',await lit()&&again>off*1.1,[on,off,again]);
 await check('flames or embers are in the air over it',await J(`parts.some(p=>Math.hypot(p.x-${hearth.x},p.y-${hearth.y})<90)`));

 // Direct DM map interaction is always enabled on the main map (no player-safe / DM Map Mode toggle).
 await check('right-click opens the object menu directly on the main map',await right(other)===other.name,await menu());
 await d.sleep(500);await check('the menu stays open after the release',await menu()===other.name);
 await d.shot(path.join(shots,'03-menu.png'));await check('Escape closes it',await dismiss());
 await right(hearth);await item('Extinguish');await check('a menu action works: Extinguish',await becomes(false));
 await right(hearth);await item('Light');await check('a menu action works: Light',await becomes(true));

 // zoom, pan
 await d.wheel(...await at(other.x,other.y),-480);const z=await J('view.z');await check('the wheel zooms',z>1.3,String(z));
 await check('zoomed: the right object',await right(other)===other.name);await dismiss();
 const c0=await J('[view.cx,view.cy]'),p=await at(other.x,other.y);await d.drag(p[0],p[1],p[0]-160,p[1]-90);const c1=await J('[view.cx,view.cy]');
 await check('a left-drag that starts on an object pans',Math.hypot(c1[0]-c0[0],c1[1]-c0[1])>40,[c0,c1]);await check('and opens no menu',await menu()===null);
 {const e=await at(other.x,other.y);await d.drag(e[0],e[1],e[0]+60,e[1]+30,2);await check('a right-drag never pans',(await J('[view.cx,view.cy]')).join()===c1.join());await check('and still opens the menu',await settle(menu)!==null);await dismiss()}
 await d.move(400,400);const c2=await J('[view.cx,view.cy]');await check('the pan ends with the release',c2.join()===c1.join());
 await check('panned: the right object',await right(other)===other.name);
 const q=await at(other.x,other.y);await d.drag(q[0]-200,q[1]-150,q[0]-100,q[1]-100);await check('a pan closes an open menu',await menu()===null);

 // fullscreen
 if(native){
  await d.key('0');await d.move(300,300);await d.clickOn('#bFull');await d.sleep(1500);
  await check('fullscreen is on',await J(FS));
  await check('fullscreen: the right object, and a visible menu',await right(other)===other.name);await d.shot(path.join(shots,'04-fullscreen.png'));await d.click(...await at(other.x-160,other.y+20));await check('a click elsewhere closes it',await menu()===null);
  const f0=await lit();await d.click(...await at(hearth.x,hearth.y));await check('fullscreen: the hearth answers',await becomes(!f0));await d.click(...await at(hearth.x,hearth.y));
  if(pkg){await d.sleep(300);const seen=await J('__native');await d.top('BDB_RTE.leave()');await d.sleep(500);await d.enter();for(let i=0;i<100&&!await d.ev('ready').catch(()=>false);i++)await d.sleep(100);await d.sleep(800);await guard(seen);await record();await check('opening an adventure again keeps the screen full',await J(FS))}
  await d.move(320,320);await d.clickOn('#bFull');await d.sleep(1500);await check('fullscreen is off again',!await J(FS));
 }else{await d.key('0');console.log('INFO  fullscreen not played: needs --native')}

 // two windows
 await check('Shift+D opens the DM window',await d.openDM());
 const spells=await J(`[...document.querySelectorAll('#dm-spell-list [data-spell-pick]')].map(e=>{const[n,l]=[...e.children].map(c=>c.textContent);return[l==='Cantrip'?0:+l.slice(3),n,e.getAttribute('aria-selected')==='true']})`,'dm');
 await check('Spells are listed by level, then by name, and the first is chosen',spells.length>20&&spells[0][2]&&spells.every((s,i)=>!i||s[0]>spells[i-1][0]||s[0]===spells[i-1][0]&&s[1].localeCompare(spells[i-1][1])>0));
 await check('no DM map / player-safe toggle button in DM window',!await J(`!!document.querySelector('[data-c="dmmapmode"],[data-c="playersafe"]')`,'dm'));
 await check('right-click on the map straight after using the DM window',await right(other)===other.name);await dismiss();
 await d.dmMap();await d.sleep(300);
 await d.rightClick(...await over(other.x,other.y),'dm');await check('overview: the right object',await settle(()=>menu('dm'))===other.name,await menu('dm'));
 await d.shot(path.join(shots,'05-overview.png'),'dm');await dismiss('dm');
 const l0=await lit();await d.rightClick(...await over(hearth.x,hearth.y),'dm');await item(l0?'Extinguish':'Light','dm');await check('overview: a hearth action reaches the player map',await becomes(!l0));
 await right(hearth);await item(l0?'Light':'Extinguish');await check('and back again from the player map',await becomes(l0));
 await d.closeDM();await check('closing the DM window keeps right-click menus on the map working',await right(other)===other.name);await dismiss();
 await check("the browser's own menu never opened",await J('__native')===0);

 // reopen: refresh, then a new browser on the same profile
 const l1=await lit();await d.click(...await at(hearth.x,hearth.y));await becomes(!l1);const saved=await lit();await d.sleep(400);
 await d.reload();await check('refresh: the hearth is as it was',await lit()===saved);await check('refresh: right-click works',await right(other)===other.name);await dismiss();
 const profile=d.profile,errors=d.errors.slice();await d.close({keepProfile:true});d=await launch({profile});if(native)await d.nativeMouse();
 await check('reopened session: the hearth is as it was',await lit()===saved);
 await check('reopened session: right-click works',await right(other)===other.name);await dismiss();
 await d.click(...await at(hearth.x,hearth.y));await check('reopened session: the hearth answers',await becomes(!saved));
 if(pkg){   // save files and dropped files, in the runtime
  await d.openDM();await d.sleep(600);await d.clickOn('#tab-session','dm');await d.clickOn('[data-c="exportsave"]','dm');
  const file=await settle(async()=>d.downloads().find(f=>f.endsWith('.bdb-save.json')));await check('Export save downloads a file',!!file&&JSON.parse(fs.readFileSync(file,'utf8')).format==='bdb-save',d.downloads());
  const kept=await lit();await d.click(...await at(hearth.x,hearth.y));await becomes(!kept);
  await d.clickOn('[data-c="importsave"]','dm');await d.setFile('#bdb-save-input',file,'dm');await d.clickOn('[data-c="importsave:yes"]','dm');await d.sleep(500);await d.enter();
  for(let i=0;i<100&&!await d.ev('ready').catch(()=>false);i++)await d.sleep(100);await check('Import save brings that progress back',await lit()===kept);
  // Firefox offers tests no way to drag a file from the desktop, so the drop event is made by script; everything after it is the real path
  const drop=(name,b64)=>d.ev(`(()=>{const s=atob(${JSON.stringify(b64)}),u=Uint8Array.from(s,c=>c.charCodeAt(0)),t=new DataTransfer();t.items.add(new File([u],${JSON.stringify(name)}));for(const type of['dragover','drop'])$('hit').dispatchEvent(new DragEvent(type,{bubbles:true,cancelable:true,dataTransfer:t}));return 0})()`);
  await drop('notes.bdb',btoa('not a package'));await d.sleep(500);await check('a wrong file dropped during play is explained, and play goes on',await d.ev('ready')&&/not a \.bdb/.test(await d.top(`document.querySelector('#toast').textContent`)));
  await drop('again.bdb',fs.readFileSync(pkg).toString('base64'));await d.sleep(1500);await d.enter();for(let i=0;i<100&&!await d.ev('ready').catch(()=>false);i++)await d.sleep(100);await check('a dropped package opens with its progress',await d.ev('ready')&&await lit()===kept);
  await d.enter();await check('adventure code cannot reach a network',await d.ev(`fetch('https://example.invalid/').then(()=>false,()=>true)`));d.errors.splice(0,1e9,...d.errors.filter(e=>!/Content-Security-Policy|example\.invalid/i.test(e)));
 }
 await check('no errors or warnings',!errors.length&&!d.errors.length,[...errors,...d.errors].join('\n'));
}catch(e){bad++;console.log('CRASH '+(e.stack||e)+'\n      last events: '+await d.ev('performance.now()+" now; "+__log.join("  ")').catch(()=>''))}
finally{await d.close()}
console.log(bad?`\n${bad} FAILED`:`\nALL PASS (${n})`);console.log('Screenshots in '+shots);process.exit(bad?1:0);
