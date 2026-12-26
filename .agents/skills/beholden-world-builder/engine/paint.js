/* ============================================================================
   PAINTER  (engine/paint.js)
   Primitives are verbatim from the Shadow Temple v1.0 golden reference.
   Every shape is painted twice, on a layer L = {a, m}:
     L.a = colour
     L.m = material:  red = height, green = shine, blue = self-glow
   The lighting engine turns height into relief, so anything without a material
   pass looks like a flat sticker. mat(height, shine, glow) builds the colour.
   World units: a floor is 1920 x 1080 unless it sets size:[w,h]. One 5-ft square = 60 units.
   W,H = the standard floor; FW,FH = the floor being shown. Q = pixels per unit (2; less while a large floor is painted).
   ========================================================================== */
const W=1920,H=1080;let Q=2,FW=W,FH=H;
let seed=7;const R=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const rr=(a,b)=>a+R()*(b-a), pick=a=>a[R()*a.length|0], TAU=Math.PI*2, INK='#0f0b12';
const mat=(h,s=0,e=0)=>`rgb(${h},${s},${e})`;
const rgb=(c,k=1)=>`rgb(${c.map(v=>Math.max(0,Math.min(255,v*k))|0).join()})`;
function layer(w,h,o){const mk=()=>{const c=document.createElement('canvas');c.width=w*Q;c.height=h*Q;const x=c.getContext('2d',o);x.scale(Q,Q);x.lineJoin=x.lineCap='round';return x};return{a:mk(),m:mk()}}
/* A room sprite's paired artwork, painted around its centre. */
function spriteLayer(w,h,fn,seedNo){if(seedNo!==undefined)reseed(seedNo);const L=layer(w,h);at(L,w/2,h/2,()=>fn(L));return L}
/* Large floors are painted in tiles (engine/tiles.js). viewOf(L) = the box [x0,y0,x1,y1], in the current coordinates,
   that layer L can show, or null when it shows everything. inView(v,x,y,w,h,pad) tests a box against it.
   region(L,x,y,w,h,fn,pad) paints fn only when its box is in view; when it skips, the random numbers continue
   exactly as if fn had run, so every tile of a floor is identical where tiles meet. Without tiles it simply runs fn. */
function viewOf(L){if(!L.view)return null;const t=L.a.getTransform();if(t.b||t.c)return null;const xs=[-t.e/t.a,(L.a.canvas.width-t.e)/t.a],ys=[-t.f/t.d,(L.a.canvas.height-t.f)/t.d];return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]}
const inView=(v,x,y,w=0,h=0,p=0)=>!v||x+w+p>=v[0]&&x-p<=v[2]&&y+h+p>=v[1]&&y-p<=v[3];
function region(L,x,y,w,h,fn,p=40){
 const P=L.plan;if(!P)return fn();const i=P.i++;
 if(P.record){fn();P.seeds[i]=seed;P.next[i]=P.i;return}
 if(P.next[i]===undefined||inView(viewOf(L),x,y,w,h,p))return fn();
 seed=P.seeds[i];P.i=P.next[i];
}
function smooth(pts){const p=new Path2D(),n=pts.length,mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];let s=mid(pts[n-1],pts[0]);p.moveTo(...s);for(let i=0;i<n;i++)p.quadraticCurveTo(...pts[i],...mid(pts[i],pts[(i+1)%n]));p.closePath();return p}
function slab(x,y,w,h,j=1.6,c=5){ // hand-cut stone outline
 const k=()=>rr(-j,j),q=Math.min(c,w/3,h/3);
 return smooth([[x+q+k(),y+k()],[x+w/2,y+k()],[x+w-q+k(),y+k()],[x+w+k(),y+q],[x+w+k(),y+h/2],[x+w+k(),y+h-q],[x+w-q,y+h+k()],[x+w/2,y+h+k()],[x+q,y+h+k()],[x+k(),y+h-q],[x+k(),y+h/2],[x+k(),y+q]].map(p=>p));
}
const circle=(x,y,r)=>{const p=new Path2D();p.arc(x,y,r,0,TAU);return p};
const box=(x,y,w,h,r=0)=>{const p=new Path2D();p.roundRect(x,y,w,h,r);return p};
const line=(...pts)=>{const p=new Path2D();pts.forEach((v,i)=>i?p.lineTo(...v):p.moveTo(...v));return p};
const fill=(L,p,c,m)=>{if(c){L.a.fillStyle=c;L.a.fill(p)}if(m){L.m.fillStyle=m;L.m.fill(p)}};
const ink=(L,p,w=2,c=INK,m)=>{if(c){L.a.strokeStyle=c;L.a.lineWidth=w;L.a.stroke(p)}if(m){L.m.strokeStyle=m;L.m.lineWidth=w;L.m.stroke(p)}};
function crack(L,x,y,len,ang=R()*TAU,w=1.6){
 const pts=[[x,y]];for(let d=0;d<len;d+=7){ang+=rr(-.65,.65);x+=Math.cos(ang)*7;y+=Math.sin(ang)*7;pts.push([x,y]);if(R()<.13&&len>24)crack(L,x,y,len*.4,ang+pick([-1,1]),w*.7)}
 const p=line(...pts);L.a.save();L.a.translate(1,1.2);ink(L,p,w*.8,'#ffffff30');L.a.restore();ink(L,p,w,'#120d15d0',mat(70));
}
/* painted stone: base wash, blotches, speckle, lit edge, ink outline */
function stone(L,p,x,y,w,h,base,o={}){
 const k=rr(.8,1.16),{a,m}=L,top=o.top||140;
 fill(L,p,rgb(base,k),mat(top-34,o.shine||18));
 a.save();a.clip(p);m.save();m.clip(p);
 for(let i=0;i<5;i++){const bx=x+R()*w,by=y+R()*h,br=rr(.25,.6)*Math.max(w,h),g=a.createRadialGradient(bx,by,0,bx,by,br),d=R()<.5;g.addColorStop(0,d?'#1d142440':'#ffe9cf2e');g.addColorStop(1,d?'#1d142400':'#ffe9cf00');a.fillStyle=g;a.fillRect(x-4,y-4,w+8,h+8)}
 const n=w*h/70;for(let i=0;i<n;i++){a.fillStyle=R()<.55?'#150f1a3d':'#fff2dc26';a.fillRect(x+R()*w,y+R()*h,rr(.6,2.4),rr(.5,1.6))}
 for(let i=0;i<(o.hatch??w*h/900);i++){const hx=x+R()*w,hy=y+R()*h,l=rr(4,13);ink(L,line([hx,hy],[hx+l,hy+rr(-2,2)]),.9,'#140e1a66')}
 const gx=m.createRadialGradient(x+w/2,y+h/2,Math.min(w,h)*.12,x+w/2,y+h/2,Math.max(w,h)*.62);gx.addColorStop(0,mat(top,o.shine||18));gx.addColorStop(1,mat(top-16,o.shine||18));m.fillStyle=gx;m.fillRect(x-3,y-3,w+6,h+6);
 ink(L,p,7,null,mat(top-30,10));ink(L,p,3.4,null,mat(top-58,4));
 a.translate(1.7,1.9);ink(L,p,2.2,'#fff0d23c');a.translate(-3.6,-4);ink(L,p,3,'#0c081050');
 a.restore();m.restore();
 ink(L,p,o.ink||2.1);
}

/* ---- helpers added for reuse ------------------------------------------- */
const reseed=n=>{seed=n};                       // same seed = same artwork, every load
const both=(L,f)=>{f(L.a);f(L.m);if(L.s)f(L.s)};   // L.s: the cast-shadow layer of reusable artwork while it is made (engine/reuse.js)
/* run fn with both layers moved/rotated/scaled, so props are drawn around 0,0 */
function at(L,x,y,fn,rot=0,sc=1){both(L,c=>{c.save();c.translate(x,y);if(rot)c.rotate(rot);if(sc!==1)c.scale(sc,sc)});fn(L);both(L,c=>c.restore())}
function clipTo(L,path,fn){both(L,c=>{c.save();c.clip(path)});fn(L);both(L,c=>c.restore())}
const poly=pts=>{const p=line(...pts);p.closePath();return p};
const ngon=(n,r,a=0,ry=r)=>Array.from({length:n},(_,i)=>{const t=a+i/n*TAU;return[Math.cos(t)*r,Math.sin(t)*ry]});
const lerp=(a,b,k)=>a+(b-a)*k, clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
/* soft painted contact shadow (baked, colour layer only) */
const dropShadow=(L,p,b=16)=>{if(L.s){fill(L,p,'#0a060c');return castShadow(L,p,b/2,'#000d')}L.a.save();L.a.shadowColor='#000d';L.a.shadowBlur=b*Q;L.a.shadowOffsetY=6*Q;L.a.shadowOffsetX=2*Q;fill(L,p,'#0a060c');L.a.restore()};
/* groove cut into stone, with a lit lower lip */
const engrave=(L,p,w)=>{L.a.save();L.a.translate(1.4,1.5);ink(L,p,w*.8,'#fff0d82e');L.a.restore();ink(L,p,w,'#1a1120b8',mat(84,10))};
/* metal bar, rail or ring with a highlight */
function metal(L,p,w,hi=190,tone=TONE.bronze,lit='#ffdc9a9c'){if(L.fine)return fineMetal(L,p,w,hi,tone,lit);ink(L,p,w+3.5,INK,mat(hi-70));ink(L,p,w,rgb(tone,.8),mat(hi,200));L.a.save();L.a.translate(-.8,-.9);ink(L,p,w*.34,lit);L.a.restore()}
const bronze=(L,p,w,hi)=>metal(L,p,w,hi);
const iron=(L,p,w,hi)=>metal(L,p,w,hi,TONE.iron,'#dfe6f59c');
/* painted wood: base wash, grain, knots, edge light, ink outline. Grain follows the long side. */
function wood(L,p,x,y,w,h,base,o={}){
 const k=rr(.85,1.14),{a,m}=L,top=o.top||150,long=w>=h;
 fill(L,p,rgb(base,k),mat(top,o.shine||34));
 clipTo(L,p,()=>{
  const n=(long?h:w)/2.6;
  for(let i=0;i<n;i++){const u=R(),c=R()<.62?'#1c0f0a4d':'#ffdfb026',s=R()*.5,e=s+rr(.25,.7),f=q=>long?[x+w*q,y+h*u+Math.sin(q*9+u*40)*1.1]:[x+w*u+Math.sin(q*9+u*40)*1.1,y+h*q];ink(L,line(f(s),f((s+e)/2),f(e)),rr(.6,1.5),c)}
  if(R()<(o.knots??.3)){const kx=x+w*rr(.2,.8),ky=y+h*rr(.3,.7);for(const r of[4,2.4])ink(L,smooth(ngon(7,r*(long?1.7:1),0,r*(long?1:1.7)).map(v=>[v[0]+kx,v[1]+ky])),.9,'#1c0f0a88')}
  ink(L,p,5,null,mat(top-26,10));ink(L,p,2.4,null,mat(top-52,4));
  both(L,c=>c.save());a.translate(1.5,1.7);ink(L,p,2,'#ffe6bd4a');a.translate(-3.1,-3.5);ink(L,p,2.6,'#0c060850');both(L,c=>c.restore());
 });
 ink(L,p,o.ink||2.1);
}
/* woven cloth: fill, threads, ink */
function cloth(L,p,x,y,w,h,c,n=190){if(L.fine)return fineCloth(L,p,x,y,w,h,c);if(L.inked)return inkCloth(L,p,x,y,w,h,c);fill(L,p,rgb(c),mat(142));L.a.save();L.a.clip(p);for(let i=0;i<n;i++)ink(L,line([x+R()*w,y+R()*h],[x+R()*w,y+R()*h]),.35,R()<.5?'#0004':'#ffd9b022');L.a.restore()}

/* cloth of reusable artwork: flat colour, shade along the far edges and a few folds that run in from the edge and taper off */
function inkCloth(L,p,x,y,w,h,c){fill(L,p,rgb(c),mat(146,10));const S=Math.min(w,h);if(S<9)return;clipTo(L,p,()=>{const e=Math.min(4,S*.07);L.a.save();L.a.translate(-e*.5,-e*.5);ink(L,p,e*2,'rgba(24,6,18,.24)');L.a.restore();L.a.save();L.a.translate(e*.45,e*.45);ink(L,p,e*.9,'rgba(255,240,214,.2)');L.a.restore();
  const n=Math.max(2,Math.min(8,Math.round((w+h)/30)));for(let i=0;i<n;i++){const s=i%4,u=.14+.72*((i*.37+R()*.2)%1),l=S*rr(.3,.55),f=S*rr(-.16,.16),t=Math.max(1.1,Math.min(3,S*.045)),[X,Y,dx,dy]=s===0?[x+w*u,y+h,0,-1]:s===1?[x,y+h*u,1,0]:s===2?[x+w*u,y,0,1]:[x+w,y+h*u,-1,0],at2=(k,o)=>[X+dx*l*k-dy*(f*k*k+o),Y+dy*l*k+dx*(f*k*k+o)],q=new Path2D();
   q.moveTo(...at2(-.05,-t));q.quadraticCurveTo(...at2(.55,-t*.3),...at2(1,0));q.quadraticCurveTo(...at2(.55,t*.7),...at2(-.05,t));q.closePath();L.a.save();L.a.translate(-t*.8,-t*.8);fill(L,q,'rgba(255,240,214,.2)');L.a.restore();fill(L,q,'rgba(24,6,18,.34)',mat(128,8))}})}

/* the same two for reusable artwork (L.fine, engine/reuse.js), painted more richly */
function fineMetal(L,p,w,hi,tone,lit){ink(L,p,w+3,INK,mat(hi-70));ink(L,p,w,rgb(tone,.5),mat(hi-22,190));
 const m=(k,x,y,c,q)=>{L.a.save();L.m.save();L.a.translate(x*w,y*w);L.m.translate(x*w,y*w);ink(L,p,w*k,c,q);L.a.restore();L.m.restore()};
 m(.74,-.07,-.08,rgb(tone,.88),mat(hi,205));m(.46,-.13,-.15,rgb(tone.map(v=>v+16),1.12));m(.17,-.18,-.2,lit);
 if(w>3){L.a.save();L.a.translate(w*.3,w*.32);ink(L,p,w*.1,'#ffd9a83c');L.a.restore()}}
function fineCloth(L,p,x,y,w,h,c){fill(L,p,rgb(c),mat(142,12));clipTo(L,p,()=>{const S=Math.min(w,h),long=Math.max(w,h);
  for(let i=0;i<3;i++){const u=x+R()*w,v=y+R()*h,r=long*rr(.3,.6),g=L.a.createRadialGradient(u,v,0,u,v,r),q=i%2?'20,8,22,.3':'255,226,190,.16';g.addColorStop(0,`rgba(${q})`);g.addColorStop(1,`rgba(${q.replace(/[^,]+$/,'0')})`);L.a.fillStyle=g;L.a.fillRect(x-2,y-2,w+4,h+4)}
  // folds: a dark hollow beside a lit crest, colour and relief
  const n=S<14?0:Math.max(2,Math.min(9,Math.round(w/15)));for(let i=0;i<n;i++){const u=x+w*(i+rr(.2,.8))/n,l=h*rr(.35,.95),v=y+rr(0,h-l),b=rr(-.12,.12)*h,q=new Path2D(),t=Math.min(6,S*.1)*rr(.7,1.2);q.moveTo(u,v);q.bezierCurveTo(u+b,v+l*.35,u-b,v+l*.7,u+b*.5,v+l);
   L.a.save();L.a.filter=`blur(${t*.32*Q}px)`;ink(L,q,t,'rgba(16,6,16,.42)');L.a.translate(-t*.75,-t*.1);ink(L,q,t*.6,'rgba(255,232,200,.26)');L.a.restore();ink(L,q,t*.8,null,mat(126,8))}
  // the weave
  for(let v=y;v<y+h;v+=1.7)ink(L,line([x,v+rr(-.2,.2)],[x+w,v+rr(-.2,.2)]),.45,'rgba(12,5,12,.2)');const k=Math.min(900,w*h/9);for(let i=0;i<k;i++){const u=x+R()*w,v=y+R()*h;ink(L,line([u,v],[u+rr(1,3),v]),.6,R()<.5?'rgba(255,234,204,.16)':'rgba(10,4,12,.22)')}
  L.a.save();L.a.filter=`blur(${1.6*Q}px)`;ink(L,p,5,'rgba(12,4,14,.55)');L.a.restore();ink(L,p,4,null,mat(122,6))})}

/* ---- prop registry: library files add PROPS.name = (L,o) => {...}, painted around 0,0 ---- */
const PROPS={};
function place(L,name,x,y,o={},...more){if(more.length||typeof o!=='object'||o===null)throw Error(`place(L,'${name}',${x},${y},...) takes one set of options and nothing after it. An angle goes inside, in radians: {rot:0.04}`);const f=PROPS[name];if(L.reuse&&f&&!REUSE.kinds[name]&&!Object.values(o).some(v=>typeof v==='function'))ownKind(name,(L,o)=>PROPS[name](L,o),STAMPS.varied[name]);
 const K=REUSE.kinds[name];if(L.reuse&&K?.prop&&!(K.options?o.unique===true:o.unique))return stamp(L,name,x,y,o);
 if(!f){
  const parts=typeof ASSET_PARTS==='undefined'?[]:[...ASSET_PARTS.keys()].filter(k=>k.startsWith(name+'.')).map(k=>k.slice(name.length+1));
  const hint=parts.length?`: it is an assembly. Use paintAssetPart(L,'${name}','${parts[0]}',x,y,{...}) or assetSprite('${name}','${parts[0]}'). Parts: ${parts.join(', ')}`:
   `. If it is a catalog asset, list it in artwork.json. Run node scripts/find-asset.mjs ${name} for usage.`;
  throw Error('No prop called '+name+hint);
 }
 if(K?.options)o=K.options(o);at(L,x,y,()=>f(L,o),o.rot||0,o.scale||1)
}

/* ---- palettes: extend or pass your own arrays ---------------------------- */
const TONE={floor:[[126,113,108],[116,106,108],[134,119,108],[108,99,106],[122,107,98]],wall:[[178,158,130],[164,146,124],[188,166,134],[154,140,124]],rock:[[78,66,62],[68,60,62],[86,72,64]],bronze:[166,116,58],iron:[112,116,130],gold:[214,166,70],silver:[176,184,200],
 wood:[[134,88,50],[122,78,44],[146,98,58],[112,72,42]],darkwood:[[86,56,38],[76,50,34],[94,62,42]],
 teal:[[92,118,122],[82,108,114],[102,126,126],[76,100,110]],obsidian:[[52,48,62],[44,42,56],[60,54,70]],sand:[[176,150,108],[164,138,98],[186,162,120]],ice:[[150,184,206],[136,170,196],[168,200,216]],moss:[[92,104,70],[80,94,62],[104,112,80]]};
