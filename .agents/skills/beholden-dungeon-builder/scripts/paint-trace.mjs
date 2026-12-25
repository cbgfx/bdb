/* Which code painted which picture. The sources are split into named pieces (functions, constants), the compiler page notes every
   function that runs while a picture is made, and the kept picture remembers them. A later build paints a picture again only when a
   piece it used has changed, so an edit to the DM window, a menu or another prop costs nothing.
   A picture depends on
     - the functions that ran for it, or while the page loaded;
     - the constants any of those name, and the constants those name;
     - every statement without a name, and what lies between the functions of a module (const NAME=(()=>{...})()).
   Comments never count. A source this file cannot split is one piece that every picture depends on: slower, never wrong. */
import vm from 'node:vm';
import {createHash} from 'node:crypto';
const sha=text=>createHash('sha256').update(text).digest('hex').slice(0,24);
const WORD=/[\w$]/,BEFORE_REGEX=/(?:^|[(,=:\[!&|?{};+\-*%~^<>]|\b(?:return|typeof|case|in|of|do|else|void|delete|throw|new|yield|await))$/;
/* the text twice, at the same length: code with the inside of strings, templates and patterns blotted out (mask), and with only comments blank */
function masks(text){
 const mask=text.split(''),plain=text.split('');let last='';
 const blot=(from,to,c)=>{for(let i=from;i<to;i++)if(text[i]!=='\n')mask[i]=c};
 const quoted=(i,q)=>{for(i++;i<text.length;i++){if(text[i]==='\\')i++;else if(text[i]===q)return i+1;else if(text[i]==='\n')break}throw Error('open string')};
 const template=i=>{for(i++;i<text.length;i++){if(text[i]==='\\')i++;else if(text[i]==='`')return i+1;else if(text[i]==='$'&&text[i+1]==='{')i=inner(i+2)-1}throw Error('open template')};
 const comment=i=>{const e=text[i+1]==='/'?text.indexOf('\n',i):text.indexOf('*/',i+2)+2;return e<(text[i+1]==='/'?0:i+4)?text.length:e};
 const pattern=i=>{for(let set=false,k=i+1;k<text.length;k++){const c=text[k];if(c==='\\')k++;else if(c==='\n')break;else if(set)set=c!==']';else if(c==='[')set=true;else if(c==='/'){k++;while(WORD.test(text[k]||''))k++;return k}}throw Error('open pattern')};
 const inner=i=>{let depth=0,was='';for(;i<text.length;){const c=text[i];
  if(c==='"'||c==="'"){i=quoted(i,c);was="'"}else if(c==='`'){i=template(i);was="'"}
  else if(c==='/'&&(text[i+1]==='/'||text[i+1]==='*'))i=comment(i);
  else if(c==='/'&&BEFORE_REGEX.test(was)){i=pattern(i);was="'"}
  else{if(c==='{')depth++;if(c==='}'&&!depth--)return i+1;if(!/\s/.test(c))was=(WORD.test(c)&&/\s/.test(text[i-1])?' ':'')+was.slice(-10)+c;i++}}
  throw Error('open expression')};
 for(let i=0;i<text.length;){const c=text[i];let e=0;
  if(c==='/'&&(text[i+1]==='/'||text[i+1]==='*')){e=comment(i);blot(i,e,' ');for(let k=i;k<e;k++)if(text[k]!=='\n')plain[k]=' '}
  else if(c==='"'||c==="'")e=quoted(i,c);else if(c==='`')e=template(i);else if(c==='/'&&BEFORE_REGEX.test(last))e=pattern(i);
  if(!e){if(!/\s/.test(c)){last=(last+(WORD.test(c)&&i&&/\s/.test(text[i-1])?' ':'')+c).slice(-12)}i++;continue}
  if(mask[i]!==' '){for(let k=i;k<e;k++)mask[k]=text[k]==='\n'?' ':'_';mask[i]=mask[e-1]="'";last="'"}
  i=e}
 return {mask:mask.join(''),plain:plain.join('')};
}
const OPEN=/[([{]/,CLOSE=/[)\]}]/,HEAD=/^(?:const|let|var|function|class|async\s+function)\b|^[A-Za-z_$][\w$]*(?:\.[\w$]+)?\s*[(=.]/;
/* statements between from and to, as [start,end] in order, leaving nothing out */
function statements(mask,from,to){
 const list=[];let depth=0,start=from,word='',prev='',block=false;
 const cut=end=>{if(mask.slice(start,end).trim())list.push([start,end]);start=end;word='';prev=''};
 for(let i=from;i<to;i++){const c=mask[i];
  if(!depth&&c==='\n'&&prev&&!/[(,=+\-*/?:&|.<>!]/.test(prev)){const next=mask.slice(i+1,Math.min(to,i+200)).trimStart();if(HEAD.test(next)&&!(/^(if|for|while|else|do|try)$/.test(word)&&prev!=='}'))cut(i+1);continue}
  if(/\s/.test(c))continue;
  if(!word){word=mask.slice(i,i+20).match(/^[\w$]*/)[0]||c;block=word==='function'||word==='class'||word==='async'&&/^async\s+function/.test(mask.slice(i,i+20))}
  if(OPEN.test(c))depth++;else if(CLOSE.test(c)&&--depth<0)throw Error('unbalanced');
  prev=c;
  if(!depth&&(c===';'||block&&c==='}'))cut(i+1)}
 if(depth)throw Error('unbalanced');cut(to);return list;
}
/* where the bracket that opens at i closes */
function closing(mask,i){let depth=0;for(let k=i;k<mask.length;k++){if(OPEN.test(mask[k]))depth++;else if(CLOSE.test(mask[k])&&!--depth)return k}throw Error('unbalanced')}
/* an arrow function that is the whole of mask from i to end: where a note can go, or null */
function arrow(mask,i,end){
 const s=mask.slice(i,end),m=/^\s*(?:async\s+)?/.exec(s);let k=i+m[0].length;
 if(mask[k]==='(')k=closing(mask,k)+1;else{const w=/^[A-Za-z_$][\w$]*/.exec(mask.slice(k,end));if(!w)return null;k+=w[0].length}
 const to=/^\s*=>\s*/.exec(mask.slice(k,end));if(!to)return null;k+=to[0].length;
 while(end>k&&/[\s;]/.test(mask[end-1]))end--;
 if(mask[k]==='{')return closing(mask,k)===end-1?[{at:k+1,put:n=>`__used[${n}]=1;`}]:null;
 return [{at:k,put:n=>`(__used[${n}]=1,`},{at:end,put:()=>')'}];
}
const DECLARES=/^\s*(?:const|let|var)\b/;
function names(mask,start,end){   // everything a const, let or var statement declares
 const from=start+DECLARES.exec(mask.slice(start,end))[0].length,out=[];let depth=0,at=from;
 const one=(a,b)=>{const s=mask.slice(a,b),m=/^\s*([A-Za-z_$][\w$]*)/.exec(s);if(m)out.push(m[1]);else{const p=/^\s*[[{]/.exec(s);if(p)out.push(...s.slice(0,closing(s,p[0].length-1)).match(/[A-Za-z_$][\w$]*/g)||[])}};
 for(let i=from;i<end;i++){const c=mask[i];if(OPEN.test(c))depth++;else if(CLOSE.test(c))depth--;else if(!depth&&c===','){one(at,i);at=i+1}}
 one(at,end);return out;
}
/* one source in pieces: {kind:'run' (counts when it ran) | 'data' (counts when named) | 'always', key, names, spans, notes} */
function split(text){
 const {mask,plain}=masks(text),pieces=[];
 const piece=(kind,key,named,spans,notes=[])=>pieces.push({kind,key,names:named,text:spans.map(([a,b])=>plain.slice(a,b)).join('\n').replace(/[ \t]+$/gm,'').replace(/\n{2,}/g,'\n').trim(),notes});
 const rest=[];
 const func=(a,b,prefix)=>{const m=/^\s*(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*/.exec(mask.slice(a,b));if(!m)return false;
  const body=mask.indexOf('{',closing(mask,a+m[0].length));piece('run',prefix+m[1],[m[1]],[[a,b]],[{at:body+1,put:n=>`__used[${n}]=1;`}]);return true};
 // a function, or a property or constant that is one arrow function
 const runs=(a,b,prefix)=>{
  if(func(a,b,prefix))return true;
  const s=mask.slice(a,b),prop=/^\s*([A-Za-z_$][\w$]*\.[A-Za-z_$][\w$]*)\s*=(?![=>])/.exec(s),one=!prop&&/^\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/.exec(s),m=prop||one;
  if(!m||one&&names(mask,a,b).length!==1)return false;
  const notes=arrow(mask,a+m[0].length,b);if(!notes)return false;
  piece('run',prop?m[1]:prefix+m[1],[m[1].split('.').pop()],[[a,b]],notes);return true;
 };
 for(const [a,b] of statements(mask,0,text.length)){
  if(runs(a,b,''))continue;
  const s=mask.slice(a,b),module=/^\s*(?:const\s+([A-Za-z_$][\w$]*)\s*=\s*)?\(\s*(?:\(\s*\)\s*=>|function\s*\(\s*\))\s*\{/.exec(s);
  if(module){
   const open=a+module[0].length-1,close=closing(mask,open),between=[[a,open+1]];
   for(const [c,d] of statements(mask,open+1,close))if(!runs(c,d,(module[1]||'')+'/'))between.push([c,d]);
   between.push([close,b]);piece('always','',[],between);
  }else if(DECLARES.test(s)){const all=names(mask,a,b);piece('data',all[0],all,[[a,b]])}
  else if(/^\s*class\s/.test(s)){const n=/^\s*class\s+([\w$]+)/.exec(s)[1];piece('data',n,[n],[[a,b]])}
  else rest.push([a,b]);
 }
 if(rest.length)piece('always','',[],rest);
 return pieces;
}
/* sources -> the pieces of all of them, and the same sources with notes for the compiler page.
   uses(ran)  -> what to remember about a picture: pass the numbers of the functions that ran
   same(uses) -> would the code paint that picture again exactly as it did? */
export function paintCode(sources){
 const pieces=[],noted=[];
 for(const text of sources){
  let own;
  try{own=split(text);
   const first=pieces.length,put=own.flatMap((p,i)=>p.notes.map((n,k)=>({at:n.at,k,text:n.put(first+i)}))).sort((a,b)=>b.at-a.at||b.k-a.k);
   let out=text;for(const {at,text:t} of put)out=out.slice(0,at)+t+out.slice(at);
   new vm.Script(out);noted.push(out);
  }catch{own=[{kind:'always',key:'',names:[],text,notes:[]}];noted.push(text)}
  pieces.push(...own);
 }
 const byName=new Map(),byKey=new Map();
 pieces.forEach((p,i)=>{p.id=i;for(const n of p.names)byName.set(n,[...(byName.get(n)||[]),p]);
  if(p.kind==='run'){let key=p.key;for(let k=2;byKey.has(key);k++)key=p.key+'#'+k;byKey.set(p.key=key,p)}});
 const known=p=>p.sha??=sha(p.text),near=p=>p.near??=[...new Set(p.text.match(/[A-Za-z_$][\w$]*/g)||[])].flatMap(n=>byName.get(n)||[]);
 const always=pieces.filter(p=>p.kind==='always');
 const closure=ran=>{const all=new Set([...always,...ran]),named=new Set();for(const p of all)for(const q of near(p))if(!all.has(q)){if(q.kind==='data')all.add(q);else named.add(q.key)}
  return {code:sha([...all].map(known).sort().join()),named:[...named].filter(k=>!all.has(byKey.get(k))).sort()}};
 const kept=new Map();
 const of=keys=>{const id=keys.join();if(!kept.has(id)){const ran=keys.map(k=>byKey.get(k));kept.set(id,ran.every(Boolean)?closure(ran):null)}return kept.get(id)};
 return {sources:noted,size:pieces.length,pieces,
  uses(ran){const keys=[...new Set(ran.map(i=>pieces[i].key))].sort();return {ran:keys,...of(keys)}},
  // a function that appeared since, under a name this code already used, counts as a change too
  same(uses){const now=uses&&Array.isArray(uses.ran)&&of(uses.ran);return !!now&&now.code===uses.code&&now.named.join()===uses.named.join()}};
}
/* in the compiler page, before every other script: the notes. Shared pictures (engine/reuse.js) are made once and used by many,
   so each remembers what made it and hands that on to everything that uses it */
export const usedStart=size=>`let __used=new Uint8Array(${size});`;
export const USED_HELPER=`
{const free=[],size=__used.length;let seen=new WeakSet();
 const remember=make=>(...args)=>{
  const outer=__used,own=free.pop()?.fill(0)||new Uint8Array(size);let v;__used=own;
  try{v=make(...args)}finally{__used=outer;if(!v)for(let i=0;i<size;i++)outer[i]|=own[i]}
  if(!v.__used)v.__used=own.slice();
  if(!seen.has(v)||outer!==window.__bdbItem){for(let i=0;i<size;i++)outer[i]|=v.__used[i]|own[i];if(outer===window.__bdbItem)seen.add(v)}
  free.push(own);return v};
 variant=remember(variant);groundTexture=remember(groundTexture);window.__bdbPlate=remember(window.__bdbPlate);
 const kept=window.__bdbGroundArt,get=kept.get.bind(kept);kept.get=id=>{const art=get(id);if(art)window.__bdbPlate(JSON.parse(id));return art};
 window.__bdbTake=v=>{for(let i=0;i<size;i++)__used[i]|=v.__used[i]};
 const loaded=__used.slice();
 window.__bdbKeep=()=>{for(let i=0;i<size;i++)loaded[i]|=__used[i]};   // what ran for the page as a whole, not for one picture
 window.__bdbUses=()=>{__used=window.__bdbItem=loaded.slice();seen=new WeakSet()};
 window.__bdbUsed=()=>{const ran=[];__used.forEach((v,i)=>v&&ran.push(i));return ran};
}`;
