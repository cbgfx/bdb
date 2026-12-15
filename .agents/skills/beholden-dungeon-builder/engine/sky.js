/* ============================================================================
   SKY  (engine/sky.js): day and night under an open sky.
   Off unless a floor (or a single room) sets sky:{...} and is not underground, so every
   other dungeon looks and behaves exactly as before.
     sky:{indoors:[[x,y,w,h],...], windows:[[[ax,ay],[bx,by]],...], start:'day'|'night'}
     Outdoors gets skylight and direct sun (or moon) through the material shader.
     Indoors keeps the floor's own ambient (its lamps and fittings, set by the DM's light level)
     at any hour; direct sun or moon falls in only through windows and open doors, clipped by walls.
     The DM switches day and night for the whole dungeon; ALL.night keeps it.
     lampLit(x,y) is 0..1: ordinary lamps out of doors go out by day.
   Weather, for the same places: clear, rain, snow or storm (ALL.weather, one DM selector).
     Clouds dim the sun and moon; rain wets what is out of doors (darker, shinier under lamps);
     snow settles on upward faces; rain and snow fall only where the sky is open (sky.cover()
     says how much a roof covers the indoors, so rain lands on the roof); storms flash lightning,
     a light from the sky that also comes in at the windows.
   ========================================================================== */
const SKY={tex:null,c:null,key:'',d:1,rain:0,snow:0,cloud:0,wet:0,cover:0,storm:0,flash:0,flashT:9,next:1.2,prog:null,
 WEATHERS:{clear:'Clear',rain:'Rain',snow:'Snow',storm:'Thunderstorm'},
 DAY:{to:[-.62,-.47],elev:.92,col:[1.02,.96,.84],sky:[.36,.42,.52]},      // sun from the north-west, matching painted shadows
 NIGHT:{to:[-.55,.62],elev:.7,col:[.2,.28,.5],sky:[.04,.06,.12]}};       // moon from the south-west
const skyOn=()=>!!scene?.cfg.sky&&!((scene.cfg.level??0)<0);
const startWeather=()=>SCENES.find(s=>s.cfg.sky?.weather)?.cfg.sky.weather||'clear';
const anySky=()=>SCENES.some(s=>s.cfg.sky&&!((s.cfg.level??0)<0));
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
 const ins=scene.cfg.sky.indoors||[],ops=skyOpenings(),key=SIGHT.ver+'#'+ops.map(p=>p.flat(2).map(v=>v|0).join()).join('|');if(key===SKY.key&&SKY.tex)return;SKY.key=key;
 const c=SKY.c||(SKY.c=Object.assign(document.createElement('canvas'),{width:W/2,height:H/2})),x=c.getContext('2d');
 const t=SKY.t||(SKY.t=Object.assign(document.createElement('canvas'),{width:W/2,height:H/2})),y=t.getContext('2d');
 y.setTransform(1,0,0,1,0,0);y.globalCompositeOperation='source-over';y.fillStyle='#fff';y.fillRect(0,0,W/2,H/2);y.setTransform(.5,0,0,.5,0,0);y.fillStyle='#000';for(const r of ins)y.fillRect(...r);
 y.globalCompositeOperation='lighter';
 for(const[a,b,door]of ops){
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<2)continue;let n=[-(b[1]-a[1])/l,(b[0]-a[0])/l];const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  if(!inRects(ins,m[0]+n[0]*16,m[1]+n[1]*16)){n=[-n[0],-n[1]];if(!inRects(ins,m[0]+n[0]*16,m[1]+n[1]*16))continue}
  const v=visPoly(m[0]+n[0]*16,m[1]+n[1]*16,SIGHT.segs);
  y.save();y.beginPath();for(const r of ins)y.rect(...r);y.clip();y.beginPath();v.forEach((q,i)=>i?y.lineTo(...q):y.moveTo(...q));y.clip();
  // a patch of sun or moon on the floor, where its direction passes the opening
  for(const[s,col]of[[SKY.DAY,'#00ff00'],[SKY.NIGHT,'#0000ff']]){const L=Math.hypot(...s.to),d=[-s.to[0]/L,-s.to[1]/L],into=d[0]*n[0]+d[1]*n[1];if(into<.08)continue;
   const near=door?0:18,far=(door?190:130)*Math.min(1,into*1.6),p=k=>[a,b].map(e=>[e[0]+d[0]*k,e[1]+d[1]*k]),[p0,p1]=p(near),[p3,p2]=p(far);
   y.globalAlpha=Math.min(1,into*1.8);y.fillStyle=col;y.beginPath();for(const[i,q]of[p0,p1,p2,p3].entries())i?y.lineTo(...q):y.moveTo(...q);y.fill();y.globalAlpha=1}
  y.restore()}
 x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='copy';x.filter='blur(4px)';x.drawImage(t,0,0);x.filter='none';x.globalCompositeOperation='source-over';
 const allocate=!SKY.tex;
 if(allocate){SKY.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,SKY.tex);for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v)}
 gl.bindTexture(gl.TEXTURE_2D,SKY.tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
 if(allocate)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
 else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,c);
}
/* every frame, after the room updates: ease towards day or night */
function skyFrame(dt){if(!skyOn())return;SKY.d=approach(SKY.d,ALL.night?0:1,1.4,dt);skyMask();
 const w=ALL.weather,wet=w==='rain'||w==='storm';
 SKY.rain=approach(SKY.rain,w==='storm'?1:w==='rain'?.7:0,4,dt);SKY.snow=approach(SKY.snow,w==='snow'?1:0,4,dt);SKY.storm=approach(SKY.storm,w==='storm'?1:0,4,dt);
 SKY.cloud=approach(SKY.cloud,{clear:0,rain:.55,snow:.45,storm:.8}[w]??0,2.5,dt);
 SKY.wet=approach(SKY.wet,wet?1:0,wet?1.6:.5,dt);SKY.cover=approach(SKY.cover,w==='snow'?1:0,w==='snow'?.9:.45,dt);
 // lightning: a bright double flash every few seconds in a storm
 SKY.flashT+=dt;if(w==='storm'&&(SKY.next-=dt)<=0){SKY.flashT=0;SKY.next=3+Math.random()*7}if(w!=='storm')SKY.next=1.2;
 const f=SKY.flashT;SKY.flash=Math.exp(-f*10)+(f>.17?.75*Math.exp(-(f-.17)*13):0)}
/* sun, moon and sky light after clouds and lightning */
function skyLight(){
 const d=SKY.d,k=d*d*(3-2*d),c=SKY.cloud,fl=SKY.flash*SKY.storm,grey=[.3,.32,.36];
 const kc=SKY.DAY.sky.map((v,i)=>lerp(SKY.NIGHT.sky[i],v,k)).map((v,i)=>lerp(v,(v+grey[i]*k*.9)/2,c)*(1-.35*c)+[.75,.8,1][i]*fl*1.5);
 return[SKY.DAY.col.map(v=>v*k*(1-.85*c)+.7*fl),SKY.NIGHT.col.map((v,i)=>v*(1-k)*(1-.8*c)+[.6,.65,.8][i]*fl),kc]}
/* called by beginLit with the lit program in use */
function skyBind(u){
 const on=skyOn();gl.uniform1f(u.sky,on?1:0);bind(3,on&&SKY.tex?SKY.tex:WHITE);gl.uniform1i(u.SK,3);if(!on)return;
 const[sc,mc,kc]=skyLight();gl.uniform3f(u.SD,...skyDir(SKY.DAY));gl.uniform3f(u.MD,...skyDir(SKY.NIGHT));
 gl.uniform3f(u.SC,...sc);gl.uniform3f(u.MC,...mc);gl.uniform3f(u.KC,...kc);gl.uniform1f(u.wet,SKY.wet);gl.uniform1f(u.snw,SKY.cover);
}
const CORE_SKY={daynight(v){ALL.night=v==='night';save()},weather(v){if(v in SKY.WEATHERS){ALL.weather=v;if(v==='storm')SKY.next=.6;save()}}};
/* rain and snow, drawn into the lit scene after the rooms, only where the sky is open (or over a roof) */
const WFS=`precision highp float;varying vec2 uv,w;uniform sampler2D SK;uniform float t,rain,snow,cover;uniform vec2 wind;uniform vec3 lit;
float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){float o=max(texture2D(SK,clamp(w/vec2(1920.,1080.),.001,.999)).r,cover);if(o<.02)discard;
vec3 c=vec3(0.);float a=0.;vec2 wd=normalize(wind),pd=vec2(-wd.y,wd.x);
if(rain>.01){for(int i=0;i<3;i++){float fi=float(i),sc=24.+fi*14.;vec2 q=(w-wind*(380.+fi*170.)*t)/sc+fi*17.3;vec2 id=floor(q),f=fract(q)-.5;float h=hh(id+fi*5.1);
  if(h<rain*(.5+fi*.12)){vec2 d=f-(vec2(hh(id+3.1),hh(id+7.7))-.5)*.6;float al=dot(d,wd),pe=dot(d,pd),L=.17+.08*fi;
   float s=smoothstep(.045,.0,abs(pe))*smoothstep(L,0.,abs(al))*(.35+.65*smoothstep(-L,L,al));c+=lit*s*(.5-fi*.1);a+=s*(.22-fi*.04);}}
 vec2 q=w/30.+vec2(7.,3.);vec2 id=floor(q);float h=hh(id),ph=fract(t*1.4+h*7.);
 if(h<rain*.75){vec2 f=(fract(q)-.5-(vec2(hh(id+1.7),hh(id+5.3))-.5)*.5)*30.;float r=1.+ph*7.;float ring=smoothstep(1.1,0.,abs(length(f*vec2(1.,1.3))-r))*(1.-ph);c+=lit*ring*.4;a+=ring*.12;}}
if(snow>.01){for(int i=0;i<3;i++){float fi=float(i),sc=30.+fi*20.;vec2 q=(w-wind*(30.+fi*16.)*t-vec2(sin(t*.5+fi*2.)*10.,0.))/sc+fi*11.;vec2 id=floor(q),f=fract(q)-.5;float h=hh(id+fi*3.);
  if(h<snow*(.45+fi*.15)){vec2 off=(vec2(hh(id+2.2),hh(id+9.1))-.5)*.6+vec2(sin(t*(.9+h)+h*6.),cos(t*(.7+h)+h*5.))*.1;float r=(.045+.035*fi)*(.7+.6*hh(id+4.4));
   float s=smoothstep(r,r*.25,length(f-off));c+=min(lit*1.25,vec3(1.))*s;a+=s*.85;}}}
gl_FragColor=vec4(c*o,min(a,.9)*o);}`;
function drawWeather(t){
 if(!skyOn()||SKY.rain<.01&&SKY.snow<.01)return;const P=SKY.prog||(SKY.prog=prog(PRE.WFS||WFS)),u=P.u;
 inRoom(scene.rooms[0],()=>{SKY.coverRoof=clamp(+(scene.cfg.sky.cover?.()??0))});
 const[sc,mc,kc]=skyLight(),lit=kc.map((v,i)=>Math.min(1.6,v*1.4+sc[i]*.75+mc[i]*.9+.04));
 gl.useProgram(P.p);bind(3,SKY.tex||WHITE);gl.uniform1i(u.SK,3);gl.uniform4f(u.r,0,0,W,H);gl.uniform2f(u.rot,1,0);gl.uniform1f(u.t,t);
 gl.uniform1f(u.rain,SKY.rain);gl.uniform1f(u.snow,SKY.snow);gl.uniform1f(u.cover,SKY.coverRoof);gl.uniform2f(u.wind,...(SKY.storm>.5?[.78,.62]:SKY.snow>.5?[.45,.35]:[.4,.9]));gl.uniform3f(u.lit,...lit);
 gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
}
