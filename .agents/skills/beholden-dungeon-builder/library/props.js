/* ============================================================================
   PROPS  (library/props.js): furniture and set dressing, painted around 0,0.
     place(L, 'barrel', x, y, {rot, scale, ...options})
   Add your own with PROPS.name = (L,o) => {...}. See gallery.png for how each looks.
   [golden] = same strokes as the Shadow Temple v1.0 reference.
   ========================================================================== */

/* ---- glass, seen from above ---- */
const arcLine=(x,y,r,a,b)=>{const p=new Path2D();p.arc(x,y,r,a,b);return p};
/* light on glass: a bright crescent on the lit side, a spark, and the light it throws through to the far side */
function glassShine(L,x,y,r,c){
 ink(L,arcLine(x,y,r*.74,.15,1.35),r*.2,rgb(c,1.55).replace('rgb(','rgba(').replace(')',',.6)'));
 ink(L,arcLine(x,y,r*.72,-2.75,-1.85),r*.17,'#ffffffd0');
 fill(L,circle(x-r*.2,y-r*.76,r*.08),'#ffffffd0');
}
/* a stoppered vessel from above: glass wall, liquid, neck and stopper. stop: cork, wax, glass or none (open) */
function vial(L,x,y,r,c,{stop='cork',glow=0,liquid=.8}={}){
 dropShadow(L,circle(x,y,r),r*.7);
 fill(L,circle(x,y,r),rgb(c,.42),mat(186,225,glow*.4|0));
 const g=L.a.createRadialGradient(x+r*.25,y+r*.3,r*.05,x,y,r*liquid);g.addColorStop(0,rgb(c,1.4));g.addColorStop(.65,rgb(c));g.addColorStop(1,rgb(c,.62));
 fill(L,circle(x,y,r*liquid),g,mat(205,235,glow));
 ink(L,circle(x,y,r*liquid),.7,'#0a060c66');glassShine(L,x,y,r,c);ink(L,circle(x,y,r),Math.max(1.3,r*.16));
 const n=r*.42;fill(L,circle(x,y,n+r*.1),rgb(c,.5),mat(226,235));ink(L,circle(x,y,n+r*.1),1);
 if(stop==='none'){fill(L,circle(x,y,n*.72),'#0c0810',mat(120,160));ink(L,arcLine(x,y,n,-2.8,-1.4),.9,'#ffffffb0');return}
 const k={cork:[178,134,86],wax:[164,40,38],glass:[214,232,236]}[stop];
 fill(L,circle(x,y,n),rgb(k),mat(240,stop==='cork'?20:180));
 if(stop==='cork')for(let i=0;i<4;i++)fill(L,circle(x+rr(-n,n)*.55,y+rr(-n,n)*.55,rr(.35,.7)),'#5a3a1cb0');
 else ink(L,arcLine(x,y,n*.55,-2.9,-1.3),n*.28,'#ffffff90');
 ink(L,circle(x,y,n),1);
}
/* a bottle lying on its side, neck to the right; l is its whole length */
function lyingBottle(L,l,r,c,{label=true,full=.6,cork=true}={}){
 const h=l/2,p=new Path2D();p.moveTo(-h+r*.4,-r);p.lineTo(h*.22,-r);p.bezierCurveTo(h*.5,-r,h*.48,-r*.38,h*.66,-r*.36);p.lineTo(h,-r*.36);p.lineTo(h,r*.36);p.lineTo(h*.66,r*.36);p.bezierCurveTo(h*.48,r*.38,h*.5,r,h*.22,r);p.lineTo(-h+r*.4,r);p.quadraticCurveTo(-h-r*.1,0,-h+r*.4,-r);p.closePath();
 dropShadow(L,p,r*.8);const g=L.a.createLinearGradient(0,-r,0,r);g.addColorStop(0,rgb(c,.75));g.addColorStop(.35,rgb(c,1.25));g.addColorStop(1,rgb(c,.5));fill(L,p,g,mat(196,230));
 clipTo(L,p,()=>{if(full)fill(L,box(-h,r*(1-full*1.4),l*.72,r*2),rgb(c,.45),null);if(label){const q=box(-h*.52,-r,h*.55,r*2);fill(L,q,'#e2d3a8',mat(190,20));ink(L,q,.8,'#5a432888');for(const y of[-.35,0,.35])ink(L,line([-h*.42,y*r],[-h*.08,y*r]),.7,'#5a4328b0')}});
 ink(L,line([-h*.75,-r*.55],[h*.2,-r*.55]),r*.2,'#ffffffa8');ink(L,p,1.4);
 fill(L,box(h*.86,-r*.46,h*.12,r*.92,.6),rgb(c,1.1),mat(214,220));ink(L,box(h*.86,-r*.46,h*.12,r*.92,.6),.9);
 if(cork){const q=box(h,-r*.28,r*.55,r*.56,.6);fill(L,q,'#b48a58',mat(210));ink(L,q,.9)}
}
/* [golden] carved stone tablet with unreadable runes */
PROPS.plaque=(L,o)=>{const w=o.w||232,h=o.h||50,t=box(-w/2,-h/2,w,h,5);dropShadow(L,t);stone(L,t,-w/2,-h/2,w,h,o.color||[120,108,132],{top:176,shine:50,hatch:8});bronze(L,box(-w/2+5,-h/2+5,w-10,h-10,3),3,200);
 for(let r=0;r<(o.rows||2);r++)for(let x=-w/2+20;x<w/2-20;x+=rr(9,15)){const y=-h/2+16+r*15;ink(L,line([x,y-4],[x+rr(-3,3),y+4]),2,'#1a1120',mat(110));if(R()<.6)ink(L,line([x-3,y+rr(-4,4)],[x+5,y+rr(-4,4)]),1.6,'#1a1120',mat(110))}};
/* [golden] stone coffin, 1 x 2 squares */
PROPS.sarcophagus=L=>{const b=box(-33,-62,66,124,6);dropShadow(L,b,20);stone(L,b,-33,-62,66,124,[128,114,112],{top:178,ink:3});ink(L,box(-26,-55,52,110,5),2,'#1a1218',mat(120));
 const lid=smooth([[-19,-36],[0,-50],[19,-36],[23,-10],[15,46],[0,53],[-15,46],[-23,-10]]);stone(L,lid,-27,-52,54,108,[150,134,122],{top:212,hatch:5});
 const f=smooth([[-8,-40],[0,-45],[8,-40],[9,-29],[0,-21],[-9,-29]]);stone(L,f,-11,-46,22,26,[172,152,130],{top:235,hatch:1});
 ink(L,line([-15,-6],[13,8]),3,'#1d141c',mat(150));ink(L,line([15,-6],[-13,8]),3,'#1d141c',mat(150));ink(L,line([0,10],[0,44]),2,'#1d141c',mat(150));
 crack(L,-21+rr(0,30),rr(-2,38),34)};
/* [golden at default size] fringed rug */
PROPS.rug=(L,o)=>{if(L.reuse)return plainRug(L,o);const w=o.w||74,h=o.h||76,g=o.trim||'#c8954e',p=slab(-w/2,-h/2,w,h,2.5,3);dropShadow(L,p,8);cloth(L,p,-w/2,-h/2,w,h,o.color||[112,40,72],Math.round(190*w*h/5624));
 ink(L,box(-w/2+7,-h/2+7,w-14,h-14,2),2.4,g);ink(L,smooth([[0,-h*.316],[w*.284,0],[0,h*.316],[-w*.284,0]]),2,g);fill(L,circle(0,0,6),g);ink(L,p,2.4);
 for(let x=-w/2+4;x<w/2;x+=6){ink(L,line([x,-h/2],[x+rr(-1,1),-h/2-7]),1.4,'#b08a5a');ink(L,line([x,h/2],[x+rr(-1,1),h/2+7]),1.4,'#b08a5a')}};
/* the plain rug as maps draw it now: a flat weave with a striped band at each fringed end. PROPS.rug above stays as the reference draws it */
function plainRug(L,o={}){const w=o.w||74,h=o.h||76,c=Array.isArray(o.color)?o.color:[112,40,72],g=o.trim||'#c8954e',X=-w/2,Y=-h/2,b=Math.max(8,Math.min(20,h*.15)),p=slab(X,Y,w,h,1.2,2);
 for(const s of[-1,1]){const n=Math.round(w/6.4);for(let i=0;i<n;i++){const x=X+(i+.5)*w/n,y=s*h/2,q=line([x,y],[x+rr(-1.4,1.4),y+s*rr(6.6,8.6)]);ink(L,q,3.6,INK,mat(118));ink(L,q,2,'#d2ac76',mat(126,8))}}
 dropShadow(L,p,5);fill(L,p,rgb(c),mat(140,6));
 clipTo(L,p,()=>{const A=new Path2D(),B=new Path2D();for(let y=Y+2;y<-Y;y+=2.6)for(let x=X-rr(0,14);x<-X;x+=rr(11,24)){const q=R()<.5?A:B;q.moveTo(x,y);q.lineTo(x+rr(5,11),y)}ink(L,A,.9,'rgba(12,4,12,.3)');ink(L,B,.9,'rgba(255,226,184,.17)');
  for(const s of[-1,1]){const y0=s<0?Y:-Y-b;fill(L,box(X,y0,w,b),rgb(c,.62));const n=Math.max(4,Math.round(w/(b*.9))),e=w/n,z=[];for(let i=0;i<=n*2;i++)z.push([X+i*e/2,y0+b*(i%2?.26:.74)]);ink(L,line(...z),2.1,g);for(let i=0;i<n;i++){fill(L,circle(X+(i+.5)*e,y0+b*.68,1.3),'#ecdcb6');fill(L,circle(X+i*e,y0+b*.32,1.3),'#ecdcb6')}
   for(const[d,t]of[[0,2.6],[4.2,1.2]])ink(L,line([X,s*(h/2-b-d)],[-X,s*(h/2-b-d)]),t,g)}
  // a scatter of small woven lozenges, and the paler wear of feet through the middle
  const fh=h-2*b-14,nx=Math.max(1,Math.round((w-14)/30)),ny=Math.max(1,Math.round(fh/24));if(fh>10)for(let j=0;j<ny;j++)for(let i=0;i<nx+(j%2?-1:0)||(nx===1&&!i);i++){const x=X+w*(i+(j%2&&nx>1?1:.5))/nx,y=-fh/2+fh*(j+.5)/ny,r=4.2;fill(L,poly([[x,y-r],[x+r*.8,y],[x,y+r],[x-r*.8,y]]),g);fill(L,poly([[x,y-r*.45],[x+r*.36,y],[x,y+r*.45],[x-r*.36,y]]),rgb(c,.62))}
  fill(L,smooth(ngon(11,w*.26,R(),h*.24).map(v=>[v[0]*rr(.8,1.15),v[1]*rr(.8,1.15)])),'rgba(255,232,200,.09)');for(const s of[-1,1])ink(L,line([s*(w/2-2.4),Y],[s*(w/2-2.4),-Y]),2.4,rgb(c,.62))});
 ink(L,p,2.1)}
/* [golden] clay urn from above */
PROPS.urn=(L,o)=>{const r=o.r||20,c=o.color||[150,84,52];dropShadow(L,circle(0,0,r));stone(L,circle(0,0,r),-r,-r,r*2,r*2,c,{top:190,ink:2.6,hatch:2,shine:90});fill(L,circle(0,0,r*.58),'#120b10',mat(60));ink(L,circle(0,0,r*.62),3.4,rgb(c,1.25),mat(215,110));ink(L,circle(0,0,r*.8),1.2,'#1a1014')};
/* [golden] scatter of broken stone */
PROPS.rubble=(L,o)=>{for(let i=0;i<(o.n||7);i++){const r=rr(4,12),x=rr(-30,30),y=rr(-20,20),p=smooth(Array.from({length:6},(_,k)=>{const t=k/6*TAU;return[x+Math.cos(t)*r*rr(.8,1.3),y+Math.sin(t)*r*rr(.7,1.1)]}));dropShadow(L,p,6);stone(L,p,x-r,y-r,r*2,r*2,pick(o.tone||TONE.floor),{top:165,hatch:0})}};
/* the same cluster as reusable artwork: run wax with drips, a hollow at each wick. Wicks stay where the painter below has them */
function inkCandles(L){const at0=[[0,0,7],[13,5,5.5],[-11,8,5],[4,14,4.5]];
 for(const[x,y,r]of at0){const p=smooth(ngon(11,r*1.5,R()).map((v,i)=>[x+v[0]*(i%2?rr(.82,.95):rr(1.05,1.3)),y+v[1]*(i%2?rr(.82,.95):rr(1.05,1.3))]));Inked.body(L,p,[214,190,142],150,{d:1.2,ink:1.5,drop:4,shine:70})}
 for(const[x,y,r]of at0){const p=circle(x,y,r);Inked.body(L,p,[246,228,184],204,{d:r*.2,ink:1.6,drop:6,shine:60});for(let i=0;i<3;i++){const a=rr(0,TAU);Inked.lens(L,x+Math.cos(a)*r*.96,y+Math.sin(a)*r*.96,a,r*.75,r*.2,'#fff3cc','#8a6a3c',.7,190)}fill(L,circle(x,y,r*.6),'#ffd982',mat(196,120,120));ink(L,circle(x,y,r*.6),.9,'#b0803c');fill(L,circle(x,y,r*.34),'#ffefb4',mat(196,60,200));fill(L,circle(x,y,1.5),'#fffbe6',mat(190,0,255));fill(L,circle(x+.3,y+.4,.6),'#4a2410')}}
/* [golden] cluster of candles. Add candleGlow(x,y,t) in fx */
PROPS.candles=L=>{for(const[x,y,r]of[[0,0,7],[13,5,5.5],[-11,8,5],[4,14,4.5]]){dropShadow(L,circle(x,y,r),7);fill(L,smooth([[x-r*1.5,y],[x,y-r*1.2],[x+r*1.6,y],[x,y+r*1.5]]),'#b9a27c',mat(150));fill(L,circle(x,y,r),'#f0dcae',mat(185,40,120));ink(L,circle(x,y,r),1.8);fill(L,circle(x,y,1.8),'#fff3c0',mat(190,0,255))}};
/* [golden] wall torch bracket. Add flame() in fx and a light */
PROPS.torch=L=>{dropShadow(L,circle(0,0,15),12);fill(L,circle(0,0,15),rgb(TONE.bronze,.55),mat(200,160));ink(L,circle(0,0,15),2.6);bronze(L,circle(0,0,12),3.4,220);fill(L,circle(0,0,8),'#ff9a3a',mat(120,0,255))};
/* [golden] corner cobweb; rot turns it to face the corner */
PROPS.cobweb=L=>{for(let i=0;i<5;i++){const t=i*TAU/16;ink(L,line([0,0],[Math.cos(t)*38,Math.sin(t)*38]),.8,'#e8e0f04a')}for(const r of[14,24,34])ink(L,line(...Array.from({length:5},(_,i)=>{const t=i*TAU/16;return[Math.cos(t)*r,Math.sin(t)*r]})),.7,'#e8e0f040')};

/* ---- furniture and storage ------------------------------------------------- */
PROPS.barrel=(L,o)=>{const r=o.r||24,c=o.color||pick(TONE.wood);dropShadow(L,circle(0,0,r));fill(L,circle(0,0,r),rgb(c,.6),mat(185,40));clipTo(L,circle(0,0,r-3),()=>{const n=6;for(let i=0;i<n;i++){const w=r*2/n,q=[-r+i*w,-r,w-1,r*2];wood(L,box(...q),...q,c,{top:178,ink:1.6})}});iron(L,circle(0,0,r-2),4.5,215);ink(L,circle(0,0,r+.5),2.4);fill(L,circle(r*.35,-r*.1,3),'#140c08',mat(80))};
/* barrel lying on its side, long axis horizontal */
PROPS.barrelSide=(L,o)=>{const c=o.color||pick(TONE.wood),p=smooth([[-36,-18],[0,-27],[36,-18],[39,0],[36,18],[0,27],[-36,18],[-39,0]]);dropShadow(L,p);fill(L,p,rgb(c,.6),mat(150));clipTo(L,p,()=>{for(let i=0;i<7;i++){const h=54/7,q=[-40,-27+i*h,80,h-.6];wood(L,box(...q),...q,c,{top:205-Math.abs(i-3)*24,ink:1.5})}});for(const x of[-25,-9,9,25]){const h=Math.abs(x)>20?20.5:24.5;iron(L,line([x,-h],[x+2,0],[x,h]),4,215)}ink(L,p,2.8)};
PROPS.crate=(L,o)=>{const s=o.size||50,h=s/2,c=o.color||pick(TONE.wood),b=box(-h,-h,s,s,2);dropShadow(L,b);fill(L,b,'#1a0f0a',mat(150));for(let i=0;i<4;i++){const w=(s-12)/4,q=[-h+6+i*w,-h+6,w-1,s-12];wood(L,box(...q),...q,c,{top:176,ink:1.6})}for(const q of[[-h,-h,s,8],[-h,h-8,s,8],[-h,-h,8,s],[h-8,-h,8,s]])wood(L,slab(...q,.6,2),...q,c.map(v=>v*1.12),{top:205,ink:1.9});at(L,0,0,()=>{const l=s*1.2,q=[-l/2,-4,l,8];clipTo(L,box(...q),()=>wood(L,box(...q),...q,c.map(v=>v*1.1),{top:200,ink:1.9}))},TAU/8);for(const x of[-1,1])for(const y of[-1,1])fill(L,circle(x*(h-4),y*(h-4),2),'#c9ccd6',mat(230,220))};
PROPS.chest=(L,o)=>{const c=o.color||[128,72,40],b=box(-32,-21,64,42,5);dropShadow(L,b);for(let i=0;i<4;i++){const q=[-32,-21+i*10.5,64,10];wood(L,box(...q,2),...q,c,{top:200-Math.abs(i-1.5)*20,ink:1.8})}for(const x of[-25,0,25])bronze(L,line([x,-20],[x,20]),5,225);ink(L,b,3);const k=box(-7,12,14,13,2);fill(L,k,rgb(TONE.gold),mat(240,230));ink(L,k,2);fill(L,circle(0,18,2.2),'#140c08',mat(120))};
/* round table; set n for plates and mugs */
PROPS.roundTable=(L,o)=>{const r=o.r||52,c=o.color||pick(TONE.wood);dropShadow(L,circle(0,0,r),20);clipTo(L,circle(0,0,r),()=>{const n=7;for(let i=0;i<n;i++){const w=r*2/n,q=[-r,-r+i*w,r*2,w-.8];wood(L,box(...q),...q,c,{top:188,ink:1.6})}});wood(L,(()=>{const p=circle(0,0,r);p.arc(0,0,r-7,0,TAU,true);return p})(),-r,-r,r*2,r*2,c.map(v=>v*.82),{top:198,knots:0,ink:1.8});ink(L,circle(0,0,r),3);tableware(L,()=>{const t=R()*TAU,q=r*rr(.3,.68);return[Math.cos(t)*q,Math.sin(t)*q]},o.n??4)};
PROPS.longTable=(L,o)=>{const w=o.w||180,h=o.h||60,c=o.color||pick(TONE.wood),b=box(-w/2,-h/2,w,h,4);dropShadow(L,b,20);for(let i=0;i<4;i++){const t=h/4,q=[-w/2,-h/2+i*t,w,t-.8];wood(L,slab(...q,.6,2),...q,c,{top:188,ink:1.8})}for(const s of[-1,1]){const q=[s*(w/2-9)-5,-h/2,10,h];wood(L,box(...q),...q,c.map(v=>v*.8),{top:198,ink:1.8})}ink(L,b,3);if(o.cloth){const q=[-w*.36,-h/2-5,w*.72,h+10];cloth(L,slab(...q,1.5,3),...q,o.cloth,260);ink(L,box(...q,3),2.2);ink(L,box(q[0]+6,q[1]+6,q[2]-12,q[3]-12,2),1.8,'#e0b96a')}tableware(L,()=>[rr(-w*.42,w*.42),rr(-h*.3,h*.3)],o.n??5)};
/* n places on a table: a plate with its knife, a bowl, a mug or a candle, never on top of each other (library/food.js) */
function tableware(L,pos,n){const put=[];for(let i=0;i<n;i++){let p,k=0;do p=pos();while(k++<14&&put.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<21));if(k>14)continue;put.push(p);const t=i===1&&n>3?1:R();
 at(L,...p,()=>{if(t<.42){Food.plate(L,8.6);at(L,11,0,()=>R()<.5?Food.knife(L,12):Food.fork(L,11),TAU/4+rr(-.15,.15))}else if(t<.58)Food.bowl(L,6.4);else if(t<.86)Food.mug(L,5.4,pick(['ale','ale','wine','empty']));else Food.candle(L,5.4)},R()*TAU)}}
PROPS.stool=(L,o)=>{const c=o.color||pick(TONE.wood),s=R()*TAU;for(let i=0;i<4;i++){const a=s+i*TAU/4,p=circle(Math.cos(a)*12.6,Math.sin(a)*12.6,3);dropShadow(L,p,4);fill(L,p,rgb(c,.55),mat(140,20));ink(L,p,1.4)}
 dropShadow(L,circle(0,0,14),8);at(L,0,0,()=>clipTo(L,circle(0,0,14),()=>{for(let i=0;i<3;i++){const q=[-14,-14+i*28/3,28,28/3-.4];wood(L,box(...q),...q,c,{top:188,knots:.3,ink:1.1})}}),s+.4);
 const g=L.a.createRadialGradient(-2,-2,1,0,0,14);g.addColorStop(0,'#ffe2b03c');g.addColorStop(.6,'#ffe2b000');g.addColorStop(1,'#0c060866');fill(L,circle(0,0,14),g);
 for(let i=0;i<4;i++){const a=s+i*TAU/4;fill(L,circle(Math.cos(a)*9.6,Math.sin(a)*9.6,1.3),'#1c0f0a',mat(150,120))}
 ink(L,arcLine(0,0,12.3,-2.9,-1.4),1.1,'#ffe6bd70');ink(L,circle(0,0,14),2.1)};
/* chair facing down (its back is at the top) */
PROPS.chair=(L,o)=>{const c=o.color||pick(TONE.wood),seat=poly([[-13,-12],[13,-12],[15.5,13.4],[13.6,15.6],[-13.6,15.6],[-15.5,13.4]]);dropShadow(L,seat,9);
 for(const x of[-14,14]){const p=circle(x,14.4,3);fill(L,p,rgb(c,.72),mat(150,30));ink(L,p,1.4)}
 clipTo(L,seat,()=>{for(let i=0;i<3;i++){const q=[-16+i*10.7,-13,10.5,30];wood(L,box(...q,.6),...q,c.map(v=>v*[1.1,1.16,1.08][i]),{top:172,ink:1.2,knots:.2})}
  // shade under the backrest
  fill(L,box(-17,-13,34,5),'rgba(24,8,16,.42)')});ink(L,seat,2);ink(L,line([-12.6,13],[12.6,13]),1,'#ffe6bd80');
 for(const x of[-9.5,-3.2,3.2,9.5])Inked.rod(L,line([x,-10],[x*1.06,-15.5]),2,c,196,{k:.7});
 const b=new Path2D();b.moveTo(-17.4,-12.4);b.quadraticCurveTo(0,-19,17.4,-12.4);b.lineTo(18.4,-18);b.quadraticCurveTo(0,-26,-18.4,-18);b.closePath();dropShadow(L,b,7);wood(L,b,-19,-26,38,14,c.map(v=>v*1.2),{top:226,ink:2,knots:0});
 for(const s of[-1,1]){const p=circle(s*16.8,-15.4,3.1);Inked.body(L,p,c.map(v=>v*1.24),240,{d:.7,ink:1.4,drop:0})}};
/* shelf seen from above, books facing down */
PROPS.bookshelf=(L,o)=>{const w=o.w||150,c=o.color||pick(TONE.darkwood),b=box(-w/2,-17,w,34,2);dropShadow(L,b);fill(L,b,'#120a08',mat(120));let x=-w/2+6;while(x<w/2-10){const t=rr(5,11),h=rr(17,24);if(R()<.08){x+=t;continue}const k=pick([[136,42,38],[46,74,104],[62,92,56],[150,112,52],[92,56,108],[122,74,44]]),q=box(x,13-h,t-1,h,1);fill(L,q,rgb(k,rr(.8,1.1)),mat(185,40));ink(L,q,1.3);ink(L,line([x+1.5,13-h*.72],[x+t-2.5,13-h*.72]),1.3,'#e6c47a');x+=t}for(const q of[[-w/2,-17,w,7],[-w/2,-17,6,34],[w/2-6,-17,6,34]])wood(L,box(...q),...q,c.map(v=>v*1.2),{top:215,ink:2});ink(L,b,2.6)};
/* bed, head at the top, 1 x 2 squares */
PROPS.bed=(L,o)=>{const b=box(-33,-58,66,116,4);dropShadow(L,b,18);wood(L,b,-33,-58,66,116,pick(TONE.wood),{top:170,ink:3});fill(L,box(-28,-50,56,102,5),'#d8ceb8',mat(185));ink(L,box(-28,-50,56,102,5),1.8);const p=smooth([[-21,-46],[0,-48],[21,-46],[23,-34],[20,-25],[0,-23],[-20,-25],[-23,-34]]);fill(L,p,'#efe7d4',mat(220));ink(L,p,1.8);const q=slab(-30,-14,60,68,2,5);cloth(L,q,-30,-14,60,68,o.color||[122,44,48],240);for(let i=0;i<(L.inked?0:5);i++)ink(L,line([rr(-26,20),rr(-6,44)],[rr(-20,26),rr(-2,50)]),1.6,'#0000004d',mat(120));ink(L,q,2.2);const f=slab(-30,-18,60,13,1.5,4);fill(L,f,'#e8dcc2',mat(205));ink(L,f,1.8);wood(L,box(-35,-62,70,9,3),-35,-62,70,9,pick(TONE.wood),{top:225,ink:2.4})};
PROPS.sack=(L,o)=>{const c=o.color||[158,128,84],p=smooth([[-17,-12],[-6,-20],[7,-19],[18,-12],[20,3],[14,17],[0,20],[-13,18],[-20,6]]);dropShadow(L,p,10);
 const g=L.a.createRadialGradient(-5,-6,2,0,0,23);g.addColorStop(0,rgb(c,1.16));g.addColorStop(.6,rgb(c));g.addColorStop(1,rgb(c,.55));cloth(L,p,-22,-22,44,44,c,40);fill(L,p,g);
 const m=L.m.createRadialGradient(0,0,3,0,0,22);m.addColorStop(0,mat(196));m.addColorStop(1,mat(112));fill(L,p,null,m);
 clipTo(L,p,()=>{for(let i=-22;i<22;i+=2.6){ink(L,line([i,-22],[i+3,22]),.45,'#3a240c40');ink(L,line([-22,i],[22,i+2]),.45,'#ffe9bd22')}
  for(let i=0;i<13;i++){const a=i/13*TAU+rr(-.15,.15),l=rr(12,19),b=rr(-.18,.18),f=line([Math.cos(a)*6,Math.sin(a)*6],[Math.cos(a+b*.5)*l*.6,Math.sin(a+b*.5)*l*.6],[Math.cos(a+b)*l,Math.sin(a+b)*l]);ink(L,f,1.7,'#2a180a70',mat(130));at(L,1.1,1.1,()=>ink(L,f,.8,'#ffeac040'))}});
 if(R()<.45){const q=box(4,5,9,8,1);fill(L,q,rgb(c,.74),mat(160));ink(L,q,.9,'#2a180aaa');for(const[x,y]of[[4,7],[4,11],[13,7],[13,11],[7,5],[10,5],[7,13],[10,13]])ink(L,line([x-1.1,y-1.1],[x+1.1,y+1.1]),.8,'#e0c58c')}
 ink(L,p,2.2);
 const n=smooth(ngon(11,9.5,R()).map((v,i)=>[v[0]*(i%2?.66:1.06),v[1]*(i%2?.66:1.06)]));dropShadow(L,n,4);fill(L,n,rgb(c,1.12),mat(222));ink(L,n,1.5);for(let i=0;i<7;i++){const a=i/7*TAU;ink(L,line([Math.cos(a)*2.5,Math.sin(a)*2.5],[Math.cos(a)*7,Math.sin(a)*7]),.9,'#3a240c99')}
 ink(L,circle(0,0,4.4),3.2,INK,mat(210));ink(L,circle(0,0,4.4),1.9,'#a9814a',mat(232));ink(L,line([4,2],[9,6],[8,10]),2.6,INK);ink(L,line([4,2],[9,6],[8,10]),1.4,'#a9814a',mat(226));fill(L,circle(0,0,2.4),'#3a2614',mat(150))};
PROPS.bones=(L,o)=>{const bone=(x,y,r,l)=>at(L,x,y,()=>{const p=smooth([[-l,-2],[-l-4,-5],[-l-5,0],[-l-4,5],[-l,2],[l,2],[l+4,5],[l+5,0],[l+4,-5],[l,-2]]);fill(L,p,'#d8cba8',mat(185,40));ink(L,p,1.6)},r);for(let i=0;i<(o.n||5);i++)bone(rr(-22,22),rr(-14,16),R()*TAU,rr(6,13));if(o.skull!==false){const p=smooth([[-9,-6],[0,-12],[9,-6],[9,3],[5,8],[4,12],[-4,12],[-5,8],[-9,3]]);dropShadow(L,p,5);fill(L,p,'#e6dab8',mat(220,50));ink(L,p,1.9);for(const x of[-4,4]){fill(L,circle(x,0,2.6),'#140c10',mat(100))}fill(L,poly([[0,4],[-1.5,7],[1.5,7]]),'#140c10')}};
PROPS.papers=(L,o)=>{for(let i=0;i<(o.n||4);i++)at(L,rr(-22,22),rr(-16,16),()=>{const p=slab(-9,-12,18,24,.8,1);dropShadow(L,p,3);fill(L,p,pick(['#e3d3a6','#d8c594','#ebdfba']),mat(150));ink(L,p,1.4);for(let y=-8;y<9;y+=3.4)ink(L,line([-6,y],[rr(0,6),y]),.9,'#4a351f99')},R()*TAU)};
/* bush or fern clump */
PROPS.bush=(L,o)=>{const r=o.r||34,c=o.color||[74,120,70];dropShadow(L,circle(0,0,r*.9),12);leafCrown(L,r*1.06,c,{leaf:o.leaf||r*.3})}
/* loose rock for caves, hillsides and woods */
PROPS.rock=(L,o)=>{const r=o.r||rr(18,28),c=pick(o.tone||TONE.rock),n=9,q=ngon(n,r,R(),r*rr(.7,.9)).map(v=>[v[0]+rr(-3,3),v[1]+rr(-3,3)]),p=smooth(q);dropShadow(L,p,10);stone(L,p,-r,-r,2*r,2*r,c,{top:rr(120,140),ink:2.2,shine:40});
 /* broken faces: a high top plane, sides that turn toward or away from the light */
 const cx=-r*.1,cy=-r*.12,t=q.map(v=>[cx+v[0]*rr(.42,.6),cy+v[1]*rr(.42,.6)]);
 clipTo(L,p,()=>{for(let i=0;i<n;i++){const a=q[i],b=q[(i+1)%n],k=(a[0]+b[0]+(a[1]+b[1])*1.3)/(r*3);fill(L,poly([a,b,t[(i+1)%n],t[i]]),k>0?`rgba(10,6,14,${Math.min(.5,k*.55).toFixed(2)})`:`rgba(255,236,206,${Math.min(.24,-k*.26).toFixed(2)})`)
   if(i%2)ink(L,line(t[i],[lerp(t[i][0],a[0],.8),lerp(t[i][1],a[1],.8)]),1,'#0c0810a0',mat(96))}
  const top=poly(t);fill(L,top,'#ffeed01c',mat(186,46));ink(L,top,1.1,'#0c081078');at(L,1,1.1,()=>ink(L,top,.8,'#fff0d23a'));
  if(r>12)crack(L,t[2][0]*.6,t[2][1]*.6,r*.7,undefined,1.1);
  for(let i=0;i<r*.6;i++)fill(L,circle(rr(-r,r),rr(-r,r),rr(.4,1.1)),R()<.5?'#0a060c55':'#ffeed030')});ink(L,p,2.2)};
PROPS.mushrooms=(L,o)=>{const c=o.color||[70,190,180],glow=o.glow??170,caps=Array.from({length:o.n||5},()=>[rr(-20,20),rr(-14,14),rr(5,12)]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
 for(const[x,y,r]of caps){const lean=rr(-.35,.35),p=smooth(ngon(12,r,R(),r*rr(.9,1)).map(v=>[x+v[0]*rr(.94,1.06),y+v[1]*rr(.94,1.06)])),stem=line([x+lean*r,y+r*.3],[x+lean*r*1.5,y+r*1.28]);
  dropShadow(L,p,6);ink(L,stem,r*.42+2,INK,mat(130));ink(L,stem,r*.42,'#cfc4a8',mat(160,20,glow*.15|0));
  fill(L,p,rgb(c,.38),mat(168,30,glow*.35|0));clipTo(L,p,()=>{for(let i=0;i<22;i++){const a=i/22*TAU;ink(L,line([x+Math.cos(a)*r*.6,y+Math.sin(a)*r*.6],[x+Math.cos(a)*r*1.1,y+Math.sin(a)*r*1.1]),.7,rgb(c,.85))}});
  const tx=x-r*.05,ty=y-r*.09,t=smooth(ngon(12,r*.86,R(),r*.82).map(v=>[tx+v[0]*rr(.96,1.04),ty+v[1]*rr(.96,1.04)])),g=L.a.createRadialGradient(x-r*.3,y-r*.38,r*.06,tx,ty,r*.92);
  g.addColorStop(0,rgb(c.map(v=>v+(255-v)*.62)));g.addColorStop(.34,rgb(c,1.12));g.addColorStop(.78,rgb(c,.72));g.addColorStop(1,rgb(c,.46));fill(L,t,g,mat(214,70,glow));
  clipTo(L,t,()=>{const s=R()*TAU;for(let k=0;k<6;k++){const a=s+k*TAU/6+rr(-.25,.25),d=r*(k?rr(.34,.68):.08),q=r*rr(.07,.15);fill(L,smooth(ngon(6,q,R(),q*.75).map(v=>[tx+Math.cos(a)*d+v[0],ty+Math.sin(a)*d+v[1]])),'#f4fff4d8',mat(228,20,Math.min(255,glow*1.3|0)))}});
  ink(L,t,.9,rgb(c,.3));ink(L,p,1.6)}};
/* stone statue or gargoyle head, looking down. Its eyes glow through the sprite glow option when used as a sprite */
PROPS.gargoyle=(L,o)=>{const c=o.color||[120,114,122],b=slab(-30,-28,60,56,1.5,8);dropShadow(L,b,16);stone(L,b,-30,-28,60,56,c.map(v=>v*.8),{top:160,ink:3});for(const s of[-1,1]){const p=smooth([[s*9,-14],[s*20,-27],[s*31,-24],[s*25,-12],[s*15,-2]]);stone(L,p,s>0?8:-32,-28,24,26,c.map(v=>v*1.05),{top:225,hatch:1,ink:2.4})}const h=smooth([[-15,-15],[0,-20],[15,-15],[19,0],[12,14],[6,25],[-6,25],[-12,14],[-19,0]]);stone(L,h,-20,-20,40,46,c,{top:215,hatch:3,ink:2.6});const e=o.eyes||'#7fe8ff';for(const s of[-1,1]){const p=poly([[s*3.5,3],[s*13,-4],[s*12,3],[s*6,6]]);ink(L,p,4,INK,mat(120));fill(L,p,e,mat(170,60,255))}ink(L,line([-5,-8],[0,-3],[5,-8]),2,'#140e16',mat(150));fill(L,smooth([[-7,13],[0,11],[7,13],[4,20],[-4,20]]),'#0d090e',mat(80))};

/* ---- reusable: on a large floor (or with reuse:true) place() takes these from a few painted variants (engine/reuse.js) ---- */
reusableProp('rug',{n:2,box:o=>[(o.w||74)+44,(o.h||76)+52],make:(L,o)=>plainRug(L,o)});
reusableProp('rock',{n:8,box:96,turn:TAU,vary:.15,mirror:true});reusableProp('rubble',{box:110,turn:TAU});reusableProp('bones',{box:100,turn:TAU});reusableProp('urn',{box:92,turn:TAU,sizeBy:['r',20,20]});
reusableProp('candles',{box:70,n:4,make:L=>inkCandles(L)});reusableProp('torch',{box:80,n:3});reusableProp('mushrooms',{box:96,turn:TAU,n:8});reusableProp('bush',{box:120,turn:TAU,sizeBy:['r',34,34]});
reusableProp('barrel',{box:104,turn:.5,sizeBy:['r',24,24]});reusableProp('barrelSide',{box:[140,112],n:4});reusableProp('crate',{box:120,n:4,sizeBy:['size',50,50]});
reusableProp('sack',{box:96,turn:.6,n:4});reusableProp('stool',{box:76,turn:TAU,n:4});reusableProp('chair',{box:84,n:4});reusableProp('papers',{box:110,turn:TAU,n:4});
