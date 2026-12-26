import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const evidenceRoot=path.join(os.tmpdir(),'bwb-shots','managed');
const marker='.bwb-test-complete.json';
const retentionMs=14*24*60*60*1000;
export function testArtifacts(label){
 fs.mkdirSync(evidenceRoot,{recursive:true});
 const dir=fs.mkdtempSync(path.join(evidenceRoot,label.replace(/[^\w-]/g,'-')+'-'));
 process.on('exit',()=>{
  try{fs.writeFileSync(path.join(dir,marker),JSON.stringify({version:1,label,run:path.basename(dir),completed:Date.now()}),{flag:'wx'})}
  catch{} // An incomplete or unmarked run is protected from cleanup.
 });
 return dir;
}
export function expiredArtifacts(root=evidenceRoot,now=Date.now()){
 if(!fs.existsSync(root)||!fs.lstatSync(root).isDirectory())return [];
 const entries=[];
 for(const item of fs.readdirSync(root,{withFileTypes:true})){
  if(!item.isDirectory())continue;
  const dir=path.resolve(root,item.name),file=path.join(dir,marker);
  try{
   if(!fs.lstatSync(file).isFile())continue;
   const m=JSON.parse(fs.readFileSync(file,'utf8'));
   if(m.version!==1||m.run!==item.name||typeof m.label!=='string'||!Number.isFinite(m.completed)||m.completed<=0||m.completed>now)continue;
   entries.push({dir,...m});
  }catch{} // Foreign, incomplete or unreadable directories are never candidates.
 }
 const kept=new Set();
 return entries.sort((a,b)=>b.completed-a.completed).filter(e=>{
  const keep=!kept.has(e.label);kept.add(e.label);
  return !keep&&now-e.completed>retentionMs;
 }).map(e=>e.dir);
}

