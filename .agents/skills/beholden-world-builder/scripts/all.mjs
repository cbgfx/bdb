// Every framework regression, the example and fixture browser tests, and with --maps the adventures in dungeons/.
//   node all.mjs                 everything in the skill
//   node all.mjs --maps          the same and every map in dungeons/ that has a test.mjs (--maps=a,b only those). Before a release
//   node all.mjs --changed       only the suites that cover the files changed since the last commit, or --changed=engine/env.js,...
//   node all.mjs --only=a,b      these suites
//   --fresh                      paint every picture again instead of keeping those whose code did not change
import{spawn,spawnSync}from'node:child_process';import fs from'node:fs';import os from'node:os';import path from'node:path';import{fileURLToPath}from'node:url';
import{testArtifacts}from'./test-artifacts.mjs';
const D=path.dirname(fileURLToPath(import.meta.url)),SKILL=path.join(D,'..'),E=path.join(SKILL,'examples'),MAPS=path.join(SKILL,'../../../dungeons');
const option=name=>{const a=process.argv.slice(2).find(a=>a===name||a.startsWith(name+'='));return a===undefined?null:a===name?true:a.slice(name.length+1).split(',').filter(Boolean)};
const known=['--maps','--changed','--only','--fresh'],wrong=process.argv.slice(2).filter(a=>!known.includes(a.split('=')[0]));
if(wrong.length){console.error('Unknown option '+wrong.join(' ')+'. Use '+known.join(', '));process.exit(2)}
process.env.BWB_SUITE='1';
if(option('--fresh'))process.env.BWB_FRESH='1';
const evidence=testArtifacts('framework');console.log('Complete suite logs in '+evidence);
let bad=0;const again=[],t00=Date.now();
// Suites use their own browser profiles, ports and copies, so several run at once. Suites that compile the same source
// folder share a lane, because its build cache takes one writer at a time. BWB_JOBS=1 runs everything in turn.
const JOBS=Math.max(1,+process.env.BWB_JOBS||Math.min(10,Math.floor(os.availableParallelism()*.42)));let lanes=[];
// each build opens fewer compiler pages while others run beside it
process.env.BWB_PAGES??=JOBS>1?'2':'';
/* s: seconds it takes, so that the longest starts first and none is left running alone at the end. covers: the files it is about, for --changed */
const run=(name,args,{s=20,covers=null,timeout=360000,lane=name}={})=>{let l=lanes.find(l=>l.lane===lane);if(!l)lanes.push(l={lane,jobs:[]});l.jobs.push({name,args,timeout,s,covers})};
async function execute({name,args,timeout},alone){
 const log=path.join(evidence,name+(alone?'-alone':'')+'.log'),fd=fs.openSync(log,'wx'),t0=Date.now();
 let result;
 try{result=await new Promise(done=>{const c=spawn(process.execPath,args,{timeout,stdio:['ignore',fd,fd]});c.on('error',error=>done({error,status:null}));c.on('close',(status,signal)=>done({status,signal}))})}
 finally{fs.closeSync(fd)}
 const output=fs.readFileSync(log,'utf8');
 // a suite that could not run proves nothing: it fails the run instead of passing quietly
 const skipped=/^NOT RUN/m.test(output),failed=skipped||!!result.error||result.signal!=null||result.status!==0;
 // speed measured beside other suites can only look too low, never too high. When nothing but such a check failed, the suite runs once more by itself, and that counts
 const slow=output.match(/^FAIL  .*$/mg)||[];
 if(failed&&!alone&&JOBS>1&&slow.length&&!/^CRASH/m.test(output)&&slow.every(l=>output.includes('TIMED '+l.slice(6).split('   ')[0]))){
  again.push({name,args,timeout});console.log('LATER  '+name+'  a speed check failed beside other suites; the suite runs again by itself  '+log);return}
 if(failed){
  bad++;
  const details=[result.error?.message,result.signal&&'Terminated by '+result.signal].filter(Boolean).join('\n');
  if(details)fs.appendFileSync(log,'\n'+details+'\n');
  console.log(output+details);
 }
 fs.appendFileSync(log,'\nExit status: '+String(result.status)+'\n');
 console.log((skipped?'NOT RUN ':failed?'FAILED ':'OK     ')+name+'  '+(output.match(/ALL PASS.*|ENGINE MATCHES.*|PASS canonical artwork|PASS material registry.*|NOT RUN.*/)||[''])[0]+'  '+Math.round((Date.now()-t0)/1000)+' s  '+log);
}
const LOOK=/^(engine\/(paint|art|reuse|light|tiles|scene-art|modular-art)|library\/|runtime\/compose|scripts\/(bake|build|incremental|paint-trace|artwork-codec|adventure))/;   // what pictures are made of
const suite=(name,s,covers,lane)=>run(name,[path.join(D,name+'.mjs')],{s,covers,lane:lane||name});
suite('check-materials',1,/materials|manifest|library\/assets/);
suite('layout-regression',20,/check-layout|site\.mjs|look\.mjs|engine\/(paint|reuse|modular-art)|library\/|scripts\/(adventure|build)/);
suite('identity-regression',10,/identity|search\.json|manifest|scripts\/(adventure|find-asset)|declared-hall/);
suite('regression',9,LOOK,'shadow-temple');   // compiles examples/shadow-temple/v1.1, as reuse-regression and its own example test do
suite('reuse-regression',19,/engine\/(reuse|paint|scene-art)|library\/|artwork-codec/,'shadow-temple');
suite('corrections-regression',26,/engine\/(core|light|sky|paint)|scripts\/(build|bake|release|all|test-artifacts)|library\//);
suite('tiles-regression',40,/engine\/(tiles|scene-art|resources|core)|fixtures\/scale/);
suite('asset-regression',68,/library\/|asset-|gallery/);
suite('resource-regression',28,/engine\/(resources|scene-art|tiles)/);
suite('prepared-art-regression',18,/engine\/(scene-art|resources)|scripts\/(bake|build|artwork-codec|incremental)/);
suite('incremental-regression',30,/scripts\/(incremental|paint-trace|adventure|bake|build|artwork-codec)|engine\/modular-art|modular-halls/);
suite('ground-regression',30,/engine\/(reuse|tiles|resources)|library\/(architecture|countryside|liquids)|artwork-codec|incremental|fixtures\/wild/);
suite('stamp-regression',30,/engine\/(reuse|tiles|resources)|artwork-codec|incremental/);
suite('spell-regression',28,/engine\/(spells|env)|spells\.json|spell-layer/);
suite('environment-regression',45,/engine\/(sky|light|core|dm)|fixtures\/environment/);
suite('mechanism-regression',43,/engine\/(mechanisms|core)|library\/(mechanisms|liquids|atmospheres)|mechanism-works/);
suite('rte-regression',50,/^runtime\/|scripts\/(runtime|pack|browser)|engine\/(shell|session)/);
suite('adventure-regression',62,/^runtime\/|engine\/(trip|session|core|dm)|scripts\/(runtime|adventure)\.mjs/);
suite('session-regression',42,/engine\/(session|core|map-notes|dm)|^runtime\//);
suite('interaction-regression',30,/engine\/(core|map-notes|dm|tiles)|scripts\/(firefox|native)|fixtures\/interaction/);
const examples=[];const walk=d=>{if(fs.existsSync(path.join(d,'dungeon.js')))examples.push(d);else for(const f of fs.readdirSync(d,{withFileTypes:true}))if(f.isDirectory())walk(path.join(d,f.name))};walk(E);
const T={gallery:38,tidewell:45,'shadow-temple-v1.1':32};
for(const d of examples){const id=path.relative(E,d).replace(/[\\/]/g,'-'),own='examples/'+path.relative(E,d).replace(/\\/g,'/');run('example-'+id,[path.join(D,'test.mjs'),d],{s:T[id],covers:id.startsWith('shadow-temple')?new RegExp('engine/(core|light|fx)|scripts/test\\.mjs|'+own):new RegExp(own),lane:id.startsWith('shadow-temple')?'shadow-temple':id})}
const fixture=(name,s,covers,...args)=>run('fixture-'+name,[path.join(D,'test.mjs'),path.join(D,'fixtures',name),...args],{s,covers});
// legacy authored layers through the baked compositor (README: Verification Suites)
fixture('seven-layer-gauntlet',50,/engine\/(scene-art|sight|light|sky)|seven-layer/,'--baked');
// mechanisms, liquids, auras, structures and scene states, played in the runtime with real input
fixture('mechanism-works',72,/engine\/mechanisms|library\/liquids|mechanism-works/);
// fire, breaking, damage states and undo on every kind of object
fixture('destructible-tavern',75,/engine\/(env|scene-art|map-notes)|materials|destructible-tavern/);
// map notes, presentation and switching adventures, with real Firefox input on fixtures they build themselves
suite('gatehouse-regression',28,/engine\/(map-notes|core|dm)|^runtime\/|gatehouse/);
suite('presentation-regression',28,/engine\/(core|dm|shell|map-notes)|tabletop-presentation/);
const maps=option('--maps');
if(maps){const play=path.join(MAPS,'adventures/playthrough.mjs');   // the maps joined, on the installed files
 if(maps===true&&fs.existsSync(play))run('adventures',[play],{s:40});
 const list=fs.existsSync(MAPS)?fs.readdirSync(MAPS).filter(n=>fs.existsSync(path.join(MAPS,n,'test.mjs'))):[],missing=maps===true?[]:maps.filter(n=>!list.includes(n));
 if(missing.length)throw Error('No map with a test.mjs: '+missing.join(', '));
 for(const n of maps===true?list:maps)run('map-'+n,[path.join(D,'test.mjs'),path.join(MAPS,n)],{s:120,timeout:900000})}
const only=option('--only'),changed=option('--changed');
if(only||changed){
 let files=changed&&changed!==true?changed:[];
 if(changed===true){const git=(...a)=>spawnSync('git',['-C',SKILL,...a],{encoding:'utf8'}).stdout.split('\n').filter(Boolean);files=[...git('diff','--name-only','--relative','HEAD'),...git('ls-files','--others','--exclude-standard')];console.log('Changed: '+(files.join(', ')||'nothing'))}
 const all=lanes.flatMap(l=>l.jobs.map(j=>j.name)),missing=(only&&only!==true?only:[]).filter(n=>!all.includes(n));if(missing.length)throw Error('No suite called '+missing.join(', ')+'. There are: '+all.join(', '));
 // a suite's own file, or one it covers. The drivers and the runner itself are used by all, so any change there is checked by three that use every part
 const wanted=j=>only&&only!==true?only.includes(j.name):!j.covers||files.some(f=>j.covers.test(f)||f==='scripts/'+j.name+'.mjs'||/scripts\/(browser|firefox|test|all|test-artifacts)\.mjs/.test(f)&&['fixture-mechanism-works','session-regression','interaction-regression'].includes(j.name));
 lanes=lanes.map(l=>({...l,jobs:l.jobs.filter(wanted)})).filter(l=>l.jobs.length);
 console.log('Suites: '+(lanes.flatMap(l=>l.jobs.map(j=>j.name)).join(', ')||'none'));
}
const seconds=l=>l.jobs.reduce((n,j)=>n+j.s,0);lanes.sort((a,b)=>seconds(b)-seconds(a));
await Promise.all(Array.from({length:JOBS},async()=>{for(let l;l=lanes.shift();)for(const job of l.jobs)await execute(job)}));
for(const job of again)await execute(job,true);
console.log((bad?bad+' SUITE(S) DID NOT PASS':only||changed?'EVERY CHOSEN SUITE PASSED':'EVERY SUITE PASSED')+'  '+Math.round((Date.now()-t00)/1000)+' s');
process.exit(bad?1:0);
