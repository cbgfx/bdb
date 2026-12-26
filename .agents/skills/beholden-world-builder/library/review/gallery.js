let galleryReady=false, galleryPage=0, showingScenes=false, animation=null;
const articles=$('cards'), gpu=$('gl'), PAGE=9;
const entries=new Map(CATALOG.map(a=>[a.id,a]));
const categoryNames=[...new Set(CATALOG.map(a=>a.category))];
const profiles=[
 {name:'Torchlight',ambient:.61,tint:[1,.91,.83],colour:[1,.65,.38]},
 {name:'Moonlight',ambient:.64,tint:[.73,.85,1],colour:[.54,.75,1]}
];
const stampSize=a=>a.dimensions;
function baseGround(L,w,h){
 fill(L,box(0,0,w,h),'#343946',mat(132,14));
 for(let x=w/2%60;x<w;x+=60)ink(L,line([x,0],[x,h]),.8,'#a5adc530');
 for(let y=h/2%60;y<h;y+=60)ink(L,line([0,y],[w,y]),.8,'#a5adc530');
}
function legacyPaint(L,id,w,h,o){
 const floor=box(-w/2,-h/2,w,h,3), bounds={x:-w/2,y:-h/2,w,h,...o};
 const run=[[-69,34],[-69,-31],[65,-31],[65,35]];
 switch(id){
 case 'boulders':at(L,-FW/2,-FH/2,()=>boulders(L,o));break;
 case 'flagstones':flagstones(L,floor,bounds);break;
 case 'cobbles':cobbles(L,floor,bounds);break;
 case 'planks':planks(L,floor,bounds);break;
 case 'ringTiles':ringTiles(L,0,0,36,70,o.sectors??16,o);break;
 case 'ritualCircle':ritualCircle(L,0,0,o.radius??75);break;
 case 'stairs':stairs(L,0,-64,o.width??116,o.steps??5);break;
 case 'spiralStair':spiralStair(L,0,0,o.radius??70,o.steps??18);break;
 case 'walls':walls(L,[run],{occlude:false});break;
 case 'wallPath':wallPath(L,[[-70,18],[-48,-19],[0,-36],[55,-20],[71,20]],{...o,occlude:false});break;
 case 'wallSlab':at(L,-(o.length??122)/2,20,()=>wallSlab(L,o.length??122,o));break;
 case 'pit':pit(L,box(-65,-44,130,88,8),o);break;
 case 'slideTrack':slideTrack(L,0,0,{half:58,stops:[-45,0,45]});break;
 case 'pipe':pipe(L,[[-63,23],[-35,23],[-35,-19],[64,-19]],o);break;
 case 'glyphInlay':glyphInlay(L,o.glyph||'eye',[180,127,68],1);break;
 case 'street':case 'streetHouses':{const T=[{pts:[[-420,30],[0,-20],[420,20]],w:110,surface:'cobbles'}];L.a.save();L.m.save();L.a.scale(.24,.24);L.m.scale(.24,.24);street(L,T);if(id==='streetHouses')streetHouses(L,T);L.a.restore();L.m.restore();break}
 case 'dirtPath':dirtPath(L,[[-w/2,15],[-15,-10],[w/2,9]],{w:o.w??50});break;
 case 'meadow':meadow(L,floor,bounds);break;
 case 'caveGround':caveGround(L,floor,bounds);break;
 case 'liquidGround':liquidGround(L,floor,{...bounds,...o});break;
 case 'leafLitter':leafLitter(L,floor,bounds);break;
 case 'gardenBed':gardenBed(L,-63,-38,126,76,{crop:o.crop??'cabbage'});break;
 case 'fence':fence(L,[[-70,-26],[-20,-5],[65,21]],o);break;
 case 'cottageWalls':cottageWalls(L,run,{closed:false});break;
 case 'stairRun':stairRun(L,-40,60,80,5,{style:o.style,down:o.down});break;
 case 'timberWalls':timberWalls(L,[[[0,-40],[0,45]],[[0,12],[34,12]]],{outer:[[[-66,45],[-66,-40],[66,-40],[66,45]]]});break;
 case 'greatWalls':greatWalls(L,[[[-66,40],[-66,-36],[66,-36],[66,40]]],{occlude:false});break;
 case 'elvenWalls':elvenWalls(L,[[[-66,44],[-66,-36],[66,-36],[66,44]]],{occlude:false,radius:40});break;
 case 'livingRoots':livingRoots(L,[[-76,30],[-30,-20],[20,18],[78,-26]],{w:26});break;
 case 'snowPath':fill(L,floor,'#c3cfe2',mat(120,20));snowPath(L,[[-w/2-20,16],[-10,-12],[w/2+20,10]],{w:52});break;
 case 'iceSheet':iceSheet(L,[[-70,-34],[0,-48],[70,-30],[74,24],[6,46],[-68,32]],o);break;
 case 'stormPorch':stormPorch(L,0,-66,{occlude:false});break;
 case 'castleWall':castleWall(L,[-85,0],[85,0]);break;
 case 'castleTower':castleTower(L,0,0,64);break;
 case 'castlePier':castlePier(L,0,0);break;
 case 'grandFrame':grandFrame(L,0,0);break;
 case 'barRow':barRow(L,[-70,0],[70,0]);break;
 case 'barGate':barGate(L);break;
 case 'gateRail':gateRail(L,-34,0,1);break;
 default:throw Error('Missing preview for '+id);
 }
}
const legacySprite={doorLeaf:()=>doorLeaf(),chimneyTop:()=>chimneyTop(),thatchRoof:o=>thatchRoof(o.width??116,75,{pad:35}),windowGlass:o=>windowGlass(o.width),coals:o=>coals(o.width,o.height)};
function motionPose(part,phase){
 const t=phase<0?0:Math.sin(phase*Math.PI)**2;
 let [x,y]=part.offset,rot=0,alpha=part.alpha??1;
 const [hx,hy]=part.pivot;
 switch(part.motion){
 case 'rotate':rot=-.73*t;break;
 case 'spin':rot=phase<0?0:phase*TAU;break;
 case 'slide':x+=60*t;break;
 case 'retract':y-=34*t;break;
 case 'lift':alpha*=1-t;break;
 case 'bob':y-=8*t;break;
 case 'pulse':alpha*=1-.52*t;break;
 }
 return {x:x+hx-hx*Math.cos(rot)+hy*Math.sin(rot),y:y+hy-hx*Math.sin(rot)-hy*Math.cos(rot),rot,alpha};
}
function previewResource(a,o={}){
 const [aw,ah]=stampSize(a),w=Math.max(132,Math.ceil(aw+40)),h=Math.max(104,Math.ceil(ah+33));
 const L=layer(w,h),x=w/2,y=h/2,parts=[];
 const add=(part,pixels)=>parts.push({part,image:sprite(pixels)});
 reseed(317);L.reuse=true;L.view=[0,0,w,h];baseGround(L,w,h);
 if(a.type==='assembly'){
  for(const p of a.components){
   if(p.motion==='static')paintAssetPart(L,a.id,p.id,x+p.offset[0],y+p.offset[1],o);
   else add(p,assetSprite(a.id,p.id,o)());
  }
 }else if(a.type==='legacy-painter'){
  if(legacySprite[a.id])add({id:a.id,offset:[0,0],pivot:[0,0],motion:'still'},legacySprite[a.id](o));
  else at(L,x,y,()=>legacyPaint(L,a.id,aw,ah,o));
 }else{
  const base=a.id==='militaryTent'?'tentPitch':a.id;
  place(L,base,x,y,o);
  for(const p of a.components)add(p,assetSprite(a.id,p.id,o)());
 }
 return {w,h,parts,base:sprite(L)};
}
function releasePreview(p){
 freeSprite(p.base);
 for(const {image} of p.parts)freeSprite(image);
}
function prepareFrame(w,h,width,height){
 if(gpu.width!==width||gpu.height!==height){gpu.width=width;gpu.height=height}
 gl.viewport(0,0,width,height);gl.clearColor(.07,.09,.14,1);gl.clear(gl.COLOR_BUFFER_BIT);
 FW=w;FH=h;CAM=[0,0,2/w,2/h];
}
function paintPreview(p,targets,phase=-1){
 for(const [i,canvas] of targets.entries()){
  const {w,h}=p,lightProfile=profiles[i];
  prepareFrame(w,h,canvas.width,canvas.height);
  light(w*(i===0?.30:.67),h*.38,100,Math.max(w,h)*.88,lightProfile.colour,1.7);
  beginLit(lightProfile.ambient,lightProfile.tint);draw(p.base,0,0,w,h);
  for(const {part,image} of p.parts){
   const pose=motionPose(part,phase),sw=image.w/Q,sh=image.h/Q;
   draw(image,w/2+pose.x-sw/2,h/2+pose.y-sh/2,sw,sh,
     {rot:pose.rot,alpha:pose.alpha,clip:part.motion==='retract'?[0,h/2-20,w,h]:undefined});
  }
  canvas.getContext('2d').drawImage(gpu,0,0);
 }
}
function stopMotion(){
 if(!animation)return;
 cancelAnimationFrame(animation.frame);
 releasePreview(animation.resource);
 animation.button.textContent='Preview motion';
 animation.button.setAttribute('aria-pressed','false');
 animation=null;
}
function animatePreview(a,o,targets,button){
 const same=animation?.button===button;stopMotion();if(same)return;
 const resource=previewResource(a,o),start=performance.now();
 const task=animation={resource,button,frame:0,last:0};
 button.textContent='Stop preview';button.setAttribute('aria-pressed','true');
 function frame(t){
  if(animation!==task)return;
  if(t-start>=3400||document.hidden){paintPreview(resource,targets);stopMotion();return}
  if(t-task.last>=42){paintPreview(resource,targets,(t-start)/1700);task.last=t}
  task.frame=requestAnimationFrame(frame);
 }
 task.frame=requestAnimationFrame(frame);
}
function element(tag,text,className){
 const node=document.createElement(tag);
 if(text)node.textContent=text;
 if(className)node.className=className;
 return node;
}
function variantChoices(a){
 const choices=[];
 const options=a.variants.options.length?a.variants.options:[{}];
 for(const o of options)choices.push({o,label:Object.entries(o).map(([k,v])=>k+' '+v).join(' · ')||'Default'});
 for(const [key,p] of Object.entries(a.parameters)){
  for(const value of p.values||p.samples||[]){
   if(JSON.stringify(value)===JSON.stringify(p.default)||value===null)continue;
   if(!choices.some(c=>canonicalArtworkOptions(c.o)===canonicalArtworkOptions({[key]:value})))
    choices.push({o:{[key]:value},label:key+' '+value});
  }
 }
 if(a.variants.count>1&&a.type!=='assembly')
  for(let v=0;v<a.variants.count;v++)choices.push({o:{v},label:'Paint variation '+(v+1)});
 return choices;
}
function makeCard(a){
 const article=element('article'),head=element('header'),previews=element('div',null,'pair'),info=element('div',null,'info');
 head.append(element('h3',a.name),element('code',a.id));
 const [w,h]=a.dimensions;
 const targets=profiles.map(profile=>{
  const fig=element('figure'),canvas=element('canvas');
  canvas.width=240;canvas.height=Math.max(110,Math.min(225,Math.round(240*Math.max(104,h+33)/Math.max(132,w+40))));
  canvas.setAttribute('aria-label',a.name+' in '+profile.name.toLowerCase());
  fig.append(canvas,element('figcaption',profile.name));previews.append(fig);return canvas;
 });
 const controls=element('div',null,'controls'),choices=variantChoices(a);
 let option=0;
 function refresh(){
  stopMotion();
  const p=previewResource(a,choices[option].o);
  try{paintPreview(p,targets)}finally{releasePreview(p)}
 }
 if(choices.length>1){
  const label=element('label','Variant'),select=element('select');
  select.setAttribute('aria-label',a.name+' variant');
  choices.forEach(({label},i)=>{const opt=element('option',label);opt.value=i;select.append(opt)});
  select.onchange=()=>{option=Number(select.value);refresh()};label.append(select);controls.append(label);
 }
 if(a.components.some(c=>!['static','still','replace'].includes(c.motion))){
  const b=element('button','Preview motion');b.type='button';b.setAttribute('aria-pressed','false');
  b.onclick=()=>animatePreview(a,choices[option].o,targets,b);controls.append(b);
 }
 const details=element('details');details.append(element('summary','Placement and components'),element('p',a.placement));
 if(a.components.length)details.append(element('p',a.components.map(p=>p.id+' ('+p.motion+')').join(' · ')));
 info.append(element('p',w+' × '+h+' units · '+(w/60).toFixed(1)+' × '+(h/60).toFixed(1)+' squares','muted'),
   element('p',a.description),controls,details);
 article.append(head,previews,info);articles.append(article);refresh();
}
const torch=1;
function stageScene(info){
 const {w,h,paint,lamps,extra}=info;
 FW=w;FH=h;const before=Q;Q=1;
 try{
  const L=layer(w,h);L.reuse=true;reseed(43);paint(L);
  const gpuImage=sprite(L),target=element('canvas');
  target.width=Math.min(w,1050);target.height=Math.round(target.width*h/w);
  prepareFrame(w,h,target.width,target.height);
  for(const [x,y,z,r,c=[1,.63,.38],k=1.7] of lamps||[])light(x,y,z,r,c,k);
  extra?.();beginLit(.85,info.ambient||[.64,.61,.65]);
  draw(gpuImage,0,0,w,h);target.getContext('2d').drawImage(gpu,0,0);freeSprite(gpuImage);
  return target;
 }finally{Q=before}
}
/* painted scenes are kept, and the ones next to the open one are painted while the page is idle */
const sceneShots=new Map();let sceneTurn=0;
function sceneShot(s){let c=sceneShots.get(s.name);if(!c)sceneShots.set(s.name,c=stageScene(s));return c}
function prepareNeighbours(list){
 const turn=++sceneTurn,wanted=[galleryPage+1,galleryPage-1].filter(i=>list[i]&&!sceneShots.has(list[i].name)),idle=window.requestIdleCallback||(f=>setTimeout(f,200));
 const next=()=>{const i=wanted.shift();if(i===undefined)return;setTimeout(()=>idle(()=>{if(turn!==sceneTurn||!showingScenes)return;sceneShot(list[i]);next()}),350)};next();
}
function overlay(L,id,part,x,y,o={}){
 const p=assetSprite(id,part,o)(),w=p.a.canvas.width/Q,h=p.a.canvas.height/Q;
 at(L,x,y,()=>{L.a.drawImage(p.a.canvas,-w/2,-h/2,w,h);L.m.drawImage(p.m.canvas,-w/2,-h/2,w,h)},o.rot||0,o.scale||1);
}
function sceneList(){
 const assemble=(L,id,x,y,variant=0,o={})=>{
  const a=entries.get(id);
  at(L,x,y,()=>{for(const p of a.components)paintAssetPart(L,id,p.id,p.offset[0],p.offset[1],{variant:a.parameters.variant.values[variant]})},o.rot||0,o.scale||1);
 };
 return [
  ...Object.values(BankScenes).map(s=>({name:s.name,w:s.size[0],h:s.size[1],lamps:s.lamps,paint:L=>s.paint(L,(...args)=>assemble(L,...args))})),
  ...SCENIC_SCENES.map(s=>({name:s.name.replace(/^Scene: /,''),w:W,h:H,ambient:s.ambient,extra:()=>s.lights?.(),
   paint(L){s.paint(L);for(const [id,x,y,o={}] of s.items){place(L,id,x,y,o);
    for(const p of entries.get(id)?.components||[]){
     const [px,py]=p.offset,r=o.rot||0,k=o.scale||1;
     overlay(L,id,p.id,x+k*(px*Math.cos(r)-py*Math.sin(r)),y+k*(px*Math.sin(r)+py*Math.cos(r)),o);
    }
   }s.after?.(L)},
   lamps:s.items.filter(([id])=>ASSET_FIXTURES.has(id)).slice(0,18).map(([,x,y])=>[x,y,90,210])})),
  ...FurnishedScenes.map(s=>({name:s.name,w:W,h:H,ambient:s.ambient,
   paint(L){s.paint(L);finishDemo(L,s)},extra:()=>s.environmentLights()}))
 ];
}
function finishDemo(L,s){
 if(s.id==='demo-woodland-camp'){
  for(const [x,y,rot,style] of [[520,340,.12,'crimson'],[460,615,-.08,'olive'],[640,785,-.28,'patched']])overlay(L,'militaryTent','tentCanopySprite',x,y,{rot,style});
 }else if(s.id==='scene-alchemy'){
  overlay(L,'cauldronBase','brewDiscSprite',960,540);
  overlay(L,'cauldronBase','cauldronRimSprite',960,540);
 }
}
function renderGallery(){
 stopMotion();articles.replaceChildren();$('pages').replaceChildren();
 if(showingScenes){
  const list=sceneList(),s=list[Math.min(galleryPage,list.length-1)];
  $('heading').textContent='Furnished scenes';$('count').textContent=list.length+' scenes';
  const article=element('article',null,'scene'),head=element('header');
  const chooser=element('select');chooser.setAttribute('aria-label','Furnished scene');
  list.forEach((spec,i)=>{const option=element('option',spec.name);option.value=i;chooser.append(option)});
  chooser.value=galleryPage;chooser.onchange=()=>{galleryPage=Number(chooser.value);renderGallery()};
  head.append(element('h3',s.name),chooser);article.append(head);articles.append(article);
  if(sceneShots.has(s.name)){article.append(sceneShot(s));prepareNeighbours(list)}
  else{
   const wait=element('p','Painting this scene…','muted'),turn=++sceneTurn;article.append(wait);
   requestAnimationFrame(()=>setTimeout(()=>{if(turn!==sceneTurn||!showingScenes)return;wait.replaceWith(sceneShot(s));prepareNeighbours(list)}));
  }
  pages(list.length);
  return;
 }
 const query=$('search').value.trim(),[kind,...rest]=$('category').value.split(':'),chosen=rest.join(':'),category=kind==='category'?chosen:'',place=kind==='setting'?new Set(SEARCH.settings[chosen].assets.split(' ')):null;
 const found=query?searchAssets(CATALOG,SEARCH,query).hits:null,strong=found?.filter(h=>h.score>=6)||[],asked=Math.max(0,...strong.map(h=>h.n));
 const matches=(found?(strong.length?strong.filter(h=>h.n===asked):found).map(h=>h.a):CATALOG).filter(a=>(!category||a.category===category)&&(!place||place.has(a.id)));
 $('heading').textContent=chosen||'All artwork';$('count').textContent=matches.length+' assets · 60 units per 5 ft';
 for(const a of matches.slice(galleryPage*PAGE,(galleryPage+1)*PAGE))makeCard(a);
 if(!matches.length)articles.append(element('p','No matching assets.'));
 pages(Math.ceil(matches.length/PAGE));
}
function pages(count){
 if(count<=1)return;
 for(const [label,delta] of [['Previous',-1],['Next',1]]){
  if(delta===1)$('pages').append(element('span',(galleryPage+1)+' / '+count));
  const button=element('button',label);button.disabled=galleryPage+delta<0||galleryPage+delta>=count;
  button.onclick=()=>{galleryPage+=delta;renderGallery();window.scrollTo(0,0)};$('pages').append(button);
 }
}
for(const [label,value] of [['All artwork',''],...Object.keys(SEARCH.settings).sort().map(s=>['For: '+s,'setting:'+s]),...categoryNames.map(s=>[s,'category:'+s])]){
 const option=element('option',label);option.value=value;$('category').append(option);
}
function activateAssets(){showingScenes=false;galleryPage=0;$('scenes').setAttribute('aria-pressed','false');renderGallery()}
$('search').oninput=activateAssets;$('category').onchange=activateAssets;
$('scenes').onclick=()=>{showingScenes=!showingScenes;galleryPage=0;$('scenes').setAttribute('aria-pressed',showingScenes);renderGallery()};
if(!gl){$('count').textContent='WebGL is required for material previews.'}
else{setupGL();P1=prog(PRE.P1);renderGallery();galleryReady=true}

