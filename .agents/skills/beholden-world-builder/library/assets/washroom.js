/* ============================================================================
   WASHROOM  (library/assets/washroom.js): baths, basins and privies for inns,
   bath-houses, castles and noble rooms. Ink outline and flat colour, seen from above.
   ========================================================================== */
/* bath water inside path p over [x,y,w,h]: flat colour, darker along its rim, a few curved ripples of light */
function bathWater(L,p,[x,y,w,h],c=[74,146,152],o={}){fill(L,p,rgb(c),mat(92,235));clipTo(L,p,()=>{
  ink(L,p,Math.min(w,h)*.24,rgb(c,.68));ink(L,p,Math.min(w,h)*.1,rgb(c,.46));
  for(let i=0,n=Math.max(3,w*h/900);i<n;i++){const u=x+w*rr(.12,.8),v=y+h*rr(.14,.86),l=rr(8,20)*Math.min(1.6,Math.max(.7,Math.min(w,h)/70)),q=new Path2D();q.moveTo(u,v);q.quadraticCurveTo(u+l*.5,v+rr(-4,4),u+l,v+rr(-1.5,1.5));ink(L,q,rr(.9,1.7),i%3?'rgba(214,244,240,.42)':'rgba(12,40,52,.34)')}
  if(o.suds)for(let i=0;i<o.suds;i++){const a=R()*TAU,u=x+w*(.5+Math.cos(a)*rr(.18,.36)),v=y+h*(.5+Math.sin(a)*rr(.14,.34));for(let k=0;k<6;k++){const r=rr(1.6,4),q=circle(u+rr(-6,6),v+rr(-4,4),r);fill(L,q,'#eef4f0',mat(112,150));ink(L,q,.7,'#6c8c90b0')}}
  if(o.petals)for(let i=0;i<o.petals;i++)inkLeaf(L,x+w*rr(.18,.8),y+h*rr(.18,.8),R()*TAU,rr(4,5.5),pick([[206,84,100],[226,150,160]]),1,100,{ink:.8});
 })}
/* a folded towel w x h at 0,0 */
function foldedTowel(L,w,h,c){const p=slab(-w/2,-h/2,w,h,.6,3);dropShadow(L,p,5);fill(L,p,rgb(c),mat(208,8));clipTo(L,p,()=>{fill(L,box(-w/2,h/2-h*.2,w,h*.2),rgb(c,.74));for(const k of[-.3,.32])ink(L,line([w*k,-h/2],[w*k,h/2]),1.8,'rgba(150,54,52,.62)');ink(L,line([-w/2,h/2-h*.2],[w/2,h/2-h*.2]),.9,'#1a101890')});ink(L,p,1.5)}
const WASH_WOOD={oak:[150,106,66],pale:[178,138,92],dark:[102,70,50]};

registerScenicProp('privySeat',{cat:'washroom',name:'Privy bench',desc:'A scrubbed plank bench with one, two or three seat holes; lids lie over the holes or lean against the back.',
 params:{seats:{def:1,min:1,max:3,integer:true,desc:'number of holes'},lids:{def:'open',values:['open','closed','mixed'],desc:'lids'},wood:{def:'oak',values:Object.keys(WASH_WOOD),desc:'timber'}},
 n:3,box:o=>[(o.seats||1)*46+40,84],shade:[3,8],foot:[50,42],gallery:[{seats:2,lids:'mixed'},{seats:3,wood:'pale'}],
 place:'Its back to a wall, the wall at the top of the artwork, its centre 24 units inside the wall line. In an outhouse, behind an inn, in a barracks. One square for each seat.',
 make:(L,o)=>{const n=o.seats||1,w=n*46+4,c=WASH_WOOD[o.wood||'oak'],b=box(-w/2,-22,w,44,2);dropShadow(L,b,12);
  // front board, two seat planks, the raised board at the back
  wood(L,box(-w/2,14,w,8,1),-w/2,14,w,8,c.map(v=>v*.7),{top:150,ink:1.6,knots:0});for(const[y,h]of[[-15,15],[0,15]])wood(L,slab(-w/2,y,w,h,.4,2),-w/2,y,w,h,c,{top:196,ink:1.5,knots:.5});wood(L,slab(-w/2,-22,w,8,.4,2),-w/2,-22,w,8,c.map(v=>v*.88),{top:226,ink:1.6,knots:0});
  for(let i=0;i<n;i++){const x=(i-(n-1)/2)*46,shut=o.lids==='closed'||o.lids==='mixed'&&i%2===1;if(i)ink(L,line([x-23,-14],[x-23,14]),1.6,'#1a0e0ac0',mat(170));
   const e=(rx,ry,y=0)=>{const q=new Path2D();q.ellipse(x,y,rx,ry,0,0,TAU);return q};
   if(!shut){fill(L,e(12.5,10.5,1),rgb(c,1.16),mat(204));ink(L,e(12.5,10.5,1),1.5);fill(L,e(8.6,7.2,1.6),'#0c0808',mat(30));ink(L,e(8.6,7.2,1.6),1.6);const q=new Path2D();q.arc(x,1.6,8,.5,2.4);ink(L,q,1.2,'#6a4a30b0')}
   const y=shut?1:-13,r=shut?14:12.5,ry=shut?12:4.4,l=e(r,ry,y);dropShadow(L,l,5);wood(L,l,x-r,y-ry,r*2,ry*2,c.map(v=>v*1.1),{top:shut?214:234,ink:1.7,knots:0});if(shut){ink(L,line([x-5,y],[x+5,y]),4.4,INK,mat(220));ink(L,line([x-5,y],[x+5,y]),2.4,rgb(c,.7),mat(228))}}
  for(const x of[-w/2+4,w/2-4])for(const y of[-18,10])fill(L,circle(x,y,1.1),'#1c1212',mat(190,90))}});

registerScenicProp('garderobe',{cat:'washroom',name:'Garderobe',desc:'A castle privy: a wooden seat let into a slab of stone between two low cheeks, over a shaft in the wall.',
 params:{wood:{def:'dark',values:Object.keys(WASH_WOOD),desc:'seat'}},n:3,box:130,shade:[3,8],foot:[76,54],
 place:'In a recess or corner of a castle wall, the wall at the top of the artwork, its centre 28 units inside the wall line. One square.',
 make:(L,o)=>{const t=pick(ScenicBrush.tones.grey),c=WASH_WOOD[o.wood||'dark'],st=(x,y,w,h,k,top)=>stone(L,slab(x,y,w,h,.8,3),x,y,w,h,t.map(v=>v*k),{top,ink:1.8,hatch:1});
  const b=slab(-38,-27,76,50,.8,3);dropShadow(L,b,12);st(-26,-27,52,36,.96,196);st(-26,9,52,11,.7,160);
  for(const s of[-1,1]){const x=s>0?26:-38;for(const[y,h]of[[-27,18],[-9,17],[8,15]])st(x,y,12,h,1.1,226)}
  const seat=box(-18,-20,36,27,5);wood(L,seat,-18,-20,36,27,c,{top:210,ink:1.8,knots:0});const e=(rx,ry)=>{const q=new Path2D();q.ellipse(0,-6,rx,ry,0,0,TAU);return q};
  ink(L,e(11.4,9.6),1.2,'#1a0e0a90');fill(L,e(9.4,7.8),'#080608',mat(20));ink(L,e(9.4,7.8),1.8);const q=new Path2D();q.arc(0,-6,8.8,.6,2.4);ink(L,q,1.3,'#8a6a4cb0');
  at(L,31,-16,()=>{for(let i=0;i<9;i++)ink(L,line([rr(-4,4),rr(-6,6)],[rr(-4,4),rr(-6,6)]),1.5,pick(['#b89a5c','#8c7340','#d0b878']),mat(234))})}});

registerScenicProp('chamberPot',{cat:'washroom',name:'Chamber pot',desc:'A glazed pot with a broad rim and one handle, bare or under its lid.',
 params:{color:{def:'cream',values:['cream','blue','brown'],desc:'glaze'},lid:{def:false,values:[true,false],desc:'covered'}},n:3,box:60,turn:TAU,shade:[2,4],foot:[24,22],gallery:[{color:'blue',lid:true},{color:'brown'}],
 place:'Under or beside a bed, behind a screen, in a cell. Under one square.',
 make:(L,o)=>{const c={cream:[222,212,190],blue:[96,128,166],brown:[140,92,60]}[o.color||'cream'],h=new Path2D();h.moveTo(9,-5);h.bezierCurveTo(21,-7,21,7,9,5);dropShadow(L,circle(0,0,11.5),6);ink(L,h,5.2,INK,mat(170));ink(L,h,2.8,rgb(c,.86),mat(182,150));
  fill(L,circle(0,0,11.5),rgb(c),mat(204,190));ink(L,circle(0,0,11.5),1.7);if(o.lid){ink(L,circle(0,0,8.4),1.2,rgb(c,.6));const q=new Path2D();q.arc(0,0,9.8,3.4,4.9);ink(L,q,1.6,'#ffffffa0');fill(L,circle(0,0,3),rgb(c,1.08),mat(236,200));ink(L,circle(0,0,3),1.3)}
  else{fill(L,circle(0,0,8.2),rgb(c,.4),mat(110,120));ink(L,circle(0,0,8.2),1.4);const q=new Path2D();q.arc(0,0,6.6,.4,2.3);ink(L,q,1.5,rgb(c,.72));const g=new Path2D();g.arc(0,0,9.9,3.4,4.8);ink(L,g,1.3,'#ffffffa0')}}});

registerScenicProp('woodenTub',{cat:'washroom',name:'Wooden bath tub',desc:'A coopered tub with iron hoops, lined with linen that hangs over the rim, and a step to climb in by.',
 params:{wood:{def:'oak',values:Object.keys(WASH_WOOD),desc:'staves'},water:{def:'suds',values:['suds','clear','petals','empty'],desc:'what is in it'},linen:{def:true,values:[true,false],desc:'linen lining'}},
 n:3,box:[150,136],shade:[4,11],foot:[96,76],gallery:[{water:'petals',wood:'pale'},{water:'empty',linen:false,wood:'dark'}],
 place:'Before a hearth, in the bath room of an inn, behind a screen. The step is at the bottom of the artwork. Two by two squares with room to dry off. Blocks its squares.',
 make:(L,o)=>{const c=WASH_WOOD[o.wood||'oak'],e=(rx,ry)=>{const q=new Path2D();q.ellipse(0,0,rx,ry,0,0,TAU);return q},wet=o.water!=='empty';
  const s=slab(-20,33,40,17,.6,2);dropShadow(L,s,7);for(const y of[33,41.5])wood(L,slab(-20,y,40,8.4,.4,2),-20,y,40,8.4,c.map(v=>v*.86),{top:150,ink:1.4,knots:0});
  dropShadow(L,e(48,37),16);
  // staves end-on round the rim, inside an iron hoop
  fill(L,e(48,37),rgb(c),mat(212,30));for(let i=0;i<40;i++){const a=i/40*TAU,b=(i+1)/40*TAU,q=poly([[Math.cos(a)*48,Math.sin(a)*37],[Math.cos(b)*48,Math.sin(b)*37],[Math.cos(b)*39,Math.sin(b)*28.6],[Math.cos(a)*39,Math.sin(a)*28.6]]);fill(L,q,rgb(c,rr(.82,1.18)));ink(L,line([Math.cos(a)*39,Math.sin(a)*28.6],[Math.cos(a)*48,Math.sin(a)*37]),1.1,'#1a0e0ab0',mat(180))}
  ink(L,e(48,37),4.6,INK,mat(196));ink(L,e(48,37),2.6,rgb(TONE.iron,.9),mat(214,190));fill(L,e(39,28.6),rgb(c,.4),mat(110,20));ink(L,e(39,28.6),1.8);
  if(!wet)clipTo(L,e(39,28.6),()=>{for(let y=-26;y<30;y+=8)ink(L,line([-40,y],[40,y]),1.3,'#0c0606a0');ink(L,e(39,28.6),10,'#0a0606a0');fill(L,circle(18,8,2.6),'#080404')});
  if(o.linen!==false){const pts=ngon(26,1,0).map(([x,y],i)=>{const k=i%2?1.03:1.13+rr(-.02,.05);return[x*48*k,y*37*k]}),q=smooth(pts);q.addPath(e(36.5,26.4));L.a.save();L.a.fillStyle='#ece4d2';L.a.fill(q,'evenodd');L.a.restore();L.m.save();L.m.fillStyle=mat(222,8);L.m.fill(q,'evenodd');L.m.restore();ink(L,smooth(pts),1.7);for(let i=0;i<26;i+=2){const a=i/26*TAU+rr(-.05,.05);ink(L,line([Math.cos(a)*38,Math.sin(a)*28],[Math.cos(a+.04)*50,Math.sin(a+.04)*39]),1.2,'#8c7f6cb0')}}
  if(wet){const p=e(36.5,26.4);bathWater(L,p,[-36,-26,72,52],[84,152,154],{suds:!o.water||o.water==='suds'?9:0,petals:o.water==='petals'?16:0});ink(L,p,1.8)}else if(o.linen!==false)ink(L,e(36.5,26.4),1.6)}});

registerScenicProp('copperTub',{cat:'washroom',name:'Copper bath',desc:'A beaten copper bath with a rolled rim, higher at the head, on a wooden cradle.',
 params:{metal:{def:'copper',values:['copper','brass','silver'],desc:'metal'},water:{def:'clear',values:['clear','suds','petals','empty'],desc:'what is in it'}},
 n:3,box:[176,112],shade:[4,11],foot:[124,58],gallery:[{metal:'silver',water:'petals'},{metal:'brass',water:'suds'}],
 place:'In a noble bedroom or a private room of a good inn. The head end is at the left of the artwork. Two by one squares. Blocks its squares.',
 make:(L,o)=>{const c={copper:[190,108,66],brass:[196,154,82],silver:[176,182,194]}[o.metal||'copper'],T=k=>smooth([[-60*k,0],[-57*k,-20*k],[-40*k,-29*k],[0,-27*k],[38*k,-24*k],[56*k,-14*k],[60*k,0],[56*k,14*k],[38*k,24*k],[0,27*k],[-40*k,29*k],[-57*k,20*k]]);
  for(const x of[-34,30]){const q=slab(x-5,-35,10,70,.5,2);dropShadow(L,q,6);wood(L,q,x-5,-35,10,70,[104,72,50],{top:120,ink:1.6,knots:0})}
  const p=T(1);dropShadow(L,p,16);ScenicBrush.metalFill(L,p,c,{b:[-60,-29,120,58],top:228,ink:2});ink(L,T(.93),1.1,rgb(c,.55));const g=new Path2D();g.moveTo(-54,-10);g.quadraticCurveTo(-48,-25,-24,-26);ink(L,g,2.2,'#fff0d0b0');
  const q=T(.84);fill(L,q,rgb(c,.5),mat(120,190));ink(L,q,1.8);if(o.water==='empty')clipTo(L,q,()=>{for(let i=0;i<46;i++){const x=rr(-50,50),y=rr(-24,24);ink(L,circle(x,y,rr(2,3.6)),.8,i%2?rgb(c,.32):rgb(c,.78))}ink(L,q,9,'#1a0a0890')});
  else{const w=at0=>smooth([[-44,0],[-41,-17],[-20,-21],[10,-20.5],[36,-17],[47,-8],[49,0],[47,8],[36,17],[10,20.5],[-20,21],[-41,17]]),v=w();bathWater(L,v,[-44,-21,93,42],[78,150,156],{suds:o.water==='suds'?9:0,petals:o.water==='petals'?16:0});ink(L,v,1.3,'#14100ec0')}
  // a linen pad for the neck
  at(L,-49,0,()=>foldedTowel(L,13,28,[232,224,206]))}});

registerScenicProp('bathPool',{cat:'washroom',name:'Sunken bath',desc:'A tiled bath let into the floor: a stone coping, a band of coloured tiles, steps at one end and clear water.',
 params:{w:{def:300,min:180,max:600,desc:'width with coping'},h:{def:200,min:120,max:420,desc:'depth with coping'},tile:{def:'blue',values:['blue','green','red'],desc:'tiles'},petals:{def:false,values:[true,false],desc:'petals on the water'}},
 n:1,box:o=>[(o.w||300)+30,(o.h||200)+30],shade:null,foot:[300,200],gallery:[{w:240,h:240,tile:'red',petals:true}],
 place:'Bath-houses, palaces, temples. Set into the floor, so it casts no shadow. The steps are at the left of the artwork. Water waist deep; difficult ground.',
 make:(L,o)=>{const w=o.w||300,h=o.h||200,X=-w/2,Y=-h/2,t=[190,182,168],B={blue:[[52,92,140],[82,132,168]],green:[[46,110,92],[96,150,116]],red:[[146,62,52],[190,112,78]]}[o.tile||'blue'];
  fill(L,box(X,Y,w,h,3),rgb(t,.4),mat(120));const nx=Math.round((w-36)/38),ny=Math.max(2,Math.round((h-36)/38)),st=(x,y,a,b)=>stone(L,slab(x+.6,y+.6,a-1.2,b-1.2,.6,2.4),x,y,a,b,t.map(v=>v*rr(.94,1.05)),{top:156,ink:1.6,hatch:1});
  for(const x of[X,-X-18])for(const y of[Y,-Y-18])st(x,y,18,18);for(let i=0;i<nx;i++)for(const y of[Y,-Y-18])st(X+18+i*(w-36)/nx,y,(w-36)/nx,18);for(let i=0;i<ny;i++)for(const x of[X,-X-18])st(x,Y+18+i*(h-36)/ny,18,(h-36)/ny);
  const ix=X+18,iy=Y+18,iw=w-36,ih=h-36,tile=(x,y,i)=>{const q=box(x+.5,y+.5,9,9,1);fill(L,q,rgb(B[i%2],rr(.86,1.12)),mat(118,170))};fill(L,box(ix,iy,iw,ih),'#1c2630',mat(100));
  const mx=Math.floor(iw/10),my=Math.floor(ih/10),px=(iw-mx*10)/2,py=(ih-my*10)/2;for(let i=0;i<mx;i++){tile(ix+px+i*10,iy+.5,i);tile(ix+px+i*10,iy+ih-10.5,i)}for(let i=1;i<my-1;i++){tile(ix+.5,iy+py+i*10,i);tile(ix+iw-10.5,iy+py+i*10,i)}
  const q=box(ix+11,iy+11,iw-22,ih-22,2),c=[70,148,158];bathWater(L,q,[ix+11,iy+11,iw-22,ih-22],c,{petals:o.petals?w*h/1500|0:0});
  // the floor of the bath shows through as a faint grid; steps go down from the left
  clipTo(L,q,()=>{for(let x=ix+11;x<ix+iw;x+=24)ink(L,line([x,iy],[x,iy+ih]),.9,'rgba(16,58,72,.26)');for(let y=iy+11;y<iy+ih;y+=24)ink(L,line([ix,y],[ix+iw,y]),.9,'rgba(16,58,72,.26)');
   for(let i=2;i>=0;i--){const a=ix+11,b=(i+1)*13,s=box(a,-h*.2,b,h*.4,1);fill(L,s,rgb(t.map((v,k)=>v*(.92-i*.16)+c[k]*(.05+i*.12)),1),mat(112-i*6,150));ink(L,s,1.3,'#14242cc0')}
   const e=new Path2D();e.moveTo(ix+11,iy+ih);e.lineTo(ix+11,iy+11);e.lineTo(ix+iw,iy+11);ink(L,e,11,'rgba(8,24,34,.4)')});ink(L,q,1.9);ink(L,box(ix,iy,iw,ih),1.7)}});

registerScenicProp('washstand',{cat:'washroom',name:'Washstand',desc:'A narrow stand with a basin of water, a jug, soap in a dish and a towel over its rail.',
 params:{wood:{def:'oak',values:Object.keys(WASH_WOOD),desc:'stand'},china:{def:'white',values:['white','blue','copper'],desc:'basin and jug'}},n:3,box:[110,82],shade:[3,8],foot:[62,34],gallery:[{china:'copper',wood:'dark'},{china:'blue',wood:'pale'}],
 place:'Against a wall, the wall at the top of the artwork, its centre 20 units inside the wall line. In every bedroom of a good inn. One square.',
 make:(L,o)=>{const c=WASH_WOOD[o.wood||'oak'],v={white:[226,222,212],blue:[104,138,178],copper:[188,110,70]}[o.china||'white'],b=box(-31,-17,62,34,2);dropShadow(L,b,11);wood(L,b,-31,-17,62,34,c,{top:200,ink:2,knots:.4});wood(L,slab(-31,-17,62,5,.3,1),-31,-17,62,5,c.map(q=>q*.84),{top:226,ink:1.3,knots:0});
  const p=circle(-6,2,12.5);dropShadow(L,p,6);ScenicBrush.metalFill(L,p,v,{b:[-18,-10,25,25],top:226,shine:180,ink:1.7});const q=circle(-6,2,9.4);bathWater(L,q,[-15,-7,19,19],[96,160,166]);ink(L,q,1.3);
  // jug: a round body, its mouth, a lip and a handle
  const h=new Path2D();h.moveTo(22,-9);h.bezierCurveTo(30,-12,30,0,23,-1);ink(L,h,4,INK,mat(230));ink(L,h,2,rgb(v,.9),mat(238,160));const j=smooth([[9,-6],[12,-11],[18,-13],[23,-9],[24,-4],[20,1],[14,2],[10,-1]]);dropShadow(L,j,6);ScenicBrush.metalFill(L,j,v,{b:[9,-13,15,15],top:244,shine:180,ink:1.6});fill(L,circle(16,-5.4,3.6),rgb(v,.32),mat(170,60));ink(L,circle(16,-5.4,3.6),1.2);
  at(L,16,9.5,()=>{const d=box(-7,-4,14,8,3);fill(L,d,rgb(v,.9),mat(214,160));ink(L,d,1.2);const s=box(-4,-2.2,8,4.4,1.6);fill(L,s,'#d8c08c',mat(222,90));ink(L,s,1)});at(L,-26,3,()=>foldedTowel(L,9,24,[216,206,186]))}});

registerScenicProp('towelRack',{cat:'washroom',name:'Towel shelf',desc:'A slatted shelf of folded and rolled towels, with a robe on a peg.',
 params:{wood:{def:'oak',values:Object.keys(WASH_WOOD),desc:'shelf'}},n:3,box:[140,70],shade:[3,7],foot:[90,26],gallery:[{wood:'dark'}],
 place:'Against a wall, the wall at the top of the artwork, its centre 16 units inside the wall line. One and a half squares.',
 make:(L,o)=>{const c=WASH_WOOD[o.wood||'oak'],b=box(-45,-13,90,26,2);dropShadow(L,b,9);fill(L,b,'#140c0a',mat(120));for(let i=0;i<4;i++)wood(L,slab(-45,-13+i*6.6,90,5.9,.3,1.4),-45,-13+i*6.6,90,5.9,c,{top:186,ink:1.3,knots:0});
  const cs=[[230,222,204],[166,72,66],[96,128,142],[206,178,122]];for(let i=0;i<3;i++)at(L,-32+i*20,0,()=>foldedTowel(L,17,20,i===1?cs[1+(R()*3|0)]:cs[0]),rr(-.05,.05));
  for(let i=0;i<3;i++)at(L,24+i*7.4,0,()=>{const q=box(-3.5,-10,7,20,3),k=cs[(i*2+1)%4];dropShadow(L,q,4);fill(L,q,rgb(k),mat(214,8));ink(L,line([-1,-9],[-1,9]),1.1,'#ffffff50');ink(L,line([1.6,-9],[1.6,9]),1.2,'#00000050');ink(L,q,1.4)})}});

registerScenicProp('bathBoiler',{cat:'washroom',name:'Bath boiler',desc:'A copper boiler set in a brick firebox: rivets, a lid with a handle, a spout with a tap and a glowing stoke hole.',
 params:{},n:3,box:[130,140],shade:[5,13],foot:[72,80],
 flames:()=>[[0,37,.5]],
 place:'In the corner or against the wall of a bath room or laundry, the wall at the top of the artwork. The stoke hole is at the bottom. One and a half squares. Blocks its squares.',
 make:(L,o)=>{const br=[150,86,62],b=slab(-36,-40,72,80,.6,3);dropShadow(L,b,16);fill(L,b,'#3a2a26',mat(150));for(let y=-40,r=0;y<39;y+=8,r++)for(let x=-36-(r%2)*9;x<36;x+=18){const x0=Math.max(-36,x),x1=Math.min(36,x+18);if(x1-x0<3)continue;const q=box(x0+.6,y+.6,x1-x0-1.2,6.8,1);fill(L,q,rgb(br,rr(.78,1.14)),mat(176,12));ink(L,q,1,'#1a0c0a')}ink(L,b,2.4);
  const s=box(-13,30,26,12,3);fill(L,s,'#1a0a06',mat(110));ink(L,s,2);for(let i=0;i<9;i++)fill(L,circle(rr(-9,9),rr(33.5,39),rr(1.4,2.8)),pick(['#ff8a30','#ffc060','#d8481c']),mat(120,0,230));
  const cu=[190,108,66],p=circle(0,-8,29);dropShadow(L,p,12);ScenicBrush.metalFill(L,p,cu,{b:[-29,-37,58,58],top:226,ink:2.1});for(let i=0;i<20;i++){const a=i/20*TAU;fill(L,circle(Math.cos(a)*25.4,-8+Math.sin(a)*25.4,1.3),rgb(cu,1.3),mat(236,200));ink(L,circle(Math.cos(a)*25.4,-8+Math.sin(a)*25.4,1.3),.7)}
  const l=circle(0,-8,19);dropShadow(L,l,6);ScenicBrush.metalFill(L,l,cu.map(v=>v*1.06),{b:[-19,-27,38,38],top:244,ink:1.7});ink(L,circle(0,-8,14.5),1,rgb(cu,.55));metal(L,line([-8,-8],[8,-8]),4,250,TONE.iron,'#dfe6f59c');const g=new Path2D();g.arc(0,-8,16.6,3.4,4.8);ink(L,g,1.8,'#ffeccca0');
  metal(L,line([27,-8],[45,-8]),6,212,TONE.bronze);metal(L,line([37,-14],[37,-2]),3,232,TONE.bronze)}});

registerScenicProp('bathStool',{cat:'washroom',name:'Bath stool and bucket',desc:'A low stool with soap, sponge and a scrubbing brush, and a pail with its ladle beside it.',
 params:{},n:4,box:100,turn:TAU,shade:[2,5],foot:[58,38],
 place:'Beside a tub or at the edge of a pool. Under one square; easily kicked over.',
 make:L=>{const c=WASH_WOOD.pale,s=box(-28,-13,30,26,4);dropShadow(L,s,8);for(let i=0;i<3;i++)wood(L,slab(-28,-13+i*8.7,30,8.4,.4,2),-28,-13+i*8.7,30,8.4,c,{top:188,ink:1.5,knots:0});
  const sp=ScenicBrush.blobPath(-20,-4,5.6,9,.14,4.6);dropShadow(L,sp,4);fill(L,sp,'#d8a850',mat(214,6));for(let i=0;i<9;i++)fill(L,circle(-20+rr(-4,4),-4+rr(-3,3),rr(.5,1)),'#7c5620');ink(L,sp,1.3);const so=box(-10,-9,9,6,2);fill(L,so,'#e6dcc0',mat(210,120));ink(L,so,1.3);
  at(L,-12,7,()=>{const q=box(-9,-3,18,6,2);dropShadow(L,q,4);for(let x=-8;x<9;x+=1.8)ink(L,line([x,2],[x+rr(-.6,.6),5]),1,'#d8c89c');wood(L,q,-9,-3,18,6,WASH_WOOD.oak,{top:216,ink:1.4,knots:0})},-.2);
  const p=circle(18,2,12.5);dropShadow(L,p,9);fill(L,p,rgb(WASH_WOOD.oak),mat(206,30));for(let i=0;i<16;i++){const a=i/16*TAU;ink(L,line([18+Math.cos(a)*9.4,2+Math.sin(a)*9.4],[18+Math.cos(a)*12.5,2+Math.sin(a)*12.5]),1,'#1a0e0ab0')}ink(L,p,3.8,INK);ink(L,p,2,rgb(TONE.iron,.9),mat(212,180));const q=circle(18,2,9.2);bathWater(L,q,[9,-7,18,18]);ink(L,q,1.5);
  ink(L,line([22,-1],[33,-14]),4.4,INK,mat(226));ink(L,line([22,-1],[33,-14]),2.4,rgb(c),mat(232));fill(L,circle(20.4,1,4.2),rgb(c,.8),mat(216));ink(L,circle(20.4,1,4.2),1.4)}});
