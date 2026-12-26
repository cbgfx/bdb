/* ============================================================================
   SKY  (engine/sky.js): day and night under an open sky.
   The controls belong to the framework and are in every DM window: Day / Night in the header,
   the weather in the Environment tab. Both are states of the whole dungeon, kept in ALL.
   They change what a floor shows where the floor (or a single room) sets sky:{...} and is not
   underground. Every other floor is enclosed: it keeps its own lighting and does no sky work.
     sky:{indoors:[[x,y,w,h],...], windows:[[[ax,ay],[bx,by]],...], start:'day'|'night'}
     Outdoors gets skylight and direct sun (or moon) through the material shader.
     Indoors keeps the floor's own ambient (its lamps and fittings, set by the DM's light level)
     at any hour; daylight or moonlight falls in only through windows and open doors, clipped by
     walls: a patch of sun or moon where it shines straight in, a soft pool at every opening.
     indoors is where the roof is, physically. Lifting a roof to show a room changes nothing here.
     The DM switches day and night for the whole dungeon; ALL.night keeps it.
     lampLit(x,y) is 0..1: ordinary lamps out of doors go out by day.
   Weather, for the same places: clear, rain, snow or storm (ALL.weather, one DM selector).
     Clouds dim the sun and moon; rain wets what is out of doors (darker, shinier under lamps);
     snow is a stationary cover on exposed upward faces. Rain falls only where the sky is open
     (sky.cover() says how much roof is drawn over the indoors); storms flash lightning,
     a light from the sky that also comes in at the windows.
   ========================================================================== */
const SKY={tex:null,c:null,key:'',d:1,rain:0,cloud:0,wet:0,cover:0,storm:0,flash:0,flashT:9,next:1.2,prog:null,
 WEATHERS:{clear:'Clear',rain:'Rain',snow:'Snow',storm:'Thunderstorm'},
 DAY:{to:[-.62,-.47],elev:.92,col:[1.02,.96,.84],sky:[.36,.42,.52]},      // sun from the north-west, matching painted shadows
 NIGHT:{to:[-.55,.62],elev:.7,col:[.38,.48,.72],sky:[.16,.22,.34]}};     // cool, legible moonlit night from the south-west
const skyOn=()=>!!scene?.cfg.sky&&!((scene.cfg.level??0)<0);
function releaseSkyMask(){
 if(!SKY.tex)return;
 gl.deleteTexture(SKY.tex);SKY.tex=null;
 SKY.c.width=SKY.t.width=0;SKY.c=SKY.t=null;
}
const startWeather=()=>SCENES.find(s=>s.cfg.sky?.weather)?.cfg.sky.weather||'clear';
const anySky=()=>SCENES.some(s=>s.cfg.sky&&!((s.cfg.level??0)<0));
/* how much roof is drawn over the indoors now, 0..1 */
const roofDrawn=()=>clamp(+(inRoom(scene.rooms[0],()=>scene.cfg.sky.cover?.())??0));
/* is any part of rect r outside every rect of ins? */
function uncovered(r,ins){
 let left=[r];
 for(const[a,b,w,h]of ins)left=left.flatMap(q=>{const[x,y,X,Y]=q,A=a+w,B=b+h;
  if(a>=X||A<=x||b>=Y||B<=y)return[q];
  const t=Math.max(y,b),u=Math.min(Y,B);
  return[[x,y,X,b],[x,B,X,Y],[x,t,a,u],[A,t,X,u]].filter(([p,s,P,Q])=>P-p>1&&Q-s>1)});
 return left.length>0;
}
/* can the players see open sky (or a drawn roof) now? Rain is drawn, and keeps the page moving, only then */
function skyExposed(){
 if(!skyOn())return false;
 const dx=innerWidth/2/scale,dy=innerHeight/2/scale,v=[Math.max(0,view.cx-dx),Math.max(0,view.cy-dy),Math.min(FW,view.cx+dx),Math.min(FH,view.cy+dy)];
 const ins=roofDrawn()>.02?[]:scene.cfg.sky.indoors||[],seen=fogOn()?scene.rooms.filter(revealed).flatMap(shapeOf):[[0,0,FW,FH]];
 return seen.some(([x,y,w,h])=>{const r=[Math.max(x,v[0]),Math.max(y,v[1]),Math.min(x+w,v[2]),Math.min(y+h,v[3])];return r[2]-r[0]>1&&r[3]-r[1]>1&&uncovered(r,ins)});
}
const indoorAt=(x,y)=>skyOn()&&inRects(scene.cfg.sky.indoors||[],x,y);
/* 1 = burning. Lamps indoors, underground or at night burn; lamps out of doors go out by day */
const lampLit=(x,y)=>!skyOn()||indoorAt(x,y)?1:1-SKY.d;
const skyDir=s=>{const c=Math.cos(s.elev),l=Math.hypot(...s.to)||1;return[s.to[0]/l*c,s.to[1]/l*c,Math.sin(s.elev)]};
/* windows and the open part of each door: [a, b, isDoor] */
function skyOpenings(){
 const o=(scene.cfg.sky.windows||[]).map(([a,b])=>[a,b,false]);
 for(const d of SIGHT.doors){const k=clamp(+d.open||0);if(k<.02)continue;const m=[(d.a[0]+d.b[0])/2,(d.a[1]+d.b[1])/2];o.push([[lerp(m[0],d.a[0],k),lerp(m[1],d.a[1],k)],[lerp(m[0],d.b[0],k),lerp(m[1],d.b[1],k)],true])}
 return o;
}
/* the sky mask: red = open sky (0 indoors), green = sunlight, blue = moonlight (half resolution, softened) */
function skyMask(){
 if(scene.cfg.sky.inside&&!scene.cfg.sky.indoors){console.warn('sky.inside is ignored; use sky.indoors');scene.cfg.sky.indoors=scene.cfg.sky.inside}
 const ins=scene.cfg.sky.indoors||[],ops=skyOpenings(),key=SIGHT.ver+'#'+ops.map(p=>p.flat(2).map(v=>v|0).join()).join('|');if(key===SKY.key&&SKY.tex)return;SKY.key=key;
 const k=maskScale(),mw=Math.round(FW*k),mh=Math.round(FH*k);if(SKY.c&&(SKY.c.width!==mw||SKY.c.height!==mh))releaseSkyMask();   // half resolution, as the fog
 const c=SKY.c||(SKY.c=Object.assign(document.createElement('canvas'),{width:mw,height:mh})),x=c.getContext('2d');
 const t=SKY.t||(SKY.t=Object.assign(document.createElement('canvas'),{width:mw,height:mh})),y=t.getContext('2d');
 y.setTransform(1,0,0,1,0,0);y.globalCompositeOperation='source-over';y.fillStyle='#fff';y.fillRect(0,0,mw,mh);y.setTransform(k,0,0,k,0,0);y.fillStyle='#000';for(const r of ins)y.fillRect(...r);
 y.globalCompositeOperation='lighter';
 for(const[a,b,door]of ops){
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<2)continue;let n=[-(b[1]-a[1])/l,(b[0]-a[0])/l];const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  // 48 units either way is clear of a 42-thick wall: roofed on both sides means a door between two rooms, and no sky
  const far=k=>inRects(ins,m[0]+n[0]*k*48,m[1]+n[1]*k*48),f1=far(1),f2=far(-1);if(f1&&f2)continue;if(f2)n=[-n[0],-n[1]];
  if(!inRects(ins,m[0]+n[0]*16,m[1]+n[1]*16)){n=[-n[0],-n[1]];if(!inRects(ins,m[0]+n[0]*16,m[1]+n[1]*16))continue}
  const v=visPoly(m[0]+n[0]*16,m[1]+n[1]*16,SIGHT.segs);
  y.save();y.beginPath();for(const r of ins)y.rect(...r);y.clip();y.beginPath();v.forEach((q,i)=>i?y.lineTo(...q):y.moveTo(...q));y.clip();
  // soft light from the sky itself at any opening, whichever way it faces
  const pool=l*.85+190,g=y.createRadialGradient(...m,l*.22,...m,pool);g.addColorStop(0,'rgba(0,255,255,.42)');g.addColorStop(.5,'rgba(0,255,255,.2)');g.addColorStop(1,'rgba(0,255,255,0)');y.fillStyle=g;y.fillRect(m[0]-pool,m[1]-pool,pool*2,pool*2);
  // a patch of sun or moon on the floor, where its direction passes the opening
  for(const[s,col]of[[SKY.DAY,'#00ff00'],[SKY.NIGHT,'#0000ff']]){const L=Math.hypot(...s.to),d=[-s.to[0]/L,-s.to[1]/L],into=d[0]*n[0]+d[1]*n[1];if(into<.08)continue;
   const near=door?0:18,far=(door?190:130)*Math.min(1,into*1.6),p=k=>[a,b].map(e=>[e[0]+d[0]*k,e[1]+d[1]*k]),[p0,p1]=p(near),[p3,p2]=p(far);
   y.globalAlpha=Math.min(1,into*1.8);y.fillStyle=col;y.beginPath();for(const[i,q]of[p0,p1,p2,p3].entries())i?y.lineTo(...q):y.moveTo(...q);y.fill();y.globalAlpha=1}
  y.restore()}
 x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='copy';x.filter=`blur(${8*k}px)`;x.drawImage(t,0,0);x.filter='none';x.globalCompositeOperation='source-over';
 const allocate=!SKY.tex;
 if(allocate){SKY.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,SKY.tex);for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v)}
 gl.bindTexture(gl.TEXTURE_2D,SKY.tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
 if(allocate)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
 else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,c);
}
const weatherMoving=()=>(ALL.weather==='rain'||ALL.weather==='storm')&&skyExposed();
const skyTransitioning=()=>skyOn()&&(Math.abs(SKY.d-(ALL.night?0:1))>.001||ALL.weather==='storm'&&SKY.flashT<.7);
/* Clear skies and snow render once after the day/night transition finishes. */
function skyFrame(dt){if(!skyOn())return;
 const goal=ALL.night?0:1,reach=skyExposed()||skyOpenings().length>0;   // a floor with neither open sky nor openings in it has nothing to ease or flash
 SKY.d=reach?approach(SKY.d,goal,1.4,dt):goal;if(Math.abs(SKY.d-goal)<=.001)SKY.d=goal;
 skyMask();
 const w=ALL.weather;
 SKY.rain=w==='storm'?1:w==='rain'?.7:0;SKY.storm=w==='storm'?1:0;
 SKY.cloud={clear:0,rain:.55,snow:.45,storm:.8}[w]??0;
 SKY.wet=SKY.rain>0?1:0;SKY.cover=w==='snow'?1:0;
 // lightning: a bright double flash every few seconds in a storm
 SKY.flashT+=dt;if(w==='storm'&&reach&&(SKY.next-=dt)<=0){SKY.flashT=0;SKY.next=3+Math.random()*7}if(w!=='storm')SKY.next=1.2;
 const f=SKY.flashT;SKY.flash=w==='storm'&&f<.7?Math.exp(-f*10)+(f>.17?.75*Math.exp(-(f-.17)*13):0):0}
/* sun, moon and sky light after clouds, lightning and the DM's Light Level control */
function skyLight(){
 const d=SKY.d,k=d*d*(3-2*d),c=SKY.cloud,fl=SKY.flash*SKY.storm,grey=[.3,.32,.36],lv=clamp(typeof torch==='number'?torch:1,0,1.3);
 const kc=SKY.DAY.sky.map((v,i)=>lerp(SKY.NIGHT.sky[i],v,k)).map((v,i)=>(lerp(v,(v+grey[i]*k*.9)/2,c)*(1-.35*c)+[.75,.8,1][i]*fl*1.5)*lv);
 return[SKY.DAY.col.map(v=>(v*k*(1-.85*c)+.7*fl)*lv),SKY.NIGHT.col.map((v,i)=>(v*(1-k)*(1-.8*c)+[.6,.65,.8][i]*fl)*lv),kc]}
/* called by beginLit with the lit program in use */
function skyBind(u){
 const on=skyOn();gl.uniform1f(u.sky,on?1:0);bind(3,on&&SKY.tex?SKY.tex:WHITE);gl.uniform1i(u.SK,3);if(!on)return;
 const[sc,mc,kc]=skyLight();gl.uniform3f(u.SD,...skyDir(SKY.DAY));gl.uniform3f(u.MD,...skyDir(SKY.NIGHT));
 gl.uniform3f(u.SC,...sc);gl.uniform3f(u.MC,...mc);gl.uniform3f(u.KC,...kc);gl.uniform1f(u.wet,SKY.wet);gl.uniform1f(u.snw,SKY.cover);
}
const CORE_SKY={daynight(v){ALL.night=v==='night';save()},weather(v){if(v in SKY.WEATHERS){ALL.weather=v;if(v==='storm')SKY.next=.6;save()}}};
/* Rain is drawn after the rooms, only where the sky is open or over a roof. */
const WFS=`precision highp float;varying vec2 uv,w;uniform sampler2D SK;uniform float t,rain,cover;uniform vec2 wind,fsz;uniform vec3 lit;
float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){float o=max(texture2D(SK,clamp(w*fsz,.001,.999)).r,cover);if(o<.02)discard;
vec3 c=vec3(0.);float a=0.;vec2 wd=normalize(wind),pd=vec2(-wd.y,wd.x);
if(rain>.01){for(int i=0;i<3;i++){float fi=float(i),sc=24.+fi*14.;vec2 q=(w-wind*(380.+fi*170.)*t)/sc+fi*17.3;vec2 id=floor(q),f=fract(q)-.5;float h=hh(id+fi*5.1);
  if(h<rain*(.5+fi*.12)){vec2 d=f-(vec2(hh(id+3.1),hh(id+7.7))-.5)*.6;float al=dot(d,wd),pe=dot(d,pd),L=.17+.08*fi;
   float s=smoothstep(.045,.0,abs(pe))*smoothstep(L,0.,abs(al))*(.35+.65*smoothstep(-L,L,al));c+=lit*s*(.5-fi*.1);a+=s*(.22-fi*.04);}}
 vec2 q=w/30.+vec2(7.,3.);vec2 id=floor(q);float h=hh(id),ph=fract(t*1.4+h*7.);
 if(h<rain*.75){vec2 f=(fract(q)-.5-(vec2(hh(id+1.7),hh(id+5.3))-.5)*.5)*30.;float r=1.+ph*7.;float ring=smoothstep(1.1,0.,abs(length(f*vec2(1.,1.3))-r))*(1.-ph);c+=lit*ring*.4;a+=ring*.12;}}
gl_FragColor=vec4(c*o,min(a,.9)*o);}`;
function drawWeather(t){
 if(!weatherMoving())return;const P=SKY.prog||(SKY.prog=prog(PRE.WFS||WFS)),u=P.u;
 SKY.coverRoof=roofDrawn();
 const[sc,mc,kc]=skyLight(),lit=kc.map((v,i)=>Math.min(1.6,v*1.4+sc[i]*.75+mc[i]*.9+.04));
 gl.useProgram(P.p);bind(3,SKY.tex||WHITE);gl.uniform1i(u.SK,3);gl.uniform4f(u.r,0,0,FW,FH);gl.uniform4f(u.cam,...CAM);gl.uniform2f(u.fsz,1/FW,1/FH);gl.uniform2f(u.rot,1,0);gl.uniform1f(u.t,t);
 gl.uniform1f(u.rain,SKY.rain);gl.uniform1f(u.cover,SKY.coverRoof);gl.uniform2f(u.wind,...(SKY.storm>.5?[.78,.62]:[.4,.9]));gl.uniform3f(u.lit,...lit);
 gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
}
