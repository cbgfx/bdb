// Freezes a tested dungeon as a numbered, read-only file. Never overwrites an earlier release.
//   node release.mjs <dungeon-folder>
import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';
const dir=path.resolve(process.argv[2]||'.'),f=fs.readdirSync(dir).filter(x=>x.endsWith('.html'));
if(f.length!==1){console.error(`Expected one built .html in ${dir}, found ${f.length}. Run test.mjs first.`);process.exit(1)}
const src=path.join(dir,f[0]),time=x=>fs.existsSync(x)?fs.statSync(x).mtimeMs:0;
if(['dungeon.js','dungeon.css','library.js'].some(x=>time(path.join(dir,x))>time(src))){console.error('The source changed after the last build. Run test.mjs again first.');process.exit(1)}
const out=path.join(dir,'releases'),id=path.basename(f[0],'.html');fs.mkdirSync(out,{recursive:true});
const n=1+Math.max(0,...fs.readdirSync(out).map(x=>+(x.match(/-v(\d+)\.html$/)||[])[1]||0)),to=path.join(out,`${id}-v${n}.html`);
fs.copyFileSync(src,to,fs.constants.COPYFILE_EXCL);fs.chmodSync(to,0o444);
fs.appendFileSync(path.join(out,'SHA256SUMS'),`${crypto.createHash('sha256').update(fs.readFileSync(to)).digest('hex')}  ${path.basename(to)}\n`);console.log('Released '+to);
