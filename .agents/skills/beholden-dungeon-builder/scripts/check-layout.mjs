// Names furniture that stands in other furniture, blocks a door or lies outside its room.
//   node check-layout.mjs <dungeon-folder>
// It reads the objects and placements of room.json. What it names are questions: look at each one.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const HERE=path.dirname(fileURLToPath(import.meta.url)),read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
// lies flat, hangs on a wall or stands on a table
const FLAT=/rug|carpet|window|door|torch|sign|awning|tree|bush|fern|flowers|pelt|glass|bread|platter|cuttingBoard|cheese|candle|lamp|tankard|bottles|scale|tray|cards|puddle|scatter|inlay/i;
export function checkLayout(dir){
 const out=[],index=path.join(dir,'adventure.json');if(!fs.existsSync(index))return out;
 const cfg=read(index),man=new Map(read(path.join(HERE,'../library/manifest.json')).assets.map(a=>[a.id,a])),floors=new Map();
 for(const r of cfg.rooms||[]){const f=path.join(dir,'rooms',r.id,'room.json');if(!fs.existsSync(f))continue;const d=read(f);
  if(!floors.has(r.floor))floors.set(r.floor,{pieces:[],doors:[]});const F=floors.get(r.floor),rects=d.shape||(d.area?[d.area]:[]);
  if((d.art||[]).some(a=>a.pass==='furniture'))out.push(`${r.id}: furniture is painted by a script; declare it in room.json, or it can neither burn nor be checked`);
  for(const o of[...(d.objects||[]),...(d.placements||[])]){
   if(o.kind==='door'){F.doors.push({...o,room:r.id});continue}
   const a=man.get(o.asset),p=o.options||{};if(!a||o.part||FLAT.test(o.asset))continue;
   let[w,h]=o.size||a.footprint||a.dimensions;if(!o.size){if(p.r)w=h=p.r*2;else if(p.size)w=h=p.size;else{if(p.w)w=p.w;if(p.d||p.h)h=p.d||p.h}if(/^(chair|stool)$/.test(o.asset))w=h=40}
   w*=o.scale||1;h*=o.scale||1;if(Math.abs(Math.sin(o.rot||0))>.7)[w,h]=[h,w];
   F.pieces.push({name:`${r.id}: ${o.name||o.asset} (${o.x}, ${o.y})`,x0:o.x-w/2,y0:o.y-h/2,x1:o.x+w/2,y1:o.y+h/2,w,h,hollow:!!p.corner});
   if(rects.length&&!rects.some(q=>o.x>=q[0]&&o.x<=q[0]+q[2]&&o.y>=q[1]&&o.y<=q[1]+q[3]))out.push(`${r.id}: ${o.name||o.asset} (${o.x}, ${o.y}) lies outside its room`);
  }}
 for(const{pieces,doors}of floors.values()){
  pieces.forEach((a,i)=>pieces.slice(i+1).forEach(b=>{if(a.hollow||b.hollow)return;const w=Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0),h=Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0);if(Math.min(w,h)>10)out.push(`${a.name} and ${b.name.replace(/^\w+: /,'')} stand in each other`)}));
  for(const d of doors){const v=Math.abs(Math.sin(d.rot||0))>.7,q=v?[d.x-77,d.y-26,d.x+77,d.y+26]:[d.x-26,d.y-77,d.x+26,d.y+77];
   for(const a of pieces)if(!a.hollow&&Math.min(a.x1,q[2])-Math.max(a.x0,q[0])>4&&Math.min(a.y1,q[3])-Math.max(a.y0,q[1])>4)out.push(`${a.name} is in the way of ${d.name||d.id}`)}
 }
 return out;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){const l=checkLayout(path.resolve(process.argv[2]||'.'));console.log(l.length?l.map(s=>'LOOK  '+s).join('\n'):'Nothing overlaps, no door is blocked')}
