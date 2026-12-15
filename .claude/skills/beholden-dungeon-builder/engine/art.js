/* ============================================================================
   ART  (engine/art.js): imported images, embedded by the build script.
   Put files in <dungeon>/assets/. crate.png becomes art(L,'crate',x,y,w,h).
   Optional crate_height.png (grey, same shape) gives real relief; without it,
   relief is estimated from the image's own brightness.
   ========================================================================== */
const ART={};
async function loadArt(src){await Promise.all(Object.entries(src).map(async([k,u])=>{const i=new Image();i.src=u;await i.decode();ART[k]=i}))}
/* draw centred on x,y. o: rot, height (base, 170), relief (0..1), shine, glow, shadow (true|blur), ink (outline width) */
function art(L,name,x,y,w,h,o={}){
 const im=ART[name];if(!im)throw Error('No image called '+name);h=h||w*im.height/im.width;
 const pw=Math.ceil(w*Q),ph=Math.ceil(h*Q),cv=()=>{const c=document.createElement('canvas');c.width=pw;c.height=ph;return c.getContext('2d',{willReadFrequently:true})};
 const m=cv(),hm=ART[name+'_height'],base=o.height??170,rel=o.relief??.35;
 m.drawImage(im,0,0,pw,ph);const d=m.getImageData(0,0,pw,ph),p=d.data;let H2=null;
 if(hm){const q=cv();q.drawImage(hm,0,0,pw,ph);H2=q.getImageData(0,0,pw,ph).data}
 for(let i=0;i<p.length;i+=4){const v=H2?H2[i]:base+((p[i]*.3+p[i+1]*.59+p[i+2]*.11)-128)*rel;p[i]=clamp(v,0,255);p[i+1]=o.shine??30;p[i+2]=o.glow??0}
 m.putImageData(d,0,0);
 at(L,x,y,()=>{
  L.a.save();if(o.shadow!==false){L.a.shadowColor='#000d';L.a.shadowBlur=(o.shadow>1?o.shadow:14)*Q;L.a.shadowOffsetX=2*Q;L.a.shadowOffsetY=6*Q}
  L.a.drawImage(im,-w/2,-h/2,w,h);L.a.restore();L.m.drawImage(m.canvas,-w/2,-h/2,w,h);
 },o.rot||0);
 if(o.ink){const s=cv();for(let i=0;i<12;i++){const a=i/12*TAU;s.drawImage(im,Math.cos(a)*o.ink*Q*.5,Math.sin(a)*o.ink*Q*.5,pw,ph)}s.globalCompositeOperation='source-in';s.fillStyle=INK;s.fillRect(0,0,pw,ph);s.globalCompositeOperation='destination-out';s.drawImage(im,0,0,pw,ph);at(L,x,y,()=>L.a.drawImage(s.canvas,-w/2,-h/2,w,h),o.rot||0)}
}
