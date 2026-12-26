/* ============================================================================
   ARCTIC  (library/assets/arctic.js)
   Snow and ice as things: what the DM's Snow weather cannot make. Lying snow on ground, trees and roofs is that weather
   (sky.weather:'snow' starts a map with it); never paint it. The shader leaves pale blue artwork and shiny ice uncovered.
   60 units = 5 ft.
   ========================================================================== */
const ARCTIC={ice:{lake:[[92,136,168],[74,117,153],[118,160,187]],glacier:[[104,162,184],[80,140,168],[142,192,206]],black:[[74,104,130],[60,88,116],[98,130,154]]},
 pine:[[142,104,70],[128,92,62],[156,116,80]],hide:[[150,112,78],[170,132,94],[126,90,64]]};
/* a closed list of points with a lobed, wind-worn edge; amp: how far it strays */
function snowEdge(pts,amp=9,step=22){const c=[...pts,pts[0]],a=R()*TAU,b=R()*TAU,S=along(c,step);return smooth(S.map(([x,y,d],i)=>{const v=(Math.sin(i*.9+a)+Math.sin(i*.37+b))*amp*.4+rr(-.5,.5)*amp;return[x+Math.sin(d)*v,y-Math.cos(d)*v]}))}

/* A path trodden through snow: packed and grey-blue, banks thrown up along both sides, footprints. Points run down its middle.
   w: width; fade: length over which its end is lost in the snow; bare: how much earth shows (0 to 1); prints: 0 for none;
   open: [[x,y,r],...]: no banks within r of x,y, where another path or a door joins it */
function snowPath(L,pts,o={}){const w=o.w||90,p=chaikin(pts,4),S=along(p,4),n=S.length,end=p[p.length-1],k=(x,y)=>o.fade?clamp(Math.hypot(x-end[0],y-end[1])/o.fade):1,v=viewOf(L),bare=o.bare??.25,a0=R()*9;
 const side=(s,wob=3)=>S.map(([x,y,d],i)=>{const u=(w/2*Math.sqrt(k(x,y))+Math.sin(i*.12+s*2+a0)*wob)*s;return[x-Math.sin(d)*u,y+Math.cos(d)*u]}),A=side(-1),B=side(1),shape=poly([...A,...B.reverse()]);
 fill(L,shape,'#8fa2c4',mat(100,16));
 clipTo(L,shape,()=>{for(let i=0;i<n;i+=3){const[x,y,d]=S[i];const s=rr(-.42,.42)*w,r=rr(9,24),q=new Path2D(),col=pick(['#a6b5d088','#7b8fb670','#b4c1d880']);q.ellipse(x-Math.sin(d)*s,y+Math.cos(d)*s,r,r*rr(.25,.45),d+rr(-.3,.3),0,TAU);if(inView(v,x,y,0,0,w))fill(L,q,col)}
  for(let i=0;i<n*bare*.6;i++){const[x,y,d]=S[R()*n|0],s=(R()+R()-1)*w*.3,r=rr(4,13),X=x-Math.sin(d)*s,Y=y+Math.cos(d)*s,q=smooth(ngon(8,r,R(),r*.45).map(([a,b])=>[X+a*Math.cos(d)-b*Math.sin(d),Y+a*Math.sin(d)+b*Math.cos(d)].map(z=>z+rr(-1.2,1.2))));region(L,X-r,Y-r,r*2,r*2,()=>{fill(L,q,rgb([124,104,86],rr(.86,1.1)),mat(90,8));ink(L,q,1,'#4c4a5c90')},8)}
  // boots, left and right, going both ways
  if(o.prints!==0)for(const[lane,back,off]of[[-.2,0,0],[.2,1,5]])for(let i=6+off,f=1;i<n;i+=6,f=-f){const[x,y,d]=S[i],u=lane*w+f*4.6+rr(-1.6,1.6);if(k(x,y)<.35)continue;at(L,x-Math.sin(d)*u,y+Math.cos(d)*u,()=>{const q=new Path2D();q.ellipse(2,0,4.6,2.7,0,0,TAU);q.ellipse(-4.6,0,2.4,2.1,0,0,TAU);fill(L,q,'#566c9ab8',mat(84,8));L.a.save();L.a.translate(.9,1.1);ink(L,q,.9,'#d6e0f090');L.a.restore()},d+(back?Math.PI:0)+rr(-.12,.12))}
  L.a.save();L.a.translate(2,4);ink(L,line(...A),9,'#5f7aa858');L.a.restore();});
 // banks: loose snow thrown up on both sides, uneven and broken here and there
 for(const E of[side(-1,3),side(1,3)]){const f=R()*9,q=[];along(E,9).forEach(([x,y,d],i)=>{const z=k(x,y),g=Math.sin(i*.31+f)+Math.sin(i*.13+f*2);if(z<.15||g<-1.25||(o.open||[]).some(e=>Math.hypot(x-e[0],y-e[1])<e[2]))return;const l=rr(9,15)*(.5+.5*z),h=(5+2.6*g+rr(0,3))*(.5+.5*z);if(h>2)q.push(smooth(ngon(8,l,0,h).map(([a,b])=>[x+a*Math.cos(d)-b*Math.sin(d),y+a*Math.sin(d)+b*Math.cos(d)])))});Inked.snowMass(L,q,{d:2.6,ink:.6,line:'#5f78a6',soft:3,top:170})}
}

/* Ice with cracks. pts: its closed outline. tone: lake, glacier or black; shore: 'snow' (a bank all round), 'ice' (broken edge) or 'none' (cut off);
   cracks: how many (1); dust: snow blown over it (0 to 1) */
function iceSheet(L,pts,o={}){if(o.shore!=='none')for(let i=0;i<2;i++)pts=pts.flatMap((p,j)=>{const q=pts[(j+1)%pts.length];return[[p[0]*.78+q[0]*.22,p[1]*.78+q[1]*.22],[p[0]*.22+q[0]*.78,p[1]*.22+q[1]*.78]]});   // no sharp corners
 const c=ARCTIC.ice[o.tone]||ARCTIC.ice.lake,x0=Math.min(...pts.map(p=>p[0])),y0=Math.min(...pts.map(p=>p[1])),w=Math.max(...pts.map(p=>p[0]))-x0,h=Math.max(...pts.map(p=>p[1]))-y0,area=w*h,v=viewOf(L),p=o.shore==='none'?poly(pts):snowEdge(pts,8,24);
 fill(L,p,rgb(c[0]),mat(98,210));
 clipTo(L,p,()=>{for(let i=0;i<area/16000+5;i++){const x=x0+R()*w,y=y0+R()*h,r=rr(30,Math.max(44,Math.min(w,h)*.3)),q=smooth(ngon(11,r,R()*TAU,r*rr(.45,.7)).map(u=>[x+u[0]*rr(.8,1.2),y+u[1]*rr(.8,1.2)]));if(inView(v,x-r,y-r,r*2,r*2,20))fill(L,q,tint(i%3?c[1]:c[2],.42))}
  // long glints, one way
  for(let i=0;i<area/9000+6;i++){const x=x0+R()*w,y=y0+R()*h,l=rr(16,60),t=rr(1,3.4);if(inView(v,x-l,y-l,l*2,l*2))ink(L,line([x,y],[x+l*.84,y-l*.54]),t,'#ffffff3c')}
  // cracks: a wandering line with branches, white, dark beside it
  const crackAt=(x,y,a,l,t,d)=>{const q=[[x,y]];for(let u=0;u<l;u+=rr(12,26)){a+=rr(-.42,.42);x+=Math.cos(a)*18;y+=Math.sin(a)*18;q.push([x,y]);if(d<2&&R()<.26)crackAt(x,y,a+pick([-1,1])*rr(.6,1.1),l*rr(.25,.5),t*.62,d+1)}const P=line(...q);L.a.save();L.a.translate(1,1.7);ink(L,P,t+.7,rgb(c[1],.52));L.a.restore();ink(L,P,t,'#f2f9ffe8',mat(84,120))};
  const N=Math.round((o.cracks??1)*(2+area/90000));for(let i=0;i<N;i++){const t=R()*TAU;crackAt(x0+w*rr(.2,.8),y0+h*rr(.2,.8),t,Math.min(w,h)*rr(.4,.8),rr(1.8,3),0);if(!i)crackAt(x0+w*.48,y0+h*.52,t+2.4,Math.min(w,h)*.5,2.4,0)}
  // bubbles caught in it
  for(let i=0;i<area/14000;i++){const x=x0+R()*w,y=y0+R()*h;for(let j=0;j<4;j++)ink(L,circle(x+rr(-9,9),y+rr(-9,9),rr(1.2,3)),.9,'#eef8ff90')}
  for(let i=0;i<(o.dust??.4)*(area/22000+3);i++){const x=x0+R()*w,y=y0+R()*h,l=rr(24,70),q=smooth(ngon(12,l,0,l*rr(.16,.3)).map(u=>[x+u[0]*.9-u[1]*.4+rr(-4,4),y+u[1]-u[0]*.3+rr(-3,3)]));if(inView(v,x-l,y-l,l*2,l*2,20))fill(L,q,'#c9d5e7b0',mat(110,40))}
  L.a.save();L.a.translate(3,6);ink(L,p,16,'#2f4d7a70');L.a.restore()});
 if(o.shore==='none')return;ink(L,p,3,'#1d2c46',mat(92,20));
 if(o.shore==='ice'){for(const[x,y,d]of along([...pts,pts[0]],26)){const l=rr(13,25),u=rr(-4,3);region(L,x-l,y-l,l*2,l*2,()=>at(L,x+Math.sin(d)*u,y-Math.cos(d)*u,()=>{const q=poly(ngon(5,l*.72,R()*TAU,l*.5).map(b=>[b[0]*rr(.8,1.2),b[1]*rr(.8,1.2)]));dropShadow(L,q,5);iceBody(L,q,c[2],150,{d:1.6})},d+rr(-.3,.3)),16)}return}
 const f=R()*9,q=[];along([...pts,pts[0]],12).forEach(([x,y,d],i)=>{const g=Math.sin(i*.23+f)+Math.sin(i*.11+f*2),l=rr(16,24),h=9+4*g+rr(0,4),u=3-h*.3;q.push(smooth(ngon(9,l,0,Math.max(5,h)).map(([a,b])=>[x+Math.sin(d)*u+a*Math.cos(d)-b*Math.sin(d),y-Math.cos(d)*u+a*Math.sin(d)+b*Math.cos(d)])))});Inked.snowMass(L,q,{d:3.4,ink:1.1,line:'#3c5480',soft:4,top:170})
}
/* a solid lump of ice: Inked.body with cold shade, a glint and a little light of its own */
function iceBody(L,p,c,top=200,o={}){Inked.body(L,p,c,top,{shine:220,shade:.2,light:.5,drop:0,ink:1.7,...o})}

/* A porch of logs before a door, to keep the wind out. x,y: where the middle of its back meets the outer face of the house wall; side: which way
   it looks ('s','n','e','w'). w, d: across and out, to the middle of its walls. The front has a 96 gap for stormDoor */
function stormPorch(L,x,y,o={}){const w=o.w||180,d=o.d||126,h=w/2,q={s:0,w:1,n:2,e:3}[o.side||'s'],a=q*TAU/4,W=([u,v])=>[x+Math.round(Math.cos(a))*u-Math.round(Math.sin(a))*v,y+Math.round(Math.sin(a))*u+Math.round(Math.cos(a))*v];
 if(o.occlude!==false)for(const r of[[[h,0],[h,d],[48,d]],[[-48,d],[-h,d],[-h,0]]])occludeRun(r.map(W),false);
 at(L,x,y,()=>{const T=34,c=ARCTIC.pine,all=new Path2D();for(const r of[[-h-T/2,-2,T,d+T/2+2],[h-T/2,-2,T,d+T/2+2],[-h-T/2,d-T/2,h+T/2-48,T],[48,d-T/2,h+T/2-48,T]])all.addPath(box(...r));dropShadow(L,all,20);
  // duckboards, with the wet dark between them
  const f=box(-h,-2,w,d+20);fill(L,f,'#2a2026',mat(84,20));clipTo(L,f,()=>{for(let v=2;v<d+20;v+=17)Inked.body(L,box(-h+12,v,w-24,13,1.5),pick(c).map(z=>z*.84),124,{d:1,ink:1.4,drop:0});for(const u of[-h+34,h-34])ink(L,line([u,0],[u,d+20]),1.6,'#2a1a1270');});
  const log=(u,v,l,rot)=>at(L,u,v,()=>{const b=box(-l/2,-T/2,l,T,9),k=pick(c);Inked.body(L,b,k,214,{d:5,ink:2.3,drop:0});clipTo(L,b,()=>{for(let i=0;i<l/7;i++){const s=rr(-l/2,l/2-20),t=rr(-T*.42,T*.42),e=rr(12,40),g=new Path2D();g.moveTo(s,t);g.quadraticCurveTo(s+e/2,t+rr(-1.6,1.6),s+e,t);ink(L,g,rr(.7,1.3),R()<.7?'#3a221670':'#ffe9c440')}});ink(L,b,2.1);
    for(const e of[-1,1]){const g=box(e<0?-l/2:l/2-6,-T/2,6,T,3);fill(L,g,rgb([214,176,124]),mat(206,14));ink(L,g,1.3)}},rot);
  log(-h,d/2+6,d+26,TAU/4);log(h,d/2+6,d+26,TAU/4);for(const s of[-1,1]){const l=h-48+30;log(s*(48+l/2),d,l,0)}
 },a);
}

registerScenicProp('snowdrift',{cat:'arctic',name:'Snowdrift',desc:'Snow blown up against a wall: a straight back, a long curling crest and a lobed foot.',
 params:{l:{def:200,min:90,max:420,desc:'length along the wall'},d:{def:64,min:34,max:120,desc:'depth at its deepest'}},n:4,box:o=>[(o.l||200)+50,(o.d||64)*2+50],mirror:true,shade:[4,8],foot:[200,64],
 place:'Its back (top of the artwork) on the outer face of a wall, a rock or a fence; turn it with rot. Difficult ground.',
 make:(L,o)=>{const l=o.l||200,d=o.d||64,m=rr(-.24,.24),z=R()*9,f=u=>Math.pow(Math.max(0,1-Math.pow(Math.abs(u-m)/(u<m?1+m:1-m),2.5)),.72)*(1+.13*Math.sin(u*7+z)+.07*Math.sin(u*15+z*2)),row=k=>{const q=[];for(let i=0;i<=26;i++){const u=i/26*2-1;q.push([u*l/2,Math.max(1,d*k*f(u))])}return q};
  const p=smooth([[-l/2,-2],[0,-3],[l/2,-2],...row(1).reverse()]);Inked.snowMass(L,[p],{d:4.5,ink:1.1,line:'#3c5480',soft:5,top:186});
  clipTo(L,p,()=>{const q=smooth([[-l/2,-9],[l/2,-9],...row(.56).reverse()]);fill(L,q,'#a3b5d3',mat(204,50));L.a.save();L.a.translate(-1.5,-3.4);L.a.fillStyle='#d9e2ef';L.a.fill(q);L.a.restore();for(let i=0;i<l/34;i++){const u=rr(-.62,.62),x=u*l/2,y=d*f(u)*rr(.68,.88),e=rr(12,30),g=new Path2D();g.moveTo(x-e/2,y);g.quadraticCurveTo(x,y+rr(1,3),x+e/2,y-1);ink(L,g,1.2,'#7f9ac670')}})}});

registerScenicProp('icicles',{cat:'arctic',name:'Icicles',desc:'A row of icicles of all lengths hanging from a snowy edge.',
 params:{l:{def:120,min:40,max:360,desc:'length of the row'},drop:{def:26,min:12,max:60,desc:'the longest icicle'}},n:4,box:o=>[(o.l||120)+30,(o.drop||26)*2+44],mirror:true,shade:[3,7],foot:[120,26],
 place:'The edge (top of the artwork) on an eave, a ledge or a cave wall; the points hang outward. Overhead: blocks nothing.',
 make:(L,o)=>{const l=o.l||120,m=o.drop||26,a=[];for(let x=-l/2+6;x<l/2-6;){const w=rr(8,13),k=.35+.65*Math.abs(Math.sin(x*.05+1.3))*rr(.6,1);a.push([x+w/2,w*(.6+.4*k),m*k]);x+=w*rr(.8,1.1)}a.sort((p,q)=>p[2]-q[2]);
  for(const[x,w,h]of a){const p=new Path2D();p.moveTo(x-w/2,0);p.quadraticCurveTo(x-w*.3,h*.55,x,h);p.quadraticCurveTo(x+w*.3,h*.55,x+w/2,0);p.closePath();dropShadowLight(L,p);ink(L,p,2,'#2c5578',mat(150));fill(L,p,'#bfe0ee',mat(196,230));const g=new Path2D();g.moveTo(x+w*.02,0);g.quadraticCurveTo(x+w*.1,h*.5,x,h);g.quadraticCurveTo(x+w*.3,h*.55,x+w/2,0);g.closePath();fill(L,g,'#82b4ce');ink(L,line([x-w*.2,2],[x-w*.08,h*.6]),1.2,'#ffffff')}
  const q=[];for(let i=0;i<=10;i++)q.push([-l/2+i*l/10,rr(2.5,6)]);Inked.snow(L,smooth([[-l/2-3,-6],[0,-7],[l/2+3,-6],...q.reverse()]),{d:1.8,ink:1.5,drop:0,top:220})}});

registerScenicProp('iceBlock',{cat:'arctic',name:'Block of ice',desc:'Clear ice sawn into blocks, with straight saw marks, trapped bubbles and a dusting of snow.',
 params:{size:{def:48,min:30,max:90,desc:'length of a block'},n:{def:1,values:[1,2,3],desc:'how many: one, two side by side, or a stack of three'}},n:3,box:o=>[(o.size||48)*2.6,(o.size||48)*2.2],shade:[5,9],foot:[48,34],
 place:'By a frozen pond, in an ice cellar, a kitchen or a fish shop. Blocks movement; under one square each.',
 make:(L,o)=>{const s=o.size||48,h=s*.7,one=(x,y,a,top)=>at(L,x,y,()=>{const b=slab(-s/2,-h/2,s,h,1,4);dropShadow(L,b,9);iceBody(L,b,[148,194,216],top,{d:3.4,ink:2.2});const f=box(-s*.38,-h*.34,s*.76,h*.62,3);fill(L,f,'#cfe8f3c0',mat(top+8,235));ink(L,f,1.1,'#5d8fae90');
   for(let i=0;i<4;i++){const u=rr(-.3,.2)*s;ink(L,line([u,-h*.28],[u+h*.3,h*.2]),rr(1,2.4),'#ffffff90')}for(let i=0;i<6;i++)ink(L,circle(rr(-.3,.3)*s,rr(-.24,.2)*h,rr(.8,1.9)),.8,'#5d8fae80');Inked.snow(L,smooth([[-s*.5,-h*.5],[-s*.1,-h*.54],[-s*.02,-h*.36],[-s*.24,-h*.24],[-s*.44,-h*.1]]),{d:1.1,ink:1.1,drop:0,top:top+14})},a);
  const n=o.n||1;if(n===1)one(0,0,rr(-.06,.06),196);else{one(-s*.54,h*.05,rr(-.05,.05),186);one(s*.54,0,rr(-.05,.05),186);if(n>2)one(rr(-3,3),-h*.12,rr(.06,.16),226)}}});

registerScenicProp('icePillar',{cat:'arctic',name:'Pillar of ice',desc:'A column of ice grown from floor to ceiling: ribbed and clear, with broken shards frozen round its foot.',
 params:{r:{def:34,min:20,max:70,desc:'radius of the column'},tone:{def:'glacier',values:Object.keys(ARCTIC.ice),desc:'colour of the ice'}},n:4,box:o=>(o.r||34)*4.2,turn:TAU,shade:[9,16],foot:[68,68],
 place:'Ice caves, frozen halls, a waterfall that has stopped. Blocks movement and blurs sight; just over one square.',
 make:(L,o)=>{const r=o.r||34,c=ARCTIC.ice[o.tone||'glacier']||ARCTIC.ice.glacier,hex=(x,y,q,n,a,j)=>Array.from({length:n},(_,i)=>{const t=a+(i+rr(-j,j))/n*TAU,e=q*rr(1-j,1+j*.6);return[x+Math.cos(t)*e,y+Math.sin(t)*e]});
  // a crystal column seen from above: its outline, a smaller broken top off its middle, and a face between each pair of corners, bright or dark by the way it looks
  const column=(x,y,q,n,top,lean=.12)=>{const a=R()*TAU,A=hex(x,y,q,n,a,.13),t=R()*TAU,B=A.map(v=>[x+(v[0]-x)*.56+Math.cos(t)*q*lean,y+(v[1]-y)*.56+Math.sin(t)*q*lean]),p=poly(A);dropShadow(L,p,q*.4);ink(L,p,4,INK,mat(top-50));
   for(let i=0;i<n;i++){const j=(i+1)%n,m=Math.atan2((A[i][1]+A[j][1])/2-y,(A[i][0]+A[j][0])/2-x),k=.86-.34*Math.cos(m-Math.PI/4),f=poly([A[i],A[j],B[j],B[i]]);fill(L,f,rgb(c[0],k),mat(top-26,210));ink(L,line(A[i],B[i]),1.2,'#1c3f5ab0')}
   const b=poly(B);fill(L,b,rgb(c[2],1.14),mat(top,235));clipTo(L,b,()=>{ink(L,line([x-q*.5,y+q*.24],[x+q*.3,y-q*.5]),q*.13,'#ffffffa0');ink(L,line([x-q*.3,y+q*.4],[x+q*.46,y-q*.34]),q*.05,'#ffffffa0')});ink(L,b,1.4,'#1c3f5a')};
  const s=R()*TAU;for(let i=0;i<7;i++){const a=s+i/7*TAU+rr(-.25,.25),q=r*rr(.2,.4);column(Math.cos(a)*(r*1.02),Math.sin(a)*(r*1.02),q,5,164,.3)}
  column(0,0,r,7,232);const k=rr(0,TAU);column(Math.cos(k)*r*.78,Math.sin(k)*r*.78,r*.46,6,206,.2);
  const w=k+2.4;Inked.snowMass(L,[0,1,2].map(i=>smooth(ngon(8,r*(.3-i*.05),0,r*.2).map(v=>[Math.cos(w+i*.36)*r*1.12+v[0],Math.sin(w+i*.36)*r*1.12+v[1]]))),{d:2,ink:1.1,soft:2,top:180})}});

registerScenicProp('sled',{cat:'arctic',name:'Sled',desc:'A long sled of ash slats on two runners that curl up at the front, with a pulling rope.',
 params:{load:{def:'none',values:['none','furs','firewood','sacks'],desc:'what is lashed to it'}},n:3,box:[200,110],shade:[4,8],foot:[132,52],
 place:'By a door, on a snowPath or drawn up at a camp. The front is to the right. 2 by 1 squares; blocks movement.',
 make:(L,o)=>{const c=[176,130,84];const rope=new Path2D();rope.moveTo(64,-17);rope.bezierCurveTo(96,-20,92,16,64,17);ink(L,rope,3.4,INK,mat(120));ink(L,rope,1.8,'#c8a878',mat(140));
  for(const s of[-1,1]){const p=new Path2D();p.moveTo(-64,s*20);p.lineTo(48,s*20);p.quadraticCurveTo(68,s*20,67,s*11);Inked.rod(L,p,6.6,[126,84,54],170)}Inked.rod(L,line([66,-12],[66,12]),5.4,[126,84,54],186);
  const slats=[-15,-5,5,15],all=new Path2D();for(const y of slats)all.addPath(box(-60,y-4,112,8,2));dropShadow(L,all,8);for(const x of[-46,-4,38])Inked.rod(L,line([x,-23],[x,23]),5,[126,84,54],186);for(const y of slats)Inked.body(L,box(-60,y-4,112,8,2),c.map(v=>v*rr(.92,1.1)),204,{d:1.2,ink:1.6,drop:0});for(const x of[-46,-4,38])for(const y of slats)fill(L,circle(x,y,1.2),'#2c1a12');
  const lash=x=>{const p=new Path2D();p.moveTo(x,-24);p.quadraticCurveTo(x+3,0,x,24);ink(L,p,3.6,INK,mat(232));ink(L,p,2,'#d8bc8c',mat(240))};
  if(o.load==='furs'){for(const[x,y,r,k]of[[-34,0,27,0],[14,1,29,1],[-8,-2,24,2]]){const h=ARCTIC.hide[k],q=ngon(26,r,0,r*.78).map((v,i)=>{const m=i%2?.9:1.08;return[x+v[0]*m,y+v[1]*m]}),p=poly(q);Inked.body(L,p,h,222+k*4,{d:2.6,ink:1.7,drop:5});clipTo(L,p,()=>{for(let i=0;i<40;i++){const a=R()*TAU,u=rr(.2,.9)*r;ink(L,line([x+Math.cos(a)*u,y+Math.sin(a)*u*.78],[x+Math.cos(a)*(u+5),y+Math.sin(a)*(u+5)*.78]),1.1,R()<.6?rgb(h,.62):rgb(h,1.35))}})}lash(-32);lash(16)}
  if(o.load==='firewood'){for(const[y,z]of[[-16,0],[-5,0],[6,0],[17,0],[-10,1],[1,1],[12,1]])ScenicBrush.roundLog(L,-52+rr(-4,4)+z*4,y-6,96-z*8,12,[150,112,78].map(v=>v*rr(.9,1.1)),{top:204+z*26,ink:1.6});lash(-30);lash(22)}
  if(o.load==='sacks'){for(const[x,y,r]of[[-36,-3,19],[4,4,20],[34,-4,16]]){const p=smooth(ngon(9,r,.3,r*.86).map(v=>[x+v[0]*rr(.92,1.08),y+v[1]*rr(.92,1.08)]));Inked.body(L,p,[188,162,118],222,{d:2.8,ink:1.8,drop:6});at(L,x+r*.3,y-r*.2,()=>{Inked.body(L,smooth(ngon(7,r*.32,0).map((v,i)=>[v[0]*(i%2?.7:1.1),v[1]*(i%2?.7:1.1)])),[172,144,102],238,{d:.8,ink:1.3,drop:2});ink(L,circle(0,0,r*.13),1.6,'#6a4426')});for(let i=0;i<3;i++)ink(L,arcLine(x+r*.3,y-r*.2,r*(.5+i*.16),2+i*.3,3.1+i*.2),1,'#6a4c2c80')}lash(-14)}}});

registerScenicProp('skis',{cat:'arctic',name:'Skis',desc:'A pair of long wooden skis with turned-up tips and hide bindings, and one pole.',
 params:{l:{def:104,min:70,max:130,desc:'length'}},n:2,box:o=>[60,(o.l||104)+40],shade:[2,5],foot:[30,104],
 place:'Lying by a door, on a porch or against a wall. The tips point to the top of the artwork. Does not block.',
 make:(L,o)=>{const l=o.l||104;for(const[x,a]of[[-7,-.035],[6,.03]])at(L,x,0,()=>{const p=new Path2D();p.moveTo(-3.8,l/2);p.lineTo(-4.2,-l*.36);p.quadraticCurveTo(-3.6,-l*.46,0,-l/2);p.quadraticCurveTo(3.6,-l*.46,4.2,-l*.36);p.lineTo(3.8,l/2);p.closePath();Inked.body(L,p,[182,128,78],196,{d:1.2,ink:1.6,drop:4});ink(L,line([0,-l*.42],[0,l*.46]),1,'#5a341c90');ink(L,line([-3.4,-l*.36],[3.4,-l*.36]),1.2,'#5a341c');Inked.body(L,box(-5.6,-2,11.2,12,2),[104,70,48],212,{d:.8,ink:1.3,drop:2});Inked.rod(L,line([-6,3],[6,3]),2,[214,184,132],222)},a);
  at(L,19,4,()=>{Inked.rod(L,line([0,-l*.44],[0,l*.44]),3.2,[150,106,66],200);ink(L,circle(0,-l*.36,5.4),2.6,INK);ink(L,circle(0,-l*.36,5.4),1.3,'#c89a62',mat(196));Inked.body(L,box(-2.6,l*.32,5.2,l*.12,2),[104,70,48],210,{d:.6,ink:1.2,drop:0})},.07)}});

registerScenicProp('snowshoes',{cat:'arctic',name:'Snowshoes',desc:'A pair of snowshoes: bent ash frames with a narrow tail, laced across with rawhide.',
 params:{},n:2,box:[100,100],shade:[2,5],foot:[46,54],
 place:'By a door, hung on a wall or lashed to a pack. Does not block; under one square.',
 make:L=>{for(const[x,y,a]of[[-13,1,-.14],[13,-1,.16]])at(L,x,y,()=>{const p=new Path2D();p.moveTo(0,30);p.bezierCurveTo(-2,14,-13,8,-12,-9);p.bezierCurveTo(-11,-27,11,-27,12,-9);p.bezierCurveTo(13,8,2,14,0,30);p.closePath();dropShadowLight(L,p);clipTo(L,p,()=>{for(let i=-40;i<40;i+=5.4)for(const s of[-1,1]){const q=line([-30,i-s*22],[30,i+s*22]);ink(L,q,2.1,'#3a2618c0');ink(L,q,1.1,'#e6cfa0',mat(170))}});
   for(const y of[-13,3])Inked.rod(L,line([-10.6,y],[10.6,y]),3,[150,100,62],196);ink(L,p,5.4,INK,mat(150));ink(L,p,3.2,rgb([186,130,80]),mat(204,40));L.a.save();L.a.translate(-.6,-.7);ink(L,p,.9,'#ffe6bca0');L.a.restore();Inked.body(L,box(-5,-10,10,12,2),[112,74,50],210,{d:.8,ink:1.2,drop:2})},a)}});
function dropShadowLight(L,p){ScenicBrush.softShadow(L,p,5,'#0007')}

registerScenicProp('wayCairn',{cat:'arctic',name:'Way cairn',desc:'Flat stones piled up to mark the way, with a pole and a strip of cloth that shows above the snow.',
 params:{flag:{def:'red',values:['red','yellow','blue','none'],desc:'the cloth on its pole'}},n:3,box:[140,140],shade:[8,14],foot:[60,60],
 place:'At a fork, a pass or the edge of thin ice, one in sight of the next. Blocks movement; one square.',
 make:(L,o)=>{for(const[r,k,n]of[[31,0,8],[20,1,6],[9,2,3]])for(let i=0;i<n;i++){const a=i/n*TAU+k*.4+rr(-.12,.12),s=[13,12,10][k]*rr(.88,1.14),x=Math.cos(a)*r*.74,y=Math.sin(a)*r*.74,p=smooth(ngon(7,s,R(),s*rr(.66,.84)).map(v=>[x+v[0]*rr(.9,1.1),y+v[1]*rr(.9,1.1)]));Inked.body(L,p,pick([[136,134,142],[118,118,130],[152,146,146]]),156+k*28,{d:2.4,ink:2,drop:6})}
  const t=smooth(ngon(8,13,.3,10));Inked.body(L,t,[146,142,148],236,{d:2,ink:2,drop:6});
  if(o.flag!=='none'){const c={red:[184,58,50],yellow:[222,172,66],blue:[62,104,164]}[o.flag||'red'];Inked.rod(L,line([2,1],[30,-34]),3.8,[142,100,64],246);const p=new Path2D();p.moveTo(29,-35);p.bezierCurveTo(40,-46,48,-30,62,-40);p.lineTo(58,-28);p.lineTo(65,-22);p.bezierCurveTo(48,-14,38,-28,23,-25);p.closePath();Inked.body(L,p,c,250,{d:1.6,ink:1.6,drop:7});ink(L,line([34,-33],[47,-28],[57,-31]),1.1,'#2a0c1070')}}});

/* a doorway for stormPorch, or any wall 42 thick with a gap of 96: hinge and leaf size of swingDoor, so it opens like every other door */
registerAssembly('doors','stormDoor','Storm door','A low, thick door of doubled planks between two log posts, its edges packed with fur against the wind.',['pine and iron','hide-covered'],
 [['jamb',[120,68],'static',(L,i)=>{fill(L,box(-48,-20,96,40),INK,mat(70));for(const y of[-12,1])Inked.body(L,box(-34,y,68,11,1.5),ARCTIC.pine[1].map(v=>v*.72),130,{d:1,ink:1.3,drop:0});
   for(const s of[-1,1]){const x=s*41;Inked.body(L,box(x-11,-25,22,50,6),ARCTIC.pine[i?2:0],230,{d:3,ink:2.3,drop:8});for(const r of[6.5,3.4])ink(L,circle(x,0,r),1.1,'#4a2a18a0');ink(L,line([x-4,-20],[x-3,-9]),1,'#4a2a1890');ink(L,line([x+4,10],[x+3,21]),1,'#4a2a1890')}
   Inked.body(L,circle(-30,0,6),[128,132,146],212,{d:.8,ink:1.2,drop:0,shine:190})}],
  ['leaf',[78,42],'rotate',(L,i)=>{const c=i?ARCTIC.hide[0]:ARCTIC.pine[1],b=box(-30,-9,60,18,3);L.a.save();L.a.shadowColor='#000d';L.a.shadowBlur=7*Q;fill(L,b,'#0a060c',mat(150));L.a.restore();
    for(const s of[-1,1])for(let x=-28;x<30;x+=4)ink(L,line([x,s*8],[x+rr(-1.5,1.5),s*12]),2.2,rgb(ARCTIC.hide[1],rr(.75,1.15)),mat(200,8));
    Inked.body(L,b,c,220,{d:2,ink:2,drop:0});if(i){for(let x=-26;x<=26;x+=6.5)for(const y of[-6,6]){fill(L,circle(x,y,1.3),'#d8b06a',mat(236,190));ink(L,circle(x,y,1.3),.6)}}else{ink(L,line([-29,0],[29,0]),1.3,'#3a2014c0');for(const x of[-17,13]){Inked.rod(L,line([x,-8.6],[x,8.6]),4.4,[112,118,132],236,{shine:190});for(const y of[-5,5])fill(L,circle(x,y,1),'#1c1a22')}}
    Inked.rod(L,line([20,-4],[20,4]),2.8,[150,156,172],242,{shine:200});Inked.body(L,circle(-30,0,5.8),[128,132,146],246,{d:.8,ink:1.4,drop:0,shine:190})},[0,0],[-30,0]]],
 'In the 96-unit gap of a stormPorch or of any wall 42 thick; hinge 30 units left of centre. A door object needs kind "door" and asset "stormDoor".');
ASSET_OCCLUDERS.set('stormDoor.jamb',[-1,1].flatMap(s=>[[30*s,-9,30*s,9],[30*s,-9,49*s,-9],[30*s,9,49*s,9]]));
