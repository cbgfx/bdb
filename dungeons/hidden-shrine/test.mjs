/* The Hidden Shrine: fog of war, light and sight occlusion, a secret door and a concealed room. */
export default async d=>{
 const vis=(x,y)=>d.ev(`visibleAt(${x},${y})`),clear=(a,b)=>d.ev(`(sightFrame(),clearLine(${a},${b}))`);
 // light in a 9x9 patch of the lit frame, at a fixed time so flicker is the same each time
 const lum=(x,y)=>d.ev(`(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=()=>0;try{frame(5000)}finally{window.requestAnimationFrame=raf}const k=gl.canvas.width/W,b=new Uint8Array(9*9*4);gl.readPixels(Math.round(${x}*k)-4,gl.canvas.height-Math.round(${y}*k)-4,9,9,gl.RGBA,gl.UNSIGNED_BYTE,b);let s=0;for(let i=0;i<b.length;i+=4)s+=b[i]+b[i+1]+b[i+2];return s/81})()`);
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
 d.check('underground: no day/night switch, the sky never reaches it',!(await d.dmText()).includes('Make it')&&!(await d.ev('skyOn()')));
 const t=await d.dmText();d.check('DM window: Reveal buttons for hidden chambers, Conceal for the hall',t.includes('Conceal')&&t.includes('Reveal'));
 await d.dm('nave>fog');await d.sleep(500);
 d.check('DM conceals the Nave at once, and it stays hidden with the door open',!(await vis(1050,600))&&(await d.stateOf('hall')).door);
 await d.dm('nave>fog');await d.sleep(300);
 d.check('DM reveals it again',await vis(1050,600)&&await vis(1290,880));
 await d.shot('04-nave-revealed');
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
 const passage=await lum(1215,225);
 await d.tap('secret');await settle();
 d.check('players open the secret door',(await d.stateOf('nave')).secret===true);
 const pl=await lum(1215,225);d.check('open secret door: sight line clear',await clear('1230,330','1230,200'));d.check('open secret door: players see into the passage',await vis(1230,200));d.check('open secret door: light passes',pl>passage*1.15,`${passage.toFixed(1)} -> ${pl.toFixed(1)}`);
 d.check('no light or sight leaks where the passage meets the Nave wall',!(await clear('1230,250','1330,250'))&&!(await clear('1230,250','1130,250'))&&!(await vis(1300,260))&&!(await vis(1700,380)));
 d.check('opening the secret door reveals the passage and the reliquary',await vis(1620,170)&&await vis(1690,260)&&await vis(1380,150));
 await d.shot('06-secret-open');await d.key('0');
 await d.dm('reliquary>fog');await d.sleep(300);d.check('DM conceals the reliquary',!(await vis(1620,170)));
 await d.dm('reliquary>fog');await d.sleep(300);d.check('DM reveals it again',await vis(1620,170));
 await d.shot('07-reliquary-revealed');
 await d.ev(`Object.assign(view,{z:2.2,cx:1400,cy:300}),viewChanged()`);await d.sleep(300);await d.shot('07b-reliquary-close');await d.key('0');
 d.check('the Chapel is hidden while its door is shut',!(await vis(1600,640)));await d.dm('nave>door');await settle();
 d.check('opening the Chapel door from the DM window reveals the Chapel',await vis(1600,640)&&await vis(1720,760));
 await d.shot('08-all-revealed');await d.dmShot('09-dm');
 // refresh keeps fog and doors
 await d.reload();d.check('fog, doors and the secret door survive a refresh',(await d.ev('ALL.seen.reliquary&&ALL.seen.chapel'))&&(await d.stateOf('nave')).secret&&(await d.stateOf('hall')).door);
 await d.openDM();await d.dm('resetfloor');await d.sleep(300);
 d.check('reset hides everything but the hall again and shuts the doors',await vis(400,600)&&!(await vis(1050,600))&&!(await d.stateOf('nave')).found&&!(await d.stateOf('hall')).door);
};
