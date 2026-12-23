// Day / Night and weather are framework controls: always in the DM window, global, kept, and physically bounded.
// Plays scripts/fixtures/environment in a real browser, with the DM's real pointer. Runs in well under a minute.
import path from'node:path';import fs from'node:fs';import{fileURLToPath}from'node:url';
import{build}from'./build.mjs';import{launch}from'./browser.mjs';import{testArtifacts}from'./test-artifacts.mjs';
const shots=testArtifacts('environment'),b=build(fileURLToPath(new URL('./fixtures/environment',import.meta.url)),path.join(shots,'dungeon.html'));
const d=await launch(b.out,{shots});let crash;
// mean r,g,b of the lit frame around a map point; contrast = spread of its pixels
const px=(x,y,n=24)=>d.ev(`(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=()=>0;try{frame(5000)}finally{window.requestAnimationFrame=raf}const k=gl.canvas.width/W,N=${n},b=new Uint8Array(N*N*4);gl.readPixels(Math.round(${x}*k)-N/2,gl.canvas.height-Math.round(${y}*k)-N/2,N,N,gl.RGBA,gl.UNSIGNED_BYTE,b);const m=[0,0,0],l=[];for(let i=0;i<b.length;i+=4){for(let c=0;c<3;c++)m[c]+=b[i+c]/(N*N);l.push((b[i]+b[i+1]+b[i+2])/3)}const a=l.reduce((p,q)=>p+q)/l.length;return{c:m,l:a,spread:Math.sqrt(l.reduce((p,q)=>p+(q-a)**2,0)/l.length)}})()`);
const mask=(x,y)=>d.ev(`(()=>{sightFrame();skyMask();return[...SKY.c.getContext('2d').getImageData(${x}/2|0,${y}/2|0,1,1).data].slice(0,3)})()`);
const rain=(x,y,w,h)=>d.ev(`(()=>{gl.viewport(0,0,gl.canvas.width,gl.canvas.height);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);drawWeather(5.3);const k=gl.canvas.width/W,q=v=>Math.round(v*k),b=new Uint8Array(q(${w})*q(${h})*4);gl.readPixels(q(${x}),gl.canvas.height-q(${y}+${h}),q(${w}),q(${h}),gl.RGBA,gl.UNSIGNED_BYTE,b);let n=0;for(let i=0;i<b.length;i+=4)if(b[i]+b[i+1]+b[i+2]>9)n++;requestFrame();return n})()`);
const tap=c=>d.dmTap(`[data-c="${c}"]`),tab=id=>d.dmTap(`[data-tab="${id}"]`);
const weather=async w=>{await tab('environment');await tap('weather:'+w);await d.sleep(350)};
const time=async t=>{if(await d.ev('ALL.night')!==(t==='night'))await tap('daynight:'+t);await d.ev(`new Promise(r=>{const t=performance.now();(function f(){!skyOn()||SKY.d===(ALL.night?0:1)||performance.now()-t>8000?r():setTimeout(f,50)})()})`);await d.sleep(150)};
const go=async id=>{await d.ev(`goTo('${id}')`);await d.ev(`new Promise(r=>{(function f(){room.id==='${id}'?r():setTimeout(f,25)})()})`);await d.sleep(400)};
const set=async(k,v)=>{await d.ev(`(roomState('house').${k}=${v},save())`);await d.sleep(350)};
const near=(a,b,k=.03)=>Math.abs(a.l-b.l)<=Math.max(1.5,b.l*k);
const controls=()=>d.dmEv(`(()=>{const see=e=>!!e&&!e.closest('[hidden]')&&e.getClientRects().length>0,h=document.querySelector('header');return{light:see(h.querySelector('#torch')),time:see(h.querySelector('[data-c^="daynight:"]')),once:document.querySelectorAll('[data-c^="daynight:"]').length===1,tab:see(document.querySelector('#tab-environment')),weather:[...document.querySelectorAll('#panel-environment [data-c^="weather:"]')].map(b=>b.textContent+(b.classList.contains('on')?'*':'')).join()}})()`);
// paints in one second with nothing happening
const paints=()=>d.ev(`new Promise(r=>{let n=0;const o=frame;frame=(...a)=>{n++;return o(...a)};setTimeout(()=>{frame=o;r(n)},1000)})`);
try{
 await d.openDM();
 // ---- always there ----
 for(const id of['house','attic','vault','cellar']){
  await go(id);
  for(const t of['map','session']){await tab(t);const c=await controls();d.check(`${id}, ${t} tab: Light Level, Day / Night and the Environment tab are in view`,c.light&&c.time&&c.once&&c.tab,JSON.stringify(c))}
  await tab('environment');const c=await controls();d.check(`${id}: the Environment tab offers all four weathers`,c.weather==='Clear*,Rain,Snow,Thunderstorm',c.weather);
 }
 await go('house');await d.dmShot('dm-environment');

 // ---- outdoors changes, indoors does not ----
 await d.ev('ALL.seen.yard=true;save()');await time('day');
 const OUT=[250,300],IN=[820,540],EAST=[1140,700],BUSH=[240,800];
 const clear={out:await px(...OUT),in:await px(...IN),bush:await px(...BUSH,60)};await d.shot('01-day');
 await weather('rain');
 const wet={out:await px(...OUT),in:await px(...IN)};
 d.check('rain falls on the yard and dulls it',await rain(40,200,400,300)>300&&wet.out.l<clear.out.l*.9,JSON.stringify([clear.out.l,wet.out.l]));
 d.check('with the roof lifted, no rain falls indoors and the floor is untouched',await rain(620,320,680,440)===0&&near(wet.in,clear.in),JSON.stringify([clear.in.l,wet.in.l]));
 await d.shot('02-rain');await set('roof',true);
 d.check('a drawn roof catches the rain instead',await rain(620,320,680,440)>300);await set('roof',false);
 await set('front',true);d.check('an open front door lets in no rain',await rain(620,320,320,440)===0);await set('front',false);
 await weather('snow');
 const snow={out:await px(...OUT,60),in:await px(...IN),bush:await px(...BUSH,60)};await d.shot('03-snow');
 d.check('snow brightens the yard and leaves the indoor floor alone',snow.out.l>wet.out.l*1.2&&near(snow.in,clear.in),JSON.stringify(snow));
 d.check('a snowy bush keeps its ink, its shape and its own green',snow.bush.spread>clear.bush.spread*.6&&snow.bush.c[1]>snow.bush.c[0]*1.04&&snow.bush.l<snow.out.l*.95,JSON.stringify([clear.bush,snow.bush,snow.out.l]));
 d.check('snow lies still: nothing is redrawn',await paints()===0);

 // ---- light through openings only ----
 await weather('clear');
 const west=await mask(630,430),shut=await mask(650,640);
 d.check('daylight comes in at the west window',west[1]>60&&west[0]<10,JSON.stringify(west));
 const back=await mask(1290,440);d.check('a window facing away from the sun still gives soft light',back[1]>15&&back[1]<120,JSON.stringify(back));
 d.check('a closed front door lets nothing in',shut[1]<25,JSON.stringify(shut));
 await set('front',true);const open=await mask(650,640);d.check('opened, it lets the day in',open[1]>shut[1]+60,JSON.stringify([shut,open]));await set('front',false);
 const beyond=await mask(1000,530);await set('inner',true);const through=await mask(1000,530);
 d.check('a door between two indoor rooms is not a window on the sky',Math.abs(through[1]-beyond[1])<6&&through[1]<12,JSON.stringify([beyond,through]));await set('inner',false);
 await time('night');
 const night={out:await px(...OUT),in:await px(...IN),east:await px(...EAST)};await d.shot('04-night');
 d.check('night darkens the yard, while lamplight holds indoors',night.out.l<clear.out.l*.65&&night.out.l>28&&near(night.in,clear.in)&&night.east.l>night.out.l,JSON.stringify([clear.out.l,night.out.l,clear.in.l,night.in.l]));

 // ---- global, and kept ----
 await weather('storm');
 for(const id of['cellar','vault','attic','house']){await go(id);await tab('environment');const c=await controls();d.check(`storm and night hold on the way through ${id}`,c.weather==='Clear,Rain,Snow,Thunderstorm*'&&await d.ev(`ALL.night&&ALL.weather==='storm'`),c.weather)}
 await d.dm('reset').catch(()=>d.ev('resetRoom()'));await d.ev('resetFloor()');
 d.check('resetting a room or a floor leaves the sky alone',await d.ev(`ALL.night&&ALL.weather==='storm'`));
 await d.reload();d.check('they survive a refresh',await d.ev(`ALL.night&&ALL.weather==='storm'&&SKY.d===0`));
 await d.restartBrowser();d.check('they survive closing the browser',await d.ev(`ALL.night&&ALL.weather==='storm'&&SKY.d===0`));
 await d.openDM();

 // ---- no cost where no sky is seen ----
 await d.ev('ALL.seen.yard=true;save()');await d.sleep(300);
 const moving=await paints();d.check('in sight of the yard, the storm animates',moving>15,moving);
 await d.ev('ALL.seen.yard=false;save()');await d.sleep(1200);
 const fogged=await paints();d.check('with only the house revealed, the storm draws nothing',!await d.ev('weatherMoving()')&&fogged===0,fogged);
 await d.ev('ALL.seen.yard=true;save()');await d.ev('Object.assign(view,{z:4,cx:1140,cy:540}),viewChanged()');await d.sleep(900);
 const inside=await paints();d.check('zoomed in on an indoor room, the storm draws nothing',inside===0,inside);
 await d.key('0');
 for(const id of['attic','vault','cellar']){
  await go(id);await weather('clear');await d.sleep(200);const a=await px(960,540);await weather('storm');await d.sleep(500);
  const n=await paints(),z=await px(960,540);
  d.check(`${id}: a storm costs no redraw, no rain and no light`,n===0&&near(a,z,.005)&&await d.ev('!weatherMoving()&&!skyTransitioning()'),JSON.stringify([n,a.l,z.l]));
 }
 d.check('floors without sky hold no sky texture',await d.ev('SKY.tex===null'));
 await tab('environment');d.check('the tab says why nothing changes there',/no open sky/.test(await d.dmText()));
}catch(e){crash=e;console.log('CRASH '+(e.stack||e))}
d.check('no console errors or warnings',!d.errors.length,d.errors.join('\n'));
await d.close();
console.log(d.failed||crash?`\n${d.failed} FAILED`:`\nALL PASS (${d.results.length})`);console.log('Screenshots in '+shots);process.exit(d.failed||crash?1:0);
