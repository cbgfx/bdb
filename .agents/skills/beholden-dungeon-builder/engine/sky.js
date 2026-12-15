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
   ========================================================================== */
const SKY={tex:null,c:null,key:'',d:1,
 DAY:{to:[-.62,-.47],elev:.92,col:[1.02,.96,.84],sky:[.36,.42,.52]},      // sun from the north-west, matching painted shadows
 NIGHT:{to:[-.55,.62],elev:.7,col:[.2,.28,.5],sky:[.04,.06,.12]}};       // moon from the south-west
const skyOn=()=>!!scene?.cfg.sky&&!((scene.cfg.level??0)<0);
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
 if(!SKY.tex){SKY.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,SKY.tex);for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v)}
 gl.bindTexture(gl.TEXTURE_2D,SKY.tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
}
/* every frame, after the room updates: ease towards day or night */
function skyFrame(dt){if(!skyOn())return;SKY.d=approach(SKY.d,ALL.night?0:1,1.4,dt);skyMask()}
/* called by beginLit with the lit program in use */
function skyBind(u){
 const on=skyOn();gl.uniform1f(u.sky,on?1:0);bind(3,on&&SKY.tex?SKY.tex:WHITE);gl.uniform1i(u.SK,3);if(!on)return;
 const d=SKY.d,k=d*d*(3-2*d);gl.uniform3f(u.SD,...skyDir(SKY.DAY));gl.uniform3f(u.MD,...skyDir(SKY.NIGHT));
 gl.uniform3f(u.SC,...SKY.DAY.col.map(v=>v*k));gl.uniform3f(u.MC,...SKY.NIGHT.col.map(v=>v*(1-k)));gl.uniform3f(u.KC,...SKY.DAY.sky.map((v,i)=>lerp(SKY.NIGHT.sky[i],v,k)));
}
const CORE_SKY={daynight(v){ALL.night=v==='night';save()}};
