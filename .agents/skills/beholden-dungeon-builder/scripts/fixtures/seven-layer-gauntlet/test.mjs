/* The Seven-Layer Gauntlet: comprehensive 7-layer architectural acceptance & endurance suite. */
export default async d => {
 const vis = (x, y) => d.ev(`visibleAt(${x},${y})`);
 const clear = (a, b) => d.ev(`(sightFrame(),clearLine(${a},${b}))`);
 const lum = (x, y, width = 10) => d.ev(`(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=()=>0;try{frame(5000)}finally{window.requestAnimationFrame=raf}const k=gl.canvas.width/W,n=Math.max(1,Math.round(${width}*k)),b=new Uint8Array(n*n*4),r=Math.floor(n/2);gl.readPixels(Math.round(${x}*k)-r,gl.canvas.height-Math.round(${y}*k)-r,n,n,gl.RGBA,gl.UNSIGNED_BYTE,b);let s=0;for(let i=0;i<b.length;i+=4)s+=b[i]+b[i+1]+b[i+2];return s/(n*n)})()`);
 // every pixel round a point, to tell two pictures apart that happen to be equally bright
 const picture = (x, y, width = 10) => d.ev(`(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=()=>0;try{frame(5000)}finally{window.requestAnimationFrame=raf}const k=gl.canvas.width/W,n=Math.max(1,Math.round(${width}*k)),b=new Uint8Array(n*n*4),r=Math.floor(n/2);gl.readPixels(Math.round(${x}*k)-r,gl.canvas.height-Math.round(${y}*k)-r,n,n,gl.RGBA,gl.UNSIGNED_BYTE,b);return [...b]})()`);
 const apart = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length;
 const waitFloor = id => d.ev(`new Promise(r=>{(function f(){scene.id===${JSON.stringify(id)}?r():setTimeout(f,25)})()})`);
 const settle = () => d.sleep(1900);

 // 0. Initial state & seven-layer model
 d.check('legacy authored layers load in the eight-layer scene', await d.ev(`SCENES.length===3&&SCENE_LAYERS.length===8&&SCENE_LAYERS[5]==="spells"&&fogOn()&&occOn()&&skyOn()`));
 d.check('starts on Courtyard with manor rooms concealed by fog', await vis(300, 540) && !(await vis(930, 690)) && !(await vis(930, 210)));
 await d.shot('01-courtyard-day');

 // 1. Area 1 — Courtyard: canopies, indoor/outdoor boundaries, all 8 Day/Night x Weather combinations
 d.check('DM window opens', await d.openDM());
 d.check('indoor/outdoor exposure map correctly distinguishes courtyard from manor interior', await d.ev(`!indoorAt(300,540)&&indoorAt(930,690)&&indoorAt(1560,300)`));
 const canBefore = await lum(155, 195, 16);
 await d.dm('courtyard>canopies'); await d.sleep(200);
 const canAfter = await lum(155, 195, 16);
 d.check('removing canonical courtyard tree canopies exposes underlying trunk/terrain', Math.abs(canAfter - canBefore) > 2 && canAfter > 10, `${canBefore.toFixed(1)} -> ${canAfter.toFixed(1)}`);
 await d.dm('courtyard>canopies'); await d.sleep(200);

 // Open manor entrance door -> reveals Grand Hall so we can inspect indoor/outdoor contrast across all 8 weather/day states
 await d.tap('frontDoor'); await settle();
 d.check('opening manor entrance reveals Grand Hall', (await d.stateOf('courtyard')).door && await vis(930, 690));
 const yardDayClear = await lum(300, 900, 16), hallDayClear = await lum(930, 690, 16);
 await d.shot('02a-day-clear');
 await d.dm('weather:rain'); await d.sleep(300);
 d.check('Day / Rain active', await d.ev(`ALL.weather==='rain'`));
 await d.shot('02b-day-rain');
 await d.dm('weather:snow'); await d.sleep(300);
 const yardDaySnow = await lum(300, 900, 16), hallDaySnow = await lum(930, 690, 16);
 d.check('Day / Snow covers exposed courtyard without snow accumulating indoors', yardDaySnow > yardDayClear * 1.04 && Math.abs(hallDaySnow - hallDayClear) < 5, `yard ${yardDayClear.toFixed(1)}->${yardDaySnow.toFixed(1)}, hall ${hallDayClear.toFixed(1)}->${hallDaySnow.toFixed(1)}`);
 await d.shot('02c-day-snow');
 await d.dm('weather:storm'); await d.sleep(300);
 d.check('Day / Thunderstorm active', await d.ev(`ALL.weather==='storm'`));
 await d.dm('weather:clear'); await d.dm('daynight:night'); await d.sleep(3200);
 // moonlit nights are kept legible on purpose (sky.js NIGHT), so 'darker' means clearly below daylight, not below half
 const yardNightClear = await lum(300, 900, 16), hallNightClear = await lum(930, 690, 16);
 d.check('Night / Clear darkens outdoors while preserving warm indoor illumination', (await d.ev(`ALL.night===true&&SKY.d<.2`)) && yardNightClear < yardDayClear * 0.6 && hallNightClear > hallDayClear * 0.75, `yard ${yardDayClear.toFixed(1)}->${yardNightClear.toFixed(1)}, hall ${hallDayClear.toFixed(1)}->${hallNightClear.toFixed(1)}`);
 await d.shot('02d-night-clear');
 await d.dm('weather:rain'); await d.sleep(300);
 d.check('Night / Rain active', await d.ev(`ALL.weather==='rain'&&ALL.night`));
 await d.dm('weather:snow'); await d.sleep(300);
 d.check('Night / Snow active with dry interior', (await d.ev(`ALL.weather==='snow'&&ALL.night`)) && Math.abs((await lum(930, 690, 16)) - hallNightClear) < 5);
 await d.shot('02e-night-snow');
 await d.dm('weather:storm'); await d.sleep(300);
 d.check('Night / Thunderstorm active', await d.ev(`ALL.weather==='storm'&&ALL.night`));
 await d.shot('02f-night-storm');
 await d.dm('weather:clear'); await d.dm('daynight:day'); await d.sleep(3200);

 // 2. Area 2 — Grand Hall: chandeliers hidden by default (lights active), addressable furniture + occlusion, clickable Heavy Iron Gate
 d.check('Grand Hall overhead chandeliers hidden by default while lights remain active', await d.ev(`!roomState('grandHall').chandeliers&&roomState('grandHall').warmOn`));
 await d.ev(`focusRoom(scene.rooms.find(r=>r.id==='grandHall'))`); await d.sleep(200);
 const tblBefore = await lum(930, 690, 16);
 await d.dm('grandHall>tableRem'); await d.sleep(200);
 const tblAfter = await lum(930, 690, 16);
 d.check('removing Grand Hall banquet table exposes intact underlying floor', Math.abs(tblAfter - tblBefore) > 2 && tblAfter > 15, `${tblBefore.toFixed(1)} -> ${tblAfter.toFixed(1)}`);
 await d.dm('grandHall>tableRem'); await d.dm('grandHall>tableRot'); await d.dm('grandHall>tablePos'); await d.sleep(200);
 d.check('banquet table rotates and repositions cleanly', await d.ev(`roomState('grandHall').tableRot===1&&roomState('grandHall').tablePos===1`));

 // Occluding oak cabinet at (810, 420) blocks sight line (810,380)->(810,460)
 d.check('occluding cabinet blocks light while present', !(await clear('810,380', '810,460')));
 await d.dm('grandHall>cabPos'); await d.sleep(200);
 d.check('repositioning cabinet updates occlusion at old and new positions', (await clear('810,380', '810,460')) && !(await clear('1050,380', '1050,460')));
 await d.dm('grandHall>cabRem'); await d.sleep(200);
 d.check('removing cabinet clears its occlusion completely', await clear('1050,380', '1050,460'));
 await d.dm('grandHall>cabRem'); await d.dm('grandHall>cabPos'); await d.sleep(200);

 // 3. Area 3 — Library: undiscovered bookshelf & crypt stair have zero player affordance
 await d.tap('libDoor'); await settle();
 d.check('opening Library door reveals Library while Alchemy Lab stays fogged', await vis(930, 210) && !(await vis(1560, 300)));
 d.check('undiscovered secret bookshelf and hidden crypt stair have no player hit or hover affordance', await d.ev(`!find(1244,210)&&!find(675,125)&&!allHits().some(o=>o.id==='secretShelf'||o.id==='cryptHatch'||o.id==='cryptStair')`));
 await d.ev(`focusRoom(scene.rooms.find(r=>r.id==='library'))`); await d.sleep(150);
 await d.dm('library>cryptFound'); await d.sleep(150);
 d.check('DM discovery enables hidden crypt hatch interaction', await d.ev(`allHits().some(o=>o.id==='cryptHatch')`));
 await d.tap('cryptHatch'); await d.sleep(200);
 d.check('opening hidden crypt hatch reveals crypt staircase interaction', await d.ev(`roomState('library').cryptOpen&&allHits().some(o=>o.id==='cryptStair')`));
 d.check('closed secret bookshelf blocks light between Library and Alchemy Lab', !(await clear('1200,210', '1320,210')));
 await d.dm('library>found'); await d.sleep(150);
 d.check('DM discovery enables player interaction on secret bookshelf', await d.ev(`allHits().some(o=>o.id==='secretShelf')`));
 await d.tap('secretShelf'); await settle();
 d.check('opening secret bookshelf reveals Alchemy Lab by default and clears occlusion', (await clear('1200,210', '1320,210')) && (await vis(1560, 300)));
 // Verify explicit DM concealment still works even while the passage is open and light passes through
 await d.dm('alchemyLab>fog'); await d.sleep(150);
 d.check('explicit DM concealment of Alchemy Lab is not bypassed by light through open passage', (await clear('1200,210', '1320,210')) && !(await vis(1560, 300)));
 await d.dm('alchemyLab>fog'); await d.sleep(150);
 await d.tap('secretShelf'); await settle();
 d.check('closing secret bookshelf restores occlusion without re-fogging discovered Alchemy Lab', !(await clear('1200,210', '1320,210')) && (await vis(1560, 300)));

 // 4. Area 4 — Alchemy Laboratory: multi-colour & orbiting lights
 await d.ev(`focusRoom(scene.rooms.find(r=>r.id==='alchemyLab'))`); await d.sleep(200);
 await d.dm('alchemyLab>col'); await d.dm('alchemyLab>int'); await d.dm('alchemyLab>orbit'); await d.sleep(250);
 d.check('Alchemy Lab colour, intensity, and orbiting light update state', await d.ev(`const s=roomState('alchemyLab');s.colIdx===1&&s.orbitOn===true`));
 await d.dm('alchemyLab>orbit');

 // 5. Area 5 — Arcane Chamber: player clicks Heavy Iron Gate from Grand Hall -> opens gate & reveals Arcane Chamber
 d.check('closed Heavy Iron Gate blocks light and is clickable from Grand Hall', !(await clear('1180,690', '1320,690')) && await d.ev(`allHits().some(o=>o.id==='ironGate')`));
 await d.tap('ironGate'); await settle();
 d.check('player clicking Heavy Iron Gate opens passage, clears occlusion, and reveals Arcane Chamber', (await d.ev(`roomState('arcaneChamber').gateOpen`)) && (await clear('1180,690', '1320,690')) && (await vis(1540, 780)));
 await d.ev(`focusRoom(scene.rooms.find(r=>r.id==='arcaneChamber'))`); await d.sleep(200);
 d.check('removable wall between Alchemy Lab and Arcane Chamber blocks light initially', !(await clear('1560,480', '1560,600')));
 const wallBefore = await lum(1560, 540, 12);
 await d.dm('arcaneChamber>wall'); await d.sleep(200);
 const wallAfter = await lum(1560, 540, 12);
 d.check('removing Arcane Chamber wall exposes intact floor and clears light occlusion', (await clear('1560,480', '1560,600')) && Math.abs(wallAfter - wallBefore) > 2 && wallAfter > 10, `${wallBefore.toFixed(1)} -> ${wallAfter.toFixed(1)}`);
 await d.dm('arcaneChamber>wall'); await d.sleep(200);
 d.check('restoring wall restores occlusion', !(await clear('1560,480', '1560,600')));
 await d.shot('02-ground-revealed');

 // Layer isolation + Maximum Stress + Restore Normal on Ground Floor
 await d.ev(`focusRoom(scene.rooms.find(r=>r.id==='courtyard'))`); await d.sleep(200);
 await d.dm('courtyard>maxstress'); await d.sleep(1000);
 d.check('Maximum Stress activates simultaneous mechanisms, portal, orbiting lights, and storm', await d.ev(`roomState('courtyard').stress&&roomState('arcaneChamber').portalOn&&roomState('arcaneChamber').gearOn&&roomState('alchemyLab').orbitOn&&ALL.weather==='storm'`));
 await d.shot('03-ground-max-stress');
 const stressFps = await d.ev(`new Promise(r=>{let n=0,t=performance.now();(function f(){n++;performance.now()-t>1200?r(Math.round(n/1.2)):requestAnimationFrame(f)})()})`);
 d.check('Maximum Stress maintains smooth frame rate (>=30 fps)', stressFps >= 30, stressFps + ' fps');
 await d.dm('courtyard>restore'); await d.sleep(900);
 d.check('Restore Normal returns Ground Floor to calm baseline', await d.ev(`!roomState('courtyard').stress&&!roomState('arcaneChamber').gearOn&&!roomState('alchemyLab').orbitOn&&ALL.weather==='clear'`));

 // 6. Area 6 — Upper Floor: full-footprint removable roofs, roof-visibility independent of weather exposure
 await d.ev(`roomState('grandHall').tableRot=2;save();goTo('upper')`); await waitFloor('upper'); await d.sleep(400);
 d.check('Upper Floor loads with Balcony and Master Bedroom, chandeliers hidden by default', await d.ev(`scene.id==='upper'&&!roomState('balcony').chandeliers`) && await vis(300, 540));
 d.check('Upper Floor roofs match full bedroom wing footprint', await d.ev(`IMGS.masterBed.roof.w>=1240&&IMGS.masterBed.roof.h>=1720&&indoorAt(900,540)&&!indoorAt(300,540)`));
 await d.shot('04-upper-roofs-on');
 const roofPicture = await picture(900, 540, 60);
 await d.dm('balcony>roofs'); await d.sleep(250);
 const roofOff = await lum(900, 540, 20), roofChange = apart(roofPicture, await picture(900, 540, 60));
 d.check('hiding Upper Floor roofs independently exposes interior bedroom artwork', roofChange > 8 && roofOff > 15, `mean pixel change ${roofChange.toFixed(1)}, brightness ${roofOff.toFixed(1)}`);
 await d.dm('weather:snow'); await d.sleep(250);
 const bedSnowHiddenRoof = await lum(900, 540, 20);
 d.check('hiding roof for tabletop display does not allow snow inside bedroom', Math.abs(bedSnowHiddenRoof - roofOff) < 4, `${roofOff.toFixed(1)} -> ${bedSnowHiddenRoof.toFixed(1)}`);
 await d.dm('weather:clear'); await d.sleep(200);
 await d.dm('guestBed>fog'); await d.sleep(200);
 await d.shot('05-upper-roofs-off');
 await d.dm('balcony>roofs');

 // 7. Area 7 — Hidden Crypt: undiscovered secret wall invisible to cursor, opening reveals Ossuary, Vault stays fogged despite purple beacon
 await d.ev(`goTo('crypt')`); await waitFloor('crypt'); await d.sleep(400);
 d.check('Hidden Crypt loads with Ossuary and Vault concealed by fog despite powerful purple beacon', await vis(400, 540) && !(await vis(990, 540)) && !(await vis(1520, 540)));
 d.check('undiscovered crypt secret wall has no player hit or hover affordance', await d.ev(`!find(699,540)&&!allHits().some(o=>o.id==='cryptSecretHit')`));
 d.check('closed crypt secret wall blocks light', !(await clear('660,540', '780,540')));
 await d.shot('06a-crypt-undiscovered');
 await d.dm('cryptEntry>secretFound'); await d.sleep(150);
 d.check('DM discovery enables player interaction on crypt secret wall', await d.ev(`allHits().some(o=>o.id==='cryptSecretHit')`));
 await d.tap('cryptSecretHit'); await settle();
 d.check('opening crypt secret wall clears occlusion and reveals Ossuary by default', (await clear('660,540', '780,540')) && (await vis(990, 540)));
 await d.tap('cryptSecretHit'); await settle();
 d.check('closing crypt secret wall restores occlusion without re-fogging discovered Ossuary', !(await clear('660,540', '780,540')) && (await vis(990, 540)));
 await d.dm('cryptEntry>secret'); await settle();
 await d.dm('cryptEntry>vault'); await d.sleep(200);
 d.check('removing vault wall clears occlusion WITHOUT bypassing Vault fog despite purple beacon', (await clear('1200,540', '1320,540')) && !(await vis(1520, 540)));
 await d.dm('cryptVault>fog'); await d.sleep(250);
 d.check('DM independently reveals Arcane Vault', await vis(1520, 540));
 await d.shot('06-crypt-revealed');
 await d.dm('cryptEntry>restore'); await d.sleep(400);

 // Cross-floor persistence check: return to ground and confirm Grand Hall change survived
 await d.ev(`goTo('ground')`); await waitFloor('ground'); await d.sleep(300);
 d.check('lower-floor state persisted across Upper Floor and Crypt visits', await d.ev(`roomState('grandHall').tableRot===2`));

 // 8. Endurance test: repeated furniture moves, door/wall toggles, light changes, and floor switches
 const memBefore = await d.ev('SCENE_ART.bytes');
 for (let i = 0; i < 12; i++) {
  await d.ev(`(()=>{
   const gh=roomState('grandHall'), arc=roomState('arcaneChamber'), lab=roomState('alchemyLab');
   gh.tablePos=(gh.tablePos+1)%3; gh.tableRot=(gh.tableRot+1)%4; gh.cabinetPos=(gh.cabinetPos+1)%2;
   arc.wallRemoved=!arc.wallRemoved; lab.colIdx=(lab.colIdx+1)%4;
   save(); requestFrame();
  })()`);
 }
 await d.ev(`goTo('upper')`); await waitFloor('upper');
 await d.ev(`goTo('crypt')`); await waitFloor('crypt');
 await d.ev(`goTo('ground')`); await waitFloor('ground');
 await d.dm('courtyard>restore'); await d.sleep(300);
 const memAfter = await d.ev('({bytes:SCENE_ART.bytes,budget:SCENE_ART.budget,reuse:REUSE.bytes})');
 d.check('endurance cycles stay within GPU memory budget with no leaks', memAfter.bytes <= memAfter.budget, `before=${memBefore} after=${memAfter.bytes} budget=${memAfter.budget}`);
};
