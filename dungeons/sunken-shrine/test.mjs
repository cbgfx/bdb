/* The Sunken Shrine: floors, chambers, and mechanisms that reach across them. */
export default async d=>{
 const floor=()=>d.ev('scene.id'),fade=()=>d.sleep(300);
 d.check('two floors, the ground floor holds two chambers',await d.ev(`SCENES.length===2&&SCENES[0].rooms.length===2&&SCENES[1].cfg.level<0`));
 d.check('both ground-floor chambers are painted and lit on one map',await d.ev(`scene.rooms.map(r=>r.id).join()==='ante,sanctum'`));
 await d.shot('02-ground');
 // same floor: the lever in one chamber raises the gate drawn by the other
 await d.tap('lever');await d.sleep(1800);
 d.check('lever: Antechamber state changes',(await d.stateOf('ante')).lever===true);
 d.check('lever: the Sanctum gate rises',await d.ev(`inRoom('sanctum',()=>anim.gate)>.9`));
 d.check('the Sanctum keeps its own state',JSON.stringify(await d.stateOf('sanctum'))==='{"chest":false}');
 await d.shot('03-gate-open');
 d.check('chest hidden while the pool is full',!(await d.ev(`allHits().some(o=>o.id==='chest')`)));
 // another floor
 await d.tap('down');d.check('the stair leads to the underground floor at once',await floor()==='under');
 d.check('underground floor is darker by default',await d.ev('torch')<1);
 await d.shot('04-cistern');
 for(let i=0;i<3;i++)await d.tap('valve');await d.sleep(2600);
 d.check('valve turned three times',(await d.stateOf('cistern')).valve===3);
 d.check('the cistern channel fills',await d.ev(`inRoom('cistern',()=>anim.level)>.6`));
 d.check('the valve is logged for the DM only',await d.ev(`ALL.log[0].html.includes('valve fully open')`)&&!(await d.playerText()).includes('valve fully open'));
 await d.shot('05-cistern-filled');
 await d.tap('up');await fade();d.check('the stair leads back up',await floor()==='ground');
 await d.sleep(4500);d.check('the Sanctum pool drained while the players were below',await d.ev(`inRoom('sanctum',()=>anim.pool)<.05`));
 await d.shot('06-pool-drained');
 await d.tap('chest');await d.sleep(900);d.check('the chest opens',(await d.stateOf('sanctum')).chest===true);
 const openIdle=await d.idle();d.check('drained pool and open chest run at the decorative rate',openIdle.still,JSON.stringify(openIdle));
 await d.shot('07-chest-open');
 // refresh keeps every chamber
 await d.reload();d.check('every chamber survives a refresh',(await d.stateOf('ante')).lever&&(await d.stateOf('cistern')).valve===3&&(await d.stateOf('sanctum')).chest);
 // DM: floor and room buttons, each chamber's own controls, all acting at once
 d.check('DM window opens',await d.openDM());
 const t=await d.dmText();d.check('DM window shows both chambers of this floor',t.includes('Antechamber')&&t.includes('Sanctum')&&t.includes('Light on Temple'));
 d.check('floor buttons present, no room buttons for chambers that share a map',await d.dmEv(`!!document.querySelector('[data-c="floor:1"]')&&!document.querySelector('[data-c^="focus:"]')`));
 await d.dm('ante>lever');d.check('a chamber button reaches its own chamber at once',(await d.stateOf('ante')).lever===false&&(await d.stateOf('sanctum')).chest===true);
 await d.dmShot('09-dm-ground');
 await d.dm('floor:1');d.check('floor button moves the players downstairs at once',await floor()==='under');
 d.check('DM window now shows the Cistern controls',(await d.dmText()).includes('of 3 turns'));
 await d.dm('close');d.check('closing the valve refills the pool above',!(await d.ev('drained()')));
 await d.dmShot('10-dm-under');
 await d.dm('sanctum>chest').catch(()=>0);   // not shown on this floor: buttons belong to the floor in view
 d.check('DM shows only this floor\'s chambers',!(await d.dmText()).includes('Open the chest')&&!(await d.dmText()).includes('Close the chest'));
 await d.dm('floor:0');await fade();
 // reset this floor leaves the other floor alone
 await d.dm('turn').catch(()=>0);
 await d.ev(`inRoom('cistern',()=>{S.valve=2;save()})`);await d.dm('resetfloor');
 d.check('reset this floor resets both chambers and leaves the Cistern',!(await d.stateOf('ante')).lever&&!(await d.stateOf('sanctum')).chest&&(await d.stateOf('cistern')).valve===2);
 await d.ev(`inRoom('cistern',()=>{S.valve=0;save()})`);
};
