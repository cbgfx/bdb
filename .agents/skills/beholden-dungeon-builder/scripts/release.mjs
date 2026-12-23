// Freezes a tested dungeon as a numbered, read-only file. Never overwrites an earlier release.
//   node release.mjs <dungeon-folder>
import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';
import {build,testDigest} from './build.mjs';
const dir=path.resolve(process.argv[2]||'.'),f=fs.readdirSync(dir).filter(x=>x.endsWith('.html'));
if(f.length!==1){console.error(`Expected one built .html in ${dir}, found ${f.length}. Run test.mjs first.`);process.exit(1)}
const src=path.join(dir,f[0]),bytes=fs.readFileSync(src),hash=crypto.createHash('sha256').update(bytes).digest('hex');
const isBaked=/const PREPARED_ART=\{/.test(bytes.toString('utf8',0,Math.min(bytes.length,512*1024)))||bytes.includes(Buffer.from('const PREPARED_ART={'));
try{
 if(!isBaked){
  const current=build(dir,undefined,{write:false});
  if(current.hash!==hash)throw Error('The built HTML differs from the current bundled source.');
 }
 const proof=path.join(dir,'.bdb-tested');
 if(!fs.existsSync(proof)||fs.readFileSync(proof,'utf8').trim()!==testDigest(dir,hash))throw Error('This build has no matching passing browser test.');
}catch(error){console.error(error.message+' Run test.mjs again first.');process.exit(1)}
const out=path.join(dir,'releases'),id=path.basename(f[0],'.html');fs.mkdirSync(out,{recursive:true});
const n=1+Math.max(0,...fs.readdirSync(out).map(x=>+(x.match(/-v(\d+)\.html$/)||[])[1]||0)),to=path.join(out,`${id}-v${n}.html`);
fs.writeFileSync(to,bytes,{flag:'wx'});fs.chmodSync(to,0o444);
fs.appendFileSync(path.join(out,'SHA256SUMS'),`${hash}  ${path.basename(to)}\n`);console.log('Released '+to);
