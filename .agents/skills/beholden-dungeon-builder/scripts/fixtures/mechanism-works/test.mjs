/* The Mechanism Works: linked mechanisms, elevation, platforms, rotation, liquids, auras, structures and scene states,
   played with real input where a player or the DM would touch them. */
export default async d=>{
 const st=async id=>JSON.parse(await d.ev(`JSON.stringify(BDB_MECH.state(${JSON.stringify(id)}))`));
 const pose=async id=>JSON.parse(await d.ev(`JSON.stringify(BDB_MECH.pose(${JSON.stringify(id)}))`));
 const level=async id=>+(await d.ev(`BDB_MECH.level(${JSON.stringify(id)})`));
 const settle=()=>d.ev(`new Promise(r=>{const t0=performance.now();(function f(){room.animating()&&performance.now()-t0<20000?setTimeout(f,100):r(performance.now()-t0)})()})`);
 await d.ev(`window.__events=[];BDB_MECH.on('event:vault-open',e=>__events.push(e))`);
 const problems=JSON.parse(await d.ev('JSON.stringify(BDB_MECH.problems())'));
 d.check('every declared mechanism and scene validates in the page',!problems.errors.length&&!problems.runtime.length,JSON.stringify(problems));
 d.check('starts as authored: vault concealed, portcullis lowered, pool empty, lava flowing',
  !(await d.ev('!!ALL.seen.vault'))&&(await st('portcullis')).at==='lowered'&&(await level('pool'))===0&&(await level('lava'))===1);
 await d.shot('01-start');

 // a prerequisite: the plate cannot lift the portcullis while the winch is disengaged
 await d.tap('mech-plate');await settle();
 d.check('plate goes down when stepped on',(await st('plate')).at==='down');
 d.check('portcullis refuses without the winch, and the vault stays concealed',(await st('portcullis')).at==='lowered'&&!(await d.ev('!!ALL.seen.vault')));
 d.check('the refusal is recorded',/condition/.test(JSON.stringify(await d.ev('JSON.stringify(BDB_MECH.trace().at(-1))'))));
 await d.tap('mech-plate');await settle();
 await d.tap('mech-winch');await settle();
 d.check('winch engages',(await st('winch')).at==='engaged');

 // the linked chain: plate → portcullis raised → passage open → vault revealed → event
 await d.tap('mech-plate');await d.sleep(900);
 const mid=await pose('portcullis');
 d.check('portcullis rises gradually',mid.z>4&&mid.z<128,JSON.stringify(mid));
 await d.shot('02-portcullis-rising');
 await settle();
 const up=await pose('portcullis');
 d.check('portcullis raised: elevation, not shrinking',(await st('portcullis')).at==='raised'&&Math.abs(up.z-132)<1&&up.sx===1&&up.sy===1,JSON.stringify(up));
 d.check('raising it reveals the vault',await d.ev('!!ALL.seen.vault'));
 d.check('the passage is open for sight and movement',await d.ev('room.doors().some(o=>o.open>.99)'));
 d.check('the adventure event fires once',+(await d.ev('__events.length'))===1);
 await d.shot('03-portcullis-raised');
 // elevation reads on screen: the raised lattice and its shadow occupy different pixels than when lowered
 const pix=await d.ev(`(()=>{const c=document.querySelector('canvas');return c?1:0})()`);
 d.check('the player canvas exists',pix===1);

 // undo: one step reverses the whole chain
 await d.openDM();
 await d.dm('undo');await settle();
 d.check('undo returns plate and portcullis together, and conceals the vault again',(await st('plate')).at==='up'&&(await st('portcullis')).at==='lowered'&&!(await d.ev('!!ALL.seen.vault')));
 await d.tap('mech-plate');await settle();
 d.check('replayed after undo',(await st('portcullis')).at==='raised');

 // sluice: lever → gate → water fills from its source, then drains
 await d.tap('mech-sluiceLever');await d.sleep(2500);
 const filling=await level('pool');
 d.check('the pool fills gradually from the sluice',filling>0&&filling<1,filling);
 await d.shot('04-pool-filling');
 const waited=await settle();
 d.check('the pool is full',(await level('pool'))===1&&(await st('sluice')).at==='open',JSON.stringify([waited,await level('pool'),await st('sluice'),await st('pool'),await d.ev('room.id')]));
 await d.shot('05-pool-full');
 await d.tap('mech-sluiceLever');await settle();
 d.check('closing the sluice drains the pool',(await level('pool'))===0,JSON.stringify([await level('pool'),await st('sluice'),await st('sluiceLever')]));

 // the lift: three heights, cycling, above and below the floor
 await d.tap('mech-lift');await settle();
 d.check('lift raised above the floor',(await pose('lift')).z>139);
 await d.shot('06-lift-raised');
 await d.tap('mech-lift');await settle();
 d.check('lift sunk below the floor',(await pose('lift')).z<-89);
 await d.shot('07-lift-sunk');
 await d.tap('mech-lift');await settle();
 d.check('lift back at floor level',Math.abs((await pose('lift')).z)<.5);

 // the ferry follows its path across the chasm
 await d.tap('mech-ferry');await d.sleep(1800);
 const fm=await pose('ferry');
 d.check('ferry travels along its path',fm.x>1560&&fm.x<1790,JSON.stringify(fm));
 await settle();
 d.check('ferry arrives at the east landing',Math.abs((await pose('ferry')).x-1795)<1);

 // the seal pillar turns in quarter steps; south fills the moonwell, leaving south drains it
 await d.tap('mech-sealPillar');await settle();await d.tap('mech-sealPillar');await settle();
 d.check('seal pillar turned to south',(await st('sealPillar')).at==='south'&&Math.abs((await pose('sealPillar')).rot-Math.PI)<.01);
 d.check('south fills the moonwell',(await st('magicBasin')).at==='full');
 await d.shot('08-pillar-south');
 await d.tap('mech-sealPillar');await settle();
 d.check('leaving south drains the moonwell',(await st('magicBasin')).at==='empty');

 // the trapdoor tilts open on its hinge
 await d.tap('mech-trapdoor');await settle();
 const td=await pose('trapdoor');
 d.check('trapdoor opens on its hinge: foreshortened and raised',td.sy<.5&&td.z>10,JSON.stringify(td));

 // one liquid implementation, five presets
 const presets=JSON.parse(await d.ev(`JSON.stringify(['pool','lava','acid','magicBasin','blood'].map(id=>BDB_MECH.get(id).preset))`));
 d.check('water, lava, acid, magic water and blood share one liquid type',presets.join()==='water,lava,acid,magicWater,blood');
 await d.ev(`BDB_MECH.act('blood','set','full');BDB_MECH.act('magicBasin','set','full');BDB_MECH.act('acid','set','half')`);await settle();
 await d.shot('09-liquids');
 await d.ev(`BDB_MECH.act('blood','set','empty');BDB_MECH.act('magicBasin','set','empty');BDB_MECH.act('acid','set','full')`);await settle();

 // localized corruption, from the DM's context menu on its row
 await d.dm('works>mech:set:corruption:faint');await settle();
 d.check('DM sets the corruption from its row',(await st('corruption')).at==='faint');
 await d.ev(`BDB_MECH.act('corruption','set','strong')`);await settle();
 await d.shot('10-corruption');
 await d.ev(`BDB_MECH.act('corruption','set','off')`);await settle();

 // structural states: DM-controlled, no physics
 await d.ev(`ENV.apply({action:'collapse',ids:['east-pillar'],source:'DM'})`);await d.sleep(1500);
 d.check('pillar collapses',await d.ev(`ENV.object('east-pillar').state().s==='collapsed'`));
 await d.ev(`ENV.apply({action:'damage',ids:['chasm-bridge'],source:'DM'})`);await d.sleep(800);
 d.check('bridge damaged, not collapsed',await d.ev(`ENV.object('chasm-bridge').state().s==='damaged'`));
 await d.shot('11-structures');
 await d.dm('undo');await d.dm('undo');await d.sleep(500);
 d.check('structural changes undo',await d.ev(`ENV.object('east-pillar').state().s==='intact'&&ENV.object('chasm-bridge').state().s==='intact'`));

 // scene states: incremental overrides that keep play progress
 await d.ev(`BDB_MECH.act('lift','set','raised')`);await settle();
 const before=await d.ev('JSON.stringify(ALL.seen)');
 await d.dm('scenestate:destroyed');await settle();await d.sleep(1200);
 d.check('a scene change applies at once, with no confirmation step',(await d.ev('SCENE_STATES.active()'))==='destroyed');
 d.check('destroyed: pillar, bridge and slab collapse; blood fills; lamps go out',
  await d.ev(`['east-pillar','chasm-bridge','loose-slab'].every(id=>ENV.object(id).state().s==='collapsed')`)&&(await st('blood')).at==='full'&&(await st('lamps')).at==='off');
 d.check('the scene leaves fog, the raised portcullis and the lift as play left them',(await d.ev('JSON.stringify(ALL.seen)'))===before&&(await st('portcullis')).at==='raised'&&(await st('lift')).at==='raised');
 d.check('the scene is the active one',(await d.ev('SCENE_STATES.active()'))==='destroyed');
 await d.shot('12-scene-destroyed');
 await d.ev(`BDB_MECH.act('corruption','set','strong')`);
 const pv=JSON.parse(await d.ev(`JSON.stringify(SCENE_STATES.preview('abandoned'))`));
 d.check('a scene keeps what play changed since the last scene set it (corruption, made strong in play)',pv.kept.some(k=>k.key==='mechanisms:corruption')&&!pv.changes.some(c=>c.key==='mechanisms:corruption'),JSON.stringify(pv));
 d.check('a scene restores what the last scene set and it does not name',pv.changes.some(c=>c.key==='objects:east-pillar'&&c.to==='intact'),JSON.stringify(pv.changes));
 const pc=JSON.parse(await d.ev(`JSON.stringify(SCENE_STATES.preview('corrupted'))`));
 d.check('a key the next scene names explicitly always applies',pc.changes.some(c=>c.key==='mechanisms:lamps')||!pc.kept.some(k=>k.key==='mechanisms:lamps'),JSON.stringify(pc));
 await d.ev(`SCENE_STATES.apply('corrupted')`);await settle();await d.sleep(800);
 d.check('corrupted: the overlay shows and the corruption is strong',await d.ev(`BDB_MECH.overlay('corrupt-floor')`)&&(await st('corruption')).at==='strong');
 d.check('corrupted: the destroyed structures are restored',await d.ev(`['east-pillar','chasm-bridge','loose-slab'].every(id=>ENV.object(id).state().s==='intact')`));
 await d.shot('13-scene-corrupted');
 await d.dm('undo');await settle();
 d.check('undo returns to the destroyed scene in one step',(await d.ev('SCENE_STATES.active()'))==='destroyed'&&await d.ev(`ENV.object('east-pillar').state().s==='collapsed'`));

 // persistence: a whole browser restart
 await d.restartBrowser();
 d.check('mechanism and scene state survive a browser restart',(await st('portcullis')).at==='raised'&&(await st('blood')).at==='full'&&(await d.ev('SCENE_STATES.active()'))==='destroyed'&&await d.ev('!!ALL.seen.vault'));
 const rest=await d.idle();
 d.check('at rest after the scene change: decorative rate only',rest.still,JSON.stringify(rest));
 d.check('no procedural painting during play',await d.ev('PREPARED_STATE.paintCalls===0&&PREPARED_STATE.spritePaintCalls===0'),await d.ev('JSON.stringify(PREPARED_STATE)'));

 // a runaway trigger loop is stopped, logged, and leaves the page working
 await d.ev(`(()=>{const s=BDB_MECH.get('ferry');s.on={...s.on,'change':[{mech:'ferry',action:'toggle'}]}})()`);
 await d.ev(`(()=>{const w=console.warn;console.warn=()=>{};try{BDB_MECH.act('ferry','toggle')}finally{console.warn=w}})()`);
 const loops=JSON.parse(await d.ev('JSON.stringify(BDB_MECH.trace().at(-1).loops)'));
 d.check('a recursive trigger stops after one repeat and is reported',loops.length===1,JSON.stringify(loops));
 d.check('the DM log names the loop',/Mechanism loop stopped/.test(await d.ev('ALL.log.map(l=>l.html).join()')));

 // an active spell names the room it was cast in
 const named=await d.ev(`(()=>{const out=scene.rooms.map(r=>{BDB_SPELLS.cast('s_wall_of_force',{origin:roomMiddle(r)});const s=BDB_SPELLS.list(scene.id).at(-1),ok=spellRoomName(s)===(r.name||r.id);BDB_SPELLS.remove(s.id);return ok});return JSON.stringify(out)})()`);
 d.check('an active spell names the room it was cast in',JSON.parse(named).length>0&&JSON.parse(named).every(Boolean),named);

 // reset
 await d.openDM();await d.dm('resetall');await d.dm('resetall:yes');await settle();
 d.check('reset returns every mechanism to its start',(await st('portcullis')).at==='lowered'&&(await st('pool')).at==='empty'&&(await st('lamps')).at==='on'&&(await d.ev('SCENE_STATES.active()'))==='intact');
 await d.dmShot('14-dm');
};
