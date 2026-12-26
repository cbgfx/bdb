/* ============================================================================
   ELVES  (library/assets/elven.js)
   Living wood led into shape, gilded scrollwork, tiles laid like leaves. The curve carries everything: no square corners.
   Furniture faces the bottom of the artwork. 60 units = 5 ft.
   ========================================================================== */
const ELF={honey:[[188,134,82],[176,122,74],[200,148,94]],pale:[[208,204,190],[196,194,182],[218,214,202]],gilt:[222,172,92],root:[[186,140,98],[166,122,84],[202,158,114]],
 tile:{green:[[40,134,100],[34,118,92],[52,150,112],[44,126,108]],blue:[[54,110,154],[46,96,142],[70,128,168],[52,104,134]],autumn:[[196,112,54],[178,92,48],[212,138,66],[160,80,46]]},
 bloom:[[238,206,120],[118,130,214],[226,150,186],[244,238,222],[70,190,170]]};
/* one gilded line: scrollwork, inlay, rails */
function elfGilt(L,p,w=3,top=226){ink(L,p,w+2.4,INK,mat(top-46));ink(L,p,w,rgb(ELF.gilt,.84),mat(top,190));L.a.save();L.a.translate(-w*.2,-w*.24);ink(L,p,w*.34,'#fff0c0b0');L.a.restore()}
/* adds a curl to path p: from the point at angle a on radius r inward, turn = 1 or -1 */
function elfCurl(p,x,y,r,a,turn,rounds=1.35){for(let i=1;i<=22;i++){const k=i/22,q=r*(1-k*.8),t=a+turn*k*rounds*TAU;p.lineTo(x+Math.cos(t)*q,y+Math.sin(t)*q)}}
/* a panel of scrollwork, mirrored about its middle, rising from the lower edge. x,y = middle */
function elfScroll(x,y,w,h){const p=new Path2D(),r=Math.min(w,h);
 for(const s of[-1,1]){const cx=x+s*w*.27,cy=y-h*.2,R=r*.17;p.moveTo(x,y+h*.48);p.bezierCurveTo(x+s*w*.06,y+h*.1,x+s*w*.44,y+h*.12,cx+s*R,cy);elfCurl(p,cx,cy,R,s>0?0:Math.PI,-s);
  const bx=x+s*w*.3,by=y+h*.3,B=r*.12;p.moveTo(x+s*w*.09,y+h*.12);p.quadraticCurveTo(x+s*w*.12,y+h*.34,bx-s*B,by);elfCurl(p,bx,by,B,s>0?Math.PI:0,s,1.1);
  p.moveTo(x,y-h*.08);p.quadraticCurveTo(x+s*w*.13,y-h*.24,x,y-h*.46)}
 return p}
/* leaf tiles in overlapping rows over an area; the points hang towards +y */
function elfTiles(L,path,x,y,w,h,color='green',k=1){const cs=ELF.tile[color]||ELF.tile.green,W=17,H=13;fill(L,path,rgb(cs[1],.45*k),mat(120,30));clipTo(L,path,()=>{
 for(let j=Math.ceil(h/H)+1;j>=-1;j--)for(let i=-1;i<=Math.ceil(w/W)+1;i++){const X=x+(i+(j%2?.5:0))*W,Y=y+j*H,q=new Path2D();q.moveTo(X-W*.52,Y-4);q.quadraticCurveTo(X-W*.5,Y+9,X,Y+18);q.quadraticCurveTo(X+W*.5,Y+9,X+W*.52,Y-4);q.closePath();
  fill(L,q,rgb(pick(cs),rr(.86,1.1)*k),mat(150+(j&1)*4,90));ink(L,q,1.3,'#0b2a22d0',mat(120,20));ink(L,line([X-W*.3,Y+1],[X-W*.22,Y+7]),1.2,'#ffffff30')}})}
/* points of a run with its corners rounded by radius r */
function elfRound(pts,r=54,closed=false){const n=pts.length,o=[];for(let i=0;i<n;i++){const p=pts[i],a=pts[(i-1+n)%n],b=pts[(i+1)%n];if(!closed&&(i===0||i===n-1)){o.push(p);continue}
 const la=Math.hypot(a[0]-p[0],a[1]-p[1]),lb=Math.hypot(b[0]-p[0],b[1]-p[1]),q=Math.min(r,la/2,lb/2),A=[p[0]+(a[0]-p[0])/la*q,p[1]+(a[1]-p[1])/la*q],B=[p[0]+(b[0]-p[0])/lb*q,p[1]+(b[1]-p[1])/lb*q];
 for(let k=0;k<=8;k++){const t=k/8,u=1-t,m=.1;o.push([u*u*A[0]+2*u*t*(p[0]*(1+m)-(A[0]+B[0])/2*m)+t*t*B[0],u*u*A[1]+2*u*t*(p[1]*(1+m)-(A[1]+B[1])/2*m)+t*t*B[1]])}}
 if(closed)o.push(o[0]);return o}
/* All elven walls of a floor in ONE call. runs: lists of points down the MIDDLE of the wall, 42 thick, any angle, corners rounded; a run whose last
   point is its first is a ring; a gap of 96 for a door. tone: 'honey' (carved wood) or 'pale' (stone) */
function elvenWalls(L,runs,o={}){const c=ELF[o.tone]||ELF.honey,wood0=o.tone!=='pale';
 const all=runs.map(r=>{const ring=r.length>2&&r[0].join()===r[r.length-1].join();return elfRound(ring?r.slice(0,-1):r,o.radius??54,ring)});
 if(o.occlude!==false)for(const r of all)occludeRun(r,false);
 both(L,x=>{x.save();x.lineCap='butt'});
 L.a.save();L.a.shadowColor='#000c';L.a.shadowBlur=22*Q;L.a.shadowOffsetX=3*Q;L.a.shadowOffsetY=8*Q;for(const r of all)ink(L,line(...r),42,'#0a060c');L.a.restore();
 for(const r of all){const P=line(...r);ink(L,P,42,INK,mat(150));ink(L,P,37,rgb(c[1],.72),mat(204,30));ink(L,P,29,rgb(c[0]),mat(224,46))}
 for(const r of all){const S=along(r,3),at2=(d,k=0)=>line(...S.map(([x,y,a],i)=>{const v=typeof d==='function'?d(i*3):d;return[x-Math.sin(a)*v,y+Math.cos(a)*v]}));
  for(let i=0;i<9;i++){const d=rr(-13,13),f=rr(0,9),q=S.filter((_,j)=>Math.sin(j*.05+f*7)>-.2);let run=[];for(let j=0;j<S.length;j++){if(Math.sin(j*.045+f*7)>-.25){const[x,y,a]=S[j];run.push([x-Math.sin(a)*d,y+Math.cos(a)*d])}else{if(run.length>3)ink(L,line(...run),rr(.7,1.3),i%3?(wood0?'#3a1c0c58':'#5a584a48'):'#fff0cc40');run=[]}}if(run.length>3)ink(L,line(...run),1,'#3a1c0c48')}
  // carved band: a stem that winds from side to side with a leaf in every bend
  const wave=t=>Math.sin(t/60*TAU)*5.4,stem=at2(wave);ink(L,stem,4,'#2a140a90',mat(196));L.a.save();L.a.translate(.9,1.2);ink(L,stem,1.6,'#fff0cc50');L.a.restore();ink(L,stem,2,rgb(ELF.gilt,.94),mat(232,170));
  for(let i=5;i<S.length-3;i+=10){const[x,y,a]=S[i],v=wave(i*3),s=v>0?-1:1;at(L,x-Math.sin(a)*v,y+Math.cos(a)*v,()=>{const l=new Path2D();l.moveTo(0,0);l.quadraticCurveTo(3,s*7,11,s*6.4);l.quadraticCurveTo(8,s*.6,0,0);fill(L,l,rgb(ELF.gilt,.98),mat(236,170));ink(L,l,1,'#2a140ac0')},a)}
  for(const d of[-15.6,15.6]){ink(L,at2(d),4.2,INK,mat(190));ink(L,at2(d),2.4,rgb(ELF.gilt,.86),mat(238,190));ink(L,at2(d-.6),.7,'#fff0c0a0')}
 }
 both(L,x=>x.restore());
}
/* Living roots, braided of three strands, along a list of points. w: width of the braid. leaves: how thickly small leaves sprout (0 none) */
function livingRoots(L,pts,o={}){const w=o.w||34,S=along(chaikin(pts,3),4),n=S.length,taper=o.taper??.35,turn=o.turn||w*3.4,t=w*.42,col=[0,1,2].map(i=>ELF.root[i%3].map(v=>v*(o.k||1)));
 const soft=line(...S);L.s?castShadow(L,soft,w*.3,'#000a'):(L.a.save(),L.a.filter=`blur(${w*.22*Q}px)`,L.a.translate(3,w*.24),ink(L,soft,w,'#0009'),L.a.restore());
 const pos=(i,s)=>{const[x,y,a]=S[i],f=i*4/turn*TAU+s*TAU/3,k=1-taper*Math.pow(i/n,1.6),d=Math.sin(f)*w*.31*k;return{x:x-Math.sin(a)*d,y:y+Math.cos(a)*d,z:Math.cos(f),r:t*k}};
 for(let i=0;i<n-1;i+=3){const e=Math.min(n-1,i+4),mid=Math.min(n-1,i+2);
  for(const s of[0,1,2].sort((a,b)=>pos(mid,a).z-pos(mid,b).z)){const q=[];for(let j=i;j<=e;j++){const u=pos(j,s);q.push([u.x,u.y])}const m=pos(mid,s),P=line(...q),k=.8+.2*m.z;
   both(L,c=>{c.save();c.lineCap='butt'});ink(L,P,m.r+3,INK,mat(150+m.z*20));both(L,c=>c.restore());ink(L,P,m.r,rgb(col[s],k),mat(196+m.z*26,24));
   L.a.save();L.a.translate(-m.r*.16,-m.r*.2);ink(L,P,m.r*.26,`rgba(255,236,196,${.2+.18*m.z})`);L.a.restore();ink(L,line(...q.map(([x,y])=>[x+m.r*.24,y+m.r*.26])),m.r*.14,'#3a1c0c55')}}
 const lv=o.leaves??.5;for(let i=4;i<n-2;i+=5)if(R()<lv){const[x,y,a]=S[i],s=pick([-1,1]);at(L,x-Math.sin(a)*s*w*.42,y+Math.cos(a)*s*w*.42,()=>{for(const b of[-.5,.4])Inked.leaf(L,rr(9,14),[70,142,70].map(v=>v*rr(.85,1.2)),.34,222),both(L,c=>c.rotate(b))},a+s*rr(.6,1.5))}}

registerScenicProp('scrollGrille',{cat:'elven',name:'Scrollwork floor',desc:'An openwork floor of gilded scrolls in a carved frame; whatever lies below shows through it.',
 params:{w:{def:240,min:120,max:720,desc:'width'},h:{def:120,min:60,max:240,desc:'depth'}},n:1,box:[270,150],shade:[4,9],foot:[240,120],gallery:[{w:360,h:180}],
 place:'Over a painted drop: treetops, water, a chasm. Paint the view first, then the grille. It can be walked on. Panels are about 60 wide.',
 make:(L,o)=>{const w=o.w||240,h=o.h||120,n=Math.max(1,Math.round(w/(h*.72))),u=w/n;for(let i=0;i<n;i++)elfGilt(L,elfScroll(-w/2+(i+.5)*u,0,u*.94,h*.9),Math.min(4.4,h*.032),216);
  for(let i=1;i<n;i++)elfGilt(L,line([-w/2+i*u,-h/2],[-w/2+i*u,h/2]),4,222);const f=box(-w/2,-h/2,w,h,6);ink(L,f,11,INK,mat(170));ink(L,f,8,rgb(ELF.honey[0],.95),mat(218,40));ink(L,f,1.8,rgb(ELF.gilt),mat(232,190))}});

registerScenicProp('scrollRail',{cat:'elven',name:'Gilded scroll railing',desc:'A slim rail of honey-coloured wood on gilded scrolls, seen from above.',
 params:{l:{def:180,min:60,max:480,desc:'length'}},n:1,box:[500,44],shade:[6,12],foot:[180,16],gallery:[{l:240}],
 place:'Along the edge of a terrace, a stair or a drop. Its line runs along x. Low: it does not block sight.',
 make:(L,o)=>{const l=o.l||180,n=Math.max(1,Math.round(l/60)),u=l/n;dropShadow(L,box(-l/2,-4,l,8,4),6);for(let i=0;i<n;i++)for(const s of[-1,1]){const p=new Path2D(),x=-l/2+(i+.5)*u;for(const k of[-1,1]){p.moveTo(x,s*3);p.quadraticCurveTo(x+k*u*.18,s*14,x+k*u*.3+k*5,s*9);elfCurl(p,x+k*u*.3,s*9,5,k>0?0:Math.PI,k*s,1)}elfGilt(L,p,2.2,206)}
  Inked.rod(L,line([-l/2,0],[l/2,0]),8,ELF.honey[0],234,{shine:60});for(let i=0;i<=n;i++){const x=-l/2+i*u;Inked.body(L,circle(x,0,6.6),ELF.honey[2],244,{d:1,ink:1.5,drop:0,shine:60});Inked.body(L,circle(x,0,3),ELF.gilt,250,{d:.6,ink:1,drop:0,shine:200})}}});

registerScenicProp('leafRunner',{cat:'elven',name:'Leaf-tiled way',desc:'A raised way of glazed tiles laid like leaves, in gilded panels between carved kerbs.',
 params:{w:{def:120,min:60,max:240,desc:'width'},h:{def:360,min:120,max:960,desc:'length'},color:{def:'green',values:Object.keys(ELF.tile),desc:'glaze'}},n:1,box:[160,400],shade:[5,10],foot:[120,360],gallery:[{color:'blue',h:240},{color:'autumn',h:240}],
 place:'The approach to a throne, a shrine or a gate; it runs along y. Paint it after the floor. Can be walked on.',
 make:(L,o)=>{const w=o.w||120,h=o.h||360,x=-w/2,y=-h/2,p=box(x,y,w,h,4),n=Math.max(1,Math.round(h/w)),u=h/n;dropShadow(L,p,12);Inked.body(L,p,ELF.honey[1],150,{d:2,ink:2.2,drop:0});
  for(let v=y;v<y+h;v+=30)for(const s of[-1,1])ink(L,line([s*(w/2),v],[s*(w/2-11),v]),1.2,'#2a140a90');
  for(let i=0;i<n;i++){const q=box(x+13,y+i*u+7,w-26,u-14,8);elfTiles(L,q,x+13,y+i*u+7,w-26,u-14,o.color||'green');elfGilt(L,elfScroll(0,y+(i+.5)*u,(w-30)*.94,(u-18)*.92),Math.min(3,w*.022),188);elfGilt(L,q,3.2,196)}}});

registerScenicProp('leafDais',{cat:'elven',name:'Round leaf-tiled platform',desc:'A round platform of glazed leaf tiles in rings, with gilded scrolls between them and low carved steps all round.',
 params:{r:{def:180,min:90,max:300,desc:'radius, steps included'},color:{def:'green',values:Object.keys(ELF.tile),desc:'glaze'}},n:1,box:[400,400],shade:[9,16],foot:[360,360],gallery:[{r:120,color:'autumn'}],
 place:'Under a throne, a tree, a pool or an altar: the round end of a long approach. Steps are 15 units each. Can be walked on.',
 make:(L,o)=>{const r=o.r||180,cs=ELF.tile[o.color||'green'];for(const[k,c,t]of[[0,.72,126],[1,.9,146],[2,1.05,164]]){const q=circle(0,0,r-k*14);dropShadow(L,q,12);Inked.body(L,q,ELF.honey[0].map(v=>v*c),t,{d:2,ink:2.2,drop:0});const n=Math.round(r/5);for(let i=0;i<n;i++){const a=i/n*TAU+k*.07;ink(L,line([Math.cos(a)*(r-k*14-2),Math.sin(a)*(r-k*14-2)],[Math.cos(a)*(r-k*14-12),Math.sin(a)*(r-k*14-12)]),1.1,'#2a140a80')}}
  const R0=r-44;fill(L,circle(0,0,R0),rgb(cs[1],.45),mat(150,30));clipTo(L,circle(0,0,R0),()=>{for(let q=R0+10;q>14;q-=13){const n=Math.max(7,Math.round(q*TAU/18)),f=R()*TAU;for(let i=0;i<n;i++)at(L,0,0,()=>{const W=q*TAU/n,p=new Path2D();p.moveTo(q,-W*.54);p.quadraticCurveTo(q-11,-W*.5,q-20,0);p.quadraticCurveTo(q-11,W*.5,q,W*.54);p.closePath();fill(L,p,rgb(pick(cs),rr(.86,1.1)),mat(176,90));ink(L,p,1.3,'#0b2a22d0',mat(150,20))},f+i/n*TAU)}});
  const m=r<130?6:8;for(let i=0;i<m;i++)at(L,0,0,()=>elfGilt(L,elfScroll(0,-R0*.68,R0*.5,R0*.5),2.6,206),i/m*TAU);
  elfGilt(L,circle(0,0,R0),4.6,216);elfGilt(L,circle(0,0,R0*.4),3,208);for(let i=0;i<8;i++)at(L,0,0,()=>Inked.leaf(L,R0*.32,ELF.gilt,.24,214),i/8*TAU);Inked.body(L,circle(0,0,R0*.09),ELF.gilt,224,{d:1,ink:1.4,drop:0,shine:200})}});

registerScenicProp('rootThrone',{cat:'elven',name:'Throne of living roots',desc:'A seat grown, not built: braided roots rise out of the floor, close into a wreath behind it and bend into its arms.',
 params:{color:{def:'green',values:Object.keys(CLOTH),desc:'cushion'}},n:2,box:[270,250],shade:[12,20],foot:[210,170],gallery:[{color:'white'}],
 place:'On a leafDais, near its far edge. The sitter looks towards the bottom of the artwork. Blocks movement; 3 by 3 squares, the seat in the middle.',
 make:(L,o)=>{const c=CLOTH[o.color||'green'];
  for(const s of[-1,1]){livingRoots(L,[[s*22,-46],[s*66,-34],[s*92,6],[s*110,44]],{w:20,taper:.75,leaves:.5,k:.86});livingRoots(L,[[s*34,-58],[s*84,-62],[s*112,-34]],{w:17,taper:.8,leaves:.5,k:.8})}
  for(const s of[-1,1])livingRoots(L,[[s*-14,-88],[s*30,-86],[s*66,-62],[s*88,-14],[s*80,28],[s*92,58]],{w:35,taper:.62,leaves:.35});
  livingRoots(L,[[-46,-30],[-34,-62],[0,-74],[34,-62],[46,-30]],{w:24,taper:0,leaves:.2,k:1.08});
  const seat=smooth([[-32,-34],[0,-40],[32,-34],[36,0],[30,30],[0,36],[-30,30],[-36,0]]);dropShadow(L,seat,12);Inked.body(L,seat,ELF.honey[2],206,{d:2.4,ink:2.2,drop:0});ink(L,smooth([[-27,-29],[0,-34],[27,-29],[31,0],[26,25],[0,31],[-26,25],[-31,0]]),2,rgb(ELF.gilt),mat(222,190));
  const pad=smooth([[-21,-20],[0,-24],[21,-20],[24,2],[19,20],[0,24],[-19,20],[-24,2]]);Inked.body(L,pad,c,222,{d:3,ink:1.7,drop:5,shine:16});ink(L,elfScroll(0,1,36,36),1.3,rgb(ELF.gilt,.95),mat(226,120));
  for(const s of[-1,1])livingRoots(L,[[s*42,-34],[s*47,-6],[s*42,24],[s*50,38]],{w:15,taper:.2,leaves:0,k:1.1});
  const cr=smooth([[-30,-38],[-20,-50],[0,-62],[20,-50],[30,-38],[12,-41],[0,-44],[-12,-41]]);Inked.body(L,cr,ELF.honey[2],242,{d:2,ink:1.8,drop:7});for(let i=-2;i<=2;i++)at(L,0,-42,()=>Inked.leaf(L,i?15:19,ELF.gilt,.3,248),-TAU/4+i*.5)}});

registerScenicProp('elvenStatue',{cat:'elven',name:'Elven statue',desc:'A slender figure on a round plinth: an archer drawing a long bow, or a lady holding a bowl of flowers.',
 params:{figure:{def:'archer',values:['archer','lady'],desc:'which figure'},stone:{def:'gilded',values:['gilded','marble'],desc:'the figure; the plinth is pale stone'}},n:2,box:[130,130],shade:[12,20],foot:[88,88],gallery:[{figure:'lady',stone:'marble'}],
 place:'In evenly spaced rows along an approach, turned to face it (rot). The figure looks to the bottom of the artwork. Blocks movement; 1.5 squares.',
 make:(L,o)=>{const c=o.stone==='marble'?[216,210,198]:[224,190,124],pl=ELF.pale[1],S=(p,k,top,q)=>Inked.body(L,p,c.map(v=>Math.min(255,v*k)),top,{d:1.8,ink:1.8,drop:5,shine:70,...q});
  dropShadow(L,circle(0,0,44),16);Inked.body(L,circle(0,0,44),pl.map(v=>v*.74),170,{d:2.6,ink:2.6,drop:0});Inked.body(L,circle(0,0,36.5),pl.map(v=>v*.92),188,{d:1.8,ink:1.8,drop:4});for(let i=0;i<20;i++){const a=i/20*TAU;ink(L,line([Math.cos(a)*38,Math.sin(a)*38],[Math.cos(a)*42.5,Math.sin(a)*42.5]),1.4,'#3a363080')}ink(L,circle(0,0,31),1.4,rgb(ELF.gilt,.8),mat(196,160));ScenicBrush.tallShadow(L,0,0,15,48);
  S(smooth([[-17,-8],[-22,-24],[0,-31],[22,-24],[17,-8],[0,-2]]),.8,206,{drop:8});for(const x of[-11,-4,4,11])ink(L,line([x*.8,-10],[x*1.3,-25]),1.1,'#4a341c90');   // cloak
  S(smooth([[-20,-5],[-9,-11],[0,-12],[9,-11],[20,-5],[14,7],[0,11],[-14,7]]),1,224);
  if(o.figure==='lady'){for(const s of[-1,1])S(smooth([[s*18,-5],[s*21,4],[s*13,17],[s*4,20],[s*3,14],[s*11,5]]),1.06,232);S(circle(0,19,9),.96,238,{d:1.6});fill(L,circle(0,19,6.6),'#3a4a2c',mat(230));for(let i=0;i<7;i++){const a=i/7*TAU;fill(L,circle(Math.cos(a)*4,19+Math.sin(a)*4,2.2),rgb(pick(ELF.bloom)),mat(244));ink(L,circle(Math.cos(a)*4,19+Math.sin(a)*4,2.2),.7)}}
  else{const b=new Path2D();b.moveTo(-31,15);b.quadraticCurveTo(-23,27,-4,26);b.quadraticCurveTo(18,27,31,13);Inked.rod(L,b,3.2,c.map(v=>v*.86),238,{shine:120});ink(L,line([-31,15],[9,5],[31,13]),.9,'#5a4626');
   S(smooth([[-18,-5],[-21,5],[-10,20],[-3,26],[1,21],[-7,10],[-12,-2]]),1.05,234);S(smooth([[18,-6],[25,1],[20,9],[9,9],[7,3],[14,1]]),1.05,234);Inked.rod(L,line([9,4],[-3,31]),1.8,c.map(v=>v*.7),244,{k:.7});Inked.body(L,poly([[-3,36],[-6.4,28],[.2,29.6]]),c,246,{d:.5,ink:1,drop:0})}
  // long hair, face turned down, a circlet and the points of the ears
  for(const s of[-1,1])S(poly([[s*6,-4],[s*14,-9],[s*7,0]]),1.1,244,{d:.8,drop:2,ink:1.2});S(smooth([[-9,-4],[-7,-15],[0,-24],[7,-15],[9,-4],[6,3],[0,5],[-6,3]]),1.12,248,{d:1.6});for(const x of[-3.6,0,3.6])ink(L,line([x,-4],[x*.7,-18]),.9,'#5a402090');ink(L,line([-8,-2],[0,1.6],[8,-2]),1.8,rgb(ELF.gilt,.7),mat(252,200))}});

registerScenicProp('edgePlanter',{cat:'elven',name:'Edge planter',desc:'A long carved trough of living plants: ferns, trailing leaves and small flowers spilling over a gilded rim.',
 params:{l:{def:180,min:60,max:360,desc:'length'}},n:4,box:[380,80],shade:[5,10],foot:[180,34],gallery:[{l:120}],
 place:'Along a railing, a wall or both sides of a way, end to end. Its line runs along x. Low: it does not block sight.',
 make:(L,o)=>{const l=o.l||180,p=box(-l/2,-15,l,30,13);dropShadow(L,p,9);Inked.body(L,p,ELF.honey[1],186,{d:2,ink:2,drop:0});ink(L,box(-l/2+3.5,-11.5,l-7,23,10),1.8,rgb(ELF.gilt,.9),mat(200,190));fill(L,box(-l/2+6,-9,l-12,18,8),'#33241a',mat(170));
  const put=[];for(let x=-l/2+13;x<l/2-9;x+=rr(13,19))put.push([x,rr(-5,5),R()*4|0]);
  for(const[x,y,k]of put){const g=[[56,128,72],[44,142,118],[98,146,64],[60,112,84]][k];at(L,x,y,()=>{const n=k===3?9:7;for(let i=0;i<n;i++)at(L,0,0,()=>Inked.leaf(L,rr(11,k===3?22:17),g.map(v=>v*rr(.82,1.16)),k===3?.16:.36,206+i),i/n*TAU+rr(-.25,.25));for(let i=0;i<4;i++)at(L,0,0,()=>Inked.leaf(L,rr(6,9),g.map(v=>v*1.28),.36,226),R()*TAU)})}
  for(const[x,y,k]of put)if(R()<.62){const c=ELF.bloom[(k+(x|0)&7)%5];for(let j=0;j<3;j++){const X=x+rr(-8,8),Y=y+rr(-8,8),q=rr(2.6,3.8);for(let i=0;i<5;i++){const a=i/5*TAU;ink(L,circle(X+Math.cos(a)*q*.75,Y+Math.sin(a)*q*.75,q*.55),1.5,INK,mat(224))}for(let i=0;i<5;i++){const a=i/5*TAU;fill(L,circle(X+Math.cos(a)*q*.75,Y+Math.sin(a)*q*.75,q*.55),rgb(c),mat(236,20))}fill(L,circle(X,Y,q*.4),'#f6d060',mat(240))}}}});

registerScenicProp('elvenColumn',{cat:'elven',name:'Grown column',desc:'A slender column of two trunks wound round each other, with a gilded ring and leaves opening at its head.',
 params:{tone:{def:'honey',values:['honey','pale'],desc:'wood, or pale stone'}},n:2,box:[90,90],shade:[16,26],foot:[44,44],gallery:[{tone:'pale'}],place:'In pairs along a hall or a gallery, well apart. Blocks movement and a little sight; under one square.',
 make:(L,o)=>{const c=(ELF[o.tone]||ELF.honey);ScenicBrush.tallShadow(L,0,0,17,44);Inked.body(L,smooth(ngon(16,1,0).map(([u,v],i)=>[u*(i%2?21:27),v*(i%2?21:27)])),c[1].map(v=>v*.8),190,{d:2,ink:2.2,drop:9});for(let i=0;i<8;i++)at(L,0,0,()=>{both(L,x=>x.translate(9,0));Inked.leaf(L,17,o.tone==='pale'?[196,196,180]:[104,152,78],.34,216)},i/8*TAU+.2);
  Inked.body(L,circle(0,0,15.5),c[0],236,{d:2.2,ink:2,drop:6});elfGilt(L,circle(0,0,12.6),1.8,244);const s=new Path2D();for(const a of[0,Math.PI]){s.moveTo(Math.cos(a)*10,Math.sin(a)*10);elfCurl(s,0,0,10,a,1,.7)}ink(L,s,2,'#3a1c0cb0',mat(222))}});

registerScenicProp('stemLamp',{cat:'elven',name:'Stem lamp',desc:'A lamp like a lily: a bent silver stem with a clear drop of light hanging in its petals.',
 params:{},n:2,box:[80,90],shade:[8,16],foot:[26,26],glows:()=>[[0,-14,1,[1,.9,.66]]],gallery:[{}],place:'Beside a seat, a door or a path. Its light is a fixture. Under one square.',
 make:(L)=>{const v=[198,206,216];Inked.body(L,smooth(ngon(10,1,0).map(([x,y],i)=>[x*(i%2?8:12),18+y*(i%2?8:12)])),v.map(q=>q*.8),186,{d:1.2,ink:1.6,drop:6,shine:200});const p=new Path2D();p.moveTo(0,18);p.bezierCurveTo(16,10,14,-6,0,-14);Inked.rod(L,p,3.4,v,214,{shine:220});for(const[x,y,a]of[[9,8,.7],[12,-1,-.4]])at(L,x,y,()=>Inked.leaf(L,12,v,.3,218),a);
  const h=L.a.createRadialGradient(0,-14,4,0,-14,24);h.addColorStop(0,'rgba(255,232,170,.6)');h.addColorStop(1,'rgba(255,232,170,0)');fill(L,circle(0,-14,24),h);for(let i=0;i<6;i++)at(L,0,-14,()=>Inked.leaf(L,17,v,.36,230),i/6*TAU+.3);fill(L,circle(0,-14,7),'#fff2c8',mat(248,120,220));ink(L,circle(0,-14,7),1.3,'#8a6a30');Inked.spark(L,-2,-16,2)}});

registerScenicProp('elvenBench',{cat:'elven',name:'Curved bench',desc:'A bench bent from one plank, its ends rolled into scrolls, with a long cushion.',
 params:{color:{def:'green',values:Object.keys(CLOTH),desc:'cushion'}},n:2,box:[150,80],shade:[4,9],foot:[120,40],gallery:[{color:'blue'}],place:'Facing a view, a garden or the way through a hall. The sitters look to the bottom of the artwork. 2 squares.',
 make:(L,o)=>{const arc=(r0,r1,a)=>{const q=[];for(let i=0;i<=12;i++){const t=-TAU/4-a+2*a*i/12;q.push([Math.cos(t)*r1,Math.sin(t)*r1+118])}for(let i=12;i>=0;i--){const t=-TAU/4-a+2*a*i/12;q.push([Math.cos(t)*r0,Math.sin(t)*r0+118])}return poly(q)};
  const p=arc(100,134,.44);Inked.body(L,p,ELF.honey[0],186,{d:2,ink:2,drop:9});for(const r of[106,112,127])ink(L,arc(r,r+.1,.42),.9,'#3a1c0c60');Inked.body(L,arc(104,124,.37),CLOTH[o.color||'green'],204,{d:2,ink:1.5,drop:3,shine:12});for(const t of[-.24,0,.24])ink(L,line([Math.sin(t)*105,118-Math.cos(t)*105],[Math.sin(t)*123,118-Math.cos(t)*123]),1.1,'#0b2018a0');
  const b=new Path2D();b.arc(0,118,131,-TAU/4-.45,-TAU/4+.45);Inked.rod(L,b,6,ELF.honey[2],228,{shine:60});for(const s of[-1,1]){const x=s*Math.sin(.45)*117,y=118-Math.cos(.45)*117,q=new Path2D();q.moveTo(x-s*2,y-16);q.quadraticCurveTo(x+s*12,y-10,x+s*9,y+8);elfCurl(q,x+s*2,y+8,7,s>0?0:Math.PI,s,1.1);elfGilt(L,q,3.4,226)}}});

registerScenicProp('elvenTable',{cat:'elven',name:'Leaf table',desc:'A long table whose top is one broad leaf of pale wood, inlaid with its veins in gold.',
 params:{l:{def:150,min:90,max:300,desc:'length'}},n:2,box:[190,110],shade:[5,10],foot:[150,72],gallery:[{l:200}],place:'Council, study or feast; seats along both sides. Its length runs along x. Blocks movement.',
 make:(L,o)=>{const l=o.l||150,h=36,q=new Path2D();q.moveTo(-l/2,4);q.bezierCurveTo(-l*.34,-h*1.25,l*.22,-h*1.2,l/2,-3);q.bezierCurveTo(l*.26,h*1.2,-l*.32,h*1.25,-l/2,4);q.closePath();dropShadow(L,q,12);wood(L,q,-l/2,-h,l,h*2,[206,164,112],{top:206,ink:2.3,knots:0});const e=new DOMMatrix([.93,0,0,.88,0,0]),i=new Path2D();i.addPath(q,e);ink(L,i,1.8,rgb(ELF.gilt,.95),mat(214,190));
  const v=new Path2D();v.moveTo(-l*.44,3);v.quadraticCurveTo(0,-3,l*.44,-2);for(let k=-3;k<=3;k++){const x=k*l*.115;for(const s of[-1,1]){v.moveTo(x-l*.05,1);v.quadraticCurveTo(x,s*h*.3,x+l*.07,s*h*(.66-.05*Math.abs(k)))}}clipTo(L,i,()=>{ink(L,v,1.9,rgb(ELF.gilt,.92),mat(212,190));ink(L,v,.6,'#7a4a1c90')})}});

registerScenicProp('elvenChair',{cat:'elven',name:'Leaf-backed chair',desc:'A light chair with a back like an opening leaf and arms drawn out in one curve.',
 params:{color:{def:'green',values:Object.keys(CLOTH),desc:'cushion'}},n:2,box:[60,64],shade:[4,9],foot:[30,32],gallery:[{color:'violet'}],place:'At an elvenTable or alone by a window. The sitter looks to the bottom of the artwork.',
 make:(L,o)=>{const s0=smooth([[-13,-10],[0,-12],[13,-10],[14,8],[0,15],[-14,8]]);Inked.body(L,s0,ELF.honey[0],180,{d:1.6,ink:1.7,drop:7});Inked.body(L,smooth([[-9,-7],[0,-8],[9,-7],[10,5],[0,10.5],[-10,5]]),CLOTH[o.color||'green'],196,{d:1.8,ink:1.2,drop:2,shine:12});
  for(const s of[-1,1]){const p=new Path2D();p.moveTo(s*8,-16);p.bezierCurveTo(s*20,-14,s*19,2,s*15,8);elfCurl(p,s*12.4,8,2.8,s>0?0:Math.PI,s,.9);Inked.rod(L,p,3.2,ELF.honey[2],218,{shine:50})}
  const b=new Path2D();b.moveTo(-17,-11);b.quadraticCurveTo(-10,-20,0,-26);b.quadraticCurveTo(10,-20,17,-11);b.quadraticCurveTo(0,-17,-17,-11);b.closePath();Inked.body(L,b,ELF.honey[2],232,{d:1.4,ink:1.6,drop:4});ink(L,line([0,-24],[0,-15]),1.2,rgb(ELF.gilt),mat(236,190));for(const s of[-1,1])ink(L,line([0,-19],[s*9,-14.6]),1,rgb(ELF.gilt,.9))}});

registerScenicProp('elvenBed',{cat:'elven',name:'Leaf bed',desc:'A low bed in a frame shaped like a boat of leaves, with a light quilt and long pillows.',
 params:{color:{def:'green',values:Object.keys(CLOTH),desc:'quilt'},size:{def:'double',values:['single','double'],desc:'one or two sleepers'}},n:2,box:[110,140],shade:[4,10],foot:[66,96],gallery:[{size:'single',color:'blue'}],place:'The head (top of the artwork) towards a wall, a window beside it. 1 to 1.5 squares wide.',
 make:(L,o)=>{const w=(o.size==='single'?21:33),c=CLOTH[o.color||'green'],p=smooth([[-w-4,-40],[-w*.5,-50],[0,-55],[w*.5,-50],[w+4,-40],[w+5,10],[w*.8,40],[0,53],[-w*.8,40],[-w-5,10]]);Inked.body(L,p,ELF.honey[0],178,{d:2.4,ink:2.2,drop:12});ink(L,smooth([[-w,-39],[0,-49],[w,-39],[w+1,10],[w*.74,36],[0,47],[-w*.74,36],[-w-1,10]]),1.6,rgb(ELF.gilt,.9),mat(188,190));
  const m=smooth([[-w+1,-36],[0,-42],[w-1,-36],[w-2,12],[w*.66,32],[0,42],[-w*.66,32],[-w+2,12]]);Inked.body(L,m,[232,228,214],190,{d:2,ink:1.5,drop:0,shine:8});for(const x of o.size==='single'?[0]:[-w*.46,w*.46])Inked.body(L,smooth(ngon(10,o.size==='single'?14:13,0,7).map(([a,b])=>[x+a,-28+b])),[246,242,230],206,{d:1.6,ink:1.3,drop:3,shine:8});
  clipTo(L,m,()=>{const q=poly([[-w-4,-14],[0,-19],[w+4,-14],[w+6,60],[-w-6,60]]);Inked.body(L,q,c,204,{d:2.4,ink:1.6,drop:4,shine:8});ink(L,line([-w-4,-8],[0,-13],[w+4,-8]),3,'#f0ead6d0');const v=new Path2D();v.moveTo(0,-10);v.lineTo(0,40);for(let y=0;y<34;y+=9)for(const s of[-1,1]){v.moveTo(0,y+4);v.quadraticCurveTo(s*w*.4,y+1,s*w*.8,y-6)}ink(L,v,1.5,rgb(c.map(z=>z+50),1),mat(208))});
  const h=new Path2D();h.moveTo(-w-7,-36);h.quadraticCurveTo(-w*.4,-54,0,-60);h.quadraticCurveTo(w*.4,-54,w+7,-36);h.quadraticCurveTo(0,-52,-w-7,-36);h.closePath();Inked.body(L,h,ELF.honey[2],230,{d:1.6,ink:1.8,drop:5})}});

registerScenicProp('elvenHarp',{cat:'elven',name:'Standing harp',desc:'A tall harp with a swan-necked frame and silver strings, seen from above, with its stool.',
 params:{},n:1,box:[100,110],shade:[8,16],foot:[60,70],gallery:[{}],place:'In a hall or a garden room, with space round it. Blocks movement; 1 square.',
 make:(L)=>{ScenicBrush.tallShadow(L,0,-10,12,36);Inked.body(L,smooth([[-14,-34],[0,-38],[14,-34],[10,8],[0,14],[-10,8]]),ELF.honey[1],176,{d:1.8,ink:2,drop:9});for(let i=0;i<13;i++){const y=-31+i*3.1;ink(L,line([-7+i*.2,y],[7-i*.2,y+1.6]),.9,'#eef2f8',mat(214,230))}for(const s of[-1,1]){const p=new Path2D();p.moveTo(s*2,12);p.bezierCurveTo(s*18,2,s*17,-26,s*5,-36);elfCurl(p,s*9,-38,4.4,s>0?Math.PI:0,s,1.1);Inked.rod(L,p,4.6,ELF.honey[2],232,{shine:60})}elfGilt(L,line([0,-40],[0,14]),2,238);for(let i=-1;i<=1;i++)at(L,0,12,()=>Inked.leaf(L,10,ELF.gilt,.3,242),TAU/4+i*.6);
  Inked.body(L,circle(0,36,11),ELF.honey[0],168,{d:1.4,ink:1.7,drop:6});Inked.body(L,circle(0,36,7.6),CLOTH.green,178,{d:1.4,ink:1.1,drop:0,shine:10})}});

registerScenicProp('moonPool',{cat:'elven',name:'Moon pool',desc:'A round basin of still, silvery water in a rim carved with leaves; the moon lies in it at any hour.',
 params:{r:{def:66,min:40,max:120,desc:'radius'}},n:1,box:[160,160],shade:[4,9],foot:[132,132],glows:o=>[[0,0,.8,[.72,.86,1]]],gallery:[{r:90}],place:'The centre of a glade, a court or a round room. Its glow is a fixture. Ankle deep. Does not block sight.',
 make:(L,o)=>{const r=o.r||66,c=ELF.pale[1];Inked.body(L,circle(0,0,r),c.map(v=>v*.84),168,{d:2.6,ink:2.6,drop:14});const n=Math.round(r/3.4);for(let i=0;i<n;i++)at(L,0,0,()=>{both(L,x=>x.translate(r-16,0));Inked.leaf(L,14,c,.36,182)},i/n*TAU);
  const q=circle(0,0,r-15),g=L.a.createRadialGradient(-r*.2,-r*.25,2,0,0,r);g.addColorStop(0,'#d8ecf6');g.addColorStop(.4,'#7fb0d0');g.addColorStop(1,'#2c5a86');dropShadow(L,q,4);fill(L,q,g,mat(110,230,60));clipTo(L,q,()=>{for(let i=0;i<4;i++)ink(L,circle(-r*.12,-r*.12,r*(.3+i*.17)),1.1,'#e8f6ff5a');fill(L,circle(-r*.12,-r*.12,r*.19),'#fbfdf4',mat(112,240,170));fill(L,circle(-r*.05,-r*.14,r*.16),'#7fb0d088')});ink(L,q,2.2);elfGilt(L,circle(0,0,r-14),2,186)}});

/* a scroll railing along an arc of radius r round 0,0, from angle a0 to a1, with a post at each end */
function elfArcRail(L,r,a0,a1){const n=Math.max(1,Math.round((a1-a0)*r/52)),u=(a1-a0)/n,P=(a,q)=>[Math.cos(a)*q,Math.sin(a)*q],arc=new Path2D();arc.arc(0,0,r,a0,a1);
 L.a.save();L.a.translate(3,6);ink(L,arc,7,'#0007');L.a.restore();
 for(let i=0;i<n;i++)at(L,...P(a0+(i+.5)*u,r-3),()=>{const p=new Path2D(),w=u*r;for(const k of[-1,1]){p.moveTo(0,0);p.quadraticCurveTo(k*w*.18,-11,k*w*.3+k*4,-7);elfCurl(p,k*w*.3,-7,4.6,k>0?0:Math.PI,-k,1)}elfGilt(L,p,2.1,206)},a0+(i+.5)*u+TAU/4+Math.PI);
 Inked.rod(L,arc,7.5,ELF.honey[0],234,{shine:60});for(let i=0;i<=n;i++){const e=i===0||i===n,[x,y]=P(a0+i*u,r);Inked.body(L,circle(x,y,e?9:6.4),ELF.honey[2],244,{d:1.2,ink:1.6,drop:e?5:0,shine:60});Inked.body(L,circle(x,y,e?4.2:2.8),ELF.gilt,250,{d:.7,ink:1,drop:0,shine:200})}}

registerScenicProp('elvenWindow',{cat:'elven',name:'Tall elven window',desc:'A tall window in an elven wall, seen from above: long panes between gilded stems, a carved sill inside and out.',
 params:{w:{def:120,min:72,max:216,desc:'width'},tone:{def:'honey',values:['honey','pale'],desc:'as the wall it stands in'}},n:1,box:[260,76],shade:[5,10],foot:[120,42],gallery:[{tone:'pale'},{w:180}],
 place:'On the middle line of elvenWalls, over the wall; it runs along x. Several in a row, 60 apart, make a wall of glass. Declare the same line in sky.windows, so daylight falls in.',
 make:(L,o)=>{const w=o.w||120,c=ELF[o.tone]||ELF.honey,m=o.tone==='pale'?[196,206,218]:ELF.gilt,n=Math.max(2,Math.round(w/30)),u=(w-16)/n,x0=-w/2+8;
  fill(L,box(-w/2,-20,w,40),INK,mat(110));for(const s of[-1,1]){const q=new Path2D(),y=s*20;q.moveTo(-w/2-3,s*9);q.lineTo(-w/2-3,y);q.quadraticCurveTo(0,y+s*13,w/2+3,y);q.lineTo(w/2+3,s*9);q.closePath();Inked.body(L,q,c[2],226,{d:2,ink:2.2,drop:s>0?7:0});
   const g=new Path2D();g.moveTo(-w/2+8,s*17);g.quadraticCurveTo(0,s*26,w/2-8,s*17);ink(L,g,1.5,rgb(m,.95),mat(236,190))}
  const glass=box(-w/2+4,-9,w-8,18),t=[[112,156,158],[136,170,154],[98,142,160],[158,176,140]];fill(L,glass,'#6f9694',mat(196,200));
  for(let i=0;i<n;i++){const X=x0+i*u;clipTo(L,box(X,-9,u,18),()=>{const l=new Path2D();l.moveTo(X+u/2,-13);l.quadraticCurveTo(X+u*1.02,0,X+u/2,13);l.quadraticCurveTo(X-u*.02,0,X+u/2,-13);fill(L,box(X,-9,u,18),rgb(t[i%4],.8),mat(196,200));fill(L,l,rgb(t[(i+1)%4],1.08),mat(200,200));ink(L,l,1.3,'#2a3a3c',mat(206));ink(L,line([X+u*.22,6],[X+u*.5,-7]),1.4,'#ffffff80')})}
  ink(L,glass,2,INK);for(let i=1;i<n;i++)Inked.rod(L,line([x0+i*u,-11],[x0+i*u,11]),2.6,m,240,{shine:200});
  for(const s of[-1,1]){const x=s*(w/2-1);Inked.body(L,smooth(ngon(12,1,0).map(([a,b])=>[x+a*9,b*27])),c[0],240,{d:2,ink:2.2,drop:5});const p=new Path2D();p.moveTo(x-s*3,19);p.bezierCurveTo(x+s*6,8,x-s*6,-6,x+s*3,-13);elfCurl(p,x,-13,3.4,s>0?0:Math.PI,-s,1.1);ink(L,p,3.2,INK,mat(236));ink(L,p,1.6,rgb(m),mat(246,190))}}});

registerScenicProp('elvenArch',{cat:'elven',name:'Open elven arch',desc:'A doorway without a door: two grown posts whose boughs cross overhead and knot in a gilded leaf.',
 params:{w:{def:96,min:72,max:216,desc:'width of the gap it fills'},tone:{def:'honey',values:['honey','pale'],desc:'as the wall it stands in'}},n:1,box:[270,100],shade:[7,13],foot:[96,42],gallery:[{tone:'pale'},{w:168}],
 place:'In a gap of the same width in elvenWalls, on the middle of the wall; the way through runs along y. It never closes and does not block sight.',
 make:(L,o)=>{const w=o.w||96,c=ELF[o.tone]||ELF.honey,m=o.tone==='pale'?[196,206,218]:ELF.gilt,X=w/2-7;
  Inked.body(L,box(-w/2,-20,w,40,2),c[1].map(v=>v*.8),130,{d:1,ink:1.6,drop:0});for(const s of[-1,1])ink(L,line([-w/2,s*15],[w/2,s*15]),1.5,rgb(m,.85),mat(140,170));for(let i=-1;i<=1;i+=2)at(L,i*w*.05,0,()=>Inked.leaf(L,w*.2,m,.26,140),i>0?0:Math.PI);
  const bough=(s,e)=>{const p=new Path2D();p.moveTo(-X,s*13);p.bezierCurveTo(-X*.6,s*30,-X*.3,s*13,0,0);p.bezierCurveTo(X*.3,-s*13,X*.6,-s*30,X,-s*13);return p};
  L.a.save();L.a.filter=`blur(${3*Q}px)`;L.a.translate(4,9);for(const s of[-1,1])ink(L,bough(s),8,'#0008');L.a.restore();
  for(const s of[-1,1]){const p=bough(s);Inked.rod(L,p,8.5,c[s>0?0:2],232,{shine:50});L.a.save();L.a.setLineDash([5,7]);ink(L,p,1.3,rgb(m,.95),mat(242,190));L.a.restore();for(const k of[-1,1])for(const t of[.42,.74])at(L,k*X*t,-k*s*(t<.5?14:20),()=>Inked.leaf(L,10,o.tone==='pale'?[186,196,176]:[96,150,78],.34,238),(k*s>0?-1:1)*rr(.9,1.5)+(k>0?0:Math.PI)*.4)}
  for(let i=0;i<4;i++)at(L,0,0,()=>Inked.leaf(L,13,m,.32,248),i/4*TAU);Inked.body(L,circle(0,0,3.6),m,254,{d:.7,ink:1.2,drop:0,shine:200});
  for(const s of[-1,1]){const x=s*X;Inked.body(L,smooth(ngon(12,1,0).map(([a,b])=>[x+a*13,b*28])),c[0],244,{d:2.2,ink:2.3,drop:8});const p=new Path2D();p.moveTo(x-s*4,20);p.bezierCurveTo(x+s*9,8,x-s*9,-6,x+s*4,-14);elfCurl(p,x,-14,4.4,s>0?0:Math.PI,-s,1.1);ink(L,p,3.6,INK,mat(240));ink(L,p,1.9,rgb(m),mat(250,190))}}});

registerScenicProp('hangingVines',{cat:'elven',name:'Hanging vines',desc:'A curtain of trailing vines, hung from a wall, a bough or a railing, with small flowers near the tips.',
 params:{l:{def:150,min:60,max:300,desc:'width of the curtain'},drop:{def:64,min:30,max:110,desc:'how far the longest hang'},bloom:{def:'white',values:['none','white','gold','blue','rose'],desc:'flowers'}},n:4,box:[350,150],shade:[5,10],foot:[150,64],gallery:[{bloom:'blue'},{bloom:'rose',l:240,drop:90}],
 place:'Its top line (the top of the artwork) on the edge it hangs from: the inner or outer face of a wall, a bough, a balcony. It hangs to the bottom of the artwork. Can be walked through; it does not block sight.',
 make:(L,o)=>{const l=o.l||150,d=o.drop||64,y0=-d/2,b={white:[246,240,228],gold:[244,206,104],blue:[132,150,232],rose:[232,150,186]}[o.bloom||'white'],st=[];
  for(let x=-l/2+6;x<l/2-4;x+=rr(8,13)){const k=.45+.55*Math.pow(Math.abs(Math.sin(x*.043+1.1)),.8),len=d*k*rr(.8,1),f=rr(-5,5),pts=[];for(let i=0;i<=6;i++)pts.push([x+f*Math.sin(i*.55)+rr(-1,1),y0+len*i/6]);st.push([pts,len])}
  const all=new Path2D();for(const[p]of st)all.addPath(line(...p));L.s?castShadow(L,line([-l/2,y0+6],[l/2,y0+6]),5,'#0008'):0;L.a.save();L.a.filter=`blur(${3*Q}px)`;L.a.translate(4,7);ink(L,all,9,'#0006');L.a.restore();
  const g=[[58,118,66],[78,140,72],[44,100,66],[102,154,80]];
  for(const[p,len]of st){ink(L,line(...p),2.6,INK,mat(180));ink(L,line(...p),1.3,'#7c9450',mat(196));const S=along(p,7);S.forEach(([x,y,a],i)=>{const q=1-i/S.length*.45,s=i%2?1:-1;at(L,x,y,()=>Inked.leaf(L,rr(9,12.5)*q,pick(g).map(v=>v*rr(.88,1.12)),.4,230-i*4),a+s*rr(.5,1))});const e=p[p.length-1];at(L,e[0],e[1]-2,()=>Inked.leaf(L,9,g[3],.36,196),TAU/4+rr(-.3,.3));
   const yes=R()<.6,at0=rr(.55,.95);if(yes&&o.bloom!=='none'){const[X,Y]=p[Math.min(6,Math.round(at0*6))];for(let i=0;i<5;i++){const a=i/5*TAU;ink(L,circle(X+Math.cos(a)*2.9,Y+Math.sin(a)*2.9,2.2),1.7,INK,mat(222))}for(let i=0;i<5;i++){const a=i/5*TAU;fill(L,circle(X+Math.cos(a)*2.9,Y+Math.sin(a)*2.9,2.2),rgb(b),mat(238,20))}fill(L,circle(X,Y,1.6),'#e8a83c',mat(242))}}
  const top=[];for(let x=-l/2;x<=l/2+1;x+=l/10)top.push([x,y0+rr(-2.5,2.5)]);Inked.rod(L,line(...chaikin(top,2)),4.6,ELF.root[1],240,{shine:20});for(let x=-l/2+4;x<l/2;x+=rr(7,11))at(L,x,y0,()=>Inked.leaf(L,rr(10,14),pick(g),.4,246),rr(.1,3))}});

registerScenicProp('treePlatform',{cat:'elven',name:'Tree platform',desc:'A round deck built about a living trunk, high among the branches: boards laid like rays, a scroll railing, boughs that carry it.',
 params:{r:{def:150,min:100,max:210,desc:'radius of the deck'},trunk:{def:38,min:24,max:60,desc:'radius of the trunk'},open:{def:'one',values:['none','one','two','corner'],desc:'gaps in the railing: bottom; bottom and top; bottom and right'}},n:1,box:[500,500],shade:[8,15],foot:[300,300],gallery:[{open:'two',r:120,trunk:30}],
 place:'High up: paint darker treetops below it first. A gap is 72 wide and takes a ropeBridge, a ladder or a stair. The trunk blocks sight and movement (a circle in the map\'s walls); the railing does not block sight.',
 make:(L,o)=>{const r=o.r||150,t=o.trunk||38,P=(a,q)=>[Math.cos(a)*q,Math.sin(a)*q],bk=[122,88,62],f=R()*TAU,G=36/r,down=TAU/4,gaps={none:[],one:[down],two:[down,down+Math.PI],corner:[0,down]}[o.open||'one'];
  dropShadow(L,circle(0,0,r),18);for(let i=0;i<6;i++){const a=f+i/6*TAU+rr(-.16,.16),b=a+rr(-.07,.07),e=r+rr(16,26);if(gaps.some(g=>Math.cos(b-g)>Math.cos(G+.16)))continue;ScenicBrush.limb(L,P(a,r*.7),P(b,e),24,9,bk,120);for(let j=0;j<6;j++){const[x,y]=P(b+rr(-.05,.05),e-rr(0,10));at(L,x,y,()=>Inked.leaf(L,rr(12,17),[62,112,64].map(v=>v*rr(.8,1.15)),.38,150),b+rr(-1.3,1.3))}}
  Inked.body(L,circle(0,0,r),ELF.honey[1],176,{d:2.6,ink:2.8,drop:0});const rings=[t-4,r*.36+t*.5,r*.7+t*.18,r-9];
  for(let j=0;j<3;j++){const A=rings[j],B=rings[j+1],n=Math.round(B*TAU/30),g=j*.11;for(let i=0;i<n;i++){const a0=g+i/n*TAU,a1=g+(i+1)/n*TAU,q=new Path2D();q.arc(0,0,B,a0,a1);q.arc(0,0,A,a1,a0,true);q.closePath();fill(L,q,rgb([204,160,110],rr(.86,1.08)),mat(182+rr(-3,3),36));ink(L,q,1.3,'#3a1c0cc8',mat(160));
    for(let k=0;k<3;k++){const a=a0+(a1-a0)*rr(.2,.8),s=rr(.05,.5),e=s+rr(.2,.45);ink(L,line(P(a,A+(B-A)*s),P(a,A+(B-A)*e)),.9,k?'#5a30184c':'#fff0cc48')}const m=(a0+a1)/2;for(const q0 of[A+5,B-5])fill(L,circle(...P(m,q0),1.1),'#3a1c0cb0')}}
  for(const q of[rings[1],rings[2]])elfGilt(L,circle(0,0,q),2.6,196);
  if(!gaps.length)elfArcRail(L,r-5,0,TAU);else gaps.forEach((a,i)=>{const b=i+1<gaps.length?gaps[i+1]:gaps[0]+TAU;elfArcRail(L,r-5,a+G,b-G)});
  // the trunk, going on up: ridged bark, darker towards the crown, two boughs reaching out over the deck
  ScenicBrush.tallShadow(L,0,0,t,t*1.7);const rim=ngon(26,1,0).map(([x,y],i)=>{const k=t*(i%2?1.1:.93)*rr(.97,1.03);return[x*k,y*k]});
  for(const[a,l]of[[-2.5,t+50],[-.55,t+42],[1.05,t+34]]){ScenicBrush.limb(L,P(a,t*.6),P(a+.12,l),t*.62,t*.24,bk,232);for(let i=0;i<14;i++){const[x,y]=P(a+.12+rr(-.22,.22),l+rr(-20,10));at(L,x,y,()=>Inked.leaf(L,rr(15,22),[74,132,72].map(v=>v*rr(.8,1.2)),.36,246),a+rr(-1.5,1.5))}}
Inked.body(L,smooth(rim),bk,236,{d:3,ink:2.8,drop:0});clipTo(L,smooth(rim),()=>{const cx=-t*.12,cy=-t*.16,g=L.a.createRadialGradient(cx-t*.2,cy-t*.24,t*.08,cx,cy,t*1.15);g.addColorStop(0,rgb(bk,1.62));g.addColorStop(.5,rgb(bk,1.2));g.addColorStop(1,rgb(bk,.6));fill(L,circle(0,0,t*1.3),g);
   const tw=.55;for(let i=0;i<22;i++){const a=i/22*TAU+rr(-.05,.05),s=i%2?.12:.36,q=new Path2D();q.moveTo(...P(a,t*1.15));q.bezierCurveTo(...P(a+tw*.3,t*.85),...P(a+tw*.7,t*.55),cx+Math.cos(a+tw)*t*s,cy+Math.sin(a+tw)*t*s);ink(L,q,i%2?2.4:1.4,'#2c1810d0',mat(214));L.a.save();L.a.translate(-1.5,-1.3);ink(L,q,1,'#f0d0a060');L.a.restore()}});
  livingRoots(L,Array.from({length:9},(_,i)=>P(f+i/8*TAU*.8,t+5)),{w:11,taper:.5,leaves:.8,k:.92})}});

registerScenicProp('ropeBridge',{cat:'elven',name:'Rope bridge',desc:'A hanging bridge of planks on two ropes, with rope rails knotted to them at every third board.',
 params:{l:{def:240,min:120,max:540,desc:'length'},w:{def:60,min:48,max:84,desc:'width of the way'},make:{def:'fine',values:['fine','worn'],desc:'fine: pale even boards. worn: grey boards, some broken or gone'}},n:2,box:[600,130],shade:[5,10],foot:[240,60],gallery:[{make:'worn'},{l:420}],
 place:'Over a drop, between two platforms, cliffs or towers; it runs along x, its posts standing on firm ground at each end. Paint the depth below first. Difficult to fight on; it does not block sight.',
 make:(L,o)=>{const l=o.l||240,w=o.w||60,h=w/2,worn=o.make==='worn',c=worn?[142,122,102]:[196,150,102],rope=worn?[150,132,100]:[214,184,130],sag=x=>1-.1*Math.sin((x/l+.5)*Math.PI),side=(s,k,e=0)=>{const q=[];for(let i=0;i<=16;i++){const x=-l/2+l*i/16;q.push([x,s*(h*k*sag(x)+e*Math.sin(i/16*Math.PI))])}return line(...q)};
  for(const s of[-1,1])Inked.rod(L,side(s,.72),3.4,rope.map(v=>v*.7),150,{shine:10});const n=Math.round((l-8)/13),u=(l-8)/n;let gone=-3;
  for(let i=0;i<n;i++){const x=-l/2+4+(i+.5)*u,H=h*sag(x),a=rr(-.035,.035)*(worn?2.4:1),j=rr(-1.6,1.6),t=R(),br=R(),k=rr(.86,1.1);if(worn&&t<.14&&i-gone>2&&i>1&&i<n-2){gone=i;if(br<.6)at(L,x,-H*.55,()=>Inked.body(L,poly([[-u*.42,-H*.45],[u*.42,-H*.45],[u*.4,H*.2],[u*.1,H*.42],[-u*.1,H*.12],[-u*.4,H*.34]]),c.map(v=>v*k),170,{d:1,ink:1.6}),a);continue}
   at(L,x,j,()=>{Inked.body(L,box(-u*.43,-H,u*.86,H*2,1.4),c.map(v=>v*k),178,{d:1.2,ink:1.7,drop:0});for(let q=0;q<2;q++)ink(L,line([rr(-3,3),rr(-H*.8,0)],[rr(-3,3),rr(2,H*.8)]),.9,'#3a1c0c60');for(const s of[-1,1])ink(L,line([-u*.36,s*H*.72],[u*.36,s*H*.72]),2.2,rgb(rope,.8),mat(190))},a)}
  for(let i=1;i<n;i+=3){const x=-l/2+4+(i+.5)*u,H=h*sag(x),E=7*Math.sin((x/l+.5)*Math.PI);for(const s of[-1,1]){Inked.rod(L,line([x,s*H*.8],[x+rr(-2,2),s*(H+6+E)]),1.8,rope,206,{shine:10,k:.8});Inked.body(L,circle(x,s*(H+6+E),2.7),rope,232,{d:.6,ink:1.1,drop:0})}}
  for(const s of[-1,1]){const q=[];for(let i=0;i<=16;i++){const x=-l/2+l*i/16;q.push([x,s*(h*sag(x)+6+7*Math.sin(i/16*Math.PI))])}const p=line(...q);L.a.save();L.a.translate(2,6);ink(L,p,3.4,'#0006');L.a.restore();Inked.rod(L,p,3.6,rope,226,{shine:10});L.a.save();L.a.setLineDash([2,3.4]);ink(L,p,2.6,'#3a200c70');L.a.restore();
   for(const e of[-1,1]){const x=e*l/2,y=s*(h+6);Inked.body(L,circle(x,y,8.4),c.map(v=>v*.94),238,{d:1.6,ink:2.1,drop:8});ink(L,circle(x,y,4.6),1.1,'#3a1c0c90');for(const d of[-1.6,1.6])ink(L,line([x-e*2+d,y-8],[x-e*2+d,y+8]),1.7,rgb(rope),mat(244))}}}});

/* a doorway for elvenWalls: the gap, hinge and leaf size of swingDoor, so it opens like every other door */
registerAssembly('doors','elvenDoor','Leaf door','A doorway of two grown posts with curling heads, and a door carved as two overlapping leaves.',['honey wood','pale and silver'],
 [['jamb',[116,64],'static',(L,i)=>{const c=[ELF.honey,ELF.pale][i],m=[ELF.gilt,[196,206,218]][i];fill(L,box(-48,-22,96,44),INK,mat(70));Inked.body(L,box(-31,-19,62,38,2),c[1].map(v=>v*.78),150,{d:1,ink:1.5,drop:0});ink(L,elfScroll(0,0,54,34),1.5,rgb(m,.9),mat(158,170));
   for(const s of[-1,1]){const x=s*41;Inked.body(L,smooth(ngon(12,1,0).map(([u,v])=>[x+u*13,v*28])),c[0],226,{d:2.2,ink:2.3,drop:8});const p=new Path2D();p.moveTo(x-s*4,20);p.bezierCurveTo(x+s*9,8,x-s*9,-6,x+s*4,-14);elfCurl(p,x,-14,4.4,s>0?0:Math.PI,-s,1.1);ink(L,p,3.6,INK,mat(228));ink(L,p,1.9,rgb(m),mat(242,190))}Inked.body(L,circle(-30,0,6),m,210,{d:.8,ink:1.2,drop:0,shine:200})}],
  ['leaf',[78,42],'rotate',(L,i)=>{const c=[ELF.honey[2],ELF.pale[2]][i],m=[ELF.gilt,[196,206,218]][i],b=box(-30,-8,60,16,6);L.a.save();L.a.shadowColor='#000d';L.a.shadowBlur=7*Q;fill(L,b,'#0a060c',mat(150));L.a.restore();Inked.body(L,b,c,220,{d:1.6,ink:2,drop:0,shine:50});for(const s of[-1,1])at(L,s*2,0,()=>Inked.leaf(L,25,c.map(v=>v*.9),.24,232),s>0?0:Math.PI);ink(L,line([-27,0],[27,0]),1.4,rgb(m),mat(238,190));for(const s of[-1,1])Inked.body(L,circle(23,s*10,2.8),m,236,{d:.6,ink:1.1,drop:0,shine:200});Inked.body(L,circle(-30,0,5.6),m,246,{d:.8,ink:1.4,drop:0,shine:200})},[0,0],[-30,0]]],
 'In a 96-unit gap of elvenWalls; hinge 30 units left of centre. A door object needs kind "door" and asset "elvenDoor".');
ASSET_OCCLUDERS.set('elvenDoor.jamb',[-1,1].flatMap(s=>[[30*s,-9,30*s,9],[30*s,-9,49*s,-9],[30*s,9,49*s,9]]));
