/* ============================================================================
   SESSION  (engine/session.js): save files, and the link to the runtime page.
   HOST is set when the BWB Runtime Environment shows this adventure in its frame, and null in a
   standalone page. Nothing else in the engine asks which of the two it is.
   ========================================================================== */
const HOST=(()=>{try{return window.frameElement?.bwbHost||null}catch{return null}})();
if(HOST)addEventListener('error',e=>{let up=false;try{up=ready}catch{}if(!up)HOST?.failed(e.message)});
const SCREEN=HOST?HOST.document:document;        // fullscreen belongs to the outer page, so it outlasts a change of adventure
let storeLocked=false,importing=null;            // locked: a save file has just been written; the running state must not overwrite it
const adventureIdentity=()=>({id:CFG.id,title:CFG.title,stateVersion:CFG.stateVersion||1});
const plainObject=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
function saveFile(){if(TRIP){if(!storeLocked)store();return TRIP.saveFile()}return JSON.stringify({format:'bwb-save',schema:1,adventure:adventureIdentity(),savedAt:new Date().toISOString(),state:ALL},null,1)}
/* log lines are shown as HTML. From a file, only plain text markup is kept: a save must not be able to run anything */
function plainMarkup(html){
 const t=document.createElement('template');t.innerHTML=html;
 for(const e of [...t.content.querySelectorAll('*')]){
  if(/^(SCRIPT|STYLE|TEMPLATE)$/i.test(e.tagName))e.remove();
  else if(!/^(B|I|EM|STRONG|U|BR|SPAN|SMALL|P|UL|OL|LI|CODE|SUP|SUB)$/.test(e.tagName))e.replaceWith(e.textContent);
  else for(const a of [...e.attributes])if(a.name!=='class')e.removeAttribute(a.name);
 }
 return t.innerHTML;
}
/* every string in a loaded state: rooms show their state in the DM window as HTML, so markup is kept only as plain text markup */
const plainState=v=>Array.isArray(v)?v.map(plainState):plainObject(v)?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,plainState(x)])):typeof v==='string'&&v.includes('<')?plainMarkup(v):v;
/* Map notes and labels are rendered as text. Keep their literal punctuation in an imported undo entry. */
function restoreMapUndoText(input,output){
 if(input?.kind==='map-tools'&&plainObject(input.data))output.data.before=MAP_TOOLS.load(input.data.before);
 if(Array.isArray(input?.items))input.items.forEach((item,i)=>restoreMapUndoText(item,output.items[i]));
}
/* a map's state from a file: markup in it is reduced to plain text markup, and what is not a state at all is refused */
function cleanState(raw){
 const st=plainState(raw);delete st?.imported;
 if(plainObject(st)){
  if(Array.isArray(raw.mapNotes))st.mapNotes=MAP_TOOLS.load(raw.mapNotes);
  if(Array.isArray(raw.undo))raw.undo.forEach((entry,i)=>restoreMapUndoText(entry,st.undo[i]));
  if(Array.isArray(st.log))st.log=st.log.filter(l=>plainObject(l)&&typeof l.html==='string');
 }
 if(!plainObject(st)||!plainObject(st.rooms)||!Object.values(st.rooms).every(plainObject)||st.seen!=null&&!plainObject(st.seen)||st.light!=null&&!plainObject(st.light)||st.log!=null&&!Array.isArray(st.log))throw Error('This save file is damaged.');
 if(st.view!=null&&!validSavedView(st.view))throw Error('This save file has invalid map coordinates or zoom.');
 return st;
}
/* a save belongs to one adventure and one stateVersion. Returns the save, or throws the reason in plain words */
function readSaveFile(text){
 if(TRIP)return TRIP.readSave(text);   // inside a .bwa adventure a save holds all its maps
 let s;try{s=JSON.parse(text)}catch{throw Error('This is not a BWB save file.')}
 const me=adventureIdentity();
 if(!plainObject(s)||s.format!=='bwb-save'||!plainObject(s.adventure))throw Error('This is not a BWB save file.');
 if(s.schema!==1)throw Error('This save was made by a newer version of BWB.');
 if(s.adventure.id!==me.id)throw Error(`This save is for "${s.adventure.title||s.adventure.id}", not for ${me.title}.`);
 if(s.adventure.stateVersion!==me.stateVersion)throw Error(`This save is from version ${s.adventure.stateVersion} of this adventure's progress. This build uses version ${me.stateVersion}.`);
 s.state=cleanState(s.state);
 return s;
}
const validSavedView=v=>plainObject(v)&&[v.z,v.cx,v.cy].every(Number.isFinite)&&v.z>=1;
const checkpointKey=()=>(TRIP?TRIP.key:KEY())+':checkpoint';
function checkpoint(){
 try{localStorage.setItem(checkpointKey(),saveFile());return true}
 catch{importing={error:'Could not create a recovery checkpoint. Export a save to keep a backup.'};return false}
}
function hasCheckpoint(){
 try{return localStorage.getItem(checkpointKey())!==null}catch{return false}
}
function chooseCheckpoint(){
 try{
  const text=localStorage.getItem(checkpointKey());
  if(text===null)throw Error('A recovery checkpoint is unavailable.');
  importing={save:readSaveFile(text),checkpoint:true};
 }catch(e){importing={error:e.message}}
}
function exportSave(doc=document){
 const a=doc.createElement('a'),url=URL.createObjectURL(new Blob([saveFile()],{type:'application/json'}));
 a.href=url;a.download=`${TRIP?TRIP.plan.id:CFG.id}-${new Date().toISOString().slice(0,16).replace(/[:T]/g,'-')}.bwb-save.json`;
 doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function chooseSave(doc=document){
 const i=doc.createElement('input');i.type='file';i.accept='.json,application/json';i.hidden=true;i.id='bwb-save-input';doc.getElementById(i.id)?.remove();
 i.onchange=async()=>{const f=i.files[0];i.remove();if(!f)return;
  try{importing={save:readSaveFile(await f.text())}}catch(e){importing={error:e.message}}
  drawDM()};
 doc.body.append(i);i.click();
}
/* replaces the progress of this adventure, and starts it again from there */
function applySave(save){
 if(!checkpoint()){drawDM();return}
 if(TRIP){applyTripSave(save);return}
 try{localStorage.setItem(KEY(),JSON.stringify(save.state))}
 catch{importing={error:'The browser has no room to keep this save. Your current progress is unchanged.'};drawDM();return}
 storeLocked=true;clearTimeout(storeT);
 if(!HOST){location.reload();return}
 HOST.reopen().then(opened=>{
  if(opened||window.frameElement?.bwbHost!==HOST)return;
  storeLocked=false;store();
  importing={error:'The save could not be opened. Your previous progress was restored.'};drawDM();
 });
}
function applyTripSave(save){
 storeLocked=true;clearTimeout(storeT);
 TRIP.applySave(save).then(error=>{if(!error||window.frameElement?.bwbHost!==HOST)return;storeLocked=false;importing={error};drawDM()});
}
/* The runtime calls this before it removes the frame. Removing the frame ends every timer, listener and frame loop;
   this writes the last progress and gives back at once what the browser would otherwise free in its own time. */
function disposeAdventure(){
 clearTimeout(storeT);if(ALL&&!storeLocked)store();storeLocked=true;ready=false;
 if(DM&&!DM.closed)DM.close();
 cancelAll();cancelScenePreparation();
 artworkEncoder?.terminate();ARTWORK_DISK.db?.then(db=>db?.close());
 gl.getExtension('WEBGL_lose_context')?.loseContext();
 for(const c of document.querySelectorAll('canvas'))c.width=c.height=0;
}
