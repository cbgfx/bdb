// Puts a small picture of the map at the front of a finished .bwb, for Windows Explorer and Linux file managers.
//   node scripts/picture.mjs <map.bwb> [...]        build.mjs does this by itself for every map it writes
// The picture is a JPEG followed by the package. Picture readers stop at the end of the JPEG; ZIP readers start from the end of the file.
// It shows the first floor whole and by day, or the floor named by "preview" in adventure.json. It is not part of the map's build number.
import crypto from 'node:crypto';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {pathToFileURL} from 'node:url';
import {readZip,writeZip} from '../runtime/package.mjs';import {writeSafely} from './build.mjs';import {buildRuntime} from './runtime.mjs';import {launch} from './browser.mjs';import {cacheHome} from './incremental.mjs';
const SIDE=512;
export async function addPicture(file){
 const t=Date.now(),zip=await readZip(new Blob([fs.readFileSync(file)])),m=await zip.json('bwb.json'),files=await Promise.all(zip.names.map(async n=>[n,await zip.bytes(n)]));
 const floor=zip.has('adventure.json')?(await zip.json('adventure.json')).config.preview||'':'';
 // the same map keeps its picture until the map or the engine version changes
 const key=crypto.createHash('sha256').update([SIDE,m.compiledWith,m.adventure.id,m.adventure.build,floor].join('|')).digest('hex').slice(0,24),kept=path.join(cacheHome(),'pictures',key+'.jpg');
 let jpeg=fs.existsSync(kept)?fs.readFileSync(kept):null;const again=!!jpeg;
 if(!jpeg){
  jpeg=await take(file,m.adventure.id,floor);
  fs.mkdirSync(path.dirname(kept),{recursive:true});writeSafely(kept,jpeg);
  for(const f of fs.readdirSync(path.dirname(kept)).map(n=>path.join(path.dirname(kept),n)).sort((a,b)=>fs.statSync(b).mtimeMs-fs.statSync(a).mtimeMs).slice(200))fs.rmSync(f,{force:true});
 }
 writeSafely(file,await writeZip(files,jpeg));
 console.log(`Picture for file managers: ${(jpeg.length/1024).toFixed(0)} KB${again?', as before':''} ${Date.now()-t} ms`);
}
async function take(file,id,floor){
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'bwb-picture-'));let d;
 try{
  buildRuntime(path.join(tmp,'runtime.html'));
  d=await launch(path.join(tmp,'runtime.html')+'?test',{shots:tmp,width:1280,height:720,pkg:path.resolve(file)});
  const url=await d.top(`(async()=>{const{floors}=await BWB_RTE.pictures(${JSON.stringify(id)}),f=${floor?`floors.find(f=>f.id===${JSON.stringify(floor)})`:'floors[0]'};if(!f)return'';
   const b=await createImageBitmap(f.picture),k=Math.min(1,${SIDE}/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);
   const g=c.getContext('2d');g.imageSmoothingQuality='high';g.fillStyle='#07060a';g.fillRect(0,0,c.width,c.height);g.drawImage(b,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.82)})()`);
  if(!url)throw Error(`"preview" names no floor: ${floor}`);
  return Buffer.from(url.split(',')[1],'base64');
 }finally{await d?.close();fs.rmSync(tmp,{recursive:true,force:true})}
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
 if(process.argv.length<3){console.error('Usage: node picture.mjs <map.bwb> [...]');process.exit(2)}
 for(const f of process.argv.slice(2))await addPicture(f);
}
