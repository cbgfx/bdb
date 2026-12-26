const ScenicBrush={
 /* a shape filled with a lit-from-the-upper-left gradient: the colour pass carries the form, as the trees do */
 dome(L,p,cx,cy,r,c,o={}){const g=L.a.createRadialGradient(cx-r*.38,cy-r*.42,r*.04,cx-r*.08,cy-r*.08,r*1.1);
  g.addColorStop(0,rgb(c,o.hi||1.5));g.addColorStop(.45,rgb(c,1.05));g.addColorStop(.85,rgb(c,.7));g.addColorStop(1,rgb(c,o.lo||.52));
  const h=L.m.createRadialGradient(cx-r*.1,cy-r*.1,0,cx,cy,r);h.addColorStop(0,mat(o.top||235,o.shine??50,o.glow||0));h.addColorStop(1,mat((o.top||235)-40,(o.shine??50)*.6,o.glow||0));
  fill(L,p,g,h)},
 /* the shadow of something tall standing at x,y with base radius r: a long soft tongue toward the lower right.
    Made as reusable artwork it goes to the shadow layer, so it falls the same way however the piece is turned */
 tallShadow(L,x,y,r,len,dir=[.55,.83]){const[dx,dy]=dir,nx=-dy,ny=dx,p=smooth([[x+nx*r,y+ny*r],[x+dx*len*.6+nx*r*.8,y+dy*len*.6+ny*r*.8],[x+dx*len,y+dy*len],[x+dx*len*.6-nx*r*.8,y+dy*len*.6-ny*r*.8],[x-nx*r,y-ny*r],[x-dx*r*.6,y-dy*r*.6]]);
  if(L.s)return castShadow(L,p,r*.35+4,'#000b');L.a.save();L.a.filter=`blur(${(r*.35+4)*Q}px)`;fill(L,p,'#0008');L.a.restore()},
 /* a soft shadow with no solid fill under it, for sparse things (plants, webs, bones): dropShadow fills its shape opaque */
 softShadow(L,p,blur=10,c='#0009'){if(L.s)return castShadow(L,p,blur/2,c);L.a.save();L.a.filter=`blur(${blur*Q/2}px)`;L.a.translate(2,5);fill(L,p,c);L.a.restore()},
 /* an irregular blob around cx,cy */
 blobPath(cx,cy,r,n=11,j=.12,ry=r){return smooth(ngon(n,r,R()*TAU,ry).map(([x,y])=>[cx+x*rr(1-j,1+j),cy+y*rr(1-j,1+j)]))},
 /* the canonical stone with a darker cavern tint */
 rock(L,p,x,y,w,h,c,top=180,o={}){stone(L,p,x,y,w,h,c,{top,ink:o.ink||2.4,hatch:o.hatch,shine:o.shine??30})},
 /* bark: long wavering grain over a dark base, for trunks, branches and roots */
 bark(L,p,x,y,w,h,c,o={}){const long=w>=h;fill(L,p,rgb(c,.9),mat(o.top||175,20));
  clipTo(L,p,()=>{const n=(long?h:w)*1.4;for(let i=0;i<n;i++){const u=R(),s=R()*.6,e=s+rr(.2,.5),f=q=>long?[x+w*q,y+h*u+Math.sin(q*14+u*30)*1.2]:[x+w*u+Math.sin(q*14+u*30)*1.2,y+h*q];ink(L,line(f(s),f((s+e)/2),f(e)),rr(.6,1.4),R()<.6?'#140c0866':'#e8d6b030')}
   ink(L,p,4,null,mat((o.top||175)-30,6))});ink(L,p,o.ink||2)},
 /* a tapering limb from a to b, width w0 to w1, with bark */
 limb(L,a,b,w0,w1,c,top=180){const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
  const p=smooth([[a[0]+nx*w0/2,a[1]+ny*w0/2],[(a[0]+b[0])/2+nx*(w0+w1)/4,(a[1]+b[1])/2+ny*(w0+w1)/4],[b[0]+nx*w1/2,b[1]+ny*w1/2],[b[0]+dx/l*w1*.4,b[1]+dy/l*w1*.4],[b[0]-nx*w1/2,b[1]-ny*w1/2],[(a[0]+b[0])/2-nx*(w0+w1)/4,(a[1]+b[1])/2-ny*(w0+w1)/4],[a[0]-nx*w0/2,a[1]-ny*w0/2],[a[0]-dx/l*w0*.3,a[1]-dy/l*w0*.3]]);
  fill(L,p,rgb(c,.95),mat(top,16));clipTo(L,p,()=>{for(let i=0;i<l*w0/14;i++){const t=R(),q=rr(-.4,.4),x=a[0]+dx*t+nx*q*w0,y=a[1]+dy*t+ny*q*w0,s=rr(3,9);ink(L,line([x,y],[x+dx/l*s,y+dy/l*s]),rr(.6,1.2),R()<.65?'#120a0870':'#f0dcc038')}
   L.a.save();L.a.translate(-1,-1.2);ink(L,line(a,b),w0*.2,'#ffe6c228');L.a.restore();ink(L,p,3,null,mat(top-28,6))});ink(L,p,1.7);return p},
 /* a branching system of wood drawn as one piece: every outline, then every fill, then highlights and grain, so joints
    never show. segs = [[a,b,w0,w1],...] */
 limbs(L,segs,c,top=185){const w=s=>(s[2]+s[3])/2;
  for(const s of segs)ink(L,line(s[0],s[1]),w(s)+3.2,INK,mat(top-40));
  for(const s of segs)ink(L,line(s[0],s[1]),w(s),rgb(c,.95),mat(top-10+Math.min(30,w(s)*2),16));
  L.a.save();L.a.translate(-.7*0,-.9);for(const s of segs)if(w(s)>2.5)ink(L,line(s[0],s[1]),w(s)*.28,'#ffe8c838',mat(top+20,30));L.a.restore();
  for(const s of segs){const[a,b]=s,dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;for(let i=0;i<l*w(s)/18;i++){const t=R(),q=rr(-.35,.35)*w(s),x=a[0]+dx*t-dy/l*q,y=a[1]+dy*t+dx/l*q,k=rr(2,6);ink(L,line([x,y],[x+dx/l*k,y+dy/l*k]),.7,R()<.7?'#120a0866':'#f0dcc030')}}},
 /* polished or tarnished metal fill with a hot highlight */
 metalFill(L,p,c,o={}){fill(L,p,rgb(c,o.k||.95),mat(o.top||215,o.shine??210,o.glow||0));L.a.save();L.a.clip(p);const b=o.b||[-20,-20,40,40],g=L.a.createLinearGradient(b[0],b[1],b[0]+b[2],b[1]+b[3]);g.addColorStop(0,'#fff6dc70');g.addColorStop(.35,'#fff6dc10');g.addColorStop(.6,'#00000030');g.addColorStop(1,'#00000060');L.a.fillStyle=g;L.a.fill(p);L.a.restore();ink(L,p,o.ink??1.8)},
 /* wax candle seen from above, unlit; the flame is drawn separately at the wick */
 candle(L,x,y,r,c=[236,220,180]){const drip=smooth(ngon(9,r*1.35,R()*TAU).map(([u,v])=>[x+u*rr(.85,1.15),y+v*rr(.85,1.15)]));fill(L,drip,rgb(c,.8),mat(160,30));
  fill(L,circle(x,y,r),rgb(c),mat(196,40,60));ink(L,circle(x,y,r),1.4);fill(L,circle(x-r*.25,y-r*.25,r*.45),'#fff8e070');fill(L,circle(x,y,1.3),'#2a1a10',mat(200))},
 /* engraved glyph (GLYPHS) as a groove, or lit with glow */
 glyph(L,name,x,y,sc,col,glow=0){at(L,x,y,()=>{if(glow)return glyphInlay(L,name,col,1);const g=GLYPHS[name]();L.a.save();L.a.translate(1.1,1.3);fill(L,g,'#fff0d838');L.a.restore();fill(L,g,'#130d18b8',mat(92,6))},0,sc)},
 /* a round log lying along x: lit back, dark flanks, broken bark furrows and pale sawn ends */
 roundLog(L,x,y,l,h,c,o={}){const j=()=>rr(-.05,.05)*h,p=poly([[x,y+h*.24],[x+h*.12,y+j()],...[.2,.4,.6,.8].map(k=>[x+l*k,y+j()]),[x+l-h*.12,y+j()],[x+l,y+h*.24],[x+l,y+h*.76],[x+l-h*.12,y+h+j()],...[.8,.6,.4,.2].map(k=>[x+l*k,y+h+j()]),[x+h*.12,y+h+j()],[x,y+h*.76]]);
  dropShadow(L,p,o.drop||5);clipTo(L,p,()=>{const g=L.a.createLinearGradient(0,y,0,y+h),m=L.m.createLinearGradient(0,y,0,y+h),t=o.top||186;for(const[k,v,z]of[[0,.66,-44],[.3,1.2,8],[.56,.98,0],[1,.5,-50]]){g.addColorStop(k,rgb(c,v));m.addColorStop(k,mat(t+z,14))}fill(L,p,g,m);
   for(const v of[.2,.42,.62,.82]){let u=x+rr(0,14);while(u<x+l-6){const n=rr(14,34),Y=y+h*v+rr(-.8,.8),q=new Path2D();q.moveTo(u,Y);q.quadraticCurveTo(u+n/2,Y+rr(-1.6,1.6),u+n,Y+rr(-.8,.8));ink(L,q,rr(.8,1.4),'#1a0f0ab8');u+=n+rr(5,16)}}
   if(R()<.7){const k=x+l*rr(.15,.85),v=y+h*rr(.35,.65);for(const r of[.26,.12]){const q=new Path2D();q.ellipse(k,v,h*r*1.4,h*r,0,0,TAU);if(r>.2)fill(L,q,rgb(c,.72));ink(L,q,1,'#1a0f0ad0')}}
   for(const e of[x,x+l]){const s=e===x?1:-1,q=poly([[e-s*2,y-2],[e+s*h*rr(.24,.4),y-2],[e+s*h*rr(.16,.3),y+h*.5],[e+s*h*rr(.24,.4),y+h+2],[e-s*2,y+h+2]]);fill(L,q,rgb([210,166,112],s>0?1:.86),mat(t-20,12));ink(L,q,1.2)}});ink(L,p,o.ink||1.9)},
 /* one tapering blade of grass from x,y along angle a, curving by b */
 blade(L,x,y,a,l,w,b,c,top=190,o=2.3){const X=x+Math.cos(a+b)*l,Y=y+Math.sin(a+b)*l,mx=x+Math.cos(a)*l*.55,my=y+Math.sin(a)*l*.55,nx=-Math.sin(a)*w,ny=Math.cos(a)*w,p=new Path2D(),h=new Path2D();p.moveTo(x+nx*.5,y+ny*.5);p.quadraticCurveTo(mx+nx,my+ny,X,Y);p.quadraticCurveTo(mx-nx,my-ny,x-nx*.5,y-ny*.5);p.closePath();h.moveTo(x,y);h.quadraticCurveTo(mx,my,X,Y);ink(L,p,o,'#0c140af0',mat(top-26));fill(L,p,c,mat(top,16));if(w>2)ink(L,h,.7,'rgba(10,24,8,.45)');return[X,Y]},
 /* a cloth runner with fringe and border */
 runner(L,x,y,w,h,c,trim='#d6b25e'){const p=slab(x,y,w,h,1.2,2);cloth(L,p,x,y,w,h,c,Math.round(w*h/30));ink(L,box(x+4,y+4,w-8,h-8,1),1.6,trim);ink(L,p,1.8);
  for(let u=x+3;u<x+w-2;u+=4.5){ink(L,line([u,y+h],[u+rr(-.8,.8),y+h+5]),1.1,trim+'cc')}},
 tones:{grey:[[118,112,120],[108,104,114],[128,120,126]],sand:TONE.sand,dark:[[74,70,82],[66,62,76],[82,76,88]],marble:[[196,190,184],[204,198,192],[186,182,180]],
  green:[[96,110,96],[86,102,90],[104,116,100]]},
};
