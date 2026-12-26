/* ============================================================================
   FINISH BRUSHES  (library/assets/finish-brushes.js)
   The painterly finish: soft volume, deep seams, strokes that follow the form and
   an uneven, broken ink line. Light comes from the upper left, straight above view.
   ========================================================================== */
const Finish={
 /* uneven outline: a thin line with heavier, broken strokes over it */
 ink(L,p,w=1.6,c='#160c10'){ink(L,p,w*.62,c);const a=L.a;a.save();a.setLineDash([rr(9,17),rr(2,5),rr(4,8),rr(3,7)]);a.lineDashOffset=rr(0,20);ink(L,p,w,c);a.restore()},
 /* dark gathered along the inside of an edge, colour and relief */
 seam(L,p,w=5,c='#0d060ccc',top){const a=L.a;a.save();a.clip(p);a.filter=`blur(${w*.42*Q}px)`;ink(L,p,w,c);a.restore();if(top)clipTo(L,p,()=>{ink(L,p,w*1.1,null,mat(top-24,14));ink(L,p,w*.5,null,mat(top-46,6))})},
 /* form light over [x,y,w,h]: warm at the upper left, cool dark at the lower right */
 light(L,p,[x,y,w,h],k=1){const g=L.a.createLinearGradient(x,y,x+w*.8,y+h);g.addColorStop(0,`rgba(255,232,200,${.3*k})`);g.addColorStop(.38,'rgba(255,232,200,0)');g.addColorStop(.55,'rgba(16,8,26,0)');g.addColorStop(1,`rgba(16,8,26,${.5*k})`);fill(L,p,g)},
 /* short strokes along ang (a number, or a function of x,y), light on the lit side and dark on the other */
 strokes(L,p,[x,y,w,h],ang,n,o={}){clipTo(L,p,()=>{for(let i=0;i<n;i++){const u=x+R()*w,v=y+R()*h,t=(typeof ang==='function'?ang(u,v):ang)+rr(-.14,.14),l=rr(o.min||2.5,o.max||6.5),lit=R()>((u-x)/w*.45+(v-y)/h*.45+.1);ink(L,line([u,v],[u+Math.cos(t)*l,v+Math.sin(t)*l]),rr(.35,.85),lit?`rgba(255,226,196,${rr(.07,.2)})`:`rgba(14,6,16,${rr(.12,.32)})`)}})},
 /* a softly bulging outline for something stuffed */
 stuffed(x,y,w,h,b=1.6,r=5){const q=new Path2D(),X=x+w,Y=y+h;q.moveTo(x+r,y);q.quadraticCurveTo(x+w/2,y-b,X-r,y);q.quadraticCurveTo(X+.4,y-.4,X,y+r);q.quadraticCurveTo(X+b,y+h/2,X,Y-r);q.quadraticCurveTo(X+.4,Y+.4,X-r,Y);q.quadraticCurveTo(x+w/2,Y+b,x+r,Y);q.quadraticCurveTo(x-.4,Y+.4,x,Y-r);q.quadraticCurveTo(x-b,y+h/2,x,y+r);q.quadraticCurveTo(x-.4,y-.4,x+r,y);q.closePath();return q},
 /* one tuft: the dimple, the folds that run into it and its covered button */
 tuft(L,x,y,c,r=6){const g=L.a.createRadialGradient(x+.5,y+.6,.4,x,y,r);g.addColorStop(0,'rgba(12,4,10,.72)');g.addColorStop(.45,'rgba(12,4,10,.26)');g.addColorStop(1,'rgba(12,4,10,0)');fill(L,circle(x,y,r),g);
  const s=R();for(let i=0;i<7;i++){const a=(i+s)/7*TAU+rr(-.2,.2),l=r*rr(.7,1.25),q=new Path2D();q.moveTo(x+Math.cos(a)*1.4,y+Math.sin(a)*1.4);q.quadraticCurveTo(x+Math.cos(a+.2)*l*.6,y+Math.sin(a+.2)*l*.6,x+Math.cos(a)*l,y+Math.sin(a)*l);ink(L,q,rr(.5,.95),'rgba(14,4,12,.5)');L.a.save();L.a.translate(.7,.8);ink(L,q,.45,'rgba(255,220,196,.26)');L.a.restore()}
  const m=L.m.createRadialGradient(x,y,0,x,y,r*.8);m.addColorStop(0,'rgba(120,20,0,.75)');m.addColorStop(1,'rgba(120,20,0,0)');fill(L,circle(x,y,r*.8),null,m);
  fill(L,circle(x,y,1.45),rgb(c,.82),mat(186,60));ink(L,circle(x,y,1.45),.55,'#140810c0');fill(L,circle(x-.45,y-.5,.5),'rgba(255,230,210,.6)')},
 /* an upholstered cushion: volume, nap of the cloth, piping, tufts [[x,y],...] */
 cushion(L,[x,y,w,h],c,top,o={}){const p=o.path||Finish.stuffed(x,y,w,h,o.bulge??1.6,o.r??5);if(o.drop!==false)dropShadow(L,p,o.drop||4);fill(L,p,rgb(c,.92),mat(top,22));
  const cx=x+w*.4,cy=y+h*.36,R0=Math.max(w,h)*.72,g=L.a.createRadialGradient(cx,cy,R0*.05,cx+w*.08,cy+h*.1,R0);g.addColorStop(0,rgb(c.map(v=>v*1.16+26),1));g.addColorStop(.42,rgb(c,1.06));g.addColorStop(.8,rgb(c,.66));g.addColorStop(1,rgb(c,.42));fill(L,p,g);
  const m=L.m.createRadialGradient(x+w/2,y+h/2,1,x+w/2,y+h/2,Math.hypot(w,h)*.54);m.addColorStop(0,mat(top+10,36));m.addColorStop(.6,mat(top,26));m.addColorStop(1,mat(top-40,10));fill(L,p,null,m);
  Finish.strokes(L,p,[x,y,w,h],(u,v)=>Math.atan2(v-(y+h/2),u-(x+w/2))+TAU/4,w*h/7|0);
  Finish.seam(L,p,Math.min(7,Math.min(w,h)*.26));for(const[u,v]of o.tufts||[])Finish.tuft(L,u,v,c,o.tuft||6);
  if(o.pipe!==false){const s=Math.min(w,h);at(L,x+w/2,y+h/2,()=>{L.a.scale((w-3)/w,(h-3)/h);L.a.translate(-x-w/2,-y-h/2);ink(L,p,1.1,rgb(c.map(v=>v*1.1+18),1));L.a.translate(.4,.5);ink(L,p,.4,'rgba(10,4,10,.5)')})}
  Finish.ink(L,p,o.ink||1.5)},
 /* a stuffed roll along its long side: an arm rest or a bolster, with gathered ends */
 roll(L,[x,y,w,h],c,top,o={}){const tall=h>=w,p=Finish.stuffed(x,y,w,h,.8,Math.min(w,h)*.42);dropShadow(L,p,5);const g=tall?L.a.createLinearGradient(x,0,x+w,0):L.a.createLinearGradient(0,y,0,y+h),m=tall?L.m.createLinearGradient(x,0,x+w,0):L.m.createLinearGradient(0,y,0,y+h);
  for(const[k,v]of[[0,.5],[.2,.92],[.38,1.32],[.56,1],[.82,.62],[1,.34]])g.addColorStop(k,rgb(c.map(q=>q+(v>1.2?14:0)),v));for(const[k,v]of[[0,-52],[.25,-8],[.45,6],[.75,-10],[1,-56]])m.addColorStop(k,mat(top+v,24));fill(L,p,g,m);
  Finish.strokes(L,p,[x,y,w,h],tall?0:TAU/4,w*h/5|0,{min:1.5,max:4});
  const e=L.a.createLinearGradient(tall?0:x,tall?y:0,tall?0:x+w,tall?y+h:0);e.addColorStop(0,'rgba(10,4,12,.4)');e.addColorStop(.16,'rgba(10,4,12,0)');e.addColorStop(.8,'rgba(10,4,12,0)');e.addColorStop(1,'rgba(10,4,12,.55)');fill(L,p,e);
  if(o.ends!==false)for(const s of[0,1]){const u=tall?[x+w/2,s?y+h-2.6:y+2.6]:[s?x+w-2.6:x+2.6,y+h/2];for(let i=0;i<5;i++){const k=(i-2)/2*Math.min(w,h)*.34,d=s?-1:1;ink(L,tall?line([u[0]+k*.35,u[1]],[u[0]+k,u[1]+d*rr(3,6)]):line([u[0],u[1]+k*.35],[u[0]+d*rr(3,6),u[1]+k]),.6,'rgba(12,4,10,.5)')}}
  Finish.seam(L,p,2.4,'#0d060c90');Finish.ink(L,p,1.4)},
 /* polished, carved wood: grain, form light, rubbed highlight and dark hollows */
 carved(L,p,[x,y,w,h],c,top,o={}){if(o.drop!==false)dropShadow(L,p,o.drop||5);wood(L,p,x,y,w,h,c,{top,ink:.8,knots:0,shine:90});Finish.light(L,p,[x,y,w,h],1.15);Finish.seam(L,p,2.6,'#0d060ca0');L.a.save();L.a.clip(p);L.a.translate(1,1.1);ink(L,p,1,'rgba(255,214,150,.5)');L.a.restore();Finish.ink(L,p,o.ink||1.5)},
 /* a carved scroll that ends in a boss, turning clockwise (dir 1) or the other way */
 scroll(L,x,y,r,c,dir=1,a0=0,top=232){const q=new Path2D();for(let i=0;i<=22;i++){const u=i/22,a=a0+dir*u*TAU*1.15,k=r*(1-u*.74),v=[x+Math.cos(a)*k,y+Math.sin(a)*k];i?q.lineTo(...v):q.moveTo(...v)}
  ink(L,q,r*.52+1.5,'#160c10',mat(top-40));ink(L,q,r*.52,rgb(c,.95),mat(top,90));L.a.save();L.a.translate(-r*.07,-r*.09);ink(L,q,r*.16,rgb(c.map(v=>v*1.25+40),1));L.a.restore();const b=circle(x,y,r*.3);fill(L,b,rgb(c,1.2),mat(top+12,120));ink(L,b,.7,'#160c10');fill(L,circle(x-r*.09,y-r*.1,r*.09),'rgba(255,236,200,.8)')},
 /* worked metal: four-tone sheen instead of one flat colour */
 sheen(L,p,[x,y,w,h],c,top=228,o={}){fill(L,p,rgb(c,.8),mat(top,220));const g=L.a.createLinearGradient(x,y,x+w,y+h);for(const[k,v,b]of[[0,.95,0],[.2,1.22,46],[.34,1,10],[.58,.62,0],[.74,.84,0],[1,.4,0]])g.addColorStop(k,rgb(c.map(q=>q+b),v));fill(L,p,g);Finish.seam(L,p,Math.min(3,Math.min(w,h)*.25),'#1a0a06a0');Finish.ink(L,p,o.ink||1.3)},
 /* --- food, plants and small steel, each around 0,0 --- */
 /* baked crust: pale floury slashes [[points],...] opened in a dark, blistered skin */
 loaf(L,p,[x,y,w,h],cuts){dropShadow(L,p,5);const g=L.a.createRadialGradient(x+w*.36,y+h*.32,.5,x+w/2,y+h/2,Math.max(w,h)*.6);g.addColorStop(0,'#eab468');g.addColorStop(.5,'#c07c36');g.addColorStop(1,'#70380f');const m=L.m.createRadialGradient(x+w/2,y+h/2,.5,x+w/2,y+h/2,Math.max(w,h)*.55);m.addColorStop(0,mat(226,30));m.addColorStop(1,mat(180,16));fill(L,p,g,m);
  clipTo(L,p,()=>{for(let i=0;i<w*h/7;i++)fill(L,circle(x+R()*w,y+R()*h,rr(.2,.6)),R()<.5?'rgba(80,34,8,.4)':'rgba(255,238,204,.5)')});for(const c of cuts){const q=line(...c);ink(L,q,2.4,'#7c4212');ink(L,q,1.5,'#f4d8a0',mat(232,14));ink(L,q,.4,'#c08a48')}Finish.ink(L,p,1.2)},
 /* a kitchen or paper knife, l long, handle to the right */
 knife(L,l=22,w=4){const b=new Path2D();b.moveTo(-l*.55,-w*.2);b.quadraticCurveTo(-l*.4,w*.62,l*.1,w*.62);b.lineTo(l*.1,-w*.4);b.lineTo(-l*.4,-w*.42);b.closePath();dropShadow(L,b,4);Finish.sheen(L,b,[-l*.55,-w/2,l*.7,w*1.2],[188,196,210],232,{ink:1});ink(L,line([-l*.46,w*.3],[-l*.3,w*.46],[l*.08,w*.46]),.5,'#ffffffd0');const h=box(l*.1,-w*.46,l*.36,w*.86,w*.3);dropShadow(L,h,3);wood(L,h,l*.1,-w/2,l*.36,w,[92,54,36],{top:228,knots:0,ink:1});for(const k of[.18,.36])fill(L,circle(l*k,0,w*.13),'#e4d2a0',mat(236,200))},
 /* one leaf from the origin along +x */
 leaf(L,l=5,c=[78,122,56]){const p=smooth([[0,0],[l*.3,-l*.27],[l*.72,-l*.2],[l,0],[l*.72,l*.2],[l*.3,l*.27]]);dropShadow(L,p,2);const g=L.a.createLinearGradient(0,-l*.3,0,l*.3);g.addColorStop(0,rgb(c.map(v=>v+26),1.12));g.addColorStop(.5,rgb(c));g.addColorStop(1,rgb(c,.6));fill(L,p,g,mat(206,36));ink(L,line([0,0],[l*.9,0]),.5,rgb(c.map(v=>v+50)));ink(L,p,.7,rgb(c,.2))},
 /* a round fruit, vegetable or weight; stem: show its calyx */
 fruit(L,r,c,stem=true){const p=smooth(ngon(9,r,R()).map(v=>[v[0]*rr(.95,1.04),v[1]*rr(.94,1.03)]));dropShadow(L,p,4);const g=L.a.createRadialGradient(-r*.36,-r*.42,r*.06,0,0,r*1.05);g.addColorStop(0,rgb(c.map(v=>v+74)));g.addColorStop(.3,rgb(c.map(v=>v+16),1.06));g.addColorStop(.75,rgb(c,.78));g.addColorStop(1,rgb(c,.42));const m=L.m.createRadialGradient(0,0,0,0,0,r);m.addColorStop(0,mat(234,110));m.addColorStop(1,mat(186,70));fill(L,p,g,m);ink(L,p,.9,'#160a0c');fill(L,circle(-r*.36,-r*.42,r*.13),'rgba(255,255,240,.8)');if(stem){fill(L,circle(r*.1,r*.08,r*.2),rgb(c,.4));ink(L,line([r*.1,r*.08],[r*.42,-r*.2]),r*.17,'#4a3014',mat(244,20))}},
 /* a glazed joint with its shank bone, about 30 long */
 roast(L,k=1){at(L,0,0,()=>{ink(L,line([10,0],[18.5,.6]),4.6,INK,mat(200));ink(L,line([10,0],[18.5,.6]),2.9,'#e6d8b8',mat(222,40));for(const y of[-1.5,2.4]){fill(L,circle(19,y,2.1),'#efe4c8',mat(228,40));ink(L,circle(19,y,2.1),.8)}
  const p=smooth([[-15,1],[-13,-6],[-5,-8.6],[4,-7],[10,-3.6],[13,0],[10,3.8],[3,7.4],[-7,8.4],[-13.4,6]]);dropShadow(L,p,6);const g=L.a.createRadialGradient(-6,-4,.5,-2,0,15);g.addColorStop(0,'#eca45c');g.addColorStop(.4,'#b85f28');g.addColorStop(.8,'#7c3414');g.addColorStop(1,'#481a0c');const m=L.m.createRadialGradient(-3,0,1,-2,0,14);m.addColorStop(0,mat(240,150));m.addColorStop(1,mat(196,90));fill(L,p,g,m);
  clipTo(L,p,()=>{for(let i=-3;i<4;i++)for(const d of[-1,1]){const q=new Path2D();q.moveTo(i*4.4-d*8,-9);q.quadraticCurveTo(i*4.4+d*1.4,0,i*4.4+d*8,9);ink(L,q,.8,'rgba(60,18,6,.6)');L.a.save();L.a.translate(.5,.6);ink(L,q,.35,'rgba(255,206,140,.5)');L.a.restore()}for(let i=0;i<9;i++)fill(L,circle(rr(-12,8),rr(-6,6),.6),'#2a0e06')});fill(L,smooth([[-10,-4.6],[-5,-6.4],[0,-5.4],[-5,-4.6]]),'rgba(255,244,214,.6)');Finish.ink(L,p,1.4)},0,k)}
};
