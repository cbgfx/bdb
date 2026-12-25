// Builds the BDB Runtime Environment: one offline page that plays any .bdb package.
//   node scripts/runtime.mjs [output.html]        default: dist/bdb-runtime.html in the repository
// It holds the engine, the artwork library and the shared artwork (library/bank). Adventures are never built into it.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import zlib from 'node:zlib';import {fileURLToPath,pathToFileURL} from 'node:url';
import {captureFramework,captureLibrary,writeSafely} from './build.mjs';import {readBank,bankImage} from './bank.mjs';
const ROOT=fileURLToPath(new URL('../',import.meta.url)),rd=f=>fs.readFileSync(path.join(ROOT,f),'utf8').replace(/\r\n/g,'\n');
export const RUNTIME=path.resolve(ROOT,'../../..','dist','bdb-runtime.html');
export function buildRuntime(out=RUNTIME,{framework=captureFramework(),library=captureLibrary()}={}){
 const bank=readBank(),json=v=>JSON.stringify(v).replace(/</g,'\\u003c'),packed=v=>zlib.gzipSync(JSON.stringify(v),{level:9}).toString('base64'),shared=Object.fromEntries(Object.keys(bank.files).map(h=>[h,[bank.files[h],bankImage(bank,h).toString('base64')]]));
 const js=['runtime/compose.mjs','runtime/package.mjs','runtime/plan.mjs','runtime/journey.js','runtime/editor.js','runtime/host.js'].map(rd).join('\n').replace(/^export /gm,'').replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--');
 const treasureMap=rd('runtime/treasure-map.svg').trim();
 const fill={DM_CSS:framework.dmCss,MARK:framework.mark,TREASURE_MAP:treasureMap,FRAMEWORK:packed(framework),LIBRARY:packed({...library,shared:Object.keys(shared)}),SHARED:json(shared),JS:js};
 const html=rd('runtime/runtime.html').replace(/\{\{(\w+)\}\}/g,(_,k)=>fill[k]);
 fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});writeSafely(path.resolve(out),html);
 return {out:path.resolve(out),bytes:Buffer.byteLength(html),sharedBytes:fill.SHARED.length,hash:crypto.createHash('sha256').update(html).digest('hex'),version:framework.version};
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
 const r=buildRuntime(process.argv[2]);console.log(`${r.out}\n${(r.bytes/1048576).toFixed(2)} MB (${(r.sharedBytes/1048576).toFixed(2)} MB shared artwork), BDB ${r.version}`);
}
