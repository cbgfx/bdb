/* ============================================================================
   ARCHITECTURE  (library/architecture.js): ground, walls, stairs, pits.
   Paint order that works: boulders -> floors -> engravings/tracks -> walls -> props.
   [golden] = same strokes as the Shadow Temple v1.0 reference.
   ========================================================================== */

/* [golden] craggy rock filling everything outside the rooms */
function boulders(L,o={}){for(const unused of boulderSteps(L,o)){}}
function* boulderSteps(L,o={}){
 if(L.reuse||o.repeat){yield* repeatingRock(L,o);return}
 const x0=o.x0??-40,x1=o.x1??FW+50,tones=o.tones||TONE.rock;
 fill(L,box(0,0,FW,FH),o.gap||'#0b080c',mat(20));
 const list=[];for(let y=-30;y<FH+60;y+=52)for(let x=x0;x<x1;x+=62)list.push([x+rr(-24,24),y+rr(-20,20),rr(30,64)]);
 list.sort((p,q)=>p[2]-q[2]+rr(-14,14));
 let count=0;
 for(const[x,y,r]of list){
  region(L,x-r*2,y-r*2,r*4,r*4,()=>{
   if(L.reuse){const big=r>=46;stamp(L,'boulder',x,y,{tones,big,scale:r/(big?54:36)})}
   else boulder(L,x,y,r,tones);
   count++;
  },30);
  if(count===12){count=0;yield}
 }
 if(o.wash)fill(L,box(0,0,FW,FH),o.wash);
}
/* On a large floor the rock is one repeating pattern (GROUND_REPEAT in engine/reuse.js), stored once. A floor with
   reuse:false asks for it with repeat:true. endless: the pattern alone, without the floor's edges */
const ROCK_CELLS=[25,30];
GROUNDS.rock=(L,o)=>boulders(L,{...o,repeat:true,endless:true});
let rockCells=null;
function* repeatingRock(L,o){
 const P=GROUND_REPEAT,[nx,ny]=ROCK_CELLS,was=seed,tones=o.tones||TONE.rock,v=viewOf(L)||[0,0,FW,FH];
 if(!rockCells){
  reseed(1536);rockCells=[];
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const r=rr(30,64);rockCells.push({x:(i+.5)*P/nx+rr(-24,24),y:(j+.5)*P/ny+rr(-20,20),r,z:r+rr(-10,10),seed:R()*1e9|0})}
  rockCells.sort((a,b)=>a.z-b.z);
 }
 if(!o.endless)repeats('rock',{tones,gap:o.gap,wash:o.wash});
 const all=o.endless?box(v[0],v[1],v[2]-v[0],v[3]-v[1]):box(0,0,FW,FH),x0=o.x0??-40,x1=o.x1??FW+50,reach=170;
 fill(L,all,o.gap||'#0b080c',mat(20));
 let count=0;
 for(const c of rockCells){
  for(const[x,y]of repeated(v,c.x,c.y,reach)){
   if(!o.endless&&(x<x0||x>x1||y<-40||y>FH+50))continue;
   const big=c.r>=46;seed=c.seed;stamp(L,'boulder',x,y,{tones,big,scale:c.r/(big?54:36)});count++;
  }
  if(count>=12){count=0;seed=was;yield}
 }
 if(o.wash)fill(L,all,o.wash);
 seed=was;
}
/* one boulder of the rock fill */
function boulder(L,x,y,r,tones){
  const n=13,ph=R()*TAU,sx=rr(1,1.4),pts=Array.from({length:n},(_,i)=>{const t=ph+i/n*TAU,k=r*rr(.78,1.2);return[x+Math.cos(t)*k*sx,y+Math.sin(t)*k]}),p=smooth(pts);
  if(L.s){fill(L,p,'#000');castShadow(L,p,6.5,'#000')}else{L.a.save();L.a.shadowColor='#000';L.a.shadowBlur=13*Q;L.a.shadowOffsetY=5*Q;fill(L,p,'#000');L.a.restore()}
  stone(L,p,x-r*1.5,y-r*1.2,r*3,r*2.4,pick(tones),{top:128,ink:3,hatch:r/4,shine:70});
  const{a,m}=L;m.save();m.clip(p);const g=m.createRadialGradient(x-r*.1,y-r*.15,r*.1,x,y,r*1.25);g.addColorStop(0,mat(175,80));g.addColorStop(.6,mat(135,55));g.addColorStop(1,mat(45,10));m.fillStyle=g;m.fillRect(x-r*2,y-r*2,r*4,r*4);m.restore();
  a.save();a.clip(p);// chiselled facets: a lit and a shaded side on each plane
  for(let i=0;i<7;i++){const t=R()*TAU,d=r*rr(.15,.75),fx=x+Math.cos(t)*d*sx,fy=y+Math.sin(t)*d,q=r*rr(.22,.5),f=line(...Array.from({length:5},(_,k)=>{const u=t+k/5*TAU;return[fx+Math.cos(u)*q*rr(.7,1.3),fy+Math.sin(u)*q*rr(.6,1.1)]}));f.closePath();
   const up=Math.sin(t)<.1;a.fillStyle=up?'#ffe8cc1c':'#0a060c4a';a.fill(f);m.save();m.clip(p);m.globalAlpha=.5;m.fillStyle=mat(up?190:105,60);m.fill(f);m.restore();ink(L,f,1.5,'#0f0b1280')}
  for(let i=0;i<4;i++)crack(L,x+rr(-r,r)*.7,y+rr(-r,r)*.7,r*rr(.5,1),undefined,2);a.restore();
}
reusable('boulder',{n:8,box:o=>o.big?[230,180]:[170,134],mirror:true,vary:.06,shade:[0,5],key:o=>({tones:o.tones,big:o.big}),make:(L,o)=>boulder(L,0,0,o.big?54:36,o.tones)});

/* [golden] large flagstones in mixed sizes, aligned to the 60-unit grid.
   path = Path2D of the room; area x,y,w,h should cover it in multiples of 120 */
/* grout under a floor laid piece by piece: the whole map, and the floor's own area where that starts before 0,0 (a floor painted inside at()) */
const groutBox=(x,y,x1,y1)=>box(Math.min(0,x),Math.min(0,y),Math.max(FW,x1)-Math.min(0,x),Math.max(FH,y1)-Math.min(0,y));
/* mortar between floor stones: the stones' own colour, darker and warmer. Black joints look like holes in the floor */
const mortar=(tone,k=.6)=>rgb([0,1,2].map(i=>tone.reduce((s,c)=>s+c[i],0)/tone.length*[1.06,.98,.88][i]),k);
/* sand and grit in the mortar of a repeating floor, S x S */
function mortarGrit(L,S){for(let i=0;i<S*S/26;i++){L.a.fillStyle=R()<.5?'#00000038':'#ffe9c824';L.a.fillRect(R()*S,R()*S,rr(.6,1.8),rr(.6,1.5))}}
function flagstones(L,path,o={}){
 const X0=o.x??0,Y0=o.y??0,X1=X0+(o.w??FW),Y1=Y0+(o.h??FH),tone=o.tone||TONE.floor;
 if(floorRepeats(L,o))return layFloor(L,path,'flagstones',{tone,grout:o.grout||mortar(tone),shine:o.shine,cracks:o.cracks??.22},[X0,Y0],[X0,Y0,X1-X0,Y1-Y0]);
 clipTo(L,path,()=>{
  fill(L,groutBox(X0,Y0,X1,Y1),o.grout||(L.reuse?mortar(tone):'#1a141c'),mat(L.reuse?112:80));
  for(let y=Y0;y<Y1;y+=120)for(let x=X0;x<X1;x+=120)region(L,x,y,120,120,()=>{
   const t=R();let c=t<.16?[[0,0,120,120]]:t<.36?[[0,0,60,120],[60,0,60,60],[60,60,60,60]]:t<.56?[[0,0,120,60],[0,60,60,60],[60,60,60,60]]:t<.7?[[0,0,60,60],[60,0,60,120],[0,60,60,60]]:[[0,0,60,60],[60,0,60,60],[0,60,60,60],[60,60,60,60]];
   for(const[dx,dy,w,h]of c){const X=x+dx+1.6,Y=y+dy+1.6;if(L.reuse){stamp(L,'flag',X+w/2-1.6,Y+h/2-1.6,{w:w-2,h:h-2,tone,shine:o.shine});if(R()<(o.cracks??.22))crack(L,X+rr(8,w-12),Y+rr(8,h-12),rr(22,58));continue}stone(L,slab(X,Y,w-3.2,h-3.2),X,Y,w-3.2,h-3.2,pick(tone),{top:rr(134,146),ink:2.2,shine:o.shine});if(R()<(o.cracks??.22))crack(L,X+rr(8,w-12),Y+rr(8,h-12),rr(22,58))}
  },30);
 });
}

/* the same slabs as a repeating floor: 8 x 8 squares, in the mixed sizes above */
const flagSizes=t=>t<.16?[[0,0,120,120]]:t<.36?[[0,0,60,120],[60,0,60,60],[60,60,60,60]]:t<.56?[[0,0,120,60],[0,60,60,60],[60,60,60,60]]:t<.7?[[0,0,60,60],[60,0,60,120],[0,60,60,60]]:[[0,0,60,60],[60,0,60,60],[0,60,60,60],[60,60,60,60]];
repeatingFloor('flagstones',480,o=>[o.grout,mat(112)],(L,S,o)=>{
 mortarGrit(L,S);
 for(let y=0;y<S;y+=120)for(let x=0;x<S;x+=120)for(const[dx,dy,w,h]of flagSizes(R())){
  const X=x+dx+1,Y=y+dy+1;stone(L,slab(X,Y,w-2,h-2,.8,3),X,Y,w-2,h-2,pick(o.tone),{top:rr(134,146),ink:1.5,shine:o.shine});
  if(R()<o.cracks)crack(L,X+rr(8,w-12),Y+rr(8,h-12),rr(18,40));
 }
});
reusable('flag',{n:6,box:o=>[o.w+14,o.h+14],make:(L,o)=>{const{w,h}=o,p=slab(-w/2,-h/2,w,h,.8,3);stone(L,p,-w/2,-h/2,w,h,pick(o.tone),{top:rr(134,146),ink:1.5,shine:o.shine})}});   // cracks stay painted per slab, so no two slabs share one

/* small rounded cobbles: streets, cellars, kitchens */
function cobbles(L,path,o={}){for(const unused of cobbleSteps(L,path,o)){}}
function* cobbleSteps(L,path,o={}){
 const s=o.size||30,X0=o.x??0,Y0=o.y??0,X1=X0+(o.w??FW),Y1=Y0+(o.h??FH),tone=o.tone||TONE.floor;
 if(floorRepeats(L,o)){layFloor(L,path,'cobbles',{s,tone,grout:o.grout||mortar(tone,.52)},[X0,Y0],[X0,Y0,X1-X0,Y1-Y0]);return}
 both(L,c=>{c.save();c.clip(path)});
 try{
  fill(L,groutBox(X0,Y0,X1,Y1),o.grout||(L.reuse?mortar(tone,.52):'#17131a'),mat(L.reuse?104:70));
  let row=0,count=0;
  for(let y=Y0;y<Y1+s;y+=s*.86,row++)for(let x=X0-(row%2)*s/2;x<X1+s;x+=s*rr(.98,1.12)){
   const r=s*rr(.46,.56),cx=x+rr(-2,2),cy=y+rr(-3,3);
   region(L,cx-r,cy-r,r*2,r*2,()=>{
    if(L.reuse)stamp(L,'cobble',cx,cy,{s,tone,scale:r/(s*.51)});
    else stone(L,smooth(ngon(8,r,R(),r*rr(.8,.96)).map(p=>[p[0]+cx+rr(-2,2),p[1]+cy+rr(-2,2)])),cx-r,cy-r,r*2,r*2,pick(tone),{top:rr(140,160),ink:1.9,hatch:1,shine:30});
    count++;
   },10);
   if(count===48){count=0;yield}
  }
 }finally{both(L,c=>c.restore())}
}

repeatingFloor('cobbles',480,o=>[o.grout,mat(104)],(L,S,{s,tone})=>{
 mortarGrit(L,S);
 const n=Math.max(1,Math.round(S/(s*1.05))),rows=2*Math.max(1,Math.round(S/(s*1.72)));
 for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
  const r=s*rr(.46,.56),cx=(i-(j%2)/2)*S/n+rr(-3,3),cy=j*S/rows+rr(-3,3);
  stone(L,smooth(ngon(8,r,R(),r*rr(.8,.96)).map(p=>[p[0]+cx+rr(-2,2),p[1]+cy+rr(-2,2)])),cx-r,cy-r,r*2,r*2,pick(tone),{top:rr(140,160),ink:1.9,hatch:1,shine:30});
 }
});
reusable('cobble',{n:10,box:o=>o.s*1.5,mirror:true,key:o=>({s:o.s,tone:o.tone}),make:(L,o)=>{const r=o.s*.51;stone(L,smooth(ngon(8,r,R(),r*rr(.8,.96)).map(p=>[p[0]+rr(-2,2),p[1]+rr(-2,2)])),-r,-r,r*2,r*2,pick(o.tone),{top:rr(140,160),ink:1.9,hatch:1,shine:30})}});

/* wooden boards. dir 'h' or 'v' */
function planks(L,path,o={}){
 const X0=o.x??0,Y0=o.y??0,w=o.w??FW,h=o.h??FH,b=o.board||30,tone=o.tone||TONE.wood,hor=(o.dir||'h')==='h';
 if(floorRepeats(L,o))return layFloor(L,path,'planks',{board:b,tone,hor},[X0,Y0],[X0,Y0,w,h]);
 clipTo(L,path,()=>{fill(L,groutBox(X0,Y0,X0+w,Y0+h),'#140b08',mat(90));const M=hor?h:w,N=hor?w:h;
  for(let i=0;i<M;i+=b){let s=-rr(0,160);while(s<N){const l=rr(150,290),q=hor?[X0+s+1,Y0+i+1,l-2,b-2]:[X0+i+1,Y0+s+1,b-2,l-2];region(L,...q,()=>{wood(L,slab(...q,.7,2),...q,pick(tone),{top:rr(140,148),ink:1.8});
   for(const e of[7,l-7])for(const u of[.28,.72]){const X=hor?X0+s+e:X0+i+b*u,Y=hor?Y0+i+b*u:Y0+s+e;fill(L,circle(X,Y,1.7),'#1a0f0a',mat(90,120))}},10);s+=l}}});
}

/* boards as a repeating floor: each row two or three boards long, joints anywhere */
repeatingFloor('planks',480,()=>['#140b08',mat(90)],(L,S,{board,tone,hor})=>{
 const rows=Math.max(1,Math.round(S/board)),b=S/rows;
 for(let i=0;i<rows;i++){
  const n=R()<.5?2:3,part=Array.from({length:n},()=>rr(.8,1.2)),sum=part.reduce((a,v)=>a+v,0);let s=R()*S;
  for(const v of part){
   const l=v/sum*S,q=hor?[s+1,i*b+1,l-2,b-2]:[i*b+1,s+1,b-2,l-2];
   wood(L,slab(...q,.7,2),...q,pick(tone),{top:rr(140,148),ink:1.8});
   for(const e of[7,l-7])for(const u of[.28,.72]){const c=[s+e,i*b+b*u];if(!hor)c.reverse();fill(L,circle(...c,1.7),'#1a0f0a',mat(90,120))}
   s+=l;
  }
 }
});

/* cave floor of packed earth: soft moss and damp, lichen, grit and small stones. It repeats, and is stored once.
   tone: the ground's colour; mottle: [colour, ...] of the soft patches as [r,g,b,alpha] */
function caveGround(L,path,o={}){
 const area=[o.x??0,o.y??0,o.w??FW,o.h??FH];
 layFloor(L,path,'cave',{tone:o.tone||[86,82,62],mottle:o.mottle||[[112,124,70,.24],[70,58,46,.26],[126,118,86,.2],[60,74,48,.22]],moss:o.moss??1},[0,0],area);
}
repeatingFloor('cave',512,o=>[rgb(o.tone),mat(138)],(L,S,o)=>{
 for(let i=0;i<9;i++){const x=R()*S,y=R()*S,r=rr(90,190),[cr,cg,cb,al]=o.mottle[i%o.mottle.length],g=L.a.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${cr},${cg},${cb},${al})`);g.addColorStop(1,`rgba(${cr},${cg},${cb},0)`);L.a.fillStyle=g;L.a.fill(circle(x,y,r))}
 for(let i=0;i<150;i++){const x=R()*S,y=R()*S,r=rr(20,64);fill(L,circle(x,y,r),pick(['rgba(130,128,84,.07)','rgba(52,44,36,.09)','rgba(96,104,66,.08)','rgba(110,96,80,.06)']))}
 for(let i=0;i<130*o.moss;i++){const x=R()*S,y=R()*S,a=R()*TAU;for(let k=0;k<5;k++){const b=a+rr(-.7,.7),l=rr(3,7);ink(L,line([x,y],[x+Math.cos(b)*l,y+Math.sin(b)*l]),.9,pick(['#7e8a4c80','#5f6a3a80','#9aa06080']),mat(150))}}
 for(let i=0;i<1000;i++)fill(L,circle(R()*S,R()*S,rr(.6,1.7)),pick(['#26201aa0','#a8a084b0','#5e5c44a0']),mat(146));
 for(let i=0;i<80;i++){const x=R()*S,y=R()*S,r=rr(2,5),p=smooth(ngon(6,r,R(),r*rr(.6,.9)).map(q=>[x+q[0],y+q[1]]));fill(L,p,rgb(pick(TONE.rock),.9),mat(165,20));ink(L,p,.8,'#1a1418a0')}
 for(let i=0;i<28;i++)crack(L,R()*S,R()*S,rr(8,20));
});

/* ring of cut blocks: pool rims, plinths, circular floors. r0 inner, r1 outer, n blocks */
function ringTiles(L,cx,cy,r0,r1,n,o={}){
 const tone=o.tone||TONE.floor,off=o.offset||0;
 for(let i=0;i<n;i++){const a=off+(i+.04)/n*TAU,b=off+(i+.96)/n*TAU,j=()=>rr(-1.2,1.2),arc=(r,s,e)=>Array.from({length:5},(_,k)=>{const t=lerp(s,e,k/4);return[cx+Math.cos(t)*r+j(),cy+Math.sin(t)*r+j()]});
  const pts=[...arc(r1-1,a,b),...arc(r0+1,b,a)],xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys);
  stone(L,poly(pts),x,y,Math.max(...xs)-x,Math.max(...ys)-y,pick(tone),{top:o.top||145,ink:2.2,hatch:o.hatch??3,shine:o.shine})}
}

/* [golden at r=322] engraved ritual circle */
function ritualCircle(L,cx,cy,r=322){
 const k=r/322;[322,312,262,172,164].forEach((q,i)=>engrave(L,circle(cx,cy,q*k),i%2?1.6:3.2));
 for(let i=0;i<48;i++){const t=i/48*TAU,l=(i%4?298:276)*k;engrave(L,line([cx+Math.cos(t)*l,cy+Math.sin(t)*l],[cx+Math.cos(t)*312*k,cy+Math.sin(t)*312*k]),i%4?1.6:2.8)}
 for(const o of[0,TAU/8])engrave(L,line(...Array.from({length:5},(_,i)=>{const t=o+i*TAU/4;return[cx+Math.cos(t)*262*k,cy+Math.sin(t)*262*k]})),2);
}

/* [golden] steps climbing away into darkness. x,y = top-left of the nearest step. Rotate with at(). */
function stairs(L,x,y,w=116,n=5,base=[104,94,96]){
 for(let i=0;i<n;i++){const Y=y-i*24;stone(L,slab(x,Y,w,23),x,Y,w,23,base.map(v=>v*(1-i*.17)),{top:130-i*18})}
 const top=y-n*24+28,g=L.a.createLinearGradient(0,y+8,0,top);g.addColorStop(0,'#05030800');g.addColorStop(1,'#050308f5');L.a.fillStyle=g;L.a.fillRect(x-4,top,w+8,y+12-top);
}

/* spiral stair descending into a round shaft */
function spiralStair(L,cx,cy,r,n=18,base=[112,116,120]){
 fill(L,circle(cx,cy,r),'#050408',mat(10));
 for(let i=n;i--;){const a=i/n*TAU*.94-TAU/4,b=a+TAU/n*.92,k=1-i/n,pts=[[cx+Math.cos(a)*r*.2,cy+Math.sin(a)*r*.2],[cx+Math.cos(a)*r*.97,cy+Math.sin(a)*r*.97],[cx+Math.cos((a+b)/2)*r*.98,cy+Math.sin((a+b)/2)*r*.98],[cx+Math.cos(b)*r*.97,cy+Math.sin(b)*r*.97],[cx+Math.cos(b)*r*.2,cy+Math.sin(b)*r*.2]],xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys);
  stone(L,poly(pts),x,y,Math.max(...xs)-x,Math.max(...ys)-y,base.map(v=>v*(.12+.88*k)),{top:40+95*k,ink:2.4,hatch:2})}
 stone(L,circle(cx,cy,r*.22),cx-r*.22,cy-r*.22,r*.44,r*.44,base,{top:150});
 L.a.save();L.a.clip(circle(cx,cy,r));L.a.shadowColor='#000';L.a.shadowBlur=30*Q;ink(L,circle(cx,cy,r+6),12,'#050307');L.a.restore();
}

/* dark drop with shaded lip: chasms, shafts, sunken pits */
function pit(L,path,o={}){
 fill(L,path,o.color||'#060409',mat(o.depth??8));clipTo(L,path,()=>{L.a.shadowColor=o.rim||'#6a5a66';L.a.shadowBlur=26*Q;L.a.shadowOffsetY=0;ink(L,path,4,'#1a141c')});ink(L,path,4,INK,mat(60));
}

/* [golden] block walls along axis-aligned runs. Each run is a list of points walked with the room on the RIGHT hand. */
function walls(L,runs,o={}){
 const T=o.thick||42,bands=[],tone=o.tone||TONE.wall;if(o.occlude!==false)for(const run of runs)occludeRun(run,false);
 for(const run of runs)for(let i=0;i<run.length-1;i++){
  let[x,y]=run[i],[X,Y]=run[i+1],dx=Math.sign(X-x),dy=Math.sign(Y-y),len=Math.abs(X-x)+Math.abs(Y-y);
  const last=run[run.length-1],shut=run.length>3&&last[0]===run[0][0]&&last[1]===run[0][1];   // a run that comes back to its start needs that corner, too
  if(i<run.length-2||shut){const n=run[i+2]||run[1],c=dx*Math.sign(n[1]-Y)-dy*Math.sign(n[0]-X);len+=c>0?T:-T}
  bands.push([x,y,dx,dy,len]);
 }
 const rect=(b,o,t,s=0,l=b[4])=>{const[x,y,dx,dy]=b,ax=x+dx*s+dy*o,ay=y+dy*s-dx*o,bx=x+dx*(s+l)+dy*(o+t),by=y+dy*(s+l)-dx*(o+t);return[Math.min(ax,bx),Math.min(ay,by),Math.abs(ax-bx),Math.abs(ay-by)]};
 const sh=new Path2D();const rects=bands.map(b=>rect(b,0,T));for(const r of rects)sh.rect(...r);wallShade(L,sh,ptsBox(runs.flat(),T+8),rects);
 for(const b of bands)for(const[o,t]of[[1,15],[17,24]]){let s=0;while(s<b[4]-1){let l=o>1?rr(26,44):rr(18,30);if(b[4]-s-l<14)l=b[4]-s;const q=rect(b,o,t,s+.8,l-1.6);(L.reuse?wallBlock(L,q,tone,o>1,!!b[2]):stone(L,slab(...q,1.1,4),...q,pick(tone).map(v=>v*(o>1?.82:1.08)),{top:o>1?225:205,ink:2,hatch:2,shine:26}));s+=l}}
}
/* one wall block from the reusable set: the nearest of four lengths, stretched to fit. q = [x,y,w,h]; hor = the wall runs left to right */
function wallBlock(L,q,tone,inner,hor){const[x,y,w,h]=q,l=hor?w:h,c=[18,26,36,48].reduce((a,b)=>Math.abs(b-l)<Math.abs(a-l)?b:a),i=R()*4|0,k=l/c;
 if(inView(viewOf(L),x,y,w,h,8))drawVariant(L,variant('block',{hor,t:Math.round(hor?h:w),l:c,tone,inner},i),x+w/2,y+h/2,0,hor?k:1,hor?1:k,null)}
reusable('block',{n:4,box:o=>o.hor?[o.l+10,o.t+10]:[o.t+10,o.l+10],make:(L,o)=>{const[w,h]=o.hor?[o.l,o.t]:[o.t,o.l],q=[-w/2,-h/2,w,h];stone(L,slab(...q,1.1,4),...q,pick(o.tone).map(v=>v*(o.inner?.82:1.08)),{top:o.inner?225:205,ink:2,hatch:2,shine:26})}});
/* deep painted shadow where floor meets wall */
/* [x,y,w,h] around points, widened by pad */
const ptsBox=(p,pad=0)=>{const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),x=Math.min(...xs)-pad,y=Math.min(...ys)-pad;return[x,y,Math.max(...xs)+pad-x,Math.max(...ys)+pad-y]};
/* b: [x,y,w,h] around the walls, which keeps the reused version cheap */
function wallShade(L,sh,b,rects){
 if(STAMPS.rec&&rects){const m=stampAt(L,0,0);if(m[0]===1&&m[3]===1&&!m[1]&&!m[2])STAMPS.rec.push({wall:rects.map(([x,y,w,h])=>[x+m[4],y+m[5],w,h])})}
 if(L.reuse){const o=new Path2D();o.addPath(sh,new DOMMatrix().translate(0,5));for(const[bl,al]of[[58,.75],[26,.8],[9,.8]])softFill(L.a,o,`rgba(8,4,12,${al})`,bl/2,b&&[b[0],b[1],b[2],b[3]+5]);fill(L,sh,'#0a060c')}   // the same soft shadows, blurred at low resolution
 else  for(const[bl,al]of[[58,.75],[26,.8],[9,.8]]){L.a.save();L.a.shadowColor=`rgba(8,4,12,${al})`;L.a.shadowBlur=bl*Q;L.a.shadowOffsetY=5*Q;fill(L,sh,'#0a060c');L.a.restore()}
 ink(L,sh,9,INK,mat(60));fill(L,sh,INK,mat(150));
}

/* loose block of wall stones, 42 deep: along x from 0 to len, the wall above y=0 (y -42 to 0), as walls() lays them. For secret doors that pivot or slide */
function wallSlab(L,len,o={}){const tone=o.tone||TONE.wall;for(const[v,t]of[[1,15],[17,24]]){let u=0;while(u<len-1){let l=v>1?rr(26,44):rr(18,30);if(len-u-l<14)l=len-u;const q=[u+.8,-v-t,l-1.6,t];stone(L,slab(...q,1.1,4),...q,pick(tone).map(c=>c*(v>1?.82:1.08)),{top:v>1?225:205,ink:2,hatch:2,shine:26});u+=l}}}

/* block walls along ANY polyline: diagonals, octagons, curves sampled into points.
   Walk with the room on the RIGHT. closed joins last to first. quoins sets a corner stone at each bend.
   style 'stone' (default) or 'timber' */
function wallPath(L,pts,o={}){
 const n=pts.length,segs=[],T=42,tone=o.tone||(o.style==='timber'?TONE.darkwood:TONE.wall);if(o.occlude!==false)occludeRun(pts,o.closed);
 for(let i=0;i<(o.closed?n:n-1);i++){const a=pts[i],b=pts[(i+1)%n],d=Math.atan2(b[1]-a[1],b[0]-a[0]);segs.push({a,b,d,l:Math.hypot(b[0]-a[0],b[1]-a[1])})}
 const turn=(p,q)=>{let t=q.d-p.d;while(t>Math.PI)t-=TAU;while(t<-Math.PI)t+=TAU;return t};
 segs.forEach((s,i)=>{const p=segs[i-1]||(o.closed&&segs[segs.length-1]),q=segs[i+1]||(o.closed&&segs[0]);s.e0=p?T*Math.tan(turn(p,s)/2):0;s.e1=q?T*Math.tan(turn(s,q)/2):0});
 const sh=new Path2D();for(const s of segs){const c=Math.cos(s.d),n=Math.sin(s.d),P=(u,v)=>[s.a[0]+c*u+n*v,s.a[1]+n*u-c*v];sh.addPath(poly([P(0,0),P(s.l,0),P(s.l+s.e1,T),P(-s.e0,T)]))}
 wallShade(L,sh,ptsBox(pts,T*3));
 for(const s of segs)at(L,s.a[0],s.a[1],()=>{
  if(o.style==='timber'){for(const[v,t]of[[2,18],[21,20]])wood(L,slab(0,-v-t,s.l,t,.8,2),0,-v-t,s.l,t,pick(tone),{top:v>2?220:200,ink:2.4});return}
  for(const[v,t]of[[1,15],[17,24]]){const k=(v+t/2)/T,x0=-Math.max(s.e0,-99)*k,x1=s.l+s.e1*k;let u=x0;while(u<x1-1){let l=v>1?rr(26,44):rr(18,30);if(x1-u-l<14)l=x1-u;const q=[u+.8,-v-t,l-1.6,t];(L.reuse?wallBlock(L,q,tone,v>1,true):stone(L,slab(...q,1.1,4),...q,pick(tone).map(c=>c*(v>1?.82:1.08)),{top:v>1?225:205,ink:2,hatch:2,shine:26}));u+=l}}
 },s.d);
 if(o.quoins||o.style==='timber')segs.forEach((s,i)=>{const p=segs[i-1]||(o.closed&&segs[segs.length-1]);if(!p||Math.abs(turn(p,s))<.2)return;const m=p.d+turn(p,s)/2;at(L,s.a[0]+Math.sin(m)*T*.52,s.a[1]-Math.cos(m)*T*.52,()=>{const q=[-25,-25,50,50];dropShadow(L,slab(...q),8);if(o.style==='timber'){wood(L,circle(0,0,23),-23,-23,46,46,[168,122,76],{top:238,ink:3});for(const r of[16,10,5])ink(L,smooth(ngon(9,r,R()).map(p=>[p[0]+rr(-1,1),p[1]+rr(-1,1)])),1.1,'#3a221466')}else stone(L,slab(...q,1.6,7),...q,pick(tone),{top:240,ink:2.8,hatch:4})},m)});
}

/* sunken rail that a puzzle piece slides along. [golden at default values] stops = x offsets of the sockets */
function slideTrack(L,cx,y,o={}){
 const hw=o.half||232,stops=o.stops||[-180,0,180],g=box(cx-hw,y-30,hw*2,60,30);
 L.a.save();L.a.shadowColor='#000a';L.a.shadowBlur=18*Q;fill(L,g,'#1c1520',mat(70));L.a.restore();
 L.a.save();L.a.clip(g);L.m.save();L.m.clip(g);
 for(let x=cx-hw;x<cx+hw;x+=29)stone(L,slab(x+1,y-29,27,58,1,3),x+1,y-29,27,58,[74,65,76],{top:104,ink:1.8});
 L.a.shadowColor='#000';L.a.shadowBlur=20*Q;L.a.shadowOffsetY=6*Q;ink(L,g,12,'#0a060c');L.a.restore();L.m.restore();
 fill(L,box(cx-hw+10,y-3,hw*2-20,6,3),'#0a070c',mat(40));
 bronze(L,g,6);
 for(const s of stops){const x=cx+s;fill(L,circle(x,y,47),'#2a212e',mat(96));for(let i=0;i<8;i++){const t=i/8*TAU+.39;ink(L,line([x+Math.cos(t)*28,y+Math.sin(t)*28],[x+Math.cos(t)*45,y+Math.sin(t)*45]),1.8,'#100b13',mat(60))}ink(L,circle(x,y,27),2,'#100b13',mat(60));fill(L,circle(x,y,9),'#0d090f',mat(40));bronze(L,circle(x,y,47),4.5)}
}

/* Painted hipped shingle rooftop for non-enterable town & outskirts buildings (framed with roads between them). */
function buildingRoof(L,x,y,w,h,o={}){
 const tone=o.tone||[88,96,118],ridge=o.ridge||'#5e6474',p=box(x,y,w,h,8);
 dropShadow(L,p,20);
 stone(L,p,x,y,w,h,tone,{top:226,ink:3.4,hatch:4,shine:36});
 clipTo(L,p,()=>{
  const step=18;
  if(w>=h){
   for(let ry=y+step;ry<y+h;ry+=step)ink(L,line([x,ry],[x+w,ry]),1.5,'rgba(20,22,32,.44)',mat(220));
  }else{
   for(let rx=x+step;rx<x+w;rx+=step)ink(L,line([rx,y],[rx,y+h]),1.5,'rgba(20,22,32,.44)',mat(220));
  }
 });
 const inset=Math.min(w,h)*.28;
 if(w>=h){
  const r1=[x+inset,y+h/2],r2=[x+w-inset,y+h/2];
  ink(L,line([x,y],r1,[x,y+h]),3.2,INK,mat(234));
  ink(L,line([x+w,y],r2,[x+w,y+h]),3.2,INK,mat(234));
  ink(L,line(r1,r2),6,ridge,mat(240,26));
  ink(L,line(r1,r2),2.4,INK,mat(240));
 }else{
  const t1=[x+w/2,y+inset],t2=[x+w/2,y+h-inset];
  ink(L,line([x,y],t1,[x+w,y]),3.2,INK,mat(234));
  ink(L,line([x,y+h],t2,[x+w,y+h]),3.2,INK,mat(234));
  ink(L,line(t1,t2),6,ridge,mat(240,26));
  ink(L,line(t1,t2),2.4,INK,mat(240));
 }
 if(o.chimney!==false){
  const cx=x+(o.cx??.72)*w-18,cy=y+(o.cy??.32)*h-18,ch=box(cx,cy,36,36,4);
  dropShadow(L,ch,8);
  stone(L,ch,cx,cy,36,36,[126,118,122],{top:244,ink:2.6,hatch:2});
  fill(L,box(cx+8,cy+8,20,20,2),'#18141c',mat(190));
 }
}

/* Hinged wooden door leaf sprite (hinge at -len/2, brass handle at +len/2-9) for physically rotating doors */
function hingeDoorLeaf(len=58,thick=14,tone=TONE.wood[0],seedNo=71){
 return spriteLayer(len+12,thick+12,L=>{
  const b=box(-len/2,-thick/2,len,thick,2);dropShadow(L,b,6);
  wood(L,b,-len/2,-thick/2,len,thick,tone,{top:214,ink:2,knots:0});
  iron(L,line([-len/2+2,0],[-len/2+18,0]),3.2,228);
  fill(L,circle(-len/2+3,0,3.2),rgb(TONE.iron,1.1),mat(236,220));
  fill(L,circle(len/2-9,0,3.4),'#e2b866',mat(242,220));ink(L,circle(len/2-9,0,3.4),1.1);
 },seedNo);
}
/* Draw a physical hinged double door rotating around real hinge pins (hx1,hy1) and (hx2,hy2) */
function swingDoubleDoor(sprite,hx1,hy1,hx2,hy2,halfLen,open,closedRot,swingSign,glow=0){
 const a1=closedRot+swingSign*open*1.48,a2=closedRot+Math.PI-swingSign*open*1.48;
 put(sprite,hx1+Math.cos(a1)*halfLen,hy1+Math.sin(a1)*halfLen,{rot:a1,glow});
 put(sprite,hx2+Math.cos(a2)*halfLen,hy2+Math.sin(a2)*halfLen,{rot:a2,glow});
}
/* Architectural stone staircase sprite with balustrades, depth shading, and engraved UP / DN indicator */
function carvedStaircase(w=76,h=104,dir='up',seedNo=61){
 return spriteLayer(w+28,h+28,L=>{
  const b=slab(-w/2,-h/2,w,h,1,4);dropShadow(L,b,12);
  stone(L,b,-w/2,-h/2,w,h,[118,110,116],{top:196,ink:2.6});
  const steps=7,up=dir==='up',stepH=(h-24)/steps;
  for(let i=0;i<steps;i++){
   const t=i/(steps-1),y=-h/2+12+i*stepH,shade=up?(1.22-t*.44):(1.16-t*.56),inset=up?6:6+t*4;
   const q=box(-w/2+inset,y,w-inset*2,stepH-1.5,1.5);
   fill(L,q,rgb([132,124,128],shade),mat(Math.round(125+shade*85),24));ink(L,q,1.4);
  }
  for(const sx of[-1,1]){const q=[sx*(w/2-5)-3,-h/2+2,6,h-4];stone(L,box(...q,2),...q,[152,144,140],{top:234,ink:1.6})}
  const g=L.a.createLinearGradient(0,-h/2+8,0,h/2-8);
  g.addColorStop(0,up?'#fff4dc28':'#fff4dc18');g.addColorStop(1,up?'#08050d55':'#040208c8');
  L.a.fillStyle=g;L.a.fill(box(-w/2+7,-h/2+10,w-14,h-20,2));
  const tipY=up?-h/2+22:h/2-22,baseY=up?-h/2+38:h/2-38;
  const chev=poly([[0,tipY],[13,baseY],[6,baseY],[0,up?tipY+9:tipY-9],[-6,baseY],[-13,baseY]]);
  fill(L,chev,up?'#f0ca78':'#96c2e8',mat(242,210,60));ink(L,chev,1.6,'#1a120a');
  const txtY=up?h/2-24:-h/2+24,label=up?'UP':'DN';
  for(const c of[L.a,L.m]){c.save();c.font='bold 14px Georgia,"Times New Roman",serif';c.textAlign='center';c.textBaseline='middle'}
  L.a.lineWidth=3.2;L.a.strokeStyle='#120c0a';L.a.strokeText(label,0,txtY);
  L.a.fillStyle=up?'#f5dca0':'#b8dcf8';L.a.fillText(label,0,txtY);
  L.m.fillStyle=mat(244,190,50);L.m.fillText(label,0,txtY);
  L.a.restore();L.m.restore();
 },seedNo);
}
/* ---------- PRISONS AND CASTLES ---------- */
/* a row of iron bars from a to b on a worn stone sill, tipped a little towards the eye so that they read as bars. You can see through it: it blocks no sight */
const IRONB=[92,94,108];
function ironBars(L,x0,x1,h){const n=Math.max(1,Math.round((x1-x0)/9.5));fill(L,box(x0-4,-h,x1-x0+8,h*2),'#15111a',mat(120));
 for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n;Inked.rod(L,line([x,-h+1],[x,h-1]),3.4,[128,132,148],222,{shine:190})}
 for(const y of[-h,h])Inked.rod(L,line([x0-3,y],[x1+3,y]),4,IRONB,228,{shine:170})}
function barRow(L,a,b){const l=Math.hypot(b[0]-a[0],b[1]-a[1]);at(L,...a,()=>{
 const sill=box(0,-10,l,20,2);dropShadow(L,sill,8);stone(L,sill,0,-10,l,20,[92,86,94],{top:150,ink:2,hatch:2});
 ironBars(L,7,l-7,12);for(const x of[0,l])Inked.body(L,box(x-6,-14,12,28,2),[74,76,90],234,{d:1.6,ink:2,drop:3,shine:170});
},Math.atan2(b[1]-a[1],b[0]-a[0]))}
/* the gate in it: 64 long, hinge at its left end */
function barGate(L){dropShadow(L,box(-32,-11,64,22,2),7);ironBars(L,-26,26,11);
 for(const x of[-30,30])Inked.rod(L,line([x,-12],[x,12]),5,[78,80,94],232,{shine:170});
 Inked.body(L,box(10,-8,17,16,2),[164,120,60],240,{d:1.6,ink:2,drop:0,shine:170});ink(L,line([18.5,-3],[18.5,4]),2.6,'#20141a')}
/* the rail a sliding gate runs on: x,y = the middle of the shut gate, way = 1 opens to the right, -1 to the left. The gate slides by 72*way */
function gateRail(L,x,y,way=1){const a=x-38*way,b=x+108*way;Inked.rod(L,line([a,y],[b,y]),5,[70,72,86],226,{shine:150});for(const e of[a,b])Inked.body(L,box(e-5,y-6,10,12,2),[74,76,90],232,{d:1.4,ink:2,drop:2,shine:150})}
/* the stone frame of a double door in a horizontal wall */
function grandFrame(L,x,y){stone(L,box(x-60,y-21,120,42),x-60,y-21,120,42,[136,128,122],{top:146,ink:2.2,hatch:4});
 for(const s of[-1,1]){const q=[x+s*72-13,y-29,26,58];dropShadow(L,slab(...q),9);stone(L,slab(...q,1,4),...q,[182,172,160],{top:238,ink:2.6,hatch:3});Inked.body(L,circle(x+s*72,y,7),[196,150,72],244,{d:1.6,ink:1.8,shine:190})}}
const CASTLE_STONE=[[150,144,142],[138,132,132],[162,156,152]],CASTLE_WALK=[[104,98,98],[96,90,92],[112,106,104]];
/* The top of a castle wall seen from above: a walk of slabs, battlements on the outer side, a low kerb on the inner one.
   Straight from a to b with the OUTSIDE on your left. w = whole width. Casts a long shadow: paint the ground first, the wall after it, towers last */
function castleWall(L,a,b,o={}){
 const l=Math.hypot(b[0]-a[0],b[1]-a[1]),w=o.w||110,h=w/2,tone=o.tone||CASTLE_STONE,walk=o.walk||CASTLE_WALK;
 at(L,...a,()=>{
  const all=box(0,-h,l,w);dropShadow(L,all,26);fill(L,all,'#15111a',mat(150));
  const inner=w-46,rows=Math.max(1,Math.round(inner/46)),rh=inner/rows;
  for(let r=0;r<rows;r++)for(let u=0;u<l-2;){const left=l-u,q=left<110?left:rr(60,92),y=-h+32+r*rh;stone(L,slab(u+1,y+1,q-2,rh-2),u+1,y+1,q-2,rh-2,pick(walk),{top:206,ink:2,hatch:2,shine:44});u+=q}
  for(let u=0;u<l-2;){const left=l-u,q=left<60?left:rr(34,48);stone(L,slab(u+1,h-14,q-2,14),u+1,h-14,q-2,14,pick(tone),{top:226,ink:2.2,hatch:1});u+=q}
  battlement(L,l,-h,tone);
 },Math.atan2(b[1]-a[1],b[0]-a[0]));
}
/* one row of merlons along x from 0 to l; the outer edge lies at y */
function battlement(L,l,y,tone){
 for(let u=0;u<l-2;){const left=l-u,q=left<60?left:rr(36,48);stone(L,slab(u+1,y+2,q-2,26),u+1,y+2,q-2,26,pick(tone).map(v=>v*.5),{top:190,ink:2,hatch:1});u+=q}
 const n=Math.max(1,Math.round(l/74)),s=l/n;
 for(let i=0;i<n;i++){const x=s*(i+.5)-23,p=slab(x,y-4,46,34,1.4,4);dropShadow(L,p,9);stone(L,p,x,y-4,46,34,pick(tone),{top:246,ink:3,hatch:3,shine:50})}
}
/* a round tower standing over the wall: slabs in rings, merlons all round. r = outer radius */
function castleTower(L,x,y,r=105,o={}){
 const tone=o.tone||CASTLE_STONE,walk=o.walk||CASTLE_WALK,p=circle(x,y,r);dropShadow(L,p,34);fill(L,p,'#15111a',mat(170));
 const k=(r-30)/3;ringTiles(L,x,y,r-30-k,r-30,18,{tone:walk,top:218,hatch:2});ringTiles(L,x,y,r-30-k*2,r-30-k,12,{tone:walk,top:218,hatch:2,offset:.1});
 ringTiles(L,x,y,r-29,r-3,24,{tone:tone.map(c=>c.map(v=>v*.5)),top:200,hatch:1});
 stone(L,circle(x,y,r-31-k*2),x-k,y-k,k*2,k*2,walk[0],{top:218,ink:2.4,hatch:2});
 const n=Math.round(r*TAU/82);for(let i=0;i<n;i++)at(L,x,y,()=>{const q=slab(r-29,-22,34,44,1.4,4);dropShadow(L,q,9);stone(L,q,r-29,-22,34,44,pick(tone),{top:250,ink:3,hatch:3,shine:50})},(i+.5)/n*TAU);
}
/* a square block of the same stone beside a gap in the wall: the pier of an archway. x,y = middle */
function castlePier(L,x,y,w=130,h=44,o={}){const tone=o.tone||CASTLE_STONE,p=slab(x-w/2,y-h/2,w,h,1.4,5);dropShadow(L,p,22);stone(L,p,x-w/2,y-h/2,w,h,tone[0],{top:240,ink:3.2,hatch:4,shine:50});const q=[x-w/2+9,y-h/2+8,w-18,h-16];stone(L,slab(...q),...q,tone[2%tone.length],{top:250,ink:2,hatch:2})}

/* Walls of great dressed blocks, each as deep as the wall, clamped to the next with iron. All walls of a floor in ONE call: lists of points down the
   MIDDLE of the wall, on the grid, right angles only; a gap of 96 for a door. Where walls meet or turn stands a square pier. */
function greatWalls(L,runs,o={}){
 const T=42,H=T/2,tone=o.tone||GREAT_STONE,iron=o.clamp||[74,78,90],segs=[],ends=new Map(),key=p=>p.join();
 for(const r of runs){if(o.occlude!==false)occludeRun(r,false);
  for(let i=0;i<r.length-1;i++){const[a,b]=[r[i],r[i+1]];if(a[0]!==b[0]&&a[1]!==b[1])throw Error('greatWalls: right angles only, not '+a+' to '+b);segs.push(a[0]<b[0]||a[1]<b[1]?[a,b]:[b,a]);for(const p of[a,b])ends.set(key(p),(ends.get(key(p))||0)+1)}}
 const on=(p,[a,b])=>p[0]>=a[0]&&p[0]<=b[0]&&p[1]>=a[1]&&p[1]<=b[1],nodes=[...ends.keys()].map(k=>k.split(',').map(Number)).filter(p=>ends.get(key(p))>1||segs.some(s=>on(p,s)&&key(s[0])!==key(p)&&key(s[1])!==key(p)));
 const node=new Set(nodes.map(key)),sh=new Path2D(),rects=segs.map(([a,b])=>{const h=a[1]===b[1],e=p=>node.has(key(p))?H:0;return h?[a[0]-e(a),a[1]-H,b[0]-a[0]+e(a)+e(b),T]:[a[0]-H,a[1]-e(a),T,b[1]-a[1]+e(a)+e(b)]});
 for(const q of rects)sh.rect(...q);const all=rects.flatMap(([x,y,w,h])=>[[x,y],[x+w,y+h]]);wallShade(L,sh,ptsBox(all,T+8),rects);
 const block=(x,y,w,h,k=1,top=226)=>{const c=pick(tone).map(v=>v*k),p=slab(x,y,w,h,.6,5);stone(L,p,x,y,w,h,c.map(v=>v*.74),{top:top-20,ink:2.4,hatch:0,shine:40});
  const q=[x+5,y+5,w-10,h-10];Inked.body(L,slab(...q,.5,3),c,top,{d:1.8,ink:1.1,drop:0,shine:58,light:.26,shade:.26});for(let i=0;i<3;i++){const X=x+rr(9,Math.max(10,w-16)),Y=y+rr(9,Math.max(10,h-12));ink(L,line([X,Y],[X+rr(3,8),Y+rr(-1.5,1.5)]),.8,'#0d0a1450')}};
 const clamp=(x,y,rot)=>at(L,x,y,()=>{const p=poly([[-8,-4.4],[-3,-1.7],[3,-1.7],[8,-4.4],[8,4.4],[3,1.7],[-3,1.7],[-8,4.4]]);Inked.body(L,p,iron,240,{d:.8,ink:1.4,drop:0,shine:170})},rot);
 for(const[a,b]of segs){
  // blocks between the piers and the cuts other walls make
  const h=a[1]===b[1],i=h?0:1,cuts=[a,...nodes.filter(p=>on(p,[a,b])&&key(p)!==key(a)&&key(p)!==key(b)),b].sort((p,q)=>p[i]-q[i]);
  for(let c=0;c<cuts.length-1;c++){const s=cuts[c][i]+(node.has(key(cuts[c]))?H+2:0),e=cuts[c+1][i]-(node.has(key(cuts[c+1]))?H+2:0),len=e-s;if(len<6)continue;
   const n=Math.max(1,Math.round(len/74)),w=len/n;for(let k=0;k<n;k++)h?block(s+k*w+.6,a[1]-H+1,w-1.2,T-2):block(a[0]-H+1,s+k*w+.6,T-2,w-1.2);
   for(let k=1;k<n;k++)h?clamp(s+k*w,a[1],0):clamp(a[0],s+k*w,TAU/4)}
 }
 for(const[x,y]of nodes){const p=slab(x-25,y-25,50,50,.6,7);dropShadow(L,p,10);block(x-25,y-25,50,50,1.1,240);const r=poly([[x,y-9],[x+9,y],[x,y+9],[x-9,y]]);Inked.body(L,r,iron,246,{d:1,ink:1.4,drop:0,shine:160})}
}
const GREAT_STONE=[[118,120,130],[106,108,120],[130,130,138],[98,102,114]];
