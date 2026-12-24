// Mandatory framework regressions and isolated browser tests of the maintained examples.
import{spawn}from'node:child_process';import fs from'node:fs';import os from'node:os';import path from'node:path';import{fileURLToPath}from'node:url';
import{testArtifacts}from'./test-artifacts.mjs';
const D=path.dirname(fileURLToPath(import.meta.url)),E=path.join(D,'../examples'),dirs=[];const walk=d=>{if(fs.existsSync(path.join(d,'dungeon.js')))dirs.push(d);else for(const f of fs.readdirSync(d,{withFileTypes:true}))if(f.isDirectory())walk(path.join(d,f.name))};walk(E);
const evidence=testArtifacts('framework');console.log('Complete suite logs in '+evidence);
let bad=0;
// Suites use their own browser profiles, ports and copies, so several run at once. Suites that compile the same source
// folder share a lane, because its build cache takes one writer at a time. BDB_JOBS=1 runs everything in turn.
const JOBS=Math.max(1,+process.env.BDB_JOBS||Math.min(6,Math.floor(os.availableParallelism()/4))),lanes=[];
const run=(name,args,{timeout=360000,lane=name}={})=>{let l=lanes.find(l=>l.lane===lane);if(!l)lanes.push(l={lane,jobs:[]});l.jobs.push([name,args,timeout])};
async function execute(name,args,timeout){
 const log=path.join(evidence,name+'.log'),fd=fs.openSync(log,'wx'),t0=Date.now();
 let result;
 try{result=await new Promise(done=>{const c=spawn(process.execPath,args,{timeout,stdio:['ignore',fd,fd]});c.on('error',error=>done({error,status:null}));c.on('close',(status,signal)=>done({status,signal}))})}
 finally{fs.closeSync(fd)}
 const output=fs.readFileSync(log,'utf8');
 // a suite that could not run proves nothing: it fails the run instead of passing quietly
 const skipped=/^NOT RUN/m.test(output),failed=skipped||!!result.error||result.signal!=null||result.status!==0;
 if(failed){
  bad++;
  const details=[result.error?.message,result.signal&&'Terminated by '+result.signal].filter(Boolean).join('\n');
  if(details)fs.appendFileSync(log,'\n'+details+'\n');
  console.log(output+details);
 }
 fs.appendFileSync(log,'\nExit status: '+String(result.status)+'\n');
 console.log((skipped?'NOT RUN ':failed?'FAILED ':'OK     ')+name+'  '+(output.match(/ALL PASS.*|ENGINE MATCHES.*|PASS canonical artwork|PASS material registry.*|NOT RUN.*/)||[''])[0]+'  '+Math.round((Date.now()-t0)/1000)+' s  '+log);
}
const SHADOW=['regression','reuse-regression'];   // both compile examples/shadow-temple/v1.1, as its own example test does
for(const suite of ['check-materials','regression','corrections-regression','tiles-regression','reuse-regression','asset-regression','resource-regression','prepared-art-regression','incremental-regression','borrow-regression','ground-regression','stamp-regression','spell-regression','environment-regression','mechanism-regression','rte-regression','session-regression','interaction-regression'])
 run(suite,[path.join(D,suite+'.mjs')],{lane:SHADOW.includes(suite)?'shadow-temple':suite});
for(const d of dirs){const id=path.relative(E,d).replace(/[\\/]/g,'-');run('example-'+id,[path.join(D,'test.mjs'),d],{lane:id.startsWith('shadow-temple')?'shadow-temple':id})}
// legacy authored layers through the baked compositor (README: Verification Suites)
run('fixture-seven-layer-gauntlet',[path.join(D,'test.mjs'),path.join(D,'fixtures','seven-layer-gauntlet'),'--baked']);
// mechanisms, liquids, auras, structures and scene states, played in the runtime with real input
run('fixture-mechanism-works',[path.join(D,'test.mjs'),path.join(D,'fixtures','mechanism-works')]);
// map notes, presentation and switching adventures, with real Firefox input on fixtures they build themselves
run('gatehouse-regression',[path.join(D,'gatehouse-regression.mjs')]);
run('presentation-regression',[path.join(D,'presentation-regression.mjs')]);
// longest first, so that no long suite is left running alone at the end
const LONG=['shadow-temple','fixture-mechanism-works','fixture-seven-layer-gauntlet','example-gallery','example-tidewell','corrections-regression','spell-regression','mechanism-regression','resource-regression','incremental-regression'];
const rank=l=>{const i=LONG.indexOf(l.lane);return i<0?LONG.length:i};lanes.sort((a,b)=>rank(a)-rank(b));
await Promise.all(Array.from({length:JOBS},async()=>{for(let l;l=lanes.shift();)for(const job of l.jobs)await execute(...job)}));
console.log(bad?bad+' SUITE(S) DID NOT PASS':'EVERY SUITE PASSED');
process.exit(bad?1:0);
