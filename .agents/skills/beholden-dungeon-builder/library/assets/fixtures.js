/* ---- Lighting fixtures ------------------------------------------------------------------------
   The fixture is the artwork; its flame is never painted. Each piece lists where its flames burn
   (CB.flames: draw them with flame() in atmosphere()) or, for magical lamps, its glows (a light()).
   Put one environmentLights() light per fixture, not per flame. Wall pieces are drawn with the wall
   at the top of the artwork: stand them on a wall line and rotate for other walls. Everything here
   is upright artwork: turn is 0 so the flame points stay where the wicks are.
   The canonical library already has torch (a wall cup seen from above), candles, lantern and brazier. */
const WAX=[[236,222,184],[226,210,170],[244,236,214]];

registerScenicProp('wallTorch',{cat:'lighting',name:'Wall torch',desc:'A pitch torch in an iron bracket fixed to the wall: back plate, a forged arm and a ring cup, the wrapped head angled out into the room.',
 params:{metal:{def:'iron',values:['iron','bronze'],desc:'bracket metal'}},n:3,box:[70,80],foot:[40,52],gallery:[{metal:'bronze'}],
 flames:()=>[[0,20,.62]],
 place:'On a wall line, wall at the top of the artwork. Every 3 or 4 squares along a corridor. Flame at CB.flames; one light each.',
 make:(L,o)=>{const t=o.metal==='bronze'?TONE.bronze:TONE.iron,met=(p,w,h)=>metal(L,p,w,h,t,o.metal==='bronze'?'#ffdc9a9c':'#dfe6f59c');
  const pl=box(-12,-26,24,14,2);dropShadow(L,pl,6);ScenicBrush.metalFill(L,pl,t,{b:[-12,-26,24,14],top:230});for(const x of[-7,7])fill(L,circle(x,-19,1.8),'#140c08',mat(200));
  ScenicBrush.softShadow(L,line([0,-12],[0,8],[3,20]),8,'#000a');met(line([0,-14],[0,4]),4,226);met(circle(0,6,6),2.6,232);
  const stick=line([0,2],[1.5,14]);ink(L,stick,6,INK,mat(150));ink(L,stick,4,'#6a4a2c',mat(200,10));
  const head=ScenicBrush.blobPath(1.5,17,7.5,9,.12,6.5);fill(L,head,'#2a1c14',mat(206,20));clipTo(L,head,()=>{for(let i=0;i<5;i++)ink(L,line([-6,12+i*2.4],[9,14+i*2.4]),1.2,'#5a3c22c0');fill(L,circle(2,17,4),'#ff8a30',mat(150,0,230))});ink(L,head,1.4)}});

registerScenicProp('standingTorch',{cat:'lighting',name:'Standing torch',desc:'A tall iron torch stand on three splayed feet, its basket head packed with burning pitch.',
 n:3,box:90,foot:[50,50],flames:()=>[[0,0,.78]],
 place:'Free-standing: flanking a throne, door or altar, around a camp or a ritual. Blocks its own square only at the base. Flame at CB.flames; one light.',
 make:(L,o)=>{ScenicBrush.tallShadow(L,0,0,6,70);for(let i=0;i<3;i++){const a=i/3*TAU+R()*.2+.4,e=[Math.cos(a)*22,Math.sin(a)*22];iron(L,line([0,0],[e[0]*.6,e[1]*.6],e),3.4,214);fill(L,circle(...e,3.6),rgb(TONE.iron,1.05),mat(226,200));ink(L,circle(...e,3.6),1.2)}
  const bk=circle(0,0,11);fill(L,bk,'#120c0c',mat(160));for(let i=0;i<8;i++){const a=i/8*TAU;iron(L,line([Math.cos(a)*5,Math.sin(a)*5],[Math.cos(a)*12,Math.sin(a)*12]),1.8,230)}
  iron(L,circle(0,0,12),2.6,236);clipTo(L,circle(0,0,9),()=>{for(let i=0;i<9;i++){const x=rr(-7,7),y=rr(-7,7),p=ScenicBrush.blobPath(x,y,rr(2,3.5),6,.3);fill(L,p,R()<.5?'#ff7a24':'#3a2216',mat(150,0,R()<.5?230:20))}})}});

registerScenicProp('candelabra',{cat:'lighting',name:'Candelabra',desc:'A five-branched brass candelabra seen from above: curving arms from a central stem, a drip pan under each candle, three clawed feet.',
 params:{metal:{def:'brass',values:['brass','silver','iron'],desc:'finish'}},n:3,box:110,foot:[84,60],gallery:[{metal:'silver'},{metal:'iron'}],
 flames:()=>[[-34,-4,.3],[-17,-15,.3],[0,-20,.3],[17,-15,.3],[34,-4,.3]],
 place:'On altars, tables and floors of halls and chapels. Light with flame() at CB.flames; one light for the whole piece.',
 make:(L,o)=>{const t={brass:TONE.gold,silver:[196,200,212],iron:TONE.iron}[o.metal||'brass'],lit=o.metal==='iron'?'#dfe6f59c':'#fff0c8a0',pts=[[-34,-4],[-17,-15],[0,-20],[17,-15],[34,-4]];
  for(let i=0;i<3;i++){const a=i/3*TAU+TAU/4,e=[Math.cos(a)*15,Math.sin(a)*15+6];metal(L,line([0,6],e),3,214,t,lit);fill(L,circle(...e,3),rgb(t,1.05),mat(226,220));ink(L,circle(...e,3),1)}
  ScenicBrush.softShadow(L,(()=>{const p=new Path2D();for(const q of pts){p.moveTo(0,6);p.quadraticCurveTo(q[0]*.4,q[1]+14,q[0],q[1])}return p})(),8,'#0009');
  for(const q of pts)if(q[0])metal(L,(()=>{const p=new Path2D();p.moveTo(0,6);p.quadraticCurveTo(q[0]*.45,q[1]+16,q[0],q[1]);return p})(),3.2,226,t,lit);
  metal(L,line([0,6],[0,-20]),3.6,230,t,lit);const hub=circle(0,6,6);ScenicBrush.metalFill(L,hub,t,{b:[-6,0,12,12],top:240});
  for(const[x,y]of pts){const pan=circle(x,y,6.8);ScenicBrush.metalFill(L,pan,t,{b:[x-7,y-7,14,14],top:236,ink:1.4});ScenicBrush.candle(L,x,y,3.6,pick(WAX))}}});

registerScenicProp('chandelier',{cat:'lighting',name:'Chandelier',desc:'An iron wheel chandelier hung from chains, candles round its rim. It hangs above the room: the map shows only the faint ring its candles throw down; the wheel itself is an overhead sprite drawn above tokens.',
 params:{candles:{def:8,values:[6,8,12],desc:'candles round the rim'}},n:2,box:170,foot:[140,140],gallery:[{candles:12}],
 flames:o=>Array.from({length:o.candles??8},(_,i)=>{const a=i/(o.candles??8)*TAU;return[Math.cos(a)*56,Math.sin(a)*56,.3]}),
 sprites:{overhead:{make:o=>spriteLayer(150,150,L=>{const n=o.candles??8,r=56;
   for(let i=0;i<4;i++){const a=i/4*TAU+TAU/8,p=new Path2D();for(let k=0;k<9;k++){const d=r*k/8;p.moveTo(Math.cos(a)*d-2,Math.sin(a)*d);p.ellipse(Math.cos(a)*(d+3.5),Math.sin(a)*(d+3.5),3.4,1.8,a,0,TAU)}ink(L,p,1.4,'#c8ccd4',mat(230,200));ink(L,p,.6,'#20181c')}
   const w=circle(0,0,r+4);w.arc(0,0,r-4,0,TAU,true);fill(L,w,rgb(TONE.iron,.9),mat(220,210));ink(L,w,1.6);ink(L,circle(-1,-1,r),1,'#e0e6f070');
   for(let i=0;i<n;i++){const a=i/n*TAU,x=Math.cos(a)*r,y=Math.sin(a)*r;fill(L,circle(x,y,6),rgb(TONE.iron,1.1),mat(232,210));ink(L,circle(x,y,6),1.2);ScenicBrush.candle(L,x,y,3.4,pick(WAX))}
   const hub=circle(0,0,8);ScenicBrush.metalFill(L,hub,TONE.iron,{b:[-8,-8,16,16],top:248});fill(L,circle(0,0,3),'#1a1418')},78),motion:'still',alpha:1}},
 place:'Over a hall, chapel or tavern floor. Paint the map, put(\'chandelier.overhead\',x,y) in draw() so tokens pass beneath, flames at CB.flames drawn after it. Does not block movement.',
 shade:[0,0],
 make:L=>{const shadow=L.s||L.a,g=shadow.createRadialGradient(0,0,30,0,0,66);
  g.addColorStop(0,'#0000');g.addColorStop(.75,'#0000002a');g.addColorStop(1,'#0000');
  shadow.fillStyle=g;shadow.fill(circle(0,0,66))}});

registerScenicProp('oilLamp',{cat:'lighting',name:'Oil lamp',desc:'A small lamp of glazed clay or brass: a round reservoir, a pinched spout for the wick and a loop handle.',
 params:{body:{def:'clay',values:['clay','brass','green'],desc:'material'}},n:4,box:60,foot:[34,22],gallery:[{body:'brass'}],
 flames:()=>[[15,0,.22]],
 place:'On tables, shelves, altars, niches and desks; in hands. Tiny: several to a square. Flame at CB.flames; a small light.',
 make:(L,o)=>{const c={clay:[176,104,70],brass:TONE.gold,green:[70,120,96]}[o.body||'clay'],b=smooth([[-12,-8],[0,-9.5],[10,-5],[17,-1.5],[17,1.5],[10,5],[0,9.5],[-12,8],[-15,0]]);
  dropShadow(L,b,5);if(o.body==='brass')ScenicBrush.metalFill(L,b,c,{b:[-15,-9,32,18],top:220,ink:1.6});else{ScenicBrush.dome(L,b,0,0,12,c,{top:220,shine:o.body==='green'?140:50});ink(L,b,1.6)}
  const loop=new Path2D();loop.ellipse(-16,0,4.5,3.4,0,0,TAU);ink(L,loop,3.6,INK);ink(L,loop,2,rgb(c,.9),mat(206,60));
  fill(L,circle(-1,0,4.4),'#1a0e0a',mat(150,200));ink(L,circle(-1,0,4.4),1.2,rgb(c,1.25));fill(L,circle(14.5,0,1.6),'#3a2410')}});

registerScenicProp('fireBowl',{cat:'lighting',name:'Fire bowl',desc:'A wide bronze bowl of coals on a fluted stone pedestal: the brazier of a hall or temple, taller and grander than the tripod brazier.',
 params:{stone:{def:'grey',values:['grey','marble','dark'],desc:'pedestal stone'}},n:3,box:120,shade:[12,20],foot:[76,76],gallery:[{stone:'marble'}],
 flames:()=>[[0,0,1.05]],
 place:'Flanking a throne, altar or great door; down the length of a hall. Blocks its square. Flame at CB.flames; one strong light.',
 make:(L,o)=>{const c=pick(ScenicBrush.tones[o.stone||'grey']);ScenicBrush.tallShadow(L,0,0,26,90);const ped=poly(ngon(8,36,TAU/16));dropShadow(L,ped,14);stone(L,ped,-36,-36,72,72,c.map(v=>v*.86),{top:184,ink:2.6,hatch:2});
  for(let i=0;i<8;i++){const a=i/8*TAU+TAU/16;engrave(L,line([Math.cos(a)*30,Math.sin(a)*30],[Math.cos(a)*35,Math.sin(a)*35]),1.2)}
  const bw=circle(0,0,29);ScenicBrush.metalFill(L,bw,TONE.bronze,{b:[-29,-29,58,58],top:226,ink:2.4});metal(L,circle(0,0,26.5),2.4,236);
  clipTo(L,circle(0,0,23),()=>{fill(L,circle(0,0,23),'#1a1010',mat(150));for(let i=0;i<34;i++){const x=rr(-21,21),y=rr(-21,21),r=rr(3,6),h=Math.hypot(x,y)<rr(10,17),p=smooth(ngon(6,r,R()).map(v=>[v[0]+x,v[1]+y]));
   fill(L,p,h?pick(['#ff7a26','#ff9a3a','#d8501c']):pick(['#2a1c1c','#3a2620','#1a1212']),mat(150,0,h?235:15));ink(L,p,1)}});ink(L,circle(0,0,23),1.6)}});

registerScenicProp('magicLamp',{cat:'lighting',name:'Magical lamp',desc:'A caged brass lamp on a short stand whose light is a floating mote of cold fire, no flame and no smoke. The mote is a separate sprite that pulses.',
 params:{color:{def:'azure',values:Object.keys(ARC),desc:'light colour'}},n:3,box:80,foot:[44,44],gallery:[{color:'emerald'},{color:'violet'}],
 sprites:{mote:{make:o=>spriteLayer(40,40,L=>{const c=ARC[o.color||'azure'],g=L.a.createRadialGradient(0,0,0,0,0,16);g.addColorStop(0,'#ffffff');g.addColorStop(.3,rgba(c,.9));g.addColorStop(1,rgba(c,0));fill(L,circle(0,0,16),g,mat(220,0,255))},79),motion:'pulse',alpha:1}},
 glows:o=>[[0,0,1,arcLight(ARC[o.color||'azure'])]],
 place:'Wizard towers, elven halls, ancient vaults, anywhere fire is unwelcome. One light (the glow) per lamp; the mote sprite shows it lit.',
 make:(L,o)=>{const c=ARC[o.color||'azure'];ScenicBrush.tallShadow(L,0,0,8,40);const b=circle(0,0,18);dropShadow(L,b,8);
  const g=L.a.createRadialGradient(0,0,0,0,0,15);g.addColorStop(0,rgba(c,.8));g.addColorStop(1,rgba(c,.15));fill(L,circle(0,0,15),'#14101c',mat(130));fill(L,circle(0,0,15),g,mat(200,0,200));
  for(let i=0;i<6;i++){const a=i/6*TAU;metal(L,line([Math.cos(a)*7,Math.sin(a)*7],[Math.cos(a)*16,Math.sin(a)*16]),2.2,234,TONE.gold,'#fff0c8a0')}
  metal(L,circle(0,0,16),3,226,TONE.gold,'#fff0c8a0');metal(L,circle(0,0,7),2,240,TONE.gold,'#fff0c8a0');
  const top=circle(0,0,4);ScenicBrush.metalFill(L,top,TONE.gold,{b:[-4,-4,8,8],top:250,ink:1.2})}});

registerScenicProp('pricketStand',{cat:'lighting',name:'Votive pricket stand',desc:'A long iron rack of spikes holding votive candles, two tiers, some burnt down, some unlit: the candle stand before a shrine.',
 params:{lit:{def:6,values:[3,6,10],desc:'candles burning'}},n:3,box:[150,80],foot:[124,44],gallery:[{lit:3}],
 flames:o=>{const n=o.lit??6,all=[];for(let i=0;i<10;i++)all.push([-50+i*11.1,i%2?-8:8,.2]);return all.filter((_,i)=>(i*7)%10<n)},
 place:'Before a statue, shrine or altar, against a chapel wall. Flames at CB.flames; one light for the stand. The lit count is a parameter, so the DM can show a shrine well kept or neglected.',
 make:(L,o)=>{const n=o.lit??6,b=box(-60,-18,120,36,3);dropShadow(L,b,10);fill(L,b,'#140e10',mat(140));for(const y of[-12,12])iron(L,line([-58,y],[58,y]),3,224);for(const x of[-60,60])iron(L,line([x,-18],[x,18]),3,214);
  iron(L,line([-58,0],[58,0]),2,206);
  for(let i=0;i<10;i++){const x=-50+i*11.1,y=i%2?-8:8,on=(i*7)%10<n;dropShadow(L,circle(x,y,4),3);
   if(on||R()<.7){const h=on?rr(3.4,4):rr(2.6,3.6);ScenicBrush.candle(L,x,y,h,pick(WAX));if(!on)fill(L,circle(x,y,1.4),'#1a1010')}else{fill(L,circle(x,y,2.6),'#d8c8a0',mat(170));iron(L,circle(x,y,1.4),1,240)}}
  for(let i=0;i<14;i++)fill(L,ScenicBrush.blobPath(rr(-56,56),rr(-15,15),rr(1.4,3),6,.3),'#e8dcbcb0',mat(170,30))}});
