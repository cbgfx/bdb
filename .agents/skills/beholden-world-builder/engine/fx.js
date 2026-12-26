/* ============================================================================
   FX  (engine/fx.js): additive overlay. Flames, embers, sparks, beams, glows.
   Call these from room.fx(t,dt) for encounter effects or room.atmosphere(t,dt)
   for slower decorative effects. Colours here are '#rrggbb' strings.
   ========================================================================== */
const fx=$('fx').getContext('2d');let parts=[];
const flick=(t,p)=>.86+.08*Math.sin(t*9+p)+.06*Math.sin(t*23+p*2.1)+.05*Math.sin(t*4.1+p*3);
const soft={};function blob(x,y,r,c,al=1){if(r<=0)return;let s=soft[c];if(!s){s=soft[c]=document.createElement('canvas');s.width=s.height=64;const g=s.getContext('2d'),q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,c);q.addColorStop(.35,c+'77');q.addColorStop(1,c+'00');g.fillStyle=q;g.fillRect(0,0,64,64)}fx.globalAlpha=Math.max(0,Math.min(1,al));fx.drawImage(s,x-r,y-r,r*2,r*2)}
const spark=p=>{if(!ambientFx&&!parts.length)requestFrame();if(parts.length<1400)parts.push({vx:0,vy:0,l:1,d:1,r:2,ambient:ambientFx,...p})};
/* ring of sparks; a big n reads as an explosion */
function burst(x,y,c,n=14,o={}){for(let i=0;i<n;i++){const a=Math.random()*TAU,v=40+Math.random()*(o.speed||(n>30?330:120)),q=o.from??30;spark({x:x+Math.cos(a)*q,y:y+Math.sin(a)*q,vx:Math.cos(a)*v,vy:Math.sin(a)*v,d:.7+Math.random()*.9,r:2+Math.random()*4,c})}}
/* crackling energy between two points */
function beam(x1,y1,x2,y2,c,t,al=1,o={}){const n=26,dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy)||1,j0=o.jitter??1,k0=o.width??1;for(const[w,a,j]of[[22,.16,0],[9,.4,3],[3,1,6]]){fx.globalAlpha=a*al;fx.strokeStyle=w<4?(o.core||'#fff'):c;fx.lineWidth=w*k0;fx.beginPath();for(let i=0;i<=n;i++){const k=i/n,q=Math.sin(k*Math.PI)*j*j0*(Math.sin(k*31+t*13)+Math.sin(k*17-t*19));fx.lineTo(x1+dx*k-dy/l*q,y1+dy*k+dx/l*q)}fx.stroke()}}
/* forked lightning; a new random path every frame it is drawn */
function lightning(x1,y1,x2,y2,c,al=1,spread=46){const go=(a,b,A,B,s)=>{if(s<5)return[[A,B]];const m=(a+A)/2+(Math.random()-.5)*s,n=(b+B)/2+(Math.random()-.5)*s;return[...go(a,b,m,n,s/2),...go(m,n,A,B,s/2)]},pts=[[x1,y1],...go(x1,y1,x2,y2,spread)];for(const[w,a,k]of[[20,.14,c],[7,.45,c],[2.4,1,'#ffffff']]){fx.globalAlpha=a*al;fx.strokeStyle=k;fx.lineWidth=w;fx.beginPath();pts.forEach((p,i)=>i?fx.lineTo(...p):fx.moveTo(...p));fx.stroke()}}
/* torch or brazier flame with embers. p = phase, size 1 = wall torch. cols: outer, middle, core, halo */
function flame(x,y,p,t,dt,size=1,cols=['#ff6a12','#ffb347','#fff0b8','#ff7a1e']){const f=flick(t,p)*torch*size;blob(x,y,95*f,cols[3],.34*torch);for(let i=0;i<4;i++){const q=t*(5+i)+p+i*2;blob(x+Math.sin(q)*3.2*size,y+(Math.cos(q*1.3)*3-i*3.4)*size,(19-i*3.6)*f,i<2?cols[0]:i<3?cols[1]:cols[2],.85*torch)}if(Math.random()<dt*1.6*torch)spark({x:x+(Math.random()*10-5)*size,y,vx:Math.random()*26-13,vy:-18-Math.random()*26,d:1.6+Math.random()*1.6,r:1.3+Math.random()*1.5,c:cols[1]})}
const candleGlow=(x,y,t)=>blob(x,y+4,34*flick(t,x),'#ffb04a',.4*torch);
/* drifting motes over an area: dust, snow, spores, ash. rate is per second */
function motes(x,y,w,h,dt,o={}){if(Math.random()<dt*(o.rate||6))spark({x:x+Math.random()*w,y:y+Math.random()*h,vx:(o.vx||0)+(Math.random()-.5)*(o.spread||14),vy:(o.vy||0)+(Math.random()-.5)*(o.spread||14),d:o.life||4,r:(o.r||1.4)*(.6+Math.random()),c:o.c||'#ffe0b0'})}
/* expanding ring: ripples and shockwaves */
const rings=[];const ripple=(x,y,c,o={})=>{if(typeof c!=='string'){console.warn('ripple(x,y,color,opts): color must be a CSS string');return}if(!ambientFx&&!rings.length)requestFrame();rings.push({x,y,c,r:o.from||8,v:o.speed||140,l:1,d:o.life||1.1,w:o.width||4,clip:o.clip||null,ambient:ambientFx})};
function drawParts(dt){
 for(const p of parts){p.l-=dt/p.d;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=1-dt*1.4;p.vy*=1-dt*.8;blob(p.x,p.y,p.r*3,p.c,p.l)}parts=parts.filter(p=>p.l>0);
 for(let i=rings.length;i--;){const q=rings[i];q.l-=dt/q.d;q.r+=q.v*dt;if(q.l<=0){rings.splice(i,1);continue}if(q.clip){fx.save();fx.beginPath();if(Array.isArray(q.clip))fx.arc(q.clip[0],q.clip[1],q.clip[2],0,TAU);fx.clip()}for(const[w,a]of[[3,.2],[1,.8]]){fx.globalAlpha=q.l*a;fx.strokeStyle=q.c;fx.lineWidth=q.w*w;fx.beginPath();fx.arc(q.x,q.y,q.r,0,TAU);fx.stroke()}if(q.clip)fx.restore()}
}
