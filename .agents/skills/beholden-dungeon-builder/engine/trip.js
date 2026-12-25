/* ============================================================================
   TRIP  (engine/trip.js): this map as one stop of a .bda adventure.
   HOST.trip is set by the runtime page (runtime/journey.js) while an adventure is played, and absent for a map on its own.
   The adventure owns the order of the maps, the connections, the time and weather, the DM's notes and the encounters.
   The map keeps everything else: rooms, traps, puzzles, interactions. Its own notes are not shown inside an adventure.
   A map's logic uses two functions: exitOpen(id) and takeExit(id), for the exits listed in its adventure.json.
   ========================================================================== */
const TRIP=HOST?.trip||null;
const TRIP_TOOLS=(()=>{
 const R=30,place=id=>TRIP.plan.places.find(p=>p.id===id);
 /* an end of a connection as a point of this map: a marked spot, or one of the map's own exits. null: that exit is gone */
 const spot=e=>{if(!e.exit)return SCENES.some(s=>s.id===e.floor)?e:null;const x=(CFG.exits||[]).find(x=>x.id===e.exit);return x?{...x,floor:x.floor,exit:e.exit,scripted:!!x.scripted}:null};
 /* the ways out of this map. A connection that works both ways gives one at each end */
 const ways=()=>!TRIP?[]:TRIP.plan.links.flatMap(l=>[[l.a,l.b],...(l.both?[[l.b,l.a]]:[])].filter(([from])=>from.place===TRIP.place).flatMap(([from,to])=>{const s=spot(from);return s?[{id:l.id,x:s.x,y:s.y,floor:s.floor,exit:s.exit,scripted:s.scripted,label:l.label,to}]:[]}));
 const shown=()=>ways().filter(w=>w.floor===scene.id);
 const roomOf=(sc,x,y)=>sc.rooms.find(r=>inRects(shapeOf(r),x,y))||null;
 const encounters=()=>TRIP?TRIP.plan.encounters.filter(e=>e.place===TRIP.place):[];
 const done=e=>TRIP.state.done.includes(e.id);
 let focused=null;
 function go(to){
  if(to.place===TRIP.place){const s=spot(to);if(s)goTo(s.floor,()=>arriveAt(s));return}
  hit.style.cursor='progress';TRIP.travel(to.place,to);
 }
 /* on arrival the view opens about 24 squares wide on the spot, and its room is revealed */
 function arriveAt(s){
  const sc=scene,r=roomOf(sc,s.x,s.y);if(r){ALL.seen[r.id]=true;setRoom(r);ALL.room=r.id}
  Object.assign(view,arrivalView(sc,s));viewChanged();save();
 }
 const arrivalView=(sc,s)=>{const[w]=sc.cfg.size||[W,H];return{z:Math.max(1,w/1440),cx:s.x,cy:s.y}};
 /* called once the map's saved state is read, before its first floor loads */
 function arrive(){
  if(!TRIP?.arrive)return;
  const s=spot(TRIP.arrive),sc=s&&SCENES.find(c=>c.id===s.floor);TRIP.arrive=null;if(!sc)return;
  const r=roomOf(sc,s.x,s.y)||sc.rooms[0];ALL.room=r.id;ALL.seen[r.id]=true;ALL.view=arrivalView(sc,s);
 }
 /* the pins a click on the map can take, above everything else */
 const hits=()=>shown().filter(w=>!w.scripted).map(w=>({id:'way:'+w.id,x:w.x,y:w.y,r:R+6,room:roomOf(scene,w.x,w.y)||scene.rooms[0],click(){go(w.to)}})).filter(hitVisible);
 /* a pin is a square wide on the map, and on the DM's small map never smaller than the eye and the pointer need. k: window pixels per unit */
 const grown=k=>Math.max(1,11/(R*k));
 function medal(c,x,y,colour,glyph,s=1){
  c.save();c.translate(x,y);c.scale(s,s);c.lineCap=c.lineJoin='round';c.shadowColor='#0a0710';c.shadowBlur=8;
  c.beginPath();c.arc(0,0,R,0,TAU);c.fillStyle='#1a1424ee';c.fill();c.shadowBlur=0;c.lineWidth=5;c.strokeStyle='#0a0710';c.stroke();c.lineWidth=3;c.strokeStyle=colour;c.stroke();
  c.lineWidth=5;c.beginPath();glyph(c);c.stroke();c.restore();
 }
 const archway=c=>{c.moveTo(-11,14);c.lineTo(-11,-3);c.arc(0,-3,11,Math.PI,0);c.lineTo(11,14);c.moveTo(0,-2);c.lineTo(0,10);c.moveTo(-5,5);c.lineTo(0,10);c.lineTo(5,5)};
 const swords=c=>{for(const s of[-1,1]){c.moveTo(-11*s,-12);c.lineTo(9*s,10);c.moveTo(3*s,12);c.lineTo(12*s,3)}};
 function label(c,text,x,y,k,s=1){
  if(!text)return;const f=Math.max(22,11/k);c.save();c.font='bold '+f+'px Georgia,serif';c.textAlign='center';c.lineJoin='round';c.lineWidth=5;c.strokeStyle='#0a0710';c.fillStyle='#f4e6c8';c.strokeText(text,x,y+R*s+f);c.fillText(text,x,y+R*s+f);c.restore();
 }
 /* the map shows its pins where it is revealed; the DM's own map shows all of them. Things the map already has to click get no pin of ours there */
 function draw(c,dm,k){
  if(!TRIP)return;const s=dm?grown(k):1;
  for(const w of shown()){
   if(!dm&&(w.scripted||!visibleAt(w.x,w.y)))continue;
   medal(c,w.x,w.y,'#ffcf70',archway,s);label(c,dm?'To '+place(w.to.place).title:w.label,w.x,w.y,k,s);
  }
  if(dm)for(const e of encounters())if(e.floor===scene.id){c.save();if(done(e))c.globalAlpha=.45;medal(c,e.x,e.y,e.id===focused?'#ffffff':'#f28b82',swords,s);label(c,e.name,e.x,e.y,k,s);c.restore()}
 }
 const near=(d,p,x,y)=>Math.hypot(p.x-x,p.y-y)<=(d===document?1:grown(d.getElementById('ovc').clientWidth/overviewView()[2]))*(R+6);
 const at=(d,x,y)=>!TRIP?null:d!==document&&encounters().filter(e=>e.floor===scene.id).reverse().find(e=>near(d,e,x,y))||shown().reverse().find(w=>near(d,w,x,y))||null;
 /* the right-click menu of a pin; a plain click on the DM's own map opens the same one, so nobody travels by a slip */
 function menu(d,p,cx,cy){
  if(p.to)dmOpenContextMenu(d,'To '+place(p.to.place).title,'',{kind:'way'},[{label:'Travel to '+place(p.to.place).title,run:()=>go(p.to)}],cx,cy);
  else dmOpenContextMenu(d,p.name,done(p)?'Done':'',{kind:'encounter'},[{label:'Read encounter',run:()=>read(p)},{label:done(p)?'Mark as not done':'Mark as done',run:()=>mark(p.id)}],cx,cy);
  return true;
 }
 function read(e){focused=e.id;if(DM&&!DM.closed){dmSelectTab(DM.document,'adventure');drawDM();paintOverview();DM.document.querySelector('[data-encounter="'+e.id+'"]')?.scrollIntoView({block:'nearest'})}}
 function mark(id){const s=TRIP.state;s.done=s.done.includes(id)?s.done.filter(x=>x!==id):[...s.done,id];TRIP.store();drawDM();paintOverview()}
 /* plain text with **bold**, "- " lists and empty lines between paragraphs. Never HTML */
 const rich=t=>t.split(/\n\s*\n/).filter(p=>p.trim()).map(p=>{
  const lines=p.split('\n'),html=l=>dmEscape(l).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');
  return lines.every(l=>/^\s*- /.test(l))?'<ul>'+lines.map(l=>'<li>'+html(l.replace(/^\s*- /,''))+'</li>').join('')+'</ul>':'<p>'+lines.map(html).join('<br>')+'</p>'}).join('');
 /* the Adventure section of the DM window */
 function panel(selected){
  const many=TRIP.plan.places.length>1,here=TRIP.plan.places.findIndex(p=>p.id===TRIP.place),roomName=id=>{const r=CFG.rooms.find(r=>r.id===id);return r?r.name||r.id:''};
  const stops=!many?'':'<div class="bdb-group"><div class="bdb-group-title">Maps</div><div class="bdb-stops">'+TRIP.plan.places.map((p,i)=>'<button type="button" class="bdb-button bdb-ghost'+(i===here?' on':'')+'" data-place="'+dmEscape(p.id)+'"'+(i===here?' aria-current="true"':'')+'>'+(i+1)+'. '+dmEscape(p.title)+'</button>').join('')+'</div></div>';
  const list=encounters().filter(e=>!selected||e.floor===scene.id&&inRects(shapeOf(selected),e.x,e.y));
  const fights=!list.length?'':'<div class="bdb-group"><div class="bdb-group-title">Encounters</div>'+list.map(e=>'<article class="bdb-note bdb-encounter'+(e.id===focused?' on':'')+(done(e)?' done':'')+'" data-encounter="'+dmEscape(e.id)+'"><label class="bdb-check"><input type="checkbox" data-encounter-done="'+dmEscape(e.id)+'"'+(done(e)?' checked':'')+'><strong>'+dmEscape(e.name)+'</strong></label>'+rich(e.creatures)+rich(e.text)+'</article>').join('')+'</div>';
  const note=(n,open)=>'<details class="bdb-trip-note" data-key="'+dmEscape(n.id+(selected?'@'+selected.id:''))+'"'+(open?' open':'')+'><summary>'+dmEscape([roomName(n.room),n.title].filter(Boolean).join(' \u00b7 ')||'Note')+'</summary>'+rich(n.text)+'</details>';
  const all=TRIP.plan.notes,mine=all.filter(n=>n.place===TRIP.place&&(selected?!n.room||n.room===selected.id:!n.room||scene.rooms.some(r=>r.id===n.room)||!CFG.rooms.some(r=>r.id===n.room)));
  if(selected)mine.sort((a,b)=>!!b.room-!!a.room);
  const group=(title,l,open)=>l.length?'<div class="bdb-group"><div class="bdb-group-title">'+dmEscape(title)+'</div>'+l.map(n=>note(n,open(n))).join('')+'</div>':'';
  return stops+fights+group(place(TRIP.place).title,mine,n=>!selected||!!n.room)+group('Whole adventure',all.filter(n=>!n.place),()=>false)||'<p class="bdb-int-empty">This adventure has no notes yet. Add them with Edit on the start page.</p>';
 }
 /* the maps of the adventure, on top of the Location list */
 const places=()=>!TRIP||TRIP.plan.places.length<2?'':'<div class="bdb-loc-group"><div class="bdb-loc-head">'+dmEscape(TRIP.plan.title)+'</div>'+TRIP.plan.places.map((p,i)=>'<button type="button" class="bdb-loc-item bdb-loc-place" role="option" data-place="'+dmEscape(p.id)+'" data-loc-search="'+dmEscape(p.title.toLowerCase())+'" aria-selected="'+(p.id===TRIP.place)+'"><span>'+(i+1)+'. '+dmEscape(p.title)+'</span></button>').join('')+'</div>';
 /* a click in the DM window; true when it was ours */
 function click(e){
  const p=e.target.closest('[data-place]'),x=e.target.closest('[data-encounter-done]');
  if(x){mark(x.dataset.encounterDone);return true}
  if(!p)return false;
  if(p.dataset.place!==TRIP.place)TRIP.travel(p.dataset.place,null);
  return true;
 }
 return{ways,go,arrive,hits,draw,at,menu,panel,places,click};
})();
/* for a map's own logic: is this exit joined to another map now, and go there. Both say false when the map is played on its own */
const exitOpen=id=>TRIP_TOOLS.ways().some(w=>w.exit===id);
const takeExit=id=>{const w=TRIP_TOOLS.ways().find(w=>w.exit===id);if(!w)return false;TRIP_TOOLS.go(w.to);return true};
/* ---- a picture of every floor, for the page that puts adventures together: whole, lit by day, nothing hidden, never saved ---- */
async function floorPictures(){
 const floors=[],notes=[],d=document;
 for(const sc of SCENES){
  loadRoom(sc.rooms[0].id,await warmArtworkRead(sc,{startup:true}));P1??=prog(PRE.P1);
  for(const r of sc.rooms)ALL.seen[r.id]=true;
  for(let i=0;i<6;i++){requestFrame();await new Promise(requestAnimationFrame)}
  const w=Math.min(1600,FW),h=Math.round(w*FH/FW),c=overviewPixels(w,h,now,[0,0,FW,FH]);
  floors.push({id:sc.id,name:sc.cfg.name||CFG.title,size:[FW,FH],picture:await new Promise(r=>c.toBlob(r,'image/webp',.8)),rooms:sc.rooms.map(r=>({id:r.id,name:r.name||r.id,shape:shapeOf(r).map(a=>[...a])}))});
  for(const r of sc.rooms){
   const t=d.createElement('template');t.innerHTML=inRoom(r,()=>dmAuthored(d,r).notes);
   for(const b of t.content.querySelectorAll('strong,b'))b.replaceWith('**'+b.textContent+'**');for(const li of t.content.querySelectorAll('li'))li.prepend('- ');
   for(const b of t.content.querySelectorAll('p,div,ul,details,summary,h1,h2,h3,h4'))b.append('\n\n');for(const b of t.content.querySelectorAll('li'))b.append('\n');for(const b of t.content.querySelectorAll('br'))b.replaceWith('\n');
   const text=t.content.textContent.split('\n').map(l=>l.trim()).join('\n').replace(/\n{3,}/g,'\n\n').trim();if(text)notes.push({room:r.id,name:r.name||r.id,text});
  }
 }
 return{floors,notes,exits:(CFG.exits||[]).map(({id,name,floor,x,y})=>({id,name:name||id,floor,x,y}))};
}
