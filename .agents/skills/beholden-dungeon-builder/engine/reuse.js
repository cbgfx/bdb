/* ============================================================================
   REUSE  (engine/reuse.js): small fixed libraries of reusable artwork.
   Repeated scenery (rocks, floor slabs, wall blocks, plants, fungi, common props)
   is painted a few times by its own generator, colour and material together, and
   then placed: turned, scaled and mirrored where that keeps the light right.
     reusable(name, kind)            declare a kind (the library does this)
     stamp(L, name, x, y, o)         place one, picked at random from its variants
     groundTexture(name, size, make) a seamless square of ground, painted once
     fillTexture(L, path, t, o)      fill a shape with it, colour and material
   Variants are made on first use, at full detail (2 pixels a unit), each from its
   own seed, so a kind a dungeon never places costs nothing and every tile of a
   large floor shows the same artwork. A kind's cast shadow is kept apart from its
   artwork and always falls the same way, so a turned rock still has its shadow
   below and to the right.
   The library's look is ink outline and flat colour. Only a kind that sets finish: 0 to 1 gets the soft painted finish
   (paintedFinish below) and the richer cloth and metal of L.fine (engine/paint.js); the royal set does.
   L.reuse: the library's ground, walls and props use reusable artwork. On by
   default on every floor; reuse:false on a floor turns it off, reuse:true turns it on
   for a single room without floors. Off, every function paints exactly as before.
   ========================================================================== */
const REUSE={kinds:{},sets:new Map(),tex:new Map(),resident:new Map(),bytes:0,ms:0,made:0,evicted:0,budget:64*1048576,limit:512};
function touchReuse(key,entry){
 const hit=REUSE.resident.get(key);
 if(hit)REUSE.resident.delete(key);
 if(entry){
  if(hit){hit.release();REUSE.bytes-=hit.bytes}
  REUSE.resident.set(key,entry);REUSE.bytes+=entry.bytes;
 }else if(hit)REUSE.resident.set(key,hit);
 while(REUSE.bytes>REUSE.budget||REUSE.resident.size>REUSE.limit){
  const [old,record]=REUSE.resident.entries().next().value;
  REUSE.resident.delete(old);record.release();REUSE.bytes-=record.bytes;REUSE.evicted++;
 }
}
/* kind: n variants; box = size in units ([w,h] or one number), with room for outline and shadow;
   make(L,o,i) paints variant i around 0,0 (dropShadow and castShadow go to the shadow layer);
   turn = random turn either way in radians (TAU: any way); vary = random scale either way (.1 = 10%);
   mirror = may be flipped left to right; shade = [dx,dy] or o=>[dx,dy], where the shadow falls in world units;
   size = o=>scale for an option such as a radius; key = o=>the options that change the artwork (default: all but rot and scale) */
function reusable(name,k){REUSE.kinds[name]=Object.assign({n:6,box:100,turn:0,vary:0,mirror:false,shade:[2,6]},k)}
/* shadow only, on the shadow layer, no offset: blur is its spread in units */
function castShadow(L,p,blur,c='#000d'){const s=L.s;if(!s)return;s.save();s.filter=`blur(${blur*s.canvas.q}px)`;s.fillStyle=c;s.fill(p);s.restore()}
const CPU={willReadFrequently:true};   // made on the processor, exactly as the tiles are painted
/* the finished pixels in an ordinary canvas: Chrome draws from one ten times faster than from a processor canvas, and the
   same every time (drawing from a canvas still being painted can round differently) */
const settled=(c,b=[0,0,c.width,c.height])=>{const o=document.createElement('canvas');o.width=b[2];o.height=b[3];o.getContext('2d').putImageData(c.getContext('2d',CPU).getImageData(...b),0,0);return o};
/* the painted part of same-sized canvases, in pixels with one to spare: [x,y,w,h], or null. Variants keep only this,
   since drawing transparent margins costs as much as drawing paint (in Firefox above all) */
function paintedBox(cs){const W=cs[0].width,H=cs[0].height;let x0=W,y0=H,x1=-1,y1=-1;
 for(const c of cs){const d=c.getContext('2d',CPU).getImageData(0,0,W,H).data;for(let y=0;y<H;y++)for(let x=0,r=y*W*4+3;x<W;x++,r+=4)if(d[r]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
 if(x1<0)return null;x0=Math.max(0,x0-1);y0=Math.max(0,y0-1);return[x0,y0,Math.min(W,x1+2)-x0,Math.min(H,y1+2)-y0]}
const hashText=t=>{let h=2166136261;for(let i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),16777619);return h|0};
const boxOf=(K,o)=>{const b=typeof K.box==='function'?K.box(o):K.box;return typeof b==='number'?[b,b]:b};
const canonicalArtworkOptions=o=>JSON.stringify(o,(_,v)=>{
 if(!v||Array.isArray(v)||Object.getPrototypeOf(v)!==Object.prototype)return v;
 return Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]]));
});
function keyOf(K,name,o){const c=K.key?K.key(o):Object.fromEntries(Object.entries(o).filter(([k])=>k!=='rot'&&k!=='scale'&&k!=='v'));return name+':'+canonicalArtworkOptions(c)}
/* THE PAINTED FINISH, given to a kind that sets finish, once its own painter is done (colour only; outline, material and size stay).
   Each inked shape is rounded: lit from the upper left, darker toward its outline and lower right. Fine brush strokes follow the
   grain and the edges. Glowing parts stay clean, metal gets more contrast. k: strength; dir: how much of the light has a direction
   (less for pieces that are turned any way). A picture painted directly on a floor (reuse off) never passes here */
function boxBlur(src,w,h,r){r=Math.max(1,r|0);const t=new Float32Array(src.length),o=new Float32Array(src.length),n=2*r+1;
 for(let y=0;y<h;y++){let s=0;const q=y*w;for(let x=-r;x<=r;x++)s+=src[q+Math.min(w-1,Math.max(0,x))];for(let x=0;x<w;x++){t[q+x]=s/n;s+=src[q+Math.min(w-1,x+r+1)]-src[q+Math.max(0,x-r)]}}
 for(let x=0;x<w;x++){let s=0;for(let y=-r;y<=r;y++)s+=t[Math.min(h-1,Math.max(0,y))*w+x];for(let y=0;y<h;y++){o[y*w+x]=s/n;s+=t[Math.min(h-1,y+r+1)*w+x]-t[Math.max(0,y-r)*w+x]}}
 return o}
function paintedFinish(L,[bx,by,w,h],k=1,dir=1){
 if(w<4||h<4||!(k>0))return;
 const A=L.a.getImageData(bx,by,w,h),d=A.data,M=L.m.getImageData(bx,by,w,h).data,N=w*h,lum=new Float32Array(N),D=new Float32Array(N),H=new Float32Array(N);
 for(let i=0,p=0;i<N;i++,p+=4){const l=d[p]*.3+d[p+1]*.55+d[p+2]*.15;lum[i]=l;H[i]=M[p]*(M[p+3]/255);D[i]=d[p+3]<90||(l<30&&d[p+3]>150)?0:1e3}
 // distance to the nearest ink line or edge, then a rounded profile over the first units
 const s2=1.414;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;let v=D[i];if(!v)continue;if(!x||!y||x===w-1||y===h-1){D[i]=1;continue}v=Math.min(v,D[i-1]+1,D[i-w]+1,D[i-w-1]+s2,D[i-w+1]+s2);D[i]=v}
 for(let y=h-2;y>0;y--)for(let x=w-2;x>0;x--){const i=y*w+x;let v=D[i];if(!v)continue;D[i]=Math.min(v,D[i+1]+1,D[i+w]+1,D[i+w+1]+s2,D[i+w-1]+s2)}
 const reach=13;let P=new Float32Array(N);for(let i=0;i<N;i++){const u=1-Math.min(1,D[i]/reach);P[i]=Math.sqrt(1-u*u)}P=boxBlur(boxBlur(P,w,h,2),w,h,2);
 // how rounded its surroundings are: a thin blade is compared with itself, so it does not turn dark
 const cover=new Float32Array(N);for(let i=0;i<N;i++)cover[i]=D[i]>0?1:0;const near=boxBlur(P,w,h,9),C=boxBlur(cover,w,h,9);
 const HB=boxBlur(boxBlur(H,w,h,3),w,h,3),LB=boxBlur(lum,w,h,1);
 // which way the strokes run: along the grain and the edges (structure tensor of the brightness)
 const jx=new Float32Array(N),jy=new Float32Array(N),jz=new Float32Array(N),noise=new Float32Array(N);
 for(let i=0;i<N;i++)noise[i]=R();
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,gx=LB[i+1]-LB[i-1],gy=LB[i+w]-LB[i-w];jx[i]=gx*gx;jy[i]=gy*gy;jz[i]=gx*gy}
 const X=boxBlur(jx,w,h,5),Y=boxBlur(jy,w,h,5),Z=boxBlur(jz,w,h,5);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,p=i*4;if(d[p+3]<8)continue;const glow=M[p+2]/255,shine=M[p+1]/255,on=(1-Math.min(1,glow*2.2))*k;if(on<=.02)continue;
  const x0=x?i-1:i,x1=x<w-1?i+1:i,y0=y?i-w:i,y1=y<h-1?i+w:i;
  const form=-((P[x1]-P[x0])*.75+(P[y1]-P[y0]))*-1,rel=((HB[x1]-HB[x0])*.75+(HB[y1]-HB[y0]))/255;
  let v=dir*(form*1.55+rel*1.8)+(P[i]-Math.min(.72,near[i]/Math.max(.05,C[i])*.9))*.34*(1.35-.35*dir);
  const a=.5*Math.atan2(2*Z[i],X[i]-Y[i])+Math.PI/2,cx=Math.cos(a),cy=Math.sin(a);let s=0,n=0;
  for(let q=-6;q<=6;q++){const u=Math.round(x+cx*q),t=Math.round(y+cy*q);if(u<0||t<0||u>=w||t>=h)continue;s+=noise[t*w+u];n++}
  if(D[i]>0)v+=(s/n-.5)*(shine>.55?.42:.72);
  v=Math.max(-.62,Math.min(.5,v*(shine>.55?1.3:1)))*on;
  if(v>0){v*=.8;d[p]+=(255-d[p])*v*.62+d[p]*v*.3;d[p+1]+=(236-d[p+1])*v*.52+d[p+1]*v*.3;d[p+2]+=(200-d[p+2])*v*.42+d[p+2]*v*.26}
  else{const m=1+v;d[p]=d[p]*m+16*-v;d[p+1]=d[p+1]*m*(1+v*.1)+7*-v;d[p+2]=d[p+2]*(1+v*.86)+20*-v}}
 L.a.putImageData(A,bx,by);
}
/* variant i of a kind with options o: {a, m, box, s (shadow, or null), sbox, w, h}, trimmed to what was painted. Made once, never during the random sequence of a map */
function variant(name,o,i){
 const K=REUSE.kinds[name];if(!K)throw Error('No reusable artwork called '+name);
 if(!Number.isInteger(i)||i<0||i>=K.n)throw RangeError('Variant outside the registered artwork set: '+name);
 const key=keyOf(K,name,o),entry=JSON.stringify(['variant',key,i]);let set=REUSE.sets.get(key);if(!set)REUSE.sets.set(key,set=[]);if(set[i]){touchReuse(entry);return set[i]}
 const t=performance.now(),wasQ=Q,wasSeed=seed,rec=STAMPS.rec;let [w,h]=boxOf(K,o);
 Q=2;STAMPS.rec=null;let v,bytes;   // what is painted inside a picture is not placed on the floor
 try{for(let grown=0;!v;grown++){reseed(hashText(key)+i*7919);const L=layer(w,h,CPU),S=document.createElement('canvas');S.q=1;S.width=w;S.height=h;L.s=S.getContext('2d',CPU);L.s.lineJoin=L.s.lineCap='round';L.fine=K.finish>0;L.inked=true;
  at(L,w/2,h/2,()=>K.make(L,o,i));
  const b=paintedBox([L.a.canvas,L.m.canvas])||[0,0,1,1],sb=paintedBox([S]);
  if(grown<3&&[[b,2*w,2*h],[sb,w,h]].some(([r,W,H])=>r&&(!r[0]||!r[1]||r[0]+r[2]>=W||r[1]+r[3]>=H))){w=Math.ceil(w*.75)*2;h=Math.ceil(h*.75)*2;L.a.canvas.width=L.m.canvas.width=0;continue}   // cut off: once more on a larger canvas
  if(L.fine)paintedFinish(L,b,K.finish,K.turn>1?.45:1);
  const u=(r,k)=>[r[0]/k-w/2,r[1]/k-h/2,r[2]/k,r[3]/k];   // trimmed; box and sbox in units from the centre
  v={id:key+'#'+i,name,a:settled(L.a.canvas,b),m:settled(L.m.canvas,b),box:u(b,Q),s:sb&&settled(S,sb),sbox:sb&&u(sb,1),w,h};bytes=b[2]*b[3]*8+(sb?sb[2]*sb[3]*4:0)}}   // the shadow is blurred anyway: one pixel a unit
 finally{Q=wasQ;seed=wasSeed;STAMPS.rec=rec}
 set[i]=v;touchReuse(entry,{bytes,release(){
  if(set[i]===v)delete set[i];
  if(REUSE.sets.get(key)===set&&!set.some(Boolean))REUSE.sets.delete(key);
 }});
 REUSE.ms+=performance.now()-t;REUSE.made++;return v;
}
/* Stamps: while a floor is compiled, rec takes every variant it places, in order, and where: {v, s (its shadow), m} with m = [a,b,c,d,x,y] in world
   units. The compiler stores each picture once and this list; the runtime puts the floor together from them (engine/resources.js).
   props: how many looks of a prop a dungeon uses. varied: props that have no set of their own but should not all look the same */
const STAMPS={rec:null,props:3,varied:{plaque:3,cobweb:3,papers:3}};
const stampAt=(L,x,y,rot=0,sx=1,sy=1)=>{const T=L.a.getTransform(),m=new DOMMatrix([T.a/Q,T.b/Q,T.c/Q,T.d/Q,(T.e-(L.ox||0))/Q,(T.f-(L.oy||0))/Q]).translate(x,y).rotate(rot*180/Math.PI).scale(sx,sy);
 return[...[m.a,m.b,m.c,m.d].map(v=>Math.round(v*1e4)/1e4),...[m.e,m.f].map(v=>Math.round(v*100)/100)]};
/* Any painter as reusable artwork, n looks, without declaring its size: measured the first time from a small painting of it */
function ownKind(name,make,n=1){
 const sizes=new Map(),key=o=>Object.fromEntries(Object.entries(o).filter(([k])=>k!=='rot'&&k!=='scale'&&k!=='v'));
 reusable(name,{n,prop:true,own:true,key,make,box:o=>{
  const id=canonicalArtworkOptions(key(o));let b=sizes.get(id);if(b)return b;
  const wasQ=Q,wasSeed=seed,rec=STAMPS.rec,side=1600;Q=.25;STAMPS.rec=null;
  try{reseed(1);const L=layer(side,side,CPU),s=document.createElement('canvas');s.q=Q;s.width=s.height=side*Q;L.s=s.getContext('2d',CPU);L.s.scale(Q,Q);at(L,side/2,side/2,()=>make(L,o,0));
   const p=paintedBox([L.a.canvas,L.m.canvas,s])||[side*Q/2,side*Q/2,1,1],reach=(at,l)=>2*Math.ceil(Math.max(Math.abs(at/Q-side/2),Math.abs((at+l)/Q-side/2))*1.06)+16;
   sizes.set(id,b=[reach(p[0],p[2]),reach(p[1],p[3])])}
  finally{Q=wasQ;seed=wasSeed;STAMPS.rec=rec}
  return b}});
}
/* a dungeon's own object, painted around 0,0 by paint(L), wherever it stands more than once: stampArt(L,'pedestal',x,y,L=>{...},{rot,scale,n}).
   Same name, same picture (n looks): put whatever changes the picture into the name */
function stampArt(L,name,x,y,paint,o={}){
 if(!L.reuse)return at(L,x,y,()=>paint(L),o.rot||0,o.scale||1);
 const id='own:'+name;if(!REUSE.kinds[id])ownKind(id,paint,o.n);stamp(L,id,x,y,{rot:o.rot,scale:o.scale});
}
/* draw a variant centred on x,y: rot, scale sx/sy (negative sx mirrors), shadow offset sh in world units */
function drawVariant(L,v,x,y,rot,sx,sy,sh){
 if(STAMPS.rec&&v.name!=='boulder'){if(v.s&&sh)STAMPS.rec.push({v,s:1,m:stampAt(L,x+sh[0],y+sh[1],rot,sx,sy)});STAMPS.rec.push({v,m:stampAt(L,x,y,rot,sx,sy)})}   // boulders are ground
 if(v.s&&sh){const c=L.a;c.save();c.translate(x+sh[0],y+sh[1]);if(rot)c.rotate(rot);c.scale(sx,sy);c.drawImage(v.s,...v.sbox);c.restore()}
 for(const[c,img]of[[L.a,v.a],[L.m,v.m]]){c.save();c.translate(x,y);if(rot)c.rotate(rot);c.scale(sx,sy);c.drawImage(img,...v.box);c.restore()}
}
/* place one of a kind. Always draws the same four random numbers, so maps stay in step whichever variant is shown.
   o.rot and o.scale work as in place(); o.v picks a variant */
function stamp(L,name,x,y,o={}){
 const K=REUSE.kinds[name];if(!K)throw Error('No reusable artwork called '+name);
 if(K.options)o=K.options(o);
 const n=K.prop?Math.min(K.n,STAMPS.props):K.n,i=Math.min(n-1,R()*n|0),tu=(R()*2-1)*K.turn,va=1+(R()*2-1)*K.vary,fl=K.mirror&&R()<.5?-1:1;if(!K.mirror)R();
 const[w,h]=boxOf(K,o),sc=(o.scale||1)*va*(K.size?K.size(o):1),r=Math.hypot(w,h)/2*sc;
 if(!inView(viewOf(L),x-r,y-r,2*r,2*r,40+r))return;   // a long shadow may reach past the box
 const v=Number.isInteger(o.v)?Math.max(0,Math.min(K.n-1,o.v)):i;
 drawVariant(L,variant(name,o,v),x,y,(o.rot||0)+tu,sc*fl,sc,typeof K.shade==='function'?K.shade(o):K.shade);
}
/* a library prop that place() takes from reusable variants when L.reuse is on. sizeBy = [option, its default, the size
   the variants are painted at]: that option then scales the artwork instead of making new variants. free = options passed
   through without making new variants. place(L,name,x,y,{unique:true}) always paints its own */
function reusableProp(name,k={}){const[sk,def,base]=k.sizeBy||[],free=k.free||[];
 reusable(name,Object.assign({prop:true,size:sk?o=>(o[sk]??def)/base:undefined,
  key:o=>Object.fromEntries(Object.entries(o).filter(([q])=>q!=='rot'&&q!=='scale'&&q!=='v'&&q!==sk&&!free.includes(q))),
  make:(L,o)=>PROPS[name](L,sk?{...o,[sk]:base}:o)},k))}
/* Ground that covers a large floor is one pattern repeating every GROUND_REPEAT units, the same on every floor with the same
   options. Its painter calls repeats(kind, options) on each paint, and GROUNDS[kind](L, options) paints the pattern alone,
   without edges. The compiler (scripts/artwork-codec.mjs) then stores the pattern once; tiles keep only what covers it.
   A new ground may do the same: everything in it must repeat every GROUND_REPEAT units (groundTexture sizes that divide it). */
const GROUND_REPEAT=1536,GROUNDS={};REUSE.grounds=[];
function repeats(kind,options,at){const g={kind,options,...(at?{at}:{})},id=JSON.stringify(g);if(!REUSE.grounds.some(o=>JSON.stringify(o)===id))REUSE.grounds.push(g)}
/* Built floors, grass, litter and cave ground: one seamless square, laid from the floor's own corner. size: its side in units, 512 at most;
   base(look) gives the [colour, material] under it; detail(L, size, look) paints it. look holds every option that changes the picture */
function repeatingFloor(kind,size,base,detail){
 const texture=look=>groundTexture(kind+canonicalArtworkOptions(look),size,(T,S)=>detail(T,S,look));
 GROUNDS[kind]=Object.assign((L,look)=>{const v=viewOf(L),b=box(v[0]-9,v[1]-9,v[2]-v[0]+18,v[3]-v[1]+18);fill(L,b,...base(look));fillTexture(L,b,texture(look))},{size,base,texture});
}
/* does this layer take repeating floors? Yes, unless the floor, the adventure or the call says repeat:false. One room without floors keeps its hand-laid slabs */
const floorRepeats=(L,o)=>o.repeat??L.repeat??!!L.reuse;
/* fill path with a repeating floor. at: the corner it is laid from. area: [x,y,w,h] around it, so tiles it misses need not look for it */
function layFloor(L,path,kind,look,at,area){
 const G=GROUNDS[kind],T=L.a.getTransform(),flat=!T.b&&!T.c&&Math.abs(T.a-Q)<1e-6&&Math.abs(T.d-Q)<1e-6;
 if(flat&&inView(viewOf(L),...area,150))repeats(kind,look,[(T.e-(L.ox||0))/Q+at[0],(T.f-(L.oy||0))/Q+at[1]].map(v=>(v%G.size+G.size)%G.size));
 fill(L,path,...G.base(look));fillTexture(L,path,G.texture(look),{at});
}
/* where the repeats of a point fall in view v, allowing for what it reaches */
function* repeated(v,x,y,reach,P=GROUND_REPEAT){for(let b=y+Math.ceil((v[1]-reach-y)/P)*P;b<v[3]+reach;b+=P)for(let a=x+Math.ceil((v[0]-reach-x)/P)*P;a<v[2]+reach;a+=P)yield[a,b]}
/* seamless ground: make(L,size) paints a size x size square; anything crossing an edge comes back on the other side */
function groundTexture(name,size,make){
 const key=JSON.stringify(['texture',name]);let t=REUSE.tex.get(name);if(t){touchReuse(key);return t}
 const ms=performance.now(),wasQ=Q,wasSeed=seed,rec=STAMPS.rec;Q=2;STAMPS.rec=null;
 try{const L=layer(size,size,CPU);for(const dx of[-1,0,1])for(const dy of[-1,0,1]){reseed(hashText(name));at(L,dx*size,dy*size,()=>make(L,size))}
  t={a:settled(L.a.canvas),m:settled(L.m.canvas),size}}
 finally{Q=wasQ;seed=wasSeed;STAMPS.rec=rec}
 REUSE.ms+=performance.now()-ms;REUSE.tex.set(name,t);
 touchReuse(key,{bytes:t.a.width*t.a.height*8,release(){if(REUSE.tex.get(name)===t)REUSE.tex.delete(name)}});
 return t;
}
/* the device-pixel rectangle [x,y,w,h] of bounds (units) plus pad on context c, within its canvas; null if none or if c is turned */
function deviceRect(c,b,pad){const T=c.getTransform(),cw=c.canvas.width,ch=c.canvas.height;if(T.b||T.c)return null;if(!b)return[0,0,cw,ch];
 const x0=Math.max(0,Math.floor((b[0]-pad)*T.a+T.e)),y0=Math.max(0,Math.floor((b[1]-pad)*T.d+T.f)),x1=Math.min(cw,Math.ceil((b[0]+b[2]+pad)*T.a+T.e)),y1=Math.min(ch,Math.ceil((b[1]+b[3]+pad)*T.d+T.f));
 return x1>x0&&y1>y0?[x0,y0,x1-x0,y1-y0]:[0,0,0,0]}
/* a path filled with style and blurred by blur units (its spread, as for filter blur), painted at up to a quarter of the resolution
   (less for a narrow blur) and drawn back up: a large soft shape costs a sixteenth as much. The small canvas's pixels sit on a grid fixed to the world, so tiles agree. bounds = [x,y,w,h] around the path */
function softFill(c,path,style,blur,bounds){
 const T=c.getTransform(),f=Math.max(1,Math.min(4,Math.floor(blur*Math.abs(T.a)/3))),r=deviceRect(c,bounds,blur*3);if(!r){c.save();c.filter=`blur(${blur*Q}px)`;c.fillStyle=style;c.fill(path);c.restore();return}
 if(!r[2])return;const ox=r[0]-((r[0]-T.e)%f+f)%f,oy=r[1]-((r[1]-T.f)%f+f)%f,w=Math.ceil((r[0]+r[2]-ox)/f)+1,h=Math.ceil((r[1]+r[3]-oy)/f)+1;
 const k=document.createElement('canvas');k.width=w;k.height=h;const x=k.getContext('2d',CPU);x.setTransform(T.a/f,0,0,T.d/f,(T.e-ox)/f,(T.f-oy)/f);x.filter=`blur(${blur*T.a/f}px)`;x.fillStyle=style;x.fill(path);
 c.save();c.setTransform(1,0,0,1,0,0);c.beginPath();c.rect(...r);c.clip();c.drawImage(k,ox,oy,w*f,h*f);c.restore()}
/* fill a shape with a texture, colour and material. The pattern is fixed to the world, so tiles meet without a seam.
   at: [x,y] the corner it is laid from ([0,0]). soft: fade it out over that many units at the shape's edge instead of cutting it; bounds: [x,y,w,h] around the shape, which keeps that cheap */
function fillTexture(L,path,t,o={}){
 const v=viewOf(L),at=o.at||[0,0],near=v?at.map((p,i)=>p+Math.floor((v[i]-p)/t.size)*t.size):at;   // counted from the nearest repeat, so far from the corner nothing is lost to rounding
 for(const[c,img]of[[L.a,t.a],[L.m,t.m]]){
  let x=c,k=null,r=null;
  if(o.soft){r=deviceRect(c,o.bounds,o.soft*3)||[0,0,c.canvas.width,c.canvas.height];if(!r[2])continue;   // the shape, blurred, as a mask; then the texture through it
   const T=c.getTransform();k=document.createElement('canvas');k.width=r[2];k.height=r[3];x=k.getContext('2d',CPU);x.setTransform(T.a,T.b,T.c,T.d,T.e-r[0],T.f-r[1]);softFill(x,path,'#fff',o.soft,o.bounds);x.globalCompositeOperation='source-in'}
  const p=x.createPattern(img,'repeat');p.setTransform(new DOMMatrix().translate(...near).scale(1/2));x.fillStyle=p;if(k)x.fillRect(-1e6,-1e6,2e6,2e6);else x.fill(path);
  if(k){c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(k,r[0],r[1]);c.restore()}
 }
}
