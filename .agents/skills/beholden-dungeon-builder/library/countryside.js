/* ============================================================================
   COUNTRYSIDE  (library/countryside.js): outdoor ground, plants, gardens and
   cottages. Same habits as the rest of the library: colour and material painted
   together, nothing uniform, ink last. Painted with R(), so each load matches.
   Ground order that works: meadow -> leafLitter -> dirtPath -> garden -> cottage -> trees.
   ========================================================================== */
TONE.grass=[[78,98,52],[70,90,50],[88,104,56],[64,84,48],[96,108,60]];
TONE.loam=[[74,58,42],[66,52,40],[82,64,46]];
TONE.earth=[[120,96,68],[110,88,62],[128,104,74]];
TONE.straw=[[170,142,96],[154,126,84],[184,156,108],[140,116,80],[162,134,98]];
TONE.daub=[[204,190,160],[196,182,152],[212,198,168]];
TONE.leaf=[[62,92,54],[54,84,50],[72,100,58],[50,76,48]];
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
  fill(L,box(X0,Y0,w,h),rgb(tone[0],.78),mat(118,8));
  for(let i=0;i<w*h/7000;i++){const x=X0+R()*w,y=Y0+R()*h,r=rr(40,150),c=R()<.22?TONE.earth[0]:pick(tone),k=R()<.35?rr(.55,.75):rr(.85,1.2);if(!inView(v,x-r,y-r,r*2,r*2))continue;const g=a.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,tint(c,.5,k));g.addColorStop(1,tint(c,0,k));a.fillStyle=g;a.fillRect(x-r,y-r,r*2,r*2);
   const q=m.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(${k>1?150:96},8,0,.5)`);q.addColorStop(1,`rgba(${k>1?150:96},8,0,0)`);m.fillStyle=q;m.fillRect(x-r,y-r,r*2,r*2)}
  yield;
  yield* meadowDetailSteps(L,X0,Y0,w,h,tone,o);
 }finally{both(L,c=>c.restore())}
}
/* The meadow repeats and is stored once (repeatingFloor in engine/reuse.js): soft patches of colour, then speckle, blades and clover */
repeatingFloor('meadow',512,o=>[rgb(o.tone[0],.78),mat(118,8)],(L,S,o)=>{
 const{a,m}=L;
 for(let i=0;i<S*S/7000;i++){
  const x=R()*S,y=R()*S,r=rr(40,150),c=R()<.22?TONE.earth[0]:pick(o.tone),k=R()<.35?rr(.55,.75):rr(.85,1.2),lift=k>1?150:96;
  const g=a.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,tint(c,.5,k));g.addColorStop(1,tint(c,0,k));a.fillStyle=g;a.fillRect(x-r,y-r,r*2,r*2);
  const q=m.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(${lift},8,0,.5)`);q.addColorStop(1,`rgba(${lift},8,0,0)`);m.fillStyle=q;m.fillRect(x-r,y-r,r*2,r*2);
 }
 meadowDetail(L,0,0,S,S,o.tone,o);
});
/* the meadow's speckle, grass blades and clover */
function meadowDetail(L,X0,Y0,w,h,tone,o){for(const unused of meadowDetailSteps(L,X0,Y0,w,h,tone,o)){}}
function* meadowDetailSteps(L,X0,Y0,w,h,tone,o){
 const a=L.a,v=viewOf(L);
 for(let i=0;i<w*h/60;i++){const s=R()<.6?'#10140a40':'#e8f0b01c',x=X0+R()*w,y=Y0+R()*h,sw=rr(.6,2),sh=rr(.6,1.6);if(inView(v,x,y,2,2)){a.fillStyle=s;a.fillRect(x,y,sw,sh)}if((i+1)%2500===0)yield}
 const spots=[];for(let i=0;i<w*h/1000*(o.density??26);i++)spots.push([X0+R()*w,Y0+R()*h]);grassBlades(L,spots,{tone,k:o.k});
 yield;
 for(let i=0;i<w*h*(o.clover??.00004);i++){const x=X0+R()*w,y=Y0+R()*h,seen=inView(v,x,y,0,0,8);for(let k=0;k<3;k++){const t=k/3*TAU+R();if(seen)fill(L,circle(x+Math.cos(t)*2.6,y+Math.sin(t)*2.6,2.4),rgb(tone[2],1.25),mat(160,20))}}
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
 L.a.save();L.a.filter=`blur(${6*Q}px)`;ink(L,P,w+22,tint([40,34,20],.55));L.a.restore();
 ink(L,P,w+6,rgb(tone[1],.72),mat(100,6));ink(L,P,w,rgb(tone[0]),mat(108,10));ink(L,P,w*.55,rgb(tone[2],1.08),mat(104,14));
 const v=viewOf(L);for(const[x,y,d]of along(p,2))for(let i=0;i<5;i++){const s=rr(-.5,.5)*w;speck(L,x-Math.sin(d)*s+rr(-2,2),y+Math.cos(d)*s+rr(-2,2),v)}
 for(const side of[-.22,.22]){const q=along(p,4).map(([x,y,d])=>[x-Math.sin(d)*w*side+rr(-1,1),y+Math.cos(d)*w*side+rr(-1,1)]);ink(L,line(...q),5,'#3a281640',mat(92));L.a.save();L.a.translate(1.2,1.6);ink(L,line(...q),1.6,'#e8c89a26');L.a.restore()}
 for(const[x,y,d]of along(p,o.pebbles??36)){const s=rr(-.45,.45)*w,cx=x-Math.sin(d)*s,cy=y+Math.cos(d)*s,r=rr(2,4.6);region(L,cx-r,cy-r,r*2,r*2,()=>{const q=smooth(ngon(6,r,R(),r*rr(.7,1)).map(v=>[v[0]+cx,v[1]+cy]));dropShadow(L,q,3);stone(L,q,cx-r,cy-r,r*2,r*2,pick([[168,156,140],[150,142,132],[180,166,146]]),{top:190,hatch:0,ink:1.1})},20)}
 const edge=[];for(const[x,y,d]of along(p,3))for(const side of[-1,1]){const s=side*(w/2+rr(-8,6));edge.push([x-Math.sin(d)*s,y+Math.cos(d)*s])}grassBlades(L,edge,{n:2,k:.95});
}
const speck=(L,x,y,v)=>{const c=R()<.5?'#20140a38':'#f0d8a824',w=rr(.8,2.6),h=rr(.6,1.8);if(inView(v,x,y,w,h)){L.a.fillStyle=c;L.a.fillRect(x,y,w,h)}};   // v: viewOf(L), to skip marks a tile cannot see

/* ---- plants ---------------------------------------------------------------- */
/* tree seen from above. kind 'broad' (default) or 'pine'. r canopy radius. shadow = [dx,dy] of the cast shadow (low sun) */
PROPS.tree=(L,o)=>{
 const r=o.r||110,[sx,sy]=o.shadow||[r*.5,r*.16],c=o.color||pick(TONE.leaf),pine=o.kind==='pine',{a,m}=L;
 const out=smooth(Array.from({length:16},(_,i)=>{const t=i/16*TAU;return[Math.cos(t)*r*rr(.88,1.04),Math.sin(t)*r*rr(.88,1.04)]}));
 if(L.s)castShadow(L,out,14,'#0a0c10a0');else{a.save();a.filter=`blur(${14*Q}px)`;a.translate(sx,sy);fill(L,out,'#0a0c10a0');a.restore()}   // L.s: made as reusable artwork, the shadow is placed apart
 for(let i=0;i<(o.roots??3);i++){const t=R()*TAU,l=r*rr(.98,1.06),q=line([Math.cos(t)*r*.8,Math.sin(t)*r*.8],[Math.cos(t+.04)*l*.93,Math.sin(t+.04)*l*.93],[Math.cos(t+.07)*l,Math.sin(t+.07)*l]);ink(L,q,rr(4.5,6.5),INK,mat(140));ink(L,q,rr(2.5,4),'#3e3024',mat(160,10))}
 const lit=(x,y)=>1+.28*(-x*.8-y*.6)/r;               // the sun side (upper left) is brighter
 if(pine){
  const lay=5,Nd=new Path2D(),Nl=new Path2D();
  for(let k=lay;k>0;k--){const R0=r*k/lay,n=14+k*7,pts=[];for(let i=0;i<n*2;i++){const t=i/(n*2)*TAU+k*.3+rr(-.03,.03),q=R0*(i%2?rr(.66,.78):rr(.9,1.06));pts.push([Math.cos(t)*q,Math.sin(t)*q])}
   const p=poly(pts),b=.62+(lay-k)*.1;a.save();a.shadowColor='#000a';a.shadowBlur=6*Q;a.shadowOffsetX=2*Q;a.shadowOffsetY=3*Q;fill(L,p,'#0a100c');a.restore();
   const g=a.createLinearGradient(-R0,-R0,R0,R0);g.addColorStop(0,rgb(c,b*1.3));g.addColorStop(.5,rgb(c,b));g.addColorStop(1,rgb(c,b*.68));a.fillStyle=g;a.fill(p);
   const gm=m.createRadialGradient(0,0,0,0,0,R0);gm.addColorStop(0,mat(170+(lay-k)*18,40));gm.addColorStop(1,mat(130+(lay-k)*18,20));m.fillStyle=gm;m.fill(p);
   for(let i=0;i<n*3;i++){const t=R()*TAU,d=R0*rr(.45,.95),l=rr(4,9),u=t+rr(-.5,.5),x=Math.cos(t)*d,y=Math.sin(t)*d,P=(-x-y)>rr(-R0*.3,R0*.5)?Nl:Nd;P.moveTo(x,y);P.lineTo(x+Math.cos(u)*l,y+Math.sin(u)*l)}
   ink(L,p,1.2,'#06100acc')}
  a.lineWidth=1;a.strokeStyle=tint(c,.55,1.9);a.stroke(Nl);a.strokeStyle='#04080680';a.stroke(Nd);m.lineWidth=1.2;m.strokeStyle=mat(220,60);m.stroke(Nl);
  fill(L,circle(0,0,r*.06),rgb(c,1.3),mat(255,40));ink(L,circle(0,0,r*.06),1.2,'#08100acc');return}
 const N=o.clumps||Math.round(30+r/3.5),cl=[];
 for(let i=0;i<N;i++){const t=R()*TAU,d=Math.sqrt(R())*r*.72,cr=r*rr(.17,.29)*(1-d/r*.3);cl.push([Math.cos(t)*d,Math.sin(t)*d,cr,d])}
 cl.sort((p,q)=>q[3]-p[3]);
 for(const[cx,cy,cr,d]of cl){const hi=(.92+(1-d/r)*.3)*lit(cx,cy),cc=c.map((v,i)=>v*rr(.92,1.08)+(i===0?rr(-6,8):0)),n=18,p=smooth(Array.from({length:n},(_,k)=>{const u=k/n*TAU,q=cr*(k%2?rr(.8,.88):rr(.98,1.07));return[cx+Math.cos(u)*q,cy+Math.sin(u)*q]}));
  a.save();a.shadowColor='#000a';a.shadowBlur=6*Q;a.shadowOffsetX=2*Q;a.shadowOffsetY=3*Q;fill(L,p,'#0a100c');a.restore();const g=a.createRadialGradient(cx-cr*.4,cy-cr*.35,cr*.1,cx,cy,cr*1.1);g.addColorStop(0,rgb(cc,hi*1.2));g.addColorStop(.55,rgb(cc,hi*.92));g.addColorStop(1,rgb(cc,hi*.6));a.fillStyle=g;a.fill(p);
  const gm=m.createRadialGradient(cx-cr*.2,cy-cr*.2,0,cx,cy,cr);gm.addColorStop(0,mat(Math.min(255,190+(1-d/r)*60|0),40));gm.addColorStop(1,mat(140+(1-d/r)*50|0,20));m.fillStyle=gm;m.fill(p);
  clipTo(L,p,()=>{const Bd=new Path2D(),Bl=new Path2D();for(let k=0;k<cr*cr/9;k++){const x=cx+rr(-cr,cr),y=cy+rr(-cr,cr),s=rr(2.2,4),t2=R()*TAU,b=(x-cx)+(y-cy)>rr(-cr*.5,cr*.5)?Bd:Bl;b.moveTo(x+Math.cos(t2)*s,y+Math.sin(t2)*s);b.arc(x,y,s,t2,t2+Math.PI*1.1)}a.lineWidth=1.1;a.strokeStyle='#06100880';a.stroke(Bd);a.strokeStyle=tint(cc,.5,1.75*hi);a.stroke(Bl);m.lineWidth=1.4;m.strokeStyle=mat(235,70);m.stroke(Bl)});
  ink(L,p,1.1,'#08100a99')}
};
/* fern clump: fronds with leaflets */
PROPS.fern=(L,o)=>{const r=o.r||26,c=o.color||[74,112,60];dropShadow(L,circle(0,0,r*.6),8);for(let i=0;i<(o.n||7);i++){const t=i/(o.n||7)*TAU+rr(-.3,.3),l=r*rr(.75,1.1),bend=rr(-.25,.25),pt=s=>[Math.cos(t+bend*s)*l*s,Math.sin(t+bend*s)*l*s];const sp=line(...[0,.25,.5,.75,1].map(pt));ink(L,sp,1.6,rgb(c,.6),mat(170));for(let s=.15;s<.95;s+=.09){const[x,y]=pt(s),q=(1-s)*l*.28+2;for(const k of[-1,1]){const u=t+bend*s+k*1.1,lf=line([x,y],[x+Math.cos(u)*q,y+Math.sin(u)*q]);ink(L,lf,2.6,rgb(c,rr(.85,1.2)),mat(185+s*30,30))}}ink(L,sp,.8,'#0a140a99')}};
/* wild or garden flowers. colors: list of petal colours */
PROPS.flowers=(L,o)=>{const cols=o.colors||[[232,214,120],[214,120,170],[240,236,228],[150,140,220]],s=o.spread||22;for(let i=0;i<(o.n||9);i++){const x=rr(-s,s),y=rr(-s*.7,s*.7),c=pick(cols),r=rr(2.4,4);for(let k=0;k<4;k++){const t=R()*TAU;ink(L,line([x,y],[x+Math.cos(t)*6,y+Math.sin(t)*6]),1.6,'#3e6a34',mat(150))}for(let k=0;k<5;k++){const t=k/5*TAU;fill(L,circle(x+Math.cos(t)*r*.8,y+Math.sin(t)*r*.8,r*.62),rgb(c,rr(.9,1.1)),mat(200,40,30))}fill(L,circle(x,y,r*.4),'#e8b030',mat(210))}};
/* tree stump with rings; axe:true leaves an axe in it */
PROPS.stump=(L,o)=>{const r=o.r||26,c=o.color||[150,108,66],p=smooth(ngon(10,r,R(),r*rr(.85,1)));dropShadow(L,p,12);fill(L,p,'#3a2a1c',mat(190));ink(L,p,6,'#4a3626',mat(160));wood(L,smooth(ngon(10,r*.84,R(),r*.8)),-r,-r,r*2,r*2,c,{top:225,knots:0,ink:1.6});for(let k=1;k<5;k++)ink(L,smooth(ngon(11,r*.84*k/5,R(),r*.8*k/5).map(v=>[v[0]+rr(-1,1),v[1]+rr(-1,1)])),.9,'#4a2e1a77');for(let i=0;i<4;i++)crack(L,0,0,r*.7,R()*TAU,1);
 if(o.axe){at(L,0,0,()=>{wood(L,box(-2,-3,46,6,2),-2,-3,46,6,[150,110,70],{top:235,ink:1.6,knots:0});const b=poly([[-10,-12],[4,-9],[4,9],[-10,12],[-6,0]]);fill(L,b,rgb(TONE.iron),mat(240,220));ink(L,b,1.8);ink(L,line([-9,-10],[-9,10]),1.4,'#e8eef8')},o.axe===true?.5:o.axe)}};
/* reusable plants (engine/reuse.js): a tree's shadow is kept apart, so it falls where shadow:[dx,dy] says */
reusableProp('tree',{n:4,box:300,sizeBy:['r',110,100],free:['shadow'],shade:o=>o.shadow||[(o.r||110)*.5,(o.r||110)*.16]});
reusableProp('fern',{box:84,turn:TAU,sizeBy:['r',26,26]});reusableProp('flowers',{box:80,turn:TAU});reusableProp('stump',{box:130,turn:TAU,n:4,sizeBy:['r',26,26]});
/* fallen log, long axis horizontal */
PROPS.log=(L,o)=>{const l=o.l||130,r=o.r||16,c=o.color||[104,80,58],p=box(-l/2,-r,l,r*2,r);dropShadow(L,p,10);clipTo(L,p,()=>{for(let i=0;i<5;i++){const q=[-l/2,-r+i*r*.4,l,r*.4+.5];wood(L,box(...q),...q,c,{top:200-Math.abs(i-2)*22,ink:.8,knots:.5})}for(let i=0;i<l/14;i++)ink(L,line([-l/2+R()*l,-r+R()*r*2],[-l/2+R()*l,-r+R()*r*2]),.8,'#1a0e0844')});ink(L,p,2.2);
 const e=smooth(ngon(9,r*.95,R(),r*.95).map(v=>[v[0]+l/2-r*.3,v[1]]));wood(L,e,l/2-r*1.3,-r,r*2,r*2,[176,134,88],{top:205,knots:0,ink:1.8});for(let k=1;k<4;k++)ink(L,circle(l/2-r*.3,0,r*.95*k/4),.8,'#4a2e1a77');if(o.moss!==false)for(let i=0;i<10;i++)fill(L,circle(rr(-l/2+8,l/4),rr(-r,-r*.2),rr(2,5)),rgb([96,124,62],rr(.8,1.2)),mat(205,10))};

reusableProp('log',{n:3,box:o=>[(o.l||130)+50,(o.r||16)*2+50]});

/* ---- garden ------------------------------------------------------------------ */
/* woven wattle fence along a polyline, with stakes. Break the list for a gate */
function fence(L,pts,o={}){
 const p=line(...pts),c=o.color||[124,92,60];
 L.a.save();L.a.filter=`blur(${5*Q}px)`;L.a.translate(5,5);ink(L,p,12,'#0a060c99');L.a.restore();
 ink(L,p,15,INK,mat(160));ink(L,p,12,rgb(c,.7),mat(196,20));
 for(const[x,y,d]of along(pts,4.5)){const s=R()<.5?1:-1,dx=Math.cos(d),dy=Math.sin(d),n=-dy,m=dx;ink(L,line([x-dx*3.4+n*5.4*s,y-dy*3.4+m*5.4*s],[x+dx*3.4-n*5.4*s,y+dy*3.4-m*5.4*s]),3,rgb(c,rr(.8,1.25)),mat(212,30))}
 ink(L,p,.8,'#1a0e0870');
 for(const[x,y]of along(pts,o.gap||38)){dropShadow(L,circle(x,y,5.4),5);wood(L,circle(x,y,5.4),x-6,y-6,12,12,[150,112,72],{top:240,knots:0,ink:1.6})}
 for(const q of[pts[0],pts[pts.length-1]]){dropShadow(L,circle(...q,6.5),7);wood(L,circle(...q,6.5),q[0]-7,q[1]-7,14,14,[150,112,72],{top:245,knots:0,ink:1.8})}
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
PROPS.waterButt=(L,o)=>{const r=o.r||26;PROPS.barrel(L,{r,color:o.color});fill(L,circle(0,0,r-7),'#0e1a22',mat(110,230));const g=L.a.createLinearGradient(-r,-r,r,r);g.addColorStop(0,'#5a7a8a55');g.addColorStop(1,'#00000000');L.a.fillStyle=g;L.a.fill(circle(0,0,r-7));ink(L,circle(0,0,r-7),1.6);ink(L,circle(-r*.25,-r*.2,r*.25),1,'#b8d0e066')};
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
/* casement window set into a 42-thick wall: the wall runs along x, outside at the top (y -42 to 0).
   Glass is left dark here; draw the 'windowGlass' sprite over it so it can glow */
PROPS.window=(L,o)=>{const w=o.w||56,T=42;stone(L,slab(-w/2-4,-T-4,w+8,12,1,3),-w/2-4,-T-4,w+8,12,[150,142,132],{top:225,ink:1.6,hatch:1});fill(L,box(-w/2,-T+6,w,T-12),'#140e10',mat(90));for(const q of[[-w/2-3,-T,6,T],[w/2-3,-T,6,T]])wood(L,box(...q,1),...q,[96,64,44],{top:240,ink:1.6,knots:0});ink(L,box(-w/2,-T,w,T),2)};
/* the leaded glass of a window, for a sprite: painted to glow warm, so glow 0 = dark night glass */
function windowGlass(w=56){return spriteLayer(w,20,L=>{const p=box(-w/2+3,-7,w-6,14,1);fill(L,p,'#ffb860',mat(120,200,255));clipTo(L,p,()=>{for(let x=-w;x<w;x+=9){ink(L,line([x,-8],[x+16,8]),1,'#2a1a14',mat(160));ink(L,line([x+16,-8],[x,8]),1,'#2a1a14',mat(160))}});ink(L,p,1.6)})}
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
 const{a,m}=L,x0=-w/2,y0=-h/2,rg=Math.min(w,h)/2,horiz=w>=h,tone=o.tone||TONE.straw;
 const r1=horiz?[x0+rg,0]:[0,y0+rg],r2=horiz?[-x0-rg,0]:[0,-y0-rg],out=box(x0,y0,w,h,10);
 const[sx,sy]=o.shadow||[46,18];a.save();a.filter=`blur(${16*Q}px)`;a.translate(sx,sy);fill(L,out,'#05070cb8');a.restore();
 const planes=[{p:poly([[x0,y0],[-x0,y0],r2,r1]),dir:-TAU/4,k:.86,ex:[x0,y0,-x0,y0]},{p:poly([[-x0,y0],[-x0,-y0],r2]),dir:0,k:.74,ex:[-x0,y0,-x0,-y0]},{p:poly([[-x0,-y0],[x0,-y0],r1,r2]),dir:TAU/4,k:.98,ex:[x0,-y0,-x0,-y0]},{p:poly([[x0,-y0],[x0,y0],r1]),dir:Math.PI,k:1.16,ex:[x0,y0,x0,-y0]}];
 if(!horiz){planes[0].p=poly([[x0,y0],[-x0,y0],r1]);planes[1].p=poly([[-x0,y0],[-x0,-y0],r2,r1]);planes[2].p=poly([[-x0,-y0],[x0,-y0],r2]);planes[3].p=poly([[x0,-y0],[x0,y0],r1,r2])}
 const sun=o.sun||'west',kk={west:[.86,.74,.98,1.16],east:[.86,1.16,.98,.74],south:[.74,.86,1.16,.86],north:[1.16,.86,.74,.86]}[sun];planes.forEach((q,i)=>q.k=kk[i]);
 for(const q of planes)clipTo(L,q.p,()=>{
  const[ex0,ey0,ex1,ey1]=q.ex,nx=Math.cos(q.dir),ny=Math.sin(q.dir),mx=(ex0+ex1)/2,my=(ey0+ey1)/2;
  fill(L,box(x0-4,y0-4,w+8,h+8),rgb(tone[1],q.k*.8));
  const gm=m.createLinearGradient(mx,my,mx-nx*rg,my-ny*rg);gm.addColorStop(0,mat(150,20));gm.addColorStop(1,mat(250,30));m.fillStyle=gm;m.fillRect(x0-4,y0-4,w+8,h+8);
  const B=tone.map(()=>new Path2D()),D=new Path2D(),E=new Path2D(),n=w*h/9;
  for(let i=0;i<n;i++){const x=x0+R()*w,y=y0+R()*h,l=rr(12,24),t=q.dir+rr(-.1,.1),b=B[R()*B.length|0],X=x+Math.cos(t)*l,Y=y+Math.sin(t)*l;b.moveTo(x,y);b.lineTo(X,Y);if(R()<.35){D.moveTo(x+1.2,y+1.2);D.lineTo(X+1.2,Y+1.2)}if(R()<.06){E.moveTo(X+1,Y);E.arc(X,Y,1,0,TAU)}}
  a.lineWidth=2.6;a.strokeStyle='#1a10084a';a.stroke(D);B.forEach((b,i)=>{a.lineWidth=1.3+i*.22;a.strokeStyle=rgb(tone[i],q.k*rr(.92,1.08));a.stroke(b);m.lineWidth=1.8;m.strokeStyle=mat(255,40);m.globalAlpha=.28;m.stroke(b);m.globalAlpha=1});a.fillStyle='#24140a70';a.fill(E);
  for(let c=34;c<rg-10;c+=rr(34,46)){const pts=[];for(let u=-1;u<=1.001;u+=.05){const X=lerp(ex0,ex1,(u+1)/2)-nx*c,Y=lerp(ey0,ey1,(u+1)/2)-ny*c;pts.push([X+rr(-1.5,1.5),Y+rr(-1.5,1.5)])}const cl=line(...pts);a.save();a.translate(nx*4,ny*4);ink(L,cl,7,'#1a0e0644');a.restore();ink(L,cl,1.8,tint(tone[2],.55,q.k*1.25),mat(250,30))}
  for(let i=0;i<(o.moss??6)*(q.k<.9?2:.5);i++){const x=x0+R()*w,y=y0+R()*h,r=rr(16,46),g=a.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#52703c90');g.addColorStop(.6,'#52703c40');g.addColorStop(1,'#52703c00');a.fillStyle=g;a.fillRect(x-r,y-r,r*2,r*2)}
  const sh=a.createLinearGradient(mx,my,mx-nx*60,my-ny*60);sh.addColorStop(0,'#0a060480');sh.addColorStop(1,'#0a060400');a.fillStyle=sh;a.fillRect(x0,y0,w,h);
 });
 for(const q of planes)ink(L,q.p,3,'#1a0e0690');
 const hips=[[[x0,y0],r1],[[x0,-y0],r1],[[-x0,y0],r2],[[-x0,-y0],r2]];
 for(const[p0,p1]of hips){const hl=line(p0,p1),ang=Math.atan2(p1[1]-p0[1],p1[0]-p0[0]);ink(L,hl,22,'#1a0e0650');ink(L,hl,17,INK,mat(235));ink(L,hl,14,rgb(tone[2],.92),mat(248,40));for(let k=.03;k<1;k+=.012){const X=lerp(p0[0],p1[0],k)+rr(-2,2),Y=lerp(p0[1],p1[1],k)+rr(-2,2),u=ang+TAU/4+rr(-.25,.25);ink(L,line([X-Math.cos(u)*6,Y-Math.sin(u)*6],[X+Math.cos(u)*6,Y+Math.sin(u)*6]),1.1,rgb(pick(tone),rr(.8,1.2)))}for(let k=.1;k<.98;k+=.11){const X=lerp(p0[0],p1[0],k),Y=lerp(p0[1],p1[1],k),u=ang+TAU/4;ink(L,line([X-Math.cos(u)*7,Y-Math.sin(u)*7],[X+Math.cos(u)*7,Y+Math.sin(u)*7]),1.6,'#3a2410b0')}}
 const rw=o.ridge||36,rp=horiz?box(r1[0]-14,-rw/2,r2[0]-r1[0]+28,rw,6):box(-rw/2,r1[1]-14,rw,r2[1]-r1[1]+28,6),rx=horiz?r1[0]-14:-rw/2,ry=horiz?-rw/2:r1[1]-14,rW=horiz?r2[0]-r1[0]+28:rw,rH=horiz?rw:r2[1]-r1[1]+28;
 {const pts=[];const N=Math.round((horiz?rW:rH)/22);for(const side of[-1,1])for(let i=0;i<=N;i++){const v=(horiz?rW:rH)*i/N,c=[horiz?rx+v:-side*0,horiz?0:ry+v];const P=(s,t)=>horiz?[rx+v+s,t]:[t,ry+v+s];const tri=smooth([P(-11,side*rw/2*.7),P(-5,side*(rw/2+8)),P(0,side*(rw/2+11)),P(5,side*(rw/2+8)),P(11,side*rw/2*.7)]);a.save();a.shadowColor='#000a';a.shadowBlur=5*Q;a.shadowOffsetY=3*Q;fill(L,tri,rgb(tone[2],.95),mat(245,30));a.restore();for(let k=0;k<6;k++){const[X,Y]=P(rr(-7,7),side*rr(rw/2*.8,rw/2+8));ink(L,line([X,Y],[X+(horiz?0:side*5),Y+(horiz?side*5:0)]),1,rgb(pick(tone),1.05))}ink(L,tri,1.1,'#1a0e06b0')}}
 dropShadow(L,rp,8);fill(L,rp,rgb(tone[2],1.02),mat(255,40));clipTo(L,rp,()=>{for(let i=0;i<rW*rH/5;i++){const x=rx+R()*rW,y=ry+R()*rH,l=rr(5,9),t=horiz?TAU/4+rr(-.2,.2):rr(-.2,.2);ink(L,line([x,y],[x+Math.cos(t)*l,y+Math.sin(t)*l]),1.1,rgb(pick(tone),rr(.85,1.15)))}
  for(let v=8;v<(horiz?rW:rH);v+=16){const P=(s,t)=>horiz?[rx+v+s,ry+t]:[rx+t,ry+v+s];ink(L,line(P(0,2),P(8,rw/2),P(0,rw-2)),1.4,'#e8d0a0b0',mat(255));ink(L,line(P(8,2),P(0,rw/2),P(8,rw-2)),1.2,'#3a2410a0')}});
 ink(L,rp,2.2);
 const lip=box(x0,y0,w,h,10);ink(L,lip,9,'#2a1a0c80',mat(160));ink(L,lip,5,rgb(tone[3],.8),mat(185));
 for(let i=0;i<(w+h)*1.4;i++){const s=R()*(w+h)*2;let x,y;if(s<w){x=x0+s;y=y0}else if(s<w+h){x=-x0;y=y0+s-w}else if(s<w*2+h){x=-x0-(s-w-h);y=-y0}else{x=x0;y=-y0-(s-w*2-h)}fill(L,circle(x+rr(-2.5,2.5),y+rr(-2.5,2.5),rr(.8,1.8)),R()<.5?'#2a180a':rgb(tone[2],1.1))}
 ink(L,lip,1.8);
})}
/* kitchen dresser against a wall (wall at the top): crocks, jugs and plates */
PROPS.dresser=(L,o)=>{const w=o.w||130,c=o.color||pick(TONE.darkwood),b=box(-w/2,-16,w,32,2);dropShadow(L,b);fill(L,b,'#120a08',mat(120));wood(L,box(-w/2+4,-12,w-8,24),-w/2+4,-12,w-8,24,c.map(v=>v*1.15),{top:190,ink:1.4,knots:0});
 let x=-w/2+12;while(x<w/2-12){const t=R();if(t<.35){const p=box(x-2,-12,4,18,2);fill(L,p,'#d8cdb4',mat(220,80));ink(L,p,1.2);x+=7}else if(t<.7){const r=rr(6,8.5);dropShadow(L,circle(x+r,2,r),4);fill(L,circle(x+r,2,r),rgb(pick([[150,92,60],[120,110,96],[176,140,96]])),mat(225,90));ink(L,circle(x+r,2,r),1.4);fill(L,circle(x+r,2,r*.45),'#1a1010',mat(120));x+=r*2+4}else{const r=rr(4,6);fill(L,circle(x+r,0,r),rgb([96,120,110],rr(.8,1.2)),mat(220,160));ink(L,circle(x+r,0,r),1.2);x+=r*2+4}}
 wood(L,box(-w/2,-16,w,6),-w/2,-16,w,6,c.map(v=>v*1.25),{top:225,ink:1.6,knots:0});ink(L,b,2.4)};
