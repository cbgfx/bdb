// Finds what is in the wrong place: roofs that overlap, stand on a road or turn their back on it, pieces that stand in each other,
// anything in the way of a door, a stair or a road, torches nobody can put out. It reads room.json and runs the art scripts (site.mjs).
//   node check-layout.mjs <dungeon-folder>
// Every map test runs it, and every finding FAILS the test. Move the piece. Only when the finding is truly meant, write it down with its reason in
// <dungeon-folder>/layout.json:  {"accepted":[{"finding":"<the text, copied exactly>","why":"<what a player sees there and why it is right>"}]}
// The text holds the position, so a piece that moves is judged again.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {readSite} from './site.mjs';
const HERE=path.dirname(fileURLToPath(import.meta.url)),read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
// lies flat, hangs on a wall or stands on a table: never in the way
const FLAT=/rug|carpet|window|door|wallTorch|^torch$|sign|awning|flowers|fern|grass|pelt|glass|bread|platter|cuttingBoard|cheese|candle|candelabra|oilLamp|magicLamp|tankard|bottles|scale|tray|cards|puddle|scatter|inlay|conduit|stain|^skis$|snowshoes|net$|^rubble$|runner|dais|grille|vines|litter|moss|banner|tapestry|hanging|icicles|snowdrift|arrowSlit|frame|crack|web|bone|papers|books|chalk|rune|circle|platform|bridge|murderHole/i;
const PLANT=/tree|willow|birch|bush|pine|shrub|brambles|reeds|livingRoots/i,ROOF=/roof$/i,LIGHT=new Set(['brazier','candelabra','fireBowl','lantern','magicLamp','oilLamp','pricketStand','standingTorch','torch','wallTorch','stemLamp']);
const SEAT=/^(chair|stool|elvenChair)$|chair$|stool$/i,TOP=/table|desk|counter|stall|shelf|shelves|cabinet|bench|case$/i,HEAP=/stall|sack|crate|barrel|basket|cask|butt$|coal|firewood|logs|hay|rubble|jars|bales|net$|bloodstain/i;
const KNOWN=new Set(['rot','scale','v','unique','shadow','cast','size','reuse']);
/* ---- geometry: every piece is a convex outline, so a turned house is measured as it stands ---- */
const at=(m,[x,y])=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]],turned=(x,y,w,h,rot=0,m=[1,0,0,1,0,0])=>{const c=Math.cos(rot),s=Math.sin(rot);return[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([u,v])=>at(m,[x+u*c-v*s,y+u*s+v*c]))};
const round=(x,y,r,m)=>Array.from({length:12},(_,i)=>at(m||[1,0,0,1,0,0],[x+Math.cos(i*Math.PI/6)*r,y+Math.sin(i*Math.PI/6)*r]));
/* how deep two outlines reach into each other: 0 or less when they do not touch */
function depth(a,b){let least=Infinity;for(const[p,q]of[[a,b],[b,a]])for(let i=0;i<p.length;i++){const[x,y]=p[i],[X,Y]=p[(i+1)%p.length],l=Math.hypot(X-x,Y-y);if(l<.01)continue;const nx=(Y-y)/l,ny=(x-X)/l,s=o=>o.map(v=>v[0]*nx+v[1]*ny),A=s(p),B=s(q);least=Math.min(least,Math.min(Math.max(...A),Math.max(...B))-Math.max(Math.min(...A),Math.min(...B)));if(least<=0)return least}return least}
const middle=p=>[p.reduce((s,v)=>s+v[0],0)/p.length,p.reduce((s,v)=>s+v[1],0)/p.length];
const pieces=(pts,w)=>pts.slice(1).map((b,i)=>{const a=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return l<1?null:{core:turned((a[0]+b[0])/2,(a[1]+b[1])/2,l,w/2,Math.atan2(b[1]-a[1],b[0]-a[0])),poly:turned((a[0]+b[0])/2,(a[1]+b[1])/2,l,w,Math.atan2(b[1]-a[1],b[0]-a[0])),a,b,angle:Math.atan2(b[1]-a[1],b[0]-a[0])}}).filter(Boolean);
const toLine=([x,y],{a,b})=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)};
/* the widest way left past a piece on a stretch of road */
function roomBeside(poly,{a,b,poly:strip},w){if(depth(poly,strip)<=0)return Infinity;const l=Math.hypot(b[0]-a[0],b[1]-a[1]),s=poly.map(p=>((p[0]-a[0])*-(b[1]-a[1])+(p[1]-a[1])*(b[0]-a[0]))/l);return Math.max(Math.min(...s)+w/2,w/2-Math.max(...s))}
/* the angle between two directions when a quarter turn makes no difference, in degrees */
const skew=(a,b)=>{const q=Math.PI/2,d=((a-b)%q+q)%q;return Math.min(d,q-d)*180/Math.PI};
/* how far two pieces may share ground before it looks wrong: heaped goods lean on each other, a seat slides under a table, small things stand on it */
const narrow=p=>Math.min(...p.map((a,i)=>{const n=[a,p[(i+1)%p.length]];const l=Math.hypot(n[1][0]-n[0][0],n[1][1]-n[0][1]);return l<1?Infinity:p.length>4?l*3.8:l}));
function clash(a,b){
 if(a.id==='hearth'&&b.id==='hearth')return false;
 const d=depth(a.poly,b.poly);if(d<=8)return false;
 for(const[s,t]of[[a,b],[b,a]]){if(SEAT.test(s.id)&&TOP.test(t.id)&&!inside(s.at,t.poly))return false;if(TOP.test(t.id)&&!SEAT.test(s.id)&&inside(s.at,t.poly)&&narrow(s.poly)<narrow(t.poly)*.9)return false}
 return d>Math.max(14,Math.min(narrow(a.poly),narrow(b.poly))*(HEAP.test(a.id)||HEAP.test(b.id)?.5:.3))}
const inside=([x,y],p)=>{let s=0;for(let i=0;i<p.length;i++){const[a,b]=p[i],[c,d]=p[(i+1)%p.length],k=(c-a)*(y-b)-(d-b)*(x-a);if(k*s<0)return false;if(k)s=k}return true};
function sizeOf(a,o,part){let[w,h]=part?a.components?.find(c=>c.id===part)?.dimensions||a.dimensions:a.footprint||a.dimensions.map(v=>v*.9);   // a piece without a footprint has a margin for its shadow round it
 if(o.r)w=h=o.r*2;else if(typeof o.size==='number')w=h=o.size;else{if(o.w)w=o.w;if(o.l&&!o.w)w=o.l;if(o.d||o.h)h=o.d||o.h}if(/^(chair|stool)$/.test(a.id))w=h=40;const k=o.scale||1;return[w*k,h*k]}

export function findLayout(dir){
 const site=fs.existsSync(path.join(dir,'adventure.json'))?readSite(dir):null;if(!site)return[];
 const man=new Map(read(path.join(HERE,'../library/manifest.json')).assets.map(a=>[a.id,a])),out=[...site.problems],R=Math.round;
 for(const f of site.floors){
  const F=site.floors.length>1?f.id+': ':'',rooms=site.rooms.filter(r=>r.floor===f.id),things=[],roofs=[],doors=[],stairs=[],roads=[],walls=[],masses=[],lights=[];let paved=0;
  const add=(id,name,x,y,rot,o,m,where,part)=>{
   const a=man.get(id);if(!a)return;const q=at(m,[x,y]),turn=(rot||0)+Math.atan2(m[1],m[0]),label=`${name} (${R(q[0])}, ${R(q[1])})`;
   if(a.type==='prop'&&Object.keys(a.parameters||{}).length)for(const k of Object.keys(o))if(!KNOWN.has(k)&&!Object.hasOwn(a.parameters,k))out.push(`${F}${label}: ${id} has no option "${k}", so it does nothing. It knows ${Object.keys(a.parameters).join(', ')}`);
   if(LIGHT.has(id)&&!part)lights.push({id,label,at:q});
   if(part||FLAT.test(id))return;const[w,h]=sizeOf(a,o),k=Math.hypot(m[0],m[1]);
   if(ROOF.test(id)){roofs.push({label,poly:o.r?round(q[0],q[1],o.r):turned(q[0],q[1],(w+16)*k,(h+16)*k,turn),turn,round:!!o.r||id==='conicalRoof',at:q});return}
   things.push({id,label,poly:o.r&&!PLANT.test(id)?round(q[0],q[1],o.r*(o.scale||1)*k):turned(q[0],q[1],w*k,h*k,turn),plant:PLANT.test(id),hollow:!!o.corner,where,at:q})};
  for(const r of rooms){
   const zone=r.shape||(r.area?[r.area]:[]),raw=r;
   for(const o of raw.objects||[]){if(o.kind==='door'||/^(secretDoor|gate)$/.test(o.kind||'')){doors.push({name:o.name||o.id,x:o.x,y:o.y,rot:o.rot||0,room:r.id});continue}if(o.kind==='window'||o.kind==='wall'||!Number.isFinite(o.x))continue;
    add(o.asset,o.name||o.asset,o.x,o.y,o.rot,o.options||{},[1,0,0,1,0,0],r.id,o.part)}
   for(const l of r.lamps||[])lights.push({lamp:!!(l.flame||l.name),steady:!(l.flame||l.name),at:[l.x,l.y]});
   for(const a of r.assemblies||[])things.push({id:'hearth',label:`${a.name||'Hearth'} (${a.x}, ${a.y})`,poly:turned(a.x,a.y,a.w||150,a.d||70,a.rot),at:[a.x,a.y],where:r.id});
   for(const m of r.mechanisms||[])if(m.type==='lights'){for(const l of m.lights||[])lights.push({lamp:true,at:[l.x,l.y]});const n=(m.lights||[]).filter(l=>l.flame).length;if(n>1)out.push(`${F}${r.id}: "${m.name||m.id}" switches ${n} flames with one click. Give the room lamps:[{x,y,flame:true}] instead: each can then be put out by itself`)}
   if(zone.length)for(const o of raw.objects||[])if(o.kind!=='door'&&o.kind!=='window'&&o.kind!=='wall'&&Number.isFinite(o.x)&&!zone.some(q=>o.x>=q[0]-1&&o.x<=q[0]+q[2]+1&&o.y>=q[1]-1&&o.y<=q[1]+q[3]+1))out.push(`${F}${r.id}: ${o.name||o.asset} (${o.x}, ${o.y}) lies outside its room`);
  }
  for(const n of f.notes){
   if(n.kind==='prop')add(n.name,n.name,n.x,n.y,n.o.rot,n.o,n.m,n.source);
   else if(n.kind==='part')add(n.name,n.name,n.x,n.y,n.o.rot,n.o,n.m,n.source,n.part);
   else if(n.kind==='stair'){const q=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(p=>at(n.m,p)),top=n.y-n.h,body=n.name==='stairs'?q(n.x,top+24,n.w,n.h):q(n.x-9,top,n.w+18,n.h);
    const low=n.name==='stairs'?n.y+24:n.y;stairs.push({label:`${n.name} (${R(middle(body)[0])}, ${R(middle(body)[1])})`,poly:body,foot:n.down?q(n.x+6,top-60,n.w-12,58):q(n.x+6,low+2,n.w-12,58),end:n.down?'top':'foot'})}
   else if(n.kind==='road'){const pts=n.pts.map(p=>at(n.m,p)),out=([x,y])=>x<30||y<30||x>f.w-30||y>f.h-30;roads.push({label:n.name,w:n.w,through:out(pts[0])||out(pts.at(-1)),parts:pieces(pts,n.w)})}
   else if(n.kind==='mass')masses.push({label:n.name,poly:n.name==='castleWall'?pieces([n.a,n.b].map(p=>at(n.m,p)),n.w)[0].poly:n.r?round(n.x,n.y,n.r,n.m):turned(n.x,n.y,n.w,n.h,0,n.m)});
   else if(n.kind==='wall')walls.push(...pieces(n.closed?[...n.pts,n.pts[0]]:n.pts,24));
   else if(n.kind==='paving')paved+=Math.max(0,Math.min(f.w,n.x+n.w)-Math.max(0,n.x))*Math.max(0,Math.min(f.h,n.y+n.h)-Math.max(0,n.y));
  }
  // roofs
  roofs.forEach((a,i)=>{for(const b of roofs.slice(i+1))if(depth(a.poly,b.poly)>3)out.push(`${F}${a.label} and ${b.label} overlap: two houses cannot share the same ground`);
   for(const b of things)if(!b.plant&&depth(a.poly,b.poly)>6)out.push(`${F}${b.label} stands under ${a.label}`);
   for(const b of masses)if(depth(a.poly,b.poly)>3)out.push(`${F}${a.label} stands in the ${b.label}`);
   if(walls.some(w=>depth(a.poly,w.poly)>10&&!inside(middle(w.poly),a.poly)))out.push(`${F}${a.label} cuts through a wall`);
   for(const r of roads)if(r.parts.some(p=>depth(a.poly,p.poly)>4))out.push(`${F}${a.label} stands on the ${r.label} that passes it`)});
  // a settlement: houses stand along streets
  if(roofs.length>=4){
   const lines=roads.flatMap(r=>r.parts.map(p=>({...p,w:r.w})));
   if(!lines.length)out.push(`${F}${roofs.length} houses and no street. Give the streets once and use street(L,STREETS) and streetHouses(L,STREETS): the houses line up by themselves`);
   else for(const a of roofs)if(!a.round){const near=lines.map(l=>({l,d:toLine(a.at,l)})).sort((x,y)=>x.d-y.d)[0],off=skew(a.turn,near.l.angle),beside=roofs.some(b=>b!==a&&!b.round&&Math.hypot(b.at[0]-a.at[0],b.at[1]-a.at[1])<420&&lines.some(l=>toLine(b.at,l)<toLine(a.at,l)&&skew(b.turn,l.angle)<=12)&&skew(a.turn,b.turn)<=12);
    if(off>12&&!beside)out.push(`${F}${a.label} is turned ${R(off)} degrees away from its street. Houses line up with the street, give or take 10 degrees`);
    if(near.d-near.l.w/2>560)out.push(`${F}${a.label} stands ${R((near.d-near.l.w/2)/60)} squares from the nearest street: nobody could reach it`)}
   if(paved>f.w*f.h*.45)out.push(`${F}paving covers ${R(100*paved/f.w/f.h)}% of the floor. A town stands on trodden earth and grass; pave what someone would have paid for`);
  }
  // furniture
  things.forEach((a,i)=>things.slice(i+1).forEach(b=>{if(a.hollow||b.hollow||a.plant||b.plant)return;if(clash(a,b))out.push(`${F}${a.label} and ${b.label} stand in each other`)}));
  const solid=things.filter(t=>!t.hollow);
  for(const d of doors){const zone=turned(d.x,d.y,52,154,d.rot);
   for(const a of[...solid,...roofs])if(depth(a.poly,zone)>12)out.push(`${F}${a.label} is in the way of ${d.name}`);
   for(const s of stairs)if(depth(s.poly,turned(d.x,d.y,60,158,d.rot))>4)out.push(`${F}${s.label} begin right at ${d.name}. Leave 5 ft of floor between a door and a stair`)}
  for(const s of stairs){for(const a of solid)if(depth(a.poly,s.poly)>8||depth(a.poly,s.foot)>8)out.push(`${F}${a.label} blocks the ${s.end} of the ${s.label}`);
   if(walls.some(w=>depth(w.poly,s.foot)>14))out.push(`${F}the ${s.end} of the ${s.label} runs into a wall`)}
  // a road that leaves the map keeps its middle half empty; a lane or yard inside the map keeps at least one square to walk
  for(const r of roads)for(const a of solid)if(!a.plant&&!/bridge|boat|cart|wagon|sled/i.test(a.id)&&r.parts.some(p=>r.through?depth(a.poly,p.core)>4:roomBeside(a.poly,p,r.w)<48))out.push(`${F}${a.label} blocks the ${r.label}${r.through?': keep the middle half of every road empty':''}`);
  // a piece stuck in a wall
  for(const a of solid)if(!a.plant&&!/^(hearth|leverBase|hippedRoof)$/.test(a.id)&&walls.some(w=>depth(a.poly,w.poly)>18))out.push(`${F}${a.label} is stuck in a wall`);
  // every fixture works
  const lamps=lights.filter(l=>l.lamp);for(const l of lights)if(!l.lamp&&!l.steady&&!lamps.some(q=>Math.hypot(q.at[0]-l.at[0],q.at[1]-l.at[1])<90))out.push(`${F}${l.label} gives light nobody can put out. Add it to the room's lamps: {"x":${R(l.at[0])},"y":${R(l.at[1])},"flame":true}; a lamp of glass takes "name":"..." instead of the flame`);
 }
 return[...new Set(out)];
}
/* what still has to be moved, what was accepted, and what is wrong with layout.json itself */
export function checkLayout(dir){
 const found=findLayout(dir),file=path.join(dir,'layout.json');let accepted=[];const bad=[];
 if(fs.existsSync(file)){accepted=read(file).accepted;if(!Array.isArray(accepted)){bad.push('layout.json needs {"accepted":[...]}');accepted=[]}}
 for(const a of accepted){if(typeof a?.finding!=='string'||typeof a.why!=='string'||a.why.trim().length<12)bad.push('layout.json: every accepted finding needs its exact text and a real reason');else if(!found.includes(a.finding))bad.push(`layout.json accepts something that is no longer there; delete it: ${a.finding}`)}
 const meant=accepted.filter(a=>typeof a?.why==='string'&&a.why.trim().length>=12);
 return{wrong:[...found.filter(s=>!meant.some(a=>a.finding===s)),...bad],accepted:meant.filter(a=>found.includes(a.finding))};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){const{wrong,accepted}=checkLayout(path.resolve(process.argv[2]||'.'));for(const a of accepted)console.log(`ACCEPTED  ${a.finding}   because: ${a.why}`);console.log(wrong.length?wrong.map(s=>'WRONG  '+s).join('\n')+`\n\n${wrong.length} to put right`:'Everything stands where it should');process.exit(wrong.length?1:0)}
