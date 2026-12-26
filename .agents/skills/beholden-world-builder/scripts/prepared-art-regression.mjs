import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {bakeOptions} from './build.mjs';
import {launch} from './browser.mjs';
import {testArtifacts} from './test-artifacts.mjs';

const here=path.dirname(fileURLToPath(import.meta.url));
const shots=testArtifacts('prepared-art');
const dir=path.join(shots,'source'),out=path.join(shots,'baked.html');
fs.mkdirSync(dir);
fs.copyFileSync(path.join(here,'fixtures/prepared-art.js'),path.join(dir,'dungeon.js'));
assert.deepEqual(bakeOptions([]),{quality:.78,bakeTiles:true,allLevels:false});
assert.deepEqual(bakeOptions(['--overview-only','--quality=0','--all-levels']),{quality:0,bakeTiles:false,allLevels:true});
assert.equal(bakeOptions(['--quality=1']).quality,1);
for(const cli of ['build']){
 for(const args of [['--quality'],['--quality='],['--quality=Infinity'],['--quality=NaN'],['--quality=-0.1'],['--quality=1.01'],['--quality=0.8=0'],['--quality=.8','--quality=.9']]){
  const result=spawnSync(process.execPath,[path.join(here,cli+'.mjs'),dir,out,...args],{encoding:'utf8'});
  assert.equal(result.status,2,result.stderr);
  assert.match(result.stderr,/WebP quality/);
  assert.ok(!fs.existsSync(out));
 }
}

const overviewOut=path.join(shots,'overview-only.html');
const overviewBuild=spawnSync(process.execPath,
 [path.join(here,'build.mjs'),dir,overviewOut,'--overview-only','--quality=0.75'],
 {encoding:'utf8',timeout:140000});
assert.equal(overviewBuild.status,0,overviewBuild.stderr||overviewBuild.error?.message);
assert.match(overviewBuild.stdout,/"webp-q75":1/);
const overviewArt=JSON.parse(fs.readFileSync(overviewOut,'utf8').match(/const PREPARED_ART=(.+);/)[1]);
assert.equal(overviewArt.quality,.75);
assert.equal(overviewArt.tilesBaked,false);
assert.deepEqual(overviewArt.tileLevels,{});
assert.ok(!Object.keys(overviewArt.records).some(key=>key.startsWith('tile/')));

const result=spawnSync(process.execPath,[path.join(here,'build.mjs'),dir,out,'--all-levels'],{encoding:'utf8',timeout:140000});
assert.equal(result.status,0,result.stderr||result.error?.message);
const d=await launch(out,{shots,width:1024,height:512});
const keys=['closed','open','hidden','damaged'].map(id=>'sprite/main/main/layer:furniture:'+id);
try{
 assert.deepEqual(await d.ev('PREPARED_ART.tileLevels.main'),[1,2]);
 assert.equal(await d.ev('PREPARED_ART.quality'),.78);
 assert.ok(await d.ev(JSON.stringify(keys)+'.every(k=>PREPARED_ART.records[k])'));
 assert.ok(await d.ev(`(() => {
  S.opened=true;
  const visible=layerItems(room,'furniture').filter(item=>item.present);
  return visible.length===1&&visible[0].id==='open'&&!!IMG['layer:furniture:open'];
 })()`));
 await d.ev(`(() => {Object.assign(view,{cx:256,cy:128,z:2/fit});viewChanged()})()`);
 for(let i=0;i<100&&!await d.ev('TILES.map.has(tileKey(scene.id,2,0,0))&&TILES.map.has(tileKey(scene.id,2,1,0))');i++)await d.sleep(50);
 assert.ok(await d.ev('TILES.map.has(tileKey(scene.id,2,0,0))&&TILES.map.has(tileKey(scene.id,2,1,0))'));
 assert.ok(await d.ev('TILES.bytes<=TILES.budget&&SCENE_ART.bytes<=SCENE_ART.budget'));
 const fidelity=await d.ev('('+compareArtwork.toString()+')()');
 for(const [name,url] of Object.entries(fidelity.images)){
  fs.writeFileSync(path.join(shots,name+'.png'),Buffer.from(url.split(',')[1],'base64'));
 }
 delete fidelity.images;
 console.log(JSON.stringify(fidelity));
 // Floor and tile material maps are half-res WebP q82; verify dimensions and lit rendering fidelity.
 for(const m of fidelity.materials){
  assert.deepEqual(m.size,m.full.map(n=>Math.round(n/2)),'material map size');
 }
 assert.ok(fidelity.lightChanges>0);
 const baselines={terrain:[36,.988],furniture:[33,.990],vegetation:[34,.985],architecture:[36,.982]};
 for(const [name,[psnr,ssim]] of Object.entries(baselines)){
  assert.ok(fidelity.regions[name].psnr>=psnr&&fidelity.regions[name].ssim>=ssim,name);
 }
 assert.ok(fidelity.overview.psnr>=32&&fidelity.overview.ssim>=.988,'overview');
 for(const sample of fidelity.lit)assert.ok(sample.psnr>=37&&sample.ssim>=.987,'moving light');
 const {512:boundary,...nearby}=fidelity.seam;
 assert.ok(boundary-Math.max(...Object.values(nearby))<=1,'joined tile edge gradient error');
 assert.deepEqual(await d.ev('[PREPARED_STATE.paintCalls,PREPARED_STATE.spritePaintCalls,PREPARED_STATE.tilePaintCalls,PREPARED_STATE.fallbacks]'),[0,0,0,[]]);
 assert.ok(!d.requests.some(url=>/^(https?|wss?):/.test(url)));
}finally{await d.close()}

// Corrupt four distinct sprite records and use the normal startup/fallback path.
const broken=path.join(shots,'broken.html');
const html=fs.readFileSync(out,'utf8').replace(/const PREPARED_ART=(.+);/,(_,json)=>{
 const art=JSON.parse(json);
 delete art.records[keys[0]];
 art.records[keys[1]].a='data:image/webp;base64,UklGRgAAAAA=';
 art.records[keys[3]].w++;
 art.records['tile/main/2/1/0'].h++;
 return 'const PREPARED_ART='+JSON.stringify(art)+';'+`
  const originalDecode=decodePreparedImage, rejected=resolvePreparedUrl(PREPARED_ART.records[${JSON.stringify(keys[2])}].a);
  decodePreparedImage=async src=>{
   if(src===rejected)throw Error('Simulated browser decoder failure');
   return originalDecode(src);
  };
 `;
});
fs.writeFileSync(broken,html);
const failed=await launch(broken,{shots,width:1024,height:512});
try{
 const state=await failed.ev('PREPARED_STATE');
 assert.deepEqual(state.missing.map(i=>i.key),[keys[0]]);
 assert.deepEqual(Object.fromEntries(state.errors.map(i=>[i.key,i.kind])),{
  [keys[1]]:'corrupt',[keys[2]]:'decode',[keys[3]]:'metadata'
 });
 assert.equal(state.spritePaintCalls,4);
 assert.deepEqual(state.fallbacks.map(i=>i.key),keys);
 assert.equal(failed.errors.filter(e=>e.includes('BWB prepared artwork fallback for ')).length,4);
 assert.ok(await failed.openDM());
 const dm=await failed.dmEv("document.getElementById('l').textContent"),player=await failed.playerText();
 for(const key of keys){assert.ok(dm.includes(key));assert.ok(!player.includes(key))}
 await failed.ev(`(() => {Object.assign(view,{cx:256,cy:128,z:2/fit});viewChanged()})()`);
 for(let i=0;i<100&&!await failed.ev('PREPARED_STATE.tilePaintCalls');i++)await failed.sleep(50);
 const tile='tile/main/2/1/0',afterZoom=await failed.ev('PREPARED_STATE');
 assert.equal(afterZoom.tilePaintCalls,1);
 assert.deepEqual(afterZoom.errors.filter(issue=>issue.key===tile).map(issue=>issue.kind),['metadata']);
 assert.ok(!afterZoom.missing.some(issue=>issue.key===tile));
 assert.equal(failed.errors.filter(e=>e.endsWith('fallback for '+tile)).length,1);
 assert.ok((await failed.dmEv("document.getElementById('l').textContent")).includes(tile));
}finally{await failed.close()}
console.log('ALL PASS prepared artwork options, fidelity, layer variants and diagnostics in '+shots);

async function compareArtwork(){
 const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 const pixels=c=>c.getContext('2d').getImageData(0,0,c.width,c.height);
 const tileKeyAt=ix=>artworkKey('tile',scene.id,2,ix,0);
 const decoded=await Promise.all([0,1].map(ix=>readArtwork(tileKeyAt(ix))));
 const raw=decoded.map((_,ix)=>paintArea(ix*256-8,-8,272,272,2));
 const src=canvas(1024,512),baked=canvas(1024,512);
 const map=await readArtwork(sceneMapKey(scene));
 const entry=makeSceneEntry(scene);
 const overview=withSceneArt(scene,entry,true,()=>paintArea(0,0,FW,FH,entry.q,true,0));
 const decodedOverview=canvas(map.a.width,map.a.height);
 decodedOverview.getContext('2d').drawImage(map.a,0,0);
 const materials=[],checkMaterial=(source,m)=>{
  const half=canvas(m.width,m.height),stored=canvas(m.width,m.height);
  half.getContext('2d').drawImage(source,0,0,m.width,m.height);
  stored.getContext('2d').drawImage(m,0,0);
  const want=pixels(half).data,got=pixels(stored).data;
  materials.push({full:[source.width,source.height],size:[m.width,m.height],max:got.reduce((max,v,i)=>Math.max(max,Math.abs(v-want[i])),0)});
 };
 const crops={terrain:[0,240,320,250],furniture:[352,74,320,115],vegetation:[680,42,180,160],architecture:[380,265,270,220]};
 checkMaterial(overview.m.canvas,map.m);
 for(const [ix,px] of decoded.entries()){
  const copy=canvas(544,544),ctx=copy.getContext('2d');
  const material=canvas(raw[ix].m.width,raw[ix].m.height);
  material.getContext('2d').putImageData(raw[ix].m,0,0);
  checkMaterial(material,px.m);
  ctx.drawImage(px.a,0,0);
  baked.getContext('2d').drawImage(copy,16,16,512,512,512*ix,0,512,512);
  src.getContext('2d').putImageData(raw[ix].a,512*ix-16,-16,16,16,512,512);
 }
 const compare=(a,b,[x,y,w,h])=>{
  const A=a.getContext('2d').getImageData(x,y,w,h).data,B=b.getContext('2d').getImageData(x,y,w,h).data;
  let error=0,ssim=0,blocks=0;
  for(let by=0;by<h;by+=8)for(let bx=0;bx<w;bx+=8){
   let sx=0,sy=0,xx=0,yy=0,xy=0,n=0;
   for(let dy=by;dy<Math.min(by+8,h);dy++)for(let dx=bx;dx<Math.min(bx+8,w);dx++){
    const i=4*(dy*w+dx);
    for(let c=0;c<3;c++)error+=(A[i+c]-B[i+c])**2;
    const luma=p=>.2126*p[i]+.7152*p[i+1]+.0722*p[i+2],u=luma(A),v=luma(B);
    sx+=u;sy+=v;xx+=u*u;yy+=v*v;xy+=u*v;n++;
   }
   const u=sx/n,v=sy/n;
   ssim+=((2*u*v+6.5025)*(2*(xy/n-u*v)+58.5225))/((u*u+v*v+6.5025)*(xx/n-u*u+yy/n-v*v+58.5225));
   blocks++;
  }
  return {psnr:10*Math.log10(255**2/(error/(3*w*h))),ssim:ssim/blocks};
 };
 const A=pixels(src).data,B=pixels(baked).data;
 const gradientError=x=>{
  let sum=0;
  for(let y=0;y<512;y++)for(let c=0;c<3;c++){
   const i=(y*1024+x)*4+c;
   sum+=Math.abs((B[i]-B[i-4])-(A[i]-A[i-4]));
  }
  return sum/(512*3);
 };
 const seam=Object.fromEntries([480,496,512,528,544].map(x=>[x,gradientError(x)]));
 // Render both texture pairs through the same live shader and point light at two positions.
 const original=TILES.map;
 Object.assign(view,{cx:256,cy:128,z:2/fit});
 viewChanged();
 const render=(tiles,ms)=>{
  TILES.map=new Map(tiles.map((p,ix)=>[tileKey(scene.id,2,ix,0),{...p,q:2,floor:true}]));
  TILES.ver++;
  frame(ms);
  const c=canvas(1024,512);
  c.getContext('2d').drawImage(gl.canvas,0,0);
  return c;
 };
 const a=raw.map(tileSprite),b=decoded.map(tileSprite);
 const lit=[];
 for(const ms of [0,1571])lit.push([render(a,ms),render(b,ms)]);
 TILES.map=original;
 for(const sp of [...a,...b])freeSprite(sp);
 for(const p of decoded){releaseDecodedImage(p.a);releaseDecodedImage(p.m)}
 releaseDecodedImage(map.a);releaseDecodedImage(map.m);
 const full=[0,0,1024,512];
 return {
  regions:Object.fromEntries(Object.entries(crops).map(([name,crop])=>[name,compare(src,baked,crop)])),
  overview:compare(overview.a.canvas,decodedOverview,[0,0,decodedOverview.width,decodedOverview.height]),
  seam,materials,lightChanges:1-compare(lit[0][0],lit[1][0],full).ssim,
  lit:lit.map(([a,b])=>compare(a,b,full)),
  images:{'source':src.toDataURL(),'baked-colour':baked.toDataURL(),
   'lit-source':lit[1][0].toDataURL(),'lit-baked':lit[1][1].toDataURL()}
 };
}
