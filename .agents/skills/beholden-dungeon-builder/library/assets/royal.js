/* ============================================================================
   THRONE ROOMS  (library/assets/royal.js)
   Seats of power and their furniture, seen from straight above. Everything faces
   the bottom of the artwork. CLOTH comes from religious.js. 60 units = 5 ft.
   ========================================================================== */
const ROYAL_METAL={gold:TONE.gold,silver:TONE.silver,iron:TONE.iron};
const ROYAL_CHARGES={
 crown:()=>poly([[-15,9],[-17,-8],[-9,-1],[0,-13],[9,-1],[17,-8],[15,9]]),
 tower:()=>poly([[-11,14],[-11,-4],[-15,-4],[-15,-13],[-9,-13],[-9,-9],[-3,-9],[-3,-13],[3,-13],[3,-9],[9,-9],[9,-13],[15,-13],[15,-4],[11,-4],[11,14],[4,14],[4,5],[-4,5],[-4,14]]),
 sword:()=>poly([[-2.6,-16],[2.6,-16],[2.6,-9],[11,-9],[11,-5],[3,-5],[3,13],[0,19],[-3,13],[-3,-5],[-11,-5],[-11,-9],[-2.6,-9]]),
 chevron:()=>poly([[-17,8],[0,-11],[17,8],[17,17],[0,-2],[-17,17]])
};
/* woven cloth for large pieces: short threads, where cloth() draws them right across */
function royalWeave(L,p,x,y,w,h,c,k=1){fill(L,p,rgb(c),mat(148));clipTo(L,p,()=>{for(let i=0;i<w*h/34*k;i++){const u=x+R()*w,v=y+R()*h,l=rr(3,9),up=R()<.5;ink(L,line([u,v],up?[u+rr(-.5,.5),v+l]:[u+l,v+rr(-.5,.5)]),.5,R()<.5?'#00000030':'#ffe6c824')}})}
/* a cut gem in a metal collet */
function royalGem(L,x,y,r,c){fill(L,circle(x,y,r+1.3),rgb(TONE.gold,.8),mat(236,220));ink(L,circle(x,y,r+1.3),.9);fill(L,circle(x,y,r),rgb(c),mat(244,250,40));fill(L,circle(x-r*.3,y-r*.35,r*.38),'#ffffffc8')}
/* a padded, buttoned cushion: light on the crown of the padding, dark at the seams */
function royalPad(L,x,y,w,h,c,top,buttons=[]){
 const p=box(x,y,w,h,5);cloth(L,p,x,y,w,h,c,w*h/16|0);
 const g=L.a.createRadialGradient(x+w*.42,y+h*.36,2,x+w/2,y+h/2,Math.max(w,h)*.68);g.addColorStop(0,'#ffd9c050');g.addColorStop(.5,'#ffd9c000');g.addColorStop(1,'#0a040880');fill(L,p,g);
 const m=L.m.createRadialGradient(x+w/2,y+h/2,2,x+w/2,y+h/2,Math.max(w,h)*.62);m.addColorStop(0,mat(top,40));m.addColorStop(1,mat(top-38,14));fill(L,p,null,m);
 for(const[bx,by]of buttons){for(let i=0;i<4;i++){const a=i/4*TAU+TAU/8;ink(L,line([bx,by],[bx+Math.cos(a)*7,by+Math.sin(a)*7]),1,'#0a040870')}fill(L,circle(bx,by,1.7),rgb(TONE.gold),mat(top-6,210));ink(L,circle(bx,by,1.7),.7)}
 ink(L,p,1.7);
}

registerScenicProp('throne',{cat:'royal',name:'Throne',desc:'A high-backed seat of state: carved frame, gilded crest set with a gem, buttoned cushions and arms that end in lion heads.',
 params:{color:{def:'crimson',values:Object.keys(CLOTH),desc:'upholstery'},metal:{def:'gold',values:Object.keys(ROYAL_METAL),desc:'crest and fittings'},frame:{def:'wood',values:['wood','marble','dark'],desc:'dark oak, pale marble or black stone'}},
 n:2,box:[140,140],shade:[10,18],foot:[78,82],gallery:[{color:'violet',metal:'silver',frame:'dark'},{color:'blue',frame:'marble'}],
 place:'On a dais against the far wall, facing the door: the sitter looks towards the bottom of the artwork. A carpetRunner leads to it. scale 1.4 for a giant king. Blocks movement; 1 to 1.5 squares.',
 make:(L,o)=>{const c=CLOTH[o.color||'crimson'],mt=ROYAL_METAL[o.metal||'gold'],stoneSet=o.frame&&o.frame!=='wood',base=stoneSet?pick(ScenicBrush.tones[o.frame]):pick(TONE.darkwood).map(v=>v*1.1);
  const part=(p,x,y,w,h,top)=>stoneSet?stone(L,p,x,y,w,h,base,{top,ink:2.2,hatch:1,shine:60}):wood(L,p,x,y,w,h,base,{top,ink:2.2,knots:0,shine:60});
  ScenicBrush.tallShadow(L,0,-30,34,56);
  const plinth=slab(-38,-40,76,80,.8,5);dropShadow(L,plinth,14);part(plinth,-38,-40,76,80,150);
  ink(L,box(-34,-36,68,72,3),1.4,rgb(mt,.8),mat(170,170));
  royalPad(L,-23,-20,46,50,c,186,[[-10,-6],[10,-6],[0,6],[-10,18],[10,18]]);
  // arms, with a lion's head at each end
  for(const s of[-1,1]){const x=s<0?-36:23;part(box(x,-24,13,50,4),x,-24,13,50,216);
   royalPad(L,x+2.5,-16,8,28,c,228);
   at(L,s*29.5,28,()=>{const mane=smooth(ngon(12,9.5,R()).map(([u,v],i)=>i%2?[u*.82,v*.82]:[u,v]));dropShadow(L,mane,5);ScenicBrush.metalFill(L,mane,mt,{b:[-9,-9,18,18],top:230,ink:1.5,k:.8});
    const face=smooth([[-5,-5],[5,-5],[5.4,1],[2.8,6.4],[-2.8,6.4],[-5.4,1]]);ScenicBrush.metalFill(L,face,mt,{b:[-6,-6,12,12],top:246,ink:1.1,k:1.12});
    for(const e of[-2.4,2.4])fill(L,circle(e,-.4,.9),'#1a0c08');ink(L,line([0,0],[0,3.6]),1,'#3a200c');ink(L,line([-2,4.6],[2,4.6]),.9,'#3a200c')})}
  // the back stands far above the seat: a deep shade falls on the cushion
  L.a.save();L.a.globalAlpha=.55;const sh=L.a.createLinearGradient(0,-24,0,-4);sh.addColorStop(0,'#08040a');sh.addColorStop(1,'#08040a00');L.a.fillStyle=sh;L.a.fillRect(-23,-22,46,20);L.a.restore();
  const back=smooth([[-40,-24],[-41,-40],[-30,-45],[-16,-47],[-9,-54],[0,-57],[9,-54],[16,-47],[30,-45],[41,-40],[40,-24],[20,-22],[-20,-22]]);
  dropShadow(L,back,9);part(back,-41,-57,82,36,236);
  ink(L,smooth([[-34,-28],[-35,-37],[-18,-41],[0,-49],[18,-41],[35,-37],[34,-28]]),2.6,rgb(mt,.95),mat(246,220));
  fill(L,box(-25,-34,50,7,3),rgb(c,.85),mat(238,20));ink(L,box(-25,-34,50,7,3),1.1);
  for(const s of[-1,1]){const f=circle(s*37,-35,5.6);ScenicBrush.metalFill(L,f,mt,{b:[s*37-6,-41,12,12],top:250,ink:1.4,k:1.05});fill(L,circle(s*37-1.4,-36.6,1.5),'#fffbe0c0')}
  at(L,0,-44,()=>{const k=ROYAL_CHARGES.crown();ScenicBrush.metalFill(L,k,mt,{b:[-15,-12,30,24],top:252,ink:1.4,k:1.12})},0,.62);
  royalGem(L,0,-43,2.6,c.map(v=>Math.min(255,v*1.7)))}});

registerScenicProp('dais',{cat:'royal',name:'Dais',desc:'A raised stone platform with broad steps on three sides and an inlaid border, its back edge against a wall.',
 params:{w:{def:300,min:180,max:480,desc:'width, steps included'},h:{def:180,min:120,max:360,desc:'depth, steps included'},steps:{def:2,values:[1,2,3],desc:'number of steps'},stone:{def:'marble',values:['grey','marble','dark'],desc:'stone'}},
 n:1,box:o=>[(o.w||300)+50,(o.h||180)+50],shade:[8,12],foot:[300,180],gallery:[{stone:'dark',steps:3},{w:240,h:120,steps:1,stone:'grey'}],
 place:'Its top edge against the far wall. Put the throne near the back, the carpet over the front steps. Does not block; steps are 15 units (difficult only if you say so).',
 make:(L,o)=>{const w=o.w||300,h=o.h||180,n=o.steps||2,t=ScenicBrush.tones[o.stone||'marble'],d=15,x0=-w/2,y0=-h/2;
  dropShadow(L,box(x0,y0,w,h,2),16);
  for(let s=0;s<=n;s++){const x=x0+s*d,W=w-2*s*d,H=h-s*d,top=112+s*26,k=.68+.32*s/n,p=box(x,y0,W,H,2);
   if(s){L.a.save();L.a.shadowColor='#000c';L.a.shadowBlur=9*Q;L.a.shadowOffsetY=3*Q;fill(L,p,'#0a060c');L.a.restore()}
   fill(L,p,rgb(t[0],k*.75),mat(top-30));
   if(s<n){ // treads: long blocks along the three open sides
    const run=(a,b,fn)=>{for(let u=a;u<b-4;){let l=rr(38,64);if(b-u-l<22)l=b-u;fn(u,l);u+=l}};
    run(x+d,x+W-d,(u,l)=>stone(L,slab(u+.6,y0+H-d+.6,l-1.2,d-1.2,.7,2),u,y0+H-d,l,d,pick(t).map(v=>v*k),{top,ink:1.5,hatch:1,shine:34}));
    for(const sx of[x,x+W-d])run(y0,y0+H,(u,l)=>stone(L,slab(sx+.6,u+.6,d-1.2,l-1.2,.7,2),sx,u,d,l,pick(t).map(v=>v*k),{top,ink:1.5,hatch:1,shine:34}));
   }else{ // the platform: square slabs in a checked bond, a darker inlaid border and bronze corner studs
    const nx=Math.max(2,Math.round((W-20)/40)),ny=Math.max(2,Math.round((H-20)/40)),cw=(W-20)/nx,ch=(H-20)/ny;
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const q=[x+10+i*cw,y0+10+j*ch,cw,ch];stone(L,slab(q[0]+.6,q[1]+.6,cw-1.2,ch-1.2,.6,2),...q,pick(t).map(v=>v*((i+j)%2?.8:1)),{top,ink:1.3,hatch:1,shine:60})}
    const edge=box(x+5,y0+5,W-10,H-10,1);ink(L,edge,9,rgb(t[1],.5),mat(top+4,60));ink(L,edge,2,rgb(TONE.gold,.85),mat(top+12,210));ink(L,box(x,y0,W,H,2),2.2);ink(L,box(x+10,y0+10,W-20,H-20,1),1.1);
    for(const[u,v]of[[x+5,y0+5],[x+W-5,y0+5],[x+5,y0+H-5],[x+W-5,y0+H-5]]){fill(L,circle(u,v,3.4),rgb(TONE.gold),mat(top+18,220));ink(L,circle(u,v,3.4),1)}
   }
  }
  ink(L,box(x0,y0,w,h,2),2.4)}});

registerScenicProp('carpetRunner',{cat:'royal',name:'Processional carpet',desc:'A long woven carpet with a gilt border, a running lozenge pattern and tasselled ends, worn paler along the middle.',
 params:{w:{def:90,min:60,max:180,desc:'width'},h:{def:360,min:120,max:720,desc:'length'},color:{def:'crimson',values:Object.keys(CLOTH),desc:'cloth'}},
 n:1,box:o=>[(o.w||90)+30,(o.h||360)+40],foot:[90,360],gallery:[{color:'blue',w:120,h:240},{color:'violet',w:60,h:180}],
 place:'From the door to the dais or throne, centred on a grid line or square. Paint it after the floor and the dais. Does not block.',
 make:(L,o)=>{const w=o.w||90,h=o.h||360,c=CLOTH[o.color||'crimson'],x=-w/2,y=-h/2,p=slab(x,y,w,h,1.4,2),gilt=rgb(TONE.gold,.92),dark=rgb(c,.55);dropShadow(L,p,7);
  royalWeave(L,p,x,y,w,h,c);
  clipTo(L,p,()=>{
   for(let v=y;v<y+h;v+=3)ink(L,line([x,v],[x+w,v]),.6,'#0000001c');
   fill(L,box(x+5,y+5,9,h-10),dark);fill(L,box(x+w-14,y+5,9,h-10),dark);fill(L,box(x+5,y+5,w-10,9),dark);fill(L,box(x+5,y+h-14,w-10,9),dark);
   ink(L,box(x+5,y+5,w-10,h-10,1),1.6,gilt,mat(152,90));ink(L,box(x+14,y+14,w-28,h-28,1),1.3,gilt,mat(152,90));
   const m=Math.max(3,Math.round((h-28)/18));for(let i=0;i<m;i++)for(const s of[-1,1]){const u=s*(w/2-9.5),v=y+14+(i+.5)*(h-28)/m;fill(L,poly([[u,v-3.4],[u+2.6,v],[u,v+3.4],[u-2.6,v]]),gilt)}
   const k=Math.max(1,Math.round((h-40)/64)),r=Math.min(24,w*.27);for(let i=0;i<k;i++){const v=y+20+(i+.5)*(h-40)/k;
    ink(L,poly([[0,v-r*1.15],[r,v],[0,v+r*1.15],[-r,v]]),1.8,gilt);fill(L,poly([[0,v-r*.72],[r*.62,v],[0,v+r*.72],[-r*.62,v]]),dark);ink(L,poly([[0,v-r*.72],[r*.62,v],[0,v+r*.72],[-r*.62,v]]),1,gilt);
    for(let a=0;a<8;a++){const q=a/8*TAU;ink(L,line([Math.cos(q)*2,v+Math.sin(q)*2],[Math.cos(q)*r*.42,v+Math.sin(q)*r*.42]),1.3,gilt)}}
   const g=L.a.createLinearGradient(x,0,x+w,0);g.addColorStop(0,'#00000038');g.addColorStop(.3,'#ffe8c800');g.addColorStop(.5,'#ffe8c824');g.addColorStop(.7,'#ffe8c800');g.addColorStop(1,'#00000038');fill(L,p,g)});
  ink(L,p,2);
  for(const s of[-1,1])for(let u=x+3;u<x+w-1;u+=4.6)ink(L,line([u,s*h/2],[u+rr(-.8,.8),s*(h/2+7)]),1.3,'#d6b25ecc')}});

registerScenicProp('royalBanner',{cat:'royal',name:'Heraldic banner',desc:'A broad banner of state, quartered in two colours under a gilded crown rail, bearing a crown, tower, sword or chevron.',
 params:{color:{def:'crimson',values:Object.keys(CLOTH),desc:'main cloth'},field:{def:'white',values:Object.keys(CLOTH),desc:'second colour'},charge:{def:'crown',values:Object.keys(ROYAL_CHARGES),desc:'device'}},
 n:2,box:[110,170],foot:[76,130],gallery:[{color:'blue',field:'white',charge:'tower'},{color:'green',field:'violet',charge:'sword'}],
 place:'Against walls, between pillars, on both sides of a throne: the rail at the top touches the wall. Scenery; does not block.',
 make:(L,o)=>{const c=CLOTH[o.color||'crimson'],f=CLOTH[o.field||'white'],p=poly([[-35,-58],[35,-58],[35,40],[0,62],[-35,40]]);dropShadow(L,p,10);
  royalWeave(L,p,-35,-58,70,120,c);
  clipTo(L,p,()=>{for(const q of[[0,-58,35,48],[-35,-10,35,74]]){L.a.globalAlpha=.86;fill(L,box(...q),rgb(f,.92));L.a.globalAlpha=1}
   ink(L,line([0,-58],[0,62]),1.6,'#d6b25e');ink(L,line([-35,-10],[35,-10]),1.6,'#d6b25e');
   const g=L.a.createLinearGradient(-35,0,35,0);for(const[k,v]of[[0,'#00000048'],[.16,'#ffffff18'],[.33,'#00000038'],[.5,'#ffffff1c'],[.68,'#00000034'],[.84,'#ffffff18'],[1,'#00000050']])g.addColorStop(k,v);fill(L,p,g);
   const m=L.m.createLinearGradient(-35,0,35,0);for(const[k,v]of[[0,140],[.16,178],[.33,146],[.5,182],[.68,148],[.84,176],[1,138]])m.addColorStop(k,mat(v));fill(L,p,null,m)});
  const sh=smooth([[-20,-34],[20,-34],[20,-2],[12,14],[0,22],[-12,14],[-20,-2]]);fill(L,sh,rgb(c,.6),mat(196,30));ink(L,sh,2.6,'#d6b25e',mat(206,180));ink(L,sh,.8);
  at(L,0,-10,()=>{const q=ROYAL_CHARGES[o.charge||'crown']();fill(L,q,'#e6c878',mat(216,170));ink(L,q,1.3,'#2a1608')},0,.8);
  ink(L,poly([[-31,-54],[31,-54],[31,38],[0,57],[-31,38]]),1.6,'#d6b25e');ink(L,p,2.2);
  for(let i=0;i<=10;i++){const u=-35+i*7,v=40+22*(1-Math.abs(u)/35);ink(L,line([u,v],[u,v+6]),1.7,'#d6b25e')}
  metal(L,line([-43,-61],[43,-61]),5.4,232,TONE.gold,'#fff2c0b0');for(const x of[-45,45]){const q=circle(x,-61,5);ScenicBrush.metalFill(L,q,TONE.gold,{b:[x-5,-66,10,10],top:246,ink:1.3})}}});

registerScenicProp('crownDisplay',{cat:'royal',name:'Crown on a pedestal',desc:'A jewelled crown on a tasselled cushion, upon a marble pedestal. The crown is a separate sprite, so it can be stolen.',
 params:{color:{def:'violet',values:Object.keys(CLOTH),desc:'cushion'},metal:{def:'gold',values:Object.keys(ROYAL_METAL),desc:'crown'}},
 n:2,box:[100,100],shade:[8,16],foot:[56,56],gallery:[{color:'crimson',metal:'silver'}],
 sprites:{crown:{make:o=>spriteLayer(44,44,L=>{const mt=ROYAL_METAL[o.metal||'gold'],ring=new Path2D();ring.arc(0,0,13,0,TAU);ring.arc(0,0,8.4,0,TAU,true);
   ink(L,circle(0,0,10.7),7.6,INK,mat(200));ink(L,circle(0,0,10.7),5.4,rgb(mt,.95),mat(236,230));ink(L,arcLine(0,0,11.6,-2.9,-1.2),1.6,'#fff4c8d0');
   for(let i=0;i<8;i++){const a=i/8*TAU;at(L,Math.cos(a)*13,Math.sin(a)*13,()=>{const q=poly([[-3.2,-1.5],[0,-6.4],[3.2,-1.5],[2.2,1.6],[-2.2,1.6]]);ScenicBrush.metalFill(L,q,mt,{b:[-4,-6,8,8],top:250,ink:1,k:1.1})},a+TAU/4);royalGem(L,Math.cos(a)*10.8,Math.sin(a)*10.8,1.5,i%2?[210,44,60]:[60,120,220])}},81),motion:'lift',alpha:1}},
 place:'Beside a throne, in a treasury, as the thing a heist is about. Draw the crown sprite in draw(); leave it out once taken. Blocks movement; one square.',
 make:(L,o)=>{const c=CLOTH[o.color||'violet'],t=pick(ScenicBrush.tones.marble),b=slab(-27,-27,54,54,.8,4);ScenicBrush.tallShadow(L,0,0,20,46);dropShadow(L,b,12);
  stone(L,b,-27,-27,54,54,t.map(v=>v*.8),{top:176,ink:2.5,hatch:1,shine:50});const u=slab(-22,-22,44,44,.6,3);stone(L,u,-22,-22,44,44,t,{top:216,ink:1.7,hatch:0,shine:60});
  const q=smooth([[-19,-19],[0,-15.5],[19,-19],[15.5,0],[19,19],[0,15.5],[-19,19],[-15.5,0]]);dropShadow(L,q,5);cloth(L,q,-19,-19,38,38,c,60);
  const g=L.a.createRadialGradient(-4,-5,1,0,0,22);g.addColorStop(0,'#ffffff40');g.addColorStop(.5,'#ffffff00');g.addColorStop(1,'#00000070');fill(L,q,g);const m=L.m.createRadialGradient(0,0,2,0,0,22);m.addColorStop(0,mat(222,50));m.addColorStop(1,mat(184,20));fill(L,q,null,m);
  ink(L,q,2.4,'#d6b25e');ink(L,q,.9);for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]]){fill(L,circle(x*18,y*18,2.4),'#e2bf68',mat(220,190));ink(L,circle(x*18,y*18,2.4),.8);for(const k of[-.5,0,.5])ink(L,line([x*18,y*18],[x*(23-Math.abs(k)*2)+k*4,y*(23-Math.abs(k)*2)-k*4*x*y]),1.2,'#d6b25e')}
  fill(L,circle(0,0,12),'#00000048')}});

registerScenicProp('ropeBarrier',{cat:'royal',name:'Velvet rope',desc:'Two brass posts on weighted feet with a velvet rope between them, taut or hanging slack, to keep petitioners in line.',
 params:{w:{def:120,min:60,max:180,desc:'distance between the posts'},color:{def:'crimson',values:Object.keys(CLOTH),desc:'rope'},slack:{def:false,values:[true,false],desc:'let the rope hang to one side'}},
 n:3,box:o=>[(o.w||120)+50,60],foot:[140,26],gallery:[{color:'blue',w:60}],
 place:'Along both sides of a processional carpet, in front of a throne or an exhibit. Place runs post on post. Half cover at best; easily stepped over.',
 make:(L,o)=>{const w=o.w||120,h=w/2,c=CLOTH[o.color||'crimson'],sag=o.slack?w*.11*rr(.8,1.2)*(R()<.5?1:-1):0,q=new Path2D();q.moveTo(-h,0);q.quadraticCurveTo(0,sag*2,h,0);
  ScenicBrush.softShadow(L,(()=>{const s=new Path2D();s.moveTo(-h,1);s.quadraticCurveTo(0,sag*2+2,h,1);s.quadraticCurveTo(0,sag*2+9,-h,1);return s})(),6);
  for(const x of[-h,h]){const b=circle(x,0,10);dropShadow(L,b,8);ScenicBrush.metalFill(L,b,TONE.gold,{b:[x-10,-10,20,20],top:172,ink:1.8,k:.72});ink(L,circle(x,0,7),1,'#3a220c90')}
  ink(L,q,7.4,INK,mat(196));ink(L,q,5.2,rgb(c,.95),mat(222,40));L.a.save();L.a.translate(-.6,-1);ink(L,q,1.4,'#ffc8b060');L.a.restore();
  for(let i=1;i<w/6;i++){const k=i/(w/6),x=lerp(-h,h,k),y=4*k*(1-k)*sag;ink(L,line([x-1.4,y-2.4],[x+1.4,y+2.4]),.8,'#00000060')}
  for(const x of[-h,h]){const b=circle(x,0,5.4);ScenicBrush.metalFill(L,b,TONE.gold,{b:[x-5,-5,11,11],top:250,ink:1.4,k:1.1});fill(L,circle(x-1.4,-1.6,1.4),'#fffbe0d0')}}});

registerScenicProp('banquetTable',{cat:'royal',name:'Banquet table',desc:'A long table under white linen and a coloured runner, laid for a feast: plates, goblets, roasts, fruit and gilt candlesticks.',
 params:{w:{def:300,min:180,max:480,desc:'length'},color:{def:'crimson',values:Object.keys(CLOTH),desc:'runner'},laid:{def:true,values:[true,false],desc:'laid for a feast, or linen only'}},
 n:2,box:o=>[(o.w||300)+50,130],shade:[8,14],foot:[300,84],gallery:[{color:'blue',w:240},{laid:false,w:180}],
 flames:o=>{const w=o.w||300,n=Math.max(1,Math.round(w/130));return o.laid===false?[]:Array.from({length:n},(_,i)=>[-w/2+w*(i+.5)/n,0,.34])},
 place:'Great halls, taverns\' private rooms, throne rooms. Set chair or bench along both long sides, 56 units from the middle. Its candle flames are fixtures. Blocks movement; can be climbed or tipped.',
 make:(L,o)=>{const w=o.w||300,x=-w/2,c=CLOTH[o.color||'crimson'],p=slab(x,-42,w,84,1.2,4);dropShadow(L,p,16);
  royalWeave(L,p,x,-42,w,84,[190,184,170],.35);fill(L,p,null,mat(204,24));
  clipTo(L,p,()=>{for(let i=0;i<w/16;i++){const u=x+R()*w,s=R()<.5?-1:1;ink(L,line([u,s*42],[u+rr(-3,3),s*rr(33,38)]),1.6,'#6a5c4c50',mat(186))}ink(L,box(x+5,-37,w-10,74,2),1.2,'#c8a85c90')});ink(L,p,2.2);
  const r=box(x,-10,w,20);cloth(L,r,x,-10,w,20,c,w/2|0);fill(L,r,null,mat(210,20));for(const y of[-8,8])ink(L,line([x,y],[x+w,y]),1.4,'#d6b25e');for(const y of[-10,10])ink(L,line([x,y],[x+w,y]),.9);
  if(o.laid===false)return;
  const n=Math.max(1,Math.round(w/130)),seats=Math.floor(w/48);
  for(let i=0;i<seats;i++)for(const s of[-1,1]){const u=x+w*(i+.5)/seats,y=s*27;
   dropShadow(L,circle(u,y,8.6),3);fill(L,circle(u,y,8.6),rgb(TONE.silver,.95),mat(222,220));ink(L,circle(u,y,8.6),1.2);ink(L,circle(u,y,5.8),.8,'#40465480');fill(L,circle(u-2.6,y-3,2),'#ffffff70');
   const k=R();if(k<.7){fill(L,ScenicBrush.blobPath(u-1,y+1,3.6,7,.2),pick(['#9a5424','#b87838','#7a3a20']),mat(230,60));fill(L,circle(u+2.8,y-1.6,1.8),pick(['#6a8a3a','#c8a040']),mat(230))}
   for(const e of[-1,1])ink(L,line([u+e*12,y-5],[u+e*12,y+5]),1.3,'#d4d8e0',mat(214,220));
   const gx=u+13,gy=y-s*8.5;dropShadow(L,circle(gx,gy,3.6),2);fill(L,circle(gx,gy,3.6),rgb(TONE.gold),mat(236,230));fill(L,circle(gx,gy,2.3),'#5a1020',mat(214,200));ink(L,circle(gx,gy,3.6),1)}
  for(let i=0;i<n;i++){const u=x+w*(i+.5)/n;dropShadow(L,circle(u,0,7.5),6);ScenicBrush.metalFill(L,circle(u,0,7.5),TONE.gold,{b:[u-8,-8,16,16],top:228,ink:1.4});ScenicBrush.candle(L,u,0,3.2)}
  for(let i=0;i<n*2;i++){const u=x+w*(i+.5)/(n*2)+(i%2?9:-9)*(n>1?1:.4),k=(i+(R()*3|0))%3,q=smooth([[u-15,-4],[u-9,-8],[u+9,-8],[u+15,-4],[u+15,4],[u+9,8],[u-9,8],[u-15,4]]);dropShadow(L,q,4);ScenicBrush.metalFill(L,q,TONE.silver,{b:[u-15,-8,30,16],top:222,ink:1.3,k:.9});
   if(k===0){const m=smooth([[u-10,-2],[u-3,-5.4],[u+6,-4],[u+9,0],[u+5,4.6],[u-5,5]]);fill(L,m,'#9c5226',mat(242,110));fill(L,smooth([[u-6,-2],[u,-4],[u+4,-2],[u-1,0]]),'#e0a05a70');ink(L,m,1.2);ink(L,line([u+8,0],[u+13,-1]),2,'#ecdcb8',mat(238))}
   else for(let j=0;j<(k===1?7:10);j++){const a=R()*TAU,d=Math.sqrt(R())*5,v=[u+Math.cos(a)*d*1.7,Math.sin(a)*d],s=k===1?rr(2.4,3.2):rr(1.5,2.1);fill(L,circle(...v,s),k===1?pick(['#b83028','#c8802c','#8aa03a']):pick(['#5a2a62','#6c3474','#472050']),mat(240,120));ink(L,circle(...v,s),.7);fill(L,circle(v[0]-s*.3,v[1]-s*.35,s*.28),'#ffffffa0')}}}});
/* the royal set keeps the soft painted finish (engine/reuse.js) */
for(const id of['throne','dais','carpetRunner','royalBanner','crownDisplay','ropeBarrier','banquetTable'])if(REUSE.kinds[id])REUSE.kinds[id].finish=1;
