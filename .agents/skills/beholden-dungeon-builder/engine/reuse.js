/* ============================================================================
   REUSE  (engine/reuse.js): small fixed libraries of reusable artwork.
   Repeated scenery (rocks, floor slabs, wall blocks, plants, fungi, common props)
   is painted a few times by its own generator, colour and material together, and
   then placed: turned, scaled and mirrored where that keeps the light right.
     reusable(name, kind)            declare a kind (the library does this)
     stamp(L, name, x, y, o)         place one, picked at random from its variants
     texture(name, size, make)       a seamless square of ground, painted once
     fillTexture(L, path, name)      fill a shape with it, colour and material
   Variants are made on first use, at full detail (2 pixels a unit), each from its
   own seed, so a kind a dungeon never places costs nothing and every tile of a
   large floor shows the same artwork. A kind's cast shadow is kept apart from its
   artwork and always falls the same way, so a turned rock still has its shadow
   below and to the right.
   L.reuse: the library's ground, walls and props use reusable artwork. On by
   default on a large (tiled) floor; reuse:true on a floor or room turns it on for
   one painted whole. Off, every function paints exactly as before.
   ========================================================================== */
const REUSE={kinds:{},sets:new Map(),tex:new Map(),bytes:0,ms:0,made:0};
/* kind: n variants; box = size in units ([w,h] or one number), with room for outline and shadow;
   make(L,o,i) paints variant i around 0,0 (dropShadow and castShadow go to the shadow layer);
   turn = random turn either way in radians (TAU: any way); vary = random scale either way (.1 = 10%);
   mirror = may be flipped left to right; shade = [dx,dy] or o=>[dx,dy], where the shadow falls in world units;
   size = o=>scale for an option such as a radius; key = o=>the options that change the artwork (default: all but rot and scale) */
function reusable(name,k){REUSE.kinds[name]=Object.assign({n:6,box:100,turn:0,vary:0,mirror:false,shade:[2,6]},k)}
/* shadow only, on the shadow layer, no offset: blur is its spread in units */
function castShadow(L,p,blur,c='#000d'){const s=L.s;if(!s)return;s.save();s.filter=`blur(${blur*Q}px)`;s.fillStyle=c;s.fill(p);s.restore()}
const hashText=t=>{let h=2166136261;for(let i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),16777619);return h|0};
const boxOf=(K,o)=>{const b=typeof K.box==='function'?K.box(o):K.box;return typeof b==='number'?[b,b]:b};
function keyOf(K,name,o){const c=K.key?K.key(o):Object.fromEntries(Object.entries(o).filter(([k])=>k!=='rot'&&k!=='scale'));return name+':'+JSON.stringify(c)}
/* variant i of a kind with options o: {a, m, s (shadow, or null), w, h}. Made once, never during the random sequence of a map */
function variant(name,o,i){
 const K=REUSE.kinds[name];if(!K)throw Error('No reusable artwork called '+name);
 const key=keyOf(K,name,o);let set=REUSE.sets.get(key);if(!set)REUSE.sets.set(key,set=[]);if(set[i])return set[i];
 const t=performance.now(),wasQ=Q,wasSeed=seed,[w,h]=boxOf(K,o);
 Q=2;let v;
 try{reseed(hashText(key)+i*7919);const L=layer(w,h),S=document.createElement('canvas');S.width=w*Q;S.height=h*Q;L.s=S.getContext('2d');L.s.scale(Q,Q);L.s.lineJoin=L.s.lineCap='round';
  at(L,w/2,h/2,()=>K.make(L,o,i));
  const used=L.s.getImageData(0,0,S.width,S.height).data.some((x,j)=>j%4===3&&x);
  v={a:L.a.canvas,m:L.m.canvas,s:used?S:null,w,h};REUSE.bytes+=S.width*S.height*4*(used?3:2)}
 finally{Q=wasQ;seed=wasSeed}
 REUSE.ms+=performance.now()-t;REUSE.made++;return set[i]=v;
}
/* draw a variant centred on x,y: rot, scale sx/sy (negative sx mirrors), shadow offset sh in world units */
function drawVariant(L,v,x,y,rot,sx,sy,sh){
 if(v.s&&sh){const c=L.a;c.save();c.translate(x+sh[0],y+sh[1]);if(rot)c.rotate(rot);c.scale(sx,sy);c.drawImage(v.s,-v.w/2,-v.h/2,v.w,v.h);c.restore()}
 for(const[c,img]of[[L.a,v.a],[L.m,v.m]]){c.save();c.translate(x,y);if(rot)c.rotate(rot);c.scale(sx,sy);c.drawImage(img,-v.w/2,-v.h/2,v.w,v.h);c.restore()}
}
/* place one of a kind. Always draws the same four random numbers, so maps stay in step whichever variant is shown.
   o.rot and o.scale work as in place(); o.v picks a variant */
function stamp(L,name,x,y,o={}){
 const K=REUSE.kinds[name];if(!K)throw Error('No reusable artwork called '+name);
 const i=Math.min(K.n-1,R()*K.n|0),tu=(R()*2-1)*K.turn,va=1+(R()*2-1)*K.vary,fl=K.mirror&&R()<.5?-1:1;if(!K.mirror)R();
 const[w,h]=boxOf(K,o),sc=(o.scale||1)*va*(K.size?K.size(o):1),r=Math.hypot(w,h)/2*sc;
 if(!inView(viewOf(L),x-r,y-r,2*r,2*r,40))return;
 drawVariant(L,variant(name,o,o.v??i),x,y,(o.rot||0)+tu,sc*fl,sc,typeof K.shade==='function'?K.shade(o):K.shade);
}
/* a library prop that place() takes from reusable variants when L.reuse is on. sizeBy = [option, its default, the size
   the variants are painted at]: that option then scales the artwork instead of making new variants. free = options passed
   through without making new variants. place(L,name,x,y,{unique:true}) always paints its own */
function reusableProp(name,k={}){const[sk,def,base]=k.sizeBy||[],free=k.free||[];
 reusable(name,Object.assign({prop:true,size:sk?o=>(o[sk]??def)/base:undefined,
  key:o=>Object.fromEntries(Object.entries(o).filter(([q])=>q!=='rot'&&q!=='scale'&&q!==sk&&!free.includes(q))),
  make:(L,o)=>PROPS[name](L,sk?{...o,[sk]:base}:o)},k))}
/* seamless ground: make(L,size) paints a size x size square; anything crossing an edge comes back on the other side */
function texture(name,size,make){
 let t=REUSE.tex.get(name);if(t)return t;
 const ms=performance.now(),wasQ=Q,wasSeed=seed;Q=2;
 try{const L=layer(size,size);for(const dx of[-1,0,1])for(const dy of[-1,0,1]){reseed(hashText(name));at(L,dx*size,dy*size,()=>make(L,size))}
  t={a:L.a.canvas,m:L.m.canvas,size};REUSE.bytes+=size*size*Q*Q*8}
 finally{Q=wasQ;seed=wasSeed}
 REUSE.ms+=performance.now()-ms;REUSE.tex.set(name,t);return t;
}
/* fill a shape with a texture. The pattern is fixed to the world, so tiles meet without a seam */
function fillTexture(L,path,t){
 for(const[c,img]of[[L.a,t.a],[L.m,t.m]]){const p=c.createPattern(img,'repeat');p.setTransform(new DOMMatrix().scale(1/2));c.fillStyle=p;c.fill(path)}
}
