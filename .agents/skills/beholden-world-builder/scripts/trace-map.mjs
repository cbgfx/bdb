// Map import: traces a battle-map image into geometry a dungeon can paint, so the finished page shows only its own
// procedural artwork, never the image. The image is read in the browser; nothing is uploaded or embedded.
//   node trace-map.mjs <map.jpg|png> --square <pixels per 5-ft square> [--areas seeds.json [--margin squares]] [--out folder]
// Writes to the folder (default: beside the image, <name>-trace/):
//   geometry.json  size:[w,h] in map units (60 a square); loops of [x,y] points for each class: inside (everything that
//                  is not rock), water, tint, sand. Loops wind with the inside on the left, so a Path2D of all of a
//                  class's loops fills correctly, holes included.
//   areas.json     with --areas: each area grown from its seed through open ground (never through rock), as rectangles
//                  of whole squares, ready for a room's shape, reaching --margin squares (default 2) into the rock around it. seeds.json: [{"id":"5","x":1234,"y":567,"note":"..."}] ("water":true keeps a seed in water),
//                  x and y in image pixels on the area's open ground. Seeds sharing an id make one area.
//                  Each area keeps label (the seed as given) and at (where it starts: the seed moved onto open ground or water).
//   overlay.png    the traced outlines (and areas) over the image, to check against the original square by square.
// Classes are decided per cell (a fifth of a square) by colour; CLASSES below suits maps with dark grey rock, coloured
// floors and blue water. Adjust it for maps painted differently, then check overlay.png.
import fs from'node:fs';import os from'node:os';import path from'node:path';import{launch}from'./browser.mjs';
const arg=(k,d)=>{const i=process.argv.indexOf(k);return i>0?process.argv[i+1]:d},img=process.argv[2];
if(!img||!arg('--square'))throw Error('Usage: node trace-map.mjs <image> --square <pixels per square> [--areas seeds.json [--margin squares]] [--out folder]');
const square=+arg('--square'),cell=square/5,unit=60/square,out=arg('--out',img.replace(/\.[^.]+$/,'')+'-trace'),seedFile=arg('--areas');
// r,g,b of a cell's average colour -> class: 0 rock, 1 floor, 2 water, 3 tint (a coloured floor), 4 sand
const CLASSES=`(r,g,b)=>{const mx=Math.max(r,g,b),mn=Math.min(r,g,b),br=(r+g+b)/3;
 if(g>r+18&&b>r+12)return 2;if(b>g+8&&r>g+4)return 3;if(br>95&&r>b+20)return 4;if(mx-mn<=7&&br<50)return 0;return 1}`;
fs.mkdirSync(out,{recursive:true});
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'bwb-trace-')),page=path.join(tmp,'trace.html'),ext=path.extname(img).slice(1).toLowerCase().replace('jpg','jpeg');
fs.writeFileSync(page,`<!DOCTYPE html><body><script>const im=new Image();im.onload=()=>{const W=Math.round(im.width/${cell}),H=Math.round(im.height/${cell}),c=document.createElement('canvas');c.width=W;c.height=H;
 const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(im,0,0,W,H);const d=x.getImageData(0,0,W,H).data,k=${CLASSES};let s='';for(let i=0;i<d.length;i+=4)s+=k(d[i],d[i+1],d[i+2]);
 const p=document.createElement('canvas');p.width=Math.min(1400,im.width);p.height=Math.round(im.height*p.width/im.width);p.getContext('2d').drawImage(im,0,0,p.width,p.height);
 window.out={W,H,iw:im.width,ih:im.height,grid:s,preview:p.toDataURL('image/png')};window.done=true};im.src='data:image/${ext};base64,${fs.readFileSync(img).toString('base64')}';</script>`);
const d=await launch(page,{ready:'window.done===true'});const R=JSON.parse(await d.ev('JSON.stringify(out)'));await d.close();fs.rmSync(tmp,{recursive:true,force:true});
const{W,H}=R,G=Uint8Array.from(R.grid,c=>+c);
// clean up: specks (labels, grid lines, decorations) become what surrounds them
function components(test,fn){const seen=new Uint8Array(W*H);for(let i=0;i<W*H;i++)if(!seen[i]&&test(G[i])){const q=[i],c=[];seen[i]=1;while(q.length){const j=q.pop();c.push(j);const x=j%W,y=j/W|0;for(const n of[x>0&&j-1,x<W-1&&j+1,y>0&&j-W,y<H-1&&j+W])if(n!==false&&!seen[n]&&test(G[n])){seen[n]=1;q.push(n)}}fn(c)}}
components(v=>v!==0,c=>{if(c.length<30)for(const j of c)G[j]=0});                         // open-ground specks in rock: rock
components(v=>v===0,c=>{if(c.length<12)for(const j of c)G[j]=1});                         // rock specks in a cave: floor
for(const k of[2,3,4])components(v=>v===k,c=>{if(c.length<10){const s=new Set(c),n=[0,0,0,0,0];for(const j of c){const x=j%W,y=j/W|0;for(const m of[x>0&&j-1,x<W-1&&j+1,y>0&&j-W,y<H-1&&j+W])if(m!==false&&!s.has(m))n[G[m]]++}let b=1;for(const q of[1,2,3,4])if(q!==k&&n[q]>n[b])b=q;for(const j of c)G[j]=b}});
// outlines: the edges between cells in and out, joined into loops with the inside on the left, then smoothed and thinned
function loops(test){
 const inn=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&test(G[y*W+x]),next=new Map(),key=(x,y)=>x+','+y,add=(a,b)=>{const k=key(...a);(next.get(k)||next.set(k,[]).get(k)).push(b)};
 for(let y=0;y<=H;y++)for(let x=0;x<=W;x++){
  if(inn(x,y)!==inn(x,y-1))inn(x,y)?add([x+1,y],[x,y]):add([x,y],[x+1,y]);           // horizontal edge above cell x,y
  if(inn(x,y)!==inn(x-1,y))inn(x,y)?add([x,y],[x,y+1]):add([x,y+1],[x,y])}           // vertical edge left of cell x,y
 const res=[];for(const[k0,list]of next)while(list.length){const st=k0.split(',').map(Number);let a=st,dir=null;const pts=[st];
  for(;;){const l=next.get(key(...a));if(!l||!l.length)break;let i=0;if(l.length>1&&dir){const turn=b=>{const v=[b[0]-a[0],b[1]-a[1]];return dir[0]*v[1]-dir[1]*v[0]};i=l.findIndex(b=>turn(b)<0);if(i<0)i=0}
   const b=l.splice(i,1)[0];dir=[b[0]-a[0],b[1]-a[1]];a=b;if(a[0]===st[0]&&a[1]===st[1])break;pts.push(a)}
  if(pts.length>=4)res.push(pts)}
 // the cell edges are a staircase: straighten them first, then round the corners three times
 return res.map(p=>simplify(chaikin(chaikin(chaikin(simplify(p,.9)))),.12).map(([x,y])=>[Math.round(x*cell*unit*10)/10,Math.round(y*cell*unit*10)/10])).filter(p=>p.length>=3);
}
const chaikin=p=>p.flatMap((a,i)=>{const b=p[(i+1)%p.length];return[[a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]]});
function simplify(p,tol){const keep=new Uint8Array(p.length);keep[0]=keep[p.length-1]=1;const st=[[0,p.length-1]];
 while(st.length){const[a,b]=st.pop();let m=-1,md=tol;for(let i=a+1;i<b;i++){const[x,y]=p[i],[x1,y1]=p[a],[x2,y2]=p[b],L=Math.hypot(x2-x1,y2-y1)||1,dd=Math.abs((x2-x1)*(y1-y)-(x1-x)*(y2-y1))/L;if(dd>md){md=dd;m=i}}if(m>0){keep[m]=1;st.push([a,m],[m,b])}}
 return p.filter((_,i)=>keep[i])}
const geo={source:path.basename(img),square,size:[Math.round(R.iw*unit),Math.round(R.ih*unit)],inside:loops(v=>v!==0),water:loops(v=>v===2),tint:loops(v=>v===3),sand:loops(v=>v===4)};
fs.writeFileSync(path.join(out,'geometry.json'),JSON.stringify(geo));
// areas: every open cell goes to the nearest seed through open ground; then each area as rectangles of whole squares
let areas=null;
if(seedFile){const seeds=JSON.parse(fs.readFileSync(seedFile,'utf8')),ids=[...new Set(seeds.map(s=>s.id))],own=new Int16Array(W*H).fill(-1),q=[],wet=v=>v===2;
 for(const s of seeds){let j=Math.round(s.y/cell)*W+Math.round(s.x/cell);const ok=v=>s.water?v===2:v!==0,r=s.water?15:8;if(!ok(G[j])){let best=null,bd=1e9;for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const m=j+dy*W+dx;if(m>=0&&m<W*H&&ok(G[m])&&dx*dx+dy*dy<bd){bd=dx*dx+dy*dy;best=m}}if(best===null)throw Error('Seed '+s.id+' is not on '+(s.water?'water':'open ground'));j=best}own[j]=ids.indexOf(s.id);q.push(j);s.cell=j}
 // land grows through land and water through water, so a chamber on the shore does not take the river; then anything left (islets) joins its nearest area
 const grow=same=>{for(let h=0;h<q.length;h++){const j=q[h],x=j%W,y=j/W|0;for(const n of[x>0&&j-1,x<W-1&&j+1,y>0&&j-W,y<H-1&&j+W])if(n!==false&&own[n]<0&&G[n]!==0&&(!same||wet(G[n])===wet(G[j]))){own[n]=own[j];q.push(n)}}};
 grow(true);q.length=0;for(let j=0;j<W*H;j++)if(own[j]>=0)q.push(j);grow(false);
 const SW=Math.ceil(W/5),SH=Math.ceil(H/5),sq=new Int16Array(SW*SH).fill(-1);
 for(let sy=0;sy<SH;sy++)for(let sx=0;sx<SW;sx++){const n=new Map();for(let y=sy*5;y<Math.min(H,sy*5+5);y++)for(let x=sx*5;x<Math.min(W,sx*5+5);x++){const o=own[y*W+x];if(o>=0)n.set(o,(n.get(o)||0)+1)}let b=-1,bn=0;for(const[o,c]of n)if(c>bn){bn=c;b=o}sq[sy*SW+sx]=b}
 // then each area reaches into the rock around it, up to --margin squares (default 2), so revealing it shows its walls
 const margin=+arg('--margin',2);let front=[];for(let j=0;j<SW*SH;j++)if(sq[j]>=0)front.push(j);
 for(let m=0;m<margin;m++){const nx=[];for(const j of front){const x=j%SW,y=j/SW|0;for(const n of[x>0&&j-1,x<SW-1&&j+1,y>0&&j-SW,y<SH-1&&j+SW])if(n!==false&&sq[n]<0){sq[n]=sq[j];nx.push(n)}}front=nx}
 areas=ids.map((id,i)=>{const at=seeds.filter(s=>s.id===id),rects=[],used=new Uint8Array(SW*SH);let squares=0;for(let y=0;y<SH;y++)for(let x=0;x<SW;x++){if(sq[y*SW+x]!==i||used[y*SW+x])continue;let w=0;while(x+w<SW&&sq[y*SW+x+w]===i&&!used[y*SW+x+w])w++;let h=1;while(y+h<SH&&[...Array(w)].every((_,k)=>sq[(y+h)*SW+x+k]===i&&!used[(y+h)*SW+x+k]))h++;
   for(let yy=y;yy<y+h;yy++)for(let k=0;k<w;k++)used[yy*SW+x+k]=1;squares+=w*h;rects.push([x*60,y*60,w*60,h*60])}
  return{id,note:at.map(s=>s.note).join('; '),label:at.map(s=>[Math.round(s.x*unit),Math.round(s.y*unit)]),at:at.map(s=>[Math.round((s.cell%W+.5)*cell*unit),Math.round(((s.cell/W|0)+.5)*cell*unit)]),squares,shape:rects}});
 fs.writeFileSync(path.join(out,'areas.json'),JSON.stringify(areas))}
// overlay: the image, traced outlines, and each area's squares in its own colour with its id
{const tmp2=fs.mkdtempSync(path.join(os.tmpdir(),'bwb-trace-')),f=path.join(tmp2,'o.html');
 fs.writeFileSync(f,`<!DOCTYPE html><body><script>const G=${JSON.stringify(geo)},A=${JSON.stringify(areas)},im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d'),k=c.width/G.size[0];x.drawImage(im,0,0);x.scale(k,k);
  if(A)A.forEach((a,i)=>{x.fillStyle='hsla('+(i*137%360)+',80%,55%,.28)';for(const r of a.shape)x.fillRect(...r)});
  const draw=(L,col,w)=>{x.strokeStyle=col;x.lineWidth=w/k;for(const p of L){x.beginPath();p.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q));x.closePath();x.stroke()}};draw(G.inside,'#ff3030',2);draw(G.water,'#30d0ff',2);draw(G.tint,'#ff60ff',2);draw(G.sand,'#ffe070',1.5);
  if(A){x.font='bold '+(60)+'px sans-serif';x.textAlign='center';for(const a of A)for(const p of a.label){x.fillStyle='#000';x.fillText(a.id,p[0]+3,p[1]+3);x.fillStyle='#fff';x.fillText(a.id,...p)}}
  window.png=c.toDataURL('image/png');window.done=true};im.src='${R.preview}';</script>`);
 const o=await launch(f,{ready:'window.done===true'});fs.writeFileSync(path.join(out,'overlay.png'),Buffer.from((await o.ev('window.png')).split(',')[1],'base64'));await o.close();fs.rmSync(tmp2,{recursive:true,force:true})}
const pts=L=>L.reduce((a,p)=>a+p.length,0);
console.log(`Traced ${path.basename(img)}: ${geo.size.join(' x ')} units (${(R.iw/square).toFixed(1)} x ${(R.ih/square).toFixed(1)} squares). Loops (points): inside ${geo.inside.length} (${pts(geo.inside)}), water ${geo.water.length} (${pts(geo.water)}), tint ${geo.tint.length}, sand ${geo.sand.length}.`+(areas?` Areas: ${areas.length}, ${areas.reduce((a,b)=>a+b.shape.length,0)} rectangles.`:'')+`\nWritten to ${out}. Check overlay.png against the image.`);
