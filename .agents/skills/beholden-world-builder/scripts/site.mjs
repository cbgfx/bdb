// What stands where on every floor of a map, read from its own files: room.json AND the art scripts.
// The art scripts run here on a canvas that draws nothing, so this takes a second and sees every house, stair, road and wall a script paints.
//   node site.mjs <dungeon-folder>      prints it
// check-layout.mjs judges it.
import path from 'node:path';import vm from 'node:vm';import {fileURLToPath,pathToFileURL} from 'node:url';
import {captureBuild} from './build.mjs';

/* a 2D context that only keeps its transform */
class Matrix{
 constructor(m=[1,0,0,1,0,0]){[this.a,this.b,this.c,this.d,this.e,this.f]=m}
 multiply(o){return new Matrix([this.a*o.a+this.c*o.b,this.b*o.a+this.d*o.b,this.a*o.c+this.c*o.d,this.b*o.c+this.d*o.d,this.a*o.e+this.c*o.f+this.e,this.b*o.e+this.d*o.f+this.f])}
 translate(x,y=0){return this.multiply(new Matrix([1,0,0,1,x,y]))}
 scale(x,y=x){return this.multiply(new Matrix([x,0,0,y,0,0]))}
 rotate(deg){const r=deg*Math.PI/180;return this.multiply(new Matrix([Math.cos(r),Math.sin(r),-Math.sin(r),Math.cos(r),0,0]))}
 inverse(){const k=this.a*this.d-this.b*this.c||1;return new Matrix([this.d/k,-this.b/k,-this.c/k,this.a/k,(this.c*this.f-this.d*this.e)/k,(this.b*this.e-this.a*this.f)/k])}
 transformPoint({x=0,y=0}){return{x:this.a*x+this.c*y+this.e,y:this.b*x+this.d*y+this.f}}
}
const nothing=()=>undefined;
function context(canvas){
 let m=new Matrix();const stack=[],own={canvas,save(){stack.push(m)},restore(){m=stack.pop()||m},getTransform:()=>m,setTransform(...a){m=a.length>1?new Matrix(a):new Matrix(a[0]?[a[0].a,a[0].b,a[0].c,a[0].d,a[0].e,a[0].f]:undefined)},resetTransform(){m=new Matrix()},
  translate(x,y){m=m.translate(x,y)},scale(x,y){m=m.scale(x,y)},rotate(r){m=m.rotate(r*180/Math.PI)},transform(...a){m=m.multiply(new Matrix(a))},
  measureText:t=>({width:String(t).length*7,actualBoundingBoxAscent:8,actualBoundingBoxDescent:2}),getImageData:(x,y,w,h)=>({width:w,height:h,data:new Uint8ClampedArray(4*Math.max(1,w*h))}),createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(4*w*h)}),
  createLinearGradient:()=>({addColorStop:nothing}),createRadialGradient:()=>({addColorStop:nothing}),createConicGradient:()=>({addColorStop:nothing}),createPattern:()=>({setTransform:nothing}),isPointInPath:()=>false,isPointInStroke:()=>false,getLineDash:()=>[]};
 return new Proxy(own,{get:(o,k)=>k in o?o[k]:nothing,set:(o,k,v)=>{o[k]=v;return true}});
}
const canvas=(w=1,h=1)=>{const c={width:w,height:h,style:{},getContext:()=>c.ctx??=context(c),addEventListener:nothing};return c};
class Path{constructor(){return new Proxy(this,{get:(o,k)=>k in o?o[k]:nothing})}}

/* runs inside the map's own scope, after the engine, the library and the map's library.js. Painters that place something
   note it instead of painting; ground is only noted; everything else runs as written */
const RECORD=`
;const __notes=[];let __quiet=0;
const __m=L=>{const t=L.a.getTransform();return[t.a,t.b,t.c,t.d,t.e,t.f]};
const __note=(L,kind,name,data)=>{if(!__quiet)__notes.push({kind,name,m:__m(L),...data})};
const __straight=v=>JSON.parse(JSON.stringify(v??{},(k,x)=>typeof x==='function'?undefined:x));
Q=1;
const __wrong=[];{const real=place;place=(L,name,x,y,o={},...more)=>{if(!PROPS[name])return real(L,name,x,y,o);if(more.length||typeof o!=='object'||o===null){try{real(L,name,x,y,o,...more)}catch(e){__wrong.push(e.message)}o={...(typeof o==='object'?o:{}),rot:typeof o==='number'?o:more.find(v=>typeof v==='number')}}__note(L,'prop',name,{x,y,o:__straight(o)})}}
stamp=(L,name,x,y,o={})=>__note(L,'prop',name,{x,y,o:__straight(o)});
if(typeof paintAssetPart==='function')paintAssetPart=(L,id,part,x,y,o={})=>__note(L,'part',id,{part,x,y,o:__straight(o)});
stairs=(L,x,y,w=116,n=5)=>__note(L,'stair','stairs',{x,y,w,h:n*24,foot:1});
stairRun=(L,x,y,w=80,n=8,o={})=>__note(L,'stair','stairRun',{x,y,w,h:n*(o.tread||24),down:!!o.down});
{const real=dirtPath;dirtPath=(L,pts,o={})=>__note(L,'road','dirtPath',{pts:chaikin(pts,4),w:o.w||84})}
if(typeof snowPath==='function')snowPath=(L,pts,o={})=>__note(L,'road','snowPath',{pts:chaikin(pts,4),w:o.w||84});
{const real=castleWall;castleWall=(L,a,b,o={})=>__note(L,'mass','castleWall',{a,b,w:o.w||110})}
castleTower=(L,x,y,r=90)=>__note(L,'mass','castleTower',{x,y,r});
castlePier=(L,x,y,w=60,h=60)=>__note(L,'mass','castlePier',{x,y,w,h});
thatchRoof=(L,...a)=>__note(L,'roof','thatchRoof',{args:__straight(a)});
flagstones=(L,p,o={})=>__note(L,'paving','flagstones',{x:o.x??0,y:o.y??0,w:o.w??FW,h:o.h??FH});
cobbles=(L,p,o={})=>__note(L,'paving','cobbles',{x:o.x??0,y:o.y??0,w:o.w??FW,h:o.h??FH});
planks=meadow=leafLitter=caveGround=boulders=liquidGround=ringTiles=nothing;
occludeRun=(pts,closed)=>{if(!__quiet)__notes.push({kind:'wall',name:'wall',m:[1,0,0,1,0,0],pts:__straight(pts),closed:!!closed})};
street=(L,roads,o)=>{for(const r of roads)__note(L,'road',r.surface==='none'?'square edge':'street',{pts:chaikin(r.pts,4),w:r.w||120})};
`;
export function readSite(dir){
 const bundle=captureBuild(dir),{adventure,framework,artworkLib}=bundle;if(!adventure)return null;
 const page={document:{createElement:()=>canvas(),getElementById:()=>canvas(),addEventListener:nothing,querySelector:()=>null,documentElement:{style:{}}},Path2D:Path,DOMMatrix:Matrix,OffscreenCanvas:function(w,h){return canvas(w,h)},
  performance:{now:()=>0},navigator:{},localStorage:{getItem:()=>null,setItem:nothing},console:{log:nothing,warn:nothing,error:nothing,info:nothing},setTimeout:nothing,clearTimeout:nothing,requestAnimationFrame:nothing,cancelAnimationFrame:nothing,addEventListener:nothing,nothing,crypto:{},URL,TextEncoder,TextDecoder,Image:function(){},structuredClone};
 page.window=page.self=page;const scope=vm.createContext(page),problems=[];
 const n=framework.engine,lib=[n[0],n[1],n[2],n[3],...n.filter(s=>artLike(s,n))];
 vm.runInContext(['const $=()=>document.getElementById();let scene=null,SCENES=[],now=0,torch=1,CFG={},DATA={},S={},ALL={},anim={},IMG={},room={};',...lib,...artworkLib,RECORD].join('\n;'),scope,{filename:'map library'});
 const floors=adventure.floors.map(f=>{
  const meta=adventure.cfg.floors.find(x=>x.id===f.id),[w,h]=meta.size;let notes=[];
  scope.__run={w,h};vm.runInContext('FW=__run.w;FH=__run.h;__notes.length=0;SIGHT.rec=true',scope);
  for(const p of f.parts){
   const from=vm.runInContext('__notes.length',scope);scope.__data=structuredClone(p.data);scope.__seed=p.seed;
   try{vm.runInContext(`(()=>{const L=layer(1,1);L.reuse=true;reseed(__seed);const g=(function*(L,data){const CFG=undefined,room=undefined,scene=undefined,S=undefined,ALL=undefined,DATA=undefined,anim=undefined,IMG=undefined;\n${p.code}\n})(L,__data);for(const x of g);})()`,scope,{timeout:20000,filename:p.id})}
   catch(e){problems.push(`${p.id}: the layout check cannot run this art script (${String(e.message).split('\n')[0]})`)}
   for(const w of JSON.parse(vm.runInContext('JSON.stringify(__wrong.splice(0))',scope)))problems.push(`${p.id}: ${w}`);
   vm.runInContext(`for(let i=${from};i<__notes.length;i++)__notes[i].source=${JSON.stringify(p.id)}`,scope);
  }
  notes=JSON.parse(vm.runInContext('JSON.stringify(__notes)',scope));
  return{id:f.id,name:meta.name||f.id,w,h,notes};
 });
 return{floors,rooms:adventure.logic.map(r=>r.room),links:adventure.logic.flatMap(r=>Object.values(r.links)),problems};
}
/* the engine files a painter can need: light, sight and sky for constants, and the library */
const artLike=(s,all)=>{const i=all.indexOf(s);return i>3&&!/^\s*const CANONICAL_SPELLS/.test(s)&&!/function (?:loadRoom|drawSpells|drawDM|sceneLevel|mapNotes|tripTools|exportSave|tileLevel|releaseDecodedImage|hasPreparedArtwork)\b/.test(s)&&!/TRIP_TOOLS\s*=/.test(s)};
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const s=readSite(path.resolve(process.argv[2]||'.'));if(!s){console.log('An old single-file dungeon: nothing to read');process.exit(0)}
 for(const f of s.floors){console.log(`\n${f.id} ${f.w} x ${f.h}`);const c={};for(const n of f.notes)(c[n.kind+' '+n.name]??=[]).push(`(${n.x??''}${n.y!==undefined?', '+n.y:''})`);for(const[k,v]of Object.entries(c))console.log(' ',v.length,k,v.slice(0,6).join(' ').replaceAll('()',''))}
 for(const p of s.problems)console.log('PROBLEM '+p);
}
