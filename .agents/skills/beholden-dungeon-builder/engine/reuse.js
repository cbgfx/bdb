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
   L.reuse: the library's ground, walls and props use reusable artwork. On by
   default on a large (tiled) floor; reuse:true on a floor or room turns it on for
   one painted whole. Off, every function paints exactly as before.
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
/* variant i of a kind with options o: {a, m, box, s (shadow, or null), sbox, w, h}, trimmed to what was painted. Made once, never during the random sequence of a map */
function variant(name,o,i){
 const K=REUSE.kinds[name];if(!K)throw Error('No reusable artwork called '+name);
 if(!Number.isInteger(i)||i<0||i>=K.n)throw RangeError('Variant outside the registered artwork set: '+name);
 const key=keyOf(K,name,o),entry=JSON.stringify(['variant',key,i]);let set=REUSE.sets.get(key);if(!set)REUSE.sets.set(key,set=[]);if(set[i]){touchReuse(entry);return set[i]}
 const t=performance.now(),wasQ=Q,wasSeed=seed,[w,h]=boxOf(K,o);
 Q=2;let v,bytes;
 try{reseed(hashText(key)+i*7919);const L=layer(w,h,CPU),S=document.createElement('canvas');S.q=1;S.width=w;S.height=h;L.s=S.getContext('2d',CPU);L.s.lineJoin=L.s.lineCap='round';
  at(L,w/2,h/2,()=>K.make(L,o,i));
  const b=paintedBox([L.a.canvas,L.m.canvas])||[0,0,1,1],sb=paintedBox([S]),u=(r,k)=>[r[0]/k-w/2,r[1]/k-h/2,r[2]/k,r[3]/k];   // trimmed; box and sbox in units from the centre
  v={a:settled(L.a.canvas,b),m:settled(L.m.canvas,b),box:u(b,Q),s:sb&&settled(S,sb),sbox:sb&&u(sb,1),w,h};bytes=b[2]*b[3]*8+(sb?sb[2]*sb[3]*4:0)}   // the shadow is blurred anyway: one pixel a unit
 finally{Q=wasQ;seed=wasSeed}
 set[i]=v;touchReuse(entry,{bytes,release(){
  if(set[i]===v)delete set[i];
  if(REUSE.sets.get(key)===set&&!set.some(Boolean))REUSE.sets.delete(key);
 }});
 REUSE.ms+=performance.now()-t;REUSE.made++;return v;
}
/* draw a variant centred on x,y: rot, scale sx/sy (negative sx mirrors), shadow offset sh in world units */
function drawVariant(L,v,x,y,rot,sx,sy,sh){
 if(v.s&&sh){const c=L.a;c.save();c.translate(x+sh[0],y+sh[1]);if(rot)c.rotate(rot);c.scale(sx,sy);c.drawImage(v.s,...v.sbox);c.restore()}
 for(const[c,img]of[[L.a,v.a],[L.m,v.m]]){c.save();c.translate(x,y);if(rot)c.rotate(rot);c.scale(sx,sy);c.drawImage(img,...v.box);c.restore()}
}
/* place one of a kind. Always draws the same four random numbers, so maps stay in step whichever variant is shown.
   o.rot and o.scale work as in place(); o.v picks a variant */
function stamp(L,name,x,y,o={}){
 const K=REUSE.kinds[name];if(!K)throw Error('No reusable artwork called '+name);
 if(K.options)o=K.options(o);
 const i=Math.min(K.n-1,R()*K.n|0),tu=(R()*2-1)*K.turn,va=1+(R()*2-1)*K.vary,fl=K.mirror&&R()<.5?-1:1;if(!K.mirror)R();
 const[w,h]=boxOf(K,o),sc=(o.scale||1)*va*(K.size?K.size(o):1),r=Math.hypot(w,h)/2*sc;
 if(!inView(viewOf(L),x-r,y-r,2*r,2*r,40))return;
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
/* seamless ground: make(L,size) paints a size x size square; anything crossing an edge comes back on the other side */
function groundTexture(name,size,make){
 const key=JSON.stringify(['texture',name]);let t=REUSE.tex.get(name);if(t){touchReuse(key);return t}
 const ms=performance.now(),wasQ=Q,wasSeed=seed;Q=2;
 try{const L=layer(size,size,CPU);for(const dx of[-1,0,1])for(const dy of[-1,0,1]){reseed(hashText(name));at(L,dx*size,dy*size,()=>make(L,size))}
  t={a:settled(L.a.canvas),m:settled(L.m.canvas),size}}
 finally{Q=wasQ;seed=wasSeed}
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
   soft: fade it out over that many units at the shape's edge instead of cutting it; bounds: [x,y,w,h] around the shape, which keeps that cheap */
function fillTexture(L,path,t,o={}){
 for(const[c,img]of[[L.a,t.a],[L.m,t.m]]){
  let x=c,k=null,r=null;
  if(o.soft){r=deviceRect(c,o.bounds,o.soft*3)||[0,0,c.canvas.width,c.canvas.height];if(!r[2])continue;   // the shape, blurred, as a mask; then the texture through it
   const T=c.getTransform();k=document.createElement('canvas');k.width=r[2];k.height=r[3];x=k.getContext('2d',CPU);x.setTransform(T.a,T.b,T.c,T.d,T.e-r[0],T.f-r[1]);softFill(x,path,'#fff',o.soft,o.bounds);x.globalCompositeOperation='source-in'}
  const p=x.createPattern(img,'repeat');p.setTransform(new DOMMatrix().scale(1/2));x.fillStyle=p;if(k)x.fillRect(-1e6,-1e6,2e6,2e6);else x.fill(path);
  if(k){c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(k,r[0],r[1]);c.restore()}
 }
}
