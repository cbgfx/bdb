/* Dalamere: bespoke artwork for the Tower of Thinking, the Shadow Temple of Doubling and the Astral Sea town.
   Everything is painted around 0,0 unless a function takes world coordinates. Colours are [0..255]. */
const MAGI=[178,104,255], MAGI_L=[.66,.34,1], MAGI_CSS='#b98cff';

/* ---- general helpers ---- */
/* a filled strip along a polyline, w units wide, as one path (every piece wound the same way, so they join) */
function dlStrip(pts,w){
 const p=new Path2D(),h=w/2;
 for(let i=0;i<pts.length-1;i++){
  const[a,b]=[pts[i],pts[i+1]],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/d*h,ny=(b[0]-a[0])/d*h;
  let q=[[a[0]+nx,a[1]+ny],[b[0]+nx,b[1]+ny],[b[0]-nx,b[1]-ny],[a[0]-nx,a[1]-ny]];
  const area=q.reduce((s,v,k)=>{const n=q[(k+1)%4];return s+v[0]*n[1]-n[0]*v[1]},0);if(area<0)q=q.reverse();
  p.moveTo(...q[0]);for(const v of q.slice(1))p.lineTo(...v);p.closePath();
 }
 for(const v of pts){p.moveTo(v[0]+h,v[1]);p.arc(v[0],v[1],h,0,TAU)}
 return p;
}
const dlBounds=(pts,pad=0)=>{const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x=Math.min(...xs)-pad,y=Math.min(...ys)-pad;return{x,y,w:Math.max(...xs)+pad-x,h:Math.max(...ys)+pad-y}};
/* engraved or raised capital letter, in colour and material */
function dlLetter(L,ch,x,y,size,col,o={}){
 for(const c of[L.a,L.m]){c.save();c.font=`bold ${size}px Georgia,"Times New Roman",serif`;c.textAlign='center';c.textBaseline='middle'}
 L.a.lineWidth=o.stroke??4;L.a.strokeStyle=INK;L.a.lineJoin='round';L.a.strokeText(ch,x,y);
 L.a.fillStyle=col;L.a.fillText(ch,x,y);L.m.fillStyle=mat(o.h??235,o.shine??120,o.glow??0);L.m.fillText(ch,x,y);
 L.a.restore();L.m.restore();
}

/* ---- Magikite ---- */
/* one faceted shard lying along its angle from x,y, lit from the upper left */
function dlShard(L,x,y,len,w,ang,c=MAGI,glow=170){
 at(L,x,y,()=>{
  const tip=[len,0],base=[-len*.12,0],l=[len*.3,-w],r=[len*.3,w],bl=[-len*.06,-w*.62],br=[-len*.06,w*.62];
  const f=(pts,k,h)=>{const p=poly(pts);fill(L,p,rgb(c.map(v=>Math.min(255,v*k+(k>1?60*(k-1):0)))),mat(h,230,glow));ink(L,p,1,'#ffffff40')};
  f([tip,l,bl,base],1.28,232);f([tip,base,br,r],.58,190);
  ink(L,poly([tip,l,bl,br,r]),2.2);ink(L,line([len*.78,-w*.16],[len*.32,-w*.56]),1.6,'#ffffffb0');
 },ang);
}
/* a cluster of shards growing out of a rubble base: s scale, dir the way they lean (radians) */
function dlCluster(L,x,y,s=1,dir=-TAU/4,c=MAGI,glow=170){
 dropShadow(L,circle(x+6*s,y+8*s,24*s),12);
 for(let i=0;i<5;i++){const a=R()*TAU,d=rr(10,20)*s;stone(L,circle(x+Math.cos(a)*d,y+Math.sin(a)*d,rr(6,10)*s),x-30*s,y-30*s,60*s,60*s,[70,62,80],{top:150,ink:2})}
 const n=5+(R()*3|0);for(let i=0;i<n;i++)dlShard(L,x+rr(-7,7)*s,y+rr(-7,7)*s,rr(26,50)*s,rr(8,13)*s,dir+rr(-1.25,1.25),c,glow);
 fill(L,circle(x,y,5*s),rgb([240,220,255]),mat(240,255,255));
}
/* the Magikite engine: a bronze containment ring around a crown of shards. Antechamber centrepiece */
function dlEngine(L,cx,cy,s=1){
 at(L,cx,cy,()=>{
  dropShadow(L,circle(0,0,118),26);
  stone(L,circle(0,0,116),-116,-116,232,232,[74,64,88],{top:176,ink:3.2,hatch:4,shine:30});
  for(let k=0;k<24;k++){const a=k/24*TAU;ink(L,line([Math.cos(a)*104,Math.sin(a)*104],[Math.cos(a)*114,Math.sin(a)*114]),2,INK,mat(110))}
  bronze(L,circle(0,0,100),8,226);
  fill(L,circle(0,0,90),'#130a1d',mat(60,0,40));
  for(let k=0;k<6;k++)at(L,0,0,()=>{const b=box(58,-11,52,22,4);dropShadow(L,b,6);fill(L,b,rgb(TONE.bronze,.82),mat(218,200));ink(L,b,2.4);iron(L,line([64,0],[96,0]),3,224);fill(L,circle(104,0,7),'#e0ad62',mat(238,220));ink(L,circle(104,0,7),1.6)},k*TAU/6+TAU/12);
  for(let k=0;k<36;k++){const a=k/36*TAU;ink(L,line([Math.cos(a)*70,Math.sin(a)*70],[Math.cos(a)*(k%3?76:82),Math.sin(a)*(k%3?76:82)]),2,'#c9a0ff',mat(200,80,230))}
  ink(L,circle(0,0,84),2.2,'#8a5ad8',mat(200,60,220));
  for(let i=0;i<11;i++){const a=i/11*TAU+rr(-.2,.2);dlShard(L,Math.cos(a)*8,Math.sin(a)*8,rr(42,66),rr(10,15),a,MAGI,190)}
  fill(L,circle(0,0,17),rgb([238,214,255]),mat(245,255,255));ink(L,circle(0,0,17),2.4);fill(L,circle(-5,-5,5),'#ffffffd0');
 },0,s);
}
/* an energy fracture across the floor: a glowing crack that follows a wandering line */
function dlFracture(L,x,y,len,ang,w=3){
 let px=x,py=y,a=ang;const pts=[[x,y]];
 for(let d=0;d<len;d+=rr(14,26)){a+=rr(-.45,.45);px+=Math.cos(a)*20;py+=Math.sin(a)*20;pts.push([px,py])}
 const p=line(...pts);ink(L,p,w+4,'#0d0716',mat(50));ink(L,p,w,rgb(MAGI,1.05),mat(150,120,255));ink(L,p,w*.4,'#f3e6ff',mat(160,140,255));
 if(R()<.8){const k=pts[(pts.length/2)|0];dlFracture(L,k[0],k[1],len*.45,a+rr(.6,1.1)*(R()<.5?-1:1),w*.6)}
}

/* ---- the Tower ---- */
/* a pelt on the floor: hide, head and four legs, fur raked out from the spine, paler toward the edges */
function dlHide(L,x,y,w,h,rot,c=[132,98,66]){
 at(L,x,y,()=>{
  const hw=w/2,hh=h/2,p=smooth([[-hw*.62,-hh*.78],[-hw*.95,-hh*.95],[-hw*.78,-hh*.45],[-hw*.86,0],[-hw*.78,hh*.45],[-hw*.98,hh*.95],[-hw*.6,hh*.78],[0,hh*.9],[hw*.55,hh*.8],[hw*.92,hh*1.02],[hw*.8,hh*.42],[hw*.98,hh*.18],[hw*1.16,0],[hw*.98,-hh*.18],[hw*.8,-hh*.42],[hw*.92,-hh*1.02],[hw*.55,-hh*.8],[0,-hh*.9]]);
  dropShadow(L,p,8);fill(L,p,rgb(c,.8),mat(150,6));
  clipTo(L,p,()=>{
   const g=L.a.createRadialGradient(0,0,4,0,0,Math.max(hw,hh)*1.1);g.addColorStop(0,rgb(c,1.25));g.addColorStop(.55,rgb(c,1));g.addColorStop(1,rgb(c,.62));L.a.fillStyle=g;L.a.fill(p);
   for(let i=0;i<14;i++){const sx=rr(-hw*.8,hw*.8),sy=rr(-hh*.65,hh*.65);fill(L,smooth(ngon(7,rr(8,16),R(),rr(5,10)).map(v=>[v[0]+sx,v[1]+sy])),rgb(c,.55),mat(146))}
   const n=Math.round(w*h/9);for(let i=0;i<n;i++){const px=rr(-hw*1.1,hw*1.15),py=rr(-hh*1.05,hh*1.05),d=py>0?1:-1,l=rr(5,12);ink(L,line([px,py],[px+rr(-2.5,2.5)+px*.02,py+d*l]),rr(.9,1.8),R()<.45?rgb(c,.5):R()<.5?rgb(c,1.45):rgb(c,1.1),mat(rr(140,162)))}
   ink(L,line([-hw*.9,0],[hw*1.05,0]),9,rgb(c,.45),mat(140));for(let i=0;i<40;i++){const px=rr(-hw*.9,hw);ink(L,line([px,rr(-3,3)],[px+rr(-2,2),rr(-9,9)]),1.4,rgb(c,.38),mat(140))}
  });
  for(let i=0;i<60;i++){const a=R()*TAU,r=1.02;const px=Math.cos(a)*hw*r,py=Math.sin(a)*hh*r;ink(L,line([px*.94,py*.94],[px*1.04,py*1.06]),1.2,rgb(c,.7),mat(150))}
  ink(L,p,2.2,'#1a100acc');
  fill(L,circle(hw*1.02,-hh*.08,2.6),'#1a1010');fill(L,circle(hw*1.02,hh*.08,2.6),'#1a1010');
 },rot);
}
/* closed double door set into a horizontal wall (painted, never opens): cx centre, y the wall line, w opening */
function dlDoorClosed(L,cx,y,w=120){
 for(const s of[-1,1]){const x=cx+(s<0?-w/2:0),q=[x+2,y-30,w/2-4,40];wood(L,slab(...q,.6,2),...q,[96,64,42],{top:190,ink:2.6});
  for(const yy of[y-20,y])iron(L,line([x+6,yy],[x+w/2-6,yy]),3.4,215);fill(L,circle(cx+s*12,y-10,4.5),'#e0ad62',mat(240,220));ink(L,circle(cx+s*12,y-10,4.5),1.4)}
 ink(L,line([cx,y-30],[cx,y+10]),2.6);
}

/* ---- the Portal Chamber ---- */
/* free-standing stone doorway: lintel along x (we see its top), jambs at the ends, threshold below. Sprite 230 x 120 */
function dlDoorway(L,o={}){
 const th=slab(-92,-12,184,40,1.2,4);dropShadow(L,th,12);stone(L,th,-92,-12,184,40,[92,84,104],{top:150,ink:2.6});
 for(let i=0;i<5;i++)ink(L,line([-80+i*40,-8],[-80+i*40,26]),1.4,'#0a060c88',mat(120));
 if(o.void!==false){const v=box(-58,-14,116,34,3);fill(L,v,'#0d0618',mat(40,0,40));ink(L,v,2)}
 for(const x of[-76,76]){const q=[x-18,-40,36,62];dropShadow(L,slab(...q),12);stone(L,slab(...q,1.2,5),...q,[120,108,134],{top:226,ink:2.8,hatch:3,shine:30});
  for(let k=0;k<3;k++)ink(L,line([x-12,-26+k*18],[x+12,-26+k*18]),1.6,'#ffffff20',mat(240))}
 const li=slab(-100,-48,200,28,1.2,5);dropShadow(L,li,14);stone(L,li,-100,-48,200,28,[134,120,148],{top:242,ink:3,hatch:4,shine:40});
 for(let i=0;i<9;i++){const x=-84+i*21;if(Math.abs(x)<16)continue;engrave(L,poly([[x,-40],[x+6,-34],[x,-28],[x-6,-34]]),1.4)}
 const k=poly([[-14,-50],[14,-50],[9,-18],[-9,-18]]);stone(L,k,-14,-50,28,32,[152,138,164],{top:248,ink:2.4});
 fill(L,circle(0,-34,6.5),rgb(MAGI),mat(242,230,255));ink(L,circle(0,-34,6.5),1.6);fill(L,circle(-2,-36,2),'#ffffffd0');
}
/* the Nyxfall portal ring on the floor: tiled band, bronze rims, Magikite stations, inner mirror-dark disc */
function dlPortalRing(L,cx,cy,r){
 at(L,cx,cy,()=>{
  dropShadow(L,circle(0,0,r+40),20);
  ringTiles(L,0,0,r,r+38,28,{tone:[[96,86,112],[84,76,100],[104,94,120]],top:210});
  bronze(L,circle(0,0,r),6,228);bronze(L,circle(0,0,r+38),5,220);
  fill(L,circle(0,0,r-2),'#100a1a',mat(70,40,20));
  for(let k=0;k<3;k++)ink(L,circle(0,0,r*(.35+k*.2)),1.4,'#8a5ad850',mat(90,60,90));
  for(let k=0;k<40;k++){const a=k/40*TAU;ink(L,line([Math.cos(a)*(r+8),Math.sin(a)*(r+8)],[Math.cos(a)*(r+16),Math.sin(a)*(r+16)]),2,'#d6b0ff',mat(214,80,220))}
  for(let k=0;k<7;k++){const a=k/7*TAU-TAU/4;at(L,Math.cos(a)*(r+19),Math.sin(a)*(r+19),()=>{const b=box(-17,-13,34,26,5);fill(L,b,rgb(TONE.bronze,.8),mat(222,200));ink(L,b,2.4);const g=poly([[0,-10],[8,0],[0,10],[-8,0]]);fill(L,g,rgb(MAGI,1.1),mat(240,230,255));ink(L,g,1.8)},a)}
 });
}

/* ---- the Shadow Temple ---- */
/* the six counterweights. Relative mass (B 17 < E 23 < F 38 < A 46 < D 59 < C 73) is visually apparent
   through footprint, thickness, silhouette, shadow depth and iron reinforcement — without showing numbers. */
const WEIGHT_STYLE={
 A:{name:'hexagonal basalt block'},B:{name:'small bronze bell weight'},C:{name:'massive iron-strapped granite monolith'},
 D:{name:'heavy verdigris bronze drum'},E:{name:'slender white marble octagon'},F:{name:'obsidian teardrop'}};
function dlWeight(L,ch){
 const lc={A:'#e9e0c8',B:'#3a1e08',C:'#f6e4bc',D:'#eaffd8',E:'#3a2a46',F:'#e8d0ff'}[ch];
 // B (17 — lightest): petite, thin-walled polished bronze bell weight
 if(ch==='B'){
  dropShadow(L,circle(0,3,20),6);
  const g=L.a.createRadialGradient(-6,-4,2,0,3,21);g.addColorStop(0,'#fae09e');g.addColorStop(.55,'#be863e');g.addColorStop(1,'#6a4016');
  fill(L,circle(0,3,20),g,mat(196,220));
  ink(L,circle(0,3,15),1.4,'#5a341090',mat(190,200));
  ink(L,circle(0,3,20),2.2);
  metal(L,circle(0,-20,5.5),3,218);
  fill(L,circle(0,-14,4),rgb(TONE.bronze),mat(212,200));ink(L,circle(0,-14,4),1.4);
 }
 // E (23 — 2nd lightest): compact, slender veined white marble octagon
 if(ch==='E'){
  const p=poly(ngon(8,24,TAU/16));dropShadow(L,p,7);
  stone(L,p,-24,-24,48,48,[232,228,220],{top:202,ink:2.4,hatch:0,shine:130});
  clipTo(L,p,()=>{for(let i=0;i<4;i++){let x=rr(-22,22),y=-26;const v=[[x,y]];for(let k=0;k<6;k++){x+=rr(-7,7);y+=9;v.push([x,y])}ink(L,line(...v),rr(.7,1.4),'#7a7088a0',mat(194,120))}});
  ink(L,poly(ngon(8,18,TAU/16)),1.2,'#9a90a690',mat(196));
 }
 // F (38 — light-medium): sleek sculpted obsidian teardrop with Magikite flecks
 if(ch==='F'){
  const p=smooth([[0,-33],[19,-6],[26,12],[14,27],[-14,27],[-26,12],[-19,-6]]);
  dropShadow(L,p,10);fill(L,p,'#1a1222',mat(212,240));
  const g=L.a.createLinearGradient(-24,-30,20,26);g.addColorStop(0,'#5c4a76');g.addColorStop(.42,'#1d1428');g.addColorStop(1,'#08050c');
  L.a.fillStyle=g;L.a.fill(p);
  ink(L,line([-12,-12],[-5,-25]),2.2,'#ffffff78',mat(238,255));
  for(const[x,y]of[[-14,14],[14,14],[0,-18]])dlShard(L,x,y,10,3.4,-TAU/4+(x/36),MAGI,200);
  ink(L,p,2.6);
 }
 // A (46 — medium-heavy): broad, chunky chiseled hexagonal basalt block
 if(ch==='A'){
  const p=poly(ngon(6,35,TAU/12));dropShadow(L,p,14);
  stone(L,p,-35,-35,70,70,[68,76,90],{top:222,ink:3.2,hatch:7,shine:42});
  const q=poly(ngon(6,25,TAU/12));stone(L,q,-25,-25,50,50,[82,90,106],{top:234,ink:2,hatch:3,shine:48});
  for(const v of ngon(6,35,TAU/12))ink(L,line([0,0],v),1.2,'#ffffff18',mat(226));
  iron(L,circle(0,-31,5),2.6,236);
 }
 // D (59 — heavy): massive squat verdigris-patinated bronze & iron drum with side lifting lugs
 if(ch==='D'){
  for(const sx of[-1,1])iron(L,line([sx*37,-11],[sx*45,-7],[sx*45,7],[sx*37,11]),5.5,232);
  dropShadow(L,circle(0,0,41),17);
  stone(L,circle(0,0,41),-41,-41,82,82,[58,132,106],{top:230,ink:3.4,hatch:4,shine:95});
  for(const r of[35,26,17])ink(L,circle(0,0,r),2.6,'#1b4638',mat(218,100));
  for(let i=0;i<16;i++){const a=R()*TAU,r=rr(10,35);ink(L,line([Math.cos(a)*r,Math.sin(a)*r],[Math.cos(a+.32)*r,Math.sin(a+.32)*r]),1.8,'#c9f0d8a0',mat(232,130))}
  bronze(L,circle(0,0,40),5.5,242);
  for(let k=0;k<8;k++){const a=k/8*TAU;fill(L,circle(Math.cos(a)*36,Math.sin(a)*36,2.8),'#e0b868',mat(246,220));ink(L,circle(Math.cos(a)*36,Math.sin(a)*36,2.8),1)}
 }
 // C (73 — heaviest): enormous bolted iron-strapped red granite monolith cube
 if(ch==='C'){
  for(const sx of[-1,1])for(const sy of[-1,1])iron(L,circle(sx*42,sy*42,6.5),3.2,238);
  const p=slab(-43,-43,86,86,1.6,6);dropShadow(L,p,22);
  stone(L,p,-43,-43,86,86,[148,68,54],{top:236,ink:3.6,hatch:12,shine:24});
  clipTo(L,p,()=>{for(let i=0;i<130;i++)fill(L,circle(rr(-42,42),rr(-42,42),rr(.9,2.5)),R()<.5?'#2a1410b0':'#f0c0a068')});
  for(const s of[-26,26]){iron(L,line([s,-44],[s,44]),6.5,242);iron(L,line([-44,s],[44,s]),5,238)}
  for(const sx of[-1,1])for(const sy of[-1,1]){
   const q=[sx>0?27:-41,sy>0?27:-41,14,14];
   fill(L,box(...q,2),rgb(TONE.iron,.85),mat(246,215));ink(L,box(...q,2),1.8);
   fill(L,circle(sx*26,sy*26,4.2),'#d2d8e4',mat(252,230));ink(L,circle(sx*26,sy*26,4.2),1.3);
  }
  ink(L,p,3.6);
 }
 const sz={B:20,E:23,F:27,A:31,D:34,C:38}[ch];
 dlLetter(L,ch,0,ch==='B'?4:ch==='F'?6:1,sz,lc,{h:ch==='C'||ch==='A'?245:240,stroke:ch==='E'||ch==='B'?2.2:4});
}
/* the counterweight cradle: iron-bound timber disc on four chains. Sprite 160 */
function dlCradle(L){
 const p=circle(0,0,64);dropShadow(L,p,14);wood(L,p,-64,-64,128,128,[118,82,52],{top:176,ink:3});
 for(let i=-3;i<=3;i++)ink(L,line([i*17,-Math.sqrt(64*64-(i*17)**2)],[i*17,Math.sqrt(64*64-(i*17)**2)]),1.4,'#2a180c90',mat(170));
 iron(L,circle(0,0,62),6,224);iron(L,circle(0,0,40),3,214);
 for(let k=0;k<4;k++){const a=k/4*TAU+TAU/8,x=Math.cos(a)*54,y=Math.sin(a)*54;fill(L,circle(x,y,8),rgb(TONE.iron,.9),mat(236,220));ink(L,circle(x,y,8),2);fill(L,circle(x,y,3),'#0b080c')}
}
/* the pulley housing set against the wall above the cradle: two cheeks and an axle; the wheel turns as a sprite */
function dlPulleyHousing(L,x,y){
 for(const s of[-1,1]){const q=[x+s*52-12,y-34,24,62];dropShadow(L,slab(...q),8);stone(L,slab(...q,1,4),...q,[110,100,120],{top:222,ink:2.6})}
 iron(L,line([x-52,y],[x+52,y]),6,230);
}
/* the key: an iron key with a skull-ringed bow. Sprite 120 x 60, bow to the left */
function dlKey(L){
 dropShadow(L,box(-46,-16,92,32,10),8);
 iron(L,line([-20,0],[38,0]),7,232);
 const bit=poly([[26,0],[46,0],[46,16],[40,16],[40,10],[34,10],[34,16],[28,16]]);fill(L,bit,rgb(TONE.iron,.9),mat(232,210));ink(L,bit,2.2);
 fill(L,circle(-34,0,17),rgb(TONE.iron,.85),mat(226,210));ink(L,circle(-34,0,17),2.6);fill(L,circle(-34,0,12),'#e8dcc4',mat(214,40));
 at(L,-34,0,()=>{const s=GLYPHS.skull();ink(L,s,2.6,INK,mat(160));fill(L,s,'#efe6d0',mat(220,60))},0,.48);
 for(const x of[-6,8])ink(L,line([x,-6],[x,6]),2.4,'#e8dcc4',mat(226,120));
 fill(L,circle(-34,-15,4),rgb(MAGI,1.1),mat(240,230,255));ink(L,circle(-34,-15,4),1.2);
}
/* the key's pedestal: stepped octagon, rune ring and a cushion of black velvet. World coordinates */
function dlPedestal(L,cx,cy){
 at(L,cx,cy,()=>{
  const b=poly(ngon(8,66,TAU/16));dropShadow(L,b,20);stone(L,b,-66,-66,132,132,[70,62,84],{top:168,ink:3,hatch:4});
  const m=poly(ngon(8,50,TAU/16));stone(L,m,-50,-50,100,100,[92,82,108],{top:206,ink:2.8,hatch:3});
  for(let k=0;k<16;k++){const a=k/16*TAU;engrave(L,poly([[Math.cos(a)*56,Math.sin(a)*56],[Math.cos(a+.08)*62,Math.sin(a+.08)*62],[Math.cos(a+.16)*56,Math.sin(a+.16)*56]]),1.2)}
  ink(L,circle(0,0,58),1.6,'#b98cff70',mat(200,60,200));
  const t=slab(-36,-24,72,48,1,6);stone(L,t,-36,-24,72,48,[120,110,134],{top:238,ink:2.6,shine:50});
  const v=box(-30,-18,60,36,6);cloth(L,v,-30,-18,60,36,[38,22,52],140);ink(L,v,2);
 });
}

/* ---- the Astral Sea ---- */
/* the silver sky below everything: luminous base, drifting nebulae and stars. Paints the whole floor */
function dlAstralSky(L,w,h){
 const g=L.a.createLinearGradient(0,0,w*.3,h);g.addColorStop(0,'#9fa3b8');g.addColorStop(.5,'#b9bccb');g.addColorStop(1,'#8d90a6');
 L.a.fillStyle=g;L.a.fillRect(0,0,w,h);fill(L,box(0,0,w,h),null,mat(40,40,150));
 for(let i=0;i<26;i++){const x=rr(0,w),y=rr(0,h),r=rr(90,260),c=pick(['#e9e9f6','#cdd0e6','#c9bfe4','#b8c6de','#f4f0ff']);L.a.save();L.a.filter=`blur(${r*.45*Q}px)`;L.a.globalAlpha=rr(.18,.42);L.a.fillStyle=c;L.a.fill(smooth(ngon(7,r,R(),r*rr(.4,.8)).map(v=>[v[0]+x,v[1]+y])));L.a.restore()}
 for(let i=0;i<14;i++){const x=rr(0,w),y=rr(0,h),a=rr(-.6,.6);L.a.save();L.a.filter=`blur(${6*Q}px)`;L.a.globalAlpha=rr(.25,.5);L.a.strokeStyle='#f6f4ff';L.a.lineWidth=rr(3,8);L.a.beginPath();L.a.moveTo(x,y);L.a.bezierCurveTo(x+120,y+80*a,x+260,y-60*a,x+420,y+40*a);L.a.stroke();L.a.restore()}
 for(let i=0;i<520;i++){const x=rr(0,w),y=rr(0,h),r=R()<.08?rr(1.6,2.6):rr(.5,1.3);fill(L,circle(x,y,r),R()<.15?'#fff4d8':'#ffffff',mat(60,60,255))}
}
/* a floating rock: its underside (seen past its edge), rim and top. pts in world units, clockwise */
function dlFloatingRock(L,pts,o={}){
 const top=smooth(pts),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0,h=Math.max(...ys)-y0,depth=o.depth??Math.max(30,h*.22);
 const under=smooth(pts.map(([x,y])=>[x+depth*.35,y+depth*(.5+.5*(y-y0)/h)]));
 L.a.save();L.a.filter=`blur(${30*Q}px)`;L.a.fillStyle='#2a2638aa';L.a.fill(smooth(pts.map(([x,y])=>[x+depth,y+depth*1.4])));L.a.restore();
 stone(L,under,x0-20,y0,w+depth+40,h+depth*1.6,[96,90,110],{top:90,ink:3,hatch:9});
 clipTo(L,under,()=>{for(let i=0;i<Math.max(8,w/18);i++){const x=x0+R()*w+depth*.3,y=y0+h*.6+R()*h*.5+depth*.6;ink(L,line([x,y-depth*.6],[x+rr(-4,4),y+depth*.5]),rr(1.5,3),'#1a1622a0',mat(70))}});
 return top;
}
/* a hipped roof seen from above: four planes about a short ridge, lit from the upper left; slates or tiles in rows,
   a dark eave line and a chimney. World coordinates, axis-aligned */
function dlRoof(L,x,y,w,h,o={}){
 const c=o.tone||[96,104,128],hor=w>=h,ov=8,X=x-ov,Y=y-ov,Wd=w+2*ov,Hd=h+2*ov,inset=Math.min(Wd,Hd)/2;
 L.a.save();L.a.filter=`blur(${14*Q}px)`;L.a.fillStyle='#14101c99';L.a.fill(box(X+16,Y+22,Wd,Hd,6));L.a.restore();
 const r0=hor?[X+inset,Y+Hd/2]:[X+Wd/2,Y+inset],r1=hor?[X+Wd-inset,Y+Hd/2]:[X+Wd/2,Y+Hd-inset];
 const NW=[X,Y],NE=[X+Wd,Y],SE=[X+Wd,Y+Hd],SW=[X,Y+Hd];
 const faces=hor?[[[NW,NE,r1,r0],1.16,236,0],[[SW,SE,r1,r0],.66,196,0],[[NW,r0,SW],1.02,222,1],[[NE,r1,SE],.8,206,1]]
                :[[[NW,SW,r1,r0],1.1,232,1],[[NE,SE,r1,r0],.7,198,1],[[NW,r0,NE],1.18,238,0],[[SW,r1,SE],.66,196,0]];
 for(const[pts,k,top,vert]of faces){const p=poly(pts);fill(L,p,rgb(c,k),mat(top,o.shine??50));
  clipTo(L,p,()=>{const step=o.row||11;
   if(!vert)for(let yy=Y+step/2;yy<Y+Hd;yy+=step){ink(L,line([X,yy],[X+Wd,yy]),1.3,rgb(c,k*.58),mat(top-14));for(let xx=X+rr(0,14);xx<X+Wd;xx+=rr(12,19))ink(L,line([xx,yy-step],[xx,yy]),1,rgb(c,k*.62),mat(top-10))}
   else for(let xx=X+step/2;xx<X+Wd;xx+=step){ink(L,line([xx,Y],[xx,Y+Hd]),1.3,rgb(c,k*.58),mat(top-14));for(let yy=Y+rr(0,14);yy<Y+Hd;yy+=rr(12,19))ink(L,line([xx-step,yy],[xx,yy]),1,rgb(c,k*.62),mat(top-10))}
   for(let i=0;i<Wd*Hd/700;i++)fill(L,box(X+R()*Wd,Y+R()*Hd,rr(5,11),rr(3,5),1),R()<.5?rgb(c,k*1.14):rgb(c,k*.8),mat(top))})}
 for(const q of[[NW,r0],[SW,r0],[NE,r1],[SE,r1],[r0,r1]]){ink(L,line(...q),5,INK,mat(246));ink(L,line(...q),2.4,rgb(c,1.45),mat(252,80))}
 ink(L,box(X,Y,Wd,Hd,2),3.2);
 if(o.chimney!==false){const cx=x+w*(o.cx??.72),cy=y+h*(o.cy??.3),q=[cx-11,cy-11,22,22];dropShadow(L,box(...q),6);stone(L,slab(...q,.8,3),...q,[132,118,120],{top:252,ink:2.2});fill(L,box(cx-6,cy-6,12,12),'#0b080c',mat(120));fill(L,box(cx-11,cy-11,22,4),'#ffffff30')}
}
/* a round tower's conical roof: wedges lit from the upper left, a finial */
function dlConeRoof(L,cx,cy,r,c=[120,96,150]){
 L.a.save();L.a.filter=`blur(${14*Q}px)`;L.a.fillStyle='#14101c99';L.a.fill(circle(cx+16,cy+22,r));L.a.restore();
 const n=24;for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,k=.75+.45*Math.cos((a+b)/2+TAU*.375),p=poly([[cx,cy],[cx+Math.cos(a)*r,cy+Math.sin(a)*r],[cx+Math.cos(b)*r,cy+Math.sin(b)*r]]);fill(L,p,rgb(c,k),mat(200+40*(k-.75),60));ink(L,line([cx,cy],[cx+Math.cos(a)*r,cy+Math.sin(a)*r]),1,rgb(c,.5),mat(200))}
 for(let k=1;k<5;k++)ink(L,circle(cx,cy,r*k/5),1.2,rgb(c,.55),mat(210));
 ink(L,circle(cx,cy,r),3);fill(L,circle(cx,cy,7),'#e0ad62',mat(250,220));ink(L,circle(cx,cy,7),1.8);
}
/* a market stall: striped canopy with a scalloped front, posts, and goods on the counter. World coordinates; rot turns it about its centre */
function dlStall(L,x,y,w,h,rot,c1,c2){
 at(L,x,y,()=>{
  const hw=w/2,hh=h/2;
  const counter=box(-hw+4,hh-4,w-8,16,3);dropShadow(L,counter,8);wood(L,counter,-hw+4,hh-4,w-8,16,[124,86,54],{top:180,ink:2.2});
  for(let i=0;i<Math.floor(w/22);i++){const gx=-hw+14+i*22;const pk=R();if(pk<.33){fill(L,circle(gx,hh+4,7),rgb(pick([[200,70,60],[220,170,60],[110,170,80]])),mat(200,60));ink(L,circle(gx,hh+4,7),1.4)}else if(pk<.66){const q=box(gx-7,hh-2,14,12,2);fill(L,q,rgb(pick([[90,120,170],[160,110,170],[200,180,140]])),mat(200,40));ink(L,q,1.4)}else{fill(L,box(gx-5,hh-3,10,14,4),rgb([150,200,220],1),mat(220,200,40));ink(L,box(gx-5,hh-3,10,14,4),1.3)}}
  const can=new Path2D();can.moveTo(-hw,-hh);can.lineTo(hw,-hh);can.lineTo(hw,hh-6);for(let i=0;i<8;i++){const xa=hw-i*w/8,xb=hw-(i+1)*w/8;can.quadraticCurveTo((xa+xb)/2,hh+6,xb,hh-6)}can.closePath();
  L.a.save();L.a.filter=`blur(${10*Q}px)`;L.a.fillStyle='#1410188c';L.a.fill(can);L.a.restore();
  fill(L,can,rgb(c1),mat(205,30));clipTo(L,can,()=>{for(let i=0;i<w/16;i++)if(i%2)fill(L,box(-hw+i*16,-hh,16,h+10),rgb(c2),mat(205,30));fill(L,box(-hw,-hh,w,h/2),'#ffffff1c',mat(214,30));for(let i=0;i<90;i++)ink(L,line([rr(-hw,hw),rr(-hh,hh)],[rr(-hw,hw),rr(-hh,hh)]),.35,R()<.5?'#0003':'#fff2')});
  ink(L,line([-hw,0],[hw,0]),1.4,'#0004',mat(220));ink(L,can,2.4);
  for(const[px,py]of[[-hw,-hh],[hw,-hh]]){fill(L,circle(px,py,4),'#4a321c',mat(230));ink(L,circle(px,py,4),1.4)}
 },rot);
}
/* an astral vessel from above: planked hull, deck, mast and a silvered sail across the beam. Sprite 380 x 170, bow to the right */
function dlShip(L,o={}){
 const c=o.hull||[110,76,50],sail=o.sail||[232,232,244];
 const hull=smooth([[-170,-6],[-160,-40],[-80,-56],[60,-54],[130,-36],[176,0],[130,36],[60,54],[-80,56],[-160,40],[-170,6]]);
 L.a.save();L.a.filter=`blur(${18*Q}px)`;L.a.fillStyle='#1a1626a0';L.a.fill(smooth([[-150,10],[-140,-20],[60,-30],[180,20],[60,70],[-140,64]]));L.a.restore();
 wood(L,hull,-176,-56,352,112,c,{top:186,ink:3.2});
 const deck=smooth([[-150,-4],[-142,-34],[-70,-44],[56,-42],[118,-26],[150,0],[118,26],[56,42],[-70,44],[-142,34],[-150,4]]);
 fill(L,deck,rgb([150,112,74]),mat(196,30));clipTo(L,deck,()=>{for(let y=-44;y<46;y+=9)ink(L,line([-160,y],[160,y]),1.2,'#3a2414a0',mat(190));for(let i=0;i<40;i++){const y=-40+(R()*9|0)*9,x=rr(-150,140);ink(L,line([x,y],[x,y+9]),1,'#3a241490',mat(190))}});
 ink(L,deck,2.2);iron(L,hull,3,220);
 const cabin=slab(-138,-26,52,52,1,5);dropShadow(L,cabin,8);wood(L,cabin,-138,-26,52,52,[96,66,44],{top:214,ink:2.4});
 for(const x of[-96,20])fill(L,box(x,-6,12,12,2),'#2a1a10',mat(170));
 fill(L,circle(150,0,9),rgb([196,240,255]),mat(244,255,255));ink(L,circle(150,0,9),2);
 for(const mx of[-20,70]){const s=smooth([[mx-18,-92],[mx+6,-60],[mx+12,0],[mx+6,60],[mx-18,92],[mx-6,60],[mx-2,0],[mx-6,-60]]);dropShadow(L,s,10);fill(L,s,rgb(sail),mat(232,90));clipTo(L,s,()=>{for(let k=-80;k<90;k+=16)ink(L,line([mx-24,k],[mx+20,k+4]),1,'#8a8aa070',mat(226))});ink(L,s,2.2);ink(L,line([mx-12,-96],[mx-12,96]),3,'#4a321c',mat(240));fill(L,circle(mx-4,0,7),'#5a3c22',mat(250));ink(L,circle(mx-4,0,7),1.8)}
 for(const[a,b]of[[[-160,-30],[-24,-88]],[[-160,30],[-24,88]],[[170,0],[66,-88]],[[170,0],[66,88]]])ink(L,line(a,b),1,'#2a1a10b0',mat(230));
}
