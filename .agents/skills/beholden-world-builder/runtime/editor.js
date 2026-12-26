/* Create Adventure: put maps in order, join them with pins, write the notes and encounters, save a .bwa.
   Everything works on one draft, a plan (runtime/plan.mjs); a map is only ever named in it. */
let draft=null,draftSaved='',boards=[],movingEncounter=null;
const pictureUrls=new Map(),editing=()=>!!draft,draftText=()=>JSON.stringify(draft),newId=()=>'i'+crypto.randomUUID().slice(0,8);
const stopOf=id=>draft.places.find(p=>p.id===id),stopName=p=>`${draft.places.indexOf(p)+1}. ${p.title}`;
const field=(label,input)=>el('label',{className:'ed-field'},el('span',{textContent:label}),input);
const textBox=(value,set,o={})=>el(o.lines?'textarea':'input',{className:'bwb-field',value:value||'',oninput:e=>set(e.target.value),...(o.lines?{rows:o.lines}:{type:'text'}),...(o.max?{maxLength:o.max}:{}),...(o.hint?{placeholder:o.hint}:{})});
const choice=(options,value,set)=>{const s=el('select',{className:'bwb-field',onchange:e=>set(e.target.value)},...options.map(([v,t])=>el('option',{value:v,textContent:t})));s.value=value;return s};
const tick=(label,on,set)=>el('label',{className:'bwb-check'},el('input',{type:'checkbox',checked:on,onchange:e=>set(e.target.checked)}),label);
const quiet=(text,run,title='')=>{const b=button(text,run,'bwb-button bwb-ghost');if(title)b.title=b.ariaLabel=title;return b};
function editAdventure(plan){
 beginOpen();if(playing)leave();
 draft=plan?JSON.parse(JSON.stringify(plan)):{format:'bwa',schema:BWA_SCHEMA,id:'',title:'',start:{night:false,weather:'clear'},places:[],links:[],notes:[],encounters:[]};
 draftSaved=draftText();movingEncounter=null;document.body.classList.add('editing');drawEditor();scrollTo(0,0);
}
function closeEditor(){
 draft=null;boards=[];for(const u of pictureUrls.values())URL.revokeObjectURL(u);pictureUrls.clear();
 document.body.classList.remove('editing');$('editor').replaceChildren();notice('');showList();
}
async function askClose(){
 if(draftText()!==draftSaved){beginOpen();scrollTo(0,0);if(!await confirmOpen('This adventure has changes you have not saved. Close it without them?'))return}
 closeEditor();
}
async function saveDraft(){
 notice('');let plan;
 if(!draft.title.trim()){notice('Give the adventure a name first.',[],true);scrollTo(0,0);$('ed-title').focus();return null}
 if(!draft.places.length){notice('Add at least one map first.',[],true);scrollTo(0,0);return null}
 if(!draft.id){const taken=new Set((await shelf()).map(e=>e.id));draft.id=freshPlanId(draft.title,id=>taken.has(tripKey(id)))}
 try{plan=readPlan(draft)}catch(e){notice(e.message,[],true);scrollTo(0,0);return null}
 if(!await keepPlan(plan,(await entryOf(tripKey(plan.id)))?.openedAt)){notice('This browser has no room to keep the adventure. Download the .bwa file instead.',[],true);scrollTo(0,0)}
 draftSaved=draftText();$('ed-state').textContent='Saved in this browser at '+new Date().toLocaleTimeString([],{timeStyle:'short'})+'.';return plan;
}
/* maps from the shelf or from files: [{id,title}] */
function addToAdventure(maps){for(const m of maps)draft.places.push({id:newId(),map:m.id,title:m.title});drawEditor()}
async function dropStop(p){
 const uses=[...draft.links.filter(l=>l.a.place===p.id||l.b.place===p.id),...draft.notes.filter(n=>n.place===p.id),...draft.encounters.filter(e=>e.place===p.id)].length;
 if(uses){beginOpen();scrollTo(0,0);if(!await confirmOpen(`Take "${p.title}" out of the adventure? Its connections, notes and encounters (${uses}) go with it.`))return}
 draft.places=draft.places.filter(x=>x!==p);draft.links=draft.links.filter(l=>l.a.place!==p.id&&l.b.place!==p.id);draft.notes=draft.notes.filter(n=>n.place!==p.id);draft.encounters=draft.encounters.filter(e=>e.place!==p.id);drawEditor();
}
/* ---- one map picture to point at: the wheel zooms, dragging moves it, a click picks a spot ---- */
function makeBoard({place,pick,marks}){
 const img=el('img',{alt:'',draggable:false}),pins=el('div',{className:'ed-pins'}),inner=el('div',{className:'ed-inner'},img,pins),wait=el('p',{className:'ed-wait'}),box=el('div',{className:'ed-board'},inner,wait),bar=el('div',{className:'ed-row'});
 const b={place,floor:null,at:null,pictures:null,node:el('div',{className:'ed-side'},bar,box),box};let z=1,x=0,y=0,down=null,turn=0;
 const sheet=()=>b.pictures?.floors.find(f=>f.id===b.floor);
 const move=()=>{const w=box.clientWidth,h=box.clientHeight;x=Math.min(0,Math.max(w-w*z,x));y=Math.min(0,Math.max(h-h*z,y));inner.style.transform=`translate(${x}px,${y}px) scale(${z})`;inner.style.setProperty('--k',1/z)};
 b.draw=()=>{
  bar.replaceChildren(choice(draft.places.map(p=>[p.id,stopName(p)]),b.place,v=>{b.show(v)}),...(b.pictures?.floors.length>1?[choice(b.pictures.floors.map(f=>[f.id,f.name]),b.floor,v=>{b.floor=v;b.at=null;z=1;x=y=0;b.draw();b.changed?.()})]:[]));
  const s=sheet();if(!s){pins.replaceChildren();return}
  const key=b.mapId+'/'+s.id;if(!pictureUrls.has(key))pictureUrls.set(key,URL.createObjectURL(s.picture));if(img.src!==pictureUrls.get(key))img.src=pictureUrls.get(key);
  box.style.aspectRatio=s.size.join('/');
  const pin=(m,cls)=>{const n=el(m.pick?'button':'span',{className:'ed-pin '+cls,title:m.title||'',...(m.pick?{type:'button',onclick:e=>{e.stopPropagation();m.pick()}}:{})},el('b',{textContent:m.mark}),...(m.title?[el('i',{textContent:m.title})]:[]));if(m.y>s.size[1]*.85)n.classList.add('low');n.style.left=m.x/s.size[0]*100+'%';n.style.top=m.y/s.size[1]*100+'%';return n};
  pins.replaceChildren(...marks(b,s).map(m=>pin(m,m.cls)));move();
 };
 b.show=async(id,floor=null)=>{
  const mine=++turn;b.place=id;b.at=null;b.pictures=null;z=1;x=y=0;b.mapId=stopOf(id)?.map;img.removeAttribute('src');wait.hidden=false;wait.textContent='Taking a picture of the map…';b.draw();b.changed?.();
  try{const p=await picturesOf(b.mapId);if(mine!==turn||!draft)return;b.pictures=p;b.floor=p.floors.some(f=>f.id===floor)?floor:p.floors[0].id;wait.hidden=true;b.draw();b.changed?.()}
  catch(e){if(mine===turn&&draft)wait.textContent=await entryOf(b.mapId)?'The map could not be shown: '+e.message:`This browser does not have the map "${b.mapId}". Drop ${b.mapId}.bwb on this page.`}
 };
 box.addEventListener('wheel',e=>{e.preventDefault();const r=box.getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.top,n=Math.min(8,Math.max(1,z*Math.exp(-e.deltaY*.0015)));x=px-(px-x)*n/z;y=py-(py-y)*n/z;z=n;move()},{passive:false});
 box.onpointerdown=e=>{if(e.button||e.target.closest('button'))return;down={x:e.clientX,y:e.clientY,x0:x,y0:y,moved:false};box.setPointerCapture(e.pointerId)};
 box.onpointermove=e=>{if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;if(Math.hypot(dx,dy)>5)down.moved=true;if(down.moved){x=down.x0+dx;y=down.y0+dy;move()}};
 box.onpointerup=e=>{const d=down;down=null;const s=sheet();if(!d||d.moved||!s)return;const r=inner.getBoundingClientRect(),at={floor:s.id,x:Math.round((e.clientX-r.left)/r.width*s.size[0]),y:Math.round((e.clientY-r.top)/r.height*s.size[1])};if(at.x>=0&&at.y>=0&&at.x<=s.size[0]&&at.y<=s.size[1])pick(b,at)};
 box.onpointercancel=()=>{down=null};
 return b;
}
const spotOf=(b,e)=>e.exit?b.pictures?.exits.find(x=>x.id===e.exit):e;
/* the pins of a map while connecting: finished connections, the map's own exits, and the spot being chosen */
function linkMarks(b,s){
 const out=[];
 for(const x of b.pictures.exits)if(x.floor===s.id&&!draft.links.some(l=>[l.a,l.b].some(e=>e.place===b.place&&e.exit===x.id)))out.push({x:x.x,y:x.y,mark:'◆',cls:'exit',title:x.name,pick:()=>{b.at={exit:x.id};b.draw();b.changed?.()}});
 draft.links.forEach((l,i)=>{for(const e of[l.a,l.b])if(e.place===b.place){const p=spotOf(b,e);if(p?.floor===s.id)out.push({x:p.x,y:p.y,mark:String(i+1),cls:'link',title:l.label})}});
 if(b.at){const p=spotOf(b,b.at);if(p?.floor===s.id)out.push({x:p.x,y:p.y,mark:'+',cls:'new',title:''})}
 return out;
}
/* ---- the page ---- */
function drawEditor(){
 const section=(title,help,...kids)=>el('section',{className:'ed-section'},el('h3',{textContent:title}),...(help?[el('p',{className:'ed-help',textContent:help})]:[]),...kids),n=draft.places.length;
 boards=[];
 const title=textBox(draft.title,v=>{draft.title=v},{max:200,hint:'Name of the adventure'});title.id='ed-title';
 const stops=el('ol',{className:'ed-stops'},...draft.places.map((p,i)=>{
  const name=textBox(p.title,v=>{p.title=v},{max:200});name.ariaLabel='Name of map '+(i+1);name.onchange=()=>{p.title=p.title.trim()||p.map;drawEditor()};
  const shift=d=>{draft.places.splice(i,1);draft.places.splice(i+d,0,p);drawEditor()},up=quiet('↑',()=>shift(-1),'Move up'),downBtn=quiet('↓',()=>shift(1),'Move down');up.disabled=!i;downBtn.disabled=i===n-1;
  const grip=el('span',{className:'ed-grip',textContent:'⠿',title:'Drag to reorder',draggable:true}),row=el('li',{},grip,el('b',{textContent:i+1+'.'}),name,el('code',{textContent:p.map+'.bwb'}),up,downBtn,quiet('Remove',()=>dropStop(p)));
  grip.ondragstart=e=>{e.dataTransfer.setData('text/x-stop',p.id);e.dataTransfer.effectAllowed='move';e.dataTransfer.setDragImage(row,10,10)};
  const mine=e=>[...e.dataTransfer.types].includes('text/x-stop');
  row.ondragover=e=>{if(mine(e)){e.preventDefault();row.classList.add('over')}};row.ondragleave=()=>row.classList.remove('over');
  row.ondrop=e=>{if(!mine(e))return;e.preventDefault();const from=draft.places.findIndex(q=>q.id===e.dataTransfer.getData('text/x-stop'));if(from<0||from===i)return drawEditor();const[q]=draft.places.splice(from,1);draft.places.splice(i,0,q);drawEditor()};
  return row;
 }));
 const ready=el('div',{className:'ed-row ed-shelf'});
 shelf().then(all=>{const maps=all.filter(e=>e.kind!=='bwa').sort((a,b)=>a.title.localeCompare(b.title));ready.replaceChildren(...maps.map(m=>quiet('+ '+m.title,()=>addToAdventure([m]),`Add ${m.title} to the adventure`)),quiet('Choose files…',()=>$('file').click()))});
 const parts=[el('div',{className:'ed-head'},el('h2',{textContent:draft.id?'Edit adventure':'Create Adventure'}),quiet('Close',askClose)),
  section('Adventure','',el('div',{className:'ed-grid'},field('Name',title),field('Starts at',choice([['day','Day'],['night','Night']],draft.start.night?'night':'day',v=>{draft.start.night=v==='night'})),field('Weather',choice([['clear','Clear'],['rain','Rain'],['snow','Snow'],['storm','Thunderstorm']],draft.start.weather,v=>{draft.start.weather=v})))),
  section('Maps in order',n?'Drag a map by its handle to reorder. The same map may be used more than once.':'Add maps from this browser, or drop .bwb files anywhere on this page.',stops,ready)];
 if(n)parts.push(connectionsPart(section),encountersPart(section),notesPart(section));
 const state=el('span',{id:'ed-state',role:'status'});
 parts.push(el('div',{className:'ed-foot'},button('Save and play',async()=>{const p=await saveDraft();if(p){closeEditor();openAdventure(p.id)}},'bwb-button main'),quiet('Save',saveDraft),quiet('Download .bwa',async()=>{const p=await saveDraft();if(p)downloadPlan(p)}),state));
 $('editor').replaceChildren(...parts);
 for(const b of boards)b.start();
}
function connectionsPart(section){
 const add=button('Connect',()=>{const[a,b]=ends;draft.links.push({id:newId(),a:{place:a.place,...a.at},b:{place:b.place,...b.at},both:way.value==='both',label:''});a.at=b.at=null;list();for(const s of ends){s.draw();s.changed()}},'bwb-button main');
 const hint=el('span',{className:'ed-help'}),way=choice([['both','Both ways'],['one','One way, from left to right']],'both',()=>{});
 const changed=()=>{const[a,b]=ends;add.disabled=!(a.at&&b.at);hint.textContent=!a.at&&!b.at?'Click a spot on each map.':!a.at?'Now click a spot on the left map.':!b.at?'Now click a spot on the right map.':'Ready to connect.'};
 const pick=(b,at)=>{b.at=at;b.draw();changed()};
 const ends=[0,1].map(i=>{const b=makeBoard({pick,marks:linkMarks});b.changed=changed;b.start=()=>b.show(draft.places[Math.min(i,draft.places.length-1)].id);boards.push(b);return b});
 const rows=el('ol',{className:'ed-cards'}),name=e=>stopOf(e.place).title;
 const list=()=>rows.replaceChildren(...draft.links.map((l,i)=>{const arrow=el('b',{});const say=()=>{arrow.textContent=`${i+1}. ${name(l.a)} ${l.both?'⇄':'→'} ${name(l.b)}`};say();
  return el('li',{},el('div',{className:'ed-row'},arrow,tick('Both ways',l.both,v=>{l.both=v;say()}),quiet('Remove',()=>{draft.links=draft.links.filter(x=>x!==l);list();for(const s of ends)s.draw()})),
   field('Text under the pin, on the map',textBox(l.label,v=>{l.label=v},{max:80,hint:'Leave empty for a pin without text'})))}));
 list();changed();
 return section('Connections','Click a spot on the left map and one on the right map, then Connect. A ◆ is a way out the map already has, such as a boat or an archway. Connections are optional: you can go to any map from the DM window.',el('div',{className:'ed-two'},...ends.map(b=>b.node)),el('div',{className:'ed-row'},way,add,hint),rows);
}
function encountersPart(section){
 const cards=el('ol',{className:'ed-cards'}),hint=el('p',{className:'ed-help'});
 const say=()=>{hint.textContent=movingEncounter?'Click the new spot for the encounter.':'Click a spot on the map to add an encounter. Only you see these, in the DM window.'};
 const b=makeBoard({marks:(b,s)=>draft.encounters.map((e,i)=>({x:e.x,y:e.y,mark:String(i+1),cls:'fight',title:e.name,e})).filter(m=>m.e.place===b.place&&m.e.floor===s.id),
  pick:(b,at)=>{const e=draft.encounters.find(e=>e.id===movingEncounter);if(e){Object.assign(e,{place:b.place,...at});movingEncounter=null}else draft.encounters.push({id:newId(),place:b.place,...at,name:'',creatures:'',text:''});b.draw();list();say();if(!e)cards.lastElementChild.querySelector('input').focus()}});
 b.start=()=>b.show(draft.places[0].id);boards.push(b);
 const list=()=>cards.replaceChildren(...draft.encounters.map((e,i)=>el('li',{},el('div',{className:'ed-row'},el('b',{textContent:`${i+1}. ${stopOf(e.place).title}`}),quiet('Move',()=>{movingEncounter=e.id;if(b.place!==e.place||b.floor!==e.floor)b.show(e.place,e.floor);say();b.box.scrollIntoView({block:'center'})}),quiet('Remove',()=>{draft.encounters=draft.encounters.filter(x=>x!==e);list();b.draw()})),
  field('Name',textBox(e.name,v=>{e.name=v},{max:200,hint:'Ambush at the bridge'})),field('Creatures',textBox(e.creatures,v=>{e.creatures=v},{lines:2,max:4000,hint:'- 4 bandits\n- 1 bandit captain'})),field('Tactics and notes',textBox(e.text,v=>{e.text=v},{lines:3,max:40000})))));
 list();say();
 return section('Encounters','',hint,el('div',{className:'ed-one'},b.node),cards);
}
function notesPart(section){
 const cards=el('ol',{className:'ed-cards'}),said=el('span',{className:'ed-help'}),rooms=new Map();   // stop -> its rooms, once its pictures are known
 const where=n=>{const opts=[['|','The whole adventure']];for(const p of draft.places){opts.push([p.id+'|',stopName(p)]);const known=rooms.get(p.id)||[];for(const r of known)opts.push([p.id+'|'+r.id,`${stopName(p)} · ${r.name}`]);if(n.place===p.id&&n.room&&!known.some(r=>r.id===n.room))opts.push([p.id+'|'+n.room,`${stopName(p)} · ${n.room}`])}
  return choice(opts,(n.place||'')+'|'+(n.room||''),v=>{const[p,r]=v.split('|');n.place=p||null;n.room=r||null})};
 const list=()=>cards.replaceChildren(...draft.notes.map(n=>el('li',{},el('div',{className:'ed-row'},where(n),quiet('Remove',()=>{draft.notes=draft.notes.filter(x=>x!==n);list()})),field('Title',textBox(n.title,v=>{n.title=v},{max:200})),field('Text',textBox(n.text,v=>{n.text=v},{lines:5,max:40000,hint:'**bold**, and "- " at the start of a line for a list'})))));
 const learn=async()=>{for(const p of draft.places){try{const s=await picturesOf(p.map);if(!draft)return;rooms.set(p.id,s.floors.flatMap(f=>f.rooms))}catch{}}if(draft&&cards.isConnected&&!cards.contains(document.activeElement))list()};
 const copy=quiet("Copy the maps' own notes",async()=>{let added=0;for(const p of draft.places){let s;try{s=await picturesOf(p.map)}catch{continue}if(!draft)return;for(const m of s.notes)if(!draft.notes.some(n=>n.place===p.id&&n.room===m.room&&n.text===m.text)){draft.notes.push({id:newId(),place:p.id,room:m.room,title:'',text:m.text});added++}}list();said.textContent=added?`${added} ${added>1?'notes':'note'} added.`:'These maps have no notes to copy.'},'Inside an adventure a map\u2019s own notes are not shown. This brings them in, to keep or change.');
 list();learn();
 return section('Notes','Only you see these, in the Adventure section of the DM window. A note can belong to the whole adventure, a map or one room.',el('div',{className:'ed-row'},button('Add a note',()=>{draft.notes.push({id:newId(),place:null,room:null,title:'',text:''});list();cards.lastElementChild.querySelector('input').focus()}),copy,said),cards);
}
