// Everything: golden regression, then every example's full browser test. Run before releasing a new version.
import{spawnSync}from'node:child_process';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const D=path.dirname(fileURLToPath(import.meta.url)),E=path.join(D,'../examples'),dirs=[];const walk=d=>{if(fs.existsSync(path.join(d,'dungeon.js')))dirs.push(d);else for(const f of fs.readdirSync(d,{withFileTypes:true}))if(f.isDirectory())walk(path.join(d,f.name))};walk(E);
let bad=0;const run=a=>{const r=spawnSync(process.execPath,a,{encoding:'utf8'});const o=r.stdout+r.stderr;if(r.status){bad++;console.log(o)}console.log((r.status?'FAILED ':'OK     ')+path.relative(E,a[1]||a[0]).replace(/\\/g,'/')+'  '+(o.match(/ALL PASS.*|ENGINE MATCHES.*/)||[''])[0])};
run([path.join(D,'regression.mjs')]);for(const d of dirs)run([path.join(D,'test.mjs'),d]);
for(const d of dirs)for(const f of fs.readdirSync(d))if(f.endsWith('.html'))fs.rmSync(path.join(d,f));   // example builds are test output, not deliverables
process.exit(bad?1:0);
