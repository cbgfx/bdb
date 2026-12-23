/* Puts an adventure together with the engine. The compiler (scripts/build.mjs, in Node) and the runtime page (in the browser)
   both use these functions, so a standalone HTML and a .bdb package run the same engine in the same order.
   Pure functions only: no files, no DOM. scripts/runtime.mjs copies this text into the runtime page. */
export const canonicalArtworkId=id=>id.replace(/^codex\./,'').replace(/-([a-z])/g,(_,c)=>c.toUpperCase());
/* the artwork modules that a list of asset or module IDs needs, dependencies first */
export function artworkModules(manifest,requested){
 if(!Array.isArray(requested)||requested.some(id=>typeof id!=='string'))throw Error('Artwork selection must be an array of asset or module IDs');
 const assets=new Map(manifest.assets.map(a=>[a.id,a])),ordered=new Set(),visiting=new Set();
 const visit=id=>{
  if(ordered.has(id))return;
  if(!Object.hasOwn(manifest.modules,id))throw Error('Unknown artwork module '+id);
  if(visiting.has(id))throw Error('Artwork dependency cycle at '+id);
  visiting.add(id);
  for(const dep of manifest.modules[id])visit(dep);
  visiting.delete(id);ordered.add(id);
 };
 for(const id of requested){
  const a=assets.get(id)||assets.get(canonicalArtworkId(id));
  if(!a||!a.type.startsWith('legacy-'))visit(a?.module??id);
 }
 return [...ordered];
}
/* the scripts for those modules. read(id) gives a module's source */
export function artworkScripts(manifest,modules,bindings,read){
 if(!modules.length)return [];
 const selected=manifest.assets.filter(a=>modules.includes(a.module));
 return [
  `function canonicalArtworkId(id){return(${canonicalArtworkId})(id)}`,
  `const ASSET_CATALOG=new Map(${JSON.stringify(selected.map(a=>[a.id,{id:a.id,type:a.type,parameters:a.parameters}]))});`,
  bindings,...modules.map(read),
  'bindAssetCatalog([...ASSET_CATALOG].map(([id,a])=>({...a,id})));'
 ];
}
/* every script of a page, in order. prepared and assets are JavaScript expressions */
export function composeSources({framework,modular,assets='{}',prepared='null',compiler=false,data='',artwork=[],source}){
 return [...framework.engine,...(modular?[framework.modularArt]:[]),`const ASSETS=${assets};`,`const PREPARED_ART=${prepared};`,
  ...(compiler?['const BDB_COMPILER=true;']:[]),...(data?[data]:[]),...framework.env,...artwork,source];
}
export function composePage(framework,{title,css='',revision,sources}){
 const js=[`/* Built with Beholden Dungeon Builder ${framework.version} */`,`const ARTWORK_REVISION=${JSON.stringify(revision)};`,...sources].join('\n')
  .replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--');
 // one pass: text inserted for one placeholder is never searched for another
 const fill={TITLE:title.replace(/&/g,'&amp;').replace(/</g,'&lt;'),CSS:css.replace(/<\/style/gi,'<\\/style'),JS:js,DM_CSS:framework.dmCss,DM_MARK:'data:image/png;base64,'+framework.mark};
 return framework.shell.replace(/\{\{(TITLE|CSS|JS|DM_CSS|DM_MARK)\}\}/g,(_,k)=>fill[k]);
}
const painter=(code,args)=>`((${args})=>{\n${code}\n})`;
// Common painter helpers stay in scope. Mutable adventure bindings do not form part of an art recipe.
const artPainter=(code,args)=>painter(
 'const CFG=undefined, room=undefined, scene=undefined, S=undefined, ALL=undefined, DATA=undefined, anim=undefined, IMG=undefined;\n'+code,args);
/* A modular adventure as one Dungeon() call. parts and sprite code are present while compiling and in a standalone page;
   a package leaves them out, because its artwork is already prepared. */
export function modularSource({config,floors,rooms},{compiler=false}={}){
 const floorSource=floors.map(f=>{
  const parts=(f.parts||[]).map(({bounds,seed,code,data})=>
   `[${JSON.stringify(bounds)},${seed},${artPainter(code,'L, data')},${JSON.stringify(data)}]`);
  return `{...${JSON.stringify(f.meta)},reuse:${f.reuse},artLayout:${JSON.stringify(f.layout)},paint:modularPainter([${parts}])}`;
 });
 const roomSource=rooms.map(({room,links,notes,code,sprites=[]})=>{
  const fmt=list=>list.map(sp=>`${JSON.stringify(sp.id)}:${sp.code===undefined?'preparedOnly':`()=>${artPainter(sp.code,'data')}(${JSON.stringify(sp.data)})`}`);
  const eager=fmt(sprites.filter(sp=>!sp.lazy)),lazy=fmt(sprites.filter(sp=>sp.lazy));
  const hooks=compiler||!code?'{}':`${painter(code,'meta, links')}(${JSON.stringify(room)},${JSON.stringify(links)})`;
  return `modularRoom(${JSON.stringify(room)},${hooks},{${eager}},${JSON.stringify(compiler?null:notes)},{${lazy}})`;
 });
 return `Dungeon({...${JSON.stringify(config)},floors:[${floorSource.join(',\n')}],rooms:[${roomSource.join(',\n')}]});`;
}
