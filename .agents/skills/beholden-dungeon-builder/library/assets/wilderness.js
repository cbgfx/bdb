/* ---- Wilderness and natural objects -------------------------------------------------------------
   Complements the canonical tree (oak, pine), bush, fern, flowers, stump, log and rock with more tree
   species, dead wood, roots, outcrops, nests, remains and a full orb web. Trees carry painted light
   from the upper left, so they are not turned; their cast shadows are separate. */

/* the crown of a tree that has its own limbs or strands (leafCrown in countryside.js) */
function cbCanopy(L,r,c,o={}){leafCrown(L,r,c,{leaf:o.leaf||5+r*.09})}
function cbTreeShadow(L,r,k=1){const p=smooth(ngon(14,r*.92*k,R()*TAU).map(([x,y])=>[x*rr(.9,1.05),y*rr(.9,1.05)]));if(L.s)return castShadow(L,p,14,'#0a0c10a0');L.a.save();L.a.filter=`blur(${14*Q}px)`;L.a.translate(r*.45,r*.18);fill(L,p,'#0a0c10a0');L.a.restore()}

registerScenicProp('birch',{cat:'wilderness',name:'Birch tree',desc:'A full, light crown: sprays of small leaves in three heights, with white, black-scarred limbs glinting through the gaps.',
 params:{r:{def:80,range:[50,120],desc:'crown radius in units'},season:{def:'summer',values:['summer','autumn'],desc:'leaf colour'}},
 n:4,box:230,shade:[36,14],sizeBy:['r',80,90],foot:[160,160],gallery:[{season:'autumn'}],
 place:'Edges of woods, riverbanks, northern forests, in groups of three to five. The trunk blocks; the crown is overhead. Three squares.',
 make:(L,o)=>{const r=o.r||80,c=o.season==='autumn'?[232,176,58]:[140,176,84],bark=[232,228,216];cbTreeShadow(L,r,.9);
   const n=7,s=R()*TAU,edge=Array.from({length:n},()=>rr(.86,1.04)),reach=a=>{const u=((a-s)/TAU%1+1)%1*n,i=u|0,f=u-i;return r*lerp(edge[i],edge[(i+1)%n],f)*(1-.13*Math.sin(f*Math.PI))};
   // a full crown of small leaves in three heights; the limbs run between the lowest and the middle one
   const spray=(x,y,l,k,top,m)=>{const u=Math.atan2(y,x)+rr(-.4,.4);for(let j=0;j<m;j++){const a=u+(j-(m-1)/2)*.72+rr(-.2,.2);inkLeaf(L,x,y,a,l*rr(.85,1.15),c,k*(1+.14*Math.cos(Math.atan2(y,x)+2.4)*Math.hypot(x,y)/r)*rr(.92,1.08),top,{ink:1.5,wide:.34})}};
   const ring=(q,step,l,k,top,m,keep=1)=>{const d=r*q,w=Math.max(4,Math.round(TAU*d/step)),e=R()*TAU;for(let i=0;i<w;i++){if(R()>keep)continue;const a=e+i/w*TAU+rr(-.09,.09),z=q*reach(a)*rr(.95,1.05);spray(Math.cos(a)*z,Math.sin(a)*z,l,k,top,m)}};
   fill(L,smooth(Array.from({length:28},(_,i)=>{const a=i/28*TAU,z=reach(a)*.8;return[Math.cos(a)*z,Math.sin(a)*z]})),rgb(c,.3),mat(140,8));
   const l=r*.15;for(const q of[.84,.68,.5,.3])ring(q,r*.2,l,.56,168,5);
   for(let i=0;i<n;i++){const a=s+(i+.5)/n*TAU+rr(-.2,.2),b=a+rr(-.3,.3),e=r*rr(.58,.7),m=[Math.cos(a)*e*.5,Math.sin(a)*e*.5],t=[Math.cos(b)*e,Math.sin(b)*e];ScenicBrush.limb(L,[0,0],m,r*.085,r*.05,bark,184);ScenicBrush.limb(L,m,t,r*.05,r*.02,bark,188);for(const u of[.35,.62,.86]){const x=m[0]*u,y=m[1]*u,g=a+TAU/4;ink(L,line([x-Math.cos(g)*r*.03,y-Math.sin(g)*r*.03],[x+Math.cos(g)*r*.012,y+Math.sin(g)*r*.012]),1.6,'#2a2420')}}
   for(const q of[.78,.6])ring(q,r*.23,l,.8,196,5,.86);ring(.42,r*.25,l,.92,210,5,.8);ring(.26,r*.27,l*.96,1.04,222,5,.9);spray(rr(-3,3),rr(-3,3),l,1.12,232,7);ring(.62,r*.42,l*.9,1.14,226,3,.7)}});

registerScenicProp('willow',{cat:'wilderness',name:'Weeping willow',desc:'A broad, soft crown whose outer strands fall in a hanging curtain, darker and finer at the hem.',
 params:{r:{def:100,range:[70,140],desc:'crown radius in units'}},n:4,box:270,shade:[40,16],sizeBy:['r',100,110],foot:[200,200],
 place:'Beside ponds, streams and graves. The curtain hides what is beneath from above; tokens may stand under it. Four squares.',
 make:(L,o)=>{const r=o.r||100,c=[136,164,78];cbTreeShadow(L,r);
  // slim strands fall from several boughs: long ones outward over the rim, short ones back towards the trunk
  fill(L,smooth(Array.from({length:18},(_,i)=>{const a=i/18*TAU,k=r*.78*rr(.92,1.04);return[Math.cos(a)*k,Math.sin(a)*k]})),rgb(c,.3),mat(140,10));
  const strand=(x,y,a,len,wd,k,top)=>{const b=rr(-.3,.3),ex=x+Math.cos(a+b)*len,ey=y+Math.sin(a+b)*len,mx=x+Math.cos(a)*len*.55,my=y+Math.sin(a)*len*.55,nx=-Math.sin(a),ny=Math.cos(a),p=new Path2D(),m=new Path2D();
   p.moveTo(x,y);p.quadraticCurveTo(mx+nx*wd*1.7,my+ny*wd*1.7,ex,ey);p.quadraticCurveTo(mx-nx*wd*1.7,my-ny*wd*1.7,x,y);p.closePath();m.moveTo(x,y);m.quadraticCurveTo(mx,my,ex,ey);
   const lit=k*(1+.18*Math.cos(a+2.4))*rr(.88,1.12);ink(L,p,2.6,'#10180bf0',mat(top-30));
   // narrow leaves stand off the lower half of the strand
   for(let u=.5;u<1;u+=5.5/len){const q=1-u,px=q*q*x+2*q*u*mx+u*u*ex,py=q*q*y+2*q*u*my+u*u*ey,s=R()<.5?-1:1;inkLeaf(L,px,py,a+b*u*1.6+s*rr(.35,.7),rr(5,7.5),c,lit*rr(.95,1.15),top-4,{ink:1})}
   fill(L,p,rgb(c,lit),mat(top,16));ink(L,m,.9,rgb(c,lit*.55))};
  const bough=(x,y,s,k,top,mid)=>{const out=Math.atan2(y,x),d=Math.hypot(x,y),N=26;for(const[q,m]of[[1,0],[.62,1]]){const o=R()*TAU;for(let i=0;i<N*(m?.7:1);i++){const a=o+i/(N*(m?.7:1))*TAU+rr(-.1,.1),g=mid?1:.72+.42*Math.cos(a-out);strand(x,y,a,s*q*g*rr(.82,1.1),r*.034,k*(m?1.2:.92),top+m*14)}}};
  const turn=R()*TAU;for(let i=0;i<6;i++){const a=turn+i/6*TAU+rr(-.15,.15),d=r*rr(.44,.54);bough(Math.cos(a)*d,Math.sin(a)*d,r*.5,rr(.76,.9),178)}
  bough(r*rr(-.05,.05),r*rr(-.05,.05),r*.56,1.04,214,true)}});

registerScenicProp('deadTree',{cat:'wilderness',name:'Dead tree',desc:'A bare tree seen from above: six gnarled limbs with side branches and sprays of twigs, round a broken, hollow trunk.',
 params:{r:{def:90,range:[50,140],desc:'reach in units'}},n:4,box:240,shade:[24,12],sizeBy:['r',90,100],foot:[170,170],
 place:'Haunted woods, blasted heaths, graveyards, swamps. The trunk blocks; the limbs do not. Three squares.',
 make:(L,o)=>{const r=o.r||90,c=[142,124,108],segs=[],snapped=[];
   // limbs bend as they go, throw side branches from both sides and end in sprays of twigs
   const grow=(p,a,len,w,d)=>{const n=d<2?5:3,turn=rr(-.16,.16);let q=p,side=R()<.5?-1:1;for(let k=0;k<n;k++){a+=turn+rr(-.2,.2);const u=k/n,w0=w*(1-u*.62),w1=w*(1-(k+1)/n*.62),e=[q[0]+Math.cos(a)*len/n,q[1]+Math.sin(a)*len/n];segs.push([q,e,w0,w1]);q=e;
     if(d<3&&k>0&&k<n-1&&(d<1||R()<.62)){grow(q,a+side*rr(.6,1.05),len*rr(.42,.62)*(1-u*.25),w1*.66,d+1);side=-side}}
    if(d===1&&R()<.12)return snapped.push([q,a,w*.4]);if(d<3)for(const s of[-1,1])if(d<1||R()<.75)grow(q,a+s*rr(.2,.55),len*rr(.36,.56),w*.36,d+2)};
   const n=6,s=R()*TAU;for(let i=0;i<n;i++)grow([0,0],s+i/n*TAU+rr(-.24,.24),r*rr(.6,.8),r*rr(.09,.145),0);
   // keep the reach inside r
   let far=1;for(const[,b]of segs)far=Math.max(far,Math.hypot(...b));const z=Math.min(1,r*1.02/far);for(const g of segs){g[0]=g[0].map(v=>v*z);g[1]=g[1].map(v=>v*z)}
   segs.sort((p,q)=>p[2]-q[2]);const sh=new Path2D();for(const[a,b,w]of segs)if(w>1.6)sh.addPath(line(a,b));for(const[w,f]of[[3,x=>x<4],[7,x=>x>=4]]){const q=new Path2D();for(const[a,b,v]of segs)if(f(v)){const t=Math.atan2(b[1]-a[1],b[0]-a[0]),x=-Math.sin(t)*w/2,y=Math.cos(t)*w/2;q.addPath(poly([[a[0]+x,a[1]+y],[b[0]+x,b[1]+y],[b[0]-x,b[1]-y],[a[0]-x,a[1]-y]]))}ScenicBrush.softShadow(L,q,6,'#000a')}
   ScenicBrush.limbs(L,segs.map(([a,b,w0,w1])=>[a,b,Math.max(1.1,w0),Math.max(.9,w1)]),c,175);
   for(const[p,a,w]of snapped)at(L,p[0]*z,p[1]*z,()=>{const q=poly([[-3,-w],[w*.8,-w*.7],[w*.2,-w*.1],[w*1.5,w*.3],[-1,w]]);fill(L,q,'#d8bc94',mat(200,12));ink(L,q,1.2)},a);
   // the bole, broken off and hollow
   const t=ScenicBrush.blobPath(0,0,r*.135,13,.13);dropShadow(L,t,7);fill(L,t,rgb(c,1.02),mat(236,16));clipTo(L,t,()=>{for(let i=0;i<17;i++){const a=i/17*TAU+rr(-.2,.2);ink(L,line([Math.cos(a)*r*.09,Math.sin(a)*r*.09],[Math.cos(a+.05)*r*.18,Math.sin(a+.05)*r*.18]),1.1,'#2a1c16b0')}});ink(L,t,1.9);
   const x=-r*.01,f=ScenicBrush.blobPath(x,x,r*.092,12,.2);fill(L,f,'#b89a76',mat(246,14));ink(L,f,1.4);const h=smooth([[x-r*.05,x+r*.01],[x-r*.01,x-r*.045],[x+r*.05,x-r*.03],[x+r*.03,x+r*.02],[x+r*.045,x+r*.05],[x-r*.02,x+r*.045]]);fill(L,h,'#1c1010',mat(120));ink(L,h,1.2);for(let i=0;i<3;i++){const a=rr(0,TAU);ink(L,line([x+Math.cos(a)*r*.05,x+Math.sin(a)*r*.05],[x+Math.cos(a)*r*.1,x+Math.sin(a)*r*.1]),1.1,'#3a2418')}}});
registerScenicProp('fallenBranch',{cat:'wilderness',name:'Fallen branch',desc:'A broken bough with forking twigs and a few clinging leaves.',
 params:{season:{def:'summer',values:['summer','autumn','bare'],desc:'leaves left on it'}},n:6,box:[200,150],turn:TAU,mirror:true,foot:[140,70],
 place:'Woodland floors and paths, under trees after a storm, against ruins. Difficult terrain if piled; one fallen branch is scenery. Two squares long.',
 make:(L,o)=>{const c=[110,84,62],leaf=o.season==='autumn'?[196,120,52]:[96,134,64],segs=[];let p=[-70,rr(-6,6)],a=rr(-.15,.15);
  for(let i=0;i<5;i++){const e=[p[0]+Math.cos(a)*30,p[1]+Math.sin(a)*30];segs.push([p,e,9-i*1.4,8-i*1.5]);
   if(i&&R()<.8){const b=a+pick([-1,1])*rr(.5,1),f=[p[0]+Math.cos(b)*rr(18,32),p[1]+Math.sin(b)*rr(18,32)];segs.push([p,f,3,1.2])}p=e;a+=rr(-.35,.35)}
  for(const[s,e,w]of segs)ScenicBrush.softShadow(L,line(s,e),w,'#0008');
  for(const[s,e,w0,w1]of segs)ScenicBrush.limb(L,s,e,w0,Math.max(1,w1),c,180);
  fill(L,smooth(ngon(8,4.6,0).map(([x,y])=>[x-70,y+segs[0][0][1]])),'#d8c098',mat(200));
  if(o.season!=='bare')for(const[s,e,w]of segs)if(w<6)for(let k=0;k<3;k++){const x=e[0]+rr(-6,6),y=e[1]+rr(-6,6),q=new Path2D();q.ellipse(x,y,5,2.6,R()*TAU,0,TAU);fill(L,q,rgb(leaf,rr(.8,1.2)),mat(190,40));ink(L,q,1,'#0a140a')}}});

registerScenicProp('roots',{cat:'wilderness',name:'Surface roots',desc:'Gnarled roots breaking out of a wall or bank and fanning across the floor before diving back into the earth.',
 n:4,box:[300,250],turn:TAU,mirror:true,foot:[240,190],
 place:'The flat (left) edge against a cave wall, a tomb wall or the base of a great tree. Difficult terrain. About 4 x 3 squares.',
 make:(L,o)=>{const c=[98,76,58],segs=[],holes=[];
  const grow=(p,a,len,w,d)=>{let q=p;for(let k=0;k<3;k++){a+=rr(-.3,.3)-q[1]/260;a=Math.max(-1.1,Math.min(1.1,a));const e=[q[0]+Math.cos(a)*len/3,q[1]+Math.sin(a)*len/3];segs.push([q,e,w*(1-k*.2),w*(1-(k+1)*.2)]);q=e}
   if(d<2&&R()<.85)grow(q,a+pick([-1,1])*rr(.3,.7),len*rr(.5,.7),w*.62,d+1);if(d<2&&R()<.5)grow(q,a+rr(-.2,.2),len*rr(.45,.6),w*.6,d+1);else holes.push(q)};
  for(let i=0;i<5;i++)grow([-96,rr(-46,46)],rr(-.7,.7),rr(95,125),rr(15,21),0);   // three levels of branching: about 210 units of reach in all
  ScenicBrush.softShadow(L,ScenicBrush.blobPath(-92,0,20,8,.3,60),20,'#0007');
  for(const[x,y]of holes){const h=ScenicBrush.blobPath(x,y,6,8,.3);fill(L,h,'#1a120c',mat(110));ink(L,ScenicBrush.blobPath(x,y,9,8,.3),1.4,'#5a4430',mat(160))}
  segs.sort((p,q)=>p[2]-q[2]);for(const[a,b,w]of segs)ScenicBrush.softShadow(L,line(a,b),w*.5+3,'#000a');
  ScenicBrush.limbs(L,segs.map(([a,b,w0,w1])=>[a,b,Math.max(1.4,w0),Math.max(1,w1)]),c,180);
  for(let i=0;i<12;i++){const[a]=pick(segs);fill(L,ScenicBrush.blobPath(a[0]+rr(-3,3),a[1]+rr(-3,3),rr(2.5,5),8,.3),rgb([86,118,58],rr(.8,1.2)),mat(205,20))}}});

registerScenicProp('rockOutcrop',{cat:'wilderness',name:'Rock outcrop',desc:'A shelf of layered rock breaking the ground: stepped strata, cracked faces, lichen and loose scree at the foot.',
 params:{tone:{def:'grey',values:['grey','sand','dark'],desc:'rock colour'}},n:4,box:[240,200],shade:[12,16],foot:[200,160],
 place:'Hillsides, moors, cave floors, river banks. Blocks movement; climbing it gives high ground. 3 x 3 squares.',
 make:(L,o)=>{const tones={grey:[[136,130,128],[126,122,124],[146,138,132]],sand:TONE.sand,dark:ScenicBrush.tones.dark}[o.tone||'grey'];
  for(let i=0;i<40;i++){const a=R()*TAU,d=rr(70,100),x=Math.cos(a)*d,y=Math.sin(a)*d*.75+10,r=rr(2,5);fill(L,poly(ngon(5,r,R()*TAU).map(([u,v])=>[x+u,y+v])),rgb(pick(tones),.8),mat(150))}
  let ox=0,oy=0;for(let k=0;k<4;k++){const s=1-k*.21;ox+=rr(-14,10);oy+=rr(-14,4);const nn=9+(R()*4|0),p=poly(Array.from({length:nn},(_,i)=>{const a=i/nn*TAU+rr(-.15,.15);return[Math.cos(a)*90*s*rr(.78,1.08)+ox,Math.sin(a)*68*s*rr(.78,1.08)+oy]}));
   if(!k)dropShadow(L,p,18);stone(L,p,-90*s+ox,-68*s+oy,180*s,136*s,pick(tones),{top:150+k*28,ink:k?1.8:2.6,hatch:4,shine:24});
   for(let j=0;j<2;j++)crack(L,rr(-50,50)*s,rr(-30,30)*s,rr(14,30))}
  for(let i=0;i<9;i++){const x=rr(-60,40),y=rr(-50,30);fill(L,ScenicBrush.blobPath(x,y,rr(3,7),8,.3),pick(['#b8b07a90','#9aa86c90','#d8c8a080']),mat(190))}}});

registerScenicProp('animalNest',{cat:'wilderness',name:'Animal nest',desc:'A woven bowl of twigs and grass lined with down; it may hold eggs.',
 params:{eggs:{def:3,values:[0,3],desc:'eggs in it'},size:{def:'large',values:['small','large'],desc:'small: a songbird; large: a giant bird or beast'}},n:4,box:150,turn:TAU,foot:[110,110],
 gallery:[{eggs:0,size:'small'}],
 place:'Treetops, cliff ledges, ruin tops, cave alcoves. The large nest is two squares; the small one sits in a hand.',
 make:(L,o)=>{const r=(o.size??'large')==='small'?16:46;
  dropShadow(L,circle(0,0,r*1.05),r*.4);const ring=circle(0,0,r);fill(L,ring,'#5a442c',mat(196,20));
  clipTo(L,ring,()=>{for(let i=0;i<r*7;i++){const a=R()*TAU,d=rr(.55,1)*r,u=a+Math.PI/2+rr(-.4,.4),l=rr(.3,.6)*r,x=Math.cos(a)*d,y=Math.sin(a)*d;
   ink(L,line([x-Math.cos(u)*l/2,y-Math.sin(u)*l/2],[x+Math.cos(u)*l/2,y+Math.sin(u)*l/2]),rr(.8,2.2)*r/40+.4,pick(['#8a6a44','#6a4e30','#a88a5a','#3a2a1a']),mat(200+(R()*30|0),20))}});
  const cup=circle(0,0,r*.58);fill(L,cup,'#3a2a1c',mat(150));
  clipTo(L,cup,()=>{for(let i=0;i<r*.9;i++)fill(L,circle(rr(-r,r)*.55,rr(-r,r)*.55,rr(.8,2.4)*r/40+.5),'#e8e0d0a0',mat(160))});
  ink(L,cup,1.4,'#1a120c');ink(L,ring,2);
  const eggs=o.eggs??3;if(eggs)for(let i=0;i<eggs;i++){const a=i/eggs*TAU+.4,x=Math.cos(a)*r*.24,y=Math.sin(a)*r*.24,q=new Path2D();q.ellipse(x,y,r*.22,r*.16,a,0,TAU);dropShadow(L,q,6);
   ScenicBrush.dome(L,q,x,y,r*.17,[214,206,178],{top:200,shine:60,hi:1.18,lo:.7});clipTo(L,q,()=>{for(let k=0;k<5;k++)fill(L,circle(x+rr(-5,5)*r/46,y+rr(-4,4)*r/46,r*.02+.5),'#6a5030')});ink(L,q,1.3)}}});

registerScenicProp('carcass',{cat:'wilderness',name:'Animal remains',desc:'The picked skeleton of a large animal: skull, spine and arched ribs, with scattered leg bones.',
 params:{kind:{def:'deer',values:['deer','beast'],desc:'deer: antlered; beast: horned and heavier'}},n:4,box:[220,150],turn:TAU,mirror:true,foot:[180,110],
 place:'Wilderness trails, lairs, wastes, outside caves: signs of a predator. Does not block. Three squares long.',
 make:(L,o)=>{const bone='#ddd0b0',beast=o.kind==='beast',len=beast?150:130;
  const B=(p,w=2.6)=>{ink(L,p,w+1.8,INK,mat(150));ink(L,p,w,bone,mat(196,40))};
  ScenicBrush.softShadow(L,box(-len/2,-26,len,52,20),14,'#0008');
  const spine=[];for(let i=0;i<14;i++){const x=-len/2+20+i*(len-30)/13,y=Math.sin(i*.5)*4;spine.push([x,y])}
  for(let i=3;i<10;i++){const[x,y]=spine[i],l=26-Math.abs(i-6)*2.4;for(const s of[-1,1])B(line([x,y],[x+6,y+s*l*.6],[x+2,y+s*l]),2.2)}
  B(line(...spine),3.4);for(const[x,y]of spine)fill(L,circle(x,y,2.6),bone,mat(210,40));
  for(let i=0;i<4;i++){const x=rr(-len/2,len/2),y=pick([-1,1])*rr(30,44),a=rr(-.6,.6);B(line([x-14*Math.cos(a),y-14*Math.sin(a)],[x+14*Math.cos(a),y+14*Math.sin(a)]),2.8)}
  at(L,len/2+4,spine.at(-1)[1],()=>{const sk=smooth([[-12,-10],[0,-12],[16,-7],[28,-3],[28,3],[16,7],[0,12],[-12,10]]);fill(L,sk,bone,mat(222,50));ink(L,sk,2);
   for(const s of[-1,1])fill(L,circle(6,s*6,3),'#1a1014',mat(90));fill(L,box(22,-2,5,4,1),'#1a1014');
   if(beast){for(const s of[-1,1]){const h=line([-6,s*9],[-16,s*20],[-8,s*30]);ink(L,h,6,INK,mat(160));ink(L,h,4,'#c8b890',mat(220,60))}}
   else for(const s of[-1,1]){const an=line([-8,s*8],[-22,s*20],[-36,s*22]);B(an,2.2);B(line([-22,s*20],[-26,s*32]),1.8);B(line([-30,s*21],[-40,s*14]),1.8)}},rr(-.3,.3));
  for(let i=0;i<18;i++)fill(L,circle(rr(-len/2,len/2),rr(-30,30),rr(.6,1.4)),'#e8dcc080')}});

registerScenicProp('orbWeb',{cat:'wilderness',name:'Orb web',desc:'A great spider web of radial threads and a spiral catch line, faint and silvery, with a few wrapped husks.',
 source:'Promoted from a campaign spiderweb painter',
 params:{r:{def:70,range:[30,140],desc:'radius in units'},husks:{def:1,values:[0,1],desc:'wrapped prey in the web'}},n:4,box:200,turn:TAU,sizeBy:['r',70,80],foot:[140,140],
 place:'Across corridors, corners, between trees, over lair entrances. Use with a spider encounter, or as a warning. The canonical cobweb suits a corner.',
 make:(L,o)=>{const r=o.r||70,k=11+(R()*4|0),ang=Array.from({length:k},(_,i)=>i/k*TAU+rr(-.12,.12)),len=ang.map(()=>r*rr(.78,1.05));
  ang.forEach((a,i)=>{const e=[Math.cos(a)*len[i],Math.sin(a)*len[i]];ink(L,line([0,0],e),1.3,'#f2f0f8a0',mat(186,80));ink(L,line(e,[e[0]+Math.cos(a)*14,e[1]+Math.sin(a)*14]),.8,'#eceaf250',mat(184,60))});
  for(let s=.14;s<.98;s+=rr(.06,.1)){const pts=ang.map((a,i)=>{const q=len[i]*s;return[Math.cos(a)*q,Math.sin(a)*q]});const p=new Path2D();p.moveTo(...pts[0]);
   for(let i=1;i<=pts.length;i++){const a=pts[i-1],b=pts[i%pts.length];p.quadraticCurveTo((a[0]+b[0])/2*.94,(a[1]+b[1])/2*.94,...b)}ink(L,p,1,'#f2f0f88a',mat(182,70))}
  fill(L,circle(0,0,4),'#f0eef4a0',mat(190,80));
  if(o.husks??1)for(let i=0;i<2;i++){const a=R()*TAU,d=r*rr(.35,.7),x=Math.cos(a)*d,y=Math.sin(a)*d,q=new Path2D();q.ellipse(x,y,7,4.5,a,0,TAU);ScenicBrush.softShadow(L,q,6);fill(L,q,'#d8d4dc',mat(210,60));
   clipTo(L,q,()=>{for(let j=-6;j<7;j+=2.2)ink(L,line([x+j,y-6],[x+j+3,y+6]),.6,'#8a8494')});ink(L,q,1.2)}}});
