/* ============================================================================
   LIGHT  (engine/light.js): WebGL material-aware lighting.
   Lighting maths is verbatim from the golden reference. Added: sprite rotation,
   sprite alpha, a configurable ambient colour, and a registry of shader effects.
   ========================================================================== */
const NL=32;                                    // lights per frame (shader cost grows with this)
const gl=$('gl').getContext('webgl',{alpha:false,antialias:false,depth:false});
/* CAM maps world units to the canvas: [left, top, 2/width, 2/height] of the part of the floor the canvas shows */
let CAM=[0,0,1/960,1/540],VIEWR=[0,0,W,H],LIGHTCULL=null;
const VS=`attribute vec2 p;uniform vec4 r,cam;uniform vec2 rot;varying vec2 uv,w;void main(){uv=p;vec2 q=(p-.5)*r.zw;w=r.xy+r.zw*.5+vec2(q.x*rot.x-q.y*rot.y,q.x*rot.y+q.y*rot.x);gl_Position=vec4((w.x-cam.x)*cam.z-1.,1.-(w.y-cam.y)*cam.w,0.,1.);}`;
const FS=`precision highp float;varying vec2 uv,w;uniform sampler2D A,M;uniform vec2 px;uniform highp vec2 rot;uniform vec4 clip;uniform sampler2D OC,SK;uniform vec4 ocr;uniform vec2 fsz;uniform float glow,amb,alpha,occ,sky,so,wet,snw,obj;uniform vec3 SD,SC,MD,MC,KC;uniform vec3 ambc,LP[${NL}],LC[${NL}];uniform float LR[${NL}];
float h(vec2 o){return texture2D(M,uv+o*px).r;}
float r2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(r2(i),r2(i+vec2(1,0)),f.x),mix(r2(i+vec2(0,1)),r2(i+vec2(1,1)),f.x),f.y);}
void main(){if(w.x<clip.x||w.x>clip.z||w.y<clip.y||w.y>clip.w)discard;
vec4 a=texture2D(A,uv);if(a.a<.004)discard;vec3 m=texture2D(M,uv).rgb;
vec2 g=vec2(h(vec2(1.5,0))-h(vec2(-1.5,0)),h(vec2(0,1.5))-h(vec2(0,-1.5)))*3.2+vec2(h(vec2(5,0))-h(vec2(-5,0)),h(vec2(0,5))-h(vec2(0,-5)))*1.4;
g=vec2(g.x*rot.x-g.y*rot.y,g.x*rot.y+g.y*rot.x);
vec3 n=normalize(vec3(-g,1.));vec4 s=vec4(0.);if(sky>.5)s=so>.5?vec4(1.):texture2D(SK,clamp(w*fsz,.001,.999));float sh=m.g;if(sky>.5){float o=s.r;if(snw>.001){float dr=vn(w/90.)*.55+vn(w/31.)*.3+vn(w/9.)*.15;float c=dr+.36*(smoothstep(.55,.98,n.z)-.5);float l=dot(a.rgb,vec3(.3,.55,.15))/max(a.a,.01);float inkKeep=smoothstep(.08,.24,l);float notWater=1.-smoothstep(.58,.82,m.g);float elevCap=so>.5?1.:mix(1.,.36,smoothstep(.66,.84,m.r))*mix(1.,smoothstep(.82,.99,n.z),smoothstep(.66,.82,m.r));float k=snw*o*(smoothstep(.48,.74,c)*.64+.08)*inkKeep*notWater*elevCap*(1.-.42*obj*(1.-so));vec3 hue=mix(vec3(1.),a.rgb/max(dot(a.rgb,vec3(.3,.55,.15)),.01),.1*obj*(1.-so));a.rgb=mix(a.rgb,vec3(.9,.93,.98)*hue*(.86+.18*l)*a.a,k);n=normalize(mix(n,vec3(0.,0.,1.),k*.45));}if(wet>.001){a.rgb*=1.-.3*wet*o;sh=max(sh,wet*o*.6);}}
vec3 L=ambc*amb*(1.-s.r)*(.72+.28*n.z+dot(n.xy,vec2(-.25,-.3)));vec3 sp=vec3(0.);
for(int i=0;i<${NL};i++){if(LR[i]<1.)break;vec3 d=LP[i]-vec3(w,m.r*34.);float l=length(d);if(l>=LR[i])continue;float f=1.-l/LR[i];f*=f;if(occ>.5&&so<.5){float fi=float(i);vec2 q=(vec2(clamp((w.x-ocr.x)*ocr.z,.002,.998),1.-clamp((w.y-ocr.y)*ocr.w,.002,.998))+vec2(mod(floor(fi/4.),4.),floor(fi/16.)))/vec2(4.,2.);vec4 o=texture2D(OC,q);float ch=mod(fi,4.);f*=ch<.5?o.r:ch<1.5?o.g:ch<2.5?o.b:o.a;if(f==0.)continue;}d/=l;float k=max(dot(n,d),0.);L+=LC[i]*f*k;sp+=LC[i]*f*pow(max(dot(n,normalize(d+vec3(0,0,1))),0.),34.)*sh;}
if(sky>.5){L+=KC*s.r*(.72+.28*n.z+dot(n.xy,vec2(-.25,-.3)));L+=SC*s.g*max(dot(n,SD),0.)+MC*s.b*max(dot(n,MD),0.);sp+=(SC*s.g*pow(max(dot(n,normalize(SD+vec3(0,0,1))),0.),34.)+MC*s.b*pow(max(dot(n,normalize(MD+vec3(0,0,1))),0.),34.))*sh;}
vec3 c=a.rgb*L+sp*.55*a.a+a.rgb*m.b*glow;c=c/(1.+max(max(c.r,c.g),c.b)*.22)*1.16;
float lu=dot(c,vec3(.3,.59,.11));c=mix(vec3(lu),c,1.18);gl_FragColor=vec4(max(c,0.),a.a)*alpha;}`;

/* Shader effects. Each body sets `c` (light) and `a` (cover; 0 = purely additive).
   Available: uv 0..1 in the quad, w world position, size quad size, t seconds,
   c1 c2 c3 colours, k free parameter, and noise: ns() value, fb() fractal.
   Add new ones from a dungeon with EFFECTS.name = `...glsl...`. */
const EFFECTS={
 veil:`float x=abs(uv.x-.5)*2.;vec2 q=vec2(x*1.6,uv.y*9.);float f=fb(q+vec2(t*.12,-t*.35)+fb(q*1.7+t*.2)*1.6);float v=pow(1.-abs(f*2.-1.),5.);float e=smoothstep(1.,.55,x)*smoothstep(0.,.03,uv.y)*smoothstep(1.,.97,uv.y);float core=pow(max(0.,1.-x),3.);c=(c1*(.5+f)+c2*v*1.25+c3*core*(.35+.35*f))*e;a=e*.92;`,
 mist:`float f=fb(w/260.+vec2(t*.03,t*.018))*fb(w/120.-vec2(t*.04,0.));f=smoothstep(.16,.55,f);vec2 d=uv*2.-1.;float e=smoothstep(1.,.72,abs(d.x))*smoothstep(1.,.8,abs(d.y));c=c1*f*e*.5;a=f*e*.2;`,
 water:`vec2 q=w/90.;vec2 o=vec2(fb(q+t*.11),fb(q+7.3-t*.09));float f=fb(q*1.3+o*1.9);float v=pow(1.-abs(fb(q*2.2+o*2.4+t*.06)*2.-1.),9.);float v2=pow(1.-abs(fb(q*1.1-o*1.7-t*.05)*2.-1.),12.);c=c1*(.45+f*.8)+c2*v*.55+c3*v2*.5;a=k;`,
 lava:`vec2 q=w/110.;vec2 o=vec2(fb(q+t*.05),fb(q+5.-t*.04));float f=fb(q*1.6+o*2.2);float v=smoothstep(.62,.36,f);float s=.85+.15*sin(t*1.7+f*20.);c=mix(c1,c2*s,v)+c3*pow(v,5.)*s;a=1.;`,
 portal:`vec2 d=uv*2.-1.;float r=length(d),g=atan(d.y,d.x);float f=fb(vec2(sin(g),cos(g))*1.6+r*4.-t*.7);float v=pow(1.-abs(sin(g*3.+r*9.-t*2.2+f*5.)),4.);float e=smoothstep(1.,.86,r);c=(c1*(.4+f)+c2*v*(1.-r*.5)+c3*pow(max(0.,1.-r),2.5)*1.5)*e;a=e*.95;`,
 shield:`vec2 d=uv*2.-1.;float r=length(d);vec2 q=uv*size/22.;q.x+=mod(floor(q.y),2.)*.5;vec2 u=fract(q)-.5;float hx=smoothstep(.36,.5,max(abs(u.x),abs(u.y)));float e=smoothstep(1.,.97,r);float rim=smoothstep(.72,1.,r)*e;c=(c2*rim*(.8+.2*sin(t*3.))+c1*hx*(.35+.4*fb(uv*6.+t*.4)))*e;a=.1*e;`,
 rays:`vec2 d=uv*2.-1.;float r=length(d),g=atan(d.y,d.x);float v=.5+.5*sin(g*9.+t*.5)*sin(g*5.-t*.33);c=c1*pow(max(0.,1.-r),1.6)*(.35+v);a=0.;`,
 smoke:`float x=uv.x,y=abs(uv.y-.5)*2.;float wd=.1+x*.75;float e=smoothstep(1.,0.,y/wd)*smoothstep(0.,.04,x)*smoothstep(1.,.35,x);vec2 q=uv*size/38.-vec2(t*.9,0.);float f=fb(q+vec2(fb(q*.7+t*.2),fb(q*1.3-t*.15))*1.6);float d=e*smoothstep(.42,.8,f+.2*(1.-x));c=c1*d*k;a=d*k;`,
 caustics:`vec2 q=w/70.;float v=pow(1.-abs(fb(q+vec2(fb(q+t*.2),fb(q-t*.17))*1.8)*2.-1.),10.);vec2 d=uv*2.-1.;c=c1*v*smoothstep(1.,.5,length(d));a=0.;`
};
const fxShader=b=>`precision highp float;varying vec2 uv,w;uniform sampler2D A;uniform float t,amt,k;uniform vec2 size;uniform vec3 c1,c2,c3;
float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+17.;a*=.5;}return s;}
void main(){vec3 c=vec3(0.);float a=0.;${b}float mk=texture2D(A,uv).a;gl_FragColor=vec4(c*amt*mk,a*min(amt,1.)*mk);}`;

/* shaders are started early (progStart) and collected later (prog), so the GPU compiles them while the art is painted */
function progStart(fs,vs=VS){const p=gl.createProgram(),sh=[];for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);gl.attachShader(p,o);sh.push(o)}gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);return{p,sh}}
function prog(fs){const{p,sh}=typeof fs==='string'?progStart(fs):fs;if(!gl.getProgramParameter(p,gl.LINK_STATUS)){for(const o of sh)if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));throw Error(gl.getProgramInfoLog(p))}const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const k=gl.getActiveUniform(p,i).name;u[k.replace('[0]','')]=gl.getUniformLocation(p,k)}return{p,u}}
function tex(c){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t}
/* upload a painted layer, then free its canvases */
const sprite=L=>{
 const a=L.a.canvas,m=L.m?.canvas;
 const s={a:tex(a),m:m?tex(m):ZERO,w:a.width,h:a.height};
 a.width=0;if(m)m.width=0;
 return s;
};
const freeSprite=s=>{gl.deleteTexture(s.a);if(s.m!==ZERO)gl.deleteTexture(s.m)};
let P1,PX={},PRE={},WHITE,ZERO,QB;
function setupGL(){
 gl.getExtension('KHR_parallel_shader_compile');PRE.P1=progStart(FS);for(const k in EFFECTS)PRE[k]=progStart(fxShader(EFFECTS[k]));if(anySky())PRE.WFS=progStart(WFS);const b=QB=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 const c=document.createElement('canvas');c.width=c.height=2;const x=c.getContext('2d');ZERO=tex(c);x.fillStyle='#fff';x.fillRect(0,0,2,2);WHITE=tex(c);
}
const bind=(i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)};
/* lit sprite by top-left corner and size. o: glow (self-light), clip [x0,y0,x1,y1], rot (radians), alpha */
function draw(s,x,y,w,h,o={}){
 if(typeof s==='string')s=IMG[s];const u=P1.u,r=o.rot||0,k=(s.q||2)/2;gl.useProgram(P1.p);bind(0,s.a);bind(1,s.m);   // k: relief is measured over the same world distance at every resolution
 gl.uniform4f(u.r,x,y,w,h);gl.uniform4f(u.cam,...CAM);gl.uniform2f(u.rot,Math.cos(r),Math.sin(r));gl.uniform2f(u.px,k/s.w,k/s.h);gl.uniform1f(u.glow,o.glow??1);gl.uniform1f(u.alpha,o.alpha??1);gl.uniform1f(u.so,o.sky?1:0);gl.uniform1f(u.obj,o.ground?0:1);   // obj: not the ground, so snow only dusts it and its shape and colour stay readable
 gl.uniform4f(u.clip,...(o.clip||[-1e6,-1e6,1e6,1e6]));gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
}
/* Cache the lit floor only when consecutive frames have identical illumination.
   The animated path keeps drawing straight to the display. paint() draws the floor; rect = the world area the canvas shows. */
const FLOOR_CACHE={map:null,w:0,h:0,fb:null,tex:null,bright:null,previous:null,key:null,program:null,pulseProgram:null};
const FLOOR_COPY=`precision highp float;varying vec2 uv;uniform sampler2D A;
void main(){gl_FragColor=texture2D(A,vec2(uv.x,1.-uv.y));}`;
const FLOOR_PULSE=`precision highp float;varying vec2 uv;uniform sampler2D A,B;uniform float pulse;
void main(){vec2 p=vec2(uv.x,1.-uv.y);gl_FragColor=mix(texture2D(A,p),texture2D(B,p),pulse);}`;
function floorTexture(w,h){
 const texture=gl.createTexture();bind(0,texture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 for(const [p,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,v);
 return texture;
}
function pulseColours(sample,multiplier){
 return sample.colours.map((v,i)=>sample.steady[Math.floor(i/3)]?v:v*multiplier);
}
function releaseFloorCache(){
 const c=FLOOR_CACHE;
 if(c.fb)gl.deleteFramebuffer(c.fb);
 if(c.tex)gl.deleteTexture(c.tex);
 if(c.bright)gl.deleteTexture(c.bright);
 Object.assign(c,{map:null,fb:null,tex:null,bright:null,previous:null,key:null});
}
function drawFloor(map,glow,key,scissored,bake=null,paint=()=>draw(map,0,0,FW,FH,{glow,ground:true}),rect=[0,0,FW,FH]){
 const c=FLOOR_CACHE,w=gl.canvas.width,h=gl.canvas.height;
 if(c.map!==map||c.w!==w||c.h!==h){
  releaseFloorCache();Object.assign(c,{map,w,h});
 }
 const stable=c.previous===key;c.previous=key;
 if(c.tex===false||(!stable&&c.key!==key)){
  paint();return;
 }
 if(c.key!==key){
  if(!c.tex)c.tex=floorTexture(w,h);
  if(bake&&!c.bright)c.bright=floorTexture(w,h);
  gl.bindFramebuffer(gl.FRAMEBUFFER,c.fb||(c.fb=gl.createFramebuffer()));
  if(scissored)gl.disable(gl.SCISSOR_TEST);
  const targets=bake?[c.tex,c.bright]:[c.tex];
  let complete=true;
  for(const [i,texture] of targets.entries()){
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){complete=false;break}
   if(bake){gl.useProgram(P1.p);gl.uniform3fv(P1.u.LC,pulseColours(bake.sample,i?1.13:.87))}
   gl.clear(gl.COLOR_BUFFER_BIT);paint();
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);if(scissored)gl.enable(gl.SCISSOR_TEST);
  if(bake){gl.useProgram(P1.p);gl.uniform3fv(P1.u.LC,bake.activeColours)}
  if(!complete){
   gl.deleteFramebuffer(c.fb);gl.deleteTexture(c.tex);if(c.bright)gl.deleteTexture(c.bright);
   c.fb=null;c.tex=false;c.bright=null;paint();return;
  }
  c.key=key;
 }
 const p=bake?(c.pulseProgram||(c.pulseProgram=prog(FLOOR_PULSE))):(c.program||(c.program=prog(FLOOR_COPY)));
 gl.useProgram(p.p);bind(0,c.tex);gl.uniform1i(p.u.A,0);
 if(bake){bind(1,c.bright);gl.uniform1i(p.u.B,1);gl.uniform1f(p.u.pulse,bake.pulse)}
 gl.uniform4f(p.u.r,...rect);gl.uniform4f(p.u.cam,...CAM);gl.uniform2f(p.u.rot,1,0);
 gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
}
/* lit sprite by its centre, at natural size. o adds: scale, shadow (true, or a size multiplier) */
function put(s,x,y,o={}){
 if(typeof s==='string')s=IMG[s];const k=(o.scale??1)/Q,w=s.w*k,h=s.h*k;
 if(o.shadow){const m=o.shadow===true?1:o.shadow,a=w*1.3*m,b=h*1.3*m;draw(IMG._shadow,x-a/2+3,y-b/2+w*.07,a,b,{glow:0,alpha:o.alpha??1,rot:o.rot})}
 draw(s,x-w/2,y-h/2,w,h,o);
}
/* shader effect. o: amt, c1 c2 c3 ([r,g,b] 0..1), k, rot, mask (IMG name or sprite whose alpha shapes it) */
function effect(name,x,y,w,h,o={}){
 const e=PX[name]||(PX[name]=prog(PRE[name]||fxShader(EFFECTS[name]))),u=e.u,r=o.rot||0,m=typeof o.mask==='string'?IMG[o.mask]:o.mask;
 gl.useProgram(e.p);bind(0,m?m.a:WHITE);gl.uniform1i(u.A,0);gl.uniform4f(u.r,x,y,w,h);gl.uniform4f(u.cam,...CAM);gl.uniform2f(u.rot,Math.cos(r),Math.sin(r));gl.uniform2f(u.size,w,h);
 gl.uniform1f(u.t,now);gl.uniform1f(u.amt,o.amt??1);gl.uniform1f(u.k,o.k??.6);const d=[[.2,.07,.42],[.78,.45,1],[.75,.6,1]];['c1','c2','c3'].forEach((n,i)=>gl.uniform3f(u[n],...(o[n]||d[i])));gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
}
/* call light(x, y, height, radius, [r,g,b], strength) from room.lights() every frame */
let LPa=[],LCa=[],LRa=[],steadySlots=[],overBudget=false,steadyLights=false;   // steadyLights: lights() on a baked floor take no shared pulse
/* on a tiled floor only lights that reach the view are kept (LIGHTCULL) */
function light(x,y,z,r,c,k=1,steady=false){if(k<=.01||r<1)return;const v=LIGHTCULL;if(v&&(x+r<v[0]||x-r>v[2]||y+r<v[1]||y-r>v[3]))return;if(LRa.length>=NL&&!TILES.on){if(!overBudget){overBudget=true;console.warn('More than '+NL+' lights; extras ignored')}return}LPa.push(x,y,z);LCa.push(c[0]*k,c[1]*k,c[2]*k);LRa.push(r);steadySlots.push(steady||steadyLights)}
function floorLightKey(ambient,colour,glow){
 return JSON.stringify([ambient,colour,glow,LPa,LCa,LRa,lightOcclusionOn()?SIGHT.ver:null,
  skyOn()?[SKY.key,SKY.wet,SKY.cover,...skyLight()]:null]);
}
/* a tiled floor may hold more lights than the shader takes: keep those that reach rooms the players can see, nearest the middle of the view first */
function trimLights(){
 const n=LRa.length;if(n<=NL)return;const cx=(VIEWR[0]+VIEWR[2])/2,cy=(VIEWR[1]+VIEWR[3])/2,seen=fogOn()?scene.rooms.filter(revealed).flatMap(shapeOf):null;
 const score=i=>{const x=LPa[i*3],y=LPa[i*3+1],r=LRa[i];return(!seen||seen.some(([a,b,w,h])=>x+r>=a&&x-r<=a+w&&y+r>=b&&y-r<=b+h)?0:1e9)+Math.hypot(x-cx,y-cy)};
 const keep=[...Array(n).keys()].sort((a,b)=>score(a)-score(b)).slice(0,NL).sort((a,b)=>a-b);
 LPa=keep.flatMap(i=>LPa.slice(i*3,i*3+3));LCa=keep.flatMap(i=>LCa.slice(i*3,i*3+3));LRa=keep.map(i=>LRa[i]);steadySlots=keep.map(i=>steadySlots[i]);
}
function beginLit(amb,ambc,occ=false){const u=P1.u;trimLights();while(LRa.length<NL){LPa.push(0,0,0);LCa.push(0,0,0);LRa.push(0)}if(occ)occUpdate(LPa,LRa);gl.useProgram(P1.p);bind(2,occ?OCC.tex:WHITE);gl.uniform1i(u.OC,2);gl.uniform1f(u.occ,occ?1:0);gl.uniform4f(u.ocr,OCC.region[0],OCC.region[1],1/OCC.region[2],1/OCC.region[3]);gl.uniform2f(u.fsz,1/FW,1/FH);gl.uniform1i(u.A,0);gl.uniform1i(u.M,1);gl.uniform1f(u.amb,amb);gl.uniform3f(u.ambc,...ambc);skyBind(u);gl.uniform3fv(u.LP,LPa);gl.uniform3fv(u.LC,LCa);gl.uniform1fv(u.LR,LRa);LPa=[];LCa=[];LRa=[];steadySlots=[]}
