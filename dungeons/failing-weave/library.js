/* The Failing Weave: drawing code for this dungeon only.
   The cave outline, river, purple refuge floor and sand come from data/geometry.json, traced from the adventure's map
   with scripts/trace-map.mjs. The map image itself is never part of the page. */
const GEO=DATA.geometry,WW=GEO.size[0],HH=GEO.size[1];
const loopArea=l=>l.reduce((s,q,i)=>{const n=l[(i+1)%l.length];return s+q[0]*n[1]-n[0]*q[1]},0)/2;
const pathOf=(loops,min=0)=>{const p=new Path2D();for(const l of loops){if(Math.abs(loopArea(l))<min)continue;p.moveTo(...l[0]);for(let i=1;i<l.length;i++)p.lineTo(...l[i]);p.closePath()}return p};
const INSIDE=pathOf(GEO.inside),WATER=pathOf(GEO.water,3600),TINT=pathOf(GEO.tint,20000),SAND=pathOf(GEO.sand,12000);
// rock as one path: the whole floor, less the caves (the rectangle winds against the caves' outer loops)
const ROCK=(()=>{const p=new Path2D();p.rect(-300,-300,WW+600,HH+600);p.addPath(INSIDE);return p})();
// where things may stand: point tests in world units, on a context that never moves
const HIT=document.createElement('canvas').getContext('2d');
// VOIDS: open ground the map shows as a drop (the 12B crevasse), where nothing stands
const VOIDS=[],onLand=(x,y)=>HIT.isPointInPath(INSIDE,x,y)&&!HIT.isPointInPath(WATER,x,y)&&!VOIDS.some(p=>HIT.isPointInPath(p,x,y)),onWater=(x,y)=>HIT.isPointInPath(WATER,x,y);
// distance from a point to the nearest cave edge, rough: steps out in eight directions
const clearance=(x,y,max=90)=>{for(let d=15;d<=max;d+=15)for(let k=0;k<8;k++){const a=k*TAU/8;if(!onLand(x+Math.cos(a)*d,y+Math.sin(a)*d))return d}return max};

/* ground */
function floorDetail(T,S){
 for(let i=0;i<150;i++){const x=R()*S,y=R()*S,r=rr(20,64);fill(T,circle(x,y,r),pick(['rgba(130,128,84,.07)','rgba(52,44,36,.09)','rgba(96,104,66,.08)','rgba(110,96,80,.06)']))}
 for(let i=0;i<120;i++){const x=R()*S,y=R()*S,a=R()*TAU;for(let k=0;k<5;k++){const b=a+rr(-.7,.7),l=rr(3,7);ink(T,line([x,y],[x+Math.cos(b)*l,y+Math.sin(b)*l]),.9,pick(['#7e8a4c80','#5f6a3a80','#9aa06080']),mat(150))}}
 for(let i=0;i<900;i++)fill(T,circle(R()*S,R()*S,rr(.6,1.7)),pick(['#26201aa0','#a8a084b0','#5e5c44a0']),mat(146));
 for(let i=0;i<70;i++){const x=R()*S,y=R()*S,r=rr(2,5),p=smooth(ngon(6,r,R(),r*rr(.6,.9)).map(q=>[x+q[0],y+q[1]]));fill(T,p,rgb(pick(TONE.rock),.9),mat(165,20));ink(T,p,.8,'#1a1418a0')}
 for(let i=0;i<26;i++)crack(T,R()*S,R()*S,rr(8,20));
}
function waterDetail(T,S){
 for(let i=0;i<90;i++){const x=R()*S,y=R()*S,r=rr(30,90);fill(T,circle(x,y,r),pick(['rgba(40,130,140,.06)','rgba(10,40,52,.08)']))}
 for(let i=0;i<260;i++){const x=R()*S,y=R()*S,l=rr(6,22),a=rr(-.25,.25);ink(T,line([x,y],[x+l*.5,y+Math.sin(a)*4],[x+l,y+Math.sin(a)*2]),rr(.6,1.3),pick(['#bdf3f026','#8fe0e01e','#e8fffa30']),mat(70,240))}
}
// large soft patches of moss and damp so the floor is not one flat colour; each patch is a radial gradient (no blur)
function patches(L,list,col){for(const[x,y,r,c]of list)region(L,x-r,y-r,2*r,2*r,()=>{const g=L.a.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,c.replace(/[\d.]+\)$/,'0)'));L.a.fillStyle=g;L.a.fill(circle(x,y,r))},0)}
function caveFloor(L){
 boulders(L,{tones:[[70,66,74],[64,61,69],[76,72,78],[58,56,64]]});
 fill(L,box(0,0,WW,HH),'rgba(10,8,14,.42)');   // the rock recedes, so the caves read first
 const v=viewOf(L),b=v?[v[0],v[1],v[2]-v[0],v[3]-v[1]]:[0,0,WW,HH];
 const MOT=['rgba(112,124,70,.28)','rgba(70,58,46,.30)','rgba(126,118,86,.22)','rgba(60,74,48,.26)'],list=[];
 for(let y=0;y<HH;y+=280)for(let x=0;x<WW;x+=280)list.push([x+rr(0,280),y+rr(0,280),rr(150,300),pick(MOT)]);
 clipTo(L,INSIDE,()=>{
  fill(L,box(-10,-10,WW+20,HH+20),rgb([86,82,62]),mat(138));
  fillTexture(L,INSIDE,groundTexture('weave-floor',480,floorDetail));
  patches(L,list);
  // the refuge's purple ground and the beaches
  softFill(L.a,TINT,'rgba(96,50,128,.42)',10,b);
  softFill(L.a,SAND,'rgba(164,146,104,.82)',6,b);fill(L,SAND,null,mat(136,30));
  // the river: deep in the middle, lighter at the shore, with a sheen the lights catch
  fill(L,WATER,'#123c48',mat(46,235));
  fillTexture(L,WATER,groundTexture('weave-water',420,waterDetail));
  clipTo(L,WATER,()=>{L.a.save();L.a.filter=`blur(${12*Q}px)`;ink(L,WATER,46,'rgba(70,170,170,.55)');L.a.restore()});
  ink(L,WATER,2.4,'rgba(200,240,230,.45)',mat(120,200));
  // shadow of the rock edge falling on the floor
  softFill(L.a,ROCK,'rgba(6,4,10,.8)',12,b);
 });
 // the rock lip: a dark rim with a lit upper edge
 ink(L,INSIDE,9,'#2c272e',mat(215,20));
 L.a.save();L.a.translate(-1.2,-1.6);ink(L,INSIDE,2,'rgba(160,150,156,.45)');L.a.restore();
 ink(L,INSIDE,2.2,'#0d0a10');
 // loose stone along the edge, from the reusable rocks
 for(const l of GEO.inside){let acc=0;for(let i=0;i<l.length;i++){const a=l[i],c=l[(i+1)%l.length],d=Math.hypot(c[0]-a[0],c[1]-a[1]);acc+=d;
  while(acc>120){acc-=120;const t=R(),r=rr(7,13),x=a[0]+(c[0]-a[0])*t,y=a[1]+(c[1]-a[1])*t,n=[(a[1]-c[1])/(d||1),(c[0]-a[0])/(d||1)],o=rr(-4,8);
   place(L,'rock',x+n[0]*o,y+n[1]*o,{scale:r/23})}}}
 for(const l of GEO.inside)occludeRun(l,true);
}

/* reusable fungi, crystals and webs */
PROPS.zurkh=(L,o)=>{const r=o.r||60,c=o.color||[118,84,92],p=smooth(ngon(16,r,R(),r*rr(.9,1)).map(q=>[q[0]*rr(.93,1.06),q[1]*rr(.93,1.06)]));
 dropShadow(L,p,30);
 // the gills, seen under the rim
 fill(L,p,rgb(c,.45),mat(200));for(let i=0;i<56;i++){const a=i/56*TAU+rr(-.03,.03);ink(L,line([Math.cos(a)*r*.7,Math.sin(a)*r*.7],[Math.cos(a)*r*1.02,Math.sin(a)*r*1.02]),1,rgb(c,.3),mat(196))}
 // the dome: lit from the upper left, shaded to the lower right
 const top=smooth(ngon(16,r*.9,R(),r*.88).map(q=>[q[0]*rr(.96,1.04)-r*.04,q[1]*rr(.96,1.04)-r*.05]));
 const g=L.a.createRadialGradient(-r*.32,-r*.36,r*.05,-r*.1,-r*.1,r*1.05);g.addColorStop(0,rgb(c,1.55));g.addColorStop(.45,rgb(c,1.1));g.addColorStop(.85,rgb(c,.72));g.addColorStop(1,rgb(c,.55));
 const h=L.m.createRadialGradient(-r*.1,-r*.1,0,-r*.1,-r*.1,r);h.addColorStop(0,mat(245,70));h.addColorStop(1,mat(212,40));
 fill(L,top,g);fill(L,top,null,h);
 clipTo(L,top,()=>{for(let i=0;i<(o.spots??10);i++){const a=R()*TAU,d=rr(.08,.7)*r,s=rr(.04,.1)*r;fill(L,smooth(ngon(7,s,R(),s*.8).map(q=>[q[0]+Math.cos(a)*d,q[1]+Math.sin(a)*d])),rgb(o.spot||[226,212,188],.92),mat(240,50,o.glow||0))}
  for(let i=0;i<18;i++){const a=R()*TAU,d=rr(.2,.85)*r;ink(L,line([Math.cos(a)*d,Math.sin(a)*d],[Math.cos(a+.08)*(d+rr(4,9)),Math.sin(a+.08)*(d+rr(4,9))]),.8,rgb(c,.6))}});
 ink(L,top,1.6,rgb(c,.4));ink(L,p,2.4)};
PROPS.crystals=(L,o)=>{const c=o.color||[120,190,255],n=o.n||6;
 for(let i=0;i<n;i++){const a=R()*TAU,l=rr(16,34),w=rr(5,9),x=rr(-8,8),y=rr(-8,8);at(L,x,y,()=>{
  const p=poly([[0,-w],[l*.8,-w],[l,0],[l*.8,w],[0,w]]);dropShadow(L,p,8);fill(L,p,rgb(c,.75),mat(215,240,150));
  fill(L,poly([[0,-w],[l*.8,-w],[l,0]]),rgb(c,1.3),mat(225,255,190));ink(L,p,1.4,'#101a2a')},a)}};
PROPS.web=(L,o)=>{const r=o.r||70,k=o.spokes||11,ang=Array.from({length:k},(_,i)=>i/k*TAU+rr(-.12,.12)),len=ang.map(()=>r*rr(.75,1.05));
 ang.forEach((a,i)=>ink(L,line([0,0],[Math.cos(a)*len[i],Math.sin(a)*len[i]]),1,'#e6e2ee70',mat(180,60)));
 for(let s=.18;s<1;s+=rr(.09,.14)){const pts=ang.map((a,i)=>[Math.cos(a)*len[i]*s,Math.sin(a)*len[i]*s]);ink(L,poly(pts),.8,'#e6e2ee5a',mat(178,60))}};
reusableProp('zurkh',{n:5,box:200,turn:TAU,sizeBy:['r',60,70]});
reusableProp('crystals',{n:6,box:96,turn:TAU,vary:.1});
reusableProp('web',{n:4,box:200,turn:TAU,sizeBy:['r',70,80]});

/* set pieces, painted for this map */
// 12A-12B: the zurkhwood log across the crevasse
// the gap runs across the passage, at right angles to the log (ang); the same shape is a void for onLand
function crevassePath(cx,cy,ang){const m=new DOMMatrix().translate(cx,cy).rotate((ang+Math.PI/2)*180/Math.PI),p=new Path2D();
 p.addPath(smooth([[-120,-40],[-60,-70],[20,-62],[90,-80],[160,-50],[190,0],[150,46],[80,70],[0,58],[-80,76],[-150,42],[-185,0]].map(([x,y])=>[x*1.15,y*1.1])),m);return p}
function crevasse(L,p,cx,cy){L.a.save();L.a.filter=`blur(${22*Q}px)`;fill(L,p,'rgba(0,0,0,.85)');L.a.restore();
 const g=L.a.createRadialGradient(cx,cy,10,cx,cy,200);g.addColorStop(0,'#000');g.addColorStop(1,'#0c090e');fill(L,p,g,mat(4));
 L.a.save();L.a.translate(-1.5,-2);ink(L,p,2.4,'rgba(150,140,150,.35)');L.a.restore();ink(L,p,3,'#0d0a10')}
function logBridge(L,a,b){const d=Math.hypot(b[0]-a[0],b[1]-a[1]),ang=Math.atan2(b[1]-a[1],b[0]-a[0]);
 at(L,a[0],a[1],()=>{const p=smooth([[0,-22],[d*.5,-25],[d,-21],[d+8,0],[d,21],[d*.5,24],[0,22],[-8,0]]);dropShadow(L,p,26);
  wood(L,p,-8,-25,d+16,50,[124,100,82],{top:210,knots:5});
  for(let i=0;i<10;i++){const x=rr(20,d-20),y=rr(-14,10);ink(L,line([x,y],[x+rr(14,40),y+rr(-2,2)]),1.3,'#3a2a22a0')}
  for(const t of[.08,.92])fill(L,smooth(ngon(9,19,0,17).map(q=>[d*t+q[0]*.5,q[1]])),'#8a6e58',mat(214))},ang)}
// 10 and 11C: the arch gates, drawn as a sprite that the DM shows once found
const archGate=(len=150)=>spriteLayer(len+40,80,L=>{const p=slab(-len/2,-22,len,44,2,8);dropShadow(L,p,14);stone(L,p,-len/2,-22,len,44,[168,160,140],{top:215,ink:3});
 for(let x=-len/2+20;x<len/2;x+=26)engrave(L,line([x,-14],[x,14]),2);ink(L,slab(-len/2+6,-14,len-12,28,1.2,6),1.6,'#2a2420')});
// 16A: the petrified otyugh
function otyugh(L,x,y){at(L,x,y,()=>{const body=smooth(ngon(11,44,R(),38).map(q=>[q[0]*rr(.85,1.1),q[1]*rr(.85,1.1)]));
 for(let i=0;i<3;i++){const a=-1.2+i*.9,t=line([0,0],[Math.cos(a)*60,Math.sin(a)*60],[Math.cos(a+.4)*92,Math.sin(a+.4)*92]);dropShadow(L,t,8);L.a.lineCap='round';ink(L,t,14,'#6c6a66',mat(200));ink(L,t,9,'#8a8780',mat(205))}
 dropShadow(L,body,20);stone(L,body,-48,-44,96,88,[128,124,116],{top:215,ink:3});
 fill(L,circle(-12,-8,13),'#55524e',mat(190));fill(L,circle(14,-12,6),'#3e3c3a',mat(170));crack(L,0,10,26)})}
// 16A: the fracture under the island, a sprite faded in by the finale
const fracture=()=>spriteLayer(260,260,L=>{const p=smooth(Array.from({length:18},(_,i)=>{const a=i/18*TAU,r=i%2?rr(30,48):rr(70,96);return[Math.cos(a)*r,Math.sin(a)*r*.8]}));
 fill(L,p,'#05030a',mat(10,0,0));for(let i=0;i<9;i++){const a=R()*TAU;ink(L,line([0,0],[Math.cos(a)*rr(40,110),Math.sin(a)*rr(40,90)]),rr(1.5,3.5),'#b88cff',mat(60,0,255))}
 ink(L,p,3,'#9a6cff',mat(80,0,230))});
// 16B: the boat the party's shared memory makes; stable or unstable is the DM's result of the check
const memoryBoat=()=>spriteLayer(220,110,L=>{const hull=smooth([[-96,0],[-70,-28],[40,-32],[96,0],[40,32],[-70,28]]);
 fill(L,hull,'#cfe7ff',mat(170,120,150));ink(L,hull,3,'#e8f4ff',mat(180,120,200));for(const x of[-40,0,40])ink(L,line([x,-28],[x,28]),3,'#a8c8f0',mat(175,120,140));fill(L,smooth([[-80,0],[-60,-18],[40,-22],[80,0],[40,22],[-60,18]]),'#7fa8d860',mat(150,80,90))});

/* objects the notes name, placed with artistic discretion (the map does not draw them); scenery only, no rules */
// 14: a raft of lashed planks with its pole beside it
function raft(L,x,y,rot){at(L,x,y,()=>{const w=150,h=96,b=box(-w/2,-h/2,w,h,6);dropShadow(L,b,16);
 for(let i=0;i<6;i++){const q=[-w/2,-h/2+i*h/6,w,h/6-1.2];wood(L,slab(...q,.8,3),...q,pick(TONE.wood),{top:192,knots:1})}
 for(const x of[-w*.36,0,w*.36]){fill(L,box(x-5,-h/2-4,10,h+8,3),'#6b5238',mat(200));for(let k=-2;k<=2;k++)ink(L,line([x-6,k*h/5],[x+6,k*h/5+3]),1.4,'#c8b088',mat(205))}
 const pole=line([-w/2-10,h/2+16],[w/2+40,h/2+4]);dropShadow(L,pole,8);L.a.lineCap='round';ink(L,pole,7,'#4a3a2c',mat(196));ink(L,pole,4.5,'#8a6c4c',mat(204))},rot)}
// 18: the damaged rowboat, part on the shore, planks sprung and river water inside
function brokenRowboat(L,x,y,rot){at(L,x,y,()=>{const hull=smooth([[-86,0],[-70,-24],[-10,-34],[60,-26],[92,0],[60,26],[-10,34],[-70,24]]);
 dropShadow(L,hull,18);wood(L,hull,-92,-34,184,68,[110,84,62],{top:196,ink:3,knots:2});
 const inner=smooth([[-72,0],[-58,-16],[-6,-24],[52,-18],[76,0],[52,18],[-6,24],[-58,16]]);fill(L,inner,'#3a2a20',mat(150));
 clipTo(L,inner,()=>{fill(L,smooth([[-20,-4],[20,-20],[60,-10],[70,8],[30,22],[-10,18]]),'rgba(30,90,100,.75)',mat(60,220));for(let i=-50;i<60;i+=26)ink(L,line([i,-24],[i+2,24]),4,'#5a4430',mat(170))});
 fill(L,smooth([[8,-34],[24,-38],[34,-30],[28,-22],[14,-24]]),'#120c08',mat(40));for(const[a,b]of[[[10,-30],[0,-46]],[[26,-32],[34,-48]],[[30,-26],[46,-40]]])ink(L,line(a,b),3,'#6e5440',mat(190));
 const oar=line([-40,46],[70,58]);L.a.lineCap='round';ink(L,oar,5,'#5a4632',mat(190));fill(L,box(56,50,30,14,6),'#6e5640',mat(192))},rot)}
// 21A: Klaabu, the refugees' statue: rough-hewn stone on a plinth
function klaabu(L,x,y){at(L,x,y,()=>{const plinth=slab(-46,-46,92,92,2.4,10);dropShadow(L,plinth,22);stone(L,plinth,-46,-46,92,92,[104,98,108],{top:200,ink:3});
 const body=smooth([[-26,-8],[-20,-30],[0,-38],[22,-28],[28,-6],[24,18],[10,30],[-12,30],[-26,16]]);dropShadow(L,body,14);stone(L,body,-28,-38,56,68,[132,124,138],{top:235,ink:2.6,shine:40});
 const head=smooth(ngon(9,15,R(),13).map(q=>[q[0],q[1]-22]));stone(L,head,-15,-35,30,26,[146,138,150],{top:245,ink:2.2});
 for(const s of[-1,1])fill(L,circle(s*6,-24,2.6),'#2a2430',mat(210));for(let i=0;i<5;i++)engrave(L,line([rr(-18,18),rr(-6,20)],[rr(-18,18),rr(-6,20)]),1.6)},0,1.5)}
