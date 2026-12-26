/* The .bwa adventure: a small JSON file that names maps (.bwb) in order and holds what belongs to the story and not to a place:
   connections, the time and weather it starts with, the DM's notes and the encounters. It never contains a map.
   Read by the runtime page and by the scripts. Format: references/runtime.md */
export const BWA_SCHEMA=1;
const planText=(v,max)=>typeof v==='string'?v.replace(/\r\n/g,'\n').slice(0,max):'';
const planId=/^[a-zA-Z0-9][\w-]{0,79}$/,planWeather=['clear','rain','snow','storm'];
/* a readable id that is not taken yet */
export function freshPlanId(title,taken=()=>false){
 const base=title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'adventure';
 let id=base;for(let n=2;taken(id);n++)id=base+'-'+n;return id;
}
/* checks a parsed .bwa and gives it back with known fields only. Throws the reason in plain words */
export function readPlan(raw){
 const bad=m=>Object.assign(Error(m),{name:'PackageError'}),obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),list=v=>Array.isArray(v)?v:[];
 if(!obj(raw)||raw.format!=='bwa'||!Number.isInteger(raw.schema))throw bad('This file is not a .bwa adventure');
 if(raw.schema>BWA_SCHEMA)throw bad(`This adventure uses .bwa format ${raw.schema}, which is newer than this runtime reads (${BWA_SCHEMA}). Use a newer BWB Runtime.`);
 if(typeof raw.id!=='string'||!planId.test(raw.id)||!planText(raw.title,200).trim())throw bad('The adventure has no valid id and title');
 const places=[],known=new Set();
 for(const p of list(raw.places)){
  if(!obj(p)||!planId.test(p.id)||!planId.test(p.map)||known.has(p.id))throw bad('The adventure names a map it does not describe properly');
  known.add(p.id);places.push({id:p.id,map:p.map,title:planText(p.title,200).trim()||p.map});
 }
 if(!places.length)throw bad('The adventure has no maps');
 const ids=new Set(),own=(v,what)=>{if(!obj(v)||!planId.test(v.id)||ids.has(v.id))throw bad('The adventure has a damaged '+what);ids.add(v.id);return v.id};
 const point=v=>typeof v.floor==='string'&&Number.isFinite(v.x)&&Number.isFinite(v.y)?{floor:v.floor.slice(0,80),x:v.x,y:v.y}:null;
 const end=e=>{const at=obj(e)&&known.has(e.place)&&(typeof e.exit==='string'&&planId.test(e.exit)?{exit:e.exit}:point(e));if(!at)throw bad('The adventure has a connection that leads nowhere');return{place:e.place,...at}};
 return{format:'bwa',schema:BWA_SCHEMA,id:raw.id,title:planText(raw.title,200).trim(),
  start:{night:raw.start?.night===true,weather:planWeather.includes(raw.start?.weather)?raw.start.weather:'clear'},places,
  links:list(raw.links).map(l=>({id:own(l,'connection'),a:end(l.a),b:end(l.b),both:l.both!==false,label:planText(l.label,80).trim()})),
  notes:list(raw.notes).map(n=>({id:own(n,'note'),place:known.has(n.place)?n.place:null,room:known.has(n.place)&&typeof n.room==='string'?n.room.slice(0,80):null,title:planText(n.title,200).trim(),text:planText(n.text,40000)})),
  encounters:list(raw.encounters).map(e=>{const id=own(e,'encounter'),at=known.has(e.place)&&point(e);if(!at)throw bad('The adventure has an encounter without a place');
   return{id,place:e.place,...at,name:planText(e.name,200).trim()||'Encounter',creatures:planText(e.creatures,4000),text:planText(e.text,40000)}})};
}
export const writePlan=plan=>JSON.stringify(readPlan(plan),null,1)+'\n';
