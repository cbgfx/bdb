export default async d=>{
 const wins=await d.ev(`(()=>{let w=[];for(let n=0;n<256;n++){const m=[n&3,n>>2&3,n>>4&3,n>>6&3];if(isRight(trace(m)))w.push(m.join(''))}return w.join()})()`);
 d.check('exactly one mirror setting solves it',wins==='1331',wins);
 d.check('starting position is not solved',!await d.ev('isRight(trace(S.moons))'));
 await d.tap('lever');await d.sleep(700);await d.shot('02-beam');await d.sleep(2600);let s=await d.state();
 d.check('wrong mirrors: attempt counted, still locked',s.tries===1&&!s.solved,JSON.stringify(s));
 // skip-a-mirror shortcut: straight across the top
 const set=async m=>{for(let i=0;i<4;i++){let s=await d.state();while(s.moons[i]!==m[i]){await d.tap('moon'+i);s=await d.state()}}};
 await set([0,0,0,0]);await d.tap('lever');await d.sleep(3200);s=await d.state();d.check('shortcut to the lens is refused and floods',!s.solved&&s.flood>=1,JSON.stringify(s));
 await set([3,0,0,0]);const f=s.flood;await d.tap('lever');await d.sleep(1000);await d.shot('03-surge');await d.sleep(2600);s=await d.state();d.check('beam into a gargoyle raises the water',s.flood===f+1);
 await set([2,0,0,0]);await d.tap('lever');await d.sleep(2600);d.check('beam returned to lantern: backflash, no extra water',(await d.state()).flood===s.flood&&/Backflash/.test(await d.ev('ALL.log[0].html')));
 d.check('players see no dice or damage',!/\dd\d|\bCold\b|Radiant/.test(await d.playerText()));
 await d.reload();d.check('water level survives refresh',(await d.state()).flood===s.flood);
 // settled: only the decorative flames, motes and ripples run, at their slower rate, over the stored lit floor
 const pace=JSON.parse(await d.ev(`new Promise(r=>{let n=0,f=0;const o=frame,od=draw;frame=(...a)=>{n++;return o(...a)};draw=(m,...a)=>{if(m===IMG._map)f++;return od(m,...a)};setTimeout(()=>{frame=o;draw=od;r(JSON.stringify([n,f,room.animating(),animated]))},1000)})`));
 d.check('settled room paints at the decorative rate and reuses its lit floor',pace[0]>=20&&pace[0]<=36&&pace[1]===0&&!pace[2]&&!pace[3],JSON.stringify(pace));
 await d.tap('notes');await d.sleep(500);await d.shot('04-notes');await d.tapAt(960,1000);await d.sleep(400);
 await set([1,3,3,1]);await d.ev('globalThis.__shade=0;globalThis.__od=draw;draw=(m,...a)=>{if(m===IMG._map)__shade++;return __od(m,...a)}');
 await d.tap('lever');await d.sleep(900);const live=await d.ev('(draw=__od,__shade)');
 d.check('puzzle lights re-shade the floor live while the beam travels',live>=20,live+' full-floor passes in 0.9 s');
 await d.tap('moon0');d.check('mirrors lock while the beam travels',(await d.state()).moons[0]===1);
 await d.sleep(8500);s=await d.state();d.check('solution drains the pool',s.solved);await d.shot('05-solved');
 await d.ev(`new Promise(r=>{const t0=performance.now();(function f(){room.animating()&&performance.now()-t0<15000?setTimeout(f,100):r()})()})`);await d.sleep(300);
 const baked=JSON.parse(await d.ev('JSON.stringify([sampledFloor,!!FLOOR_CACHE.bright,environmentalSample.steady.filter(s=>!s).length,environmentalSample.steady.filter(Boolean).length])'));
 d.check('solved and settled: torches keep the shared flicker, the puzzle lights are baked steady',baked[0]&&baked[1]&&baked[2]===10&&baked[3]>=3,JSON.stringify(baked));
 const solvedIdle=await d.idle();
 d.check('solved by the players: the lit beam and drained well run at the decorative rate',solvedIdle.still,JSON.stringify(solvedIdle));
 await d.openDM();await d.dmShot('06-dm');await d.dm('undo');d.check('DM can refill the pool',!(await d.state()).solved);
 await d.dm('reset');await d.dm('flood:1');await d.dm('flood:1');d.check('DM sets water level',(await d.state()).flood===2);await d.dm('flood:-1');
 await d.dm('fire');await d.dm('reset');await d.sleep(2500);s=await d.state();d.check('reset cancels a beam in flight',s.tries===0&&s.flood===0);
 await d.dm('turn:2:3');d.check('DM turns a mirror',(await d.state()).moons[2]===3);await d.dm('solve');d.check('DM solve',(await d.state()).solved);
};
