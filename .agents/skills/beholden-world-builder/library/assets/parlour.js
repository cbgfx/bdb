/* ============================================================================
   PARLOUR AND LOUNGE  (library/assets/parlour.js)
   Upholstered seats with carved show-wood, and patterned rugs. Backs are at the top
   of the artwork, sitters face the bottom. CLOTH comes from religious.js. 60 units = 5 ft.
   ========================================================================== */
const PARLOUR_CLOTH={crimson:[122,44,48],green:[56,88,70],blue:[56,76,116],violet:[90,62,112],gold:[164,128,72],cream:[196,182,154],leather:[124,74,46]};
const PARLOUR_WOOD={walnut:[112,68,42],ebony:[62,48,52],gilt:[196,148,70]};
const parlourParams={color:{def:'crimson',values:Object.keys(PARLOUR_CLOTH),desc:'upholstery'},wood:{def:'walnut',values:Object.keys(PARLOUR_WOOD),desc:'show-wood'}};
/* carved crest rail along the top of a back, w wide, its front edge at y: a waved rail, scrolls at the ends, a shell in the middle */
function parlourCrest(L,w,y,c,o={}){const h=w/2,d=o.d||9,rise=o.rise||4,p=smooth([[-h,y],[-h-1,y-d*.7],[-h*.72,y-d],[-h*.36,y-d-rise*.4],[-7,y-d-rise],[0,y-d-rise-1.6],[7,y-d-rise],[h*.36,y-d-rise*.4],[h*.72,y-d],[h+1,y-d*.7],[h,y],[h*.4,y-1.4],[0,y-2],[-h*.4,y-1.4]]);
 Finish.carved(L,p,[-h,y-d-rise,w,d+rise],c,236,{drop:7});
 for(const s of[-1,1]){const q=new Path2D();q.moveTo(s*9,y-d*.62);q.bezierCurveTo(s*h*.3,y-d*1.02,s*h*.55,y-d*.1,s*h*.84,y-d*.6);ink(L,q,1.5,'rgba(18,8,8,.72)',mat(204,40));L.a.save();L.a.translate(.5,.8);ink(L,q,.6,'rgba(255,214,150,.6)');L.a.restore();
  for(const k of[.34,.6])at(L,s*h*k,y-d*.6,()=>{const lf=smooth([[-3.4,0],[0,-1.7],[3.6,0],[0,1.7]]);fill(L,lf,rgb(c,1.28),mat(244,90));ink(L,lf,.55,'#160c10b0')},s*.35);
  Finish.scroll(L,s*(h-1),y-d*.52,4.6,c,s,s>0?-2.4:-.7,242)}
 const sh=[];for(let i=0;i<=8;i++){const a=Math.PI+i/8*Math.PI,r=i%2?4.4:5.5;sh.push([Math.cos(a)*r*1.15,y-d*.42+Math.sin(a)*r])}const s=poly([...sh,[2,y-d*.1],[-2,y-d*.1]]);fill(L,s,rgb(c,1.34),mat(250,110));for(let i=1;i<8;i++){const a=Math.PI+i/8*Math.PI;ink(L,line([0,y-d*.25],[Math.cos(a)*5,y-d*.42+Math.sin(a)*4.4]),.5,'rgba(20,8,6,.65)')}Finish.ink(L,s,1.1)}
/* turned front feet, just showing */
const parlourFeet=(L,xs,y,c)=>{for(const x of xs){const p=circle(x,y,3.4);dropShadow(L,p,4);Finish.sheen(L,p,[x-3.4,y-3.4,6.8,6.8],c,150,{ink:1.2})}};
/* rows of tufts in a diamond bond */
const tufting=(x,y,w,h,nx,ny)=>{const t=[];for(let j=0;j<ny;j++){const odd=j%2,n=nx-odd;for(let i=0;i<n;i++)t.push([x+w*(i+.5+odd*.5)/nx+rr(-.4,.4),y+h*(j+.5)/ny+rr(-.4,.4)])}return t};
/* any seat with a back and arms: w inside the arms, seats cushions side by side */
function parlourSeat(L,w,seats,c,wd){const h=w/2,arm=10.5,base=box(-h-arm,-19,w+2*arm,42,6);dropShadow(L,base,8);
 parlourFeet(L,[-h-arm+4.5,h+arm-4.5],23.5,wd);Finish.carved(L,base,[-h-arm,-19,w+2*arm,42],wd.map(v=>v*.82),160,{drop:1});
 const sw=w/seats;for(let i=0;i<seats;i++)Finish.cushion(L,[-h+i*sw+.4,-11,sw-.8,33.5],c.map(v=>v*rr(.97,1.04)),190,{r:4,bulge:1.8,tufts:seats>1?tufting(-h+i*sw,-8,sw,26,2,2):tufting(-h,-9,w,29,2,3),tuft:5.2});
 // the back throws its shade on the seat
 L.a.save();const g=L.a.createLinearGradient(0,-12,0,1);g.addColorStop(0,'rgba(8,3,10,.62)');g.addColorStop(1,'rgba(8,3,10,0)');L.a.fillStyle=g;L.a.fillRect(-h,-12,w,14);L.a.restore();
 Finish.cushion(L,[-h-2,-21.5,w+4,12.5],c,222,{r:5,bulge:1,tufts:Array.from({length:seats*3},(_,i)=>[-h+(i+.5)*w/(seats*3),-15.6]),tuft:4,drop:7});
 for(const s of[-1,1]){const x=s<0?-h-arm:h;Finish.roll(L,[x+.4,-16,arm-.8,35],c,220);Finish.scroll(L,x+arm/2,20.5,4.8,wd,s,s>0?-1.2:-1.9,228)}
 parlourCrest(L,w+2*arm-3,-20.5,wd,{rise:seats>1?5:3.6})}

registerScenicProp('armchair',{cat:'parlour',name:'Wing armchair',desc:'A deep, buttoned armchair with stuffed roll arms and a carved crest rail.',params:parlourParams,
 n:3,box:[96,92],shade:[5,9],foot:[52,58],gallery:[{color:'green',wood:'ebony'},{color:'leather'},{color:'cream',wood:'gilt'}],
 place:'By a hearth, in a study, a noble\'s chamber or the good corner of an inn. The sitter faces the bottom of the artwork. Blocks its square; can be moved.',
 make:(L,o)=>parlourSeat(L,31,1,PARLOUR_CLOTH[o.color||'crimson'],PARLOUR_WOOD[o.wood||'walnut'])});

registerScenicProp('couch',{cat:'parlour',name:'Carved couch',desc:'A buttoned couch for two or three with roll arms, carved crest and feet, and loose cushions at the ends.',params:{...parlourParams,seats:{def:3,values:[2,3],desc:'places to sit'},cushions:{def:true,values:[true,false],desc:'loose cushions'}},
 n:3,box:o=>[(o.seats===2?64:96)+66,92],shade:[5,9],foot:[118,58],gallery:[{color:'blue',seats:2,wood:'gilt'},{color:'leather',wood:'ebony',cushions:false},{color:'green'}],
 place:'Against a wall or facing a hearth across an ornateRug. Two squares long. Half cover; difficult to climb over only if you say so.',
 make:(L,o)=>{const n=o.seats||3,w=n===2?64:96,k=o.color||'crimson';parlourSeat(L,w,n,PARLOUR_CLOTH[k],PARLOUR_WOOD[o.wood||'walnut']);
  if(o.cushions!==false)for(const s of[-1,1]){const pc=PARLOUR_CLOTH[k==='gold'?'crimson':s<0?'gold':k==='cream'?'blue':'cream'];at(L,s*(w/2-9),-5,()=>{Finish.cushion(L,[-8,-8,16,16],pc,232,{r:3,bulge:-1.4,drop:5});for(const[x,y]of[[-8,-8],[8,-8],[8,8],[-8,8]])for(let i=0;i<3;i++)ink(L,line([x*.96,y*.96],[x*1.24+rr(-1.4,1.4),y*1.24+rr(-1.4,1.4)]),.7,'#d8b468c0')},s*.32+rr(-.1,.1))}}});

registerScenicProp('chaiseLongue',{cat:'parlour',name:'Chaise longue',desc:'A long lounger with a raised, scrolled head end, a tufted seat, a neck roll and a thrown blanket.',params:{...parlourParams,throw:{def:true,values:[true,false],desc:'a blanket over the foot'}},
 n:3,box:[84,142],shade:[5,9],foot:[42,100],gallery:[{color:'violet',wood:'gilt'},{color:'green',throw:false,wood:'ebony'}],
 place:'A boudoir, a bath-house, a noble\'s solar, under a window. The head is at the top of the artwork. One by two squares.',
 make:(L,o)=>{const k=o.color||'crimson',c=PARLOUR_CLOTH[k],wd=PARLOUR_WOOD[o.wood||'walnut'],b=smooth([[-20,-45],[-21,-20],[-20,20],[-18,44],[-10,51],[10,51],[18,44],[20,20],[21,-20],[20,-45]]);dropShadow(L,b,9);parlourFeet(L,[-15,15],50,wd);
  Finish.carved(L,b,[-21,-46,42,98],wd.map(v=>v*.86),160,{drop:1});
  const seat=smooth([[-17,-34],[-17.6,-10],[-17,20],[-15,42],[-8,47.5],[8,47.5],[15,42],[17,20],[17.6,-10],[17,-34]]);Finish.cushion(L,[-17.6,-36,35.2,84],c,192,{path:seat,tufts:tufting(-16,-22,32,64,2,5),drop:2,tuft:6});
  const g=L.a.createLinearGradient(0,-32,0,-14);g.addColorStop(0,'rgba(8,3,10,.6)');g.addColorStop(1,'rgba(8,3,10,0)');fill(L,box(-17,-32,34,18),g);
  Finish.cushion(L,[-20.5,-49,41,20],c,226,{r:6,bulge:1.4,tufts:tufting(-19,-46,38,14,4,2),tuft:4.6,drop:8});Finish.roll(L,[-15,-33.5,30,9],PARLOUR_CLOTH[k==='gold'?'cream':'gold'],240);
  parlourCrest(L,43,-47.5,wd,{d:7,rise:3});
  if(o.throw!==false)at(L,1.5,29,()=>{const tc=PARLOUR_CLOTH[k==='cream'?'blue':'cream'],q=smooth([[-23,-9],[-10,-12],[6,-9],[22,-12],[24,2],[21,13],[7,11],[-8,14],[-22,11],[-24,1]]);dropShadow(L,q,6);fill(L,q,rgb(tc,.86),mat(214,16));
   clipTo(L,q,()=>{for(let i=0;i<9;i++){const x=-22+i*5.4+rr(-1,1),f=new Path2D();f.moveTo(x,-14);f.bezierCurveTo(x+rr(-3,3),-4,x+rr(-3,3),5,x+rr(-2,2),15);ink(L,f,rr(2,3.4),'rgba(20,10,20,.2)',mat(198,10));L.a.save();L.a.translate(-1.7,0);ink(L,f,1.2,'rgba(255,246,226,.3)');L.a.restore()}for(const y of[-6.5,7.5])ink(L,smooth([[-26,y],[-8,y-1.6],[8,y+1.2],[26,y-1],[26,y-.6],[-26,y+.4]]),1.5,rgb(c,.85))});
   Finish.strokes(L,q,[-24,-13,48,27],.1,240,{min:1.5,max:4});Finish.seam(L,q,3,'#0d060c90');Finish.ink(L,q,1.3);for(let i=0;i<11;i++)for(const s of[-1,1])ink(L,line([s*23,-9+i*2],[s*(26+rr(0,1.6)),-9+i*2+rr(-.6,.6)]),.7,rgb(tc,.8))},rr(-.09,.02))}});

registerScenicProp('fancyChair',{cat:'parlour',name:'Carved salon chair',desc:'A light side chair with a tufted seat, slender carved frame and an oval padded back.',params:parlourParams,
 n:3,box:[70,74],shade:[4,7],foot:[34,38],gallery:[{color:'cream',wood:'gilt'},{color:'blue',wood:'ebony'}],
 place:'Round a banquetTable, at a writingDesk, along the wall of a salon or throne room. The sitter faces the bottom of the artwork.',
 make:(L,o)=>{const c=PARLOUR_CLOTH[o.color||'crimson'],wd=PARLOUR_WOOD[o.wood||'walnut'],f=smooth([[-13,-13],[-15.5,2],[-15,13],[-7,17.6],[0,16.4],[7,17.6],[15,13],[15.5,2],[13,-13]]);dropShadow(L,f,9);parlourFeet(L,[-12,12],15.5,wd);Finish.carved(L,f,[-15.5,-14,31,32],wd,178,{drop:1});
  const s=smooth([[-10.6,-11],[-12.4,2],[-12,10.4],[-5,14],[5,14],[12,10.4],[12.4,2],[10.6,-11]]);Finish.cushion(L,[-12.4,-11,24.8,25],c,206,{path:s,drop:2,tufts:[[0,2]],tuft:7.5});
  const g=L.a.createLinearGradient(0,-12,0,-2);g.addColorStop(0,'rgba(8,3,10,.6)');g.addColorStop(1,'rgba(8,3,10,0)');fill(L,box(-12,-12,24,10),g);
  const b=smooth([[-15,-12],[-16.5,-16.5],[-9,-20.5],[0,-22],[9,-20.5],[16.5,-16.5],[15,-12],[0,-13.4]]);Finish.carved(L,b,[-16.5,-22,33,10],wd.map(v=>v*1.08),238,{drop:7});Finish.cushion(L,[-9.5,-19,19,4.8],c,244,{r:2.2,bulge:.6,drop:false,pipe:false,ink:1});for(const q of[-1,1])Finish.scroll(L,q*14.4,-15.6,3.4,wd,q,q>0?-2.4:-.7,246)}});

registerScenicProp('ottoman',{cat:'parlour',name:'Tufted ottoman',desc:'A round or square stuffed footstool with a fringed skirt and a deep centre button.',params:{...parlourParams,shape:{def:'round',values:['round','square'],desc:'shape'}},
 n:3,box:[72,72],shade:[4,7],foot:[36,36],gallery:[{color:'gold'},{shape:'square',color:'leather',wood:'ebony'}],place:'In front of an armchair or couch, or as an extra low seat. Under one square.',
 make:(L,o)=>{const c=PARLOUR_CLOTH[o.color||'crimson'],sq=o.shape==='square',p=sq?Finish.stuffed(-17,-17,34,34,1.4,6):circle(0,0,18);dropShadow(L,p,10);
  for(let i=0;i<76;i++){const a=i/76*TAU,k=sq?Math.min(1/Math.abs(Math.cos(a)),1/Math.abs(Math.sin(a)),1.28)*17:18;ink(L,line([Math.cos(a)*(k-1.5),Math.sin(a)*(k-1.5)],[Math.cos(a)*(k+2.6),Math.sin(a)*(k+2.6)]),1.1,i%2?'#d0a858':'#9a7436',mat(150,60))}
  Finish.cushion(L,sq?[-17,-17,34,34]:[-18,-18,36,36],c,206,{path:p,drop:2,tufts:sq?[[-7.5,-7.5],[7.5,-7.5],[0,0],[-7.5,7.5],[7.5,7.5]]:[[0,0],...ngon(6,10.5,.3)],tuft:sq?6:5.6})}});

/* --- rugs: woven motifs, laid out from the size so that nothing is stretched --- */
const RUG_TONES={wine:{field:[108,38,42],border:[40,42,66],accent:[204,164,96],second:[62,96,92]},indigo:{field:[42,58,96],border:[112,40,44],accent:[210,180,120],second:[120,142,150]},forest:{field:[48,78,60],border:[92,46,36],accent:[208,170,98],second:[142,150,104]},sand:{field:[178,146,100],border:[112,58,44],accent:[72,58,58],second:[92,112,112]},plum:{field:[78,44,84],border:[40,38,58],accent:[204,160,104],second:[128,92,128]}};
function rugFlower(L,x,y,r,a,b){for(let i=0;i<8;i++){const t=i/8*TAU,q=smooth([[x+Math.cos(t-.3)*r*.45,y+Math.sin(t-.3)*r*.45],[x+Math.cos(t)*r,y+Math.sin(t)*r],[x+Math.cos(t+.3)*r*.45,y+Math.sin(t+.3)*r*.45]]);fill(L,q,i%2?a:b)}fill(L,circle(x,y,r*.34),a);fill(L,circle(x,y,r*.17),b)}
registerScenicProp('ornateRug',{cat:'parlour',name:'Ornate woven rug',desc:'A knotted rug with a flowered border and a medallion, a field of blossoms, or stripes of diamonds; faded where feet have passed, with knotted fringes.',
 params:{w:{def:180,min:80,max:420,desc:'width'},h:{def:120,min:60,max:420,desc:'depth'},tone:{def:'wine',values:Object.keys(RUG_TONES),desc:'colours'},pattern:{def:'medallion',values:['medallion','blossom','diamonds'],desc:'design of the field'}},
 n:1,box:o=>[(o.w||180)+36,(o.h||120)+30],foot:[180,120],shade:[1.5,2.5],gallery:[{tone:'indigo',pattern:'blossom'},{tone:'forest',pattern:'diamonds',w:120,h:180},{tone:'sand',w:120,h:120},{tone:'plum',pattern:'diamonds'}],
 place:'Under tables, before a hearth, beside beds, in front of a couch. Fringes are on the left and right edges. Does not block.',
 make:(L,o)=>{const w=o.w||180,h=o.h||120,T=RUG_TONES[o.tone||'wine'],x=-w/2,y=-h/2,A=rgb(T.accent),S=rgb(T.second),D=rgb(T.border,.62),F=rgb(T.field),b=Math.min(20,Math.min(w,h)*.17);
  const edge=[];const nx=Math.round(w/22),ny=Math.round(h/22);for(let i=0;i<nx;i++)edge.push([x+w*i/nx,y+rr(-.7,.7)]);for(let i=0;i<ny;i++)edge.push([x+w+rr(-.7,.7),y+h*i/ny]);for(let i=0;i<nx;i++)edge.push([x+w-w*i/nx,y+h+rr(-.7,.7)]);for(let i=0;i<ny;i++)edge.push([x+rr(-.7,.7),y+h-h*i/ny]);const p=poly(edge);
  for(let v=y+2;v<y+h-1;v+=2.6)for(const s of[-1,1]){const q=new Path2D(),u=s*w/2;q.moveTo(u-s*2,v);q.quadraticCurveTo(u+s*5,v+rr(-1,1),u+s*rr(8,11),v+rr(-1.6,1.6));ink(L,q,1.35,'rgba(24,14,14,.55)',mat(138));ink(L,q,.8,pick(['#d8c49a','#c4ae82','#e2d2ac']))}
  dropShadow(L,p,5);fill(L,p,rgb(T.border),mat(146,8));
  clipTo(L,p,()=>{
   // border: guard stripes, then flowers joined by a running vine
   for(const[k,c,l]of[[1.6,D,3.2],[b*.24,A,1.3],[b*.86,A,1.3],[b*1.04,D,2.4]])ink(L,box(x+k,y+k,w-2*k,h-2*k),l,c);
   const m=b*.55,run=(ax,ay,bx,by)=>{const len=Math.hypot(bx-ax,by-ay),n=Math.max(2,Math.round(len/(b*1.25))),dx=(bx-ax)/len,dy=(by-ay)/len,q=new Path2D();for(let i=0;i<=n*8;i++){const t=i/(n*8)*len,s=Math.sin(i/8*TAU)*b*.15,v=[ax+dx*t-dy*s,ay+dy*t+dx*s];i?q.lineTo(...v):q.moveTo(...v)}ink(L,q,.9,S);for(let i=0;i<n;i++)rugFlower(L,ax+dx*len*(i+.5)/n,ay+dy*len*(i+.5)/n,b*.23,A,i%2?S:F)};
   run(x+m*2,y+m,x+w-m*2,y+m);run(x+m*2,y+h-m,x+w-m*2,y+h-m);run(x+m,y+m*2,x+m,y+h-m*2);run(x+w-m,y+m*2,x+w-m,y+h-m*2);for(const u of[x+m,x+w-m])for(const v of[y+m,y+h-m])rugFlower(L,u,v,b*.36,A,F);
   const fx=x+b*1.15,fy=y+b*1.15,fw=w-b*2.3,fh=h-b*2.3,field=box(fx,fy,fw,fh);fill(L,field,F,mat(150,8));
   clipTo(L,field,()=>{const kind=o.pattern||'medallion';
    if(kind==='diamonds'){const n=Math.max(2,Math.round(fw/30)),k=Math.max(2,Math.round(fh/30)),cw=fw/n,ch=fh/k;for(let i=0;i<n;i++)for(let j=0;j<k;j++){const u=fx+(i+.5)*cw,v=fy+(j+.5)*ch;[[.5,D],[.42,A],[.35,(i+j)%2?S:rgb(T.border)],[.2,A],[.13,F]].forEach(([r,c])=>fill(L,poly([[u,v-ch*r],[u+cw*r,v],[u,v+ch*r],[u-cw*r,v]]),c))}for(let i=0;i<=n;i++)for(let j=0;j<=k;j++)rugFlower(L,fx+i*cw,fy+j*ch,3.6,A,S)}
    else{const st=kind==='blossom'?24:21,n=Math.max(1,Math.round(fw/st)),k=Math.max(1,Math.round(fh/(st*.8)));for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){const u=fx+(i+(j%2)*.5)*fw/n,v=fy+j*fh/k,r=kind==='blossom'?6.2:3;if(kind==='blossom')for(let a=0;a<4;a++){const t=a/4*TAU+.785,q=new Path2D();q.moveTo(u,v);q.quadraticCurveTo(u+Math.cos(t+.5)*9,v+Math.sin(t+.5)*9,u+Math.cos(t)*13,v+Math.sin(t)*10);ink(L,q,.8,S);fill(L,circle(u+Math.cos(t)*13,v+Math.sin(t)*10,1.3),A)}rugFlower(L,u,v,r,A,(i+j)%2?S:rgb(T.border))}
     if(kind==='medallion'){const rx=fw*.36,ry=fh*.42,lob=(k,n=16)=>smooth(Array.from({length:n*2},(_,i)=>{const a=i/(n*2)*TAU,q=i%2?.9:1.04;return[Math.cos(a)*rx*k*q,Math.sin(a)*ry*k*q]}));for(const s of[-1,1]){fill(L,poly([[s*rx*.9,-ry*.16],[s*rx*1.3,0],[s*rx*.9,ry*.16]]),A);fill(L,poly([[s*rx*.9,-ry*.09],[s*rx*1.2,0],[s*rx*.9,ry*.09]]),rgb(T.border))}
      [[1,A],[.94,rgb(T.border)],[.72,A],[.67,S],[.46,A],[.41,F]].forEach(([k,c])=>fill(L,lob(k),c));const fn=Math.max(12,Math.round((rx+ry)/9)*2);for(let i=0;i<fn;i++){const a=i/fn*TAU;rugFlower(L,Math.cos(a)*rx*.83,Math.sin(a)*ry*.83,Math.min(6.5,ry*.11),A,F);rugFlower(L,Math.cos(a+.13)*rx*.56,Math.sin(a+.13)*ry*.56,Math.min(4.5,ry*.08),rgb(T.border),A)}
      for(let i=0,n=Math.max(8,Math.round(rx/9)*2);i<n;i++){const a=i/n*TAU;fill(L,circle(Math.cos(a)*rx*.31,Math.sin(a)*ry*.31,Math.min(2,ry*.03)),i%2?A:S)}rugFlower(L,0,0,Math.min(rx,ry)*.34,A,rgb(T.border));
      for(const u of[-1,1])for(const v of[-1,1]){const cx=u*fw/2,cy=v*fh/2,r=Math.min(fw,fh)*.24;fill(L,circle(cx,cy,r),A);fill(L,circle(cx,cy,r-1.4),rgb(T.border));fill(L,circle(cx,cy,r*.6),A);fill(L,circle(cx,cy,r*.6-1.2),S);for(let i=0;i<5;i++){const a=(i+.5)/5*TAU/4+Math.atan2(-v,-u)-TAU/8;rugFlower(L,cx+Math.cos(a)*r*.8,cy+Math.sin(a)*r*.8,2.3,A,F)}}}}});
   ink(L,field,1.8,D);
   // the weave: rows of knots, faded bands, worn paths, a little dirt
   for(let v=y;v<y+h;v+=1.5)ink(L,line([x,v],[x+w,v]),.55,'rgba(12,6,10,.17)');for(let i=0;i<w*h/16;i++)fill(L,box(x+R()*w,y+R()*h,rr(1,2.6),.9),R()<.5?'rgba(255,236,206,.10)':'rgba(10,4,10,.15)');
   for(let i=0;i<7;i++){const u=x+R()*w,v=y+R()*h,r=rr(.16,.36)*Math.max(w,h),g=L.a.createRadialGradient(u,v,0,u,v,r),c=i%2?'214,190,150':'14,8,16';g.addColorStop(0,`rgba(${c},.17)`);g.addColorStop(1,`rgba(${c},0)`);L.a.fillStyle=g;L.a.fillRect(x,y,w,h)}
   for(let i=0;i<3;i++){const v=y+R()*h,q=new Path2D();q.moveTo(x-5,v);q.bezierCurveTo(x+w*.3,v+rr(-9,9),x+w*.6,v+rr(-9,9),x+w+5,v+rr(-6,6));ink(L,q,3.6,'rgba(8,4,10,.16)',mat(154,8));L.a.save();L.a.translate(0,-2.4);ink(L,q,1.6,'rgba(255,238,210,.13)');L.a.restore()}});
  Finish.seam(L,p,4,'#0d060c90');Finish.light(L,p,[x,y,w,h],.45);Finish.ink(L,p,1.7)}});
