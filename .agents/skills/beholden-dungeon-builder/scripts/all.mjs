// Mandatory framework regressions and isolated browser tests of the maintained examples.
import{spawnSync}from'node:child_process';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
import{testArtifacts}from'./test-artifacts.mjs';
const D=path.dirname(fileURLToPath(import.meta.url)),E=path.join(D,'../examples'),dirs=[];const walk=d=>{if(fs.existsSync(path.join(d,'dungeon.js')))dirs.push(d);else for(const f of fs.readdirSync(d,{withFileTypes:true}))if(f.isDirectory())walk(path.join(d,f.name))};walk(E);
const evidence=testArtifacts('framework');console.log('Complete suite logs in '+evidence);
let bad=0;
function run(name,args){
 const log=path.join(evidence,name+'.log'),fd=fs.openSync(log,'wx');
 let result;
 try{result=spawnSync(process.execPath,args,{encoding:'utf8',timeout:180000,stdio:['ignore',fd,fd]})}
 finally{fs.closeSync(fd)}
 if(result.stdout||result.stderr)fs.appendFileSync(log,(result.stdout??'')+(result.stderr??''));
 const output=fs.readFileSync(log,'utf8');
 const failed=!!result.error||result.signal!=null||result.status!==0;
 if(failed){
  bad++;
  const details=[result.error?.message,result.signal&&'Terminated by '+result.signal].filter(Boolean).join('\n');
  if(details)fs.appendFileSync(log,'\n'+details+'\n');
  console.log(output+details);
 }
 fs.appendFileSync(log,'\nExit status: '+String(result.status)+'\n');
 console.log((failed?'FAILED ':'OK     ')+name+'  '+(output.match(/ALL PASS.*|ENGINE MATCHES.*|PASS canonical artwork|PASS material registry.*|NOT RUN.*/)||[''])[0]+'  '+log);
}
for(const suite of ['check-materials','regression','corrections-regression','tiles-regression','reuse-regression','asset-regression','resource-regression','prepared-art-regression','incremental-regression','spell-regression','environment-regression','interaction-regression'])
 run(suite,[path.join(D,suite+'.mjs')]);
for(const d of dirs)run('example-'+path.relative(E,d).replace(/[\\/]/g,'-'),[path.join(D,'test.mjs'),d,'--isolated']);
process.exit(bad?1:0);
