/* The Woodland Cottage: roof, door and hearth. */
export default async d=>{
 d.check('one room, no floors',await d.ev('SCENES.length===1&&CFG.rooms.length===1'));
 d.check('starts with the roof on, door shut, hearth lit',JSON.stringify(await d.state())==='{"roof":true,"door":false,"fire":true}');
 d.check('the hearth cannot be reached through the roof',!(await d.ev(`allHits().some(o=>o.id==='hearth')`)));
 await d.shot('02-roof-on');
 await d.ev('Object.assign(view,{z:2.4,cx:700,cy:420}),viewChanged()');await d.sleep(300);await d.shot('02b-roof-close');await d.key('0');
 await d.tap('door');await d.sleep(900);
 d.check('players open the door',(await d.state()).door===true&&await d.ev('anim.door')>.9);
 d.check('no narration on the player screen',!(await d.ev(`$('say').classList.contains('on')?'x':''`)).trim());
 await d.shot('03-door-open');
 // the roof is the DM's
 d.check('DM window opens',await d.openDM());
 await d.dm('roof');await d.sleep(1500);
 d.check('DM lifts the roof at once',(await d.state()).roof===false&&await d.ev('anim.roof')<.05);
 d.check('the hearth can be reached once the roof is lifted',await d.ev(`allHits().some(o=>o.id==='hearth')`));
 await d.shot('04-roof-lifted');
 await d.ev('Object.assign(view,{z:2.4,cx:820,cy:520}),viewChanged()');await d.sleep(300);await d.shot('04b-inside-close');await d.ev('Object.assign(view,{z:2.4,cx:300,cy:300}),viewChanged()');await d.sleep(300);await d.shot('04c-wood-close');await d.ev('Object.assign(view,{z:2.4,cx:1480,cy:560}),viewChanged()');await d.sleep(300);await d.shot('04d-garden-close');await d.key('0');
 await d.tap('hearth');await d.sleep(2500);
 d.check('players bank the hearth',(await d.state()).fire===false&&await d.ev('anim.fire')<.2);
 d.check('a banked hearth sends up no smoke',await d.ev('smoke()')===0);
 await d.shot('05-hearth-banked');
 await d.dm('fire');await d.sleep(2500);d.check('DM lights the hearth again',(await d.state()).fire===true&&await d.ev('anim.fire')>.9);
 await d.dm('door');d.check('DM closes the door',(await d.state()).door===false);
 await d.dmShot('06-dm');
 await d.reload();d.check('roof, door and hearth survive a refresh',JSON.stringify(await d.state())==='{"roof":false,"door":false,"fire":true}'&&await d.ev('anim.roof')===0);
 await d.openDM();await d.dm('roof');d.check('DM puts the roof back',(await d.state()).roof===true);
 d.check('DM window has no floor or room buttons',!(await d.dmEv(`!!document.querySelector('[data-c^="floor:"],[data-c^="room:"]')`)));
};
