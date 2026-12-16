// Everything: golden regression, corrections, large floors, reusable artwork, then every example's full browser test. Run before releasing a new version.
import{spawnSync}from'node:child_process';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const D=path.dirname(fileURLToPath(import.meta.url)),E=path.join(D,'../examples'),dirs=[];const walk=d=>{if(fs.existsSync(path.join(d,'dungeon.js')))dirs.push(d);else for(const f of fs.readdirSync(d,{withFileTypes:true}))if(f.isDirectory())walk(path.join(d,f.name))};walk(E);
let bad=0;
function run(args){
 const result=spawnSync(process.execPath,args,{encoding:'utf8'});
 const output=(result.stdout??'')+(result.stderr??'');
 const failed=!!result.error||result.signal!=null||result.status!==0;
 if(failed){
  bad++;
  if(output)console.log(output);
  if(result.error)console.log(result.error.message);
  if(result.signal)console.log('Terminated by '+result.signal);
 }
 console.log((failed?'FAILED ':'OK     ')+path.relative(E,args[1]||args[0]).replace(/\\/g,'/')+'  '+(output.match(/ALL PASS.*|ENGINE MATCHES.*/)||[''])[0]);
}
run([path.join(D,'regression.mjs')]);run([path.join(D,'corrections-regression.mjs')]);run([path.join(D,'tiles-regression.mjs')]);run([path.join(D,'reuse-regression.mjs')]);for(const d of dirs)run([path.join(D,'test.mjs'),d]);
for(const d of dirs)for(const f of fs.readdirSync(d))if(f.endsWith('.html'))fs.rmSync(path.join(d,f));   // example builds are test output, not deliverables
process.exit(bad?1:0);
