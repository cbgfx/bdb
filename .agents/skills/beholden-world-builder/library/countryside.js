/* ============================================================================
   COUNTRYSIDE  (library/countryside.js): outdoor ground, plants, gardens and
   cottages. Same habits as the rest of the library: colour and material painted
   together, nothing uniform, ink last. Painted with R(), so each load matches.
   Ground order that works: meadow -> leafLitter -> dirtPath -> garden -> cottage -> trees.
   ========================================================================== */
TONE.grass=[[122,138,54],[110,126,50],[136,154,62],[96,114,46],[148,164,72]];
TONE.loam=[[74,58,42],[66,52,40],[82,64,46]];
TONE.earth=[[120,96,68],[110,88,62],[128,104,74]];
TONE.straw=[[170,142,96],[154,126,84],[184,156,108],[140,116,80],[162,134,98]];
TONE.daub=[[204,190,160],[196,182,152],[212,198,168]];
TONE.leaf=[[74,120,72],[66,110,70],[86,126,68],[60,102,66]];
const tint=(c,al,k=1)=>`rgba(${c.map(v=>Math.max(0,Math.min(255,v*k))|0).join()},${al})`;
/* smooth an open polyline: points in, more points out (Chaikin) */
function chaikin(pts,n=3){for(let k=0;k<n;k++){const o=[pts[0]];for(let i=0;i<pts.length-1;i++){const[a,b]=[pts[i],pts[i+1]];o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}o.push(pts[pts.length-1]);pts=o}return pts}
/* points every `step` units along a polyline, with the direction there */
function along(pts,step){const o=[];let carry=0;for(let i=0;i<pts.length-1;i++){const[a,b]=[pts[i],pts[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),d=Math.atan2(b[1]-a[1],b[0]-a[0]);let u=carry;while(u<l){o.push([a[0]+Math.cos(d)*u,a[1]+Math.sin(d)*u,d]);u+=step}carry=u-l}return o}

/* blades of grass, batched by shade so thousands stay fast. spots: [[x,y],...] */
function grassBlades(L,spots,o={}){
 const tone=o.tone||TONE.grass,B=tone.map(()=>new Path2D()),S=new Path2D(),len=o.len||7,v=viewOf(L);
 for(const[x,y]of spots){const n=o.n||3,t0=o.dir??R()*TAU,seen=inView(v,x,y,0,0,len*1.4+6);for(let i=0;i<n;i++){const t=t0+rr(-.9,.9),l=len*rr(.6,1.3),bx=x+rr(-3,3),by=y+rr(-3,3),ex=bx+Math.cos(t)*l,ey=by+Math.sin(t)*l,cx=bx+Math.cos(t+.5)*l*.5,cy=by+Math.sin(t+.5)*l*.5,b=B[R()*B.length|0];if(!seen)continue;b.moveTo(bx,by);b.quadraticCurveTo(cx,cy,ex,ey);S.moveTo(bx+1,by+1.4);S.quadraticCurveTo(cx+1,cy+1.4,ex+1,ey+1.4)}}
 L.a.lineWidth=o.w||1.4;L.a.strokeStyle='#0a0e0866';L.a.stroke(S);
 B.forEach((b,i)=>{const k=(o.k||1)*(.92+i*.06);L.a.strokeStyle=rgb(tone[i],k*1.12);L.a.stroke(b);L.m.lineWidth=(o.w||1.4)+.6;L.m.strokeStyle=mat(150+i*7,12);L.m.stroke(b)});
}

/* grass ground. path = where; x,y,w,h = its bounds. density = tufts per 1000 square units */
function meadow(L,path,o={}){for(const unused of meadowSteps(L,path,o)){}}
function* meadowSteps(L,path,o={}){
 if(floorRepeats(L,o)){layFloor(L,path,'meadow',{tone:o.tone||TONE.grass,density:o.density??26,clover:o.clover??.00004,k:o.k??1},[0,0],[o.x??0,o.y??0,o.w??FW,o.h??FH]);return}
 const X0=o.x??0,Y0=o.y??0,w=o.w??FW,h=o.h??FH,tone=o.tone||TONE.grass,{a,m}=L,v=viewOf(L);
 both(L,c=>{c.save();c.clip(path)});
 try{
  fill(L,box(X0,Y0,w,h),rgb(tone[0],.86),mat(118,8));
  for(let i=0;i<w*h/7000;i++){const x=X0+R()*w,y=Y0+R()*h,r=rr(40,150),c=R()<.12?TONE.earth[0]:pick(tone),k=R()<.35?rr(.72,.82):rr(.88,1.1);if(!inView(v,x-r,y-r,r*2,r*2))continue;const g=a.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,tint(c,.5,k));g.addColorStop(1,tint(c,0,k));a.fillStyle=g;a.fillRect(x-r,y-r,r*2,r*2);
   const q=m.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(${k>1?124:112},8,0,.5)`);q.addColorStop(1,`rgba(${k>1?124:112},8,0,0)`);m.fillStyle=q;m.fillRect(x-r,y-r,r*2,r*2)}
  yield;
  yield* meadowDetailSteps(L,X0,Y0,w,h,tone,o);
 }finally{both(L,c=>c.restore())}
}
/* The meadow repeats and is stored once (repeatingFloor in engine/reuse.js): soft patches of colour, then speckle, blades and clover */
repeatingFloor('meadow',512,o=>[rgb(o.tone[0],.86),mat(118,8)],(L,S,o)=>{
 const{a,m}=L;
 for(let i=0;i<S*S/7000;i++){
  const x=R()*S,y=R()*S,r=rr(40,150),c=R()<.12?TONE.earth[0]:pick(o.tone),k=R()<.35?rr(.72,.82):rr(.88,1.1),lift=k>1?124:112;
  const g=a.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,tint(c,.5,k));g.addColorStop(1,tint(c,0,k));a.fillStyle=g;a.fillRect(x-r,y-r,r*2,r*2);
  const q=m.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(${lift},8,0,.5)`);q.addColorStop(1,`rgba(${lift},8,0,0)`);m.fillStyle=q;m.fillRect(x-r,y-r,r*2,r*2);
 }
 meadowDetail(L,0,0,S,S,o.tone,o);
});
/* the meadow's detail: a wash of flat dabs, small sprigs of pointed blades with a thin ink line, clover. Almost no relief */
function meadowDetail(L,X0,Y0,w,h,tone,o){for(const unused of meadowDetailSteps(L,X0,Y0,w,h,tone,o)){}}
function* meadowDetailSteps(L,X0,Y0,w,h,tone,o){
 const a=L.a,v=viewOf(L),k=o.k||1,low=tone[3]||tone[tone.length-1],mid=tone[2]||tone[0],top=tone[4]||mid,thick=(o.density??26)/26,wash=[[low,.8,.3],[mid,1.06,.34],[top,1.08,.3]].map(([c,q,al])=>({p:new Path2D(),s:tint(c,al,q*k)}));
 for(let i=0,n=w*h/95;i<n;i++){const x=X0+R()*w,y=Y0+R()*h,r=rr(2,6.5),b=wash[R()*3|0].p,q=ngon(6,r,R()*TAU).map(u=>[x+u[0]*rr(.6,1.3),y+u[1]*rr(.5,1.1)]);if(inView(v,x,y,0,0,10)){b.moveTo(...q[0]);for(const u of q.slice(1))b.lineTo(...u);b.closePath()}if((i+1)%2500===0)yield}
 for(const b of wash){a.fillStyle=b.s;a.fill(b.p)}
 yield;
 for(let i=0,n=w*h/1050*thick;i<n;i++){const x=X0+R()*w,y=Y0+R()*h,s=rr(.65,1.25),N=5+(R()*4|0),t0=R()*TAU,p=new Path2D(),c=pick([mid,top,top]),q=rr(.94,1.14);
  for(let j=0;j<N;j++){const t=t0+j/N*TAU*.86+rr(-.2,.2),l=rr(5,10.5)*s,e=1.35*s,nx=-Math.sin(t)*e,ny=Math.cos(t)*e,X=x+Math.cos(t)*l,Y=y+Math.sin(t)*l,mx=x+Math.cos(t)*l*.42,my=y+Math.sin(t)*l*.42;p.moveTo(x,y);p.quadraticCurveTo(mx+nx,my+ny,X,Y);p.quadraticCurveTo(mx-nx,my-ny,x,y)}
  if(!inView(v,x,y,0,0,16))continue;a.lineWidth=1.5;a.strokeStyle=tint(low,.8,.5*k);a.stroke(p);fill(L,p,rgb([c[0]*.98,c[1]*1.14,c[2]],q*1.1*k),mat(124,10))}
 yield;
 for(let i=0;i<w*h*(o.clover??.00004);i++){const x=X0+R()*w,y=Y0+R()*h,seen=inView(v,x,y,0,0,8);for(let j=0;j<3;j++){const t=j/3*TAU+R();if(seen)fill(L,circle(x+Math.cos(t)*2.3,y+Math.sin(t)*2.3,2.1),rgb(mid,1.1*k),mat(126,16))}}
}
/* forest floor of loam, fallen leaves and twigs. Edges fade into what is around it. Call at the top level, not inside at() */
function leafLitter(L,path,o={}){
 const X0=o.x??0,Y0=o.y??0,w=o.w??FW,h=o.h??FH,{a,m}=L,v=viewOf(L),cols=o.leaves||[[132,92,44],[110,70,38],[96,100,50],[150,110,52],[86,60,36],[120,58,34]];
 const again=floorRepeats(L,o),soil=pick(TONE.loam),loam=rgb(again?TONE.loam[0]:soil,.9);   // one soil for all litter that repeats: each would be a picture more
 if(again&&!inView(v,X0,Y0,w,h,60))return;   // repeating: no more random numbers below, so a tile it misses can skip it
 if(again){const look={cols,density:o.density??1,loam};repeats('leaves',look);softFill(L.a,path,loam,18,[X0,Y0,w,h]);softFill(L.m,path,mat(112,10),18,[X0,Y0,w,h]);   // the blurred edge at a quarter of the resolution: the blur hides it
  return fillTexture(L,path,GROUNDS.leaves.texture(look),{soft:10,bounds:[X0,Y0,w,h]})}
 a.save();m.save();a.filter=`blur(${18*Q}px)`;m.filter=`blur(${18*Q}px)`;fill(L,path,loam,mat(112,10));a.restore();m.restore();   // leaves and twigs: one seamless square, faded at the edge
 leafDetail(L,path,X0,Y0,w,h,cols,o);
}
repeatingFloor('leaves',512,o=>[o.loam,mat(112,10)],(T,S,o)=>leafDetail(T,box(-1e5,-1e5,2e5,2e5),0,0,S,S,o.cols,o));
/* the litter's leaves and twigs */
function leafDetail(L,path,X0,Y0,w,h,cols,o){
 const{a,m}=L,v=viewOf(L);
 const K=a.getTransform(),inside=(x,y)=>a.isPointInPath(path,x*K.a+y*K.c+K.e,x*K.b+y*K.d+K.f),B=cols.map(()=>new Path2D()),T=new Path2D();
 for(let i=0;i<w*h/120*(o.density??1);i++){const x=X0+R()*w,y=Y0+R()*h;if(!inside(x+rr(-40,40),y+rr(-40,40)))continue;
  if(R()<.07){const l=rr(8,22),t=R()*TAU;T.moveTo(x,y);T.lineTo(x+Math.cos(t)*l,y+Math.sin(t)*l);continue}
  const b=B[R()*B.length|0],l=rr(3.5,6.5),t=R()*TAU;if(!inView(v,x,y,0,0,8))continue;b.moveTo(x+Math.cos(t)*l,y+Math.sin(t)*l);b.ellipse(x,y,l,l*.5,t,0,TAU)}
 a.save();a.translate(1,1.4);a.fillStyle='#0a060640';for(const b of B)a.fill(b);a.restore();
 B.forEach((b,i)=>{a.fillStyle=rgb(cols[i],rr(.85,1.05));a.fill(b);m.fillStyle=mat(138+i*5,30);m.fill(b)});a.lineWidth=.6;a.strokeStyle='#1a0e0855';for(const b of B)a.stroke(b);
 a.lineWidth=1.3;a.strokeStyle='#3a2616';a.stroke(T);m.lineWidth=1.8;m.strokeStyle=mat(150);m.stroke(T);
}

/* worn dirt track along a list of points. w = width */
function dirtPath(L,pts,o={}){
 const w=o.w||84,p=chaikin(pts,4),P=line(...p),tone=o.tone||TONE.earth;
 L.a.save();L.a.filter=`blur(${6*Q}px)`;if(!o.fade)ink(L,P,w+22,tint([40,34,20],.55));L.a.restore();
 // o.fade: length over which the end of the path runs out into the ground, for a path that stops in the open
 const end=p[p.length-1],E=o.fade&&along(p,4).findLast(q=>Math.hypot(q[0]-end[0],q[1]-end[1])>=o.fade)||null,out=(c,s)=>{if(!E)return s;const g=c.createLinearGradient(end[0],end[1],E[0],E[1]),v=s.match(/[\d.]+/g).slice(0,3).join();g.addColorStop(0,`rgba(${v},0)`);g.addColorStop(.3,`rgba(${v},.12)`);g.addColorStop(1,`rgba(${v},1)`);return g},near=(x,y,k)=>E&&Math.hypot(x-end[0],y-end[1])<o.fade*k;
 for(const[k,c,h]of[[w+6,rgb(tone[1],.72),mat(100,6)],[w,rgb(tone[0]),mat(108,10)],[w*.55,rgb(tone[2],1.08),mat(104,14)]])ink(L,P,k,out(L.a,c),out(L.m,h));
 const v=viewOf(L);for(const[x,y,d]of along(p,2))for(let i=0;i<5;i++){const s=rr(-.5,.5)*w;speck(L,x-Math.sin(d)*s+rr(-2,2),y+Math.cos(d)*s+rr(-2,2),v)}
 for(const side of[-.22,.22]){const q=along(p,4).filter(([x,y])=>!near(x,y,.8)).map(([x,y,d])=>[x-Math.sin(d)*w*side+rr(-1,1),y+Math.cos(d)*w*side+rr(-1,1)]);ink(L,line(...q),5,'#3a281640',mat(92));L.a.save();L.a.translate(1.2,1.6);ink(L,line(...q),1.6,'#e8c89a26');L.a.restore()}
 for(const[x,y,d]of o.pebbles===0?[]:along(p,o.pebbles??36)){const s=rr(-.45,.45)*w,cx=x-Math.sin(d)*s,cy=y+Math.cos(d)*s,r=rr(2,4.6);region(L,cx-r,cy-r,r*2,r*2,()=>{const q=smooth(ngon(6,r,R(),r*rr(.7,1)).map(v=>[v[0]+cx,v[1]+cy]));dropShadow(L,q,3);stone(L,q,cx-r,cy-r,r*2,r*2,pick([[168,156,140],[150,142,132],[180,166,146]]),{top:190,hatch:0,ink:1.1})},20)}
 const edge=[];for(const[x,y,d]of along(p,3))for(const side of[-1,1]){const s=side*(w/2+rr(-8,6));if(!near(x,y,.7))edge.push([x-Math.sin(d)*s,y+Math.cos(d)*s])}grassBlades(L,edge,{n:2,k:.95,tone:o.grass});
}
const speck=(L,x,y,v)=>{const c=R()<.5?'#20140a38':'#f0d8a824',w=rr(.8,2.6),h=rr(.6,1.8);if(inView(v,x,y,w,h)){L.a.fillStyle=c;L.a.fillRect(x,y,w,h)}};   // v: viewOf(L), to skip marks a tile cannot see

/* ---- streets ----------------------------------------------------------------
   A settlement is laid out from its streets, never house by house. Give the streets; the houses line up along them by themselves:
     const TOWN=[{pts:[[x,y],...],w:150,surface:'cobbles',houses:'both'},{pts:[...],w:90}];        in library.js
     street(L,TOWN,{keep,seed,grass})         in the ground art: the roads and a trodden path to every front door
     streetHouses(L,TOWN,{keep,seed})         in the architecture art: the roofs, with the same options
   surface: 'earth' (default), 'cobbles', or 'none' for a street painted by other means. houses: 'both', 'left', 'right' (seen walking along pts) or 'none'.
   keep:[[x,y,w,h],...] stays free of houses: walls, squares, gates, anything of your own. seed: another number, another town.
   houseSites(TOWN,o) gives what stands where: {x,y,w,h,rot,tone,chimney,door:[x,y],step:[x,y]}. */
const HOUSE_PLOTS=[[250,170],[210,150],[280,185],[190,140],[230,160]],HOUSE_TONES=['terracotta','slate','sage','terracotta','slate'];
function houseSites(roads,o={}){
 let q=(o.seed||1)*48271%2147483647;for(let i=0;i<4;i++)q=q*48271%2147483647;const rnd=()=>(q=q*48271%2147483647)/2147483647,out=[];
 const lines=roads.map(r=>({r,w:r.w||120,p:chaikin(r.pts,4)})),corners=s=>{const c=Math.cos(s.rot),n=Math.sin(s.rot);return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[s.x+(a*c*s.w-b*n*s.h)/2,s.y+(a*n*s.w+b*c*s.h)/2])};
 const apart=(a,b,gap)=>{for(const[p,k]of[[a,b],[b,a]])for(let i=0;i<4;i++){const[x,y]=p[i],[X,Y]=p[(i+1)%4],l=Math.hypot(X-x,Y-y),nx=(Y-y)/l,ny=(x-X)/l,s=v=>v.map(e=>e[0]*nx+e[1]*ny),A=s(p),B=s(k);if(Math.max(...A)+gap<Math.min(...B)||Math.max(...B)+gap<Math.min(...A))return true}return false};
 const strips=lines.flatMap(({p,w})=>p.slice(1).map((b,i)=>{const a=p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return l<1?null:corners({x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,w:l,h:w,rot:Math.atan2(b[1]-a[1],b[0]-a[0])})}).filter(Boolean));
 const keep=(o.keep||[]).map(([x,y,w,h])=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]),taken=[];
 for(const{r,w,p}of lines){
  const sides={both:[-1,1],left:[-1],right:[1],none:[]}[r.houses||'both'];if(!sides)throw Error("street: houses is 'both', 'left', 'right' or 'none', not "+r.houses);
  const at=[0];p.slice(1).forEach((b,i)=>at.push(at[i]+Math.hypot(b[0]-p[i][0],b[1]-p[i][1])));const len=at[at.length-1];
  const spot=d=>{d=Math.max(0,Math.min(len,d));let i=1;while(i<p.length-1&&at[i]<d)i++;const u=(d-at[i-1])/(at[i]-at[i-1]||1);return[p[i-1][0]+(p[i][0]-p[i-1][0])*u,p[i-1][1]+(p[i][1]-p[i-1][1])*u]};
  for(const side of sides)for(let d=rnd()*30,last=-1;d<len;){
   const first=rnd()*HOUSE_PLOTS.length|0,back=20+rnd()*16,turn=(rnd()-.5)*.09,gap=18+rnd()*46,pickTone=rnd()*HOUSE_TONES.length|0,tone=HOUSE_TONES[HOUSE_TONES[pickTone]===HOUSE_TONES[last]?(pickTone+1)%HOUSE_TONES.length:pickTone],chimney=rnd()<.75,door=(rnd()-.5)*.5;let done=0;
   for(let t=0;t<HOUSE_PLOTS.length&&!done;t++){
    const[hw,hh]=HOUSE_PLOTS[(first+t)%HOUSE_PLOTS.length];if(d+hw>len+hw*.4)continue;
    const a=spot(d),b=spot(d+hw),m=spot(d+hw/2),ang=Math.atan2(b[1]-a[1],b[0]-a[0]),nx=-Math.sin(ang)*side,ny=Math.cos(ang)*side,off=w/2+back+hh/2;
    const s={x:Math.round(m[0]+nx*off),y:Math.round(m[1]+ny*off),w:hw,h:hh,rot:+(ang+turn).toFixed(3),tone:r.tone||tone,chimney},c=corners({...s,w:hw+16,h:hh+16});
    if(strips.some(v=>!apart(c,v,6))||keep.some(v=>!apart(c,v,8))||taken.some(v=>!apart(c,v,8)))continue;
    const e=Math.cos(ang)*door*hw,f=Math.sin(ang)*door*hw;s.door=[s.x+e-nx*hh*.46,s.y+f-ny*hh*.46];s.step=[m[0]+e+nx*(w/2-8),m[1]+f+ny*(w/2-8)];
    taken.push(c);out.push(s);done=hw;last=HOUSE_TONES.indexOf(tone)}
   d+=done?done+gap:24;
  }
 }
 return out;
}
function street(L,roads,o={}){
 if(!Array.isArray(roads)||!roads.every(r=>Array.isArray(r?.pts)&&r.pts.length>1))throw Error('street(L,[{pts:[[x,y],[x,y]],w,surface,houses}],{keep,seed}) takes a list of streets');
 for(const s of houseSites(roads,o))dirtPath(L,[s.step,[(s.step[0]+s.door[0])/2,(s.step[1]+s.door[1])/2],s.door],{w:30,pebbles:0,grass:o.grass,tone:o.tone});
 for(const pass of['earth','cobbles'])for(const r of roads){const w=r.w||120,kind=r.surface||'earth';if(!['earth','cobbles','none'].includes(kind))throw Error("street: surface is 'earth', 'cobbles' or 'none', not "+kind);if(kind!==pass)continue;
  if(kind==='earth'){dirtPath(L,r.pts,{w,grass:o.grass,tone:o.tone});continue}
  const p=along(chaikin(r.pts,4),18),edge=k=>p.map(([x,y,d])=>[x-Math.sin(d)*(w/2+rr(-3,3))*k,y+Math.cos(d)*(w/2+rr(-3,3))*k]),band=poly([...edge(1),...edge(-1).reverse()]),xs=p.map(v=>v[0]),ys=p.map(v=>v[1]),x=Math.min(...xs)-w/2-6,y=Math.min(...ys)-w/2-6;
  ink(L,band,12,rgb(TONE.earth[1],.72),mat(100,6));ink(L,band,5,'#2c241ec0',mat(120));cobbles(L,band,{x,y,w:Math.max(...xs)+w/2+6-x,h:Math.max(...ys)+w/2+6-y,tone:o.stone||[[132,124,114],[120,112,104],[142,134,124],[110,104,98]],size:24})}
}
function streetHouses(L,roads,o={}){
 if(!PROPS.hippedRoof)throw Error('streetHouses needs hippedRoof in artwork.json');
 for(const s of houseSites(roads,o))place(L,'hippedRoof',s.x,s.y,{w:s.w,h:s.h,tone:s.tone,chimney:s.chimney,rot:s.rot});
}

/* ---- plants ---------------------------------------------------------------- */
/* One pointed leaf: base x,y, direction t, length l. A dark ink line, a flat colour and a lighter half */
function inkLeaf(L,x,y,t,l,c,k,top,o={}){const e=l*(o.wide||.3),X=x+Math.cos(t)*l,Y=y+Math.sin(t)*l,b=rr(-.12,.12)*l,nx=-Math.sin(t),ny=Math.cos(t),mx=x+Math.cos(t)*l*.42,my=y+Math.sin(t)*l*.42,p=new Path2D(),h=new Path2D();
 p.moveTo(x,y);p.quadraticCurveTo(mx+nx*(e*1.5+b),my+ny*(e*1.5+b),X,Y);p.quadraticCurveTo(mx-nx*(e*1.5-b),my-ny*(e*1.5-b),x,y);ink(L,p,o.ink||1.9,'#07110b',mat(top-24));fill(L,p,rgb(c,k),mat(top,16));
 const s=nx*.8+ny*.6>0?-1:1;h.moveTo(x,y);h.quadraticCurveTo(mx+s*nx*(e*1.3)+nx*b,my+s*ny*(e*1.3)+ny*b,X,Y);h.quadraticCurveTo(mx+nx*b,my+ny*b,x,y);L.a.fillStyle=tint(c.map((v,i)=>v+[26,24,6][i]),.55,k*1.1);L.a.fill(h)}
/* A round leafy crown in ink and flat colour, for trees and bushes: a dark body, rings of leaves pointing outward, loose dabs of
   colour between them, and lighter sprays of leaves toward the middle. o.leaf: length of a leaf */
function leafCrown(L,r,c,o={}){const len=o.leaf||6+r*.1,ph=R()*TAU,edge=u=>1+.035*Math.sin(u*3+ph)+.03*Math.sin(u*5+ph*2),lt=c.map((v,i)=>v+[44,34,16][i]),
  body=k=>smooth(Array.from({length:26},(_,i)=>{const u=i/26*TAU;return[Math.cos(u)*r*k*edge(u),Math.sin(u)*r*k*edge(u)]}));
 ink(L,body(.84),2.4,'#07110b');fill(L,body(.84),rgb(c,.34),mat(150,12));
 const ring=(d,k,top,j=.09)=>{const n=Math.round(TAU*r*d/(len*.46)),s=R()*TAU;for(let i=0;i<n;i++){const u=s+i/n*TAU+rr(-.04,.04),q=(r*d-len*.55)*edge(u)*rr(1-j,1+j*.5);inkLeaf(L,Math.cos(u)*q,Math.sin(u)*q,u+rr(-.45,.45),len*rr(.85,1.18),c,k*rr(.86,1.14)*(1+.14*Math.cos(u+2.4)),top)}};
 ring(.95,.52,160,.03);ring(.85,.66,172);
 // the body between the leaves: flat, a little lighter toward the middle
 const g=L.a.createRadialGradient(-r*.12,-r*.14,r*.05,0,0,r*.74);g.addColorStop(0,rgb(c,.76));g.addColorStop(.6,rgb(c,.56));g.addColorStop(1,rgb(c,.42));fill(L,body(.68),g,mat(184,14));
 for(let i=0,n=r*r/(len*len)*9;i<n;i++){const u=R()*TAU,d=Math.sqrt(R())*r*.72,e=new Path2D();e.ellipse(Math.cos(u)*d,Math.sin(u)*d,len*rr(.1,.24),len*rr(.07,.13),u+rr(-.8,.8),0,TAU);fill(L,e,rgb(c,R()<.3?.4:rr(.78,1)),null)}
 // loose groups of leaves, overlapping and uneven, the lightest near the middle
 const G=o.sprays||Math.round(6+r/7),at0=[];for(let i=0;i<G;i++){const u=i*2.39996+ph+rr(-.35,.35),d=Math.sqrt((i+.3)/G)*r*.66*rr(.8,1.12);at0.push([Math.cos(u)*d,Math.sin(u)*d,d])}at0.sort((p,q)=>q[2]-p[2]);
 for(const[x,y,d]of at0){const q=1-d/r,f=R()*TAU,N=4+R()*6|0;for(let j=0;j<N;j++){const s=rr(0,len*.95),e=R()*TAU,X=x+Math.cos(e)*s,Y=y+Math.sin(e)*s,out=Math.atan2(Y,X),t=d<r*.25?f+rr(-1.7,1.7):out+rr(-.95,.95);inkLeaf(L,X,Y,t,len*rr(.55,1),lt,(.56+q*.42)*rr(.86,1.12),200+q*40|0)}}
}
/* tree seen from above. kind 'broad' (default) or 'pine'. r canopy radius. shadow = [dx,dy] of the cast shadow (low sun) */
PROPS.tree=(L,o)=>{
 const r=o.r||110,[sx,sy]=o.shadow||[r*.5,r*.16],c=o.color||pick(TONE.leaf),pine=o.kind==='pine',{a,m}=L;
 const out=smooth(Array.from({length:16},(_,i)=>{const t=i/16*TAU;return[Math.cos(t)*r*rr(.88,1.04),Math.sin(t)*r*rr(.88,1.04)]}));
 if(L.s)castShadow(L,out,14,'#0a0c10a0');else{a.save();a.filter=`blur(${14*Q}px)`;a.translate(sx,sy);fill(L,out,'#0a0c10a0');a.restore()}   // L.s: made as reusable artwork, the shadow is placed apart
 for(let i=0;i<(o.roots??3);i++){const t=R()*TAU,l=r*rr(.98,1.06),q=line([Math.cos(t)*r*.8,Math.sin(t)*r*.8],[Math.cos(t+.04)*l*.93,Math.sin(t+.04)*l*.93],[Math.cos(t+.07)*l,Math.sin(t+.07)*l]);ink(L,q,rr(4.5,6.5),INK,mat(140));ink(L,q,rr(2.5,4),'#3e3024',mat(160,10))}
 if(pine){
  // shaggy boughs in ink: ragged tiers of long spikes, each lighter and smaller than the one below
  for(let k=0;k<5;k++){const R0=r*[1.04,.88,.7,.5,.3][k],n=[40,36,30,24,16][k],s=R()*TAU,p=new Path2D(),h=new Path2D();for(let i=0;i<n;i++){const t=s+i/n*TAU,q=R0*rr(.8,1.06),e=R0*rr(.62,.72),f=t+TAU/n*.5,b=t+rr(-.05,.05);i?p.lineTo(Math.cos(t-TAU/n*.5)*e,Math.sin(t-TAU/n*.5)*e):p.moveTo(Math.cos(t-TAU/n*.5)*e,Math.sin(t-TAU/n*.5)*e);p.lineTo(Math.cos(b)*q,Math.sin(b)*q);p.lineTo(Math.cos(f)*e*.97,Math.sin(f)*e*.97)}p.closePath();
   if(k){a.save();a.shadowColor='#04100acc';a.shadowBlur=3*Q;a.shadowOffsetX=1.5*Q;a.shadowOffsetY=2.5*Q;fill(L,p,'#07110b');a.restore()}ink(L,p,2.6,'#07110b',mat(140+k*18));fill(L,p,rgb(c.map((v,i)=>v+[-10,2,-6][i]),.5+k*.13),mat(150+k*20,16));
   const q=new Path2D();for(let i=0;i<n*2;i++){const t=R()*TAU,d=R0*rr(.3,.72),l=R0*rr(.12,.24),u=t+rr(-.2,.2),w=1.5,x=Math.cos(t)*d,y=Math.sin(t)*d,z=i%3?h:q;z.moveTo(x-Math.sin(u)*w,y+Math.cos(u)*w);z.lineTo(x+Math.cos(u)*l,y+Math.sin(u)*l);z.lineTo(x+Math.sin(u)*w,y-Math.cos(u)*w);z.closePath()}
   a.fillStyle=tint(c.map((v,i)=>v+[10,26,6][i]),.8,.72+k*.13);a.fill(h);a.fillStyle='rgba(7,17,11,.62)';a.fill(q)}
  return}
 leafCrown(L,r,c)
};
/* fern clump: fronds with leaflets */
PROPS.fern=(L,o)=>{const r=o.r||26,c=o.color||[96,142,68],n=o.n||8,s0=R()*TAU;dropShadow(L,circle(0,0,r*.6),8);for(let i=0;i<n;i++){const k=(i*3)%n,t=s0+k/n*TAU+rr(-.16,.16),l=r*(i<n/2?rr(1.02,1.18):rr(.72,.88)),bend=rr(-.3,.3),lit=c.map(v=>v*(i<n/2?rr(.78,.88):rr(.98,1.12))),pt=s=>[Math.cos(t+bend*s)*l*s,Math.sin(t+bend*s)*l*s],top=176+i*5;
 // leaflets in pairs, longest a third of the way out, all in one ink outline
 const leaves=[];for(let s=.16;s<.97;s+=.095){const[x,y]=pt(s),q=l*.3*Math.sin(Math.min(1,s*1.9+.25)*Math.PI*.5)*(1-s*.78);for(const e of[-1,1]){const u=t+bend*s*1.6+e*(1.18-s*.35),p=new Path2D(),X=x+Math.cos(u)*q,Y=y+Math.sin(u)*q,w=l*.052,ox=-Math.sin(u)*w,oy=Math.cos(u)*w;p.moveTo(x,y);p.quadraticCurveTo((x*2+X)/3+ox,(y*2+Y)/3+oy,X,Y);p.quadraticCurveTo((x*2+X)/3-ox,(y*2+Y)/3-oy,x,y);p.closePath();leaves.push([p,e])}}
 const rib=line(...[0,.25,.5,.75,1].map(pt));for(const[p]of leaves)ink(L,p,1.9,'#10200c',mat(top-40));ink(L,rib,2.6,'#10200c');for(const[p,e]of leaves)fill(L,p,rgb(lit,e<0?1.1:.94),mat(top,16));ink(L,rib,1,rgb(lit,1.4),mat(top+8))}
 for(let i=0;i<4;i++){const a=R()*TAU;Inked.rod(L,arcLine(Math.cos(a)*2,Math.sin(a)*2,1.8,a,a+4),1,[156,176,84],226,{k:.6})}};
/* wild or garden flowers. colors: list of petal colours */
PROPS.flowers=(L,o)=>{const cols=o.colors||[[246,214,96],[226,112,164],[250,244,232],[146,128,220]],s=o.spread||22,n=o.n||9,put=[];
 for(let i=0;i<n;i++){let p,k=0;do p=[rr(-s,s),rr(-s*.7,s*.7)];while(k++<10&&put.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<s*.36));put.push(p)}
 for(const[x,y]of put){const a=R()*TAU;for(let k=0;k<4;k++)at(L,x,y,()=>Inked.leaf(L,rr(6.5,9),[92,140,62].map(v=>v*rr(.85,1.12)),.2,164),a+k*TAU/4+rr(-.4,.4))}
 for(const[x,y]of put){const c=pick(cols),r=rr(3.2,4.6),m=pick([5,5,6]),a=R()*TAU;at(L,x,y,()=>{const petal=k=>{const t=k/m*TAU,p=new Path2D();p.ellipse(Math.cos(t)*r*.72,Math.sin(t)*r*.72,r*.62,r*.46,t,0,TAU);return p};for(let k=0;k<m;k++)ink(L,petal(k),2,INK,mat(170));for(let k=0;k<m;k++){const p=petal(k),t=k/m*TAU;fill(L,p,rgb(c,k%2?1:.93),mat(206,30));ink(L,line([Math.cos(t)*r*.4,Math.sin(t)*r*.4],[Math.cos(t)*r*.95,Math.sin(t)*r*.95]),.55,rgb(c,.62))}Inked.body(L,circle(0,0,r*.36),c[0]>240&&c[2]<120?[178,96,40]:[244,184,56],222,{d:.4,ink:.8,drop:0})},a)}};
/* tree stump with rings; axe:true leaves an axe in it */
PROPS.stump=(L,o)=>{const r=o.r||26,c=o.color||[196,148,92],m=5+(R()*2|0),z=R()*TAU,pts=[];for(let i=0;i<m*4;i++){const a=z+i/(m*4)*TAU,k=[1.3,1.06,.95,1.06][i%4]*rr(.96,1.04);pts.push([Math.cos(a)*r*k,Math.sin(a)*r*k])}
 // bark running out into the roots, then the sawn face with its rings
 const p=smooth(pts);dropShadow(L,p,12);Inked.body(L,p,[112,78,50],168,{d:r*.07,ink:2.1,drop:0,shine:10});clipTo(L,p,()=>{for(let i=0;i<34;i++){const a=i/34*TAU+rr(-.05,.05);ink(L,line([Math.cos(a)*r*.8,Math.sin(a)*r*.8],[Math.cos(a+rr(-.05,.05))*r*rr(1,1.2),Math.sin(a)*r*rr(1,1.2)]),rr(.9,1.7),i%3?'#2e1a10b0':'#c08c5a90')}});
 const f=Inked.lump(r*.83,12,.03);wood(L,f,-r,-r,r*2,r*2,c,{top:222,knots:0,ink:1.8});for(let k=1;k<6;k++)ink(L,smooth(ngon(11,r*.8*k/6,R(),r*.77*k/6).map(v=>[v[0]+r*.05+rr(-.6,.6),v[1]+rr(-.6,.6)])),k===5?1.3:.9,'#7a4a2690');for(let i=0;i<3;i++)crack(L,r*.05,0,r*rr(.4,.7),z+i*2.1,1.2);
 if(o.axe){at(L,0,0,()=>{wood(L,box(-2,-3,46,6,2),-2,-3,46,6,[150,110,70],{top:235,ink:1.6,knots:0});const b=poly([[-10,-12],[4,-9],[4,9],[-10,12],[-6,0]]);fill(L,b,rgb(TONE.iron),mat(240,220));ink(L,b,1.8);ink(L,line([-9,-10],[-9,10]),1.4,'#e8eef8')},o.axe===true?.5:o.axe)}};
/* reusable plants (engine/reuse.js): a tree's shadow is kept apart, so it falls where shadow:[dx,dy] says */
reusableProp('tree',{n:4,box:300,sizeBy:['r',110,100],free:['shadow'],shade:o=>o.shadow||[(o.r||110)*.5,(o.r||110)*.16]});
reusableProp('fern',{box:84,turn:TAU,sizeBy:['r',26,26]});reusableProp('flowers',{box:80,turn:TAU});reusableProp('stump',{box:130,turn:TAU,n:4,sizeBy:['r',26,26]});
/* fallen log, long axis horizontal */
PROPS.log=(L,o)=>{const l=o.l||130,r=o.r||16,c=o.color||[104,80,58],h=l/2,N=Math.max(5,Math.round(l/22)),up=[],lo=[];
 for(let i=0;i<=N;i++){const x=-h+i*l/N,k=1-i/N*.1;up.push([x,-r*k*rr(.93,1.05)]);lo.push([x,r*k*rr(.93,1.05)])}const p=poly([...up,[h+r*.16,-r*.45],[h+r*.2,0],[h+r*.16,r*.45],...lo.reverse(),[-h-r*.16,r*.45],[-h-r*.2,0],[-h-r*.16,-r*.45]]);
 // the stub of a branch, sawn off
 const s=R()<.5?-1:1,bx=rr(-.2,.25)*l,a=s*rr(.9,1.25),q=line([bx,s*r*.5],[bx+Math.cos(a)*r*1.5,s*r*.5+Math.sin(a)*r*1.3]),e=[bx+Math.cos(a)*r*1.5,s*r*.5+Math.sin(a)*r*1.3];dropShadow(L,p,11);ink(L,q,r*.72+3,INK,mat(150));ink(L,q,r*.72,rgb(c,.86),mat(176,12));at(L,...e,()=>{const o2=new Path2D();o2.ellipse(0,0,r*.18,r*.38,0,0,TAU);fill(L,o2,'#c89c68',mat(190,12));ink(L,o2,1.3)},a);
 // round trunk: dark flanks, a lit back
 fill(L,p,rgb(c),mat(170,12));clipTo(L,p,()=>{const g=L.a.createLinearGradient(0,-r,0,r),m=L.m.createLinearGradient(0,-r,0,r);for(const[k,v,z]of[[0,.62,150],[.3,1.16,212],[.55,.96,206],[1,.44,146]]){g.addColorStop(k,rgb(c,v));m.addColorStop(k,mat(z,12))}fill(L,p,g,m);
  // plates of bark: broken, wandering furrows in ink with a lit lip
  for(let j=-3;j<=3;j++){let x=-h+rr(0,10);while(x<h-6){const n=rr(12,30),y=j*r*.27+rr(-1,1),f=new Path2D();f.moveTo(x,y);f.quadraticCurveTo(x+n*.5,y+rr(-2.6,2.6),x+n,y+rr(-1.4,1.4));ink(L,f,rr(1,1.9),'#1a0f0ac8',mat(150,6));L.a.save();L.a.translate(.4,1.3);ink(L,f,.8,rgb(c.map(v=>v+30),1.1));L.a.restore();x+=n+rr(3,9)}}
  const kx=rr(-.35,.1)*l,ky=rr(-.3,.3)*r;for(const k of[1,.62,.26]){const f=new Path2D();f.ellipse(kx,ky,r*.4*k,r*.27*k,0,0,TAU);if(k===1)fill(L,f,rgb(c,.8));ink(L,f,1.2,'#1a0f0ad0')}});ink(L,p,2.3);
 // sawn ends: from above only a pale, chipped rim of bare wood shows
 clipTo(L,p,()=>{for(const d of[-1,1]){const q=new Path2D();q.moveTo(d*(h+r),-r*1.2);q.lineTo(d*(h-r*.12),-r*1.2);for(let i=1;i<9;i++){const v=-1.2+i*.3;q.lineTo(d*(h-r*(.1+.2*(1-Math.min(1,v*v)))+rr(-1,1)),r*v)}q.lineTo(d*(h+r),r*1.2);q.closePath();fill(L,q,rgb([204,160,106],d<0?1:.84),mat(168,12));ink(L,q,1.3);for(let i=0;i<4;i++){const y=rr(-.7,.7)*r;ink(L,line([d*(h-r*.1),y],[d*(h+r*.16),y+rr(-1,1)]),.8,'#6a4426b0')}}});ink(L,p,2.3);
 if(o.moss!==false)for(let i=0;i<3;i++){const x=rr(-h*.75,h*.7),y=rr(-r*.8,r*.1),g=[96,128,58],b=smooth(ngon(10,rr(8,15),R(),rr(5,8)).map(v=>[v[0]*rr(.75,1.2)+x,v[1]*rr(.75,1.2)+y]));clipTo(L,p,()=>{fill(L,b,rgb(g,.8),mat(216,6));ink(L,b,1.3,'#1a260cd0');for(let k=0;k<12;k++)fill(L,circle(x+rr(-9,9),y+rr(-5,5),rr(1,2.1)),rgb(g,rr(1,1.4)))})}};

reusableProp('log',{n:3,box:o=>[(o.l||130)+50,(o.r||16)*2+50]});

/* ---- garden ------------------------------------------------------------------ */
/* fence along points. kind: 'rail' split rails between posts, 'picket' pointed pales on a rail, 'wattle' woven rods */
function fence(L,pts,o={}){
 const p=line(...pts),c=o.color||[136,98,62],kind=o.kind||'rail';
 if(kind==='wattle'){
  L.a.save();L.a.filter=`blur(${5*Q}px)`;L.a.translate(5,5);ink(L,p,12,'#0a060c99');L.a.restore();
  ink(L,p,14,INK,mat(150));ink(L,p,10.5,rgb(c,.45),mat(170,10));
  // rods weave past each stake in turn
  let i=0;for(const[x,y,d]of along(pts,6.5)){i++;at(L,x,y,()=>{for(const s of[-1,1]){const u=s*(i%2?1:-1),q=new Path2D();q.moveTo(-6,s*2.6+u*1.5);q.quadraticCurveTo(0,s*2.6-u*2.2,6,s*2.6+u*1.5);ink(L,q,4.3,'#1a0e08d0');ink(L,q,2.9,rgb(c,rr(.86,1.22)),mat(200,24))}},d)}
  for(const[x,y]of[...along(pts,26),pts[pts.length-1]]){const q=circle(x,y,4.6);dropShadow(L,q,7);fill(L,q,rgb(c,1.12),mat(228,24));ink(L,circle(x,y,2.2),.8,'#4a2e1ab0');ink(L,q,1.7)}
  return;
 }
 const posts=[];pts.forEach((a,i)=>{const b=pts[i+1];if(!b)return posts.push([...a,i?posts[posts.length-1][2]:0]);const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/46)),d=Math.atan2(b[1]-a[1],b[0]-a[0]);for(let k=0;k<n;k++)posts.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n,d])});
 for(let i=0;i<posts.length-1;i++){const[a,b]=[posts[i],posts[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);at(L,(a[0]+b[0])/2,(a[1]+b[1])/2,()=>{
  const rail=(y,h,k,top)=>{const t=rr(-1,1),q=poly([[-l/2-2,y-h/2+t],[l/2+2,y-h/2-t],[l/2+2,y+h/2-t],[-l/2-2,y+h/2+t]]);dropShadow(L,q,9);wood(L,q,-l/2-2,y-h/2-1,l+4,h+2,c.map(v=>v*k),{top,ink:1.6,knots:.3})};
  if(kind==='picket'){rail(1.8,4.6,.72,160);const n=Math.round(l/8);for(let k=0;k<n;k++){const x=-l/2+(k+.5)*l/n,w=l/n-1.8,q=poly([[x-w/2,-4],[x,-5.6],[x+w/2,-4],[x+w/2,-.4],[x-w/2,-.4]]);dropShadow(L,q,6);fill(L,q,rgb(c,rr(1.02,1.24)),mat(222,24));ink(L,q,1.4)}}
  else{rail(2.8,4.6,.68,150);rail(-1.6,6,1.08,204)}
 },Math.atan2(b[1]-a[1],b[0]-a[0]))}
 // post heads: end grain, turned with the run
 for(const[x,y,d]of posts)at(L,x,y,()=>{const q=slab(-6.2,-6.6,12.4,13.2,.8,2);dropShadow(L,q,12);fill(L,q,rgb(c,1.2),mat(236,24));for(const r of[4,2.1])ink(L,circle(.6,-.4,r),.9,'#5a3820b0');ink(L,line([.6,-.4],[5,3.6]),1,'#3a2214c0');ink(L,q,1.9)},d+rr(-.06,.06));
}
/* one garden plant. kind: cabbage leek bean carrot herb */
const CROPS={
 cabbage(L,x,y,s){const c=[96,140,110];dropShadow(L,circle(x,y,s*.9),5);for(let k=3;k>0;k--){const n=5+k;for(let i=0;i<n;i++){const t=i/n*TAU+k*.6,d=s*k/4.2,q=smooth(ngon(7,s*.36*(1+k*.12),t).map(v=>[v[0]+x+Math.cos(t)*d,v[1]+y+Math.sin(t)*d]));fill(L,q,rgb(c,1.2-k*.12),mat(160+(3-k)*30,60));ink(L,q,1)}}fill(L,circle(x,y,s*.28),rgb([170,200,150]),mat(240,80));ink(L,circle(x,y,s*.28),1)},
 leek(L,x,y,s){for(let i=0;i<7;i++){const t=i/7*TAU+rr(-.2,.2),l=s*rr(.8,1.2);ink(L,line([x,y],[x+Math.cos(t)*l*.5,y+Math.sin(t)*l*.5+1],[x+Math.cos(t)*l,y+Math.sin(t)*l]),2.6,rgb([92,138,96],rr(.85,1.2)),mat(185,40))}fill(L,circle(x,y,2.6),'#d8e0c0',mat(210))},
 carrot(L,x,y,s){for(let i=0;i<9;i++){const t=R()*TAU,l=s*rr(.5,1);ink(L,line([x,y],[x+Math.cos(t)*l,y+Math.sin(t)*l]),1.1,rgb([86,132,64],rr(.9,1.25)),mat(180,20));fill(L,circle(x+Math.cos(t)*l,y+Math.sin(t)*l,2),rgb([96,146,70],1.1),mat(190))}fill(L,circle(x,y,2.4),'#d8782a',mat(170))},
 bean(L,x,y,s){for(let i=0;i<6;i++){const t=R()*TAU,d=rr(3,s*.8);fill(L,smooth(ngon(5,s*.3,t).map(v=>[v[0]+x+Math.cos(t)*d,v[1]+y+Math.sin(t)*d])),rgb([82,124,64],rr(.85,1.2)),mat(200,40));}dropShadow(L,circle(x,y,3),4);wood(L,circle(x,y,3),x-3,y-3,6,6,[160,124,80],{top:250,knots:0,ink:1.2});if(R()<.5)fill(L,circle(x+rr(-6,6),y+rr(-6,6),2.2),'#e4e0f0',mat(210,0,20))},
 herb(L,x,y,s){const c=pick([[104,130,96],[120,140,100],[90,118,88]]);for(let i=0;i<14;i++){const t=R()*TAU,d=R()*s*.7;fill(L,circle(x+Math.cos(t)*d,y+Math.sin(t)*d,rr(2,3.4)),rgb(c,rr(.8,1.25)),mat(190,30))}if(R()<.7){const f=pick([[176,140,220],[236,216,120],[240,240,232]]);for(let i=0;i<5;i++)fill(L,circle(x+rr(-s*.5,s*.5),y+rr(-s*.5,s*.5),1.8),rgb(f),mat(215,0,30))}}
};
/* raised bed: boards, tilled soil in furrows, a crop in rows along its long side */
function gardenBed(L,x,y,w,h,o={}){
 const b=box(x,y,w,h,3),long=h>w;dropShadow(L,b,8);
 fill(L,b,rgb([62,46,32]),mat(130,10));clipTo(L,b,()=>{for(let i=0;i<w*h/16;i++){const cx=x+R()*w,cy=y+R()*h;fill(L,circle(cx,cy,rr(1,2.6)),R()<.5?'#2a1c10':'#7a5a3a',mat(rr(120,160)|0))}const rows=o.rows||(long?Math.max(1,Math.round(w/22)):Math.max(1,Math.round(h/22)));
  for(let r=0;r<=rows;r++){const u=r/rows;const q=long?line([x+w*u,y],[x+w*u+rr(-1,1),y+h]):line([x,y+h*u],[x+w,y+h*u+rr(-1,1)]);ink(L,q,3,'#1e140c70',mat(110))}
  const crop=CROPS[o.crop||'cabbage'],sz=o.size||(o.crop==='leek'||o.crop==='carrot'?9:13),step=o.step||sz*2.1;
  for(let r=0;r<rows;r++){const u=(r+.5)/rows;for(let v=step*.6;v<(long?h:w)-step*.3;v+=step*rr(.9,1.1)){if(R()<(o.gaps??.06))continue;crop(L,long?x+w*u+rr(-2,2):x+v,long?y+v:y+h*u+rr(-2,2),sz)}}});
 const t=6;for(const q of[[x-t,y-t,w+t*2,t],[x-t,y+h,w+t*2,t],[x-t,y,t,h],[x+w,y,t,h]])wood(L,slab(...q,.5,2),...q,[132,98,64],{top:205,ink:1.6,knots:.4});
}
/* rain barrel with a dark water surface */
PROPS.waterButt=(L,o)=>{const r=o.r||26,c=o.color||[142,96,58];dropShadow(L,circle(0,0,r),14);Inked.body(L,circle(0,0,r),[112,120,138],206,{d:1.8,shine:180,ink:2.2,drop:0});
 // stave ends round the water
 const n=16;for(let i=0;i<n;i++){const a=i/n*TAU,b=a+TAU/n,p=new Path2D();p.arc(0,0,r*.92,a,b);p.arc(0,0,r*.76,b,a,true);p.closePath();fill(L,p,rgb(c,rr(.9,1.2)),mat(222,30));ink(L,p,1.1)}
 const w=circle(0,0,r*.76);fill(L,w,'#33606e',mat(130,245));clipTo(L,w,()=>{L.a.save();const q=new Path2D();q.rect(-90,-90,180,180);q.arc(r*.1,r*.1,r*.74,0,TAU,true);L.a.fillStyle='#0c1c2880';L.a.fill(q,'evenodd');L.a.restore();const x=rr(-5,5),y=rr(-5,5);for(const k of[.2,.4,.62])ink(L,arcLine(x,y,r*k,k*4,k*4+4.4),1.1,'#b6dee0a8')});ink(L,w,1.7);
 at(L,rr(-7,7),rr(-7,7),()=>Inked.leaf(L,8,[196,132,54],.34,150),R()*TAU)};
/* split logs stacked against a wall; length along x, depth along y (wall at the top) */
PROPS.woodpile=(L,o)=>{const w=o.w||150,d=o.d||44,b=box(-w/2,-d/2,w,d,4);dropShadow(L,b,10);fill(L,b,'#1a100a',mat(120));for(let row=0;row<3;row++)for(let x=-w/2+8;x<w/2-6;x+=rr(14,19)){const y=-d/2+7+row*(d-12)/2.4+rr(-2,2),r=rr(6.5,9),p=smooth(ngon(R()<.5?3:7,r,R(),r*rr(.85,1)).map(v=>[v[0]+x,v[1]+y]));wood(L,p,x-r,y-r,r*2,r*2,[188,146,98],{top:215-row*12,knots:0,ink:1.5});ink(L,circle(x,y,r*.45),.8,'#5a3a1e88');fill(L,box(x-r-1,y-r-1,3,r*2+2),'#4a3020',mat(190))}ink(L,b,2)};
/* iron lantern on a short post; put flame or candleGlow on it in fx */
PROPS.lantern=(L,o)=>{if(o.post!==false){dropShadow(L,circle(0,0,9),8);wood(L,circle(0,0,9),-9,-9,18,18,[120,86,56],{top:200,knots:0})}const b=box(-8.5,-8.5,17,17,2.5);dropShadow(L,b,6);fill(L,b,rgb(TONE.iron,.45),mat(214,200));
 for(let i=0;i<4;i++)at(L,0,0,()=>{const p=poly([[-5.6,-7.6],[5.6,-7.6],[3.1,-3.6],[-3.1,-3.6]]),g=L.a.createLinearGradient(0,-8,0,-3);g.addColorStop(0,'#ff9a38');g.addColorStop(1,'#ffe9a8');fill(L,p,g,mat(196,120,255));ink(L,p,1)},i*TAU/4);
 for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]])iron(L,line([x*7,y*7],[x*3,y*3]),1.5,232);
 const t=box(-3.7,-3.7,7.4,7.4,1.5);fill(L,t,rgb(TONE.iron,.8),mat(244,200));ink(L,t,1.2);for(const[x,y]of[[-1.8,0],[1.8,0],[0,-1.8],[0,1.8]])fill(L,circle(x,y,.7),'#ffcf7a',mat(230,0,220));
 iron(L,arcLine(0,0,5.6,-.55,.95),1.2,250);ink(L,b,1.5);for(const x of[-1,1])for(const y of[-1,1]){fill(L,circle(x*7.4,y*7.4,1.4),'#c9ccd6',mat(240,220));ink(L,circle(x*7.4,y*7.4,1.4),.7)}};

/* ---- cottage ------------------------------------------------------------------ */
/* timber-framed walls with limewashed daub on a fieldstone footing.
   Same rules as wallPath: walk with the room on your RIGHT, 42 thick, drawn outside the line. Break the list at a doorway. */
function cottageWalls(L,pts,o={}){
 if(o.occlude!==false)occludeRun(pts,o.closed);const n=pts.length,T=42,segs=[],daub=o.daub||TONE.daub,beam=o.beam||TONE.darkwood,foot=o.footing||[[132,126,120],[118,114,112],[144,136,126]];
 for(let i=0;i<(o.closed?n:n-1);i++){const a=pts[i],b=pts[(i+1)%n],d=Math.atan2(b[1]-a[1],b[0]-a[0]);segs.push({a,b,d,l:Math.hypot(b[0]-a[0],b[1]-a[1])})}
 const turn=(p,q)=>{let t=q.d-p.d;while(t>Math.PI)t-=TAU;while(t<-Math.PI)t+=TAU;return t};
 segs.forEach((s,i)=>{const p=segs[i-1]||(o.closed&&segs[segs.length-1]),q=segs[i+1]||(o.closed&&segs[0]);s.e0=p?Math.tan(turn(p,s)/2):0;s.e1=q?Math.tan(turn(s,q)/2):0});
 const band=(s,v0,v1)=>poly([[-s.e0*v0,-v0],[s.l+s.e1*v0,-v0],[s.l+s.e1*v1,-v1],[-s.e0*v1,-v1]]);
 const sh=new Path2D();for(const s of segs){const c=Math.cos(s.d),m=Math.sin(s.d),P=(u,v)=>[s.a[0]+c*u+m*v,s.a[1]+m*u-c*v];sh.addPath(poly([P(0,0),P(s.l,0),P(s.l+s.e1*T,T),P(-s.e0*T,T)]))}
 wallShade(L,sh,ptsBox(pts,T*3));
 for(const s of segs)at(L,s.a[0],s.a[1],()=>{
  let u=-s.e0*(T+8);while(u<s.l+s.e1*(T+8)-2){const l=rr(14,24),q=[u,-T-9,Math.min(l,s.l+s.e1*(T+8)-u)-1,12];stone(L,slab(...q,1.2,4),...q,pick(foot),{top:175,ink:1.6,hatch:1});u+=l}
  const d=band(s,7,T-7);stone(L,d,-s.e0*T,-T,s.l+(s.e0+s.e1)*T,T,pick(daub),{top:222,ink:1.4,hatch:s.l/30,shine:10});
  for(const[v0,v1]of[[0,7],[T-7,T]]){const q=band(s,v0,v1);wood(L,q,-s.e0*v1,-v1,s.l+(s.e0+s.e1)*v1,v1-v0,pick(beam),{top:232,ink:1.6,knots:.5})}
  const k=Math.max(1,Math.round(s.l/(o.posts||120)));for(let i=1;i<k;i++){const x=s.l*i/k,q=[x-7,-T-1,14,T+2];wood(L,slab(...q,.4,2),...q,pick(beam).map(v=>v*1.1),{top:240,ink:1.8,knots:0})}
 },s.d);
 const post=(x,y)=>{const q=[x-11,y-11,22,22];dropShadow(L,slab(...q),6);wood(L,slab(...q,.5,3),...q,[100,68,46],{top:248,ink:2.2,knots:0});for(const r of[7,4])ink(L,circle(x+rr(-1,1),y+rr(-1,1),r),.9,'#2a180c88')};
 segs.forEach((s,i)=>{const p=segs[i-1]||(o.closed&&segs[segs.length-1]);if(!p)return;const m=p.d+turn(p,s)/2,k=T/2/Math.cos(turn(p,s)/2);post(s.a[0]+Math.sin(m)*k,s.a[1]-Math.cos(m)*k)});
 if(!o.closed)for(const[s,e]of[[segs[0],0],[segs[segs.length-1],1]]){const x=e?s.b[0]:s.a[0],y=e?s.b[1]:s.a[1],k=e?-11:11;post(x+Math.sin(s.d)*T/2+Math.cos(s.d)*k,y-Math.cos(s.d)*T/2+Math.sin(s.d)*k)}
}
/* a straight stair between two floors: call it on both at the same place, so that the two pictures line up.
   x,y = left end of its lowest step, w wide, n steps, climbing north; turn it with at(). down:true = the same stair seen from the floor above, sinking into the dark.
   style 'wood' or 'stone', tread = depth of a step. (stairs() is only a dark way out of the map.) */
function stairRun(L,x,y,w=80,n=8,o={}){
 const t=o.tread||24,H=n*t,rock=o.style==='stone',base=o.tone||(rock?[158,152,148]:[176,132,88]),run=box(x-9,y-H,w+18,H,2);
 dropShadow(L,run,14);fill(L,run,rock?'#15121a':'#1a0f0c',mat(90));
 for(let i=0;i<n;i++){const Y=y-(i+1)*t,far=n-1-i,k=o.down?1.12-far*(.98/Math.max(6,n)):.82+i*.05,q=[x,Y,w,t-3],top=o.down?190-far*18:120+i*14;if(k<.14)continue;
  if(rock)stone(L,slab(...q,.6,3),...q,base.map(v=>v*k),{top,ink:2.2,hatch:2});else wood(L,box(...q,2),...q,base.map(v=>v*k),{top,ink:2.2,knots:0});
  const g=L.a.createLinearGradient(0,Y,0,Y+t);g.addColorStop(0,'#0a050870');g.addColorStop(.45,'#0a050800');L.a.fillStyle=g;L.a.fillRect(x,Y,w,t-3);
  ink(L,line([x+4,Y+t-6],[x+w-4,Y+t-6]),2,`rgba(255,232,196,${o.down?Math.max(0,.5-far*.08):.5})`)}
 if(o.down){const g=L.a.createLinearGradient(0,y-H+30,0,y);g.addColorStop(0,'#05030800');g.addColorStop(1,'#050308c0');L.a.fillStyle=g;L.a.fillRect(x-9,y-H,w+18,H)}
 for(const X of[x-9,x+w]){const q=[X,y-H,9,H];rock?stone(L,slab(...q,.5,2),...q,base.map(v=>v*.78),{top:214,ink:2,hatch:2}):wood(L,box(...q,2),...q,[104,70,44],{top:214,ink:2,knots:0})}
}
/* the outline of right-angled boxes [x,y,w,h] taken together: one path without the lines where they overlap */
function boxesPath(rects){
 const ax=k=>[...new Set(rects.flatMap(r=>[r[k],r[k]+r[k+2]]))].sort((a,b)=>a-b),X=ax(0),Y=ax(1),P=new Path2D(),next=new Map(),key=(i,j)=>i+','+j;
 const has=(i,j)=>i>=0&&j>=0&&i<X.length-1&&j<Y.length-1&&rects.some(r=>r[0]<=X[i]&&r[1]<=Y[j]&&r[0]+r[2]>=X[i+1]&&r[1]+r[3]>=Y[j+1]);
 const edge=(a,b,c,d)=>{const k=key(a,b);next.has(k)?next.get(k).push([c,d]):next.set(k,[[c,d]])};
 for(let i=0;i<X.length-1;i++)for(let j=0;j<Y.length-1;j++)if(has(i,j)){if(!has(i,j-1))edge(i,j,i+1,j);if(!has(i+1,j))edge(i+1,j,i+1,j+1);if(!has(i,j+1))edge(i+1,j+1,i,j+1);if(!has(i-1,j))edge(i,j+1,i,j)}
 while(next.size){let k=next.keys().next().value,q=k.split(',').map(Number);P.moveTo(X[q[0]],Y[q[1]]);while(next.has(k)){const l=next.get(k);q=l.pop();if(!l.length)next.delete(k);P.lineTo(X[q[0]],Y[q[1]]);k=key(...q)}P.closePath()}
 return P;
}
/* every timber and daub wall of one floor in a single call, so that they join: one shadow, one plaster, a post where walls meet.
   Unlike walls() and cottageWalls() the points run down the MIDDLE of the wall, 21 units each side. Right angles only.
   runs = partitions; end one on the middle line of the wall it meets, or free at a doorway.
   outer = the outside walls, walked with the house on the right; only these get a stone footing, on the outside */
function timberWalls(L,runs,o={}){
 const T=42,H=T/2,B=7,daub=o.daub||TONE.daub[0],beam=o.beam||TONE.darkwood,foot=o.footing||[[132,126,120],[118,114,112],[144,136,126]],outer=o.outer||[],segs=[];
 for(const r of[...runs,...outer]){if(o.occlude!==false)occludeRun(r,false);
  for(let i=0;i<r.length-1;i++){const[a,b]=[r[i],r[i+1]];if(a[0]!==b[0]&&a[1]!==b[1])throw Error('timberWalls: right angles only, not '+a+' to '+b);
   segs.push({a,b,out:outer.includes(r),l:Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]),dx:Math.sign(b[0]-a[0]),dy:Math.sign(b[1]-a[1])})}}
 const u=(s,p)=>(p[0]-s.a[0])*s.dx+(p[1]-s.a[1])*s.dy,off=(s,p)=>Math.abs((p[0]-s.a[0])*s.dy-(p[1]-s.a[1])*s.dx);
 /* 2 = meets another wall at its end, 1 = runs into the side of one, 0 = free */
 const meet=(s,p)=>Math.max(0,...segs.map(q=>q===s||off(q,p)>.5||u(q,p)<-.5||u(q,p)>q.l+.5?0:u(q,p)<.5||u(q,p)>q.l-.5?2:1));
 const strip=(s,u0,u1,v0,v1)=>{const X=[s.a[0]+s.dx*u0+s.dy*v0,s.a[0]+s.dx*u1+s.dy*v1],Y=[s.a[1]+s.dy*u0-s.dx*v0,s.a[1]+s.dy*u1-s.dx*v1];return[Math.min(...X),Math.min(...Y),Math.abs(X[1]-X[0]),Math.abs(Y[1]-Y[0])]};
 const joints=[];for(const s of segs){s.e=[meet(s,s.a),meet(s,s.b)];[s.a,s.b].forEach((p,i)=>{if(s.e[i]&&!joints.some(j=>j[0]===p[0]&&j[1]===p[1]))joints.push(p)})}
 for(const s of segs)for(const q of segs)if(s.dx&&q.dy){const p=[q.a[0],s.a[1]],c=u(s,p),e=u(q,p);if(c>.5&&c<s.l-.5&&e>.5&&e<q.l-.5&&!joints.some(j=>j[0]===p[0]&&j[1]===p[1]))joints.push(p)}   // two walls that run through each other
 const reach=(s,on,free)=>strip(s,-(s.e[0]?on:free),s.l+(s.e[1]?on:free),-on,on),all=segs.map(s=>reach(s,H,0)),pale=boxesPath(segs.map(s=>reach(s,H-B,-B))),bb=ptsBox(segs.flatMap(s=>[s.a,s.b]),H);
 wallShade(L,boxesPath(all),ptsBox(segs.flatMap(s=>[s.a,s.b]),T*3),all);
 for(const s of segs)if(s.out){let v=-H-8;const e=s.l+H+8;while(v<e-2){const l=Math.min(rr(14,24),e-v),q=strip(s,v,v+l-1,H-3,H+9);stone(L,slab(...q,1.2,4),...q,pick(foot),{top:175,ink:1.6,hatch:1});v+=l}}
 fill(L,boxesPath(all),INK,mat(150));
 const end=e=>e===2?H:e===1?B-H:0;
 for(const s of segs)for(const v of[-H,H-B]){const q=strip(s,-end(s.e[0]),s.l+end(s.e[1]),v,v+B);wood(L,box(...q),...q,pick(beam),{top:232,ink:1.6,knots:.5})}
 const z=seed,k=rr(.8,1.16);seed=z;   // stone() varies its tone: take that out, or two floors of one house differ
 stone(L,pale,...bb,daub.map(v=>v/k),{top:222,ink:3,hatch:segs.reduce((n,s)=>n+s.l,0)/9,shine:10});
 for(const s of segs){const at=[0,s.l,...joints.filter(p=>off(s,p)<.5&&u(s,p)>.5&&u(s,p)<s.l-.5).map(p=>u(s,p))].sort((a,b)=>a-b);
  for(let i=0;i<at.length-1;i++){const d=at[i+1]-at[i],k=Math.max(1,Math.round(d/(o.posts||120)));for(let j=1;j<k;j++){const m=at[i]+d*j/k,q=strip(s,m-7,m+7,-H-1,H+1);wood(L,slab(...q,.4,2),...q,pick(beam).map(v=>v*1.1),{top:240,ink:1.8,knots:0})}}}
 for(const[x,y]of joints){const q=[x-14,y-14,28,28];wood(L,slab(...q,.5,3),...q,[100,68,46],{top:248,ink:2.2,knots:0});for(const r of[9,5])ink(L,circle(x+rr(-1,1),y+rr(-1,1),r),.9,'#2a180c88')}
}
/* casement window set into a 42-thick wall, seen from above: stone cheeks, a sill outside, a window board inside and the
   glass standing in its frame in the middle of the wall. The wall runs along x with its inner line at y 0 and the outside
   at the top (y -42), so x,y is a point on the line given to walls(), not the middle of the wall as for a door.
   The glass is left dark here; draw the 'windowGlass' sprite over it, 21 units outward, so it can glow */
PROPS.window=(L,o)=>{
 const w=o.w||56,T=42,G=-T/2,cheek=[[138,130,124],[124,117,112],[148,139,130]];
 fill(L,box(-w/2-9,-T-1,w+18,T+2),'#1b1518',mat(92));
 for(const s of[-1,1]){const x=s<0?-w/2-9:w/2+1;for(const[y,h]of[[-T-1,20],[G,22]])stone(L,slab(x,y,8,h,.8,2),x,y,8,h,pick(cheek),{top:204,ink:1.6,hatch:0})}
 const sill=[-w/2-1,-T-3,w+2,17],board=[-w/2-1,G+6,w+2,16];
 stone(L,slab(...sill,.7,2),...sill,[164,156,146],{top:176,ink:1.8,hatch:2,shine:26});
 wood(L,box(...board,1),...board,[134,94,60],{top:176,ink:1.8,knots:0});
 const fr=[-w/2-1,G-7,w+2,14];wood(L,box(...fr,1),...fr,[92,60,40],{top:214,ink:1.8,knots:0});
 fill(L,box(-w/2+3,G-4,w-6,8,1),'#26303f',mat(150,150));ink(L,box(-w/2+3,G-4,w-6,8,1),1.2);
};
/* the leaded glass of a window from above, for a sprite: painted to glow warm, so glow 0 = dark night glass */
function windowGlass(w=56){return spriteLayer(w,20,L=>{
 const x=-w/2+3,W=w-6,p=box(x,-4,W,8,1),n=Math.max(2,Math.round(W/24)*2);
 fill(L,p,'#e6ac5a',mat(150,200,255));
 clipTo(L,p,()=>{fill(L,box(x,-4,W,3.2),'#ffdc98',mat(150,200,255));
  for(let i=1;i<n;i++){const m=i*2===n;ink(L,line([x+W*i/n,-5],[x+W*i/n,5]),m?3.4:1.5,'#2f1e16',mat(m?214:176))}});
 ink(L,p,1.5)})}
/* open hearth against a wall: the wall at the top, the fire opening down. Add a 'coals' sprite and flame() for the fire */
PROPS.hearth=(L,o)=>{const w=o.w||150,d=o.d||70,fs=[[128,120,116],[114,108,108],[140,128,118]];
 dropShadow(L,box(-w/2-10,d/2-4,w+20,40,6),8);{let x=-w/2-10;while(x<w/2+9){const l=Math.min(rr(34,50),w/2+10-x),q=[x,d/2-4,l-1.5,rr(34,40)];stone(L,slab(...q,1.4,5),...q,pick(fs),{top:160,ink:2,hatch:3});x+=l}}
 const fb=box(-w/2+28,-d/2,w-56,d,4);fill(L,fb,'#100a0a',mat(70));clipTo(L,fb,()=>{for(let i=0;i<120;i++)fill(L,circle(rr(-w/2+28,w/2-28),rr(-d/2,d/2),rr(1.5,5)),R()<.6?'#3a3434':'#6a625c',mat(rr(70,110)|0));const g=L.a.createRadialGradient(0,-d/2,0,0,-d/2,d);g.addColorStop(0,'#000000c0');g.addColorStop(1,'#00000000');L.a.fillStyle=g;L.a.fillRect(-w/2,-d/2,w,d*1.4)});
 for(const s of[-1,1])iron(L,line([s*20,-d/2+12],[s*20,d/2-6]),3.6,200);
 for(const[x0,x1,y]of[[-34,30,-4],[-28,36,8]]){const q=line([x0,y+rr(-3,3)],[x1,y+rr(-3,3)]);ink(L,q,13,INK,mat(150));ink(L,q,10,'#2a1a12',mat(175,20));ink(L,q,4,'#4a3020',mat(190))}
 for(const s of[-1,1]){let y=-d/2;while(y<d/2-1){const l=Math.min(rr(18,26),d/2-y),q=[s>0?w/2-28:-w/2,y,28,l-1];stone(L,slab(...q,1,4),...q,pick(fs),{top:215,ink:1.8,hatch:1});y+=l}}
 const bk=[-w/2,-d/2-10,w,12];stone(L,slab(...bk,1,3),...bk,[110,104,104],{top:230,ink:2});
 if(o.pot!==false){const x=w/2-16,y=d/2+16;dropShadow(L,circle(x,y,16),8);for(const s of[-1,1])fill(L,circle(x+s*16,y,3.4),rgb(TONE.iron,.6),mat(220,200));fill(L,circle(x,y,16),rgb(TONE.iron,.38),mat(205,190));fill(L,circle(x,y,12),'#4a3020',mat(170,150));fill(L,circle(x-3,y-3,4),'#7a5a36a0');iron(L,circle(x,y,13.5),2.6,235);ink(L,circle(x,y,16),1.8)}};
/* glowing coals for the hearth, as a sprite: draw with glow = how lit the fire is */
function coals(w=80,h=50){return spriteLayer(w,h,L=>{for(let i=0;i<40;i++){const x=rr(-w*.4,w*.4),y=rr(-h*.36,h*.36),r=rr(2.5,5.5),p=smooth(ngon(6,r,R()).map(v=>[v[0]+x,v[1]+y])),hot=R()<.65;fill(L,p,hot?rgb([255,rr(90,150),40]):'#2a1c18',mat(150,0,hot?255:20));ink(L,p,.9)}})}
/* chimney stack seen from above: fieldstone with a dark flue. Draw it after a roof */
function chimneyTop(w=74,h=80){return spriteLayer(w+30,h+30,L=>{const b=slab(-w/2,-h/2,w,h,1.4,6);dropShadow(L,b,10);let y=-h/2;while(y<h/2-1){let x=-w/2;const r=Math.min(rr(14,20),h/2-y);while(x<w/2-1){const l=Math.min(rr(16,26),w/2-x),q=[x,y,l-1,r-1];stone(L,slab(...q,1,4),...q,pick([[130,122,116],[116,110,108],[142,132,120]]),{top:238,ink:1.6,hatch:1});x+=l}y+=r}
 const f=box(-w*.22,-h*.24,w*.44,h*.48,4);fill(L,f,'#060404',mat(30));ink(L,f,6,'#1a1210',mat(170));ink(L,b,2.4)})}
/* Reusable interactive Woodland Cottage hearth assembly: static masonry (PROPS.hearth),
   animated coals, optional chimneyTop + smoke, dynamic firelight + window illumination,
   and standardized DM contextual actions (Light / Extinguish).
   Place it with room.assemblies:[hearthAssembly({id,x,y,...})]: the engine connects every part.
   PROPS.hearth alone is only the masonry, and does nothing when clicked. */
function hearthAssembly(o={}){
 const id=o.id||'fireplace',name=o.name||'Fireplace',x=o.x,y=o.y,rot=o.rot||0;
 const w=o.w||150,d=o.d||70,pot=o.pot??false;
 const stateKey=o.stateKey||(o.id?id+'On':'hearthOn'),animKey=o.animKey||(o.id?id+'Fire':'hearthFire');   // two hearths in a room stay independent
 const hitR=o.hitR||58,radius=o.radius||520,intensity=o.intensity||2,fireColor=o.color||[1,.6,.3];
 const windows=o.windows||[],chimney=o.chimney||null;
 const ox=-Math.sin(rot),oy=Math.cos(rot);
 const lit=(st=S)=>!!st[stateKey];
 const level=(an=anim)=>an[animKey]??(lit()?.99:.12);
 return{
  id,name,x,y,rot,stateKey,animKey,
  state(){return{[stateKey]:o.lit??true}},
  paint(L){place(L,'hearth',x,y,{rot,w,d,pot})},
  sprites(){
   const s={[id+'_coals']:()=>coals(Math.round(w*.56),Math.round(d*.74))};
   if(chimney)s[id+'_chimney']=()=>chimneyTop(chimney.w||70,chimney.h||84);
   return s;
  },
  enter(st=S,an=anim){an[animKey]=lit(st)?1:.12},
  animating(st=S,an=anim){return Math.abs(level(an)-(lit(st)?1:.12))>.003},
  update(t,dt,st=S,an=anim){an[animKey]=approach(level(an),lit(st)?1:.12,1.2,dt)},
  toggle(st=S){
   st[stateKey]=!st[stateKey];
   if(st[stateKey])burst(x+ox*6,y+oy*6,'#ffb347',14,{from:10});
   save();
  },
  hit(st=S){return{id,label:name,x:x+ox*10,y:y+oy*10,r:hitR,click:()=>this.toggle(st)}},
  lights(t,{inside=1,st=S,an=anim}={}){
   const heat=clamp((level(an)-.12)/.88),f=heat*.86*torch;if(f<=.02)return;
   light(x+ox*36,y+oy*36,48,radius,fireColor,intensity*f*inside);
   for(const win of windows){
    const dist=win.dist??100;
    light(win.x+Math.sin(win.rot)*dist,win.y-Math.cos(win.rot)*dist,30,190,[1,.7,.42],.9*f);
   }
  },
  draw({an=anim}={}){
   const lv=level(an);
   put(id+'_coals',x,y,{rot,glow:.15+1.4*lv*.86,alpha:.3+.7*lv});
   if(chimney){
    put(id+'_chimney',chimney.x,chimney.y,{glow:.2,sky:1});
    const smokeAmt=.6*clamp((lv-.25)/.75);
    if(smokeAmt>.01&&chimney.smoke){
     const[sa,sl,sw]=chimney.smoke,cx=chimney.x+Math.cos(sa)*sl/2,cy=chimney.y+Math.sin(sa)*sl/2;
     effect('smoke',cx-sl/2,cy-sw/2,sl,sw,{rot:sa,amt:1,k:smokeAmt,c1:[.62,.58,.62]});
    }
   }
  },
  windowGlow(an=anim){
   const lv=level(an),dim=.3+.7*(1-(skyOn()?SKY.d:0));
   return{glow:.05+1.2*lv*.86*dim,alpha:.15+.85*lv*dim};
  },
  atmosphere(t,dt,{show=1,an=anim}={}){
   const lv=level(an),fxX=x+ox*6,fxY=y+oy*6;
   if(show>.05&&lv>.15)flame(fxX,fxY,1.7,t,dt,1.25*lv*show);
   if(show>.05&&lv>.15)blob(fxX,fxY,60,'#ff7a2a',.35*clamp((lv-.12)/.88)*show);
   for(const win of windows){
    const dist=win.dist??70;
    blob(win.x+Math.sin(win.rot)*dist,win.y-Math.cos(win.rot)*dist,70,'#ffb060',.16*lv*torch*(1-(skyOn()?SKY.d:0)));
   }
   if(lv>.5&&Math.random()<dt*2.2){
    const sx=chimney?chimney.x:fxX,sy=chimney?chimney.y:fxY;
    spark({x:sx+rr(-18,18),y:sy+rr(-6,6),vx:chimney?rr(20,45):rr(-12,12),vy:-18-R()*14,d:1.4,r:1.6,c:'#ffb347'});
   }
  },
  dmObject(cmdName=id,st=S){
   const on=lit(st);
   return{id,name,x,y,kind:'hearth',status:on?'Lit':'Extinguished',tone:on?'good':'',material:'stone',
    actions:[{cmd:cmdName,label:on?'Extinguish':'Light',active:on,primary:true}]};
  }
 };
}

/* thatched hipped roof seen from above, as a sprite: w x h is the roof itself; the sprite adds `pad` for its cast shadow.
   Lit planes face the sun (sun = 'west' default). Draw with draw(name, roofX-pad, roofY-pad, w+2*pad, h+2*pad, {alpha}) */
function thatchRoof(w,h,o={}){const pad=o.pad||70;return spriteLayer(w+pad*2,h+pad*2,L=>{
 const{a,m}=L,x0=-w/2,y0=-h/2,rg=Math.min(w,h)/2,horiz=w>=h,tone=o.tone||TONE.straw,s=Math.max(.45,Math.min(1,rg/110));
 const r1=horiz?[x0+rg,0]:[0,y0+rg],r2=horiz?[-x0-rg,0]:[0,-y0-rg],out=box(x0,y0,w,h,10*s);
 const[sx,sy]=o.shadow||[46,18];a.save();a.filter=`blur(${16*Q}px)`;a.translate(sx,sy);fill(L,out,'#05070cb8');a.restore();
 const planes=horiz?[[[x0,y0],[-x0,y0],r2,r1],[[-x0,y0],[-x0,-y0],r2],[[-x0,-y0],[x0,-y0],r1,r2],[[x0,-y0],[x0,y0],r1]]:[[[x0,y0],[-x0,y0],r1],[[-x0,y0],[-x0,-y0],r2,r1],[[-x0,-y0],[x0,-y0],r2],[[x0,-y0],[x0,y0],r1,r2]];
 const kk={west:[.96,.76,.84,1.1],east:[.96,1.1,.84,.76],south:[.8,.88,1.1,.88],north:[1.1,.88,.8,.88]}[o.sun||'west'];
 // the eave: cut straw, never quite straight
 const eave=[];for(const[p,q]of[[[x0,y0],[-x0,y0]],[[-x0,y0],[-x0,-y0]],[[-x0,-y0],[x0,-y0]],[[x0,-y0],[x0,y0]]]){const l=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.ceil(l/(6*s+1)),e=Math.min(.45,7*s/l);for(let i=0;i<=n;i++){const u=e+(1-2*e)*i/n;eave.push([p[0]+(q[0]-p[0])*u+rr(-1.6,1.6)*s,p[1]+(q[1]-p[1])*u+rr(-1.6,1.6)*s])}}
 const rim=poly(eave);fill(L,rim,rgb(tone[3],.6),mat(150,14));
 clipTo(L,rim,()=>planes.forEach((q,i)=>clipTo(L,poly(q),()=>{
  const[A,B]=q,l=Math.hypot(B[0]-A[0],B[1]-A[1]),tx=(B[0]-A[0])/l,ty=(B[1]-A[1])/l,P=(u,d)=>[A[0]+tx*u-ty*d,A[1]+ty*u+tx*d],k=kk[i],D=Math.max(13,31*s),n=Math.ceil(rg/D);
  // courses from the eave up: each hangs its ragged hem over the one below
  for(let j=0;j<n;j++){const d=j*D+(j?rr(-2,2)*s:0),hem=[];for(let u=-8;u<=l+8;u+=5.5*s+1.5)hem.push(P(u,d+(j?rr(-3.4,3.4)*s+Math.sin(u/(15*s)+j*2)*2*s:-4)));
   const H=line(...hem),c=new Path2D(H);c.lineTo(...P(l+8,rg+20));c.lineTo(...P(-8,rg+20));c.closePath();
   if(j){a.save();a.translate(-(-ty)*4*s,-tx*4*s);ink(L,H,7*s,'rgba(38,18,8,.34)');a.restore()}
   fill(L,c,rgb(tone[j%2?0:2],k*(.9+.12*j/n)),mat(150+92*(j+.4)/n,22));
   // straws, batched by shade
   const S=[new Path2D(),new Path2D(),new Path2D()];for(let e=0;e<l*D/(26*s+4);e++){const u=R()*l,v=d+rr(.02,.8)*D,g=rr(.3,.75)*D,X=P(u,v),Y=P(u+rr(-.12,.12)*g,v+g),b=S[e%3];b.moveTo(...X);b.lineTo(...Y)}
   S.forEach((b,z)=>ink(L,b,[1.5,1.1,1][z]*(.6+.4*s),[`rgba(66,36,16,.5)`,rgb(tone[2],k*1.22),rgb(tone[1],k*.72)][z]));
   if(j)ink(L,H,2*(.6+.4*s),'#2a1608e0',mat(170,8))}
 })));
 for(let i=0;i<(o.moss??6);i++){const q=planes[R()<.75?(horiz?2:1):R()*4|0],u=R(),v=rr(.08,.6),A=q[0],B=q[1],C=q[2],x=lerp(lerp(A[0],B[0],u),C[0],v),y=lerp(lerp(A[1],B[1],u),C[1],v),z=rr(7,15)*s,p=smooth(ngon(9,z,R(),z*rr(.5,.8)).map(e=>[x+e[0]*rr(.7,1.2),y+e[1]*rr(.7,1.2)]));clipTo(L,rim,()=>{fill(L,p,'rgba(98,120,58,.88)',mat(215,8));ink(L,p,1.2,'#26300fc0');for(let e=0;e<z;e++)fill(L,circle(x+rr(-.6,.6)*z,y+rr(-.4,.4)*z,rr(.8,1.7)*s),'#a2b46a')})}
 // hips: a narrow saddle of reed, tied down with hazel spars
 const saddle=(p,q,wd)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1]);at(L,(p[0]+q[0])/2,(p[1]+q[1])/2,()=>{const A=[],B=[];for(let x=-l/2;x<=l/2+.1;x+=l/Math.max(4,Math.round(l/(7*s+1)))){A.push([x,-wd/2+rr(-1.3,1.3)*s]);B.push([x,wd/2+rr(-1.3,1.3)*s])}const b=poly([...A,...B.reverse()]);dropShadow(L,b,4);fill(L,b,rgb(tone[2],.98),mat(244,26));
   for(let x=-l/2+2;x<l/2;x+=3.4*s+.6)ink(L,line([x,-wd*.42],[x+rr(-1,1),wd*.42]),1,R()<.5?'#5a3418a0':rgb(tone[4],1.2));for(let x=-l/2+9*s;x<l/2;x+=20*s)ink(L,line([x-2*s,-wd/2],[x+2*s,wd/2]),2.2*s,'#4a2812');ink(L,b,1.8)},Math.atan2(q[1]-p[1],q[0]-p[0]))};
 clipTo(L,rim,()=>{for(const[p,q]of[[[x0,y0],r1],[horiz?[x0,-y0]:[-x0,y0],r1],[[-x0,-y0],r2],[horiz?[-x0,y0]:[x0,-y0],r2]])saddle(p,q,11*s)});ink(L,rim,2.4);
 // ridge: a thick cap cut in scallops, with crossed spars between two rods
 const rw=(o.ridge||38)*s,rl=Math.hypot(r2[0]-r1[0],r2[1]-r1[1])+30*s,N=Math.max(2,Math.round(rl/(20*s)));at(L,0,0,()=>{const e=rl/N,p=new Path2D();p.moveTo(-rl/2,-rw*.34);for(let i=0;i<N;i++)p.quadraticCurveTo(-rl/2+(i+.5)*e,-rw*.74,-rl/2+(i+1)*e,-rw*.34);p.quadraticCurveTo(rl/2+5*s,0,rl/2,rw*.34);for(let i=N-1;i>=0;i--)p.quadraticCurveTo(-rl/2+(i+.5)*e,rw*.74,-rl/2+i*e,rw*.34);p.quadraticCurveTo(-rl/2-5*s,0,-rl/2,-rw*.34);p.closePath();
  dropShadow(L,p,8*s);fill(L,p,rgb(tone[2],1.1),mat(255,34));clipTo(L,p,()=>{fill(L,box(-rl/2-9,rw*.06,rl+18,rw),'rgba(60,30,10,.2)');for(let x=-rl/2;x<rl/2;x+=2.7*s+.5)ink(L,line([x,-rw*rr(.2,.6)],[x+rr(-1,1),rw*rr(.2,.6)]),1,R()<.5?'#6a401ea0':rgb(tone[4],1.25))});
  for(const y of[-.27,.27])ink(L,line([-rl/2+2,rw*y],[rl/2-2,rw*y]),2.3*s,'#4a2812',mat(255,20));for(let i=0;i<N;i++){const x=-rl/2+i*e+3*s,X=x+e-6*s;ink(L,line([x,-rw*.24],[X,rw*.24]),1.7*s,'#5a3216');ink(L,line([x,rw*.24],[X,-rw*.24]),1.7*s,'#5a3216')}
  ink(L,line([-rl/2,0],[rl/2,0]),1,'#fff0c860');ink(L,p,2.1)},horiz?0:TAU/4);
})}
/* kitchen dresser against a wall (wall at the top): crocks, jugs and plates */
PROPS.dresser=(L,o)=>{const w=o.w||130,c=o.color||[126,82,50],hw=w/2,b=box(-hw,-17,w,35,2);dropShadow(L,b,14);
 wood(L,box(-hw,-10,w,28,2),-hw,-10,w,28,c,{top:192,ink:1.8,knots:.3});fill(L,box(-hw+3,-10,w-6,6),'#140a0866');ink(L,line([-hw+3,14.4],[hw-3,14.4]),1,'#1c0f0a80');
 // plates on edge in the rack behind, crockery on the board in front
 for(let x=-hw+9;x<hw-8;x+=4.6)if(R()<.86){const q=box(x-1.5,-13,3,11,1.4);Inked.body(L,q,pick([[232,222,196],[176,196,206],[214,150,92]]),212,{d:.5,ink:1.1,drop:2,shine:120})}
 const set=[()=>Food.jug(L,6.6,undefined,[40,26,22]),()=>Food.mug(L,4.6,'empty'),()=>Food.bowl(L,6.2,'empty',{spoon:false}),()=>{for(const k of[1,.92,.84])at(L,0,0,()=>Food.plate(L,7.4*k,'none',{color:[226,214,188]}))},()=>{const c=pick([[170,104,62],[104,130,142],[196,176,130]]);Inked.body(L,circle(0,0,6.4),c,220,{d:1.1,shine:120,ink:1.5});ink(L,circle(0,0,4.6),.9,rgb(c,.5));Inked.body(L,circle(0,0,1.7),c.map(v=>v*1.15),236,{d:.4,ink:1,drop:2})},()=>Food.bowl(L,6,'berries',{spoon:false})];
 const n=Math.max(3,Math.floor((w-10)/17.5)),first=R()*set.length|0;for(let i=0;i<n;i++)at(L,-hw+6+(w-12)*(i+.5)/n,5.4,()=>set[(first+i)%set.length](),rr(-.9,.9));
 wood(L,box(-hw-2,-18,w+4,6,1.5),-hw-2,-18,w+4,6,c.map(v=>v*1.16),{top:226,ink:1.7,knots:0});for(const x of[-hw-1,hw-4])wood(L,box(x,-16,5,34,1.5),x,-16,5,34,c.map(v=>v*.86),{top:216,ink:1.6,knots:0});ink(L,b,2)};
