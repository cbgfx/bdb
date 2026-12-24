/* ---- Temples and religious environments ----------------------------------------------------------
   Generic, not tied to any deity: emblems come from the canonical GLYPHS (sun moon flame frost star eye
   wave bolt skull), colours from short lists. Pieces with candles list their flames (CB.flames) so the
   dungeon can light them in atmosphere(); the artwork itself is never animated. The canonical library
   already has ritualCircle, sarcophagus, plaque, urn, candles, rug and gargoyle. */
const CLOTH={crimson:[132,34,44],violet:[86,46,120],white:[214,208,194],green:[46,92,62],blue:[40,64,120]};
const EMBLEMS=['sun','moon','star','eye','flame','wave'];

registerScenicProp('altar',{cat:'temple',name:'Altar',desc:'A carved stone altar block draped with a cloth runner, with candle sockets, an offering dish and an emblem cut into its top.',
 params:{cloth:{def:'crimson',values:[...Object.keys(CLOTH),'none'],desc:'runner colour, or bare stone'},emblem:{def:'sun',values:EMBLEMS,desc:'carved emblem (GLYPHS)'},stone:{def:'grey',values:['grey','marble','dark'],desc:'stone'}},
 n:3,box:[170,110],foot:[140,74],gallery:[{cloth:'none',emblem:'moon',stone:'dark'},{cloth:'white',emblem:'star',stone:'marble'}],
 flames:()=>[[-56,-22,.42],[56,-22,.42]],
 place:'At the head of a nave or shrine, back against the wall at the top. Light the two candles with flame() at CB.flames. 2 x 1 squares.',
 make:(L,o)=>{const t=ScenicBrush.tones[o.stone||'grey'],c=CLOTH[o.cloth||'crimson'],b=slab(-70,-36,140,72,1.2,5);dropShadow(L,b,18);
  stone(L,b,-70,-36,140,72,pick(t),{top:200,ink:3,hatch:3});
  const top=slab(-62,-29,124,58,1,4);stone(L,top,-62,-29,124,58,pick(t).map(v=>v*1.08),{top:226,hatch:1,shine:40});
  for(const x of[-66,66])for(const y of[-32,32])fill(L,circle(x,y,2.4),'#ffffff20');
  ScenicBrush.glyph(L,o.emblem||'sun',0,8,.62);
  if(c)ScenicBrush.runner(L,-24,-40,48,82,c);
  if(c)at(L,0,0,()=>{L.a.save();L.a.globalAlpha=.75;ScenicBrush.glyph(L,o.emblem||'sun',0,0,.42,[214,178,96],0);L.a.restore()});
  for(const x of[-56,56]){bronze(L,circle(x,-22,7.5),3,225);ScenicBrush.candle(L,x,-22,4.6)}
  const d=circle(0,-14,8.5);ScenicBrush.metalFill(L,d,TONE.gold,{b:[-8,-22,16,16]});fill(L,circle(0,-14,5.4),'#3a1c14',mat(200,60));
  for(let i=0;i<3;i++)crack(L,rr(-60,60),rr(-24,24),rr(10,22))}});

registerScenicProp('pew',{cat:'temple',name:'Pew',desc:'A long wooden pew with a panelled backrest and carved end boards.',
 params:{seats:{def:3,values:[2,3,4],desc:'length in squares'},wood:{def:'oak',values:['oak','dark'],desc:'timber'}},
 n:4,box:o=>[(o.seats||3)*60+40,80],foot:[180,44],gallery:[{seats:2,wood:'dark'}],
 place:'In rows facing the altar, back toward the entrance (the backrest is at the top of the artwork: rotate by PI to face up). Seats one Medium creature per square.',
 make:(L,o)=>{const w=(o.seats||3)*60-6,c=o.wood==='dark'?pick(TONE.darkwood):pick(TONE.wood),b=box(-w/2,-20,w,40,3);dropShadow(L,b,12);
  for(let i=0;i<3;i++){const q=[-w/2+8,-4+i*7.6,w-16,7.2];wood(L,box(...q,1.5),...q,c,{top:176,ink:1.4,knots:.15})}
  const back=[-w/2+4,-20,w-8,14];wood(L,slab(...back,.5,2),...back,c.map(v=>v*1.08),{top:226,ink:2.2});
  for(let x=-w/2+30;x<w/2-20;x+=48)ink(L,box(x,-17,30,8,1.5),1,'#1c100a70',mat(214));
  for(const s of[-1,1]){const q=[s*(w/2-6)-6,-22,12,44];wood(L,slab(...q,.4,4),...q,c.map(v=>v*.86),{top:234,ink:2.2,knots:0});fill(L,circle(s*(w/2-6),-14,2.6),'#1c100a',mat(200))}
  ink(L,b,2.4)}});

registerScenicProp('prayerBench',{cat:'temple',name:'Prayer kneeler',desc:'A low kneeler with a padded cushion and a slanted rest for a book of prayers.',
 params:{cloth:{def:'crimson',values:Object.keys(CLOTH),desc:'cushion colour'}},n:4,box:[96,80],foot:[70,50],
 place:'Before an altar, statue or shrine, or in a row before the front pew. One square; does not block.',
 make:(L,o)=>{const c=CLOTH[o.cloth||'crimson'],w=pick(TONE.darkwood),b=box(-33,-22,66,44,3);dropShadow(L,b,10);
  wood(L,b,-33,-22,66,44,w,{top:170,ink:2.2});const rest=[-30,-22,60,15];wood(L,slab(...rest,.4,2),...rest,w.map(v=>v*1.15),{top:222,ink:2});
  const cu=slab(-28,0,56,18,1.4,6);cloth(L,cu,-28,0,56,18,c,140);fill(L,cu,null,mat(196));ink(L,cu,1.8);for(const x of[-14,0,14])fill(L,circle(x,9,1.4),'#e8c870',mat(210,180));
  if(R()<.6){const bk=box(-12,-20,24,11,1.5);fill(L,bk,pick(['#5a2a2a','#2a3a5a','#3a4a2a']),mat(232,40));ink(L,bk,1.4);ink(L,line([0,-20],[0,-9]),1,'#d8c090')}}});

registerScenicProp('offeringBowl',{cat:'temple',name:'Offering bowl',desc:'A broad bronze bowl on a low tripod, holding the gifts of the faithful.',
 params:{gift:{def:'coins',values:['coins','fruit','petals','ash'],desc:'what lies in it'}},n:4,box:90,turn:TAU,foot:[56,56],gallery:[{gift:'fruit'},{gift:'petals'}],
 place:'Before altars and statues, at shrine doors, beside a ritual circle. Under one square.',
 make:(L,o)=>{const g=o.gift||'coins';for(let i=0;i<3;i++){const a=i/3*TAU+.5;ink(L,line([Math.cos(a)*18,Math.sin(a)*18],[Math.cos(a)*30,Math.sin(a)*30]),4.5,INK,mat(150));ink(L,line([Math.cos(a)*18,Math.sin(a)*18],[Math.cos(a)*29,Math.sin(a)*29]),2.4,rgb(TONE.bronze,.7),mat(190,180))}
  const r=24,p=circle(0,0,r);dropShadow(L,p,10);ScenicBrush.metalFill(L,p,TONE.bronze,{b:[-r,-r,2*r,2*r],top:212});
  const inner=circle(0,0,r*.78);fill(L,inner,rgb(TONE.bronze,.5),mat(196,160));ink(L,inner,1.2,'#2a1a0c');
  clipTo(L,inner,()=>{if(g==='coins')for(let i=0;i<24;i++){const x=rr(-14,14),y=rr(-14,14),q=circle(x,y,rr(2.6,3.6));fill(L,q,pick(['#e8c060','#d8a848','#c0c4cc']),mat(230,230));ink(L,q,.6,'#3a2410')}
   else if(g==='fruit')for(const[x,y,c,s]of[[-6,-5,[178,40,36],7],[6,-3,[214,150,40],6.5],[0,7,[96,46,96],6],[-9,6,[120,150,50],5]]){const q=circle(x,y,s);ScenicBrush.dome(L,q,x,y,s,c,{top:226,shine:110});ink(L,q,1)}
   else if(g==='petals')for(let i=0;i<40;i++){const x=rr(-16,16),y=rr(-16,16),q=new Path2D();q.ellipse(x,y,3,1.8,R()*TAU,0,TAU);fill(L,q,pick(['#e8a0b8','#f0e0e8','#d87090','#f4d070']),mat(200,40))}
   else{fill(L,inner,'#5a5450',mat(180));for(let i=0;i<30;i++)fill(L,circle(rr(-15,15),rr(-15,15),rr(.6,2)),pick(['#8a8480','#2a2624','#b0a8a0']));fill(L,circle(2,-2,3),'#a04020',mat(190,0,140))}});
  ink(L,p,2)}});

registerScenicProp('incenseBurner',{cat:'temple',name:'Incense burner',desc:'A pierced bronze censer on a three-legged stand; smoke curls from its lid.',
 n:4,box:80,foot:[46,46],smoke:()=>[[0,-2]],
 place:'Beside altars and statues, flanking a door. Draw drifting smoke with motes() at CB.smoke points. Under one square.',
 make:(L,o)=>{for(let i=0;i<3;i++){const a=i/3*TAU+.3;ink(L,line([0,0],[Math.cos(a)*24,Math.sin(a)*24]),5,INK,mat(150));ink(L,line([0,0],[Math.cos(a)*23,Math.sin(a)*23]),2.8,rgb(TONE.bronze,.7),mat(200,190));fill(L,circle(Math.cos(a)*23,Math.sin(a)*23,3.2),rgb(TONE.bronze,.8),mat(205,200))}
  const r=16,p=smooth(ngon(16,r,0).map(([x,y],i)=>[x*(i%2?.9:1),y*(i%2?.9:1)]));dropShadow(L,p,8);ScenicBrush.dome(L,p,0,0,r,TONE.bronze,{top:232,shine:220,hi:1.5,lo:.55});
  for(let i=0;i<8;i++){const a=i/8*TAU;engrave(L,line([Math.cos(a)*5,Math.sin(a)*5],[Math.cos(a)*r*.9,Math.sin(a)*r*.9]),1);const m=a+TAU/16;fill(L,smooth(ngon(4,1.8,m).map(([x,y])=>[x+Math.cos(m)*r*.62,y+Math.sin(m)*r*.62])),'#140a06',mat(150))}
  ink(L,p,2);const k=circle(0,0,5);ScenicBrush.dome(L,k,0,0,5,TONE.gold,{top:250,shine:240});ink(L,k,1.4);for(let i=0;i<3;i++){const a=i/3*TAU+.3;ink(L,line([Math.cos(a)*r,Math.sin(a)*r],[Math.cos(a)*5,Math.sin(a)*5]),.8,'#d8c080a0')}
}});

const STATUE={robed:'robed',warrior:'warrior',idol:'idol'};
registerScenicProp('statue',{cat:'temple',name:'Statue',desc:'A stone figure on a square plinth, seen from above: a robed devotee holding an orb, an armoured warrior resting on a sword, or a squat, roughly hewn idol.',
 source:'Promoted from a campaign statue painter',
 params:{figure:{def:'robed',values:Object.keys(STATUE),desc:'which figure'},stone:{def:'grey',values:['grey','marble','dark'],desc:'stone'}},
 n:3,box:150,shade:[14,22],foot:[100,100],gallery:[{figure:'warrior',stone:'marble'},{figure:'idol',stone:'dark'}],
 place:'Flanking a door or altar, in niches, at the centre of a court. The figure faces the bottom of the artwork: use rot to turn it. Blocks movement; 1 or 2 squares (scale).',
 make:(L,o)=>{const t=ScenicBrush.tones[o.stone||'grey'];let c=pick(t);const f=o.figure||'robed',pl=slab(-46,-46,92,92,1.6,8);dropShadow(L,pl,20);
  stone(L,pl,-46,-46,92,92,c.map(v=>v*.62),{top:176,ink:3,hatch:2});stone(L,slab(-40,-40,80,80,1,5),-40,-40,80,80,c.map(v=>v*.7),{top:192,hatch:1});const c0=c;c=c0.map(v=>Math.min(255,v*1.18));
  ScenicBrush.tallShadow(L,0,0,20,60);const lit=k=>({top:k,ink:2.4,shine:40,hatch:1});
  const z=Math.min(1,182/Math.max(...c)),S=(p,k,top,o)=>Inked.body(L,p,c.map(v=>Math.min(255,v*z*k)),top,{d:1.8,ink:1.9,shine:36,drop:6,...o});
  if(f==='idol'){// squat and rough: knees, folded arms on the belly, a heavy head with a brow like a shelf
   S(smooth([[-27,-10],[-20,-29],[0,-34],[21,-28],[28,-8],[26,16],[12,28],[-12,29],[-27,17]]),.96,212,{drop:10,d:2.6});for(const s of[-1,1])S(smooth([[s*8,14],[s*20,10],[s*27,19],[s*20,31],[s*9,29]]),1.04,222);
   S(smooth([[-24,-4],[-14,6],[0,10],[14,6],[24,-4],[23,8],[11,18],[0,20],[-11,18],[-23,8]]),1.1,232);for(const x of[-5,-1.6,1.6,5])ink(L,line([x,11],[x*1.1,18.6]),1.1,'#2a2430b0');
   S(smooth([[-15,-22],[0,-27],[15,-22],[17.5,-8],[13,4],[0,8],[-13,4],[-17.5,-8]]),1.16,246,{d:2.4});
   for(const s of[-1,1]){const e=poly([[s*2.6,-8],[s*12,-10],[s*11,-4.4],[s*4,-4.6]]);fill(L,e,'#2a2430',mat(214));ink(L,e,1,'#17131a')}
   S(poly([[-15,-12.6],[-2,-10.4],[0,-12],[2,-10.4],[15,-12.6],[14,-16.6],[-14,-16.6]]),1.26,252,{d:1.1,drop:4,ink:1.5});S(poly([[-2,-10],[2,-10],[3.4,-1.6],[-3.4,-1.6]]),1.22,252,{d:.8,drop:2,ink:1.3});
   const m=box(-8,.8,16,4,1);fill(L,m,'#2a2430',mat(212));for(const x of[-4.6,-1.4,1.8,5])ink(L,line([x,.8],[x,4.8]),1.2,rgb(c,.9));ink(L,m,1.3);for(let i=0;i<3;i++)crack(L,rr(-20,20),rr(-28,-18),rr(6,12));return}
  if(f==='robed'){// hem spread on the plinth, shoulders and wide sleeves over it, hood last
   const hem=[];for(let i=0;i<22;i++){const a=i/22*TAU,k=i%2?.93:1.05;hem.push([Math.cos(a)*30*k,2+Math.sin(a)*(Math.sin(a)>0?31:25)*k])}S(smooth(hem),.86,206,{drop:9});for(let i=0;i<11;i++){const a=(i+.5)/11*TAU;ink(L,line([Math.cos(a)*15,2+Math.sin(a)*13],[Math.cos(a)*27,2+Math.sin(a)*(Math.sin(a)>0?28:22)]),1.3,'#2a2430a0',mat(196))}
   S(smooth([[-25,-6],[-14,-15],[0,-17],[14,-15],[25,-6],[20,6],[0,8],[-20,6]]),1,226);
   for(const s of[-1,1]){S(smooth([[s*24,-7],[s*26,3],[s*19,15],[s*7,24],[s*2,19],[s*8,8],[s*14,-3]]),1.06,234);ink(L,line([s*21,-2],[s*20,7],[s*12,16]),1,'#2a243080')}
   S(circle(0,20,6.4),1.28,248,{shine:120});Inked.spark(L,-2,17.8,1.4);
   S(smooth([[-10.5,-9],[-7,-17],[0,-20],[7,-17],[10.5,-9],[9,0],[0,4.6],[-9,0]]),1.14,250);const face=new Path2D();face.moveTo(-6.4,-1.6);face.quadraticCurveTo(0,-8,6.4,-1.6);face.quadraticCurveTo(0,4.4,-6.4,-1.6);face.closePath();fill(L,face,'#2a2430',mat(222));ink(L,line([0,-19],[0,-7]),1.1,'#2a243090')}
  else{// cloak behind, plated shoulders, crested helm, both hands on the pommel of the grounded sword
   S(smooth([[-25,-6],[-29,-24],[-14,-35],[0,-32],[14,-35],[29,-24],[25,-6],[0,0]]),.84,206,{drop:9});for(const x of[-15,-5,5,15])ink(L,line([x*.8,-10],[x*1.15,-30]),1.3,'#2a2430a0',mat(196));
   S(smooth([[-20,-10],[0,-14],[20,-10],[17,7],[0,12],[-17,7]]),1,226);
   for(const s of[-1,1]){S(smooth([[s*19,-3],[s*23,6],[s*13,17],[s*4,21],[s*2,15],[s*11,5]]),1.02,230);for(const[x,r,t]of[[24,9,236],[19.5,10,242]])S(smooth([[s*(x-9),-9-r*.1],[s*x,-r*1.1-3],[s*(x+6),-4],[s*x,r*.8-2],[s*(x-9),4]]),1.08,t,{d:1.4,drop:4})}
   S(poly([[-13,22],[13,22],[13,26.4],[-13,26.4]]),1.2,240,{d:1});S(poly([[-2.4,26],[2.4,26],[1.8,33],[-1.8,33]]),1.24,222,{d:.8,drop:3});S(circle(0,19,5.6),1.1,248,{d:1.3});ink(L,line([-3,18],[3,18]),1,'#2a243090');
   S(smooth([[-10,-7],[-7,-14.6],[7,-14.6],[10,-7],[8,2],[0,7],[-8,2]]),1.16,250);ink(L,line([-7,1],[0,3.4],[7,1]),1.7,'#2a2430');S(smooth([[0,-19],[2.8,-14],[2.2,-4],[0,-1],[-2.2,-4],[-2.8,-14]]),1.3,254,{d:.8,drop:2,ink:1.4})}
  for(let i=0;i<2;i++)crack(L,rr(-40,40),rr(-40,40),rr(10,18))}});

registerScenicProp('wayShrine',{cat:'temple',name:'Wayside shrine',desc:'A small stone shrine, open to the sky: low walls on three sides round a gilded holy sign on an altar cloth, with candles, an offering bowl and flowers in front.',
 params:{emblem:{def:'star',values:EMBLEMS,desc:'holy sign on the disc'}},n:3,box:130,foot:[80,74],
 flames:()=>[[-22,24,.36],[22,24,.36]],
 place:'At crossroads, bridges and cave mouths, or with its back to a temple wall (the wall at the top of the artwork, its centre 38 units inside the wall line). One square.',
 make:(L,o)=>{const t=pick(ScenicBrush.tones.grey),st=(x,y,w,h,k,top)=>stone(L,slab(x+.4,y+.4,w-.8,h-.8,.7,2.6),x,y,w,h,t.map(v=>v*k*rr(.95,1.05)),{top,ink:1.8,hatch:1});
  // the step it stands on
  const b=slab(-41,-36,82,72,1,4);dropShadow(L,b,14);stone(L,b,-41,-36,82,72,t.map(v=>v*.74),{top:160,ink:2.6});
  // altar cloth, hanging over the front edge
  const cl=poly([[-17,-24],[17,-24],[17.6,35],[-17.6,35]]);fill(L,cl,'#7a1f2c',mat(176,10));clipTo(L,cl,()=>{for(const x of[-9,0,9])ink(L,line([x,-24],[x+rr(-1.5,1.5),36]),2,'#4e101c80')});ink(L,cl,1.7);ink(L,line([-14,-22],[-14.4,31.5],[14.4,31.5],[14,-22]),1.5,'#d8a848',mat(180,120));for(let x=-16;x<17;x+=2.6)ink(L,line([x,35],[x+rr(-.4,.4),38.6]),1.2,'#d8a848');
  // low walls on three sides, their corner posts and round front posts
  for(const[x,w]of[[-30,19],[-11,22],[11,19]])st(x,-38,w,13,1.06,226);
  for(const s of[-1,1]){const x=s>0?28:-40;for(const[y,h]of[[-25,17],[-8,16]])st(x,y,12,h,1,220);
   const c=slab(s*34-8,-41,16,17,.6,3);dropShadow(L,c,6);stone(L,c,s*34-8,-41,16,17,t.map(v=>v*1.16),{top:244,ink:1.9,hatch:0});ink(L,circle(s*34,-32.5,4),1.1,'#2a222880');
   const q=circle(s*34,12,8);dropShadow(L,q,6);stone(L,q,s*34-8,4,16,16,t.map(v=>v*1.16),{top:240,ink:1.9,hatch:0});ink(L,circle(s*34,12,4.4),1.1,'#2a222890')}
  // the holy sign: gilded rays, an enamel disc and the emblem
  const ry=[];for(let i=0;i<32;i++){const a=i/32*TAU-TAU/4,r=i%2?12.4:i%4?17:20;ry.push([Math.cos(a)*r,-5+Math.sin(a)*r])}const rp=poly(ry);dropShadow(L,rp,8);fill(L,rp,rgb(TONE.gold,.98),mat(236,220));for(let i=0;i<32;i+=2){const a=i/32*TAU-TAU/4;ink(L,line([Math.cos(a)*11,-5+Math.sin(a)*11],[ry[i][0]*.94,-5+(ry[i][1]+5)*.94]),.9,'#6a4214b0')}ink(L,rp,1.7);
  const dk=circle(0,-5,11.6);fill(L,dk,'#efdca6',mat(246,160));ink(L,dk,1.5);ink(L,circle(0,-5,10.1),1.3,rgb(TONE.gold,1.1),mat(250,220));ScenicBrush.glyph(L,o.emblem||'star',0,-5,.32,[246,212,124],0);
  // gifts: bowl, flowers, coins, candles in their wax
  const bw=circle(0,23,7.4);dropShadow(L,bw,6);fill(L,bw,rgb(TONE.bronze,1.05),mat(232,200));ink(L,bw,1.6);fill(L,circle(0,23,5.2),'#2c1814',mat(196));for(let i=0;i<8;i++){const a=R()*TAU,d=rr(0,3.6);inkLeaf(L,Math.cos(a)*d,23+Math.sin(a)*d,R()*TAU,3.4,[214,96,104],rr(.85,1.15),222,{ink:.9})}
  for(const s of[-1,1]){const x=s*22;fill(L,smooth(ngon(9,6.6,R(),5.2).map(v=>[v[0]+x,v[1]+25])),'#d8ccb0',mat(178,60));ScenicBrush.candle(L,x,24,3.8);
   for(let k=0;k<3;k++){const fx=s*rr(25,36),fy=rr(24,33);inkLeaf(L,fx,fy,R()*TAU,6,[92,128,66],.9,186,{ink:1});for(let j=0;j<5;j++)fill(L,circle(fx+Math.cos(j*TAU/5)*1.9,fy+Math.sin(j*TAU/5)*1.9,1.5),pick(['#e8e0ee','#e6c860','#c890c8']),mat(196));fill(L,circle(fx,fy,1.2),'#a86a20')}}
  for(let i=0;i<4;i++){const x=rr(-13,13),y=rr(31,33.5),q=circle(x,y,1.9);fill(L,q,rgb(TONE.gold,1.1),mat(196,220));ink(L,q,.8)}}});

registerScenicProp('ritualVessels',{cat:'temple',name:'Ceremonial vessels',desc:'A set of sacred vessels on a small embroidered cloth: a chalice, a lidded ewer and a paten.',
 params:{metal:{def:'gold',values:['gold','silver','bronze'],desc:'metal'}},n:3,box:100,turn:TAU,foot:[70,56],
 place:'On altars and side tables, in reliquaries, carried in procession. Under one square; place on top of an altar with scale .8.',
 make:(L,o)=>{const m=TONE[o.metal||'gold'],_=Food.linen(L,64,48,[240,232,212],[206,158,70]);
  at(L,15,9,()=>{Food.plate(L,12,'none',{color:m});for(const[x,y]of[[-2.4,-1.4],[2.6,.2],[-.6,3]]){const q=circle(x,y,3.4);Inked.body(L,q,[250,238,206],214,{d:.5,ink:1,drop:2});ink(L,line([x-1.8,y],[x+1.8,y]),.7,'#b89a62');ink(L,line([x,y-1.8],[x,y+1.8]),.7,'#b89a62')}});
  at(L,-14,-3,()=>{Food.goblet(L,9.4,m);for(let i=0;i<6;i++){const a=i*TAU/6+.3;fill(L,circle(Math.cos(a)*8.1,Math.sin(a)*8.1,.95),i%2?'#c23a3a':'#3f78c0',mat(238,240));ink(L,circle(Math.cos(a)*8.1,Math.sin(a)*8.1,.95),.6)}});
  at(L,9,-13,()=>{Food.jug(L,7.4,m,m.map(v=>v*.8));Inked.body(L,circle(0,0,5),m,238,{d:.8,shine:220,ink:1.2,drop:2});Inked.body(L,circle(0,0,1.7),m.map(v=>v*1.15),248,{d:.4,shine:220,ink:1,drop:2})},2.5)}});

registerScenicProp('relicDisplay',{cat:'temple',name:'Reliquary case',desc:'A gilded case with a glass top, lined in velvet, guarding a relic.',
 params:{relic:{def:'skull',values:['skull','bone','tome'],desc:'what it holds'}},n:3,box:[120,90],foot:[90,60],gallery:[{relic:'tome'}],
 place:'In side chapels and crypts, on a plinth or table. The glass shines under moving light. 1.5 x 1 squares.',
 make:(L,o)=>{const b=box(-45,-30,90,60,4);dropShadow(L,b,12);wood(L,b,-45,-30,90,60,pick(TONE.darkwood),{top:200,ink:2.6});
  bronze(L,box(-40,-25,80,50,3),3,230);const v=box(-36,-21,72,42,2);fill(L,v,'#4a1424',mat(176));clipTo(L,v,()=>{for(let i=0;i<60;i++)ink(L,line([rr(-36,36),rr(-21,21)],[rr(-36,36),rr(-21,21)]),.4,'#00000040')});
  const r=o.relic||'skull';
  if(r==='skull')at(L,0,0,()=>{const p=smooth([[-12,-9],[0,-16],[12,-9],[12,4],[7,11],[5,16],[-5,16],[-7,11],[-12,4]]);dropShadow(L,p,5);fill(L,p,'#e6dab8',mat(214,40));ink(L,p,1.8);for(const x of[-5,5])fill(L,circle(x,0,3.4),'#140c10',mat(110));fill(L,poly([[0,5],[-2,9],[2,9]]),'#140c10')});
  else if(r==='bone')for(const s of[-1,1])at(L,0,s*6,()=>{const p=smooth([[-24,-2.5],[-28,-6],[-30,0],[-28,6],[-24,2.5],[24,2.5],[28,6],[30,0],[28,-6],[24,-2.5]]);fill(L,p,'#ddd0ae',mat(210,40));ink(L,p,1.5)},s*.15);
  else{const bk=box(-20,-14,40,28,2);fill(L,bk,'#5a2a1a',mat(214,30));ink(L,bk,1.8);fill(L,box(-17,-11,34,22,1),'#e8dcb8',mat(206));ink(L,line([0,-11],[0,11]),1.4,'#5a2a1a');for(let y=-7;y<9;y+=3.4)for(const x of[-15,3])ink(L,line([x,y],[x+rr(8,12),y]),.8,'#4a3a2a90')}
  fill(L,v,'#c8e8ff14',mat(0,255));L.a.save();L.a.clip(v);ink(L,line([-40,-12],[-8,-26]),6,'#ffffff22');ink(L,line([-26,24],[20,-26]),3,'#ffffff18');L.a.restore();   // glass: shine only
  for(const x of[-40,40])for(const y of[-25,25])fill(L,circle(x,y,2.6),rgb(TONE.gold),mat(240,240))}});

registerScenicProp('templeBanner',{cat:'temple',name:'Temple banner',desc:'A long cloth banner hung from a gilded rod, bearing an emblem, with a forked tail and tassels.',
 params:{color:{def:'crimson',values:Object.keys(CLOTH),desc:'cloth'},emblem:{def:'sun',values:EMBLEMS,desc:'emblem (GLYPHS)'}},
 n:2,box:[80,170],foot:[56,140],gallery:[{color:'violet',emblem:'moon'},{color:'blue',emblem:'wave'}],
 place:'Against walls (the rod at the top touches the wall), between columns, behind an altar. Scenery; does not block.',
 make:(L,o)=>{const c=CLOTH[o.color||'crimson'],p=poly([[-24,-60],[24,-60],[24,52],[0,40],[-24,52]]);dropShadow(L,p,10);
  cloth(L,p,-24,-60,48,112,c,220);const g=L.a.createLinearGradient(-24,0,24,0);g.addColorStop(0,'#00000030');g.addColorStop(.3,'#ffffff12');g.addColorStop(.5,'#00000000');g.addColorStop(.75,'#ffffff10');g.addColorStop(1,'#00000038');fill(L,p,g);
  const hm=L.m.createLinearGradient(-24,0,24,0);for(const[k,v]of[[0,150],[.3,176],[.55,160],[.75,174],[1,148]])hm.addColorStop(k,mat(v));fill(L,p,null,hm);
  ink(L,poly([[-19,-55],[19,-55],[19,45],[0,35],[-19,45]]),2,'#d6b25e');ink(L,p,2.2);
  at(L,0,-12,()=>{L.a.save();L.a.globalAlpha=.9;fill(L,GLYPHS[o.emblem||'sun'](),'#e0c070',mat(186,120));ink(L,GLYPHS[o.emblem||'sun'](),1.4,'#2a1a0c');L.a.restore()},0,.7);
  for(const x of[-24,24])ink(L,line([x,52],[x,62]),2,'#d6b25e');
  const rod=line([-32,-62],[32,-62]);metal(L,rod,5,230,TONE.gold,'#fff2c0b0');for(const x of[-34,34])fill(L,circle(x,-62,4),rgb(TONE.gold),mat(240,230))}});
