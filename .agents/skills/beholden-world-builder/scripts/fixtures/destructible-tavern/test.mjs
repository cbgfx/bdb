/* The Destructible Tavern: acceptance test for canonical environmental destruction.
   Run with:  node scripts/test.mjs scripts/fixtures/destructible-tavern */
export default async d => {
 const block = (x, y, s = 12) => d.ev(`(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=()=>0;try{frame(5000)}finally{window.requestAnimationFrame=raf}const k=gl.canvas.width/W,n=Math.max(1,Math.round(${s}*k)),b=new Uint8Array(n*n*4),r=Math.floor(n/2);gl.readPixels(Math.round(${x}*k)-r,gl.canvas.height-Math.round(${y}*k)-r,n,n,gl.RGBA,gl.UNSIGNED_BYTE,b);return Array.from(b).filter((_,i)=>i%4!==3)})()`);
 const diff = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length;
 const lum = a => a.reduce((s, v) => s + v, 0) / a.length;
 const env = id => d.ev(`(()=>{const o=ENV.object('${id}').state();return{s:o.s,f:o.f,b:o.b}})()`);
 const clear = (a, b) => d.ev(`(sightFrame(),clearLine(${a},${b}))`);
 const sprite = id => d.ev(`TAVERN.layers.architecture().concat(TAVERN.layers.furniture()).find(i=>i.id==='env-${id}').sprite`);
 const painted = () => d.ev(`({paint:PREPARED_STATE.paintCalls,sprite:PREPARED_STATE.spritePaintCalls,tile:PREPARED_STATE.tilePaintCalls,enabled:PREPARED_STATE.enabled})`);
 const settle = () => d.rest(2600);
 // what the DM does: right-click the object in the overview, then click the item, with the real pointer. Never command() or click():
 // those pass while the menu or the pointer path is broken. Interactions lists only what has something to do in play (the hearth)
 const LABEL = { ignite: /^Ignite(?! within)/, burn: /^(Char|Destroy)$/, break: /^(Break|Destroy)/, destroy: /^Destroy/, discover: /^Discover/, breach: /^Breach/, extinguish: /^Extinguish/, restore: /^Restore/ };
 const tab = id => d.dmTap(`[data-tab="${id}"]`);
 const AT = { table: [760, 470], shelf: [720, 152], bench: [1000, 700], bush: [210, 250], grass: [230, 820], windowN: [399, 300], windowS: [399, 780], door: [399, 540], wall: [1401, 540], anvil: [150, 420], strongbox: [1300, 300], pillar: [600, 720], notice: [980, 134], cask: [960, 540] };
 const objectMenu = async id => {
  await tab('map'); await d.dmTap(await overview(...AT[id]), 'right');
  return d.dmEv(`[...document.querySelectorAll('#dm-ctx-menu .bwb-ctx-item')].map(e=>(e.disabled?'x ':'')+e.querySelector('span').textContent.trim())`);
 };
 const choose = async (items, test) => { const i = items.findIndex(test); if (i < 0) throw Error('No such item among: ' + items.join(', ')); await d.dmTap(`#dm-ctx-menu [data-ctx-idx="${i}"]`) };
 const dm = async c => { const [kind, action, id] = c.split(':'), forced = /\((override|authorize)\)/; await choose(await objectMenu(id), t => LABEL[action].test(t) && forced.test(t) === (kind === 'envAuth')) };
 const playerMenu = () => d.ev(`(()=>{const m=document.getElementById('dm-ctx-menu');return m&&!m.hidden?m.innerText:''})()`), dmMenu = () => d.dmEv(`(()=>{const m=document.getElementById('dm-ctx-menu');return m&&!m.hidden?m.innerText:''})()`);
 const overview = (x, y) => d.dmEv(`(()=>{const b=document.getElementById('ovc').getBoundingClientRect();return[b.left+${x}/1920*b.width,b.top+${y}/1080*b.height]})()`);
 const IDLE_MS = 3000;
 const quickIdle = () => d.ev(`(SCENE_ART.lazyIdleMs=${IDLE_MS},clearTimeout(SCENE_ART.lazySweep),SCENE_ART.lazySweep=0,scheduleLazySweep())`);   // a sweep already waiting has the usual long delay
 const resident = () => d.ev(`(()=>{const e=SCENE_ART.entries.get(scene.id);let eager=0,lazy=0,n=0;for(const r of scene.rooms){const im=e.images[r.id]||{};for(const k of Object.keys(im)){if(!k.startsWith('env:'))continue;const s=im[k],b=s.w*s.h*(s.m===ZERO?4:8);if(r.lazySprites&&Object.hasOwn(r.lazySprites,k)){lazy+=b;n++}else eager+=b}}
  const all=typeof PREPARED_ART!=='undefined'&&PREPARED_ART?.records?Object.entries(PREPARED_ART.records).filter(([k])=>/^sprite\\/ground\\/[^/]+\\/env:/.test(k)).reduce((s,[,r])=>s+r.w*r.h*8,0):null;
  const mb=b=>Math.round(b/104857.6)/10;return{eagerMB:mb(eager),lazyMB:mb(lazy),lazyCount:n,allStatesMB:all==null?null:mb(all),sceneMB:mb(SCENE_ART.bytes),loads:SCENE_ART.lazyLoads,evicted:SCENE_ART.lazyEvicted}})()`);
 const SAMPLES = [[760, 470], [720, 152], [720, 200], [1000, 700], [399, 300], [430, 540], [1401, 540], [1360, 540], [210, 250], [230, 820], [900, 600], [150, 420], [1300, 300], [980, 134]];
 const frameAt = async () => Promise.all(SAMPLES.map(([x, y]) => block(x, y)));

 await quickIdle();
 d.check('two floors; the tavern has fog and occlusion and thirteen destructible objects, the cellar one',
  await d.ev(`SCENES.length===2&&fogOn()&&occOn()&&ENV.query().length===13&&ENV.query({floor:'cellar'}).length===1`));
 d.check('canonical material registry is loaded (coverage is enforced by check-materials.mjs) without touching graphical material maps',
  await d.ev(`Object.keys(CANONICAL_ASSET_MATERIALS.assets).length>=258&&Object.keys(CANONICAL_MATERIALS.materials).length>=37&&!('height' in CANONICAL_MATERIALS.materials.wood)&&!('shine' in CANONICAL_MATERIALS.materials.iron)`));
 d.check('damage states are lazy and unreachable states are omitted during compilation',
  await d.ev(`ENV.lazy&&Object.keys(room.lazySprites).length>20&&Object.keys(room.sprites).filter(k=>k.startsWith('env:')).every(k=>/:intact$/.test(k))` +
   `&&!Object.keys(room.lazySprites).some(k=>k.startsWith('env:pillar:'))` +
   `&&!Object.keys(room.lazySprites).some(k=>k==='env:wall:scorched'||k==='env:windowN:charred')`));
 const res0 = await resident();
 console.log(`INFO  at load: ${JSON.stringify(res0)}`);
 d.check('at load no damage state occupies GPU memory', res0.lazyMB === 0 && res0.lazyCount === 0, JSON.stringify(res0));
 const before = await frameAt(), painted0 = await painted();
 await d.shot('01-intact');
 d.check('DM window opens with tabbed Beholden interface and standardized object rows', await d.openDM());
 await tab('interactions');
 await d.sleep(250);
 const rows = () => d.dmEv(`[...document.querySelectorAll('#objects .bwb-obj-row')].filter(r=>!r.hidden).map(r=>r.dataset.ctxObj||r.querySelector('.bwb-kebab')?.dataset.kebabObj)`);
 d.check('Interactions lists what has something to do in play, the secret door and the hearth, and no competing legacy env panel',
  (await rows()).sort().join() === 'hearth,wall' && await d.dmEv(`!document.querySelector('[data-c*="probe:"]')`), (await rows()).join());

 // ---- physical materials & explicit component masks ----
 d.check('stone wall, glass and an iron chain cannot be ignited (reasons reported)',
  await d.ev(`ENV.eligible('wall','ignite').ok===false&&/cannot be told to ignite/.test(ENV.eligible('wall','ignite').reason)&&ENV.eligible('windowN','ignite').ok===false&&ENV.materialOf('linkedChain').flammability===0`));
 d.check('composite: the anvil ignites through its oak stump, a quarter of it burns, the iron resists',
  await d.ev(`(()=>{const p=ENV.object('anvil').physical;return ENV.eligible('anvil','ignite').ok&&p.burnShare===.25&&p.resists.some(c=>c.id==='iron')&&p.breakability==='bends'})()`));
 d.check('composite artwork: burning chars the stump and leaves the polished iron exactly as painted', await d.ev(`(()=>{
  const sc=scene,r=room,e=makeSceneEntry(sc),paint=n=>withSceneArt(sc,e,false,()=>{setRoom(r);reseed(40);return (r.sprites[n]||r.lazySprites[n])()});
  const A=paint('env:anvil:intact'),B=paint('env:anvil:charred'),w=A.a.canvas.width,h=A.a.canvas.height,a=A.a.getImageData(0,0,w,h).data,m=A.m.getImageData(0,0,w,h).data,b=B.a.getImageData(0,0,w,h).data;
  let iron=0,same=0,wood=0,changed=0;for(let i=0;i<a.length;i+=4){if(a[i+3]<200)continue;const d=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);if(m[i+1]>=150){iron++;if(d===0)same++}else{wood++;if(d>24)changed++}}
  for(const L of[A,B]){L.a.canvas.width=0;L.m.canvas.width=0}return iron>200&&same/iron>.995&&changed/wood>.5})()`));
 d.check('explicit componentMasks preserves matte non-shiny fireproof stone (shine=0) during charring', await d.ev(`(()=>{
  const ob={id:'_maskTest',kind:'furniture',size:[60,60],physical:ENV_MATERIALS.resolve({materials:[['stone',.5,'cap'],['wood',.5,'base']]}),
   componentMasks:{stone:ctx=>{ctx.fillRect(-20,-20,40,20)}},
   paint:L=>{L.a.fillStyle='#8c7a66';L.a.fillRect(-20,0,40,20);L.a.fillStyle='#9a9894';L.a.fillRect(-20,-20,40,20);L.m.fillStyle='rgb(140,0,80)';L.m.fillRect(-20,-20,40,40)}};
  const sp=ENV_ART.sprites(ob),A=sp['env:_maskTest:intact'](),B=sp['env:_maskTest:charred']();
  const w=A.a.canvas.width,h=A.a.canvas.height,a=A.a.getImageData(0,0,w,h).data,b=B.a.getImageData(0,0,w,h).data,cy=Math.round(h/2);
  let stone=0,same=0,wood=0,changed=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(a[i+3]<200)continue;const d=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);if(y<cy-2){stone++;if(d===0)same++}else if(y>cy+2){wood++;if(d>24)changed++}}
  for(const L of[A,B]){L.a.canvas.width=0;L.m.canvas.width=0}return stone>200&&same/stone>.99&&wood>200&&changed/wood>.5})()`));
 d.check('per-object override: the dead hawthorn burns where a living bush would not',
  await d.ev(`ENV.eligible('bush','ignite').ok&&ENV.materialOf('bush').flammability<2`));
 d.check('dungeon override: ale-soaked counter and renamed oak here, canonical registry unchanged',
  await d.ev(`ENV.materialOf('tavernCounter').primary==='aleSoakedWood'&&ENV.materialOf('tavernCounter').flammability===1&&ENV.materials.registry.materials.wood.name==='Old seasoned oak'&&CANONICAL_MATERIALS.materials.wood.name==='Seasoned timber'&&CANONICAL_ASSET_MATERIALS.assets.tavernCounter[0][0]==='wood'`));
 d.check('material filter: a spell area that only affects glass finds the two windows',
  await d.ev(`JSON.stringify(ENV.query({area:{kind:'circle',center:[900,540],radius:900},filter:{family:'glass'}}).map(q=>q.id).sort())==='["windowN","windowS"]'`));

 // ---- Direct map interaction: BWB always runs in DM mode, so the map gives DM_ACTIONS menus with no switch ----
 d.check('always DM mode: there is no map-mode switch', await d.ev(`typeof dmMapMode==="undefined"&&!$('bMap')`) && !(await d.dmEv(`!!document.querySelector('[data-c="dmmapmode"]')`)));
 await d.rightTap(760, 470);
 d.check('right-clicking a map object opens its DM_ACTIONS menu straight away', /Round table[\s\S]*Ignite/.test(await playerMenu()));
 await d.tapAt(1100, 1040);
 d.check('a click on empty ground closes it and changes nothing', (await playerMenu()) === '' && (await d.ev(`ENV.object('table').state().s`)) === 'intact');
 await tab('map');
 await d.dmTap(await overview(1401, 540), 'right');
 d.check('DM overview right-click prioritizes object hitboxes over room boundaries', /Storeroom secret door[\s\S]*Discover/.test(await dmMenu()));
 await d.dmTap('#ovk');
 await d.wheel(960, 540, -320); await d.sleep(200);
 await d.rightTap(760, 470);
 d.check('zoomed in: right-clicking a battle map object opens its DM_ACTIONS menu', /Round table[\s\S]*Ignite/.test(await playerMenu()));
 await d.shot('01b-dm-map-ctx');
 await d.tapAt(900, 620);
 d.check('a click elsewhere closes it', (await playerMenu()) === '');
 await d.key('0');

 // ---- the front door: a player's click on the closed leaf swings it, and the stone piers beside it always block ----
 await d.tap('door'); await settle();
 d.check('a click on the front door opens it, and only the gap between the piers is clear', await d.ev(`ENV.object('door').state().o`) === 1 && await clear('380,540', '440,540') && !(await clear('380,498', '440,498')) && !(await clear('380,582', '440,582')));
 await d.tap('door'); await settle();
 d.check('another click closes it and blocks the doorway again', await d.ev(`ENV.object('door').state().o`) === 0 && !(await clear('380,540', '440,540')));

 // ---- the hearth: canonical assembly, connected by the engine ----
 await d.tap('hearth'); await d.sleep(2500);
 d.check('a click on the map puts the hearth out', !(await d.state()).hearthOn && await d.ev(`anim.hearthFire<.2`));
 await d.rightTap(1180, 175);
 d.check('its map menu offers Light', /Hearth[\s\S]*Extinguished[\s\S]*Light/.test(await playerMenu()));
 await d.tapAt(900, 620); await tab('interactions');
 await d.dmTap('[data-ctx-obj="hearth"] [data-c="taproom>hearth"]'); await d.sleep(2500);
 d.check('the DM row lights it again', (await d.state()).hearthOn && await d.ev(`anim.hearthFire>.9`));
 // a Sleet Storm douses the hearth for good: undoing or removing the storm never relights it
 const sleet = await d.ev(`(()=>{const r=castCanonicalSpell('s_sleet_storm',{x:1180,y:200});return r.id})()`);
 await d.sleep(2500);
 d.check('a Sleet Storm over the hearth puts it out', !(await d.state()).hearthOn);
 d.check('undoing the storm removes only the storm', await d.ev(`BWB_UNDO.peek()?.kind!=='env'&&BWB_UNDO.undo()?.ok&&!BWB_SPELLS.list().some(s=>s.id===${JSON.stringify(sleet)})`));
 await d.sleep(2500);
 d.check('the hearth stays out after the storm is undone', !(await d.state()).hearthOn && await d.ev(`anim.hearthFire<.2`));
 await d.dmTap('[data-ctx-obj="hearth"] [data-c="taproom>hearth"]'); await d.sleep(2500);
 d.check('the DM can still light it again', (await d.state()).hearthOn);

 // ---- Interactions tab: only what can be done, grouping, room scoping, filters ----
 d.check('Interactions groups its rows into non-empty layer categories, Interactive expanded', await d.dmEv(`(()=>{
  const cats=[...document.querySelectorAll('#objects .bwb-layer-cat')];
  return cats.length===1&&cats[0].dataset.layerCat==='interactive'&&cats[0].open&&cats.every(c=>c.querySelector('.bwb-obj-row'))})()`));
 d.check('plain doors and scenery that could only be damaged stay in the map menus', !(await rows()).some(id => ['door', 'table', 'bush', 'grass', 'anvil', 'pillar'].includes(id)));
 await d.dmShot('dm-01-interactions');
 d.check('room scoping: the Taproom shows its hearth, the Yard has nothing to do', await d.dmEv(`(()=>{
  const pick=val=>{document.getElementById('dm-loc-trigger').click();document.querySelector('[data-loc="'+val+'"]').click()},text=()=>document.getElementById('objects').textContent;
  pick('room:taproom');const tap=text();pick('room:yard');const yard=text();pick('room:taproom');pick('floor:0');
  return /Hearth/.test(tap)&&!/Hearth|Secret door/i.test(yard)})()`));
 d.check('search filter, Modified only toggle, and collapse preferences persist across tab switches', await d.dmEv(`(()=>{
  const cat=()=>document.querySelector('[data-layer-cat="interactive"]'),shown=()=>[...document.querySelectorAll('#objects .bwb-obj-row')].filter(r=>!r.hidden).map(r=>r.textContent);
  const there=()=>{document.querySelector('[data-tab="map"]').click();document.querySelector('[data-tab="interactions"]').click()};
  const inp=document.getElementById('int-filter'),type=v=>{inp.value=v;inp.dispatchEvent(new Event('input',{bubbles:true}))};
  type('hearth');const filtered=shown();there();const keptQuery=document.getElementById('int-filter').value==='hearth';type('');
  cat().open=false;cat().dispatchEvent(new Event('toggle'));there();const keptClosed=cat().open===false;cat().open=true;cat().dispatchEvent(new Event('toggle'));
  const mod=document.getElementById('int-mod-only');mod.click();const modified=shown();mod.click();
  return filtered.length===1&&/Hearth/.test(filtered[0])&&keptQuery&&keptClosed&&modified.every(t=>!/secret door/i.test(t))})()`));
 const anvilMenu = await objectMenu('anvil');
 await choose(anvilMenu, t => t === 'Inspect');
 await d.sleep(150);
 d.check('contextual Inspect action displays detailed composite material metadata in DM window', await d.dmEv(`(()=>{
  const card=document.getElementById('dm-inspect-card');
  return !!(card&&!card.hidden&&/75% iron/.test(card.textContent)&&/25% wood/.test(card.textContent)&&/Flammability/.test(card.textContent))})()`));
 await d.dmShot('dm-01b-inspect');
 await d.dmTap('#dm-inspect-close');

 // ---- DM_ACTIONS context menu on destructible objects ----
 const tableMenu = await objectMenu('table');
 d.check('DM context menu on Round table exposes Ignite, Scorch and one way to destroy it', !tableMenu.includes('Break') && ['Ignite', 'Scorch', 'Destroy'].every(t => tableMenu.includes(t)), tableMenu.join());
 await d.dmShot('dm-02-ctx-table');
 await choose(await d.dmEv(`[...document.querySelectorAll('#dm-ctx-menu .bwb-ctx-item')].map(e=>e.querySelector('span').textContent.trim())`), t => t === 'Ignite');
 await settle();

 // ---- 1. Igniting a table (via context menu above) ----
 const warm0 = lum(await block(760, 600, 30));
 const t1 = await env('table');
 d.check('igniting the round table via DM context menu: burning, scorched, scorch mark beneath it',
  t1.f === 1 && t1.s === 'scorched' && await d.ev(`TAVERN.st().d.some(x=>x.of==='table'&&x.k==='scorch')`), JSON.stringify(t1));
 d.check('the scorched table artwork arrived and is drawn (no fallback left)',
  await d.ev(`(()=>{const i=TAVERN.layers.furniture().find(i=>i.id==='env-table');return i.sprite==='env:table:scorched'&&!i.fallback&&!!IMG['env:table:scorched']})()`));
 d.check('fire spread is proposed in DM_ACTIONS context menu without auto-igniting neighbours',
  await d.ev(`ENV.spreadProposals().some(p=>p.id==='bench')&&!ENV.object('bench').state().f`) &&
  (await objectMenu('table')).some(t => /^Ignite within \d+ ft \(\d+\)/.test(t)));
 await d.shot('02-table-burning');

 // ---- 2. Burning a bookshelf until it collapses; its occlusion goes with it ----
 d.check('standing bookshelf blocks light and sight', !(await clear('720,132', '720,176')));
 await dm('env:ignite:shelf'); await dm('env:burn:shelf'); await settle();
 d.check('burning bookshelf chars and still stands, still blocking', (await env('shelf')).s === 'charred' && !(await clear('720,132', '720,176')));
 await d.shot('03-shelf-charred');
 await dm('env:burn:shelf'); await settle();
 const sh = await env('shelf');
 d.check('burnt-out bookshelf collapses into burning ash and no longer blocks', sh.s === 'wrecked' && sh.b === 1 && sh.f === 1 && await clear('720,132', '720,176') && await sprite('shelf') === 'env:shelf:wreckedBurnt');

 // ---- 3. Breaking a window ----
 await dm('env:break:windowN'); await settle();
 d.check('breaking the north window leaves jagged glass and shards; it can now be climbed through', (await env('windowN')).s === 'broken' && await sprite('windowN') === 'env:windowN:broken' &&
  await d.ev(`ENV.navigation().openings.find(o=>o.id==='windowN').passable`));

 // ---- 4. Destroying a door: a genuine opening ----
 d.check('closed front door blocks sight and movement to the yard', !(await clear('380,540', '440,540')) && await d.ev(`ENV.blocksMovement('ground',[380,540],[440,540])`));
 await dm('env:destroy:door'); await settle();
 d.check('destroyed door: open to light, sight and movement; a splintered stub; no player hit', (await env('door')).s === 'wrecked' && await clear('380,540', '440,540') &&
  await d.ev(`!ENV.blocksMovement('ground',[380,540],[440,540])&&!room.hits().some(h=>h.id==='door')&&TAVERN.doors()[0].open===1`));

 // ---- 5. Canonical 3-state secret door: undiscovered -> discovered -> opened -> closed -> breached ----
 const wallBefore = await block(1401, 540);
 d.check('undiscovered secret door: no player hitbox, blocks light and movement, storeroom concealed',
  !(await clear('1370,540', '1440,540')) && await d.ev(`!room.hits().some(h=>h.id==='wall')&&ENV.blocksMovement('ground',[1370,540],[1440,540])&&!ALL.seen.storeroom`));
 await dm('env:discover:wall'); await settle();
 d.check('discovered secret door: subtle seam sprite shown, player hitbox enabled, still blocks until opened',
  await sprite('wall') === 'env:wall:discovered' && await d.ev(`room.hits().some(h=>h.id==='wall')&&ENV.blocksMovement('ground',[1370,540],[1440,540])&&!ALL.seen.storeroom`) && !(await clear('1370,540', '1440,540')));
 await d.shot('03b-secret-discovered');
 await d.tap('wall'); await d.sleep(1600);
 d.check('opened secret door: slides smoothly into wall recess, exposes floor, updates occlusion and reveals storeroom',
  await d.ev(`ENV.object('wall').state().o===1&&Math.abs(ENV.object('wall').pose().y-540)>100&&!ENV.blocksMovement('ground',[1370,540],[1440,540])&&ALL.seen.storeroom===true&&visibleAt(1600,540)`) && await clear('1370,540', '1440,540'));
 await d.shot('03c-secret-opened');
 await d.tap('wall'); await d.sleep(1600);
 d.check('closing secret door restores occlusion without re-fogging discovered storeroom',
  await d.ev(`ENV.object('wall').state().o===0&&ENV.blocksMovement('ground',[1370,540],[1440,540])&&ALL.seen.storeroom===true`) && !(await clear('1370,540', '1440,540')));
 await d.ev(`ALL.seen.storeroom=false;save()`);
 await dm('env:breach:wall'); await settle();
 d.check('breached secret door: light, sight and movement pass through the breach; the rest of the section still blocks',
  (await env('wall')).s === 'breached' && await clear('1370,540', '1440,540') && !(await clear('1370,470', '1440,470')) && !(await clear('1370,612', '1440,612')) &&
  await d.ev(`!ENV.blocksMovement('ground',[1370,540],[1440,540])&&ENV.blocksMovement('ground',[1370,470],[1440,470])`));
 d.check('like a door opening, the breach reveals the storeroom, and the transaction records it',
  await d.ev(`ALL.seen.storeroom===true&&visibleAt(1600,540)&&ENV.history().at(-1).revealed.includes('storeroom')`));
 d.check('the breach shows what is beneath the wall instead of wall stone', diff(wallBefore, await block(1401, 540)) > 12);
 await d.shot('04-breach-door-window');

 // ---- burned vegetation, splintered furniture, a composite burning out ----
 await dm('env:ignite:bush'); await dm('env:burn:bush'); await dm('env:ignite:grass'); await dm('env:break:bench'); await settle();
 d.check('burning vegetation chars; broken long table splinters into its own pieces',
  (await env('bush')).s === 'charred' && (await env('bench')).s === 'wrecked' && (await env('bench')).b === 0);
 await dm('env:ignite:anvil'); await settle();
 d.check('composite status is as plain as any other',
  await d.ev(`(()=>{const r=TAVERN.dmObjects().find(x=>x.id==='anvil');return r.status==='Scorched, burning'&&r.effects[0]==='Burning'})()`));
 await dm('env:burn:anvil'); await dm('env:burn:anvil'); await settle();
 d.check('the anvil\'s stump burns away; the iron anvil stands intact in the ashes',
  (await env('anvil')).s === 'wrecked' && (await env('anvil')).b === 1 && await sprite('anvil') === 'env:anvil:wreckedBurnt' &&
  await d.ev(`/Burnt.*iron intact/.test(TAVERN.dmObjects().find(x=>x.id==='anvil').status)`));

 // ---- protected objects via DM_ACTIONS ----
 d.check('indestructible pillar: disabled in context menu, and not even an override changes it',
  (await objectMenu('pillar')).some(t => /^x Indestructible/.test(t)) &&
  await d.ev(`ENV.apply({action:'destroy',ids:['pillar'],force:true,authorize:true}).skipped[0].reason==='indestructible'`));
 d.check('warded strongbox: only deliberate DM override actions are offered in context menu',
  (await objectMenu('strongbox').then(t => t.some(x => /^Ignite.*\(override\)/.test(x)) && !t.some(x => /^Ignite/.test(x) && !/override/.test(x)))));
 await dm('envAuth:ignite:strongbox'); await settle();
 d.check('the override ignites the strongbox', (await env('strongbox')).f === 1);
 d.check('puzzle-critical notice board: an area effect passes it by, with the reason',
  await d.ev(`(()=>{const r=ENV.apply({action:'ignite',area:{kind:'circle',center:[980,134],radius:60}});return r.tx===null&&r.skipped[0].id==='notice'&&/puzzle-critical/.test(r.skipped[0].reason)})()`));
 await dm('envAuth:destroy:notice'); await settle();
 d.check('with the DM\'s authorization the riddle is destroyed, and the linked puzzle state says so',
  (await env('notice')).s === 'wrecked' && await d.ev(`S.riddle==='lost'`));

 // ---- performance and residency with fires burning ----
 const burning = await d.ev(`ENV.query().filter(q=>q.burning).length`);
 const fps = await d.ev(`new Promise(r=>{let n=0,t=performance.now();(function f(){n++;performance.now()-t>2000?r(Math.round(n/2)):requestAnimationFrame(f)})()})`);
 const idle = await d.idle();
 console.log(`INFO  ${burning} fires burning: ${fps} fps, ${idle.paints} paints in 1 s at rest, ${idle.shading} full-floor shading passes`);
 d.check('with fires burning the settled page still paints at the decorative rate and does not reshade the floor', idle.paints <= 36 && idle.shading === 0, JSON.stringify(idle));
 await d.sleep(IDLE_MS * 1.5 + 500);   // pictures of earlier states are dropped after a while unseen
 const resPeak = await resident(), unseen = await d.ev(`Object.values(SCENE_ART.entries.get(scene.id).images).flatMap(im=>Object.keys(im)).filter(k=>{const[e,id,s,more]=k.split(':'),ob=e==='env'&&more===undefined&&s!=='intact'&&ENV.object(id);return ob&&ob.set.spriteFor(ob)!==k})`);
 console.log(`INFO  every damage state on screen: ${JSON.stringify(resPeak)}`);
 d.check('resident damage art is only what is shown', resPeak.lazyCount > 0 && !unseen.length, unseen.join());
 d.check('damaged pictures were made at play, none slowly', await d.ev('PREPARED_STATE.made>5&&PREPARED_STATE.madeMax<400'), await d.ev('JSON.stringify([PREPARED_STATE.made,PREPARED_STATE.madeMs,PREPARED_STATE.madeMax])'));
 const stall = await d.ev(`new Promise(r=>{let last=performance.now(),worst=0,run=true;(function f(){const t=performance.now();worst=Math.max(worst,t-last);last=t;if(run)requestAnimationFrame(f)})();
  setTimeout(()=>{const t=performance.now();ENV.apply({action:'crack',ids:['windowS']});const applyMs=performance.now()-t;setTimeout(()=>{run=false;r({worst:Math.round(worst),applyMs:Math.round(applyMs*10)/10})},1200)},300)})`);
 console.log(`INFO  cracking a window while drawing: apply ${stall.applyMs} ms, longest frame gap ${stall.worst} ms`);
 d.timed('applying a change does not stall the frame', stall.applyMs < 16 && stall.worst < 80, JSON.stringify(stall));
 await d.shot('05-everything-damaged');

 // ---- 6. Extinguishing ----
 await dm('env:extinguish:table'); await d.sleep(1200);   // smoke passes
 const tx = await env('table');
 d.check('extinguishing the table: fire out, char remains, a plume of smoke lingers', tx.f === 0 && tx.s === 'scorched' && await d.ev(`anim.env.smoke.table!=null`));
 const warmAfterOut = lum(await block(760, 600, 30));
 d.check('the extinguished table no longer lights the surrounding floor as brightly as when burning', warm0 > warmAfterOut * 1.04, `${warm0.toFixed(1)} -> ${warmAfterOut.toFixed(1)}`);
 for (const id of ['shelf', 'bush', 'grass', 'anvil', 'strongbox']) await dm('env:extinguish:' + id);
 await settle();
 d.check('every fire is out', await d.ev(`ENV.query().every(q=>!q.burning)`));

 // ---- explicit DM concealment is respected ----
 await d.ev(`ALL.seen.storeroom=false;save();requestFrame()`); await d.sleep(600);
 d.check('the DM conceals the storeroom again: the open breach does not re-reveal it', !(await d.ev(`ALL.seen.storeroom`)) && !(await d.ev(`visibleAt(1600,540)`)));

 const paintedPre = await painted();
 if (!paintedPre.enabled) d.check('unbaked build: no floor or static scenery repainted by any change', paintedPre.paint === painted0.paint, JSON.stringify([painted0, paintedPre]));

 // ---- across floors: damage, a temporary effect that ends while you are elsewhere ----
 await d.ev(`goTo('cellar')`); await d.sleep(1500);
 // a floor of one room has no overview: the same menu opens on the map itself
 await d.rightTap(...AT.cask);
 await d.tapScreen(...await d.ev(`(()=>{const b=[...document.querySelectorAll('#dm-ctx-menu .bwb-ctx-item')].find(e=>e.querySelector('span').textContent.trim()==='Ignite').getBoundingClientRect();return[b.left+b.width/2,b.top+b.height/2]})()`)); await d.sleep(400);
 await d.ev(`ENV.apply({action:'burn',ids:['cask'],temporary:true,durationMs:2500,source:'Heat Metal'})`);
 await d.ev(`goTo('ground')`); await d.sleep(3800); await quickIdle();
 d.check('a burning cask on the cellar floor keeps burning while you are upstairs', await d.ev(`ENV.object('cask').state().f===1`));
 d.check('its temporary effect ended on time on the other floor', await d.ev(`ENV.object('cask').state().s==='scorched'&&ENV.temporary().length===0`));
 d.check('the tavern floor came back as it was left', (await env('wall')).s === 'breached' && (await env('shelf')).s === 'wrecked' && !(await d.ev(`ALL.seen.storeroom`)));

 // ---- persistence through a browser restart ----
 const histBefore = await d.ev(`ENV.history().length`);
 await d.restartBrowser(); await quickIdle();
 d.check('damage, decals, puzzle state and undo history survive a browser restart',
  (await env('wall')).s === 'breached' && (await env('door')).s === 'wrecked' && (await env('notice')).s === 'wrecked' && await d.ev(`S.riddle==='lost'&&TAVERN.st().d.length>0&&ENV.history().length===${histBefore}`));
 d.check('the concealed storeroom stays concealed after the restart', !(await d.ev(`ALL.seen.storeroom`)));
 d.check('after the restart the damaged states load as needed and are drawn', await d.sleep(1500).then(() => d.ev(`TAVERN.layers.furniture().every(i=>!i.fallback)`)));
 d.check('DM window reopens', await d.openDM());
 const painted1 = await painted();

 // ---- BWB_SPELLS integration: previewSpell, applySpell (temporary) and unified BWB_UNDO ----
 d.check('BWB_SPELLS cone (polygon) previews without mutating state', await d.ev(`(()=>{
  const cone=BWB_SPELLS.place({id:'_cone',label:'Burning Hands',floor:'ground',shape:{kind:'polygon',points:[[440,540],[640,400],[640,680]]},fill:[1,.45,.15,.22],interaction:'fire'}).after;
  const p=ENV.previewSpell(cone);
  const ok=Array.isArray(p.targets)&&ENV.object('table').state().f===0;
  BWB_UNDO.undo();
  return ok&&!BWB_SPELLS.list().some(s=>s.id==='_cone')})()`));
 d.check('BWB_SPELLS Shatter previews only glass, applies temporary break, and ending returns window to cracked', await d.ev(`(()=>{
  const sh=BWB_SPELLS.place({id:'_shatter',label:'Shatter',floor:'ground',shape:{kind:'circle',center:[420,780],radius:120},fill:[.6,.82,1,.22],interaction:'shatter'}).after;
  const p=ENV.previewSpell(sh,{filter:{breakability:'shatters'}});
  if(JSON.stringify(p.targets)!=='["windowS"]')return false;
  const r=ENV.applySpell(sh,{filter:{breakability:'shatters'},temporary:true,durationMs:60000});
  return !!r.tx&&ENV.object('windowS').state().s==='broken'&&ENV.temporary().length===1})()`));
 await settle();
 await d.ev(`ENV.endTemporary(ENV.temporary()[0].tx);BWB_SPELLS.remove('_shatter')`);
 await settle();
 d.check('ending temporary Shatter returns south window to cracked and spell removal cleans up',
  (await env('windowS')).s === 'cracked' && await d.ev(`ENV.temporary().length===0&&!BWB_SPELLS.list().some(s=>s.id==='_shatter')`));

 // ---- 7. Unified chronological BWB_UNDO across spells, fog and environmental destruction ----
 await d.ev(`ALL.seen.storeroom=true;save()`);
 // interleave a spell placement on top of the destruction history to test unified chronological order
 await d.ev(`BWB_SPELLS.place({id:'_u1',label:'Grease',floor:'ground',shape:{kind:'circle',center:[840,540],radius:80},fill:[.25,.25,.2,.3]})`);
 d.check('unified BWB_UNDO undoes the newest spell before older destruction',
  await d.ev(`BWB_UNDO.peek().kind==='spell'&&BWB_UNDO.undo().ok&&!BWB_SPELLS.list().some(s=>s.id==='_u1')&&ENV.object('windowS').state().s==='cracked'`));
 let n = 0;
 while (await d.ev(`!!BWB_UNDO.peek()`) && n < 100) { await d.ev(`BWB_UNDO.undo()`); n++ }
 await settle();
 d.check('unified undo walks back every change on both floors',
  await d.ev(`ENV.query({anyFloor:true}).every(q=>q.state==='intact'&&!q.burning)&&TAVERN.st().d.length===0&&ENV.history().length===0&&BWB_UNDO.list().length===0`), `${n} undos`);
 d.check('undo restored linked puzzle state, re-concealed the room the breach revealed, and closed every opening',
  await d.ev(`S.riddle==='posted'&&!ALL.seen.storeroom&&ENV.blocksMovement('ground',[1370,540],[1440,540])&&ENV.blocksMovement('ground',[380,540],[440,540])`) && !(await clear('720,132', '720,176')));
 const after = await frameAt(), worst = Math.max(...after.map((a, i) => diff(a, before[i])));
 d.check('after undo the map is pixel-identical to the start: terrain, lighting and shadows restored', worst < 0.5, 'worst mean difference ' + worst.toFixed(3));
 await d.shot('06-undone');
 await d.sleep(IDLE_MS * 1.6 + 600);
 const resEnd = await resident();
 console.log(`INFO  after undo, ${IDLE_MS} ms unseen: ${JSON.stringify(resEnd)}`);
 d.check('damage states no longer shown are released from GPU memory', resEnd.lazyMB === 0 && resEnd.evicted > 0, JSON.stringify(resEnd));
 const rest = await d.idle();
 d.check('at rest with nothing burning the page paints only the decorative flames', rest.paints <= 36 && rest.shading === 0, JSON.stringify(rest));

 // restore command also returns everything
 await d.ev(`goTo('ground')`); await dm('env:destroy:table'); await settle(); await dm('env:restore:table'); await settle();
 d.check('Restore returns a destroyed object', (await env('table')).s === 'intact');

 // build-time artwork only
 const p1 = await painted();
 console.log(`INFO  prepared artwork: ${JSON.stringify(p1)}`);
 if (p1.enabled) d.check('zero runtime procedural painting: no floor, sprite or tile painted after load, damage states included', p1.paint === 0 && p1.sprite === 0 && p1.tile === 0, JSON.stringify(p1));
 else d.check('unbaked build: no floor repainted after load (damage states are painted on first use; baked builds paint nothing)', p1.paint === painted1.paint, JSON.stringify([painted1, p1]));

 // flames a Sleet Storm puts out stay out, even when the storm is undone (last: it leaves the table scorched)
 await d.ev(`goTo('ground')`); await settle();
 d.check('burning furniture a Sleet Storm douses stays out when the storm is undone', await d.ev(`(()=>{
  const ob=ENV.query().map(q=>ENV.object(q.id)).find(o=>o&&ENV.apply({action:'ignite',ids:[o.id],source:'test'}).changed.length);
  if(!ob||!ob.state().f)return false;
  const [x,y]=ob.centre(),r=castCanonicalSpell('s_sleet_storm',{x,y});
  const out=!ob.state().f;
  BWB_UNDO.undo();
  const ok=out&&!ob.state().f&&!BWB_SPELLS.list().some(s=>s.id===r.id);
  BWB_UNDO.undo();
  return ok})()`));
};
