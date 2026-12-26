// Whoever makes a map must look at it. After a passing test the map's own rooms are put, close up, on a few sheets of pictures.
// Every picture carries a code of three characters. The map counts as finished when <dungeon-folder>/looked.json holds, for every room,
// the code read from its picture and what is to be seen there:
//   {"rooms":{"taproom":{"code":"K7Q","saw":"Four round tables, all chairs tucked in; the bar runs along the kitchen wall; nothing in front of either door"}}}
// A change to the map changes the codes of every room, so it is looked at again.
//   node look.mjs <dungeon-folder>      makes only the sheets (from the .bwb in the folder) and says what looked.json still needs
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {fileURLToPath,pathToFileURL} from 'node:url';
const SKILL=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const SKIP=new Set(['looked.json','layout.json','test.mjs','.bwb-tested','.bwb-cache']);
function digest(dir){const h=crypto.createHash('sha256'),walk=d=>{for(const f of fs.readdirSync(d,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:1)){if(SKIP.has(f.name)||/\.(bwb|html|md)$/.test(f.name))continue;const p=path.join(d,f.name);if(f.isDirectory())walk(p);else h.update(path.relative(dir,p).replace(/\\/g,'/')+'\0').update(fs.readFileSync(p))}};walk(dir);return h.digest('hex')}
const codeOf=(sum,room)=>{const b=crypto.createHash('sha256').update(sum+room).digest(),A='ACDEFHJKLMNPRTUVWXY347';return[0,1,2].map(i=>A[b[i]%A.length]).join('')};
/* maps of the skill itself are judged by its own tests */
export const mustLook=dir=>path.relative(SKILL,path.resolve(dir)).startsWith('..')&&fs.existsSync(path.join(dir,'adventure.json'));
export function checkLooked(dir){
 const cfg=JSON.parse(fs.readFileSync(path.join(dir,'adventure.json'),'utf8').replace(/^\uFEFF/,'')),sum=digest(dir),file=path.join(dir,'looked.json'),out=[];let rooms={};
 if(fs.existsSync(file))try{rooms=JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')).rooms||{}}catch{return['looked.json is not valid JSON']}
 const said=new Map();
 for(const{id}of cfg.rooms){const r=rooms[id],saw=typeof r?.saw==='string'?r.saw.trim():'';
  if(!r)out.push(id+': not looked at yet');else if(String(r.code).toUpperCase()!==codeOf(sum,id))out.push(id+': the code is not the one in its picture; the map changed or the picture was not opened');
  else if(saw.length<40)out.push(id+': say what is to be seen there, in a full sentence');else if(said.has(saw.toLowerCase()))out.push(id+': the same words as '+said.get(saw.toLowerCase()));said.set(saw.toLowerCase(),id)}
 return out;
}
/* the sheets: four pictures each, every room at about 25 by 14 squares or closer; a larger room takes several */
export async function lookSheets(d,dir,shots){
 const sum=digest(dir),views=[],rooms=JSON.parse(await d.ev('JSON.stringify(CFG.rooms.map(r=>({id:r.id,name:r.name||r.id,floor:sceneOf(r.id).id,box:(l=>[Math.min(...l.map(a=>a[0])),Math.min(...l.map(a=>a[1])),Math.max(...l.map(a=>a[0]+a[2])),Math.max(...l.map(a=>a[1]+a[3]))])(shapeOf(r)),shape:shapeOf(r),size:sceneOf(r.id).cfg.size||[1920,1080]})))'));
 for(const r of rooms){const x0=Math.max(0,r.box[0]),y0=Math.max(0,r.box[1]),w=Math.min(r.size[0],r.box[2])-x0,h=Math.min(r.size[1],r.box[3])-y0,nx=Math.max(1,Math.ceil(w/1500)),ny=Math.max(1,Math.ceil(h/850));
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const c=[x0+w*i/nx,y0+h*j/ny,w/nx,h/ny];if(nx*ny>1&&!r.shape.some(a=>Math.min(a[0]+a[2],c[0]+c[2])-Math.max(a[0],c[0])>60&&Math.min(a[1]+a[3],c[1]+c[3])-Math.max(a[1],c[1])>60))continue;
   views.push({...r,cell:c,part:nx*ny>1?` ${j*nx+i+1}/${nx*ny}`:''})}}
 await d.ev(`(()=>{document.head.append(Object.assign(document.createElement('style'),{id:'lookCss',textContent:'#bDM,#bFit,#bFull,#ctl,.ctl,button{visibility:hidden!important}'}));for(const r of CFG.rooms)ALL.seen[r.id]=true;gridOn=false;})()`);
 const files=[];
 for(let i=0;i<views.length;i+=4){
  const four=[];
  for(const v of views.slice(i,i+4)){
   await d.ev(`goTo(${JSON.stringify(v.id)})`);await d.until(`scene.id===${JSON.stringify(v.floor)}&&ready`,15000);
   await d.ev(`(()=>{const[x,y,w,h]=${JSON.stringify(v.cell)},fit=Math.min(innerWidth/FW,innerHeight/FH);view.z=Math.max(1,Math.min(innerWidth/(w+150),innerHeight/(h+150))/fit);view.cx=x+w/2;view.cy=y+h/2;viewChanged()})()`);
   await d.idle();four.push({pic:await d.picture(),label:`${v.name}${v.part}  [${v.id}]`,code:codeOf(sum,v.id)});
  }
  const png=await d.ev(`(async()=>{const l=${JSON.stringify(four)},c=document.createElement('canvas');c.width=1920;c.height=${four.length>2?1160:580};const x=c.getContext('2d');x.fillStyle='#14101a';x.fillRect(0,0,c.width,c.height);for(let i=0;i<l.length;i++){const m=new Image();m.src='data:image/jpeg;base64,'+l[i].pic;await m.decode();const X=i%2*960,Y=(i>>1)*580;x.drawImage(m,X+2,Y+36,956,538);x.font='600 22px sans-serif';x.fillStyle='#f4ead8';x.fillText(l[i].label,X+10,Y+26);x.textAlign='right';x.fillStyle='#ffc861';x.fillText('code '+l[i].code,X+950,Y+26);x.textAlign='left'}return c.toDataURL('image/png').split(',')[1]})()`);
  const f=path.join(shots,`look-${files.length+1}.png`);fs.writeFileSync(f,Buffer.from(png,'base64'));files.push(f);
 }
 return files;
}
export const ASK=`Open every sheet and look at each room as a player would. Is a door, stair or road blocked? Does anything float, overlap, face the wrong way, or stand where nobody would put it? Do houses follow their street? Does it look like the place it is meant to be? Repair what is wrong and test again. When nothing is left to repair, write looked.json (see look.mjs) with the code from each picture and what you saw.`;
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const dir=path.resolve(process.argv[2]||'.'),[{launch},{buildRuntime},{testArtifacts}]=await Promise.all(['browser','runtime','test-artifacts'].map(f=>import('./'+f+'.mjs'))),shots=testArtifacts('look-'+path.basename(dir)),pkg=path.join(dir,JSON.parse(fs.readFileSync(path.join(dir,'adventure.json'),'utf8').replace(/^\uFEFF/,'')).id+'.bwb');
 const d=await launch(buildRuntime(path.join(shots,'runtime.html')).out+'?test',{shots,pkg});await d.rest(1200);for(const f of await lookSheets(d,dir,shots))console.log('SHEET '+f);await d.close();
 const l=checkLooked(dir);console.log(l.length?l.map(s=>'LOOK  '+s).join('\n')+'\n'+ASK:'Every room has been looked at');process.exit(0);
}
