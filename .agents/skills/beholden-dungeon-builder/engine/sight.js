/* ============================================================================
   SIGHT  (engine/sight.js): fog of war and light occlusion.
   Both are off unless a floor (or a single room) sets fog:true or occlusion:true,
   so dungeons without them look and behave exactly as before.
     Walls painted with walls(), wallPath() or cottageWalls() block light and sight.
     room.doors() returns [{a:[x,y], b:[x,y], open:0..1}] across each doorway: closed
       parts block, an open doorway lets light through. The moment a door opens, the room
       on its far side is revealed whole (if the near side is), so players see in at once.
     Fog: each room starts hidden unless revealed:true; the DM reveals or conceals it.
       room.shape = [[x,y,w,h],...] is what Reveal uncovers (default [area]).
   ========================================================================== */
const SIGHT={rec:false,walls:[],segs:[],ports:[],key:'',ver:0,open:null,doors:[],fogKey:'',mask:null,smoke:null,drawn:false};
/* walls() and friends call this while a map is painted. The blocking line runs 12 units inside the wall */
function occludeRun(pts,closed){
 if(!SIGHT.rec)return;const n=pts.length,m=closed?n:n-1;
 for(let i=0;i<m;i++){const a=pts[i],b=pts[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1)continue;const dx=(b[0]-a[0])/l,dy=(b[1]-a[1])/l,ox=dy*12,oy=-dx*12,e0=closed||i>0?14:0,e1=closed||i<m-1?14:0;
  SIGHT.walls.push([a[0]-dx*e0+ox,a[1]-dy*e0+oy,b[0]+dx*e1+ox,b[1]+dy*e1+oy])}
}
const fogOn=()=>!!scene?.cfg.fog,occOn=()=>!!scene?.cfg.occlusion;
const shapeOf=r=>r.shape||[r.area||[0,0,W,H]];
const inRects=(rs,x,y,p=0)=>rs.some(([a,b,w,h])=>x>=a-p&&x<=a+w+p&&y>=b-p&&y<=b+h+p);
/* points seen from x,y: rays to every wall end, nearest hit on each */
function visPoly(x,y,segs,R=2600){
 const angs=[];for(const s of segs)for(const[px,py]of[[s[0],s[1]],[s[2],s[3]]]){const a=Math.atan2(py-y,px-x);angs.push(a-1e-4,a,a+1e-4)}
 for(let i=0;i<72;i++)angs.push(i/72*TAU-Math.PI);angs.sort((p,q)=>p-q);
 return angs.map(a=>{const dx=Math.cos(a),dy=Math.sin(a);let t=R;for(const s of segs){const ex=s[2]-s[0],ey=s[3]-s[1],den=dx*ey-dy*ex;if(Math.abs(den)<1e-9)continue;const qx=s[0]-x,qy=s[1]-y,u=(qx*ey-qy*ex)/den,v=(qx*dy-qy*dx)/den;if(u>.01&&u<t&&v>=0&&v<=1)t=u}return[x+dx*t,y+dy*t]});
}
/* is the straight line between two points clear of walls and closed doors? */
function clearLine(x0,y0,x1,y1){const dx=x1-x0,dy=y1-y0;return!SIGHT.segs.some(s=>{const ex=s[2]-s[0],ey=s[3]-s[1],den=dx*ey-dy*ex;if(Math.abs(den)<1e-9)return false;const qx=s[0]-x0,qy=s[1]-y0,u=(qx*ey-qy*ex)/den,v=(qx*dy-qy*dx)/den;return u>0&&u<1&&v>=0&&v<=1})}
/* every frame: walls plus the closed parts of doors; open doorways */
function sightFrame(){
 if(!fogOn()&&!occOn()&&!skyOn()&&!OV)return;const segs=[],ports=[],doors=SIGHT.doors=[];
 for(const r of scene.rooms)inRoom(r,()=>{(r.doors?.()||[]).forEach((d,i)=>{const k=clamp(+d.open||0),[a,b]=[d.a,d.b],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  if(k<.98){const p=1-k;segs.push([a[0],a[1],lerp(a[0],m[0],p),lerp(a[1],m[1],p)],[b[0],b[1],lerp(b[0],m[0],p),lerp(b[1],m[1],p)])}
  doors.push(d);if(k>.35)ports.push(Object.assign({id:r.id+':'+i},d))})});
 // Wall runs are fixed for this floor. Only moving doors can change the per-frame key.
 const key=segs.map(s=>s.map(v=>v|0).join()).join('|');if(key!==SIGHT.key){SIGHT.key=key;SIGHT.segs=SIGHT.walls.concat(segs);SIGHT.ver++}
 // a door that has just opened reveals the room beyond it; doors already open when the map loads do not
 const was=SIGHT.open;SIGHT.open=new Set(ports.map(d=>d.id));if(!was||!fogOn())return;let changed=false;
 for(const d of ports){if(was.has(d.id))continue;const[a,b]=[d.a,d.b],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=[-(b[1]-a[1])/l,(b[0]-a[0])/l],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const side=s=>scene.rooms.find(r=>inRects(shapeOf(r),m[0]+n[0]*s*34,m[1]+n[1]*s*34)),p=side(1),q=side(-1);
  for(const[x,y]of[[p,q],[q,p]])if(x&&y&&revealed(y)&&!revealed(x)){ALL.seen[x.id]=true;changed=true}}
 if(changed)save();
}
/* ---- fog ----------------------------------------------------------------------- */
const revealed=r=>!!ALL.seen?.[r.id];
function fogMask(){
 const seen=scene.rooms.filter(revealed),key=seen.map(r=>r.id).join();if(key===SIGHT.fogKey&&SIGHT.mask)return;SIGHT.fogKey=key;
 const c=SIGHT.mask||(SIGHT.mask=Object.assign(document.createElement('canvas'),{width:W/2,height:H/2})),x=c.getContext('2d',{willReadFrequently:true});
 x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);x.setTransform(.5,0,0,.5,0,0);x.filter='blur(7px)';x.fillStyle='#fff';
 const rects=seen.flatMap(shapeOf),bounds=[W,H,0,0];
 for(const[a,b,w,h]of rects){
  x.fillRect(a-26,b-26,w+52,h+52);
  // Include the feathered fringe in the material pass's conservative bounds.
  bounds[0]=Math.min(bounds[0],a-80);bounds[1]=Math.min(bounds[1],b-80);
  bounds[2]=Math.max(bounds[2],a+w+80);bounds[3]=Math.max(bounds[3],b+h+80);
 }
 SIGHT.fogBounds=bounds;
 // Keep the soft fringe in unassigned space, but never expose a concealed room's artwork.
 x.filter='none';x.globalCompositeOperation='destination-out';
 for(const r of scene.rooms)if(!revealed(r))for(const rect of shapeOf(r))x.fillRect(...rect);
 x.globalCompositeOperation='source-over';
}
/* can the players see this point? */
const visibleAt=(x,y,owner)=>!fogOn()||(
 // An authored hit may sit just outside its room at a doorway, on the revealed approach.
 ((owner&&revealed(owner)&&inRects(shapeOf(owner),x,y,26))||
  scene.rooms.some(r=>revealed(r)&&inRects(shapeOf(r),x,y)))&&
 !scene.rooms.some(r=>!revealed(r)&&inRects(shapeOf(r),x,y))
);
/* soft, slowly drifting smoke for the veil (tileable value noise) */
function smokeTile(){const n=192,c=Object.assign(document.createElement('canvas'),{width:n,height:n}),x=c.getContext('2d'),img=x.createImageData(n,n);
 const oct=[[6,.5],[12,.28],[24,.14],[48,.08]].map(([g,a])=>{const v=Array.from({length:g*g},Math.random);return{g,a,v}});
 const at=(o,u,w)=>{const s=u*o.g/n,t=w*o.g/n,i=Math.floor(s),j=Math.floor(t),f=s-i,h=t-j,F=f*f*(3-2*f),G=h*h*(3-2*h),q=(a,b)=>o.v[(b%o.g)*o.g+a%o.g];return lerp(lerp(q(i,j),q(i+1,j),F),lerp(q(i,j+1),q(i+1,j+1),F),G)};
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const v=oct.reduce((s,o)=>s+at(o,i,j)*o.a,0),k=(j*n+i)*4,e=clamp((v-.42)*2.6);img.data[k]=img.data[k+1]=138+e*30;img.data[k+2]=158+e*30;img.data[k+3]=e*255}
 x.putImageData(img,0,0);return c}
function drawFog(t){
 const c=$('fog').getContext('2d');
 if(!fogOn()){if(SIGHT.drawn){c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,c.canvas.width,c.canvas.height);SIGHT.drawn=false}return}
 fogMask();SIGHT.drawn=true;const p=SIGHT.smoke||(SIGHT.smoke=c.createPattern(smokeTile(),'repeat'));
 c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;c.fillStyle='#060509';c.fillRect(0,0,W/2,H/2);
 for(const[k,vx,vy,al]of[[2.2,7,2,.16],[3.6,-4,3,.12]]){c.save();c.globalAlpha=al;c.translate((t*vx)%(192*k),(t*vy)%(192*k));c.scale(k,k);c.fillStyle=p;c.fillRect(-192,-192,W/2/k+384,H/2/k+384);c.restore()}
 c.globalCompositeOperation='destination-out';c.drawImage(SIGHT.mask,0,0);c.globalCompositeOperation='source-over';
}
/* ---- light masks: one channel of a 4 x 2 atlas per light slot, redrawn only when a light moves or a door changes */
const OCC={tex:null,fb:null,prog:null,buf:null,keys:[],TW:640,TH:360};
function setupOcc(){
 const t=OCC.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,OCC.TW*4,OCC.TH*2,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 OCC.fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,OCC.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 const p=gl.createProgram();for(const[ty,s]of[[gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p.x/960.-1.,1.-p.y/540.,0.,1.);}'],[gl.FRAGMENT_SHADER,'precision mediump float;void main(){gl_FragColor=vec4(1.);}']]){const o=gl.createShader(ty);gl.shaderSource(o,s);gl.compileShader(o);gl.attachShader(p,o)}
 gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);OCC.prog=p;OCC.buf=gl.createBuffer();OCC.keys=[];
}
function occUpdate(LP,LR){
 if(!OCC.tex)setupOcc();let bound=false;
 for(let i=0;i<NL;i++){const used=LR[i]>=1,x=LP[i*3],y=LP[i*3+1],key=used?`${x|0},${y|0},${SIGHT.ver}`:'';if(OCC.keys[i]===key)continue;OCC.keys[i]=key;
  if(!bound){bound=true;gl.bindFramebuffer(gl.FRAMEBUFFER,OCC.fb);gl.disable(gl.BLEND);gl.enable(gl.SCISSOR_TEST);gl.useProgram(OCC.prog);gl.bindBuffer(gl.ARRAY_BUFFER,OCC.buf);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)}
  const ch=i%4,tile=i>>2,tx=tile%4,ty=tile>>2;gl.viewport(tx*OCC.TW,ty*OCC.TH,OCC.TW,OCC.TH);gl.scissor(tx*OCC.TW,ty*OCC.TH,OCC.TW,OCC.TH);gl.colorMask(ch===0,ch===1,ch===2,ch===3);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  if(used){const p=visPoly(x,y,SIGHT.segs),v=new Float32Array([x,y,...p.flat(),...p[0]]);gl.bufferData(gl.ARRAY_BUFFER,v,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLE_FAN,0,v.length/2)}}
 if(bound){gl.colorMask(true,true,true,true);gl.disable(gl.SCISSOR_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.enable(gl.BLEND);gl.viewport(0,0,gl.canvas.width,gl.canvas.height);gl.bindBuffer(gl.ARRAY_BUFFER,QB);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)}
}
