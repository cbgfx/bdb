/* ============================================================================
   BDB Environmental Destruction & Physical Materials (engine/env.js)
   Combines ENV_MATERIALS (canonical 37-material registry + 257 asset defaults),
   ENV_ART (build-time destruction artwork with explicit component masks), and
   ENV (state, protection, transactions, unified undo, BDB_SPELLS & DM_ACTIONS).
   ========================================================================== */
const ENV_MATERIALS=(()=>{
 const baseReg=(typeof DATA!=='undefined'&&DATA.materials)||(typeof CANONICAL_MATERIALS!=='undefined'&&CANONICAL_MATERIALS)||null;
 const baseAssign=(typeof DATA!=='undefined'&&DATA.assetMaterials)||(typeof CANONICAL_ASSET_MATERIALS!=='undefined'&&CANONICAL_ASSET_MATERIALS)||null;
 if(!baseReg||!baseAssign)return null;
 const OVR=typeof DATA!=='undefined'&&DATA.materialOverrides||{};
 const REG={...baseReg,materials:{...baseReg.materials}};
 for(const[id,m]of Object.entries(OVR.materials||{})){
  const base=REG.materials[id]||{};
  REG.materials[id]={...base,...m,conductivity:{...base.conductivity,...m.conductivity},damage:{...base.damage,...m.damage}};
  const r=REG.materials[id];
  if(!r.family||r.flammability==null||r.durability==null||!r.breakability||!r.damage?.immune)throw Error('Material override '+id+' is missing family, flammability, durability, breakability or damage.immune');
 }
 const ASSIGNED={...baseAssign.assets,...OVR.assets};
 const LABEL={flammability:REG.scales.flammability.map(s=>s.split(':')[0]),durability:REG.scales.durability,conductivity:REG.scales.conductivity};
 const list=v=>typeof v==='string'?[[v,1]]:v;
 const assetId=id=>typeof canonicalArtworkId==='function'?canonicalArtworkId(id):id;
 const assigned=id=>ASSIGNED[id]??ASSIGNED[assetId(id)];
 function components(spec){
  const raw=spec.materials!==undefined?list(spec.materials):spec.asset!==undefined?assigned(spec.asset):undefined;
  if(raw===undefined)throw Error(`No physical material for ${spec.asset?'asset '+spec.asset:'object'}: give materials or an asset with a default in asset-materials.json`);
  const items=list(raw),even=1/items.length;
  return items.map(([id,share=even,part=null])=>{
   const m=REG.materials[id];if(!m)throw Error('Unknown physical material '+id);
   return{id,share,part,...m};
  });
 }
 function resolve(spec){
  const parts=components(spec),primary=parts.reduce((a,b)=>b.share>a.share?b:a);
  const over=(min,f)=>Math.max(0,...parts.filter(p=>p.share>=min-1e-9).map(f));
  const brief=({id,share,part,family,flammability})=>({id,share,part,family,flammability});
  const p={
   primary:primary.id,family:primary.family,
   components:parts.map(brief),
   flammability:over(.15,c=>c.flammability),
   conductivity:{electric:over(.25,c=>c.conductivity.electric),heat:over(.25,c=>c.conductivity.heat),arcane:over(.1,c=>c.conductivity.arcane||0)},
   durability:primary.durability,breakability:primary.breakability,referenceAC:primary.referenceAC??null,
   magical:parts.some(c=>c.magical),intangible:parts.every(c=>c.intangible),
   burns:parts.filter(c=>c.flammability>=2).map(brief),
   resists:parts.filter(c=>c.flammability<2&&c.share>=.15).map(brief),
   damage:{
    immune:parts.reduce((s,c)=>s.filter(t=>c.damage.immune.includes(t)),parts[0].damage.immune.slice()),
    suggestedResistant:primary.damage.suggestedResistant.slice(),suggestedVulnerable:primary.damage.suggestedVulnerable.slice()
   }
  };
  if(spec.physical)for(const[k,v]of Object.entries(spec.physical))p[k]=v&&typeof v==='object'&&!Array.isArray(v)?{...p[k],...v}:v;
  p.burnShare=p.flammability<2?0:Math.min(1,p.burns.reduce((n,c)=>n+c.share,0)||1);
  p.isPartialBurn=p.burns.length>0&&p.resists.length>0;
  p.burnPart=p.isPartialBurn?p.burns.map(c=>c.part||REG.materials[c.id]?.name?.toLowerCase()||c.id).join('/'):null;
  p.resistPart=p.isPartialBurn?p.resists.map(c=>c.id==='iron'?'iron':c.part||c.id).join('/'):null;
  return p;
 }
 function matches(p,f={}){
  const any=(v,x)=>v==null||(Array.isArray(v)?v:[v]).some(y=>x.includes(y));
  const ids=p.components.map(c=>c.id),fams=p.components.map(c=>c.family);
  if(!any(f.family,fams)||!any(f.material,ids)||!any(f.breakability,[p.breakability]))return false;
  if(f.flammable!=null&&(p.flammability>=2)!==!!f.flammable)return false;
  if(f.magical!=null&&p.magical!==!!f.magical)return false;
  if(f.conductive)for(const[k,min]of Object.entries(typeof f.conductive==='string'?{[f.conductive]:2}:f.conductive))if((p.conductivity[k]||0)<min)return false;
  return true;
 }
 function describe(p){
  const pct=c=>Math.round(c.share*100)+'% '+REG.materials[c.id].name.toLowerCase();
  return `${p.components.map(pct).join(', ')} · ${LABEL.flammability[p.flammability]} · ${LABEL.durability[p.durability]}`+
   (p.referenceAC!=null?` · reference AC ${p.referenceAC}`:'')+(p.magical?' · magical':'');
 }
 const ofAsset=id=>assigned(id)===undefined?null:resolve({asset:id});
 /* every damage state a kind can show, and whether one can be reached. The compiler (scripts/adventure.mjs) asks the same questions */
 const STATES={window:['intact','cracked','broken'],wall:['intact','damaged','breached'],secretDoor:['intact','damaged','breached','discovered'],door:['intact','scorched','charred','wrecked','wreckedBurnt','damaged'],structure:['intact','damaged','collapsed']};
 const states=kind=>STATES[kind]||['intact','scorched','charred','wrecked','wreckedBurnt'];
 /* States that are not stored: the runtime makes them from the picture of the whole object, once, when they are first shown (makeDamaged in scene-art.js) */
 const made=(kind,s)=>s!=='intact'&&(!STATES[kind]||kind==='door');
 function reachable(ob,s){
  if(s==='intact'||s==='discovered')return true;
  if(ob.protection==='indestructible')return false;
  const p=ob.physical;
  if((s==='scorched'||s==='charred'||s==='wreckedBurnt')&&p.flammability===0&&ob.kind!=='vegetation'&&!ob.allowForceBurn)return false;
  if((s==='charred'||s==='wreckedBurnt')&&p.flammability<2&&!ob.allowForceBurn)return false;
  if((s==='wrecked'||s==='damaged'||s==='breached'||s==='collapsed')&&(p.breakability==='none'||p.breakability==='disperses')&&p.flammability<2&&!ob.allowForceBreak)return false;
  return true;
 }
 return{registry:REG,assigned:ASSIGNED,components,resolve,matches,describe,ofAsset,states,reachable,made,LABEL};
})();

const ENV_ART=(()=>{
 const POLISHED_FAMILIES=new Set(['metal','glass','crystal','ice','water']);
 const raw=(ctx,fn)=>{ctx.save();ctx.setTransform(1,0,0,1,0,0);try{return fn(ctx.canvas.width,ctx.canvas.height)}finally{ctx.restore()}};
 function keepBlend(ctx,mode,style,alpha=1){
  raw(ctx,(w,h)=>{
   const keep=document.createElement('canvas');keep.width=w;keep.height=h;keep.getContext('2d').drawImage(ctx.canvas,0,0);
   ctx.globalCompositeOperation=mode;ctx.globalAlpha=alpha;ctx.fillStyle=style;ctx.fillRect(0,0,w,h);
   ctx.globalCompositeOperation='destination-in';ctx.globalAlpha=1;ctx.drawImage(keep,0,0);keep.width=0;
  });
 }
 function atop(L,fn){for(const c of[L.a,L.m])c.globalCompositeOperation='source-atop';try{fn()}finally{for(const c of[L.a,L.m]){c.globalCompositeOperation='source-over';c.globalAlpha=1}}}
 function cut(L,path){for(const c of[L.a,L.m]){c.save();c.globalCompositeOperation='destination-out';c.fillStyle='#000';c.fill(path);c.restore()}}
 const jagPts=(cx,cy,rx,ry,n=11,j=.35)=>Array.from({length:n},(_,i)=>{const t=i/n*TAU+rr(-.18,.18),k=1-j+R()*j*2;return[cx+Math.cos(t)*rx*k,cy+Math.sin(t)*ry*k]});
 const jag=(...a)=>poly(jagPts(...a));
 function drawLayer(L,S,x=0,y=0){const w=S.a.canvas.width/Q,h=S.a.canvas.height/Q;L.a.drawImage(S.a.canvas,x-w/2,y-h/2,w,h);L.m.drawImage(S.m.canvas,x-w/2,y-h/2,w,h)}
 const free=S=>{S.a.canvas.width=0;S.m.canvas.width=0};
 const fromSprite=make=>L=>{const S=make();drawLayer(L,S);free(S)};
 function char(L,amt,w,h,embers=0){
  keepBlend(L.a,'saturation','#808080',Math.min(1,amt*1.15));
  const k=1-.8*amt;keepBlend(L.a,'multiply',`rgb(${255*k|0},${255*k*.92|0},${255*k*.84|0})`);
  keepBlend(L.m,'multiply',`rgb(${255*(1-.1*amt)|0},${255*(1-.85*amt)|0},${255*(1-amt)|0})`);
  atop(L,()=>{
   for(let i=0;i<Math.round(5+16*amt);i++){
    L.a.globalAlpha=rr(.2,.55)*amt;fill(L,smooth(jagPts(rr(-w/2,w/2),rr(-h/2,h/2),rr(5,15)*(.7+amt),rr(4,11)*(.7+amt),7,.3)),'#0b0705');
   }
   L.a.globalAlpha=1;
   for(let i=0;i<Math.round(14*amt);i++){
    const x=rr(-w/2,w/2),y=rr(-h/2,h/2),a=R()*TAU,l=rr(5,14);
    ink(L,line([x,y],[x+Math.cos(a)*l,y+Math.sin(a)*l],[x+Math.cos(a+rr(-1,1))*l*1.6,y+Math.sin(a+rr(-1,1))*l*1.6]),rr(.6,1.2),'#050303c0',mat(120));
   }
   for(let i=0;i<embers;i++){
    const x=rr(-w*.42,w*.42),y=rr(-h*.42,h*.42),a=R()*TAU,l=rr(4,10);
    ink(L,line([x,y],[x+Math.cos(a)*l,y+Math.sin(a)*l],[x+Math.cos(a+.8)*l*1.5,y+Math.sin(a+.8)*l*1.5]),rr(.9,1.6),'#ff7a2c',mat(150,0,255));
   }
  });
 }
 function paintMaskShape(ctx,shape){
  if(!shape)return;
  if(typeof shape==='function'){shape(ctx);return}
  if(shape instanceof Path2D){ctx.fill(shape);return}
  if(Array.isArray(shape)&&shape.length&&Array.isArray(shape[0])){ctx.fill(poly(shape));return}
  if(shape.kind==='circle')ctx.fill(circle(shape.center[0],shape.center[1],shape.radius));
  else if(shape.kind==='box')ctx.fill(box(shape.x,shape.y,shape.w,shape.h,shape.r||0));
  else if(shape.kind==='polygon')ctx.fill(poly(shape.points));
 }
 /* Fireproof component mask: prefers explicit componentMasks (keyed by resisting part or material ID),
    explicit fireproof outlines, or fireproofMask(ctx) callback. Falls back to painted shine ONLY when
    no explicit mask is provided and a resisting component belongs to a polished material family. */
 function keepMask(L,spec){
  const res=spec.physical?.resists||[];
  const explicitMasks=[];
  if(spec.componentMasks){
   for(const c of res){
    const m=spec.componentMasks[c.part]||spec.componentMasks[c.id]||spec.componentMasks[c.family];
    if(m)explicitMasks.push(...(Array.isArray(m)&&!Array.isArray(m[0])&&typeof m[0]!=='number'?m:[m]));
   }
  }
  const hasExplicit=explicitMasks.length>0||!!spec.fireproof||typeof spec.fireproofMask==='function';
  const polishedRes=res.some(c=>POLISHED_FAMILIES.has(c.family));
  if(!hasExplicit&&!(polishedRes&&spec.shineKeeps!==false))return null;
  const c=L.a.canvas,w=c.width,h=c.height,K=document.createElement('canvas');K.width=w;K.height=h;const k=K.getContext('2d');
  if(!hasExplicit&&polishedRes&&spec.shineKeeps!==false){
   const src=L.m.getImageData(0,0,w,h).data,col=L.a.getImageData(0,0,w,h).data,out=k.createImageData(w,h),d=out.data,min=spec.shineKeeps??150;
   for(let i=0;i<src.length;i+=4)if(col[i+3]>8&&src[i+1]>=min)d[i+3]=255;
   k.putImageData(out,0,0);
  }
  if(hasExplicit){
   k.setTransform(L.a.getTransform());k.fillStyle='#000';
   for(const sh of explicitMasks)paintMaskShape(k,sh);
   if(spec.fireproof)for(const pts of spec.fireproof)paintMaskShape(k,pts);
   if(typeof spec.fireproofMask==='function')spec.fireproofMask(k);
  }
  return K;
 }
 function burnLayer(L,spec,fn){
  const K=keepMask(L,spec);
  if(!K){fn(L);return}
  const keep=raw(L.a,(w,h)=>[L.a,L.m].map(c=>{const k=document.createElement('canvas');k.width=w;k.height=h;const x=k.getContext('2d');x.drawImage(c.canvas,0,0);x.globalCompositeOperation='destination-in';x.drawImage(K,0,0);return k}));
  fn(L);
  raw(L.a,()=>[L.a,L.m].forEach((c,i)=>{c.globalCompositeOperation='destination-out';c.drawImage(K,0,0);c.globalCompositeOperation='source-over';c.drawImage(keep[i],0,0);keep[i].width=0}));
  K.width=0;
 }
 function unburnt(L,spec){
  const K=keepMask(L,spec);if(!K)return null;
  raw(L.a,()=>{for(const c of[L.a,L.m]){c.globalCompositeOperation='destination-in';c.drawImage(K,0,0);c.globalCompositeOperation='source-over'}});
  K.width=0;return L;
 }
 function bites(L,w,h,n,size){for(let i=0;i<n;i++){const side=R()*4|0,t=R()-.5,x=side<2?t*w:(side===2?-w/2:w/2),y=side<2?(side?h/2:-h/2):t*h;cut(L,jag(x,y,size*rr(.6,1.2),size*rr(.5,1),8,.45))}}
 function scatter(L,src,{n=8,from,to,size=[8,20],shadow=true,keepCentre=false}){
  const sw=src.a.canvas.width/Q,sh=src.a.canvas.height/Q;from=from||[-sw/2,-sh/2,sw,sh];
  for(let i=0;i<n;i++){
   const s=rr(...size),px=rr(from[0]+s/2,from[0]+from[2]-s/2),py=rr(from[1]+s/2,from[1]+from[3]-s/2);
   const path=poly(jagPts(0,0,s/2,s*rr(.25,.5),R()<.5?3:4,.35));
   const tx=keepCentre?px+rr(-6,6):rr(to[0],to[0]+to[2]),ty=keepCentre?py+rr(-6,6):rr(to[1],to[1]+to[3]),rot=R()*TAU;
   if(shadow)at(L,tx+1.6,ty+2.4,()=>{L.a.save();L.a.globalAlpha=.5;fill(L,path,'#0a060c');L.a.restore()},rot);
   at(L,tx,ty,()=>{for(const[c,cv]of[[L.a,src.a.canvas],[L.m,src.m.canvas]]){c.save();c.clip(path);c.drawImage(cv,-sw/2-px,-sh/2-py,sw,sh);c.restore()}ink(L,path,.8,'#0f0b12a0')},rot);
  }
 }
 function ash(L,rx,ry,embers=4){
  const p=smooth(jagPts(0,0,rx,ry,12,.22));
  L.a.save();L.a.shadowColor='#0008';L.a.shadowBlur=8*Q;fill(L,p,'#2b2826',mat(150,6));L.a.restore();
  clipTo(L,p,()=>{for(let i=0;i<Math.round(rx*ry/40);i++)fill(L,circle(rr(-rx,rx),rr(-ry,ry),rr(1.5,5)),pick(['#4a4542','#5d5853','#1a1716','#3a3532']),mat(rr(145,170)|0,4))});
  for(let i=0;i<embers;i++)fill(L,circle(rr(-rx,rx)*.6,rr(-ry,ry)*.6,rr(1.2,2.4)),'#ff8a3a',mat(160,0,255));
 }
 function scorch(L,r){
  for(let i=0;i<5;i++){
   const x=rr(-r,r)*.25,y=rr(-r,r)*.25,q=r*rr(.55,1),g=L.a.createRadialGradient(x,y,0,x,y,q),gm=L.m.createRadialGradient(x,y,0,x,y,q);
   g.addColorStop(0,'rgba(10,7,6,.62)');g.addColorStop(.6,'rgba(14,10,8,.32)');g.addColorStop(1,'rgba(14,10,8,0)');
   gm.addColorStop(0,'rgba(128,8,0,.55)');gm.addColorStop(1,'rgba(128,8,0,0)');
   const p=smooth(jagPts(x,y,q,q*rr(.75,1),10,.2));L.a.fillStyle=g;L.a.fill(p);L.m.fillStyle=gm;L.m.fill(p);
  }
  for(let i=0;i<7;i++){const a=R()*TAU,l=r*rr(.5,.95);ink(L,line([Math.cos(a)*r*.15,Math.sin(a)*r*.15],[Math.cos(a)*l,Math.sin(a)*l]),rr(1,2.4),'rgba(8,5,4,.35)')}
 }
 function dust(L,rx,ry){const g=L.a.createRadialGradient(0,0,0,0,0,Math.max(rx,ry));g.addColorStop(0,'rgba(170,158,140,.28)');g.addColorStop(1,'rgba(170,158,140,0)');L.a.save();L.a.scale(1,ry/rx);L.a.fillStyle=g;L.a.fill(circle(0,0,rx));L.a.restore()}
 /* a hull that has given way: it parts in three across its length, the pieces turn a little, and planks drift between them */
 function hullWreck(L,src,w,h,burnt){
  const sw=src.a.canvas.width/Q,sh=src.a.canvas.height/Q,cutAt=k=>Array.from({length:9},(_,i)=>[k*w+rr(-w*.022,w*.022),(i/8-.5)*(sh+8)]),cuts=[cutAt(-.17),cutAt(.16)];
  const parts=[[[[-sw/2,-sh/2],...cuts[0],[-sw/2,sh/2]],-w*.022,h*.07,-.05],[[...cuts[0],...cuts[1].slice().reverse()],w*.004,-h*.09,.035],[[...cuts[1],[sw/2,sh/2],[sw/2,-sh/2]],w*.026,h*.05,.06]];
  scatter(L,src,{n:Math.round(w/45),from:[-w*.4,-h*.2,w*.8,h*.4],to:[-w*.48,-h*.6,w*.96,h*1.2],size:[16,38],shadow:false});
  for(const[pts,dx,dy,turn]of parts){const p=poly(pts);at(L,dx,dy,()=>{
   for(const[c,cv]of[[L.a,src.a.canvas],[L.m,src.m.canvas]]){c.save();c.clip(p);c.drawImage(cv,-sw/2,-sh/2,sw,sh);c.restore()}
  },turn)}
  for(const c of cuts)for(let i=0;i<9;i++){const[x,y]=c[R()*9|0];if(Math.abs(y)<h*.3)at(L,x+rr(-14,14),y,()=>{const b=box(-rr(10,24),-3,rr(24,44),rr(5,8),2);fill(L,b,burnt?'#1c1512':'#7a5a3c',mat(170,14));ink(L,b,1.4,'#0f0b12')},rr(-.5,.5))}
 }
 /* a felled tree: the stump, the bare trunk beside it and what is left of the crown */
 function treeWreck(L,src,w,h,burnt){
  const r=Math.min(w,h)*.43,wood=burnt?'#211b19':'#76553a',a=rr(-.7,.7),t=r*.13,sx=-r*.5,sy=r*.12,tip=r*1.05;
  if(burnt)scorch(L,r*.95);
  else scatter(L,src,{n:Math.round(14+r/4),from:[-w*.4,-h*.4,w*.8,h*.8],to:[-w*.46,-h*.46,w*.92,h*.92],size:[r*.16,r*.34],shadow:false});
  const limb=(pts,wide)=>{const n=pts.length-1,side=k=>pts.map(([x,y],i)=>{const[x0,y0]=pts[Math.max(0,i-1)],[x1,y1]=pts[Math.min(n,i+1)],d=Math.hypot(x1-x0,y1-y0)||1,q=wide*(1-.8*i/n)*k;return[x-(y1-y0)/d*q,y+(x1-x0)/d*q]});
   const p=poly([...side(1),...side(-1).reverse()]);L.a.save();L.a.shadowColor='#000a';L.a.shadowBlur=5*Q;L.a.shadowOffsetX=L.a.shadowOffsetY=3*Q;fill(L,p,wood,mat(170,14));L.a.restore();ink(L,p,1.6,'#0f0b12')};
  at(L,sx,sy,()=>{
   for(const[k,b]of[[.4,-.85],[.55,.8],[.72,-.6],[.86,.55]]){const x=r*.3+tip*k,l=r*rr(.38,.55)*(1.25-k*.5);limb([[x,0],[x+Math.cos(b)*l*.55,Math.sin(b)*l*.5],[x+Math.cos(b*.8)*l,Math.sin(b)*l]],t*.42)}
   limb([[r*.3,0],[r*.3+tip*.35,r*.03],[r*.3+tip*.7,-r*.03],[r*.3+tip,r*.02]],t);
   for(let i=0;i<4;i++)ink(L,line([r*.36+i*r*.16,rr(-t,t)*.4],[r*.5+i*r*.16,rr(-t,t)*.4]),1,'#0f0b1290');
  },a);
  const s=smooth(jagPts(sx,sy,r*.2,r*.19,11,.18));L.a.save();L.a.shadowColor='#000a';L.a.shadowBlur=6*Q;fill(L,s,wood,mat(170,14));L.a.restore();ink(L,s,2.2,'#0f0b12');
  const cutFace=circle(sx,sy,r*.135);fill(L,cutFace,burnt?'#3a302b':'#c79a63',mat(165,8));for(const k of[.135,.085,.04])ink(L,circle(sx,sy,r*k),1,burnt?'#0f0b12':'#5a3b22');
  if(burnt)for(let i=0;i<9;i++)fill(L,circle(sx+Math.cos(a)*r*rr(0,1.2)+rr(-5,5),sy+Math.sin(a)*r*rr(0,1.2)+rr(-5,5),rr(1.2,2.4)),'#ff8a3a',mat(160,0,255));
 }
 const N=(id,s)=>`env:${id}:${s}`;
 const seedOf=id=>(hashText('env:'+id)>>>0)%100000;
 const artSeed=spec=>seedOf(spec.artKey||(spec.asset?`${spec.kind}:${spec.asset}:${(spec.size||[]).join('x')}:${spec.w||''}:${spec.len||''}`:spec.id));
 function burnable(spec){
  const {id,paint}=spec,[w,h]=spec.size,s0=artSeed(spec),bw=w+24,bh=h+24,tree=spec.asset==='tree',wide=tree?12:spec.breaks==='hull'?70:Math.max(w,h)*.45+40;
  const intactL=()=>spriteLayer(bw,bh,L=>paint(L),s0);
  const charredL=()=>spriteLayer(bw,bh,L=>{paint(L);reseed(s0+3);burnLayer(L,spec,L=>{char(L,.9,w,h,7);bites(L,w,h,spec.kind==='vegetation'?7:5,Math.min(w,h)*.14)})},s0);
  const standsInAsh=(spec.physical?.resists||[]).reduce((n,c)=>n+c.share,0)>=.5;
  return{
   [N(id,'intact')]:intactL,
   [N(id,'scorched')]:()=>spriteLayer(bw,bh,L=>{paint(L);reseed(s0+2);burnLayer(L,spec,L=>char(L,.4,w,h,2))},s0),
   [N(id,'charred')]:charredL,
   [N(id,'wrecked')]:()=>spriteLayer(w+wide*2,h+wide*2,L=>{
    const src=intactL();reseed(s0+4);if(tree){treeWreck(L,src,w,h,false);free(src);return}
    if(spec.breaks==='hull'){hullWreck(L,src,w,h,false);free(src);return}
    dust(L,w*.7+20,h*.7+20);
    if(spec.kind==='vegetation'){scatter(L,src,{n:10,from:[-w/2,-h/2,w,h],to:[-w*.6,-h*.6,w*1.2,h*1.2],size:[10,22]})}
    else{
     const k=Math.min(2.2,Math.max(.7,Math.min(w,h)/48));
     scatter(L,src,{n:Math.round(10+w*h/900),from:[-w/2,-h/2,w,h],to:[-w*.7,-h*.7,w*1.4,h*1.4],size:[12,Math.min(30,Math.max(16,Math.min(w,h)*.4))]});
     place(L,'brokenFurniture',-w*.1,h*.05,{scale:k,rot:rr(-.6,.6)});
     scatter(L,src,{n:6,from:[-w/2,-h/2,w,h],to:[-w*.55,-h*.55,w*1.1,h*1.1],size:[8,16]});
    }
    free(src);
   },s0),
   [N(id,'wreckedBurnt')]:()=>spriteLayer(w+wide*2,h+wide*2,L=>{
    const src=charredL();reseed(s0+5);if(tree){treeWreck(L,src,w,h,true);free(src);return}
    if(spec.breaks==='hull'){hullWreck(L,src,w,h,true);free(src);return}
    ash(L,w*.55+10,h*.55+10,9);
    if(standsInAsh){const keep=unburnt(intactL(),spec);if(keep){drawLayer(L,keep);free(keep);free(src);return}}
    scatter(L,src,{n:Math.round(7+w*h/1400),from:[-w/2,-h/2,w,h],to:[-w*.55,-h*.55,w*1.1,h*1.1],size:[10,Math.min(26,Math.max(14,Math.min(w,h)*.35))]});
    free(src);
   },s0)
  };
 }
 function door(spec){
  const {id,paint}=spec,[w,h]=spec.size,s0=artSeed(spec),bw=w+24,bh=h+24,side=spec.debrisSide||1,stub=spec.stub||14;
  const out=burnable({...spec,kind:'door'});
  const intactL=()=>spriteLayer(bw,bh,L=>paint(L),s0);
  const charredL=()=>spriteLayer(bw,bh,L=>{paint(L);reseed(s0+3);burnLayer(L,spec,L=>char(L,.9,w,h,7))},s0);
  out[N(id,'charred')]=charredL;
  out[N(id,'damaged')]=()=>spriteLayer(bw,bh,L=>{
   paint(L);reseed(s0+6);
   cut(L,jag(rr(-4,10),rr(-h*.2,h*.2),w*.13,h*.32,9,.5));
   atop(L,()=>{for(let i=0;i<9;i++)crack(L,rr(-w*.35,w*.4),rr(-h*.3,h*.3),rr(8,20),R()<.5?0:Math.PI,1.1)});
  },s0);
  const wreck=(make,burnt)=>()=>spriteLayer(bw,bh+150,L=>{
   const src=make();reseed(s0+(burnt?8:7));
   at(L,0,side*52,()=>{burnt?ash(L,w*.45,24,6):dust(L,w*.7,34)});
   drawLayer(L,src);
   const edge=[];for(let y=-h/2-2;y<=h/2+2;y+=4)edge.push([-w/2+stub+rr(-3,7),y]);
   cut(L,poly([...edge,[w,h],[w,-h]]));
   atop(L,()=>ink(L,line(...edge),1.6,burnt?'#0a0605':'#5a3a22'));
   scatter(L,src,{n:burnt?9:13,from:[-w/2+stub,-h/2,w-stub,h],to:[-w*.55,side>0?18:-88,w*1.1,70],size:[10,22]});
   free(src);
  },s0);
  out[N(id,'wrecked')]=wreck(intactL,false);
  out[N(id,'wreckedBurnt')]=wreck(charredL,true);
  return out;
 }
 function windowGlassSet(spec){
  const {id}=spec,gw=spec.w||56,s0=artSeed(spec),make=()=>windowGlass(gw),paint=fromSprite(make);
  return{
   [N(id,'intact')]:()=>spriteLayer(gw+8,28,L=>paint(L),s0),
   [N(id,'cracked')]:()=>spriteLayer(gw+8,28,L=>{
    paint(L);reseed(s0+1);const ix=rr(-gw*.2,gw*.2),iy=rr(-2,2);
    atop(L,()=>{for(let i=0;i<9;i++){const a=i/9*TAU+rr(-.2,.2),l=rr(gw*.2,gw*.55);ink(L,line([ix,iy],[ix+Math.cos(a)*l*.5,iy+Math.sin(a)*l*.2+rr(-1,1)],[ix+Math.cos(a)*l,iy+Math.sin(a)*l*.3]),.9,'#fff4e0d0',mat(200,255,120))}
     ink(L,circle(ix,iy,3),1,'#fff4e0',mat(200,255,150))});
   },s0),
   [N(id,'broken')]:()=>spriteLayer(gw+8,28+150,L=>{
    const src=spriteLayer(gw+8,28,L2=>paint(L2),s0);reseed(s0+2);
    drawLayer(L,src);
    const inner=[];for(let i=0;i<=10;i++)inner.push([-gw/2+4+(gw-8)*i/10,-7+rr(0,5)]);for(let i=10;i>=0;i--)inner.push([-gw/2+4+(gw-8)*i/10,7-rr(0,5)]);
    cut(L,poly(inner));
    for(const side of[-1,1])scatter(L,src,{n:9,from:[-gw/2+3,-7,gw-6,14],to:[-gw*.55,side>0?16:-70,gw*1.1,54],size:[4,10],shadow:false});
    free(src);
   },s0)
  };
 }
 function wallSection(spec){
  const {id,len}=spec,s0=artSeed(spec),tone=spec.tone,gap=spec.breach||Math.min(110,len*.55),bh=42+170;
  const paint=L=>{
   fill(L,box(-len/2,-21,len,42),INK,mat(150));
   at(L,-len/2,21,()=>wallSlab(L,len,{tone}));
  };
  const intactL=()=>spriteLayer(len+8,bh,L=>paint(L),s0);
  const out={
   [N(id,'intact')]:intactL,
   [N(id,'damaged')]:()=>spriteLayer(len+8,bh,L=>{
    const src=intactL();reseed(s0+1);paint(L);
    for(let i=0;i<5;i++){const x=rr(-len*.42,len*.42),side=R()<.5?-1:1;cut(L,jag(x,side*21,rr(6,13),rr(5,10),8,.4))}
    atop(L,()=>{for(let i=0;i<6;i++)crack(L,rr(-len*.4,len*.4),rr(-16,16),rr(16,40),R()*TAU,1.6)});
    for(const side of[-1,1])scatter(L,src,{n:5,from:[-len/2,-21,len,42],to:[-len*.4,side>0?26:-52,len*.8,26],size:[8,15]});
    free(src);
   },s0),
   [N(id,'breached')]:()=>spriteLayer(len+8,bh,L=>{
    const src=intactL();reseed(s0+2);
    for(const side of[-1,1])at(L,0,side*58,()=>dust(L,gap*.9,40));
    paint(L);
    const left=[],right=[];for(let y=-26;y<=26;y+=5){left.push([-gap/2+rr(-10,8),y]);right.push([gap/2+rr(-8,10),y])}
    cut(L,poly([...left,...right.reverse()]));
    atop(L,()=>{ink(L,line(...left),2.2,'#1a1418');ink(L,line(...right),2.2,'#1a1418')});
    for(const side of[-1,1]){
     place(L,'rubble',rr(-gap*.25,gap*.25),side*52,{n:10,rot:R()*TAU,scale:1.25});
     scatter(L,src,{n:12,from:[-gap/2,-21,gap,42],to:[-gap*.75,side>0?24:-84,gap*1.5,60],size:[10,22]});
    }
    free(src);
   },s0)
  };
  if(spec.kind==='secretDoor'){
   out[N(id,'discovered')]=()=>spriteLayer(len+8,bh,L=>{
    paint(L);
    atop(L,()=>{
     ink(L,line([-len/2+2,-20],[-len/2+2,20]),2.4,'#09060cd8',mat(85));
     ink(L,line([len/2-2,-20],[len/2-2,20]),2.4,'#09060cd8',mat(85));
     ink(L,line([-len/2+3,18],[len/2-3,18]),1.5,'#e2c68a88',mat(170,120));
     ink(L,line([-len/2+3,-18],[len/2-3,-18]),1.3,'#e2c68a55',mat(165,100));
     fill(L,circle(-len/2+8,0,3.2),'#d8bd8699',mat(185,140));
    });
   },s0);
  }
  return out;
 }
 /* structures: floor sections and bridge decks open into a hole (void below, or the map beneath: below:'reveal');
    pillars, arches and statues fall towards fallDir and leave a stump in their rubble. No physics: the DM chooses. */
 function structureSet(spec){
  const {id,paint}=spec,[w,h]=spec.size,s0=artSeed(spec),variant=spec.variant||'pillar',pit=variant==='floor'||variant==='bridge';
  const bw=w+24,bh=h+24,intactL=()=>spriteLayer(bw,bh,L=>paint(L),s0);
  const out={[N(id,'intact')]:intactL};
  out[N(id,'damaged')]=()=>spriteLayer(bw,bh,L=>{
   const src=intactL();reseed(s0+1);paint(L);
   for(let i=0;i<4;i++){const a=R()*TAU;cut(L,jag(Math.cos(a)*w*.42,Math.sin(a)*h*.42,rr(5,11),rr(4,9),8,.4))}
   atop(L,()=>{for(let i=0;i<7;i++)crack(L,rr(-w*.35,w*.35),rr(-h*.35,h*.35),rr(14,Math.max(18,Math.min(w,h)*.5)),R()*TAU,1.5)});
   scatter(L,src,{n:5,from:[-w/2,-h/2,w,h],to:[-w*.55,-h*.55,w*1.1,h*1.1],size:[6,13]});
   free(src);
  },s0);
  if(pit){
   const hole=spec.hole??.72,below=spec.below||(variant==='bridge'?'reveal':'void');
   out[N(id,'collapsed')]=()=>spriteLayer(bw,bh,L=>{
    const src=intactL();reseed(s0+2);paint(L);
    const edge=jagPts(rr(-w*.04,w*.04),rr(-h*.04,h*.04),w*hole/2,h*hole/2,variant==='bridge'?9:14,variant==='bridge'?.42:.28),path=poly(edge);
    cut(L,path);
    if(below==='void'){
     const g=L.a.createRadialGradient(0,0,0,0,0,Math.max(w,h)*hole/2);g.addColorStop(0,'#030204');g.addColorStop(.75,'#0b080a');g.addColorStop(1,'#221a1c');
     L.a.fillStyle=g;L.a.fill(path);L.m.fillStyle='rgb(12,0,0)';L.m.fill(path);
     clipTo(L,path,()=>{L.a.save();L.a.globalAlpha=.45;scatter(L,src,{n:7,from:[-w/2,-h/2,w,h],to:[-w*hole*.4,-h*hole*.4,w*hole*.8,h*hole*.8],size:[8,16],shadow:false});L.a.restore()});
    }
    ink(L,path,2.2,'#120c0e',mat(150));
    scatter(L,src,{n:6,from:[-w/2,-h/2,w,h],to:[-w*.55,-h*.55,w*1.1,h*1.1],size:[6,14]});
    free(src);
   },s0);
  }else{
   const a=spec.fallDir??((s0%628)/100),reach=Math.max(w,h)*1.6,cw=bw+reach*2,ch=bh+reach*2;
   out[N(id,'collapsed')]=()=>spriteLayer(cw,ch,L=>{
    const src=intactL();reseed(s0+3);const dx=Math.cos(a),dy=Math.sin(a),r=Math.min(w,h)*.5;
    at(L,dx*reach*.45,dy*reach*.45,()=>dust(L,reach*.7,Math.min(w,h)*.7));
    clipTo(L,circle(0,0,r*.62),()=>drawLayer(L,src));
    ink(L,poly(jagPts(0,0,r*.62,r*.62,11,.2)),1.8,'#1a1418',mat(140));
    for(let i=0;i<4;i++){const d=r*.9+i*(reach-r)/4;scatter(L,src,{n:2,from:[-w*.3,-h*.3,w*.6,h*.6],to:[dx*d-14,dy*d-14,28,28],size:[Math.min(26,r*.8),Math.min(38,r*1.2)]})}
    place(L,'rubble',dx*reach*.55,dy*reach*.55,{n:9,rot:a,scale:Math.max(.8,Math.min(1.6,r/30))});
    scatter(L,src,{n:10,from:[-w/2,-h/2,w,h],to:[dx*reach*.5-reach*.4,dy*reach*.5-reach*.4,reach*.8,reach*.8],size:[6,14]});
    free(src);
   },s0);
  }
  return out;
 }
 function decals(kinds){
  const want=kinds?new Set(kinds):null,out={};
  if(!want||want.has('scorch'))for(let v=0;v<4;v++)out[`env:decal:scorch:${v}`]=()=>spriteLayer(150,150,L=>scorch(L,66),900+v);
  if(!want||want.has('ash'))for(let v=0;v<2;v++)out[`env:decal:ash:${v}`]=()=>spriteLayer(90,70,L=>ash(L,36,24,5),910+v);
  if(!want||want.has('shards'))for(let v=0;v<2;v++)out[`env:decal:shards:${v}`]=()=>spriteLayer(110,80,L=>{const g=spriteLayer(64,28,L2=>fromSprite(()=>windowGlass(56))(L2),920);scatter(L,g,{n:14,from:[-28,-7,56,14],to:[-46,-30,92,60],size:[4,10],shadow:false});free(g)},925+v);
  if(!want||want.has('splinters'))for(let v=0;v<2;v++)out[`env:decal:splinters:${v}`]=()=>spriteLayer(90,90,L=>place(L,'brokenFurniture',0,0,{rot:v*1.7}),930+v);
  if(!want||want.has('rubble'))for(let v=0;v<2;v++)out[`env:decal:rubble:${v}`]=()=>spriteLayer(120,110,L=>place(L,'rubble',0,0,{n:10,rot:v*2.1,scale:1.1}),940+v);
  return out;
 }
 const DECALS={scorch:4,ash:2,shards:2,splinters:2,rubble:2};
 function sprites(spec){
  if(spec.kind==='window')return windowGlassSet(spec);
  if(spec.kind==='wall'||spec.kind==='secretDoor')return wallSection(spec);
  if(spec.kind==='door')return door(spec);
  if(spec.kind==='structure')return structureSet(spec);
  return burnable(spec);
 }
 /* a damaged state painted over the finished picture {a,m} of the whole object instead of over its painter */
 function fromWhole(ob,state,{a,m}){
  const w=a.width/Q,h=a.height/Q,paint=L=>{L.a.drawImage(a,-w/2,-h/2,w,h);if(m)L.m.drawImage(m,-w/2,-h/2,w,h)};
  return sprites({...ob,paint})[N(ob.id,state)]();
 }
 return{sprites,fromWhole,decals,DECALS,fromSprite,char,cut,scatter,ash,scorch,name:N};
})();

const ENV=(()=>{
 const SETS=[],OBJ=new Map(),LISTEN=new Map();
 const LAZY=typeof prepareSprites==='function';
 const BURN_KINDS=['furniture','shelf','vegetation','door'],OPENINGS=['door','wall','secretDoor'];
 const ACTIONS={
  furniture:['ignite','burn','extinguish','scorch','break','destroy','restore'],
  shelf:['ignite','burn','extinguish','scorch','break','destroy','restore'],
  vegetation:['ignite','burn','extinguish','scorch','destroy','restore'],
  door:['ignite','burn','extinguish','scorch','damage','break','destroy','restore'],
  window:['crack','break','destroy','restore'],
  wall:['damage','breach','destroy','restore'],
  secretDoor:['discover','conceal','open','close','damage','breach','destroy','restore'],
  structure:['damage','collapse','restore']
 };
 const STATE_LABEL={intact:'Intact',scorched:'Scorched',charred:'Charred',wrecked:'Destroyed',damaged:'Damaged',cracked:'Cracked',broken:'Broken',breached:'Breached',collapsed:'Collapsed'};
 const ACTION_LABEL={discover:'Discover',conceal:'Mark undiscovered',open:'Open',close:'Close',ignite:'Ignite',burn:'Let it burn',extinguish:'Extinguish',scorch:'Scorch',crack:'Crack',damage:'Damage',break:'Break',breach:'Breach',destroy:'Destroy',collapse:'Collapse',restore:'Restore'};
 const PROTECTION={
  indestructible:{label:'Indestructible',reason:'indestructible'},
  warded:{label:'Warded',reason:'magically warded: needs your override'},
  puzzle:{label:'Puzzle',reason:'puzzle-critical: needs your authorization'}
 };
 const HARMLESS=['extinguish','restore','discover','conceal','open','close'];
 const FIRE=[1,.56,.24];
 const cap=s=>s?s[0].toUpperCase()+s.slice(1):'';
 function actionLabel(ob,action){
  if(ob?.physical?.isPartialBurn&&ob.physical.burnPart){
   const bp=ob.physical.burnPart;
   if(action==='ignite')return `Ignite ${bp}`;
   if(action==='burn')return `Let ${bp} burn`;
   if(action==='extinguish')return `Extinguish ${bp}`;
   if(action==='scorch')return `Scorch ${bp}`;
  }
  return ACTION_LABEL[action];
 }
 function next(o,kind,action){
  const n={s:o.s,f:o.f,b:o.b,o:o.o||0,disc:o.disc||0},s=o.s,burnKind=BURN_KINDS.includes(kind);
  switch(action){
   case'discover':if(kind!=='secretDoor'||o.disc||s==='breached')return null;n.disc=1;return n;
   case'conceal':if(kind!=='secretDoor'||!o.disc||o.o||s!=='intact')return null;n.disc=0;return n;
   case'open':if(kind!=='secretDoor'||!o.disc||o.o||s==='breached')return null;n.o=1;return n;
   case'close':if(kind!=='secretDoor'||!o.o||s==='breached')return null;n.o=0;return n;
   case'ignite':if(!burnKind||o.f)return null;n.f=1;if(s==='intact'||s==='damaged')n.s='scorched';return n;
   case'burn':if(!o.f)return null;if(s==='intact'||s==='damaged')n.s='scorched';else if(s==='scorched')n.s='charred';else if(s==='charred'){n.s='wrecked';n.b=1}else return null;return n;
   case'extinguish':if(!o.f)return null;n.f=0;return n;
   case'scorch':if(!burnKind||s!=='intact')return null;n.s='scorched';return n;
   case'crack':if(kind!=='window'||s!=='intact')return null;n.s='cracked';return n;
   case'damage':if(!['door','wall','secretDoor','structure'].includes(kind)||s!=='intact')return null;n.s='damaged';return n;
   case'collapse':if(kind!=='structure'||s==='collapsed')return null;n.s='collapsed';return n;
   case'breach':if(!['wall','secretDoor'].includes(kind)||s==='breached')return null;n.s='breached';if(kind==='secretDoor'){n.disc=1;n.o=0}return n;
   case'break':case'destroy':
    if(kind==='window'){if(s==='broken')return null;n.s='broken';return n}
    if(kind==='wall'||kind==='secretDoor'){if(action==='break'||s==='breached')return null;n.s='breached';if(kind==='secretDoor'){n.disc=1;n.o=0}return n}
    if(s==='wrecked')return null;n.s='wrecked';n.b=s==='charred'||o.f?1:0;return n;
   case'restore':if(s==='intact'&&!o.f&&!o.o&&!o.disc)return null;return{s:'intact',f:0,b:0,o:0,disc:0};
  }
  return null;
 }
 function materialBlocks(ob,action){
  if(['discover','conceal','open','close'].includes(action))return null;
  const p=ob.physical,F=ENV_MATERIALS.LABEL.flammability;
  if(p.intangible&&action!=='restore')return 'it has no physical substance';
  if(action==='ignite'&&p.flammability<2)return `${F[p.flammability]}: it does not sustain flame`;
  if(action==='scorch'&&p.flammability<1&&ob.kind!=='vegetation')return 'inert: it does not scorch';
  if((action==='break'||action==='destroy'||action==='breach'||action==='collapse')&&(p.breakability==='none'||p.breakability==='disperses'))return ENV_MATERIALS.registry.breakability[p.breakability];
  if(action==='crack'&&p.breakability!=='shatters')return 'it does not crack like glass';
  return null;
 }
 function protectionBlocks(ob,action,opts){
  const p=ob.protection;if(!p||HARMLESS.includes(action))return null;
  if(p==='indestructible')return PROTECTION.indestructible.reason;
  if(p==='warded'&&!opts.force)return PROTECTION.warded.reason;
  if(p==='puzzle'&&!(opts.authorize===true||Array.isArray(opts.authorize)&&opts.authorize.includes(ob.id)))return PROTECTION.puzzle.reason;
  return null;
 }
 function eligible(ob,action,o=ob.state(),opts={}){
  if(!ACTIONS[ob.kind].includes(action))return{ok:false,reason:`a ${ob.kind} cannot be told to ${action}`};
  const n=next(o,ob.kind,action);if(!n)return{ok:false,reason:`not possible while ${label(o,ob).toLowerCase()}`};
  const guard=protectionBlocks(ob,action,opts);if(guard)return{ok:false,reason:guard,protection:ob.protection};
  const block=opts.force?null:materialBlocks(ob,action);if(block)return{ok:false,reason:block};
  return{ok:true,next:n};
 }
 function label(o,ob){
  if(ob?.kind==='secretDoor'&&o.s==='intact'){
   if(!o.disc)return 'Undiscovered';
   return o.o?'Open':'Discovered · closed';
  }
  if(ob?.physical?.isPartialBurn&&(o.f||o.b||o.s==='scorched'||o.s==='charred')){
   const bp=cap(ob.physical.burnPart||'wood'),rp=ob.physical.resistPart||'metal';
   if(o.s==='scorched')return o.f?`${bp} scorched, burning`:`${bp} scorched`;
   if(o.s==='charred')return o.f?`${bp} charred, burning`:`${bp} charred`;
   if(o.s==='wrecked'&&o.b)return o.f?`${bp} burnt, embers (${rp} intact)`:`${bp} burnt (${rp} intact)`;
   if(o.f)return `${bp} burning`;
  }
  return STATE_LABEL[o.s]+(o.f?', burning':'');
 }
 const rot=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
 const toWorld=(ob,pts,pose=ob.pose())=>pts.map(([x,y])=>{const[u,v]=rot(x,y,pose.rot);return[pose.x+u,pose.y+v]});
 function segOf(ob,[[ax,ay],[bx,by]],pose){const[a,b]=toWorld(ob,[[ax,ay],[bx,by]],pose);return[a[0],a[1],b[0],b[1]]}
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 function segsCross(a,b,s){const c=[s[0],s[1]],d=[s[2],s[3]];return cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0}
 function segDist(p,s){const[x0,y0,x1,y1]=s,dx=x1-x0,dy=y1-y0,l=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((p[0]-x0)*dx+(p[1]-y0)*dy)/l));return Math.hypot(p[0]-x0-dx*t,p[1]-y0-dy*t)}
 function reaches(ob,area){
  const c=ob.centre();
  if(area.kind==='polygon'){
   const P=area.points,w=Math.sign(cross(P[0],P[1],P[2]));
   if(P.every((a,i)=>cross(a,P[(i+1)%P.length],c)*w>=0))return true;
   return P.some((a,i)=>{const b=P[(i+1)%P.length];return segDist(c,[a[0],a[1],b[0],b[1]])<=ob.radius});
  }
  const[x,y,r]=area.kind==='circle'?[...area.center,area.radius]:[area.x,area.y,area.r];
  return Math.hypot(c[0]-x,c[1]-y)<=r+ob.radius;
 }
 const areaCentre=a=>a.kind==='circle'?a.center:a.kind==='polygon'?a.points.reduce((s,p)=>[s[0]+p[0]/a.points.length,s[1]+p[1]/a.points.length],[0,0]):[a.x,a.y];
 function on(type,fn){if(!LISTEN.has(type))LISTEN.set(type,new Set());LISTEN.get(type).add(fn);return()=>LISTEN.get(type).delete(fn)}
 function emit(type,e){for(const fn of LISTEN.get(type)||[])try{fn(e)}catch(err){console.error(err)}}
 const floorOf=host=>SCENES.find(s=>s.rooms.some(r=>r.id===host))?.id??null;
 const activeFloor=()=>typeof scene!=='undefined'&&scene?scene.id:null;
 function roomsAcross(ob){
  if(!OPENINGS.includes(ob.kind))return[];
  const[a,b]=ob.line,l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=[-(b[1]-a[1])/l,(b[0]-a[0])/l],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const rooms=SCENES.find(s=>s.id===floorOf(ob.host))?.rooms||[];
  return[1,-1].map(k=>rooms.find(r=>inRects(shapeOf(r),m[0]+n[0]*k*34,m[1]+n[1]*k*34))||null);
 }
 const passable=(ob,o=ob.state())=>ob.kind==='door'?o.s==='wrecked':ob.kind==='wall'?o.s==='breached':ob.kind==='secretDoor'?(o.s==='breached'||!!o.o):false;
 /* Determine which damage states are reachable so unreachable sprites are not compiled into the page. */
 const keepSpriteState=(ob,spriteKey)=>ENV_MATERIALS.reachable(ob,spriteKey.split(':').pop());
 const LAYER_OF={door:'interactive',secretDoor:'interactive',wall:'architecture',window:'architecture',furniture:'furniture',shelf:'furniture',vegetation:'terrain',structure:'architecture'};
 function actualRoomOf(ob,x,y){
  if(ob.room)return ob.room;
  const fl=SCENES.find(s=>s.rooms.some(r=>r.id===ob.host));
  const hit=fl?.rooms.find(r=>inRects(shapeOf(r),x,y));
  return hit?hit.id:ob.host;
 }
 function set(cfg){
  const host=cfg.host,objects=[];
  const fresh=()=>({s:'intact',f:0,b:0,o:0,disc:0});
  const blank=()=>({o:Object.fromEntries(objects.map(ob=>[ob.id,fresh()])),d:[],h:[],n:0});
  const st=()=>{const s=roomState(host);if(!s.env)s.env=blank();for(const ob of objects)s.env.o[ob.id]??=fresh();return s.env};
  const A=()=>{let a;inRoom(host,()=>{a=anim});a.env??={door:{},smoke:{},shown:{}};return a.env};
  for(const spec of cfg.objects){
   if(!/^[\w-]+$/.test(spec.id))throw Error('Destructible ids use letters, digits, _ and -: '+spec.id);
   if(OBJ.has(spec.id))throw Error('Duplicate destructible '+spec.id);
   if(!ACTIONS[spec.kind])throw Error('Unknown destructible kind '+spec.kind);
   if(spec.protection&&!PROTECTION[spec.protection])throw Error('Unknown protection '+spec.protection+' on '+spec.id);
   if(OPENINGS.includes(spec.kind)&&!spec.line)throw Error(spec.id+': doors and wall sections need their opening line');
   const ob={...spec,set:null,host,physical:ENV_MATERIALS.resolve(spec),compiledStates:new Set(),
    state:()=>st().o[spec.id],
    pose(){
     if(spec.kind==='door'){
      const open=this.state().s==='wrecked'?0:(A().door[spec.id]??this.state().o),a=(spec.rot||0)+(spec.swing||1)*open*1.45;
      return{x:spec.hinge[0]+Math.cos(a)*spec.arm,y:spec.hinge[1]+Math.sin(a)*spec.arm,rot:a};
     }
     if(spec.kind==='secretDoor'){
      const open=this.state().s==='breached'?0:(A().door[spec.id]??this.state().o);
      if(!open)return{x:spec.x,y:spec.y,rot:spec.rot||0};
      const baseRot=spec.rot||0;
      if(spec.mechanism==='swing'){
       const arm=spec.arm??(spec.len/2);
       const hx=spec.hinge?spec.hinge[0]:spec.x-Math.cos(baseRot)*arm,hy=spec.hinge?spec.hinge[1]:spec.y-Math.sin(baseRot)*arm;
       const a=baseRot+(spec.swing||1)*open*1.45;
       return{x:hx+Math.cos(a)*arm,y:hy+Math.sin(a)*arm,rot:a};
      }
      const dir=spec.slideDir??-1,dist=spec.slideDist??spec.len*.92;
      return{x:spec.x+Math.cos(baseRot)*dir*open*dist,y:spec.y+Math.sin(baseRot)*dir*open*dist,rot:baseRot};
     }
     const s=spec.sway,t=typeof now==='number'?now:0,by=a=>a?a[0]*Math.sin(t*a[1]+(s.at||0)):0;   // afloat: {x:[units,speed],y,rot,at}
     return s?{x:spec.x+by(s.x),y:spec.y+by(s.y),rot:(spec.rot||0)+by(s.rot)}:{x:spec.x,y:spec.y,rot:spec.rot||0};
    },
    centre(){return OPENINGS.includes(spec.kind)?[(spec.line[0][0]+spec.line[1][0])/2,(spec.line[0][1]+spec.line[1][1])/2]:[spec.x,spec.y]},
    radius:(spec.kind==='wall'||spec.kind==='secretDoor')?spec.len/2:Math.hypot(...(spec.size||[spec.w||56,20]))/2
   };
   objects.push(ob);OBJ.set(ob.id,ob);
  }
  const S={host,objects,spreadRadius:cfg.spreadRadius??240,st,initial:blank,linked:cfg.linked||[],A};
  for(const ob of objects)ob.set=S;
  SETS.push(S);
  const needDecals=cfg.decals||(objects.some(ob=>ob.physical.flammability>=2)?['scorch']:[]);
  const all={...ENV_ART.decals(needDecals)};
  for(const ob of objects){
   for(const[k,f]of Object.entries(ENV_ART.sprites(ob))){
    if(keepSpriteState(ob,k)){all[k]=f;ob.compiledStates.add(k)}
   }
  }
  const eager=Object.fromEntries(Object.entries(all).filter(([k])=>!LAZY||/^env:[^:]+:intact$/.test(k)));
  const lazy=LAZY?Object.fromEntries(Object.entries(all).filter(([k])=>!eager[k])):{};
  S.sprites=()=>eager;
  S.lazySprites=()=>lazy;
  S.spriteFor=spriteFor;
  function shown(ob){const want=spriteFor(ob),a=A(),was=a.shown[ob.id];if(!LAZY||!lazy[want]||was===want)return{sprite:want};return{sprite:want,fallback:was}}
  function settle(names){if(LAZY)prepareSprites(host,names.filter(n=>lazy[n])).then(()=>{const a=A();for(const ob of objects)a.shown[ob.id]=spriteFor(ob);requestFrame()})}
  S.settle=settle;
  function occluders(ob){
   const o=ob.state();
   if(!ob.occlude||o.s==='wrecked')return[];
   const pose=ob.pose();return ob.occlude.map(s=>segOf(ob,s,pose));
  }
  const glowOf=ob=>{const o=ob.state();if(ob.kind==='window')return ob.glow??.35;return o.f?1.05+.25*Math.sin((typeof now==='number'?now:0)*7.3+ob.radius):ob.hit&&hoverId===ob.hit?.35:0};
  function item(ob){const pose=ob.pose();return{id:'env-'+ob.id,x:pose.x,y:pose.y,rot:pose.rot,...shown(ob),glow:glowOf(ob),occlude:()=>occluders(ob)}}
  const above=objects.some(ob=>ob.above);   // drawn over what the room's own draw() shows, such as a ship on a liquid
  S.layers={
   ...(above?{overhead:()=>objects.filter(ob=>ob.above).map(item)}:{}),
   architecture:()=>[
    ...st().d.flatMap(d=>(d.in||[undefined]).map(clip=>({id:'env-decal-'+d.id,mark:true,clip,x:d.x,y:d.y,rot:d.rot,scale:d.sc,sprite:`env:decal:${d.k}:${d.v}`}))),
    ...objects.filter(ob=>['wall','secretDoor','window','door'].includes(ob.kind)).map(item)
   ],
   furniture:()=>objects.filter(ob=>!ob.above&&!['wall','secretDoor','window','door'].includes(ob.kind)&&!(ob.kind==='structure'&&['floor','bridge'].includes(ob.variant))).map(item),
   terrain:()=>objects.filter(ob=>ob.kind==='structure'&&['floor','bridge'].includes(ob.variant)).map(item)
  };
  S.doors=()=>objects.filter(ob=>OPENINGS.includes(ob.kind)).map(ob=>{
   const o=ob.state(),[a,b]=ob.line;
   if(ob.kind==='wall')return{a,b,open:o.s==='breached'?Math.min(1,(ob.breach||ob.len*.55)/ob.len):0,reveal:false};
   const raw=A().door[ob.id]??o.o,open=raw<.01?0:raw;
   if(ob.kind==='secretDoor')return o.s==='breached'?{a,b,open:Math.min(1,(ob.breach||ob.len*.55)/ob.len),reveal:false}:{a,b,open,reveal:false};
   return o.s==='wrecked'?{a,b,open:1,reveal:false}:{a,b,open};
  });
  S.hits=()=>objects.filter(ob=>(ob.kind==='door'&&ob.state().s!=='wrecked')||(ob.kind==='secretDoor'&&ob.state().disc&&ob.state().s!=='breached')).map(ob=>{
   const[x,y]=ob.centre();
   if(ob.kind==='secretDoor'){
    const vert=Math.abs(Math.sin(ob.rot||0))>.7,hw=Math.max(vert?56:ob.len,56),hh=Math.max(vert?ob.len:56,56);
    return{id:ob.id,label:ob.name,x,y,w:hw,h:hh,cursor:'pointer',click(){apply({action:ob.state().o?'close':'open',ids:[ob.id],source:'Player'})}};
   }
   return{id:ob.id,label:ob.name,x,y,w:64,h:64,click(){const o=ob.state();o.o=o.o?0:1;save()}};
  });
  S.enter=()=>{
   const a=A();for(const ob of objects){if(ob.kind==='door'||ob.kind==='secretDoor')a.door[ob.id]=ob.state().o}a.smoke={};a.shown={};
   settle([...objects.map(spriteFor),...st().d.map(d=>`env:decal:${d.k}:${d.v}`)]);
   scheduleExpiry();
  };
  S.animating=()=>objects.some(ob=>(ob.kind==='door'&&ob.state().s!=='wrecked'||ob.kind==='secretDoor'&&ob.state().s!=='breached')&&Math.abs((A().door[ob.id]??0)-ob.state().o)>.003);
  S.update=(t,dt)=>{const a=A();for(const ob of objects)if(ob.kind==='door'||ob.kind==='secretDoor'){const v=approach(a.door[ob.id]??0,ob.state().o,3.2,dt);a.door[ob.id]=Math.abs(v-ob.state().o)<.005?ob.state().o:v}};
  S.lights=()=>{
   let n=0;
   for(const ob of objects){
    const o=ob.state();if(!o.f||n>=(cfg.maxFireLights??8))continue;n++;
    const[x,y]=ob.centre(),k=(o.s==='wrecked'?.75:1)*(.45+.55*ob.physical.burnShare);
    light(x,y,58,(ob.fireRadius??(ob.kind==='shelf'?430:ob.kind==='vegetation'?300:360))*k,FIRE,1.55*k*.86*torch);
   }
  };
  const firePoints=ob=>{
   const pose=ob.pose(),[w,h]=ob.size||[56,20];
   const pts=ob.fire||(ob.kind==='shelf'?[[-w*.32,0],[0,-2],[w*.3,1]]:ob.kind==='vegetation'?[[0,0]]:ob.kind==='door'?[[-w*.15,0],[w*.2,0]]:ob.physical.burnShare<.5?[[-w*.3,h*.2],[w*.28,-h*.22]]:[[0,0],[-w*.24,h*.1],[w*.22,-h*.12]]);
   return toWorld(ob,pts,pose);
  };
  S.atmosphere=(t,dt)=>{
   for(const ob of objects){
    const o=ob.state();if(!o.f)continue;
    const partialEmbers=ob.physical.isPartialBurn&&o.s==='wrecked'&&o.b;
    const k=(partialEmbers?.45:o.s==='wrecked'?.7:ob.kind==='vegetation'?.9:1.15)*(.5+.5*ob.physical.burnShare)*(ob.fireSize||1);
    firePoints(ob).forEach(([x,y],i)=>flame(x,y,i*2.3+ob.radius,t,dt,k));
    if(Math.random()<dt*(partialEmbers?2.5:5)){const[x,y]=ob.centre();spark({x:x+rr(-ob.radius,ob.radius)*.5,y:y+rr(-ob.radius,ob.radius)*.4,vx:Math.random()*20-10,vy:-30-Math.random()*30,d:1.8,r:1.4,c:'#ffb347'})}
   }
  };
  const smoke=over=>t=>{
   const a=A();
   for(const ob of objects){
    if(!!ob.above!==over)continue;
    const o=ob.state(),gone=a.smoke[ob.id];let amt=o.f?1:0;
    if(!o.f&&gone!=null){amt=Math.max(0,1-(t-gone)/7);if(!amt){delete a.smoke[ob.id];continue}}
    if(!amt)continue;
    const[x,y]=ob.centre(),L=(o.f?240:180)+ob.radius;
    effect('smoke',x-L/2,y-L/2-40,L,110+ob.radius*.6,{rot:-TAU/4+.22,c1:[.17,.16,.15],k:.42*amt,amt:1});
   }
  };
  S.draw=smoke(false);if(above)S.drawOverhead=smoke(true);
  S.reset=()=>{const a=A();a.smoke={};a.door={};a.shown={}};
  /* Standardized object rows for the Interactions tab (primary action on row, all environmental actions & Inspect in DM context menu). */
  S.dmObjects=()=>objects.map(ob=>{
   const o=ob.state(),[x,y]=ob.centre(),pose=ob.pose(),acts=[];
   if(ob.kind==='door'&&o.s!=='wrecked')acts.push({hit:ob.id,label:o.o?'Close':'Open',active:!!o.o,primary:true});
   else if(ob.kind==='secretDoor'&&o.s!=='breached'){
    if(!o.disc)acts.push({cmd:`env:discover:${ob.id}`,label:'Discover',primary:true});
    else acts.push({cmd:`env:${o.o?'close':'open'}:${ob.id}`,label:o.o?'Close':'Open',active:!!o.o,primary:true});
   }
   else if(o.f)acts.push({cmd:`env:extinguish:${ob.id}`,label:actionLabel(ob,'extinguish'),active:true,primary:true});
   else if(o.s!=='intact')acts.push({cmd:`env:restore:${ob.id}`,label:'Restore',primary:true});
   const modified=o.s!=='intact'||!!o.f||!!o.b||!!o.o||(ob.kind==='secretDoor'&&!!o.disc);
   const tone=o.f?'danger':o.s!=='intact'?'warn':(ob.kind==='secretDoor'&&!o.disc)||ob.protection?'accent':'';
   const protTag=ob.protection?PROTECTION[ob.protection].label:null;
   const sz=ob.size||((ob.kind==='wall'||ob.kind==='secretDoor')?[ob.len,42]:[ob.w||56,28]);
   const roomId=actualRoomOf(ob,x,y);
   const layer=ob.layer||LAYER_OF[ob.kind]||'furniture';
   return{
    id:ob.id,name:ob.name,x,y,size:sz,rot:(ob.sway?ob.rot:pose.rot)||0,envId:ob.id,
    roomId,cmdRoom:ob.host,layer,modified,
    status:label(o,ob),tone,
    protection:protTag,
    material:ob.physical.primary,
    inspect:{
     name:ob.name,status:label(o,ob),layer,protection:protTag,
     summary:ENV_MATERIALS.describe(ob.physical),
     physical:ob.physical
    },
    effects:o.f?[ob.physical.isPartialBurn?cap(ob.physical.burnPart)+' burning':'Burning']:[],
    actions:acts
   };
  });
  S.commands={
   env(action,id){apply({action,ids:[id],source:'DM'})},
   envAuth(action,id){apply({action,ids:[id],source:'DM',force:true,authorize:[id]})},
   envUndo(){BDB_UNDO.undo()},
   envEnd(tx){revert(+tx,S)},
   envRestoreAll(){apply({action:'restore',ids:objects.map(ob=>ob.id),source:'DM'})}
  };
  S.room=()=>({state:()=>({env:blank()}),sprites:eager,lazySprites:lazy,layers:S.layers,doors:S.doors,hits:S.hits,
   animating:S.animating,update:S.update,enter:S.enter,reset:S.reset,environmentLights:S.lights,atmosphere:S.atmosphere,
   draw:S.draw,...(above?{drawOverhead:S.drawOverhead}:{}),dmObjects:S.dmObjects,commands:S.commands});
  return S;
 }
 function spriteFor(ob,o=ob.state()){
  const want=ob.kind==='secretDoor'&&o.s==='intact'&&o.disc?ENV_ART.name(ob.id,'discovered'):
   o.s==='wrecked'&&BURN_KINDS.includes(ob.kind)?ENV_ART.name(ob.id,o.b?'wreckedBurnt':'wrecked'):ENV_ART.name(ob.id,o.s);
  if(!ob.compiledStates||ob.compiledStates.has(want))return want;
  const fallback=o.s==='wrecked'?ENV_ART.name(ob.id,'wrecked'):ENV_ART.name(ob.id,'intact');
  return ob.compiledStates.has(fallback)?fallback:ENV_ART.name(ob.id,'intact');
 }
 const all=()=>[...OBJ.values()];
 const onFloor=(ob,floor=activeFloor())=>!floor||floorOf(ob.host)===floor;
 function describe(ob,from){
  const o=ob.state(),[x,y]=ob.centre(),d=from?Math.max(0,Math.hypot(x-from[0],y-from[1])-ob.radius):undefined;
  return{id:ob.id,name:ob.name,kind:ob.kind,host:ob.host,floor:floorOf(ob.host),state:o.s,burning:!!o.f,x,y,radius:ob.radius,distance:d,
   protection:ob.protection||null,physical:ob.physical,summary:ENV_MATERIALS.describe(ob.physical),
   actions:Object.fromEntries(ACTIONS[ob.kind].map(a=>{const e=eligible(ob,a,o);return[a,e.ok?true:e.reason]}))};
 }
 function select(sel={}){
  if(sel.ids)return sel.ids.map(id=>{const ob=OBJ.get(id);if(!ob)throw Error('Unknown destructible '+id);return ob});
  const area=sel.area||(sel.r!=null?{x:sel.x,y:sel.y,r:sel.r}:null),f=sel.filter;
  return all().filter(ob=>(sel.anyFloor||onFloor(ob,sel.floor))&&(!area||reaches(ob,area))&&
   (!f||(!f.kind||[].concat(f.kind).includes(ob.kind))&&ENV_MATERIALS.matches(ob.physical,f)));
 }
 const selOf=e=>e.ids?{ids:e.ids}:{area:e.area,floor:e.floor,filter:e.filter};
 function query(sel={}){
  const area=sel.area||(sel.r!=null?{x:sel.x,y:sel.y,r:sel.r}:null);
  return select(sel).map(ob=>describe(ob,area?areaCentre(area):null)).sort((a,b)=>(a.distance??0)-(b.distance??0));
 }
 function proposalsFrom(sources,exclude=[],radius){
  const out=[];
  for(const src of sources){
   const[x,y]=src.centre(),r=radius??src.spread??src.set.spreadRadius,floor=floorOf(src.host);
   for(const ob of all())if(ob!==src&&!exclude.includes(ob.id)&&!ob.state().f&&onFloor(ob,floor)&&eligible(ob,'ignite').ok){
    const[u,v]=ob.centre(),d=Math.max(0,Math.hypot(u-x,v-y)-ob.radius-src.radius);
    if(d<=r&&!out.some(p=>p.id===ob.id))out.push({id:ob.id,from:src.id,distance:d});
   }
  }
  return out.sort((a,b)=>a.distance-b.distance);
 }
 const spreadProposals=sets=>proposalsFrom(all().filter(ob=>ob.state().f&&(!sets||sets.includes(ob.set))));
 function preview(e){
  const targets=[],ineligible=[];
  for(const ob of select(selOf(e))){const r=eligible(ob,e.action,ob.state(),e);(r.ok?targets:ineligible).push(r.ok?ob.id:{id:ob.id,reason:r.reason,protection:r.protection||null})}
  const proposals=e.propagate&&e.action==='ignite'?proposalsFrom(targets.map(id=>OBJ.get(id)),targets,e.propagate.radius):[];
  for(const S of SETS){const mine=targets.filter(id=>OBJ.get(id).set===S);if(mine.length&&LAZY&&onFloor(S.objects[0]))prepareSprites(S.host,mine.map(id=>{const ob=OBJ.get(id);return spriteFor(ob,eligible(ob,e.action,ob.state(),e).next)}))}
  return{action:e.action,targets,ineligible,proposals};
 }
 const decalSeq=st=>'d'+(++st.n);
 function addDecal(st,k,x,y,sc,of,key){const h=hashText(key)>>>0;const d={id:decalSeq(st),k,v:h%ENV_ART.DECALS[k],x,y,rot:(h%628)/100,sc,of};st.d.push(d);return d}
 /* the ground a blast from (x,y) can mark: boxes of 5-ft squares not cut off by a wall, or null when nothing is */
 function openGround(x,y,r){
  if(typeof clearLine!=='function')return null;
  const U=60,out=[];let cut=false,above=[];
  for(let v=Math.floor((y-r)/U)*U;v<y+r;v+=U){
   const runs=[];for(let u=Math.floor((x-r)/U)*U;u<x+r;u+=U){
    if(!clearLine(x,y,u+U/2,v+U/2)){cut=true;continue}
    const l=runs.at(-1);if(l&&l[2]===u)l[2]=u+U;else runs.push([u,v,u+U,v+U])}
   above=runs.map(b=>{const a=above.find(a=>a[0]===b[0]&&a[2]===b[2]);if(a){a[3]=b[3];return a}out.push(b);return b});
  }
  return cut?out:null;
 }
 const pick=o=>({s:o.s,f:o.f,b:o.b,o:o.o||0,disc:o.disc||0});
 const same=(a,b)=>a.s===b.s&&a.f===b.f&&a.b===b.b&&(a.o||0)===(b.o||0)&&(a.disc||0)===(b.disc||0);
 const linkRef=(S,k)=>Array.isArray(k)?k:[S.host,k];
 const linkGet=(S,k)=>{const[r,key]=linkRef(S,k);return JSON.stringify(roomState(r)[key]??null)};
 const linkSet=(S,k,v)=>{const[r,key]=linkRef(S,k);roomState(r)[key]=JSON.parse(v)};
 /* can a blast from (x,y) touch it past the walls and closed doors of the floor? Its middle and its corners are tried, each from the near side, as a door or a wall stands in the line itself */
 function exposed(ob,[x,y]){
  if(typeof clearLine!=='function'||!onFloor(ob))return true;
  const[w,h]=ob.size||[0,0],pts=[ob.centre(),...(OPENINGS.includes(ob.kind)?[]:toWorld(ob,[[-w*.42,-h*.42],[w*.42,-h*.42],[w*.42,h*.42],[-w*.42,h*.42]],ob.pose()))];
  return pts.some(([u,v])=>{const d=Math.hypot(x-u,y-v),k=d>16?16/d:1;return clearLine(x,y,u+(x-u)*k,v+(y-v)*k)});
 }
 function apply(e){
  if(!ACTION_LABEL[e.action])throw Error('Unknown environmental action '+e.action);
  const obs=select(selOf(e)).filter(ob=>!e.from||exposed(ob,e.from)),bySet=new Map(),skipped=[];
  for(const ob of obs){const r=eligible(ob,e.action,ob.state(),e);if(!r.ok){skipped.push({id:ob.id,reason:r.reason,protection:r.protection||null});continue}
   if(!bySet.has(ob.set))bySet.set(ob.set,[]);bySet.get(ob.set).push([ob,r.next])}
  if(e.mark&&!bySet.size){const S=SETS.find(s=>onFloor(s.objects[0],e.floor));if(S)bySet.set(S,[])}
  let tx=null,marked=false;const changed=[],revealed=[];
  for(const[S,list]of bySet){
   const st=S.st(),t={id:++st.n,label:(e.source&&e.source!=='DM'?e.source+': ':'')+ACTION_LABEL[e.action]+' '+(list.length===1?list[0][0].name:list.length?list.length+' objects':'area'),
    action:e.action,source:e.source||null,spellId:e.spellId||null,temp:!!e.temporary,at:Date.now(),ids:[],before:{},after:{},add:[],rem:[],seen:[],link:{}};
   if(e.durationMs)t.until=Date.now()+e.durationMs;
   const linkBefore=Object.fromEntries(S.linked.map(k=>[JSON.stringify(k),linkGet(S,k)]));
   for(const[ob,n]of list){
    const o=st.o[ob.id],was=pick(o);t.before[ob.id]=was;Object.assign(o,n);t.after[ob.id]=pick(o);t.ids.push(ob.id);changed.push(ob.id);
    const[x,y]=ob.centre();
    if(e.action==='ignite'&&!st.d.some(d=>d.of===ob.id&&d.k==='scorch')&&ob.kind!=='door')t.add.push(addDecal(st,'scorch',x,y,Math.min(2.6,Math.max(.6,ob.radius/55)),ob.id,ob.id).id);
    if(e.action==='restore'){const gone=st.d.filter(d=>d.of===ob.id);t.rem.push(...gone);st.d=st.d.filter(d=>d.of!==ob.id);clearSmoke(S,ob.id)}
    if(e.action==='extinguish')S.A().smoke[ob.id]=typeof now==='number'?now:0;
    if(passable(ob)&&!passable(ob,was)&&ob.reveal!=='dm'&&ALL.seen){
     const[p,q]=roomsAcross(ob);
     for(const[x1,y1]of[[p,q],[q,p]])if(x1&&y1&&ALL.seen[y1.id]&&!ALL.seen[x1.id]){ALL.seen[x1.id]=true;t.seen.push(x1.id);revealed.push(x1.id)}
    }
    ob.onChange?.({id:ob.id,action:e.action,before:was,after:pick(o),state:roomState(S.host),authorized:!!e.authorize});
    if(onFloor(ob))cue(ob,e.action,n);
   }
   for(const k of S.linked){const key=JSON.stringify(k),now2=linkGet(S,k);if(now2!==linkBefore[key])t.link[key]=[linkBefore[key],now2]}
   if(e.mark&&!marked){marked=true;const d=addDecal(st,e.mark.kind||'scorch',e.mark.x,e.mark.y,Math.max(.5,(e.mark.r??66)/66),null,'mark'+st.n),open=e.from&&openGround(e.mark.x,e.mark.y,(e.mark.r??66)*1.15);if(open)d.in=open;t.add.push(d.id)}
   if(e.area&&e.action==='restore'){const gone=st.d.filter(d=>!d.of&&reaches({centre:()=>[d.x,d.y],radius:0},e.area));t.rem.push(...gone);st.d=st.d.filter(d=>!gone.includes(d))}
   if(!t.ids.length&&!t.add.length&&!t.rem.length)continue;
   st.h.push(t);if(st.h.length>(S.historyLimit||40))st.h.shift();tx=t.id;
   BDB_UNDO.push(undoEntry(S,t));
   if(onFloor(S.objects[0]))S.settle([...t.ids.map(id=>spriteFor(OBJ.get(id))),...st.d.filter(d=>t.add.includes(d.id)).map(d=>`env:decal:${d.k}:${d.v}`)]);
  }
  if(tx!==null){save();requestFrame();scheduleExpiry();emit('change',{type:'apply',action:e.action,tx,changed,skipped,revealed,source:e.source||null})}
  return{tx,changed,skipped,revealed};
 }
 const undoEntry=(S,t)=>({kind:'env',id:S.host+':'+t.id,label:t.label,at:t.at,data:{host:S.host,tx:t.id}});
 const undoEntries=()=>SETS.flatMap(S=>S.st().h.map(t=>undoEntry(S,t))).sort((a,b)=>a.at-b.at);
 const hostSet=d=>SETS.find(S=>S.host===d.host&&S.st().h.some(t=>t.id===d.tx));
 function clearSmoke(S,id){delete S.A().smoke[id]}
 function cue(ob,action,n){
  const[x,y]=ob.centre();
  if(action==='ignite')burst(x,y,'#ffb347',14,{speed:90});
  else if(action==='extinguish')burst(x,y,'#8f8a86',18,{speed:50,from:8});
  else if(ob.kind==='window'&&n.s==='broken')burst(x,y,'#d8ecff',22,{speed:150,from:6});
  else if(ob.kind==='wall'&&n.s==='breached'){burst(x,y,'#b8ab98',44,{speed:200});shake()}
  else if(n.s==='collapsed'){burst(x,y,'#b8ab98',40,{speed:170});shake()}
  else if(n.s==='wrecked')burst(x,y,n.b?'#ff8a3a':'#c8a070',26,{speed:150});
  else if(action==='damage'||action==='crack')burst(x,y,'#c8b8a0',10,{speed:80});
 }
 function revert(txId,S){
  for(const set of S?[S]:SETS){
   const st=set.st(),i=st.h.findIndex(t=>t.id===txId);if(i<0)continue;
   const t=st.h[i],reverted=[],skipped=[],concealed=[];
   for(const id of t.ids){const o=st.o[id];if(same(o,t.after[id])){Object.assign(o,t.before[id]);reverted.push(id);clearSmoke(set,id)}else skipped.push(id)}
   st.d=st.d.filter(d=>!t.add.includes(d.id));for(const d of t.rem)if(!st.d.some(x=>x.id===d.id))st.d.push(d);
   for(const[key,[before,after]]of Object.entries(t.link||{})){const k=JSON.parse(key);if(linkGet(set,k)===after)linkSet(set,k,before)}
   for(const id of t.seen||[]){
    const stillOpen=all().some(ob=>passable(ob)&&ob.reveal!=='dm'&&roomsAcross(ob).some(r=>r?.id===id));
    if(ALL.seen[id]&&!stillOpen){ALL.seen[id]=false;concealed.push(id)}
   }
   st.h.splice(i,1);
   BDB_UNDO.remove('env',set.host+':'+txId);
   if(onFloor(set.objects[0]))set.settle(reverted.map(id=>spriteFor(OBJ.get(id))).concat(st.d.map(d=>`env:decal:${d.k}:${d.v}`)));
   save();requestFrame();scheduleExpiry();emit('change',{type:'revert',tx:txId,changed:reverted,skipped,concealed});
   return{reverted,skipped,concealed};
  }
  return{reverted:[],skipped:[],concealed:[],missing:true};
 }
 function newest(){let best=null;for(const S of SETS)for(const t of S.st().h)if(!best||t.at>best.t.at||t.at===best.t.at&&t.id>best.t.id)best={S,t};return best}
 function undo(){const b=newest();return b?revert(b.t.id,b.S):null}
 let expiryTimer=0;
 function scheduleExpiry(){
  clearTimeout(expiryTimer);expiryTimer=0;
  const due=[];for(const S of SETS)for(const t of S.st().h)if(t.temp&&t.until)due.push([t.until,t.id,S]);
  if(!due.length)return;
  due.sort((a,b)=>a[0]-b[0]);
  const[until]=due[0];
  expiryTimer=setTimeout(()=>{expiryTimer=0;for(const[u,id,S]of due)if(u<=Date.now())revert(id,S);scheduleExpiry()},Math.max(0,Math.min(2147483647,until-Date.now())));
 }
 const temporary=()=>SETS.flatMap(s=>s.st().h.filter(t=>t.temp).map(t=>({tx:t.id,label:t.label,until:t.until??null,ids:t.ids})));
 const history=()=>SETS.flatMap(s=>s.st().h.map(t=>({tx:t.id,host:s.host,label:t.label,action:t.action,source:t.source,spellId:t.spellId||null,temp:t.temp,at:t.at,ids:t.ids,revealed:t.seen||[]}))).sort((a,b)=>a.at-b.at);
 function navigation(floor=activeFloor()){
  const barriers=[],openings=[],obstacles=[];
  for(const ob of all().filter(ob=>onFloor(ob,floor))){
   const o=ob.state();
   if(ob.kind==='door'){
    const[a,b]=ob.line,open=o.s==='wrecked'||o.o>=.5;
    openings.push({id:ob.id,kind:'doorway',a,b,passable:open,state:o.s});if(!open)barriers.push({id:ob.id,seg:[...a,...b]});
   }else if(ob.kind==='wall'||ob.kind==='secretDoor'){
    const[[ax,ay],[bx,by]]=ob.line;
    if(ob.kind==='secretDoor'&&o.s!=='breached'){
     const open=o.o>=.5;
     openings.push({id:ob.id,kind:'secretDoor',a:[ax,ay],b:[bx,by],passable:open,discovered:!!o.disc,state:o.s});
     if(!open)barriers.push({id:ob.id,seg:[ax,ay,bx,by]});
     continue;
    }
    if(o.s!=='breached'){barriers.push({id:ob.id,seg:[ax,ay,bx,by]});continue}
    const l=Math.hypot(bx-ax,by-ay),dx=(bx-ax)/l,dy=(by-ay)/l,mx=(ax+bx)/2,my=(ay+by)/2,g=(ob.breach||ob.len*.55)/2;
    barriers.push({id:ob.id,seg:[ax,ay,mx-dx*g,my-dy*g]},{id:ob.id,seg:[mx+dx*g,my+dy*g,bx,by]});
    openings.push({id:ob.id,kind:'breach',a:[mx-dx*g,my-dy*g],b:[mx+dx*g,my+dy*g],passable:true,state:o.s,difficult:true});
   }else if(ob.kind==='window'){
    const pose=ob.pose(),h=(ob.w||56)/2,[a,b]=toWorld(ob,[[-h,0],[h,0]],pose);
    if(o.s!=='broken')barriers.push({id:ob.id,seg:[...a,...b]});
    openings.push({id:ob.id,kind:'window',a,b,passable:o.s==='broken',climb:true,state:o.s});
   }else if(ob.kind==='structure'){
    // a floor or bridge is walkable until it collapses into a gap; a pillar blocks, and leaves rubble when it falls
    const[x,y]=ob.centre(),surface=['floor','bridge'].includes(ob.variant);
    obstacles.push({id:ob.id,x,y,r:ob.radius,blocks:surface?o.s==='collapsed':o.s!=='collapsed',difficult:o.s!=='intact',gap:surface&&o.s==='collapsed',state:o.s});
   }else{
    const[x,y]=ob.centre();
    obstacles.push({id:ob.id,x,y,r:ob.radius,blocks:o.s!=='wrecked'&&ob.kind!=='vegetation',difficult:o.s==='wrecked'||ob.kind==='vegetation'});
   }
  }
  return{floor,barriers,openings,obstacles};
 }
 function blocksMovement(floor,a,b){return navigation(floor).barriers.some(x=>segsCross(a,b,x.seg))}

 /* ---- BDB_SPELLS & DM_ACTIONS integration ---- */
 const SPELL_ACTION_MAP={fire:'ignite',ignite:'ignite',scorch:'scorch',shatter:'break',thunder:'break',breach:'breach',quench:'extinguish',water:'extinguish',extinguish:'extinguish',destroy:'destroy',restore:'restore'};
 function spellAction(spell,opts){return opts?.action||spell?.env?.action||SPELL_ACTION_MAP[spell?.interaction]||null}
 function previewSpell(spell,opts={}){
  if(!spell?.shape)return null;
  const action=spellAction(spell,opts);
  if(!action)return null;
  return preview({action,area:spell.shape,floor:spell.floor,filter:opts.filter??spell.env?.filter,propagate:opts.propagate??spell.env?.propagate,force:opts.force,authorize:opts.authorize});
 }
 function applySpell(spell,opts={}){
  if(!spell?.shape)return null;
  const action=spellAction(spell,opts);
  if(!action)return null;
  const c=areaCentre(spell.shape),r=spell.shape.radius??90,decal=spell.env?.decal;
  const mark=opts.mark!==undefined?opts.mark:(decal?{x:c[0],y:c[1],r,kind:decal}:action==='ignite'?{x:c[0],y:c[1],r,kind:'scorch'}:null);
  return apply({action,area:spell.shape,floor:spell.floor,filter:opts.filter??spell.env?.filter,source:opts.source||spell.label||spell.name||spell.id,spellId:spell.id,temporary:opts.temporary,durationMs:opts.durationMs,force:opts.force,authorize:opts.authorize,mark,from:spell.respectCover&&spell.shape.kind==='circle'?c:null});
 }
 on('change',()=>{if(typeof drawDM==='function')drawDM()});
 if(typeof BDB_SPELLS==='object'){
  BDB_SPELLS.subscribe(ch=>{
   if(ch.cause==='place'&&ch.after?.interaction&&SPELL_ACTION_MAP[ch.after.interaction])previewSpell(ch.after);
   if(typeof drawDM==='function')drawDM();
  });
 }
 if(typeof DM_ACTIONS==='object'){
  DM_ACTIONS.register(target=>{
   if(target.kind==='object'){
    const ob=OBJ.get(target.object?.envId||target.id);if(!ob)return[];
    const o=ob.state(),out=[];
    const can=ACTIONS[ob.kind].filter(a=>eligible(ob,a,o).ok),twin=(a,b)=>can.includes(a)&&can.includes(b)&&same(next(o,ob.kind,a),next(o,ob.kind,b));
    const acts=can.filter(a=>!(a==='break'&&twin('break','destroy')||a==='destroy'&&twin('destroy','breach')));   // one entry for two words with the same result
    const gated=ob.protection==='puzzle'||ob.protection==='warded'?ACTIONS[ob.kind].filter(a=>!acts.includes(a)&&eligible(ob,a,o,{force:true,authorize:true}).ok):[];
    for(const a of acts){
     const grp=['discover','conceal','open','close'].includes(a)?'Secret passage':'Environment';
     out.push({label:actionLabel(ob,a),group:grp,danger:a==='destroy'||a==='break'||a==='breach',run:()=>apply({action:a,ids:[ob.id],source:'DM'})});
    }
    for(const a of gated){
     out.push({label:actionLabel(ob,a)+(ob.protection==='puzzle'?' (authorize)':' (override)'),group:'Protected',danger:true,run:()=>apply({action:a,ids:[ob.id],source:'DM',force:true,authorize:[ob.id]})});
    }
    if(ob.protection==='indestructible')out.push({label:'Indestructible',group:'Protected',disabled:true});
    if(o.f){
     const spread=proposalsFrom([ob]);
     for(const p of spread){
      const near=OBJ.get(p.id);
      if(near)out.push({label:`Ignite ${near.name} (${Math.round(p.distance/12)} ft)`,group:'Fire spread',danger:true,run:()=>apply({action:'ignite',ids:[p.id],source:'Fire spread'})});
     }
    }
    if(typeof dmShowInspect==='function'&&DM&&!DM.closed&&target.doc===DM.document){
     out.push({label:'Inspect',group:'Details',run:()=>dmShowInspect({
      name:ob.name,status:label(o,ob),
      room:SCENES.find(s=>s.rooms.some(r=>r.id===ob.host))?.rooms.find(r=>r.id===(ob.room||actualRoomOf(ob,...ob.centre())))?.name||ob.host,
      layer:ob.layer||({door:'interactive',secretDoor:'interactive',wall:'architecture',window:'architecture',furniture:'furniture',shelf:'furniture',vegetation:'terrain'}[ob.kind]||'furniture'),
      protection:ob.protection?PROTECTION[ob.protection].label:null,
      summary:ENV_MATERIALS.describe(ob.physical),
      physical:ob.physical
     })});
    }
    return out;
   }
   return[];
  });
 }

 BDB_UNDO.handle('env',{live:d=>!!hostSet(d),undo:d=>revert(d.tx,hostSet(d))});
 return{undoEntries,set,query,preview,apply,revert,endTemporary:revert,undo,temporary,history,spreadProposals:()=>spreadProposals(),navigation,blocksMovement,on,
  previewSpell,applySpell,
  object:id=>OBJ.get(id),eligible:(id,a,opts)=>eligible(OBJ.get(id),a,undefined,opts),
  materialOf:ENV_MATERIALS?.ofAsset,ACTIONS,STATE_LABEL,ACTION_LABEL,PROTECTION,lazy:LAZY,materials:ENV_MATERIALS};
})();
