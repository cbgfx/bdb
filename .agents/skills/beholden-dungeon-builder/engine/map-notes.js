/* Session presentation records, drawn into the existing grid and DM overview. */
const MAP_TOOLS=(()=>{
 const shapes={pin:'Pin',circle:'Circle',cross:'Cross',arrow:'Arrow',square:'Grid square',text:'Text label'};
 const roomAt=(x,y)=>scene.rooms.find(r=>inRects(shapeOf(r),x,y))?.id;
 let moving=null,revision=0;
 function clean(m){
  if(!m||typeof m.id!=='string'||m.id.length>80||!SCENES.some(s=>s.id===m.floor))return null;
  if(m.kind!=='note'&&!Object.hasOwn(shapes,m.kind))return null;
  if(!['x','y'].every(k=>m[k]==null||Number.isFinite(m[k])))return null;
  if(m.kind!=='note'&&![m.x,m.y].every(Number.isFinite))return null;
  return {id:m.id,floor:m.floor,room:typeof m.room==='string'?m.room:null,object:typeof m.object==='string'?m.object:null,
   kind:m.kind,x:m.x??null,y:m.y??null,text:String(m.text??'').slice(0,m.kind==='note'?2000:48),
   elevation:String(m.elevation??'').slice(0,20),color:/^#[0-9a-f]{6}$/i.test(m.color)?m.color:'#ffcf70',
   size:Number.isFinite(m.size)&&m.size>0?m.size:60,angle:Number.isFinite(m.angle)?m.angle:0,
   snap:!!m.snap,players:m.kind!=='note'&&!!m.players};
 }
 const records=()=>ALL.mapNotes;
 const load=list=>[...new Map((Array.isArray(list)?list:[]).slice(0,300).map(clean).filter(Boolean).map(m=>[m.id,m])).values()];
 function refresh(){revision++;save();paintOverview()}
 function change(label,put=[],remove=[]){
  const ids=new Set([...put.map(m=>m.id),...remove]);
  const before=records().filter(m=>ids.has(m.id));
  const after=[...records().filter(m=>!ids.has(m.id)),...put];
  if(after.length>300)return false;
  ALL.mapNotes=after;
  BDB_UNDO.push({kind:'map-tools',label,data:{ids:[...ids],before}});
  refresh();return true;
 }
 const undo={live:d=>Array.isArray(d.ids)&&Array.isArray(d.before),undo(d){
  ALL.mapNotes=load([...records().filter(m=>!d.ids.includes(m.id)),...d.before]);refresh();
 }};
 function snapped(m,x,y){
  const r=scene.rooms.find(r=>r.id===roomAt(x,y));
  const g=(scene.solo?r?.grid:scene.cfg.grid||r?.grid)||{};
  const size=g.size||60, center=(v,o)=>(Math.floor((v-o)/size)+.5)*size+o;
  if(m.snap||m.kind==='square'){x=center(x,g.x||0);y=center(y,g.y||0)}
  x=clamp(x,0,FW);y=clamp(y,0,FH);
  return {...m,x,y,size,room:roomAt(x,y)||null};
 }
 function position(m){
  if(m.object){
   const owner=scene.rooms.find(r=>r.id===m.room);
   const env=ENV.object(m.object);
   if(env)return env.centre();
   const hit=owner&&inRoom(owner,()=>(owner.hits?.()||[]).find(h=>String(h?.id)===m.object));
   const p=hit||dmObjIndex.get(m.room+':'+m.object)?.item;
   if(Number.isFinite(p?.x)&&Number.isFinite(p?.y))return [p.x,p.y];
  }
  return [m.x,m.y];
 }
 function draw(c,dm,screenScale){
  for(const m of records()){
   if(m.floor!==scene.id||(!dm&&(m.kind==='note'||!m.players)))continue;
   const [x,y]=position(m);
   if(x===null||y===null||(!dm&&m.players&&!visibleAt(x,y)))continue;
   c.save();c.translate(x,y);c.lineWidth=4;c.lineCap='round';c.lineJoin='round';c.strokeStyle=m.color;c.fillStyle=m.color;
   c.shadowColor='#120d11';c.shadowBlur=4;c.beginPath();
   switch(m.kind){
    case 'pin':c.moveTo(0,0);c.bezierCurveTo(-39,-34,-8,-51,0,-44);c.bezierCurveTo(8,-51,39,-34,0,0);break;
    case 'circle':c.arc(0,0,22,0,Math.PI*2);break;
    case 'cross':c.moveTo(-17,-17);c.lineTo(17,17);c.moveTo(-17,17);c.lineTo(17,-17);break;
    case 'arrow':{
     c.save();c.rotate(m.angle*Math.PI/180);c.moveTo(-24,0);c.lineTo(22,0);c.lineTo(9,-12);c.moveTo(22,0);c.lineTo(9,12);c.restore();break;
    }
    case 'square':c.rect(-m.size/2,-m.size/2,m.size,m.size);c.save();c.globalAlpha=.25;c.fill();c.restore();break;
    case 'note':c.rect(-14,-18,28,34);c.moveTo(-8,-8);c.lineTo(8,-8);c.moveTo(-8,0);c.lineTo(8,0);break;
   }
   c.stroke();
   const label=m.kind==='note'?noteTitle(m):[m.text,m.elevation].filter(Boolean).join(' · ');
   if(label){
    const fontSize=Math.max(22,11/screenScale),width=Math.max(440,180/screenScale);
    c.font='bold '+fontSize+'px Georgia, serif';c.textAlign='center';c.lineWidth=5;c.strokeStyle='#120d11';
    const y=m.kind==='text'?fontSize*.3:(m.kind==='square'?m.size/2:22)+fontSize*.95;
    c.strokeText(label,0,y,width);c.fillText(label,0,y,width);
   }
   c.restore();
  }
 }
 const noteTitle=m=>{const s=m.text.split('\n')[0];return s.length>26?s.slice(0,25).trimEnd()+'\u2026':s};   // on the DM's map; the whole text is in the Notes tab
 // the editor also opens on the main map window, which has no DM stylesheet, so it carries its own
 const editorCss=`#map-tool-editor{box-sizing:border-box;width:min(460px,92vw);margin:auto;padding:18px 20px;color:#e8edf5;background:#0d1525;border:1px solid rgba(255,255,255,.16);border-radius:14px;box-shadow:0 18px 60px rgba(0,0,0,.65);font:14px system-ui,-apple-system,"Segoe UI",sans-serif;color-scheme:dark}
#map-tool-editor::backdrop{background:rgba(0,0,0,.6)}
#map-tool-editor *{box-sizing:border-box;font-family:inherit}
#map-tool-editor form{display:grid;gap:13px;margin:0}
#map-tool-editor h2{margin:0;font-size:17px;font-weight:800;color:#fbbf24}
#map-tool-editor label{display:grid;gap:5px;font-size:12px;font-weight:600;color:rgba(160,180,220,.85)}
#map-tool-editor .mt-pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}
#map-tool-editor .mt-check{display:flex;align-items:center;gap:8px;font-size:13px;color:#e8edf5}
#map-tool-editor :is(textarea,select,input:not([type=checkbox])){width:100%;min-width:0;padding:8px 10px;color:#e8edf5;background:#070c17;border:1px solid rgba(255,255,255,.16);border-radius:8px;font-size:14px}
#map-tool-editor textarea{display:block;min-height:150px;resize:vertical;line-height:1.45}
#map-tool-editor input[type=color]{height:36px;padding:3px}
#map-tool-editor input[type=checkbox]{margin:0;accent-color:#f0a500}
#map-tool-editor :is(textarea,select,input):focus-visible{outline:2px solid rgba(240,165,0,.6);outline-offset:1px}
#map-tool-editor .mt-actions{display:flex;justify-content:flex-end;gap:8px}
#map-tool-editor button{padding:8px 16px;border:1px solid rgba(255,255,255,.18);border-radius:8px;background:transparent;color:#e8edf5;font-size:13px;font-weight:700;cursor:pointer}
#map-tool-editor button[type=submit]{border-color:#f0a500;background:#f0a500;color:#0d1525}
#map-tool-editor button:hover{filter:brightness(1.12)}
#map-tool-editor [role=status]{color:#ff8c42;font-size:12px}
#map-tool-editor [role=status]:empty{display:none}`;
 function editor(d,initial,label){
  d.getElementById('map-tool-editor')?.close();
  const note=initial.kind==='note',dialog=d.createElement('dialog');
  dialog.id='map-tool-editor';
  dialog.innerHTML='<style>'+editorCss+'</style><form><h2>'+label+'</h2>'+
   (note?'<label>Only you can see this <textarea name="text" required maxlength="2000"></textarea></label>':
   '<label>Shape <select name="kind">'+Object.entries(shapes).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label>'+
   '<label>Label <input name="text" maxlength="48"></label>'+
   '<div class="mt-pair"><label>Colour <input name="color" type="color"></label>'+
   '<label>Elevation <input name="elevation" maxlength="20" placeholder="+10 ft"></label></div>'+
   '<label>Arrow direction (degrees) <input name="angle" type="number" step="any"></label>'+
   '<label class="mt-check"><input name="snap" type="checkbox"> Snap to grid centre</label>'+
   '<label class="mt-check"><input name="players" type="checkbox"> Visible to players through revealed areas</label>')+
   '<div class="mt-actions"><button type="button">Cancel</button><button type="submit">Save</button></div><div role="status"></div></form>';
  const form=dialog.querySelector('form'),fields=form.elements;
  fields.text.value=initial.text||'';
  if(!note){
   for(const key of ['kind','color','elevation','angle'])fields[key].value=initial[key];
   fields.snap.checked=initial.snap;fields.players.checked=initial.players;
  }
  const floor=scene.id, existing=records().some(m=>m.id===initial.id);
  form.onsubmit=e=>{
   e.preventDefault();
   if(scene.id!==floor||(existing&&!records().some(m=>m.id===initial.id))){
    dialog.close();return;
   }
   let next={...initial,text:fields.text.value.trim()};
   if(!note){
    Object.assign(next,{kind:fields.kind.value,color:fields.color.value,elevation:fields.elevation.value.trim(),
     angle:Number(fields.angle.value),snap:fields.snap.checked,players:fields.players.checked});
    if(next.kind==='text'&&!next.text&&!next.elevation){form.lastElementChild.textContent='Enter a label or elevation.';return}
    if(!existing||next.snap!==initial.snap||next.kind==='square'&&initial.kind!=='square')next=snapped(next,next.x,next.y);
   }
   if(change(label,[clean(next)]))dialog.close();
   else form.lastElementChild.textContent='Remove a map item before adding another.';
  };
  form.onkeydown=e=>{if(note&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();form.requestSubmit()}};
  form.querySelector('[type=button]').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  d.body.append(dialog);dialog.showModal();
 }
 const make=(kind,x=null,y=null,roomId=null,object=null)=>({id:crypto.randomUUID(),floor:scene.id,room:roomId,object,kind,
  x,y,text:'',elevation:'',color:'#ffcf70',size:60,angle:0,snap:kind!=='note',players:false});
 function itemActions(m,d){
  const name=m.kind==='note'?'DM note':'marker',group=m.kind==='note'?'DM annotations':'Markers';
  return [
   {label:'Edit '+name,group,run:()=>editor(d,m,'Edit '+name)},
   ...(m.object||m.x===null?[]:[{label:'Move '+name,group,run:()=>{moving=m.id;drawDM();if(d===document)say('Click the new position. Right-click to cancel.')}}]),
   {label:'Remove '+name,group,danger:true,run:()=>change('Remove '+name,[],[m.id])}
  ];
 }
 function worldActions(d,x,y){
  const privateDm=d!==document;
  const items=[{label:'Place marker',group:'Markers',run:()=>editor(d,make('pin',x,y,roomAt(x,y)),'Place marker')}];
  if(privateDm)items.push({label:'Add map note',group:'DM annotations',run:()=>editor(d,make('note',x,y,roomAt(x,y)),'Add map note')});
  return items;
 }
 function at(d,x,y){
  return records().filter(m=>m.floor===scene.id&&(d!==document||m.kind!=='note')).reverse().find(m=>{
   const [mx,my]=position(m);
   return mx!==null&&my!==null&&Math.hypot(x-mx,y-my)<=Math.max(35,m.kind==='square'?m.size/2:0);
  });
 }
 function register(){
  DM_ACTIONS.register(t=>{
   const d=t?.doc;
   if(!d)return [];
   const items=t.point?worldActions(d,...t.point):[];
   if(d===document||!['object','room'].includes(t.kind))return items;
   const object=t.kind==='object'?t.id:null;
   const previous=records().find(m=>m.kind==='note'&&m.floor===scene.id&&m.room===t.room.id&&m.object===object&&
    (object!==null||m.x===null));
   if(previous)return [...items,...itemActions(previous,d)];
   const x=Number.isFinite(t.object?.x)?t.object.x:null,y=Number.isFinite(t.object?.y)?t.object.y:null;
   return [...items,{label:object?'Add object note':'Add room note',group:'DM annotations',
    run:()=>editor(d,make('note',x,y,t.room.id,object),'Add DM note')}];
  });
 }
 function commit(x,y,d){
  if(!moving)return false;
  const m=records().find(m=>m.id===moving);
  if(d===document&&m?.kind==='note')return false;
  cancel();
  if(m?.floor===scene.id){
   const next=m.kind==='note'?{...m,x,y,room:roomAt(x,y)||null}:snapped(m,x,y);
   change(m.kind==='note'?'Move DM note':'Move marker',[next]);
  }
  return true;
 }
 function cancel(){if(!moving)return false;moving=null;drawDM();return true}
 function panel(d,selected){
  const el=d.getElementById('map-tools');
  const markers=records().filter(m=>m.kind!=='note');
  const clears=[['room','Clear room markers',selected&&markers.some(m=>m.floor===scene.id&&m.room===selected.id)],
   ['floor','Clear floor markers',markers.some(m=>m.floor===scene.id)],['all','Clear adventure markers',markers.length]].filter(o=>o[2]);
  const list=markers.filter(m=>m.floor===scene.id&&(!selected||m.room===selected.id));
  dmUpdate(el,(moving?'<p>Click the new position. Right-click or press Esc to cancel.</p>':'')+
   (clears.length?'<div class="bdb-toolbar">'+clears.map(([id,label])=>'<button type="button" class="bdb-button bdb-ghost" data-map-clear="'+id+'">'+label+'</button>').join('')+'</div>':'')+
   list.map(m=>'<div class="bdb-obj-row"><button type="button" class="bdb-button bdb-ghost" data-map-item="'+dmEscape(m.id)+'">'+
    dmEscape(m.text||shapes[m.kind])+'</button><small>'+(m.players?'Players':'DM only')+'</small></div>').join(''));
  el.onclick=e=>{
   const clear=e.target.closest('[data-map-clear]')?.dataset.mapClear;
   if(clear){
    const ids=markers.filter(m=>clear==='all'||m.floor===scene.id&&(clear==='floor'||m.room===selected?.id)).map(m=>m.id);
    if(ids.length)change('Clear '+clear+' markers',[],ids);
   }
   const b=e.target.closest('[data-map-item]'),m=b&&records().find(m=>m.id===b.dataset.mapItem);
   if(m){const p=b.getBoundingClientRect();dmOpenContextMenu(d,m.text||shapes[m.kind],'',{kind:'map-item'},itemActions(m,d),p.left,p.bottom,b)}
  };
 }
 /* the Notes tab: every DM note of the adventure, in full, grouped by floor */
 let focused=null;
 function notesPanel(d){
  const el=d.getElementById('dm-notes'),notes=records().filter(m=>m.kind==='note');
  const roomName=id=>{const r=CFG.rooms.find(r=>r.id===id);return r?r.name||r.id:''};
  const objectName=m=>m.object&&(ENV.object(m.object)?.name||dmObjIndex.get(m.room+':'+m.object)?.item?.name||m.object);
  const card=m=>'<article class="bdb-note'+(m.id===focused?' on':'')+'" data-note="'+dmEscape(m.id)+'"><div class="bdb-note-where">'+
   dmEscape([roomName(m.room),objectName(m)].filter(Boolean).join(' \u00b7 ')||'Whole floor')+'</div><p>'+dmEscape(m.text)+'</p>'+
   '<div class="bdb-btn-row"><button type="button" class="bdb-button bdb-ghost" data-note-do="edit">Edit</button><button type="button" class="bdb-button bdb-ghost danger" data-note-do="remove">Remove</button></div></article>';
  dmUpdate(el,'<div class="bdb-toolbar"><button type="button" class="bdb-button" data-note-do="new">New note</button><small>'+
   (notes.length?notes.length+(notes.length===1?' note':' notes')+'. Only you can see them.':'No notes yet. Right-click the map or an object to pin one there.')+'</small></div>'+
   SCENES.map(s=>{const own=notes.filter(m=>m.floor===s.id);
    return own.length?(SCENES.length>1?'<h2 class="bdb-group-title">'+dmEscape(dmWhere(s.cfg))+'</h2>':'')+own.map(card).join(''):''}).join(''));
  el.onclick=e=>{
   const what=e.target.closest('[data-note-do]')?.dataset.noteDo;if(!what)return;
   if(what==='new'){editor(d,make('note',null,null,dmLocRoom),'New note');return}
   const m=records().find(m=>m.id===e.target.closest('[data-note]')?.dataset.note);if(!m)return;
   if(what==='edit')editor(d,m,'Edit note');else change('Remove DM note',[],[m.id]);
  };
 }
 /* a click on a note in the overview opens it in the Notes tab */
 function openNote(d,x,y){
  const m=at(d,x,y);if(m?.kind!=='note')return false;
  focused=m.id;dmSelectTab(d,'dmnotes');drawDM();
  d.querySelector('.bdb-note.on')?.scrollIntoView({block:'nearest'});return true;
 }
 return {get revision(){return revision},load,draw,register,undo,at,itemActions,worldActions,commit,cancel,panel,notesPanel,openNote};
})();

