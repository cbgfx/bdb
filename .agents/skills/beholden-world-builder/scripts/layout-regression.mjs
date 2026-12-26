// The checks that keep a careless author from delivering a bad map: check-layout.mjs, street(), look.mjs, and lamps the DM switches one by one.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {findLayout,checkLayout} from './check-layout.mjs';import {checkLooked,lookSheets,mustLook} from './look.mjs';import {bake} from './bake.mjs';import {launch} from './browser.mjs';import {buildRuntime} from './runtime.mjs';import {testArtifacts} from './test-artifacts.mjs';
const out=testArtifacts('layout');let n=0;const ok=(name,v,info='')=>{n++;assert.ok(v,name+(info?': '+(typeof info==='string'?info:JSON.stringify(info)):''));console.log('PASS  '+name)};
/* a one-room map from its art and its room.json */
let count=0;const put=(f,v)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,typeof v==='string'?v:JSON.stringify(v,null,1))};
function map({ground='',walls='',room={},library=''},id='m'+ ++count){const d=path.join(out,id);
 put(path.join(d,'adventure.json'),{id,title:'Test '+id,floors:[{id:'ground',name:'Ground',size:[1920,1080],sky:{},art:[{id:'ground',file:'ground.js',pass:'terrain',bounds:[0,0,1920,1080]},{id:'walls',file:'walls.js',pass:'architecture',bounds:[0,0,1920,1080]}]}],rooms:[{id:'yard',floor:'ground'}]});
 put(path.join(d,'artwork.json'),['hippedRoof','marketStall','swingDoor','sack','roundTable','wallTorch','weaponRack']);put(path.join(d,'library.js'),library||'const NOTHING=0;\n');put(path.join(d,'floors/ground/ground.js'),ground||';');put(path.join(d,'floors/ground/walls.js'),walls||';');
 put(path.join(d,'rooms/yard/room.json'),{name:'Yard',area:[0,0,1920,1080],revealed:true,...room});return d}
const has=(d,re)=>{const l=findLayout(d);return l.some(s=>re.test(s))||l},obj=(id,asset,x,y,o={})=>({id,name:id,asset,x,y,...o}),door=obj('gateDoor','swingDoor',900,500,{kind:'door'});
const roofs=(l,road="dirtPath(L,[[-50,600],[1970,600]],{w:120});")=>({ground:road,walls:l.map(([x,y,o])=>`place(L,'hippedRoof',${x},${y},{w:220,h:150${o||''}});`).join('\n')}),row=[[200,430],[480,430],[760,430],[1040,430]];
/* ---- houses */
ok('a tidy row along a road is accepted',!findLayout(map(roofs(row))).length,findLayout(map(roofs(row))));
ok('a house turned away from its street is named',has(map(roofs([...row.slice(1),[200,430,',rot:.6']])),/turned 34 degrees away from its street/)===true);
ok('two houses on the same ground are named',has(map(roofs([...row,[1120,420]])),/overlap/)===true);
ok('a house on the road is named',has(map(roofs([...row,[1500,560]])),/stands on the dirtPath/)===true);
ok('houses without any street are named',has(map(roofs(row,'')),/4 houses and no street/)===true);
ok('a house nobody could reach is named',has(map(roofs([...row,[1600,1020]],'dirtPath(L,[[-50,200],[1970,200]],{w:120});')),/nobody could reach it|nearest street/)===true);
ok('a town paved from edge to edge is named',has(map(roofs(row,"flagstones(L,box(0,0,1920,1080),{x:0,y:0,w:1920,h:1080});dirtPath(L,[[-50,600],[1970,600]],{w:120});")),/paving covers 100%/)===true);
const stray=map({ground:'dirtPath(L,[[-50,600],[1970,600]],{w:120});',walls:"place(L,'hippedRoof',300,400,{w:220,h:150},0.04);"});
ok('an angle outside the options is named with the right form',has(stray,/\{rot:0\.04\}/)===true);
await assert.rejects(bake(stray,path.join(out,'stray.bwb'),{}),/\{rot:0\.04\}/);ok('and it stops the build',true);
const T="const TOWN=[{pts:[[-60,560],[600,520],[1200,580],[1980,520]],w:130,surface:'cobbles'},{pts:[[900,560],[930,300],[880,-60]],w:90}],PLAN={seed:5,keep:[[1300,700,300,200]]};\n";
for(const seed of[1,2,3,4,5]){const d=map({library:T.replace('seed:5','seed:'+seed),ground:'street(L,TOWN,PLAN);',walls:'streetHouses(L,TOWN,PLAN);'}),l=findLayout(d);ok(`street() lays out town ${seed} without one fault`,!l.length,l)}
/* ---- doors, stairs, roads, walls, furniture */
ok('a piece before a door is named',has(map({room:{objects:[door,obj('Load','sack',905,545)]}}),/Load .* in the way of gateDoor/)===true);
ok('a stair at a door is named',has(map({walls:'stairRun(L,860,650,80,5);',room:{objects:[door]}}),/begin right at gateDoor/)===true);
ok('a rack at the foot of a stair is named, also when a script paints the stair',has(map({walls:'stairs(L,600,400,64,5);',room:{objects:[obj('Rack','weaponRack',632,470)]}}),/Rack .* blocks the foot of the stairs/)===true);
ok('a stall that a script paints on a road is named',has(map({ground:"dirtPath(L,[[-50,600],[1970,600]],{w:120});place(L,'marketStall',800,600,{rot:.2});"}),/marketStall .* blocks the dirtPath/)===true);
ok('a table stuck in a wall is named',has(map({walls:'walls(L,[[[200,300],[900,300]]]);',room:{objects:[obj('Table','roundTable',500,310)]}}),/Table .* stuck in a wall/)===true);
ok('two pieces in each other are named',has(map({room:{objects:[obj('One','roundTable',500,500),obj('Two','roundTable',530,520)]}}),/One .* and Two .* stand in each other/)===true);
ok('a misspelt option is named',has(map({walls:"place(L,'hippedRoof',500,500,{colour:'red'});"}),/no option "colour"/)===true);
/* ---- lamps */
ok('a torch without a lamp is named',has(map({walls:"place(L,'wallTorch',400,300,{});"}),/nobody can put out/)===true);
ok('one switch for two torches is named',has(map({room:{mechanisms:[{id:'lights',type:'lights',flame:true,lights:[{x:100,y:100,flame:true},{x:300,y:100,flame:true}]}]}}),/switches 2 flames with one click/)===true);
/* ---- exceptions need a reason, and die with the position */
{const d=map({room:{objects:[door,obj('Load','sack',905,545)]}}),f=findLayout(d)[0],w=v=>put(path.join(d,'layout.json'),v);
 w({accepted:[{finding:f,why:'ok'}]});ok('an exception without a reason does not count',checkLayout(d).wrong.length===2);
 w({accepted:[{finding:f,why:'The barricade the guards built against this very door'}]});ok('an exception with a reason does',!checkLayout(d).wrong.length&&checkLayout(d).accepted.length===1);
 put(path.join(d,'rooms/yard/room.json'),{name:'Yard',area:[0,0,1920,1080],objects:[door,obj('Load','sack',900,550)]});ok('a piece that moved is judged again, and the old exception must go',checkLayout(d).wrong.length===2)}
/* ---- in the runtime: every lamp by itself, and the sheets to look at */
{const d=map({library:T,ground:'street(L,TOWN,PLAN);',walls:'streetHouses(L,TOWN,PLAN);place(L,"wallTorch",400,900,{});place(L,"wallTorch",700,900,{});',room:{lamps:[{x:400,y:920,flame:true},{x:700,y:920,flame:true},{x:1500,y:900,power:.4}]}},'lamps');
 const b=await bake(d,path.join(out,'lamps.bwb')),p=await launch(buildRuntime(path.join(out,'runtime.html')).out+'?test',{shots:out,pkg:b.out});
 try{
  await p.rest(1200);const lit=()=>p.ev('JSON.stringify(room.dmObjects().filter(o=>o.kind==="lamp").map(o=>o.status))'),bright=()=>p.ev('environmentalSample=null,LPa.length');
  ok('each flame is a lamp of its own, the steady light of the room is not',await lit()==='["Lit","Lit"]',await lit());
  await p.tapAt(400,920);await p.sleep(200);ok('a click puts out that one alone',await lit()==='["Out","Lit"]',await lit());
  await p.reload();ok('it stays out after a restart',await lit()==='["Out","Lit"]',await lit());
  await p.openDM();ok('the DM window names both',/Torch 1[\s\S]*Torch 2/.test(await p.dmEv('document.body.textContent')));
  await p.ev('command("yard>lamp:400-920")');await p.sleep(100);ok('and lights it again',await lit()==='["Lit","Lit"]',await lit());
  await p.ev('resetRoom()');ok('reset lights all',await lit()==='["Lit","Lit"]');
  const sheets=await lookSheets(p,d,out);ok('the rooms come on a sheet',sheets.length===1&&fs.statSync(sheets[0]).size>50000);
  ok('no errors',!p.errors.length,p.errors)
 }finally{await p.close()}
 ok('nobody has looked yet',mustLook(d)&&checkLooked(d).length===1);put(path.join(d,'looked.json'),{rooms:{yard:{code:'000',saw:'Two rows of houses along a cobbled street, two torches below'}}});ok('a guessed code is refused',/code is not the one/.test(checkLooked(d)[0]));
 ok('maps of the skill itself are not asked',!mustLook(fileURLToPath(new URL('./fixtures/declared-hall',import.meta.url))));
}
console.log(`\nALL PASS (${n})`);process.exit(0);
