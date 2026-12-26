/* Playing a .bwa adventure: which map is open, what carries over between maps, and one save for all of them.
   The adventure and its maps stay in this browser (host.js). The engine reads its side through HOST.trip (engine/trip.js).
   Progress: bwa:<adventure> holds where the party is, the time, the weather and the finished encounters;
   bwa:<adventure>:<stop>:<map>:v<n> holds each stop's own map, so one inn can be used twice, or in two adventures, and burn down in one. */
const tripKey=id=>'bwa:'+id;
function tripState(plan,saved){
 const s=saved&&typeof saved==='object'?saved:{};
 return{place:plan.places.some(p=>p.id===s.place)?s.place:plan.places[0].id,night:typeof s.night==='boolean'?s.night:plan.start.night,weather:['clear','rain','snow','storm'].includes(s.weather)?s.weather:plan.start.weather,
  done:Array.isArray(s.done)?s.done.filter(id=>plan.encounters.some(e=>e.id===id)):[]};
}
const savedTrip=plan=>{let s=null;try{s=JSON.parse(localStorage.getItem(tripKey(plan.id)))}catch{}return tripState(plan,s)};
/* every map's progress in this adventure: {'stop:map:v1': text} */
function tripEntries(id){
 const out={},own=tripKey(id)+':';
 for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(own)&&/^[\w-]+:[\w-]+:v\d+$/.test(k.slice(own.length)))out[k.slice(own.length)]=localStorage.getItem(k)}
 return out;
}
function writeTrip(id,state,entries){
 for(const k of Object.keys(tripEntries(id)))localStorage.removeItem(tripKey(id)+':'+k);
 localStorage.setItem(tripKey(id),state);for(const[k,v]of Object.entries(entries))localStorage.setItem(tripKey(id)+':'+k,v);
}
function readTripSave(plan,text){
 const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);let s;try{s=JSON.parse(text)}catch{throw Error('This is not a save file.')}
 if(plain(s)&&s.format==='bwb-save')throw Error('This save is for a single map, not for an adventure. Open that map on its own to use it.');
 if(!plain(s)||s.format!=='bwa-save'||!plain(s.adventure))throw Error('This is not a save file of an adventure.');
 if(s.schema!==1)throw Error('This save was made by a newer version of BWB.');
 if(s.adventure.id!==plan.id)throw Error(`This save is for "${s.adventure.title||s.adventure.id}", not for ${plan.title}.`);
 if(!plain(s.maps)||!Object.entries(s.maps).every(([k,v])=>/^[\w-]+:[\w-]+:v\d+$/.test(k)&&plain(v)&&plain(v.rooms)))throw Error('This save file is damaged.');
 return{savedAt:s.savedAt,state:tripState(plan,s.state),maps:s.maps};   // each map cleans its own part when it opens: imported
}
/* what a map sees of the adventure it is played in */
function makeTrip({plan,state,stop,end}){
 const id=plan.id,trip={plan,state,place:stop.id,key:tripKey(id),prefix:`${tripKey(id)}:${stop.id}:`,arrive:end||null,adopt:null,
  store(){try{localStorage.setItem(tripKey(id),JSON.stringify(state))}catch{}},
  travel:(place,to)=>travel(plan,state,place,to),
  saveFile:()=>JSON.stringify({format:'bwa-save',schema:1,adventure:{id,title:plan.title},savedAt:new Date().toISOString(),state,maps:Object.fromEntries(Object.entries(tripEntries(id)).map(([k,v])=>{try{return[k,JSON.parse(v)]}catch{return null}}).filter(Boolean))},null,1),
  readSave:text=>readTripSave(plan,text),
  emptySave:()=>({state:tripState(plan,null),maps:{}}),
  /* replaces the progress of the whole adventure and opens it there. Gives a reason when it could not, with everything as it was */
  async applySave(save){
   const was=[JSON.stringify(state),tripEntries(id)];
   try{writeTrip(id,JSON.stringify(save.state),Object.fromEntries(Object.entries(save.maps).map(([k,v])=>[k,JSON.stringify({...v,imported:true})])))}
   catch{writeTrip(id,...was);return'The browser has no room to keep this save. Your current progress is unchanged.'}
   if(await travel(plan,save.state,save.state.place,null))return null;
   writeTrip(id,...was);return'The save could not be opened. Your previous progress was restored.';
  }};
 return trip;
}
let going=null,waiting=null;   // the stop now being opened; the adventure that waits for missing maps
async function travel(plan,state,placeId,end){
 if(going===placeId)return false;   // a second click on the same pin
 const turn=beginOpen(),stop=plan.places.find(p=>p.id===placeId)||plan.places[0];going=placeId;
 try{
  const blob=await fileOf(stop.map);if(turn!==opening)return false;
  if(!(blob instanceof Blob)){askForMaps(plan,[stop]);return false}
  return!!await open(blob,turn,{trip:{plan,state,stop,end}});
 }finally{if(going===placeId)going=null}
}
function askForMaps(plan,missing){
 waiting={id:plan.id,maps:new Set(missing.map(p=>p.map))};const names=[...new Map([...missing].reverse().map(p=>[p.map,`${p.title} (${p.map}.bwb)`])).values()];
 const text=`"${plan.title}" needs ${names.length>1?'maps':'a map'} this browser does not have yet: ${names.join(', ')}. Drop ${names.length>1?'those files':'that file'} on this page.`;
 if(playing)refuse(text);else notice(text,[button('Choose files',()=>$('file').click(),'bwb-button main')]);
}
async function openAdventure(id){
 const entry=await entryOf(tripKey(id));if(!entry?.plan){refuse('This browser no longer has that adventure. Open its .bwa file again.');sessionStorage.removeItem(RESUME);showList();return}
 const plan=readPlan(entry.plan),have=new Set((await shelf()).map(e=>e.id)),missing=plan.places.filter(p=>!have.has(p.map));
 if(editing())closeEditor();
 if(missing.length){beginOpen();askForMaps(plan,missing);return}
 waiting=null;const state=savedTrip(plan);return travel(plan,state,state.place,null);
}
const keepPlan=async(plan,openedAt=Date.now())=>{const text=writePlan(plan);return remember({id:tripKey(plan.id),kind:'bwa',title:plan.title,plan:readPlan(plan),bytes:new Blob([text]).size,openedAt},null)};
const downloadPlan=plan=>{const a=el('a',{href:URL.createObjectURL(new Blob([writePlan(plan)],{type:'application/json'})),download:plan.id+'.bwa'});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)};
/* ---- a still picture of every floor of a map, for the page that puts adventures together. Taken once by the map itself, unseen, and kept ---- */
let picturing=Promise.resolve();
const picturesOf=id=>{const run=()=>takePictures(id);return picturing=picturing.then(run,run)};
async function takePictures(id){
 const entry=await entryOf(id),blob=await fileOf(id);if(!entry||!(blob instanceof Blob))throw Error('This browser does not have the map '+id);
 const stamp=framework.version+'|'+entry.build,kept=await fileOf('pictures:'+id);if(kept?.stamp===stamp)return kept;
 const pkg=await readMap(blob),page=await assemble(pkg),frame=document.createElement('iframe');let timer=0;
 try{
  const got=await new Promise((resolve,reject)=>{
   timer=setTimeout(()=>reject(Error('Its picture took too long.')),60000);
   frame.className='adventure-frame staging';frame.inert=true;
   frame.bwbHost={document,staging:true,fresh:true,pictures:resolve,assets:pkg.assets,prepared:preparedOf(pkg),ready(){},leave(){},acceptDrops(){},failed:m=>reject(Error(m))};
   frame.srcdoc=page;document.body.append(frame);
  });
  // plain copies: nothing of the frame may be kept once it is gone
  const pictures={stamp,...JSON.parse(JSON.stringify(got)),floors:await Promise.all(got.floors.map(async f=>({...JSON.parse(JSON.stringify({...f,picture:null})),picture:new Blob([await f.picture.arrayBuffer()],{type:'image/webp'})})))};
  await stored('readwrite',(_,f)=>f.put(pictures,'pictures:'+id));return pictures;
 }finally{clearTimeout(timer);try{frame.contentWindow.eval('disposeAdventure()')}catch{}frame.bwbHost=null;frame.remove();releaseAssets(pkg)}
}
