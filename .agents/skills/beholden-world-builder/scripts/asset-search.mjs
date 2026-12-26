/* The one search over the asset manifest, used by find-asset.mjs and by the gallery page (asset-gallery.mjs copies this text into it, so: no imports).
   Whole words count, not pieces: "ice" is not "dice". Synonyms and settings are in library/search.json. */
export const searchStem=w=>w.length<4?w:w.replace(/ies$/,'y').replace(/(x|ch|sh|ss|z)es$/,'$1').replace(/([^su])s$/,'$1');
export const searchWords=s=>String(s||'').replace(/([a-z0-9])([A-Z])/g,'$1 $2').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(searchStem);
/* -> {settings:[names matched], hits:[{a,n,score}] best first}. n: how many of the asked words the asset answers. score below 6: the word is only mentioned. */
export function searchAssets(assets,data,query){
 const asked=[...new Set(searchWords(query))],synonyms=new Map(Object.entries(data.synonyms).map(([k,v])=>[searchStem(k),v]));
 const settings=Object.entries(data.settings).map(([name,s])=>{
  const by=[name,...s.also].map(searchWords).find(ws=>ws.every(w=>asked.includes(w)));
  return by&&{name,by,ids:new Set(s.assets.split(' '))};
 }).filter(Boolean);
 const hits=[];
 for(const a of assets){
  const id=a.id.toLowerCase(),title=new Set([...searchWords(a.id),...searchWords(a.name),id]),family=new Set(searchWords([a.category,a.family,a.module].join(' '))),text=new Set(searchWords(a.description)),place=new Set(searchWords(a.placement));
  let n=0,score=0;
  for(const w of asked){
   const s=synonyms.get(w)?.includes(a.id)?12:title.has(w)?10:[...title].some(t=>w.length>3&&t.endsWith(w)||w.length>4&&t.startsWith(w))?7:settings.some(s=>s.by.includes(w)&&s.ids.has(a.id))?6:family.has(w)?6:text.has(w)?3:place.has(w)?1:0;
   if(s)n++;score+=s;
  }
  if(id===asked.join('')||asked.length>1&&title.has(asked.join('')))score+=20;
  if(n)hits.push({a,n,score});
 }
 hits.sort((x,y)=>y.n-x.n||y.score-x.score||x.a.id.localeCompare(y.a.id));
 return {settings:settings.map(s=>s.name),hits};
}
