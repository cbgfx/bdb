/* Dalamere acceptance test: a full playthrough from Melvin's antechamber to the Astral Sea, with every kind of
   failure, both weight solutions, the ownership rules, exhaustive rule checks, refreshes, a browser restart,
   backtracking and the DM overrides. Run: node <skill>/scripts/test.mjs dungeons/dalamere */
export default async d=>{
 const floor=()=>d.ev('scene.id'), hitIds=()=>d.ev('allHits().map(h=>String(h.id))');
 const st=id=>d.stateOf(id), wait=ms=>d.sleep(ms);
 const clean=async label=>{const s=await d.ev('CFG.rooms.flatMap(r=>r.secrets||[])'),t=(await d.playerText()).toLowerCase(),leak=s.filter(x=>t.includes(x.toLowerCase()));d.check('no DM secrets on the player screen: '+label,!leak.length,leak.join(' | '))};
 const logHas=async(re,n=0)=>d.ev(`!!ALL.log[${n}]&&/${re}/.test(ALL.log[${n}].html)`);

 /* ---- the rules, exhaustively ---- */
 const pillarRules=await d.ev(`(()=>{const ids=[0,1,2,3,4,5,6,7],holds=[];for(let b=0;b<256;b++){const h=ids.filter(i=>b>>i&1);if(h.length===4)holds.push(h)}
  const valid=holds.filter(validHold);let wins=0;for(let n=0;n<81;n++){const pos=[0,1,2,3].map(i=>Math.floor(n/3**i)%3-1);for(const h of holds)if(validHold(h)&&aligned(pos))wins++}
  const twoEach=valid.every(h=>h.filter(i=>i<4).length===2),sunMoon=valid.every(h=>(h.find(i=>i%4===0)>>2)!==(h.find(i=>i%4===1)>>2)),fireFrost=valid.every(h=>(h.find(i=>i%4===2)>>2)!==(h.find(i=>i%4===3)>>2));
  const allElems=valid.every(h=>new Set(h.map(i=>i%4)).size===4);
  const hurtValid=punished([0,2,5,7],[1,-1,0,0]).map(i=>i%4).join(),hurtInvalid=punished([0,4,2,7],TARGET).length;
  return{valid:valid.length,wins,twoEach,sunMoon,fireFrost,allElems,hurtValid,hurtInvalid}})()`);
 d.check('exactly four activation sets are valid, each two per version with all four elements, Sun/Moon and Fire/Frost opposed',pillarRules.valid===4&&pillarRules.twoEach&&pillarRules.sunMoon&&pillarRules.fireFrost&&pillarRules.allElems,JSON.stringify(pillarRules));
 d.check('only the aligned pillars with a valid set win (4 winning states of 81 x 70)',pillarRules.wins===4,pillarRules.wins);
 d.check('valid set, misaligned pillars: only the misaligned elements are hurt; invalid set: all four',pillarRules.hurtValid==='2,3'&&pillarRules.hurtInvalid===4,JSON.stringify(pillarRules));
 const weightRules=await d.ev(`(()=>{const L=LETTERS,tri=[],pairs=[];for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){if(VAL[L[i]]+VAL[L[j]]===NEED)pairs.push(L[i]+L[j]);for(let k=j+1;k<6;k++)if(VAL[L[i]]+VAL[L[j]]+VAL[L[k]]===NEED)tri.push(L[i]+L[j]+L[k])}
  let both=0;for(const w of tri)for(const e of tri){const s={load:{W:[...w],E:[...e]},ord:{},solved:false};let n=0;for(const c of w)s.ord['W'+c]=++n;for(const c of e)s.ord['E'+c]=++n;if(bothCorrect(s))both++}
  return{tri,pairs,both,sum:L.reduce((t,c)=>t+VAL[c],0),dice:[1,2,3,4,5,9].map(dice)}})()`);
 d.check('exactly two complementary solutions (B C F and A D E), no pair reaches 128, total 256',weightRules.tri.sort().join()==='ADE,BCF'&&weightRules.both===2&&!weightRules.pairs.length&&weightRules.sum===256,JSON.stringify(weightRules));
 d.check('failure damage escalates 1d6, 2d6, 4d6 and caps at 4d6',weightRules.dice.join()==='1,2,4,4,4,4',weightRules.dice.join());

 /* ---- Floor 1: Melvin's antechamber ---- */
 await d.ev(`goTo('antechamber')`);await wait(800);
 d.check('starts on the antechamber, a battle map with no puzzle state',await floor()==='ante');
 await d.shot('10-antechamber');
 await d.tap('stairsUp');await wait(400);
 d.check('the sealed staircase does not let the players climb',await floor()==='ante');
 d.check('DM window opens',await d.openDM());
 await d.dmShot('11-dm-antechamber');
 await d.dm('stairs');await wait(1600);
 d.check('DM opens the staircase',(await st('antechamber')).stairs===true);
 await d.shot('12-stairs-open');
 await d.tap('stairsUp');await wait(1200);
 d.check('the open staircase leads up to the Portal Chamber',await floor()==='portal');

 /* ---- Floor 2: the Portal Chamber and the Nyxfall Gyre ---- */
 d.check('the portal is not interactive before the Gyre',!(await hitIds()).includes('portal'));
 await wait(600);await d.shot('20-doubling-doorway');
 await clean('portal chamber');
 await d.tap('doubledDoorway');await wait(1500);await d.shot('21-gyre-aligning');
 d.check('using the Gyre at the doorway is recorded',(await st('portalChamber')).gyre===true);
 await wait(2600);
 d.check('once the doorway stabilises, the portal becomes interactive',(await hitIds()).includes('portal'));
 await d.shot('22-portal-open');
 const pIdle=await d.idle();d.check('stabilised portal rests at the decorative rate',pIdle.still,JSON.stringify(pIdle));
 await d.dm('ungyre');await wait(300);d.check('DM can return the doorway to doubling',!(await st('portalChamber')).gyre&&!(await hitIds()).includes('portal'));
 await d.dm('gyre');await wait(3800);d.check('DM Gyre override stabilises the doorway',(await st('portalChamber')).gyre&&(await hitIds()).includes('portal'));
 await d.tap('stairsDown');await wait(1000);d.check('the spiral stair leads back down',await floor()==='ante');
 await d.tap('stairsUp');await wait(1000);
 await d.tap('portal');await wait(1500);
 d.check('entering the portal leads to the doubled Shadow Temple',await floor()==='temple');

 /* ---- Floor 3: Chamber of Opposites ---- */
 d.check('fog: only the Chamber of Opposites is revealed at first',await d.ev(`ALL.seen.opposites&&!ALL.seen.weights&&!ALL.seen.sanctum`));
 await d.shot('30-temple-start');
 await d.tap('oppPlaqueW');await wait(400);d.check('West inscription opens',await d.ev(`$('clue').classList.contains('on')&&$('clue').textContent.includes('Let the Sun rise in the East.')`));await d.shot('31-west-inscription');await d.tapAt(400,1000);await wait(300);
 await d.drag('pillarWSun',125);
 let o=await st('opposites');d.check('dragging West Sun right snaps it to the right stop',o.pos[0]===1);
 d.check('its East twin moves to the East left stop (mirrored)',await d.ev(`pillarX(4,S.pos[0])`)===1560-(360+120));
 await d.drag('pillarEMoon',125);o=await st('opposites');d.check('dragging East Moon right moves the West Moon left',o.pos[1]===-1);
 await d.drag('pillarWFire',600);o=await st('opposites');d.check('dragging past the end of a track is clamped',o.pos[2]===1);
 await d.drag('pillarWFire',-125);
 d.check('moving pillars never hurts anyone',(await st('opposites')).fails===0&&!(await d.ev(`ALL.log.some(l=>/backlash/.test(l.html))`)));
 await d.tap('pillarWMoon');await wait(500);
 o=await st('opposites');d.check('engaging a button lights its counterpart without engaging it',o.held.join()==='1'&&await d.ev(`ANIMS.opposites.echo[5]>.5&&ANIMS.opposites.glow[5]<.5`));
 await d.shot('32-engaged-and-echo');
 await d.tap('pillarWMoon');await wait(200);d.check('a button stays engaged until released',(await st('opposites')).held.length===0);
 // invalid set: Sun twice
 for(const id of['pillarWSun','pillarESun','pillarWFire','pillarEFrost'])await d.tap(id);
 await wait(500);await d.shot('33-four-engaged');await wait(700);
 o=await st('opposites');d.check('an invalid set is punished, the buttons release and the doors stay shut',o.fails===1&&!o.held.length&&!o.open);
 d.check('invalid set: 2d12 is rolled for all four engaged pillars with their damage types',await logHas('Combination invalid')&&await d.ev(`ALL.log[0].html.split('2d12').length===5&&/Radiant/.test(ALL.log[0].html)&&/Fire/.test(ALL.log[0].html)&&/Cold/.test(ALL.log[0].html)`));
 await d.shot('34-backlash');
 const pt=await d.playerText();d.check('players see no damage numbers',!/\d+\s*(radiant|necrotic|fire|cold|force)/i.test(pt)&&!/2d12|d6/i.test(pt));
 // valid set but Fire and Frost out of place
 for(const id of['pillarWSun','pillarWFire','pillarEMoon','pillarEFrost'])await d.tap(id);
 await wait(1200);o=await st('opposites');
 d.check('valid set, misaligned pillars: only the out-of-place elements are hurt',o.fails===2&&o.log[0].lines.length===2&&/Fire pillar/.test(o.log[0].lines[0])&&/Frost pillar/.test(o.log[0].lines[1]),JSON.stringify(o.log[0]));
 await d.reload();o=await st('opposites');d.check('pillar positions and failures survive a refresh',o.fails===2&&o.pos.join()==='1,-1,0,0'&&await floor()==='temple');
 await d.openDM();
 // a reset while four buttons are being judged: nothing fires late
 for(const id of['pillarWSun','pillarWFire','pillarEMoon','pillarEFrost'])await d.tap(id);
 await d.dm('opposites>resetPuzzle');await wait(1400);o=await st('opposites');
 d.check('resetting the puzzle mid-judgement cancels it',o.fails===0&&!o.held.length&&o.pos.join()==='0,0,0,0');
 // solve: Fire left (under Moon), Frost right (under Sun), with a different valid set than the example
 await d.drag('pillarWSun',125);await d.drag('pillarWMoon',-125);await d.drag('pillarWFire',-125);await d.drag('pillarWFrost',125);
 d.check('pillars aligned by hand',(await st('opposites')).pos.join()==='1,-1,-1,1');
 for(const id of['pillarWMoon','pillarWFrost','pillarESun','pillarEFire'])await d.tap(id);
 await wait(1300);o=await st('opposites');
 d.check('solving opens both doors to the Chamber of Weights',o.solved&&o.open);
 await wait(1500);
 d.check('opening the doors reveals both Chambers of Weights',await d.ev('ALL.seen.weights'));
 await d.shot('35-opposites-solved');
 const oIdle=await d.idle();d.check('solved pillars and open doors rest at the decorative rate',oIdle.still,JSON.stringify(oIdle));

 /* ---- Chamber of Weights ---- */
 const w=()=>st('weights'), tot=v=>d.ev(`total(roomState('weights'),'${v}')`);
 await d.tap('wPlaqueE');await wait(300);d.check('East weights inscription',await d.ev(`$('clue').textContent.includes('What one carries, the other relinquishes.')`));await d.tapAt(400,1000);await wait(200);
 await d.tap('xPlaqueW');await wait(300);d.check('the gate inscription',await d.ev(`$('clue').textContent.includes('Each failure shall weigh twice as much as the last.')`));await d.tapAt(400,1000);await wait(200);
 await d.tap('weightWB');await wait(700);
 let s=await w();d.check('clicking a weight loads it onto the cradle',s.load.W.join()==='B');
 d.check('its East counterpart becomes weightless',await d.ev(`weightless(roomState('weights'),'E','B')&&ANIMS.weights.g.EB>.5`));
 d.check('the West gate rises only partly with one weight',await d.ev(`ANIMS.weights.gate.W>.05&&ANIMS.weights.gate.W<.9`));
 await d.shot('40-one-weight');
 await d.tap('weightEB');await wait(300);
 d.check('the weightless counterpart adds nothing when loaded',await tot('E')===0&&await tot('W')===17);
 await d.tap('weightWB');await wait(300);
 d.check('removing the West weight restores the East one (ownership both ways)',await tot('E')===17&&!(await d.ev(`weightless(roomState('weights'),'E','B')`)));
 d.check('and now the West B is the weightless one',await d.ev(`weightless(roomState('weights'),'W','B')`));
 await d.tap('weightEB');await wait(200);
 // two heavy weights: overweight slams the gate, but no damage
 await d.tap('weightWC');await d.tap('weightWD');await wait(900);
 s=await w();d.check('two weights over the mark slam the gate shut without hurting anyone',s.fails===0&&await d.ev(`ANIMS.weights.gate.W<.02`)&&await d.ev(`gateWord(roomState('weights'),'W')`)==='slammed (overweight)');
 await d.shot('41-overweight');
 await d.tap('weightWC');await d.tap('weightWD');await wait(300);
 // wrong third weight: damage, reset, escalation
 const fail=async(v,ws,n,die)=>{for(const c of ws)await d.tap('weight'+v+c);await wait(1500);const q=await w();
  d.check(`wrong third weight #${n} (${v} ${ws}): ${die} Force, both gates slam, every weight returns`,q.fails===n&&!q.load.W.length&&!q.load.E.length&&q.log[0].dice===die&&q.log[0].v===v&&q.log[0].rolls.length===5,JSON.stringify(q.log[0]))};
 await fail('W','ABC',1,'1d6');await d.shot('42-weights-failure');
 d.check('the failure is logged for the DM with five rolled values',await logHas('Weights failure #1')&&await logHas('1d6 Force'));
 await fail('E','DEF',2,'2d6');await fail('W','ACD',3,'4d6');await fail('E','BCD',4,'4d6');
 d.check('players never see the weight values',!/\b(46|17|73|59|23|38|128)\b/.test(await d.playerText()));
 for(const c of'ABC')await d.tap('weightW'+c);await d.reload();await wait(1600);s=await w();
 d.check('a judgement interrupted by a refresh still runs (failure #5, 4d6)',s.fails===5&&s.log[0].dice==='4d6'&&!s.load.W.length,JSON.stringify(s.log[0]));
 await d.openDM();
 // reset mid-judgement
 for(const c of'ABC')await d.tap('weightW'+c);await d.dm('weights>resetPuzzle');await wait(1500);
 s=await w();d.check('resetting the weights mid-judgement cancels the judgement and keeps the room revealed',s.fails===0&&!s.load.W.length&&await d.ev('ALL.seen.weights'));
 // solve with real input, one weight dragged
 await d.drag('weightWB',600-310,470-510);await wait(300);d.check('dragging a weight onto the cradle loads it',(await w()).load.W.join()==='B');
 await d.tap('weightWC');await d.tap('weightWF');await wait(1600);
 s=await w();d.check('B C F: the West gate rises fully, the puzzle is not yet solved',!s.solved&&s.fails===0&&await d.ev(`ANIMS.weights.gate.W>.95`));
 await d.shot('43-west-correct');
 await d.ev('save()');await d.reload();await d.openDM();s=await w();d.check('loaded weights survive a refresh',s.load.W.join()==='B,C,F'&&await d.ev(`ANIMS.weights.gate.W===1`));
 await d.tap('weightEA');await d.tap('weightED');await d.tap('weightEE');await wait(1800);
 s=await w();d.check('A D E in the East completes the puzzle; the gates lock open',s.solved&&s.fails===0);
 await wait(1800);d.check('the raised gates reveal the Chamber of the Deadman\'s Key',await d.ev('ALL.seen.sanctum'));
 await d.shot('44-weights-solved');
 const wIdle=await d.idle();d.check('solved weights rest at the decorative rate',wIdle.still,JSON.stringify(wIdle));
 // the other way round, and DM overrides
 await d.dm('weights>resetPuzzle');
 for(const c of'ADE')await d.tap('weightW'+c);await wait(1400);for(const c of'BCF')await d.tap('weightE'+c);await wait(1400);
 s=await w();d.check('the complementary arrangement (West A D E, East B C F) also solves it',s.solved&&s.fails===0);
 await d.dm('weights>gates');d.check('DM can lower the gates',!(await w()).solved);await d.dm('weights>gates');d.check('DM can raise and lock the gates',(await w()).solved);
 await d.dm('opposites>door');d.check('DM door override closes the doors',!(await st('opposites')).open);await d.dm('opposites>door');d.check('DM door override opens them',(await st('opposites')).open);
 await d.dmShot('45-dm-temple');
 d.check('DM window shows hidden values, totals and solutions',/Hidden values/.test(await d.dmText())&&/B \+ C \+ F/.test(await d.dmText())&&/Correct configuration/.test(await d.dmText()));
 await clean('doubled temple');

 /* ---- the Deadman's Key and the collapse ---- */
 d.check('the merged temple is painted ahead of the collapse',await d.ev(`SCENE_ART.entries.has('merged')`));
 await wait(600);await d.shot('50-key-room');
 await d.tap('deadmansKey');await wait(1800);await d.shot('51-collapse');
 d.check('taking the key records the collapse at once',(await st('sanctum')).collapsed===true);
 await wait(3200);
 d.check('the collapse carries the players to the merged temple',await floor()==='merged'&&await d.ev('room.id')==='mSanctum');
 await wait(400);await d.shot('52-merged-arrival');await wait(3500);
 const merged=await d.ev(`scene.rooms.map(r=>r.name)`);
 d.check('the merged temple has exactly three rooms',merged.length===3&&merged.join('|')==="Chamber of Opposites|Chamber of Weights|Chamber of the Deadman's Key",merged.join('|'));
 d.check('no West or East objects, labels or duplicate hits remain',!(await hitIds()).some(h=>/W|E/.test(h.replace(/^(templeExit|mPlaque|mwPlaque)$/,'')))&&!(await d.ev(`scene.rooms.some(r=>r.labels)`)));
 d.check('both puzzles stay solved in the doubled records',(await st('opposites')).solved&&(await st('weights')).solved);
 await d.shot('53-merged');
 const mIdle=await d.idle();d.check('merged temple rests at the decorative rate',mIdle.still,JSON.stringify(mIdle));
 await clean('merged temple');
 // backtracking and persistence
 await d.dm('floor:1');await wait(1200);d.check('DM floor button: back to the Portal Chamber',await floor()==='portal');
 await d.tap('portal');await wait(1500);d.check('after the collapse the portal leads to the merged temple',await floor()==='merged');
 await d.dm('floor:2');await wait(1500);d.check('the doubled-temple floor button now redirects to the merged temple',await floor()==='merged');
 await d.restartBrowser();await wait(800);
 d.check('after a browser restart the temple is still merged and the players are still there',await floor()==='merged'&&(await st('sanctum')).collapsed);
 await d.openDM();
 /* ---- Floor 4: the Astral Sea ---- */
 await d.tap('templeExit');await wait(1500);
 d.check('the temple exit now leads to the Astral Sea town',await floor()==='town');
 await wait(800);await d.shot('60-town');
 const tIdle=await d.idle();d.check('the town rests at the decorative rate',tIdle.still,JSON.stringify(tIdle));
 await clean('town');
 await d.reload();d.check('the town survives a refresh',await floor()==='town');await d.openDM();
 await d.tap('arrivalArch');await wait(1500);d.check('the arrival arch leads back to the merged temple',await floor()==='merged');
 // DM: undo and redo the collapse, then restart
 await d.dm('mSanctum>restore');await wait(1500);
 d.check('DM can restore the doubled temple; puzzle states are kept',await floor()==='temple'&&!(await st('sanctum')).collapsed&&(await st('weights')).solved);
 await d.dm('sanctum>collapse');await wait(1500);
 d.check('DM can collapse reality without the sequence',await floor()==='merged'&&(await st('sanctum')).collapsed);
 await d.dmShot('54-dm-merged');
 await d.dm('resetall');await d.dm('resetall:yes');await wait(800);
 d.check('Reset Dungeon restores every floor',!(await st('sanctum')).collapsed&&!(await st('weights')).solved&&!(await st('opposites')).solved&&!(await st('portalChamber')).gyre&&!(await st('antechamber')).stairs);
 await d.ev(`goTo('antechamber')`);await wait(1000);
};
