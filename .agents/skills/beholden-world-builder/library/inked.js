/* ============================================================================
   INKED  (library/inked.js): the house style in a few brushes, and the arms and
   tools drawn with them. Bold ink outline, one flat colour, one hard-edged light
   (upper left) and one hard-edged shade, however the piece is turned.
   ========================================================================== */
const Inked={
 /* towards the shade, d units, whichever way the piece is turned */
 away(L,d){const T=L.a.getTransform(),a=Math.PI/4-Math.atan2(T.b,T.a);return[Math.cos(a)*d*1.4,Math.sin(a)*d*1.4]},
 /* one solid piece: colour, a crescent of shade and one of light, ink. d: how thick the crescents are. drop, ink: 0 for none */
 body(L,p,c,top=216,o={}){
  const d=o.d??1.5;if(o.drop!==0)dropShadow(L,p,o.drop??4);fill(L,p,rgb(c),mat(top,o.shine??40));
  const[x,y]=Inked.away(L,d),side=(k,col)=>{const q=new Path2D();q.rect(-400,-400,800,800);q.addPath(p,new DOMMatrix([1,0,0,1,x*k,y*k]));L.a.fillStyle=col;L.a.fill(q,'evenodd')};
  L.a.save();L.a.clip(p);side(-1,`rgba(52,10,26,${o.shade??.34})`);side(.62,`rgba(255,244,208,${o.light??.34})`);L.a.restore();
  if(o.ink!==0)ink(L,p,o.ink??1.4)},
 /* the same for something long and thin that follows a path */
 rod(L,p,w,c,top=216,o={}){L.a.save();ink(L,p,w+2.2*(o.k??1),INK,mat(top-50));ink(L,p,w,rgb(c),mat(top,o.shine??40));const[x,y]=Inked.away(L,w*.2);L.a.translate(-x,-y);ink(L,p,w*.22,o.lit||'rgba(255,244,208,.5)');L.a.restore()},
 /* a pointed oval on x,y: a slash in a crust, a seed, a blade of a leaf */
 lens(L,x,y,a,l,w,c,edge,e=.8,top=228){at(L,x,y,()=>{const p=new Path2D();p.moveTo(-l/2,0);p.quadraticCurveTo(0,-w,l/2,0);p.quadraticCurveTo(0,w,-l/2,0);p.closePath();fill(L,p,c,mat(top,20));if(edge)ink(L,p,e,edge)},a)},
 lump(r,n=9,k=.07){return smooth(ngon(n,r*1.04,R()*TAU).map(v=>[v[0]*rr(1-k,1+k),v[1]*rr(1-k,1+k)]))},
 /* a lump of lying snow: near white, blue on the side away from the light, a thin blue-black line. d: thickness of the shade */
 snow(L,p,o={}){const top=o.top??200;if(o.drop!==0)dropShadow(L,p,o.drop??4);if(o.ink!==0)ink(L,p,(o.ink??1.4)*2,'#26344f',mat(top-40));fill(L,p,rgb(o.c||[202,212,228]),mat(top,46));const[x,y]=Inked.away(L,o.d??2),side=(k,col)=>{const q=new Path2D();q.rect(-900,-900,1800,1800);q.addPath(p,new DOMMatrix([1,0,0,1,x*k,y*k]));L.a.fillStyle=col;L.a.fill(q,'evenodd')};L.a.save();L.a.clip(p);side(-1,'rgba(104,136,190,.55)');side(.6,'rgba(230,237,247,.85)');L.a.restore()},
 /* many lumps as one mass: paths = [path, ...], all drawn the same way round. One outline round the whole, no lines between them */
 snowMass(L,paths,o={}){const u=new Path2D(),top=o.top??200,[x,y]=Inked.away(L,o.d??2.4);for(const p of paths)u.addPath(p);if(o.soft){L.a.save();L.a.filter=`blur(${o.soft*Q}px)`;L.a.translate(1.5,o.soft*.8);fill(L,u,'#22355c78');L.a.restore()}else if(o.drop)dropShadow(L,u,o.drop);
  if(o.ink!==0)ink(L,u,(o.ink??1.3)*2,o.line||'#26344f',mat(top-40));fill(L,u,'#8ca2c9',mat(top,46));L.a.save();L.a.clip(u);L.a.translate(-x,-y);fill({a:L.a,m:{fill(){}}},u,'#cdd8e8');L.a.restore()},
 spark(L,x,y,r){fill(L,circle(x,y,r),'#fffdf0d0')},
 /* one leaf from the origin along +x, with its rib */
 leaf(L,l=6,c=[92,142,58],w=.3,top=206){const p=new Path2D();p.moveTo(0,0);p.bezierCurveTo(l*.2,-l*w*1.3,l*.75,-l*w,l,0);p.bezierCurveTo(l*.75,l*w,l*.2,l*w*1.3,0,0);p.closePath();Inked.body(L,p,c,top,{d:l*.09,ink:1,drop:2,light:.24});ink(L,line([l*.08,0],[l*.78,0]),.6,rgb(c,.5))}
};
const STEEL=[190,200,216],HAFT=[158,106,62];
/* arms and tools, each around 0,0 with its working end up (-y); l: whole length */
const Gear={
 haft(L,y0,y1,w,c=HAFT){Inked.rod(L,line([0,y0],[0,y1]),w,c,214,{shine:20})},
 sword(L,l=44,o={}){const w=l*(o.w||.05),b=new Path2D(),y=l*.2;b.moveTo(0,-l/2);b.quadraticCurveTo(w*.95,-l*.44,w,-l*.38);b.lineTo(w*1.12,y);b.lineTo(-w*1.12,y);b.lineTo(-w,-l*.38);b.quadraticCurveTo(-w*.95,-l*.44,0,-l/2);b.closePath();Inked.body(L,b,STEEL,224,{d:w*.42,shine:230,ink:1.4});ink(L,line([0,-l*.36],[0,y]),w*.42,'#6f7a90b0',mat(212,220));
  Inked.rod(L,line([0,y],[0,l*.42]),l*.045,o.grip||[112,54,40],222);for(let v=y+2.6;v<l*.41;v+=2.2)ink(L,line([-l*.024,v+.6],[l*.024,v-.6]),.6,'#2a120cb0');const c=o.brass||[214,160,70];Inked.rod(L,line([-l*.13,y+.6],[l*.13,y+.6]),l*.05,c,232,{shine:200});Inked.body(L,circle(0,l*.45,l*.042),c,236,{d:.6,shine:200,ink:1.2,drop:2})},
 spear(L,l=48,c){Gear.haft(L,-l*.3,l/2,l*.052,c);const p=smooth([[0,-l*.52],[l*.055,-l*.38],[l*.03,-l*.26],[-l*.03,-l*.26],[-l*.055,-l*.38]]);Inked.body(L,p,STEEL,230,{d:.8,shine:230,ink:1.3});ink(L,line([0,-l*.46],[0,-l*.28]),.7,'#5f6a80');Inked.rod(L,line([-l*.03,-l*.23],[l*.03,-l*.23]),1.8,[176,60,48],222)},
 axe(L,l=42,o={}){Gear.haft(L,-l*.44,l/2,l*.066,o.haft);const head=s=>{const p=new Path2D(),X=v=>v*s*l;p.moveTo(X(.03),-l*.38);p.quadraticCurveTo(X(.12),-l*.39,X(.25),-l*.5);p.quadraticCurveTo(X(.34),-l*.3,X(.25),-l*.08);p.quadraticCurveTo(X(.13),-l*.2,X(.03),-l*.22);p.closePath();Inked.body(L,p,STEEL.map(v=>v*.84),228,{d:1,shine:220,ink:1.5});const e=new Path2D();e.moveTo(X(.25),-l*.5);e.quadraticCurveTo(X(.34),-l*.3,X(.25),-l*.08);e.quadraticCurveTo(X(.275),-l*.3,X(.25),-l*.5);e.closePath();fill(L,e,'#eef3fb',mat(224,250));ink(L,p,1.4)};head(1);if(o.double)head(-1);Inked.body(L,box(-l*.05,-l*.41,l*.1,l*.21,1.2),[128,138,156],236,{d:.7,shine:210,ink:1.3,drop:0})},
 mace(L,l=38){Gear.haft(L,-l*.2,l*.48,l*.07);const y=-l*.34,r=l*.13;for(let i=0;i<6;i++)at(L,0,y,()=>Inked.body(L,poly([[r*.5,-r*.42],[r*1.45,-r*.2],[r*1.45,r*.2],[r*.5,r*.42]]),STEEL.map(v=>v*.82),224,{d:.5,shine:220,ink:1.2,drop:3}),i*TAU/6+.52);Inked.body(L,circle(0,y,r*.82),STEEL,236,{d:.8,shine:225,ink:1.3,drop:0});Inked.rod(L,line([-l*.04,l*.2],[l*.04,l*.2]),1.6,[214,160,70],222)},
 hammer(L,l=32,o={}){Gear.haft(L,-l*.3,l/2,l*.1,o.haft);const y=-l*.36,p=poly([[-l*.27,y-l*.11],[l*.12,y-l*.11],[l*.29,y-l*.045],[l*.29,y+l*.045],[l*.12,y+l*.11],[-l*.27,y+l*.11]]);Inked.body(L,p,[136,146,166],230,{d:1.1,shine:210,ink:1.6,drop:5});ink(L,line([-l*.18,y-l*.11],[-l*.18,y+l*.11]),1,'#232430b0');fill(L,circle(0,y,l*.045),'#c98a4c',mat(238,20));ink(L,circle(0,y,l*.045),.7)},
 tongs(L,l=38){for(const s of[-1,1]){const p=new Path2D();p.moveTo(s*l*.1,l/2);p.quadraticCurveTo(s*l*.13,l*.1,0,-l*.16);p.quadraticCurveTo(-s*l*.15,-l*.3,-s*l*.025,-l*.48);Inked.rod(L,p,l*.062,[122,130,150],s<0?212:220,{shine:190})}Inked.body(L,circle(0,-l*.16,l*.055),STEEL,234,{d:.6,shine:210,ink:1.2,drop:2})},
 chisel(L,l=22){Inked.body(L,poly([[-l*.09,-l/2],[l*.09,-l/2],[l*.05,-l*.32],[l*.05,l*.04],[-l*.05,l*.04],[-l*.05,-l*.32]]),STEEL,218,{d:.5,shine:225,ink:1.1,drop:3});Inked.body(L,box(-l*.09,l*.02,l*.18,l*.44,1.6),HAFT,222,{d:.7,ink:1.2,drop:3});Inked.rod(L,line([-l*.07,l*.06],[l*.07,l*.06]),1.2,[214,160,70],226,{k:.6})},
 saw(L,l=34){const p=new Path2D(),w=l*.17;p.moveTo(-w*.35,-l/2);p.lineTo(w*.3,-l/2);p.lineTo(w*.62,l*.16);p.lineTo(-w*.62,l*.16);for(let i=13;i>=0;i--){const y=-l/2+(l*.66)*i/14;p.lineTo(-w*.62+(w*.27)*(1-i/14)-1.3,y+l*.028);p.lineTo(-w*.62+(w*.27)*(1-i/14),y)}p.closePath();Inked.body(L,p,STEEL,218,{d:.8,shine:220,ink:1.1});const h=smooth([[-w*.6,l*.16],[w*.6,l*.16],[w*.72,l*.42],[0,l*.5],[-w*.72,l*.42]]);Inked.body(L,h,HAFT,226,{d:1,ink:1.4});const g=box(-w*.26,l*.25,w*.52,l*.13,2);fill(L,g,'#1c100c',mat(120));ink(L,g,1)},
 shoe(L,r=7){const p=new Path2D();p.moveTo(-r*.55,r*.9);p.bezierCurveTo(-r*1.35,r*.1,-r*.8,-r*.95,0,-r*.95);p.bezierCurveTo(r*.8,-r*.95,r*1.35,r*.1,r*.55,r*.9);Inked.rod(L,p,r*.36,[128,136,156],206,{shine:190});for(const a of[-2.6,-2,-1.15,-.55,.1,3.05])fill(L,circle(Math.cos(a)*r*.86,Math.sin(a)*r*.86-r*.05,r*.07),'#17131a')},
 /* a round shield, painted: field c, device k */
 shield(L,r=12,c=[178,54,50],k=[238,222,186]){dropShadow(L,circle(0,0,r),6);const p=circle(0,0,r);fill(L,p,rgb(c),mat(214,40));clipTo(L,p,()=>{fill(L,box(-r,-r,r,r),rgb(k));fill(L,box(0,0,r,r),rgb(k))});Inked.body(L,circle(0,0,r*.0001),c,214,{ink:0,drop:0});const[x,y]=Inked.away(L,r*.13),q=new Path2D();q.rect(-90,-90,180,180);q.addPath(p,new DOMMatrix([1,0,0,1,-x,-y]));L.a.save();L.a.clip(p);L.a.fillStyle='rgba(52,10,26,.32)';L.a.fill(q,'evenodd');L.a.restore();Inked.rod(L,circle(0,0,r*.93),r*.15,[150,158,176],226,{shine:210});for(let i=0;i<8;i++)fill(L,circle(Math.cos(i*TAU/8+.4)*r*.93,Math.sin(i*TAU/8+.4)*r*.93,r*.05),'#2a2630');Inked.body(L,circle(0,0,r*.3),STEEL,242,{d:r*.07,shine:225,ink:1.3,drop:3})},
 /* a cog, whole or snapped in half */
 cog(L,r=8,c=[132,124,126],half=false){const p=new Path2D(),n=8,m=half?5:n;for(let i=0;i<m;i++){const a=i/n*TAU;for(const[u,k]of[[0,.78],[.12,1],[.4,1],[.52,.78]]){const t=a+u*TAU/n;p.lineTo(Math.cos(t)*r*k,Math.sin(t)*r*k)}}if(half){p.lineTo(-r*.2,-r*.16);p.lineTo(r*.12,r*.14)}p.closePath();const h=circle(0,0,r*.3);Inked.body(L,p,c,206,{d:1,shine:170,ink:1.4});if(!half){fill(L,h,'#17121a',mat(130));ink(L,h,1.1)}},
 nail(L,l=9){ink(L,line([-l/2,0],[l/2,0]),2.2,INK,mat(170));ink(L,line([-l/2,0],[l/2-1,0]),1,'#a4aaba',mat(196,190));Inked.body(L,box(-l/2-1.2,-1.8,2,3.6,.6),[150,156,172],204,{d:.3,ink:.9,drop:2,shine:190})}
};
