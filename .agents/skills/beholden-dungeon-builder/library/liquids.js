/* ============================================================================
   LIQUIDS  (library/liquids.js): painted water, lava, acid and the rest, as ground.
     liquidGround(L, path, {preset, look, shore, x,y,w,h})
   preset: a name in library/liquids.json, the same as for animated liquids. look: {deep, shallow, highlight} (0..1) instead
   of the preset's colours. shore: width of the light band inside the edge (46; 0 = none). The open surface repeats
   (GROUND_REPEAT in engine/reuse.js) and is stored once, so a sea costs little more than its coast.
   Give x,y,w,h around a pond or river on a large floor: map tiles it misses then skip it.
   This is a still picture. For a surface that moves, lay a liquid mechanism or a masked effect over it.
   ========================================================================== */
const liquidLook=o=>{
 const P=CANONICAL_LIQUIDS.presets[o.preset||'water'];if(!P)throw Error('Unknown liquid: '+o.preset);
 const {deep,shallow,highlight}={...P,...o.look};
 return{deep,shallow,highlight,ripples:P.ripples,emission:P.emission,crust:P.crust,...(P.surface?{surface:P.surface}:{})};
};
const liquidInk=(c,al)=>tint(c.map(v=>v*255),al);
GROUNDS.liquid=(L,look)=>{const v=viewOf(L);openLiquid(L,look,[v[0]-9,v[1]-9,v[2]-v[0]+18,v[3]-v[1]+18])};
function liquidGround(L,path,o={}){
 const look=liquidLook(o),area=[o.x??0,o.y??0,o.w??FW,o.h??FH],shore=o.shore??46,was=seed;
 if(!inView(viewOf(L),...area,60))return;
 repeats('liquid',look);
 clipTo(L,path,()=>{
  openLiquid(L,look,area);
  if(shore){L.a.save();L.a.filter=`blur(${shore*.26*Q}px)`;ink(L,path,shore,liquidInk(look.crust?look.deep:look.shallow,look.crust?.7:.55));L.a.restore()}
 });
 if(look.crust)ink(L,path,4,liquidInk(look.deep,.9),mat(170,20));else ink(L,path,2.4,liquidInk(look.highlight,.45),mat(120,200,look.emission*120|0));
 seed=was;
}
/* the surface away from any shore: broad patches of depth, then one seamless square of detail */
function openLiquid(L,look,[X,Y,w,h]){
 if(look.surface==='nebula'){openNebula(L,look,[X,Y,w,h]);return}
 const all=box(X,Y,w,h),v=viewOf(L)||[X,Y,X+w,Y+h],P=GROUND_REPEAT,was=seed,shine=look.crust?60:235,glow=look.emission*200|0;
 fill(L,all,liquidInk(look.crust?look.shallow:look.deep,1),mat(46,shine,glow));
 reseed(512);
 for(let i=0;i<90;i++){
  const px=R()*P,py=R()*P,r=rr(90,260),c=i%2?look.shallow:look.deep,al=(i%2?.07:.13)*(look.crust?1.6:1);
  for(const[x,y]of repeated(v,px,py,r)){const g=L.a.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,liquidInk(c,al));g.addColorStop(1,liquidInk(c,0));L.a.fillStyle=g;L.a.fillRect(x-r,y-r,2*r,2*r)}
 }
 fillTexture(L,all,groundTexture('liquid'+JSON.stringify(look),512,(T,S)=>(look.crust?crustDetail:rippleDetail)(T,S,look)));
 seed=was;
}
/* the Astral Sea: violet and blue gas in long drifts, silver veils, and stars that shine by themselves */
function openNebula(L,look,[X,Y,w,h]){
 const all=box(X,Y,w,h),v=viewOf(L)||[X,Y,X+w,Y+h],P=GROUND_REPEAT,was=seed,blue=[look.shallow[0]*.34,look.shallow[1]*1.55,look.shallow[2]*1.04];
 fill(L,all,liquidInk(look.deep,1),mat(40,60,40));reseed(733);
 for(let i=0;i<110;i++){
  const px=R()*P,py=R()*P,r=rr(110,300),a=-.45+rr(-.35,.35),k=rr(.3,.55),veil=i>=92,c=veil?look.highlight:i%3===2?look.deep:i%3?blue:look.shallow,al=veil?.1:i%3===2?.3:.24;
  for(const[x,y]of repeated(v,px,py,r)){L.a.save();L.a.translate(x,y);L.a.rotate(a);L.a.scale(1,veil?k*.3:k);const g=L.a.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,liquidInk(c,al));g.addColorStop(1,liquidInk(c,0));L.a.fillStyle=g;L.a.fillRect(-r,-r,2*r,2*r);L.a.restore()}
 }
 fillTexture(L,all,groundTexture('nebula'+JSON.stringify(look),512,(T,S)=>{for(let i=0;i<120;i++)fill(T,circle(R()*S,R()*S,R()<.1?rr(1.4,2.1):rr(.5,1.1)),liquidInk(look.highlight,rr(.3,.9)),mat(44,60,220))}));
 seed=was;
}
/* short strokes of light on faint patches */
function rippleDetail(T,S,look){
 for(let i=0;i<134;i++)fill(T,circle(R()*S,R()*S,rr(30,90)),i%2?liquidInk(look.shallow,.045):liquidInk(look.deep,.08));
 for(let i=0,n=120+430*look.ripples;i<n;i++){
  const x=R()*S,y=R()*S,l=rr(6,22),a=rr(-.25,.25);
  ink(T,line([x,y],[x+l*.5,y+Math.sin(a)*4],[x+l,y+Math.sin(a)*2]),rr(.6,1.3),liquidInk(look.highlight,pick([.12,.15,.19])),mat(70,240,look.emission*200|0));
 }
}
/* cooling plates of crust, each the ground nearest its own centre, with the melt glowing in the seams */
function crustDetail(T,S,look){
 const n=7,c=S/n,sites=[],melt=look.shallow.map((v,i)=>v*.45+look.highlight[i]*.55);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)sites.push([(i+.5)*c+rr(-26,26),(j+.5)*c+rr(-26,26)]);
 for(const[x,y]of sites){
  const gap=R()<.18?rr(7,13):rr(2,5),k=rr(.75,1.7);
  let cell=[[-c*1.6,-c*1.6],[c*1.6,-c*1.6],[c*1.6,c*1.6],[-c*1.6,c*1.6]];
  for(const[sx,sy]of sites)for(const ox of[-S,0,S])for(const oy of[-S,0,S]){
   const dx=sx+ox-x,dy=sy+oy-y,d=Math.hypot(dx,dy);if(d<1||d>c*3.2)continue;
   const far=q=>(q[0]*dx+q[1]*dy)/d-(d/2-gap),next=[];   // keep the side nearer this centre
   cell.forEach((q,i)=>{const b=cell[(i+1)%cell.length],u=far(q),v=far(b);if(u<=0)next.push(q);if(u*v<0){const t=u/(u-v);next.push([q[0]+(b[0]-q[0])*t,q[1]+(b[1]-q[1])*t])}});
   cell=next;
  }
  // rough edges: corners kept, sides bent a little
  const edge=cell.flatMap((q,i)=>{const b=cell[(i+1)%cell.length],l=Math.hypot(b[0]-q[0],b[1]-q[1]),o=[[x+q[0]*.985,y+q[1]*.985]];if(l>14)o.push([x+(q[0]+b[0])/2*rr(.93,1.01),y+(q[1]+b[1])/2*rr(.93,1.01)]);return o});
  if(edge.length<3)continue;
  const p=line(...edge);p.closePath();
  ink(T,p,7,rgb(melt.map(v=>v*255),.95),mat(56,60,235));ink(T,p,3.4,liquidInk(look.highlight,.75));
  fill(T,p,rgb(look.deep.map((v,i)=>v*255*k+[16,12,12][i])),mat(150,24,14));
  const g=T.a.createRadialGradient(x,y,2,x,y,c*.72);g.addColorStop(0,liquidInk([0,0,0],.28));g.addColorStop(.7,liquidInk([0,0,0],0));g.addColorStop(1,liquidInk(look.shallow,.55));T.a.fillStyle=g;T.a.fill(p);
  clipTo(T,p,()=>{for(let q=0,m=1+R()*3|0;q<m;q++){const a=R()*TAU,l=c*rr(.3,.6);ink(T,line([x+rr(-8,8),y+rr(-8,8)],[x+Math.cos(a)*l*.5+rr(-5,5),y+Math.sin(a)*l*.5+rr(-5,5)],[x+Math.cos(a)*l,y+Math.sin(a)*l]),rr(.8,1.8),liquidInk(look.shallow,.75),mat(100,30,130))}});
 }
}
