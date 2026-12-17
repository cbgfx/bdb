/* The Failing Weave: the traced cave level, checked against QA-REVIEW.md sections 8 and 9.
   Geometry against the source map, fog per area, the DM-only notes, the four DM controls the source sets up (two arch
   gates, the boat check result, the finale), an event on a place whose tiles are not loaded, saves and a targeted reset. */
export default async d=>{
 const vis=(x,y)=>d.ev(`visibleAt(${x},${y})`);
 const look=async(z,cx,cy,ms=4000)=>{await d.ev(`Object.assign(view,{z:${z},cx:${cx},cy:${cy}}),viewChanged()`);await d.sleep(ms)};
 const idleTiles=()=>d.ev(`new Promise(r=>{const t=performance.now();(function f(){(!TILES.timer&&!TILES.loading)||performance.now()-t>20000?r(performance.now()-t):setTimeout(f,20)})()})`);
 // the floor
 d.check('one tiled underground floor of 6720 x 8160 with fog and occlusion',await d.ev(`SCENES.length===1&&TILES.on&&FW===6720&&FH===8160&&fogOn()&&occOn()`));
 d.check('a room for every traced area: 34 from the notes and the river',await d.ev(`scene.rooms.length`)===35);
 d.check('every area of the notes has its room, or its lettered parts do',await d.ev(`Object.keys(NOTES).filter(k=>k[0]!=='_').every(k=>scene.rooms.some(r=>r.id==='a'+k.toLowerCase()||r.id.replace(/[a-z]$/,'')==='a'+k))`));
 d.check('the map image is not in the page, only traced outlines',!(await d.ev(`document.documentElement.outerHTML.includes('data:image/jpeg')||Object.keys(ASSETS).length>0`)));
 // geometry against the source map (areas.json seeds are where the map labels each area)
 d.check('every area starts inside its own room, on open ground or water (within half a square of the traced edge)',await d.ev(`AREAS.every(a=>a.at.every(([x,y])=>[[0,0],[30,0],[-30,0],[0,30],[0,-30]].some(([u,v])=>HIT.isPointInPath(INSIDE,x+u,y+v))&&a.shape.some(r=>x>=r[0]&&y>=r[1]&&x<=r[0]+r[2]&&y<=r[1]+r[3])))`));
 d.check('16A is an island: land, with water all round it',await d.ev(`onLand(...ISLAND)&&[0,1,2,3,4,5,6,7].every(k=>onWater(ISLAND[0]+Math.cos(k*TAU/8)*330,ISLAND[1]+Math.sin(k*TAU/8)*300))`));
 d.check('12B: the log spans the crevasse, floor at both ends and a void beneath its middle',await d.ev(`onLand(...BRIDGE[0])&&onLand(...BRIDGE[1])&&!onLand((BRIDGE[0][0]+BRIDGE[1][0])/2,(BRIDGE[0][1]+BRIDGE[1][1])/2)`));
 d.check('the arch gates of 10 and 11C stand at open ground inside their areas (11C against the wall, as drawn)',await d.ev(`[GATE10,GATE11C].every(g=>[0,1,2,3,4,5,6,7].some(k=>onLand(g[0]+Math.cos(k*TAU/8)*40,g[1]+Math.sin(k*TAU/8)*40)))&&inRects(R_.a10.shape,GATE10[0],GATE10[1])&&inRects(R_.a11c.shape,GATE11C[0],GATE11C[1])`));
 d.check('objects the notes name stand in their areas: two rafts on the side of 14 nearest the water, the rowboat at the shore in 18, Klaabu\'s statue in 21A',await d.ev(`RAFTS.length===2&&RAFTS.every(([x,y])=>onLand(x,y)&&waterDist(x,y)<600&&inRects(R_.a14.shape,x,y))&&!!ROWBOAT&&onWater(ROWBOAT[0],ROWBOAT[1])&&inRects(R_.a18.shape,ROWBOAT[0],ROWBOAT[1])&&!!STATUE&&onLand(...STATUE)&&inRects(R_.a21a.shape,...STATUE)`));
 d.check('the river is one connected body of water from the west edge to the south-east edge',await d.ev(`(()=>{const s=60,W2=Math.ceil(WW/s),H2=Math.ceil(HH/s),w=new Uint8Array(W2*H2);for(let y=0;y<H2;y++)for(let x=0;x<W2;x++)w[y*W2+x]=onWater(x*s+30,y*s+30)?1:0;
  const st=[...Array(H2).keys()].map(y=>y*W2).filter(j=>w[j]),seen=new Uint8Array(W2*H2);st.forEach(j=>seen[j]=1);while(st.length){const j=st.pop(),x=j%W2;for(const n of[x>0&&j-1,x<W2-1&&j+1,j-W2,j+W2])if(n!==false&&n>=0&&n<W2*H2&&w[n]&&!seen[n]){seen[n]=1;st.push(n)}}
  let e=0;for(let y=0;y<H2;y++)if(seen[y*W2+W2-1])e++;for(let x=0;x<W2;x++)if(seen[(H2-1)*W2+x])e++;return e>0})()`));
 // fog and what players can reach
 d.check('only Area 1 is revealed at the start',await d.ev(`scene.rooms.filter(r=>revealed(r)).map(r=>r.id).join()`)==='a1');
 d.check('the island, the bridge and the gates are hidden in the fog at the start',!(await vis(4098,5196))&&!(await vis(4768,3500))&&!(await vis(6287,1626)));
 d.check('nothing in the fog can be clicked or hovered',!(await d.ev(`allHits().some(o=>o.room.id!=='a1')`)));
 await d.shot('01-start');
 await look(4,1450,1000);await d.shot('02-area-1');
 // the notes reach the DM only
 const pt=(await d.playerText()).toLowerCase();
 d.check('no note, encounter or area title reaches the player page',(await d.ev(`Object.entries(NOTES).filter(([k])=>k[0]!=='_').map(([,n])=>[n.text.slice(0,40),n.overlay,...n.encounters])`)).flat().filter(Boolean).every(s=>!pt.includes(s.toLowerCase())));
 d.check('DM window opens',await d.openDM());
 const dt=await d.dmText();
 d.check('imported notes and boat controls appear in separate DM sections',await d.dmEv(`
  document.getElementById('section-notes').textContent.includes('Running the Null Choir')&&
  document.querySelector('#section-notes [data-c="a16b>boat:2"]')===null&&
  !!document.querySelector('[data-c="a16b>boat:2"]')`));
 d.check('the DM window has every area\'s notes and the adventure-wide notes',(await d.ev(`Object.entries(NOTES).filter(([k])=>k[0]!=='_').map(([,n])=>n.title)`)).every(t=>dt.includes(t))&&dt.includes('Running the Null Choir')&&dt.includes('Mechanics'));
 d.check('encounters are named as being in Beholden, with no statistics',dt.includes('In Beholden: Area 13')&&!/\b(AC|HP|hit points)\s*\d/i.test(dt));
 d.check('the boat check is offered with the source\'s wording and rolls no dice itself',dt.includes('DC 13 Wisdom')&&dt.includes('3+ successes')&&!(await d.ev(`/roll|die\\(/.test(R_.a16b.commands.boat.toString())`)));
 // an event at a place whose tiles are not loaded: the finale, while the players are at Area 1
 await look(6,1300,900);await idleTiles();
 d.check('far from the island its tiles are not loaded',await d.ev(`![...TILES.map.keys()].some(k=>{const[,q,ix,iy]=JSON.parse(k),U=TILES.T/q;return ix===Math.floor(ISLAND[0]/U)&&iy===Math.floor(ISLAND[1]/U)})`));
 await d.dm('a16a>finale:');await d.dm('a16b>boat:2');await d.dm('a10>gate:');await d.dm('a11c>gate:');
 d.check('the finale, boat and gates are recorded while the players are elsewhere',(await d.stateOf('a16a')).fracture&&(await d.stateOf('a16b')).boat===2&&(await d.stateOf('a10')).gate&&(await d.stateOf('a11c')).gate);
 d.check('the boat result is logged with the source wording',(await d.dmText()).includes('the boat resolves fully and can carry the party'));
 const idle=await d.idle();d.check('after the finale the floor settles: nothing keeps drawing at full rate',idle.still,JSON.stringify(idle));
 await d.ev(`scene.rooms.forEach(r=>ALL.seen[r.id]=true),save(),viewChanged()`);
 await look(2.5,4100,5000);await d.shot('03-finale-boat');
 await look(3,6250,1500);await d.shot('04-gate-10');
 await look(3.5,6100,2850);await d.shot('05-gate-11c');
 // saves: everything comes back after closing the browser, and the finale is not run twice
 const logs=s=>s.split('fracture into the Shadow Temple is revealed').length-1;
 const before=logs(await d.dmText());
 await d.restartBrowser();
 d.check('after a restart the finale, boat, gates and revealed areas are as they were',(await d.stateOf('a16a')).fracture&&(await d.stateOf('a16b')).boat===2&&(await d.stateOf('a10')).gate&&(await d.stateOf('a11c')).gate&&await d.ev(`scene.rooms.every(r=>ALL.seen[r.id])`));
 await d.openDM();const after=logs(await d.dmText());d.check('the finale is in the DM log once, not again on reload',before===1&&after===1,before+' / '+after);
 // a targeted reset leaves every other area alone
 await d.dm('a10>reset');await d.sleep(300);
 d.check('resetting Area 10 hides its gate and changes nothing else',!(await d.stateOf('a10')).gate&&(await d.stateOf('a11c')).gate&&(await d.stateOf('a16a')).fracture&&(await d.stateOf('a16b')).boat===2);
 // the whole floor, and close looks at the set pieces
 await d.key('0');await d.sleep(3000);await d.shot('06-whole-floor');
 for(const[n,z,x,y]of[['07-crystals',3,1400,1900],['08-bridge',7,4780,3480],['09-island',2.5,4100,5200],['10-webs',3,6200,1300],['11-scavengers',2.5,5600,2600],['12-refuge',2.5,2400,3300],['13-grove',8,6150,4700],['14-warrens',2.5,3600,7700]]){await look(z,x,y);await d.shot(n)}
 for(const[n,p]of[['15-rafts','RAFTS[0]'],['16-rowboat','ROWBOAT'],['17-klaabu','STATUE']]){const q=await d.ev(p);if(q){await look(6,q[0],q[1]);await d.shot(n)}}
 const ru=await d.ev('[REUSE.made,Math.round(REUSE.bytes/1048576)]');d.check('reusable artwork stays bounded',ru[0]<=200&&ru[1]<64,ru.join(' variants, ')+' MB');console.log('INFO  reusable artwork: '+ru[0]+' variants, '+ru[1]+' MB');
};
