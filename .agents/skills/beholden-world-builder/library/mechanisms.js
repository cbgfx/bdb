/* ============================================================================
   MECHANISMS  (library/mechanisms.js): puzzle pieces, doors, magic, as PROPS.
   Things that MOVE or GLOW should be sprites, not baked into the map:
     sprites:{ lever:()=>spriteLayer(90,90,L=>PROPS.leverArm(L,{})) }
     draw(){ put('lever', x, y, {rot, glow, shadow:true}) }
   Painted self-glow is the blue material channel; put(...,{glow}) scales it live.
   ========================================================================== */

/* ---- glyphs: Path2D symbols about 46 units across, centred on 0,0 ---------- */
const GLYPHS={
 /* [golden] */ sun(){const p=new Path2D(),q=(t,r)=>[Math.cos(t)*r,Math.sin(t)*r];p.arc(0,0,9,0,TAU);p.closePath();for(let k=0;k<8;k++){const t=k*TAU/8;p.moveTo(...q(t-.17,13));p.lineTo(...q(t,k%2?20:24));p.lineTo(...q(t+.17,13));p.closePath()}return p},
 /* [golden] */ moon(){const p=new Path2D();p.moveTo(6,-21);p.bezierCurveTo(-27,-19,-27,19,6,21);p.bezierCurveTo(-10,12,-10,-12,6,-21);p.closePath();p.moveTo(14,-7);p.lineTo(16,-2);p.lineTo(21,0);p.lineTo(16,2);p.lineTo(14,7);p.lineTo(12,2);p.lineTo(7,0);p.lineTo(12,-2);p.closePath();return p},
 /* [golden] */ flame(){const p=new Path2D();p.moveTo(2,-25);p.bezierCurveTo(6,-12,19,-7,15,8);p.bezierCurveTo(13,19,4,22,0,22);p.bezierCurveTo(-10,22,-18,13,-14,1);p.bezierCurveTo(-12,-4,-9,-5,-8,-11);p.bezierCurveTo(-4,-7,-4,-4,-4,-1);p.bezierCurveTo(2,-8,3,-15,2,-25);p.closePath();p.moveTo(1,17);p.bezierCurveTo(8,14,8,7,2,1);p.bezierCurveTo(2,8,-6,9,-5,13);p.bezierCurveTo(-4,16,-2,17,1,17);p.closePath();return p},
 /* [golden] */ frost(){const p=new Path2D();for(let k=0;k<6;k++){const t=k*TAU/6,q=(r,o)=>[Math.cos(t)*r-Math.sin(t)*o,Math.sin(t)*r+Math.cos(t)*o];for(const s of[[[0,-1.7],[23,-1.7],[23,1.7],[0,1.7]],[[11,0],[17,7.5],[19.5,5.5],[14,-1]],[[11,0],[17,-7.5],[19.5,-5.5],[14,1]]]){s.forEach((v,n)=>n?p.lineTo(...q(...v)):p.moveTo(...q(...v)));p.closePath()}}return p},
 star(){return poly(Array.from({length:10},(_,i)=>{const t=i/10*TAU-TAU/4,r=i%2?9:23;return[Math.cos(t)*r,Math.sin(t)*r]}))},
 eye(){const p=new Path2D();p.moveTo(-23,0);p.quadraticCurveTo(0,-23,23,0);p.quadraticCurveTo(0,23,-23,0);p.closePath();p.moveTo(8,0);p.arc(0,0,8,0,TAU,true);p.closePath();p.moveTo(3.5,0);p.arc(0,0,3.5,0,TAU);p.closePath();return p},
 wave(){const p=new Path2D();for(const y of[-11,1,13]){p.moveTo(-22,y);p.bezierCurveTo(-13,y-13,-9,y-13,0,y-3);p.bezierCurveTo(9,y+5,13,y+5,22,y-5);p.lineTo(22,y);p.bezierCurveTo(13,y+11,9,y+11,0,y+3);p.bezierCurveTo(-9,y-6,-13,y-6,-22,y+5);p.closePath()}return p},
 bolt(){return poly([[6,-24],[-13,4],[-2,4],[-7,24],[14,-6],[3,-6]])},
 skull(){const p=smooth([[-15,-12],[0,-22],[15,-12],[16,2],[9,9],[8,19],[-8,19],[-9,9],[-16,2]]);for(const x of[-6.5,6.5]){p.moveTo(x+4.4,-1);p.arc(x,-1,4.4,0,TAU,true);p.closePath()}p.moveTo(0,5);p.lineTo(-2.5,10);p.lineTo(2.5,10);p.closePath();return p}
};
/* glowing inlaid symbol */
function glyphInlay(L,name,color,sc=1){const g=GLYPHS[name]();at(L,0,0,()=>{ink(L,g,5,INK,mat(130));fill(L,g,rgb(color.map(v=>v*.82+40)),mat(225,120,255))},0,sc)}

/* ---- puzzle pieces ------------------------------------------------------------ */
/* [golden] bronze-bound seal pillar. sprite size 128. color [0..255] */
PROPS.sealPillar=(L,o)=>{const c=o.color||[200,160,90];
 stone(L,circle(0,0,55),-55,-55,110,110,o.stone||[120,106,112],{top:150,ink:3.4});
 for(let k=0;k<12;k++){const t=k/12*TAU;ink(L,line([Math.cos(t)*41,Math.sin(t)*41],[Math.cos(t)*54,Math.sin(t)*54]),2.2,INK,mat(70))}
 for(let k=0;k<4;k++)at(L,0,0,()=>{const b=box(36,-8,21,16,3);fill(L,b,rgb(TONE.bronze,.85),mat(215,200));ink(L,b,2.4);ink(L,line([39,-5],[54,-5]),1.5,'#ffdc9a88')},k*TAU/4+TAU/8);
 bronze(L,circle(0,0,40),7,225);
 stone(L,circle(0,0,34),-34,-34,68,68,[70,60,76],{top:196,ink:2.4,hatch:4,shine:80});
 ink(L,circle(0,0,30.5),2.6,rgb(c,.8),mat(170,40,190));
 if(o.glyph)glyphInlay(L,o.glyph,c,1.02)};
/* [golden] one leaf of a banded bronze door. Paint with layer(64,52), not centred */
function doorLeaf(tone=TONE.bronze){const L=layer(64,52),b=box(1,4,62,44,3);fill(L,b,rgb(tone,.62),mat(160,150));
 L.a.save();L.a.clip(b);for(let i=0;i<90;i++)ink(L,line([R()*64,R()*52],[R()*64,R()*52]),.4,R()<.5?'#0005':'#ffd99a33');L.a.restore();
 const bar=(p,w,h)=>tone===TONE.bronze?bronze(L,p,w,h):iron(L,p,w,h);
 for(const y of[10,26,42])bar(line([4,y],[60,y]),4,200);for(const x of[8,32,56]){bar(line([x,6],[x,46]),3,190);for(const y of[10,26,42]){fill(L,circle(x,y,3.6),tone===TONE.bronze?'#e0ad62':'#c4c9d6',mat(240,220));ink(L,circle(x,y,3.6),1.3)}}
 ink(L,b,3.4);return L}
/* double door that slides into the walls. k = 0 closed .. 1 open. w = opening width (120 default) */
function slidingDoors(img,cx,y,k,o={}){const w=(o.w||120)/2,q=k*w,clip=o.clip||[cx-w,y-72,cx+w,y+128],s={glow:0,clip};draw(img,cx-w-2-q,y,w+4,52,s);draw(img,cx-2+q,y,w+4,52,s)}
PROPS.leverBase=(L,o)=>{const b=slab(-20,-32,40,64,1.2,6);dropShadow(L,b,12);stone(L,b,-20,-32,40,64,o.color||[112,104,112],{top:165,ink:2.8});fill(L,box(-5,-24,10,48,5),'#0b080c',mat(60));bronze(L,box(-7,-26,14,52,7),3.5,215)};
/* lever arm: pivot at 0,0, handle pointing up. Sprite 110 x 110; swing it with rot, or slide y */
PROPS.leverArm=(L,o)=>{iron(L,line([0,0],[0,-34]),7,225);const k=o.color||[168,44,40];fill(L,circle(0,-38,10),rgb(k),mat(240,220,o.glow||30));ink(L,circle(0,-38,10),2.6);fill(L,circle(-3,-41,3),'#ffffffb0');fill(L,circle(0,0,7),rgb(TONE.bronze),mat(225,200));ink(L,circle(0,0,7),2.2)};
/* valve or ship's wheel. Sprite 120; spin with rot */
PROPS.valve=(L,o)=>{const t=o.tone||TONE.bronze,r=40;for(let i=0;i<6;i++){const a=i/6*TAU;metal(L,line([0,0],[Math.cos(a)*r,Math.sin(a)*r]),6,205,t);fill(L,circle(Math.cos(a)*(r+9),Math.sin(a)*(r+9),5.5),rgb(t,1.1),mat(235,210));ink(L,circle(Math.cos(a)*(r+9),Math.sin(a)*(r+9),5.5),2)}metal(L,circle(0,0,r),9,225,t);fill(L,circle(0,0,12),rgb(t,.9),mat(240,220));ink(L,circle(0,0,12),2.6);if(o.color){fill(L,circle(0,0,6),rgb(o.color),mat(245,200,220));ink(L,circle(0,0,6),1.6)}};
/* cog. o: r, teeth, tone. Mesh two by matching r/teeth and turning them opposite ways */
PROPS.gear=(L,o)=>{const r=o.r||44,n=o.teeth||12,t=o.tone||TONE.bronze,d=6,p=poly(Array.from({length:n*4},(_,i)=>{const a=(i+.5)/(n*4)*TAU,q=i%4<2?r+d:r-d;return[Math.cos(a)*q,Math.sin(a)*q]}));fill(L,p,rgb(t,.8),mat(205,190));clipTo(L,p,()=>{for(let i=0;i<60;i++)ink(L,line([rr(-r,r),rr(-r,r)],[rr(-r,r),rr(-r,r)]),.4,R()<.5?'#0005':'#ffe0a033')});ink(L,p,2.8);for(let i=0;i<5;i++){const a=i/5*TAU,x=Math.cos(a)*r*.52,y=Math.sin(a)*r*.52;fill(L,circle(x,y,r*.19),'#0b080c',mat(60));ink(L,circle(x,y,r*.19),2)}metal(L,circle(0,0,r*.8),3,225,t);fill(L,circle(0,0,r*.2),rgb(t,1.1),mat(240,220));ink(L,circle(0,0,r*.2),2.4)};
PROPS.pressurePlate=(L,o)=>{const s=o.size||56,h=s/2;fill(L,box(-h-3,-h-3,s+6,s+6,4),'#0b080c',mat(60));const q=[-h,-h,s,s];stone(L,slab(...q,.8,5),...q,o.color||[128,116,118],{top:158,ink:2.4});engrave(L,box(-h+7,-h+7,s-14,s-14,3),2);if(o.glyph)glyphInlay(L,o.glyph,o.glyphColor||[120,200,220],s/72)};
/* upright faceted crystal in a bronze mount. Sprite 110 x 130. color [0..255] */
PROPS.crystal=(L,o)=>{const c=o.color||[90,170,255];if(o.mount!==false){stone(L,circle(0,12,36),-36,-24,72,72,[96,86,98],{top:150,ink:3});bronze(L,circle(0,12,27),6,215);for(let i=0;i<8;i++){const a=i/8*TAU;fill(L,circle(Math.cos(a)*33,12+Math.sin(a)*33,2.8),'#e0ad62',mat(230,220))}}
 const T=[0,-50],B=[0,26],P=[[-17,2],[-9,-14],[9,-14],[17,2],[8,17],[-8,17]];const f=(pts,k,h)=>{const p=poly(pts);fill(L,p,rgb(c.map(v=>v*k+(k>1?60*(k-1):0))),mat(h,230,150+k*70));ink(L,p,1.3,'#ffffff55')};
 f([T,P[0],P[1]],.62,170);f([T,P[1],P[2]],1.25,235);f([T,P[2],P[3]],.85,205);f([P[0],P[1],B,P[5]],.5,180);f([P[1],P[2],P[4],B],.95,215);f([P[2],P[3],P[4]],.7,195);f([P[0],P[5],B],.42,160);
 ink(L,poly([T,P[3],P[4],B,P[5],P[0]]),2.6);ink(L,line([-3,-36],[-6,-12]),2.4,'#ffffffb0')};
/* tilting mirror on a round pedestal; the glass lies along the horizontal axis. Sprite 120 */
PROPS.mirror=(L,o)=>{stone(L,circle(0,0,38),-38,-38,76,76,o.stone||[104,112,118],{top:150,ink:3});bronze(L,circle(0,0,32),4.5,205);for(let i=0;i<8;i++){const a=i/8*TAU;ink(L,line([Math.cos(a)*24,Math.sin(a)*24],[Math.cos(a)*29,Math.sin(a)*29]),2,'#140e16',mat(100))}
 const b=box(-46,-9,92,18,7);fill(L,b,rgb(TONE.bronze,.8),mat(225,200));ink(L,b,3);const g=box(-40,-5,80,10,3);const s=L.a.createLinearGradient(-40,0,40,0);s.addColorStop(0,'#7fb4cc');s.addColorStop(.35,'#f2fdff');s.addColorStop(.55,'#a8d4e4');s.addColorStop(.8,'#eafaff');s.addColorStop(1,'#6ea2bc');L.a.fillStyle=s;L.a.fill(g);fill(L,g,null,mat(240,255,60));ink(L,g,1.8);for(const x of[-43,43]){fill(L,circle(x,0,6),'#e0ad62',mat(245,220));ink(L,circle(x,0,6),1.8)}};
/* iron bowl of coals. Add flame(x,y,p,t,dt,1.6) and a light */
PROPS.brazier=(L,o)=>{for(let i=0;i<3;i++){const a=i/3*TAU+.5;iron(L,line([Math.cos(a)*18,Math.sin(a)*18],[Math.cos(a)*34,Math.sin(a)*34]),6,170)}dropShadow(L,circle(0,0,26),14);fill(L,circle(0,0,26),'#1a1418',mat(170,120));iron(L,circle(0,0,24),6,225);clipTo(L,circle(0,0,20),()=>{for(let i=0;i<26;i++){const x=rr(-18,18),y=rr(-18,18),r=rr(3,6),p=smooth(ngon(6,r,R()).map(v=>[v[0]+x,v[1]+y])),h=R()<.6;fill(L,p,h?rgb(o.coal||[255,120,40]):'#2a1c1c',mat(150,0,h?230:20));ink(L,p,1.2)}})};
/* arch ring for a portal. Put effect('portal',x-r,y-r,2r,2r) inside it */
PROPS.portalRing=(L,o)=>{const r=o.r||78;ringTiles(L,0,0,r,r+26,14,{tone:o.tone||[[104,94,112],[92,84,104]],top:205});bronze(L,circle(0,0,r),5,225);const c=o.color||[170,110,255];for(let i=0;i<7;i++){const a=i/7*TAU-TAU/4;at(L,Math.cos(a)*(r+13),Math.sin(a)*(r+13),()=>{const p=poly([[0,-9],[7,0],[0,9],[-7,0]]);ink(L,p,4);fill(L,p,rgb(c),mat(235,200,230))},a)}};
/* run of pipe through points, with flanges */
function pipe(L,pts,o={}){const t=o.tone||TONE.bronze,w=o.w||12,p=line(...pts);dropShadow(L,(()=>{const q=new Path2D();for(let i=1;i<pts.length;i++){const[a,b]=[pts[i-1],pts[i]],x=Math.min(a[0],b[0])-w/2,y=Math.min(a[1],b[1])-w/2;q.rect(x,y,Math.abs(a[0]-b[0])+w,Math.abs(a[1]-b[1])+w)}return q})(),8);metal(L,p,w,205,t);for(const[x,y]of pts){fill(L,circle(x,y,w*.82),rgb(t,.9),mat(225,200));ink(L,circle(x,y,w*.82),2.2);ink(L,circle(x,y,w*.45),1.4)}}
