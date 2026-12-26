import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build,artworkSources} from './build.mjs';
import {buildGallery,manifest,search,validateManifest} from './asset-gallery.mjs';
import {searchAssets} from './asset-search.mjs';
import {launch} from './browser.mjs';
import {testArtifacts} from './test-artifacts.mjs';

const out=testArtifacts('canonical-artwork');
console.log('Artifacts:',out);
const summary=validateManifest();
// the gallery page loads the review scripts after the library: a name both declare would show the wrong artwork
const declared=file=>[...fs.readFileSync(new URL('../library/'+file,import.meta.url),'utf8').matchAll(/^(?:function\*? +|const +|let +)([A-Za-z0-9_]+)/gm)].map(m=>m[1]);
const library=new Set(['architecture','countryside','food','inked','liquids','mechanisms','props'].flatMap(f=>declared(f+'.js')));
assert.deepEqual(['demo-scenes','gallery'].flatMap(f=>declared('review/'+f+'.js')).filter(n=>library.has(n)),[]);
const control=manifest.assets[0];
manifest.assets.push(control);
try{assert.throws(validateManifest,/Duplicate or invalid asset ID/)}finally{manifest.assets.pop()}
const dimensions=control.dimensions;
control.dimensions=[0,60];
try{assert.throws(validateManifest,/Invalid asset/)}finally{control.dimensions=dimensions}
const optional=manifest.assets.find(a=>a.type==='prop');
const deps=manifest.modules[optional.module],saved=manifest.assets.filter(a=>a.module===optional.module);
manifest.modules[optional.module]=[...deps,'missing-asset-dependency'];
for(const a of saved)a.dependencies=manifest.modules[optional.module];
try{
 assert.throws(validateManifest,/Missing dependency/);
}finally{
 manifest.modules[optional.module]=deps;
 for(const a of saved)a.dependencies=deps;
}
assert.throws(()=>artworkSources(['not-an-artwork-module']),/Unknown/);
assert.throws(()=>artworkSources(['../paint']),/Unknown/);
const selected=artworkSources(['barredGate','magicLamp','militaryTent']).join('\n');
assert.match(selected,/define\('doors','barredGate'/);
assert.match(selected,/const ARC=/);
assert.doesNotMatch(selected,/PROPS\.tavernCounter/);
assert.deepEqual(artworkSources(['stairs']),[]);
assert.deepEqual(artworkSources(['codex.barred-gate']),artworkSources(['barredGate']));
assert.match(artworkSources(['alchemistBench']).join('\n'),/PROPS\.openBook\s*=/);
const find=(q,n=1)=>searchAssets(manifest.assets,search,q).hits.slice(0,n).map(h=>h.a.id),strong=q=>searchAssets(manifest.assets,search,q).hits.filter(h=>h.score>=6).map(h=>h.a.id);
assert.deepEqual(find('gears',2).includes('gear'),true);
assert.ok(strong('carpet').includes('rug')&&strong('throne')[0]==='throne');
assert.deepEqual(find('ship wheel'),['shipHelm']);
assert.ok(!strong('ice').includes('diceCards')&&!strong('cart').includes('ingotStack'),'whole words, not pieces of words');
assert.deepEqual(searchAssets(manifest.assets,search,'Throne Room').settings,['throne room']);
assert.ok(strong('jail').includes('ironCage')&&strong('jail').includes('bedroll'),'a setting brings what suits it');
assert.deepEqual(find('zzz'),[]);
console.log('PASS asset search');
const {output,bytes}=buildGallery(path.join(out,'gallery.html'));
const report={...summary,galleryBytes:bytes};
const d=await launch(output,{ready:'galleryReady',shots:out,width:1440,height:1000});
try{
 report.cold=await d.ev('({cards:document.querySelectorAll("article").length,sets:REUSE.sets.size,made:REUSE.made,bytes:REUSE.bytes,ms:REUSE.ms})');
 assert.equal(report.cold.cards,9);
 assert.ok(report.cold.sets<=18 && report.cold.made<30,JSON.stringify(report.cold));
 await d.shot('gallery');
 const params=await d.ev(`(()=>{
  const run=(name,o)=>assetOptions(ASSET_CATALOG.get(name),o);
  const jar=REUSE.kinds.reagentJar;
  const messages=[],warn=console.warn;
  try{
   console.warn=s=>messages.push(s);
   const bad=run('militaryTent',{style:'invalid finish',unknown:2});
   const count=run('pricketStand',{lit:11});
   run('pricketStand',{lit:11});
   const old=assetSprite('barred-gate','grill')();
   const now=assetSprite('barredGate','grill')();
   return {radius:run('reagentJar',{r:31.25}).r,scale:jar.size({r:31.25}),
    sameSet:keyOf(jar,'reagentJar',{r:31.25})===keyOf(jar,'reagentJar',{}),
    width:run('tavernCounter',{w:193.5}).w,lit:run('pricketStand',{lit:5}).lit,
    boolean:run('wovenBasket',{lidded:false}).lidded,badStyle:bad.style,badLit:count.lit,
    alias:old.a.canvas.width===now.a.canvas.width,messages};
  }finally{console.warn=warn}
 })()`);
 assert.deepEqual({...params,messages:undefined},{radius:31.25,scale:2.5,sameSet:true,width:193.5,lit:5,boolean:false,
  badStyle:'undyed',badLit:6,alias:true,messages:undefined});
 assert.equal(params.messages.length,3);
 assert.match(params.messages.join('\n'),/militaryTent\.style/);
 assert.match(params.messages.join('\n'),/unsupported option "unknown"/);
 assert.match(params.messages.join('\n'),/pricketStand\.lit.*integer from 0 to 10/);
 const checked=await d.ev(`(()=>{
  const errors=[],stats={layers:0,generated:0,lowAlignment:[]};
  const pixels=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  const hash=d=>d.reduce((h,v)=>Math.imul(h^v,16777619),2166136261)>>>0;
  function paired(a,m,label,shadow){
   if(a.width!==m.width||a.height!==m.height){errors.push(label+' size');return;}
   const A=pixels(a),M=pixels(m);
   let colour=0,material=0,both=0;
   for(let i=3;i<A.length;i+=4){
    if(A[i]>=12)colour++;
    if(M[i]>=12)material++;
    if(A[i]>=12&&M[i]>=12)both++;
   }
   if(shadow){if(colour||material||!pixels(shadow).some((v,i)=>i%4===3&&v>=12))errors.push(label+' expected a separate shadow');return [hash(pixels(shadow)),0]}
   if(!colour||!material||!both)errors.push(label+' empty colour/material intersection');
   const overlap=both/Math.max(1,material);
   if(overlap<.45)stats.lowAlignment.push([label,Number(overlap.toFixed(2))]);
   stats.layers++;
   return [hash(A),hash(M)];
  }
  // a colour the browser rejects is ignored without an error, and the stroke takes whatever colour came before it
  let painting='';const context=CanvasRenderingContext2D.prototype,setters=['fillStyle','strokeStyle','shadowColor'].map(name=>[name,Object.getOwnPropertyDescriptor(context,name)]);
  for(const [name,own] of setters)Object.defineProperty(context,name,{...own,set(v){
   if(typeof v==='string'){own.set.call(this,'#010203');const none=own.get.call(this);own.set.call(this,v);if(own.get.call(this)===none&&!/^#010203$/i.test(v))errors.push(painting+' bad '+name+' '+v);return}
   own.set.call(this,v);
  }});
  const before=REUSE.made;
  for(const a of CATALOG){
   painting=a.id;
   try{
    if(a.type==='prop'){
     const K=REUSE.kinds[a.id];
     const opts=variantChoices(a).map(c=>c.o).filter(o=>o.v===undefined);
     for(const o of opts){
      const index=K.n-1;
      const v=variant(a.id,o,index);
      const second=variant(a.id,{...o,rot:1,v:index},index);
      if(v!==second)errors.push(a.id+' placement changed identity');
      paired(v.a,v.m,a.id,a.baseRole==='shadow'?v.s:null);
     }
     const key=keyOf(K,a.id,{});
     REUSE.sets.delete(key);   // two fresh paintings, each read once: Chrome rounds translucent pixels differently on a second read of one canvas
     const v=variant(a.id,{},0),h=paired(v.a,v.m,a.id+' deterministic',a.baseRole==='shadow'?v.s:null);
     REUSE.sets.delete(key);
     reseed(994);
     const fresh=variant(a.id,{},0);
     const f=a.baseRole==='shadow'?[hash(pixels(fresh.s)),0]:[hash(pixels(fresh.a)),hash(pixels(fresh.m))];
     if(seed!==994||h[0]!==f[0]||h[1]!==f[1])errors.push(a.id+' deterministic');
    }
    for(const c of a.components){
     const o=a.variants.options.at(-1)||{};
     const f=assetSprite(a.id,c.id,o),s=f(),t=f();
     const h=paired(s.a.canvas,s.m.canvas,a.id+'.'+c.id);
     if(h[0]!==hash(pixels(t.a.canvas))||h[1]!==hash(pixels(t.m.canvas)))errors.push(a.id+'.'+c.id+' deterministic');
    }
    const resource=previewResource(a);releasePreview(resource);
    if(a.type.startsWith('legacy-')){
     for(const {o} of variantChoices(a).slice(1)){
      const sample=previewResource(a,o);releasePreview(sample);
     }
    }
   }catch(e){errors.push(a.id+' '+e.message)}
  }
  stats.generated=REUSE.made-before;
  for(const [name,own] of setters)Object.defineProperty(context,name,own);
  return {errors,...stats,residentBytes:REUSE.bytes,residentEntries:REUSE.resident.size,budget:REUSE.budget,limit:REUSE.limit};
 })()`);
 console.log('Layer checks',JSON.stringify(checked));
 assert.deepEqual(checked.errors,[]);
 assert.ok(checked.residentBytes<=checked.budget&&checked.residentEntries<=checked.limit);
 report.artwork=checked;
 assert.equal(await d.ev(`(()=>{
  $('search').value='portcullis';$('search').dispatchEvent(new Event('input'));
  return articles.children.length===1&&articles.innerText.includes('portcullis');
 })()`),true);
 assert.equal(await d.ev(`(()=>{const pick=(q,c)=>{$('search').value=q;$('category').value=c;$('category').dispatchEvent(new Event('change'));return parseInt($('count').textContent)};
  const prison=pick('','setting:prison'),bench=pick('bench','setting:prison'),lights=pick('','category:Lighting fixtures');pick('portcullis','');
  return prison>10&&bench===1&&lights>5;
 })()`),true);
 await d.ev(`document.querySelector('.controls button').click()`);
 await d.sleep(750);await d.shot('portcullis-motion');
 assert.equal(await d.ev('!!animation'),true);
 await d.ev('stopMotion()');
 const scenes=await d.ev('sceneList().map(s=>s.name)');
 for(let i=0;i<scenes.length;i++){
  await d.ev(`showingScenes=true;galleryPage=${i};renderGallery()`);
  await d.shot('scene-'+(i+1));
 }
 assert.ok(d.requests.every(u=>u.startsWith('file:')||u.startsWith('data:')));
 assert.deepEqual(d.errors,[]);
 report.scenes=scenes;
}finally{await d.close()}

const fixture=path.join(out,'fixture');fs.mkdirSync(fixture);
fs.writeFileSync(path.join(fixture,'artwork.json'),JSON.stringify(['barredGate','militaryTent','magicLamp']));
fs.writeFileSync(path.join(fixture,'dungeon.js'),`
Dungeon({id:'canonical-artwork-fixture',title:'Canonical artwork fixture',
 floors:[{id:'whole'},{id:'tiled',size:[2280,1140]}],
 rooms:[...['whole','tiled'].map(id=>({id,name:id,floor:id,
  state:()=>({open:false}),enter(){anim.angle=0},
  paint(L){
   fill(L,box(0,0,FW,FH),'#42414c',mat(144));
   paintAssetPart(L,'barredGate','jamb',960,540,{variant:'oxidized iron'});
   place(L,'tentPitch',730,520);
   place(L,'magicLamp',1100,525);
  },
  sprites:{grill:assetSprite('barredGate','grill',{variant:'oxidized iron'}),canopy:assetSprite('militaryTent','tentCanopySprite',{style:'patched'})},
  hits:()=>[{id:'gate',x:960,y:540,r:56,click(){S.open=!S.open;save()}}],
  animating(){return Math.abs(anim.angle-(S.open?-.8:0))>.002},
  update(t,dt){anim.angle=approach(anim.angle,S.open?-.8:0,12,dt)},
  draw(){const p=-25,a=anim.angle;put('grill',960+p-p*Math.cos(a),540-p*Math.sin(a),{rot:a});put('canopy',730,520)},
  environmentLights(){light(900,540,100,400,[1,.71,.48],1.7,true)}
 }))]
});`);
const fixtureBuild=build(fixture);
const runtime=await launch(fixtureBuild.out,{shots:out,width:1280,height:720});
try{
 assert.equal(await runtime.ev('!TILES.on&&gl.isTexture(IMG.grill.m)&&!Object.hasOwn(PROPS,"tavernCounter")'),true);
 const diagnostics=await runtime.ev(`(()=>['barredGate','missingProp'].map(id=>{
  try{place(layer(1,1),id,0,0)}catch(e){return e.message}
 }))()`);
 assert.match(diagnostics[0],/No prop called barredGate.*assembly.*paintAssetPart.*Parts:/);
 assert.match(diagnostics[1],/No prop called missingProp.*artwork.json/);
 assert.deepEqual(await runtime.ev(`[
  dmWhere({name:'Temple',level:-1}),dmWhere({name:'Temple',level:-1,where:'another plane'}),
  dmWhere({name:'Temple',level:-1,where:''}),dmWhere({name:'Tower',level:1})
 ]`),['Temple (underground)','Temple (another plane)','Temple','Tower']);
 await runtime.tap('gate');assert.equal((await runtime.state()).open,true);
 assert.ok((await runtime.idle()).still);
 await runtime.shot('whole-door-open');
 await runtime.ev("goTo('tiled');Object.assign(view,{z:4,cx:960,cy:540});viewChanged()");
 await runtime.ev("new Promise((ok,no)=>{const end=performance.now()+15000;(function poll(){if(TILES.map.size)ok();else if(performance.now()>end)no(Error('No tiles generated'));else setTimeout(poll,50)})()})");
 await runtime.tap('gate');assert.equal((await runtime.state()).open,true);
 assert.ok((await runtime.idle()).still);
 await runtime.shot('tiled-door-open');
 assert.equal(await runtime.ev('TILES.on&&TILES.bytes<=TILES.budget&&SCENE_ART.bytes<=SCENE_ART.budget'),true);
 const external=runtime.requests.filter(u=>!u.startsWith('file:')&&!u.startsWith('data:')&&!u.startsWith('blob:null/'));
 assert.deepEqual(external,[],'the offline file may load its local artwork worker without external requests');
 assert.deepEqual(runtime.errors,[]);
 report.fixture={bytes:fixtureBuild.bytes,sceneBytes:await runtime.ev('SCENE_ART.bytes'),tileBytes:await runtime.ev('TILES.bytes')};
}finally{await runtime.close()}
report.categories=Object.fromEntries([...new Set(manifest.assets.map(a=>a.category))].map(category=>[category,manifest.assets.filter(a=>a.category===category).length]));
fs.writeFileSync(path.join(out,'measurements.json'),JSON.stringify(report,null,2)+'\n');
console.log('PASS canonical artwork',JSON.stringify(report));

