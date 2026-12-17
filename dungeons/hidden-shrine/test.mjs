/* The Hidden Shrine: fog of war, light and sight occlusion, a secret door and a concealed room.
   Phase 6: everything survives closing the browser completely; Reset Dungeon; dungeons keep separate saves.
   Phase 7.5: the Entire Map in the DM window. */
import{fileURLToPath}from'node:url';import{build}from'../../.agents/skills/beholden-dungeon-builder/scripts/build.mjs';
export default async d=>{
 const vis=(x,y)=>d.ev(`visibleAt(${x},${y})`),clear=(a,b)=>d.ev(`(sightFrame(),clearLine(${a},${b}))`);
 // Sample a fixed world-space patch at a fixed time, independent of zoom and flicker.
 const lum=(x,y,width=9)=>d.ev(`(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=()=>0;try{frame(5000)}finally{window.requestAnimationFrame=raf}const k=gl.canvas.width/W,n=Math.max(1,Math.round(${width}*k)),b=new Uint8Array(n*n*4),r=Math.floor(n/2);gl.readPixels(Math.round(${x}*k)-r,gl.canvas.height-Math.round(${y}*k)-r,n,n,gl.RGBA,gl.UNSIGNED_BYTE,b);let s=0;for(let i=0;i<b.length;i+=4)s+=b[i]+b[i+1]+b[i+2];return s/(n*n)})()`);
 const settle=()=>d.sleep(1800);
 d.check('one underground floor with fog and occlusion',await d.ev(`SCENES.length===1&&scene.cfg.level<0&&fogOn()&&occOn()`));
 d.check('fog: only the Entrance Hall is revealed at the start',await vis(400,600)&&!(await vis(1050,600))&&!(await vis(1600,640))&&!(await vis(1620,170)));
 d.check('nothing in the fog can be clicked',!(await d.ev(`allHits().some(o=>o.room.id!=='hall')`)));
 await d.shot('02-start');
 // a closed door blocks light and sight
 d.check('closed door blocks the line from the Nave brazier to the corridor',!(await clear('930,600','700,630')));
 const dark=await lum(700,630);
 await d.tap('door');await settle();
 d.check('players open the iron door',(await d.stateOf('hall')).door===true);
 d.check('open door: light from the Nave reaches the corridor',await clear('930,600','700,630')&&await lum(700,630)>dark*1.15,`${dark.toFixed(1)} -> ${(await lum(700,630)).toFixed(1)}`);
 d.check('opening the door reveals the whole Nave, corners included',await vis(900,630)&&await vis(820,340)&&await vis(820,860)&&await vis(1290,880)&&(await d.ev('ALL.seen.nave'))===true);
 d.check('the Chapel beyond a closed door stays hidden',!(await vis(1600,640)));
 await d.shot('03-door-open');
 // the DM reveals the Nave
 d.check('DM window opens',await d.openDM());
 d.check('no DM buttons for doors the players open on the map; Secret door found stays',!(await d.dmEv(`!!document.querySelector('[data-c$=">door"],[data-c$=">secret"],[data-c="door"]')`))&&!!(await d.dmEv(`document.querySelector('[data-c="nave>found"]')`)));
 d.check('underground: no day/night or weather, the sky never reaches it',!(await d.dmEv(`!!document.querySelector('[data-c^="daynight"],[data-c^="weather"]')`))&&!(await d.ev('skyOn()')));
 const t=await d.dmText();d.check('DM window: Reveal buttons for hidden chambers, Conceal for the hall',t.includes('Conceal')&&t.includes('Reveal'));
 await d.dm('nave>fog');await d.sleep(500);
 d.check('DM conceals the Nave at once, and it stays hidden with the door open',!(await vis(1050,600))&&(await d.stateOf('hall')).door);
 await d.dm('nave>fog');await d.sleep(300);
 d.check('DM reveals it again',await vis(1050,600)&&await vis(1290,880));
 await d.shot('04-nave-revealed');
 // Phase 7.5: the Entire Map, while the Chapel and the reliquary with its secret passage are still concealed
 const ov=(x,y,w,h)=>d.dmEv(`(()=>{const c=document.getElementById('ovc'),k=c.width/1920,g=c.getContext('2d').getImageData(Math.round(${x}*k),Math.round(${y}*k),Math.round(${w}*k),Math.round(${h}*k)).data;let s=0;for(let i=0;i<g.length;i+=4)s+=g[i]+g[i+1]+g[i+2];return s/(g.length/4)/3})()`);
 const ovClick=(x,y)=>d.dmEv(`(()=>{const c=document.getElementById('ovc'),b=c.getBoundingClientRect();c.dispatchEvent(new MouseEvent('click',{clientX:b.left+${x}/1920*b.width,clientY:b.top+${y}/1080*b.height,bubbles:true}));return true})()`);
 // outline pixels of a room on the Entire Map: green when revealed, orange when concealed
 const edge=(x,y,w,h)=>d.dmEv(`(()=>{const c=document.getElementById('ovc'),k=c.width/1920,g=c.getContext('2d').getImageData(Math.round(${x}*k),Math.round(${y}*k),Math.round(${w}*k),Math.max(2,Math.round(${h}*k))).data,n=[0,0];for(let i=0;i<g.length;i+=4){const[r,G,b]=[g[i],g[i+1],g[i+2]];if(G>r+40&&G>b+30)n[0]++;if(r>G+45&&r>b+60&&r>120)n[1]++}return n})()`);
 const cam=()=>d.ev('JSON.stringify([view.z,view.cx,view.cy,scale,$("stage").style.transform])');
 d.check('Entire Map button in the DM window, closed at first',await d.dmEv(`!!document.querySelector('[data-c="overview"]')&&document.getElementById('ov').hidden`));
 await d.ev(`Object.assign(view,{z:2.5,cx:420,cy:620}),viewChanged()`);await d.sleep(300);const cam0=await cam();
 await d.dm('overview');await d.sleep(800);
 d.check('opening the Entire Map leaves the player camera where it was',await cam()===cam0&&!(await d.dmEv(`document.getElementById('ov').hidden`)));
 // the same rect of the lit map itself (the WebGL canvas, under the fog)
 const lit=(x,y,w,h)=>d.ev(`(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=()=>0;try{frame(5000)}finally{window.requestAnimationFrame=raf}const k=gl.canvas.width/W,X=Math.round(${x}*k),Y=Math.round(${y}*k),w=Math.round(${w}*k),h=Math.round(${h}*k),b=new Uint8Array(w*h*4);gl.readPixels(X,gl.canvas.height-Y-h,w,h,gl.RGBA,gl.UNSIGNED_BYTE,b);let s=0;for(let i=0;i<b.length;i+=4)s+=b[i]+b[i+1]+b[i+2];return s/(b.length/4)/3})()`);
 const oHall=await ov(240,480,200,200),oNave=await ov(860,380,200,200),oChapel=await ov(1490,530,200,200),oRel=await ov(1530,90,180,180),oPass=await ov(1270,128,200,44);
 d.check('the whole floor is drawn, though the players are zoomed in on the hall',oNave>12&&oChapel>0,`hall ${oHall.toFixed(1)} nave ${oNave.toFixed(1)} chapel ${oChapel.toFixed(1)}`);
 const lChapel=await lit(1490,530,200,200),lRel=await lit(1530,90,180,180),lPass=await lit(1270,128,200,44);
 d.check('concealed rooms and the secret passage show their artwork, dimmed, not the fog',[[oChapel,lChapel],[oRel,lRel],[oPass,lPass]].every(([o,l])=>l>8&&o>l*.3)&&oChapel<lChapel*.85&&oRel<lRel*.9,`chapel ${oChapel.toFixed(1)}/${lChapel.toFixed(1)} reliquary ${oRel.toFixed(1)}/${lRel.toFixed(1)} passage ${oPass.toFixed(1)}/${lPass.toFixed(1)}`);
 // a strip along each room's bottom edge
 const e1=await edge(1450,778,280,6),eh=await edge(190,838,400,6);d.check('concealed rooms have an orange outline, revealed ones green',e1[1]>30&&e1[0]<e1[1]/4&&eh[0]>30&&eh[1]<eh[0]/4,`chapel ${e1} hall ${eh}`);
 d.check('the DM window explains the marking',(await d.dmText()).includes('Click a room to reveal or conceal it'));
 await d.dmShot('04b-entire-map');
 await ovClick(1590,630);await d.sleep(200);
 d.check('clicking the Chapel on the Entire Map reveals it on the player screen at once',(await d.ev('ALL.seen.chapel===true'))&&await vis(1600,640));
 const oChapel2=await ov(1490,530,200,200),e2=await edge(1450,778,280,6);d.check('and the Entire Map shows it revealed: brighter, green outline instead of orange',oChapel2>oChapel*1.25&&e2[0]>e1[0]*4&&e2[1]<e1[1]*.6,`${oChapel.toFixed(1)} -> ${oChapel2.toFixed(1)}, edge ${e1} -> ${e2}`);
 await d.dmShot('04c-entire-map-chapel');
 await ovClick(1590,630);await d.sleep(200);
 d.check('clicking it again conceals it',!(await d.ev('ALL.seen.chapel'))&&!(await vis(1600,640)));
 await ovClick(1000,600);await d.sleep(200);d.check('the Nave can be concealed from the map too',!(await vis(1050,600)));await ovClick(1000,600);await d.sleep(200);
 d.check('revealing and concealing from the map never moves the player camera',await cam()===cam0&&await vis(1050,600));
 const fps=await d.ev(`new Promise(r=>{let n=0;const s=performance.now(),f=()=>{n++;performance.now()-s<2000?requestAnimationFrame(f):r(n/2)};requestAnimationFrame(f)})`);
 d.check('at least 40 fps with the Entire Map open',fps>=40,fps+' fps');
 await d.dm('overview');await d.sleep(200);
 d.check('Close Entire Map hides it; the camera is still untouched',await d.dmEv(`document.getElementById('ov').hidden`)&&await cam()===cam0);
 await d.key('0');
 // the secret door: plain wall until found
 d.check('secret door is a wall: it blocks light and sight',!(await clear('1230,330','1230,200'))&&!(await vis(1230,200)));
 d.check('secret door cannot be clicked before it is found',!(await d.ev(`allHits().some(o=>o.id==='secret')`)));
 const patch=`(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=()=>0;try{frame(5000)}finally{window.requestAnimationFrame=raf}const k=gl.canvas.width/W,w=Math.round(90*k),h=Math.round(60*k),b=new Uint8Array(w*h*4);gl.readPixels(Math.round(1185*k),gl.canvas.height-Math.round(309*k),w,h,gl.RGBA,gl.UNSIGNED_BYTE,b);let s=0;for(const v of b)s=(s*31+v)>>>0;return s})()`;
 const before=await d.ev(patch);
 await d.dm('nave>found');const seam=await d.ev(patch);await d.dm('nave>found');const after=await d.ev(patch);
 d.check('an unfound secret door draws nothing over the wall',before===after&&seam!==before);
 await d.dm('nave>found');
 d.check('found: players can click the secret door',await d.ev(`allHits().some(o=>o.id==='secret')`));
 await d.ev(`Object.assign(view,{z:3,cx:1230,cy:300}),viewChanged()`);await d.sleep(300);await d.shot('05-secret-found');
 const passage=await lum(1215,225,4.5);
 await d.tap('secret');await settle();
 d.check('players open the secret door',(await d.stateOf('nave')).secret===true);
 const pl=await lum(1215,225,4.5);d.check('open secret door: sight line clear',await clear('1230,330','1230,200'));d.check('open secret door: players see into the passage',await vis(1230,200));d.check('open secret door: light passes',pl>passage*1.15,`${passage.toFixed(1)} -> ${pl.toFixed(1)}`);
 d.check('no light or sight leaks where the passage meets the Nave wall',!(await clear('1230,250','1330,250'))&&!(await clear('1230,250','1130,250'))&&!(await vis(1300,260))&&!(await vis(1700,380)));
 d.check('opening the secret door reveals the passage and the reliquary',await vis(1620,170)&&await vis(1690,260)&&await vis(1380,150));
 d.check('secret door uses removable wall layer over continuous floor (no gap patch sprite)',await d.ev(`!('gap' in IMGS.nave)&&SCENE_LAYERS.length===7`));
 const rugBefore=await lum(1050,800,12),paintBefore=await d.ev('PREPARED_STATE.paintCalls+PREPARED_STATE.spritePaintCalls');
 await d.ev('ALL.rooms.nave.rugRemoved=true;requestFrame()');await d.sleep(150);
 const rugAfter=await lum(1050,800,12),paintAfter=await d.ev('PREPARED_STATE.paintCalls+PREPARED_STATE.spritePaintCalls');
 await d.ev('delete ALL.rooms.nave.rugRemoved;requestFrame()');await d.sleep(150);
 d.check('removing a furniture object exposes intact underlying terrain with zero procedural painting',Math.abs(rugAfter-rugBefore)>3&&rugAfter>15&&paintAfter===paintBefore,`${rugBefore.toFixed(1)} -> ${rugAfter.toFixed(1)}`);
 await d.shot('06-secret-open');await d.key('0');
 await d.dm('reliquary>fog');await d.sleep(300);d.check('DM conceals the reliquary',!(await vis(1620,170)));
 await d.dm('reliquary>fog');await d.sleep(300);d.check('DM reveals it again',await vis(1620,170));
 await d.shot('07-reliquary-revealed');
 await d.ev(`Object.assign(view,{z:2.2,cx:1400,cy:300}),viewChanged()`);await d.sleep(300);await d.shot('07b-reliquary-close');await d.key('0');
 d.check('the Chapel is hidden while its door is shut',!(await vis(1600,640)));await d.tap('chapelDoor');await settle();
 d.check('players open the Chapel door, which reveals the Chapel',await vis(1600,640)&&await vis(1720,760));
 await d.shot('08-all-revealed');await d.dmShot('09-dm');
 // refresh keeps fog and doors
 await d.reload();d.check('fog, doors and the secret door survive a refresh',(await d.ev('ALL.seen.reliquary&&ALL.seen.chapel'))&&(await d.stateOf('nave')).secret&&(await d.stateOf('hall')).door);
 await d.openDM();await d.dm('resetfloor');await d.sleep(300);
 d.check('reset hides everything but the hall again and shuts the doors',await vis(400,600)&&!(await vis(1050,600))&&!(await d.stateOf('nave')).found&&!(await d.stateOf('hall')).door);

 // ---- Phase 6: close the browser completely, open it again ----
 const snap=()=>d.ev(`JSON.stringify({rooms:ALL.rooms,seen:ALL.seen,log:ALL.log.map(l=>l.html),room:room.id,floor:scene.id,view:[view.z,view.cx,view.cy].map(v=>Math.round(v*100)),grid:gridOn,torch,light:LIGHT})`);
 await d.tap('door');await settle();await d.dm('nave>found');await d.tap('secret');await settle();
 await d.dm('chapel>fog');await d.tap('chapelDoor');await d.dm('reliquary>fog');await d.dm('reliquary>fog');await settle();
 await d.dmEv(`(()=>{const i=document.getElementById('torch');i.value=.55;i.dispatchEvent(new Event('input',{bubbles:true}))})()`);
 await d.dm('grid');
 await d.wheel(1100,420,-500);await d.rightDrag(900,600,-160,90);await d.sleep(700);
 const saved=JSON.parse(await snap());
 d.check('a lived-in shrine to save: doors, secret, fog, view, grid, light, log',saved.rooms.hall.door&&saved.rooms.nave.secret&&saved.rooms.nave.door&&saved.seen.chapel&&!saved.grid&&saved.torch===.55&&saved.view[0]>100&&saved.log.length>0,JSON.stringify(saved));
 await d.shot('10-before-closing');
 await d.restartBrowser();
 const reopened=JSON.parse(await snap());
 d.check('closed and reopened: a new browser process on the same profile, nothing pressed',(await d.ev('started&&!DM'))===true);
 d.check('door states and the found and opened secret door come back',JSON.stringify(reopened.rooms)===JSON.stringify(saved.rooms));
 d.check('fog of war comes back: the same rooms revealed',JSON.stringify(reopened.seen)===JSON.stringify(saved.seen)&&await vis(1620,170)&&await vis(1600,640)&&await vis(400,600));
 d.check('light and sight still pass the open doors',await clear('1230,330','1230,200')&&await clear('930,600','700,630'));
 d.check('current floor and room come back',reopened.floor===saved.floor&&reopened.room===saved.room,reopened.room+' / '+saved.room);
 d.check('zoom and map position come back',JSON.stringify(reopened.view)===JSON.stringify(saved.view)&&(await d.ev(`$('stage').style.transform`)).includes('scale('),JSON.stringify([reopened.view,saved.view]));
 d.check('grid visibility comes back',reopened.grid===false);
 d.check('the DM\'s light level comes back',reopened.torch===.55&&JSON.stringify(reopened.light)===JSON.stringify(saved.light));
 d.check('the DM log comes back',JSON.stringify(reopened.log)===JSON.stringify(saved.log));
 await d.shot('11-after-reopening');
 // another dungeon in the same browser keeps its own save
 const cottage=build(fileURLToPath(new URL('../woodland-cottage/',import.meta.url)),d.artifactPath('woodland-cottage.html')).out;
 await d.open(cottage);
 d.check('another dungeon opens with its own state, not the shrine\'s',(await d.ev(`CFG.id==='woodland-cottage'&&S.roof===true&&gridOn&&view.z===1&&!('hall' in ALL.rooms)`))===true);
 await d.ev('S.roof=false;ALL.night=true;setGrid(false);save()');
 await d.open();
 d.check('…and changing it leaves the shrine\'s save alone',(await snap())===JSON.stringify(reopened)&&(await d.ev(`Object.keys(localStorage).filter(k=>k.startsWith('bdb:')).sort().join()`))==='bdb:hidden-shrine:v1,bdb:woodland-cottage:v1');
 // Reset Dungeon, with confirmation; room resets stay
 await d.openDM();
 d.check('each room keeps its own Reset',(await d.dmEv(`['hall','reliquary','nave','chapel'].every(r=>document.querySelector('[data-c="'+r+'>reset"]'))`))===true);
 await d.dm('resetall');
 d.check('Reset Dungeon asks first',(await d.dmText()).includes('Reset the whole dungeon')&&(await snap())===JSON.stringify(reopened));
 await d.dm('resetall:yes');await settle();
 const fresh=JSON.parse(await snap());
 d.check('Reset Dungeon restores the authored state: doors shut, secret unfound, only the hall revealed',JSON.stringify(fresh.rooms)===(await d.ev(`JSON.stringify(Object.fromEntries(CFG.rooms.map(r=>[r.id,r.state()])))`))&&JSON.stringify(fresh.seen)==='{"hall":true,"reliquary":false,"nave":false,"chapel":false}'&&await vis(400,600)&&!(await vis(1050,600)));
 d.check('…and the view, grid, light level, log and room too',fresh.view.join()==='100,96000,54000'&&fresh.grid&&fresh.torch===1&&!fresh.log.length&&fresh.room==='hall',JSON.stringify(fresh));
 await d.shot('12-reset-dungeon');
 await d.restartBrowser();
 d.check('the reset is what comes back after closing the browser',(await snap())===JSON.stringify(fresh));
 await d.open(cottage);d.check('the other dungeon\'s save was not touched by the reset',(await d.ev('S.roof===false&&ALL.night===true&&gridOn===false'))===true);
 await d.open();
};
