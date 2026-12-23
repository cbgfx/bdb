/* Catalogue of the artwork library. Rebuild gallery-*.png after adding to the library: node scripts/gallery.mjs */
const cells=(names,cols,x0,y0,dx,dy)=>names.map((n,i)=>({n,x:x0+(i%cols)*dx,y:y0+Math.floor(i/cols)*dy}));
const FURN=cells(['barrel','barrelSide','crate','chest','sack','urn','candles','torch','stool','chair','roundTable','longTable','bookshelf','bed','sarcophagus','rug','plaque','gargoyle','bones','papers','rubble','bush','mushrooms','cobweb','art: shield'],7,165,130,265,265);
const MECH=cells(['sealPillar','leverBase','leverArm','valve','gear','pressurePlate','crystal','mirror','brazier','portalRing','doorLeaf','pipe','stairs','spiralStair'],7,165,130,265,250);
const GL=Object.keys(GLYPHS);
const OUT=cells(['tree','tree: pine','bush','fern','flowers','stump','log','window','hearth','dresser','woodpile','waterButt','lantern','chimneyTop','cabbage','leek','carrot','bean','herb','fence','dirtPath','cottageWalls','thatchRoof','coals'],7,165,130,265,265);
const cell=n=>OUT.find(p=>p.n===n);
const label=(c,a)=>a.forEach(p=>mapLabel(c,p.n,p.x,p.y+118,{size:20,spacing:1}));
const grid={area:()=>new Path2D()},FXW=Math.min(235,1840/Object.keys(EFFECTS).length);
Dungeon({id:'bdb-gallery',title:'Artwork Library',subtitle:'Beholden Dungeon Builder',rooms:[
 {id:'props',name:'Props',secrets:['catalogue page one'],state:()=>({n:0}),grid,ambient:[.6,.57,.62],
  paint(L){flagstones(L,box(0,0,W/2,H),{w:960});planks(L,box(W/2,0,W/2,H),{x:960,w:960});for(const p of FURN)p.n==='art: shield'?art(L,'shield',p.x,p.y,84):place(L,p.n,p.x,p.y)},
  labels:c=>label(c,FURN),
  environmentLights(){for(let i=0;i<8;i++)light(240+i%4*480,270+(i>>2)*540,190,620,[1,.82,.6],.85,true)},   // steady display lighting, baked
  atmosphere(t,dt){for(const p of FURN){if(p.n==='candles')candleGlow(p.x,p.y,t);if(p.n==='torch')flame(p.x,p.y,0,t,dt)}},
  hits:()=>[{id:'next',x:1500,y:1010,w:400,h:60,click:()=>goTo('mech')}],
  dm:()=>'catalogue page one '+btn('bump','Bump '+S.n),commands:{bump(){S.n++;save()}}},
 {id:'mech',name:'Mechanisms, glyphs, effects',secrets:['catalogue page two'],state:()=>({n:0}),grid,ambient:[.55,.53,.6],
  paint(L){cobbles(L,box(0,0,W/2,H),{w:960});flagstones(L,box(W/2,0,W/2,H),{x:960,w:960,tone:TONE.teal});
   for(const p of MECH){if(p.n==='pipe')pipe(L,[[p.x-70,p.y-30],[p.x,p.y-30],[p.x,p.y+30],[p.x+70,p.y+30]]);else if(p.n==='stairs')stairs(L,p.x-58,p.y+40);else if(p.n==='spiralStair')spiralStair(L,p.x,p.y,80);else if(p.n!=='doorLeaf')place(L,p.n,p.x,p.y,{glyph:p.n==='sealPillar'?'eye':p.n==='pressurePlate'?'skull':undefined})}
   GL.forEach((g,i)=>at(L,110+i*104,610,()=>{stone(L,circle(0,0,36),-36,-36,72,72,[70,60,76],{top:190});glyphInlay(L,g,[[255,206,92],[207,200,255],[255,122,69],[127,220,255]][i%4])}));
   walls(L,[[[1080,560],[1280,560]]]);wallPath(L,[[1340,600],[1420,540],[1540,540],[1620,600]],{quoins:true});wallPath(L,[[1690,560],[1880,560]],{style:'timber',quoins:true});},
  sprites:{door:()=>doorLeaf(),iron:()=>doorLeaf(TONE.iron)},
  labels(c){label(c,MECH);GL.forEach((g,i)=>mapLabel(c,g,110+i*104,670,{size:18,spacing:0}));[['walls',1180],['wallPath + quoins',1480],['timber',1785]].forEach(([s,x])=>mapLabel(c,s,x,670,{size:18,spacing:0}));Object.keys(EFFECTS).forEach((n,i)=>mapLabel(c,n,145+i*FXW,1040,{size:20,spacing:1}))},
  environmentLights(){for(let i=0;i<8;i++)light(240+i%4*480,200+(i>>2)*420,190,600,[1,.85,.66],.75,true)},
  animating:()=>false,   // no mechanism moves; the effects animate with the decorative frames
  draw(t){const d=MECH.find(p=>p.n==='doorLeaf'),r=MECH.find(p=>p.n==='portalRing');slidingDoors('door',d.x,d.y-60,.15);slidingDoors('iron',d.x,d.y+6,.15);effect('portal',r.x-78,r.y-78,156,156);
   const C={veil:{},mist:{c1:[.5,.45,.7],amt:2},water:{c1:[.04,.2,.26],c2:[.3,.9,1],c3:[.7,1,1],k:.8},lava:{c1:[.12,.03,.02],c2:[1,.3,.05],c3:[1,.8,.3]},portal:{c1:[.02,.2,.3],c2:[.2,.9,.8],c3:[.8,1,.9]},shield:{c1:[.2,.5,1],c2:[.5,.8,1]},rays:{c1:[1,.8,.4]},caustics:{c1:[.4,.9,1]},aura:{c1:[.2,.06,.3],c2:[.5,.2,.8],p1:[1.2,1,0,0],amt:1},smoke:{c1:[.62,.58,.62],k:.6}};
   Object.keys(EFFECTS).forEach((n,i)=>effect(n,50+i*FXW,740,n==='veil'?90:190,250,C[n]))},
  atmosphere(t,dt){for(const p of MECH)if(p.n==='brazier')flame(p.x,p.y,0,t,dt,1.6);beam(60,715,480,715,'#7fdcff',t);lightning(560,715,960,715,'#b57aff')},
  hits:()=>[{id:'back',x:1840,y:1010,w:100,h:60,click:()=>goTo('props')}],
  dm:()=>'catalogue page two '+btn('bump','Bump '+S.n),commands:{bump(){S.n++;save()}}},
 {id:'country',name:'Countryside',secrets:['catalogue page three'],state:()=>({n:0}),grid,ambient:[.58,.56,.6],
  paint(L){meadow(L,box(0,0,W,H));leafLitter(L,smooth([[-40,-40],[1960,-40],[1960,250],[-40,250]]));
   for(const p of OUT){const{n,x,y}=p;
    if(n==='tree')place(L,'tree',x,y+20,{r:96});else if(n==='tree: pine')place(L,'tree',x,y+20,{r:96,kind:'pine'});
    else if(['cabbage','leek','carrot','bean','herb'].includes(n))gardenBed(L,x-50,y-70,100,140,{crop:n,rows:n==='herb'?2:3});
    else if(n==='fence')fence(L,[[x-90,y+60],[x-90,y-60],[x+90,y-60],[x+90,y+20]]);
    else if(n==='dirtPath')dirtPath(L,[[x-110,y+70],[x-20,y+20],[x+30,y-40],[x+110,y-70]],{w:70});
    else if(n==='cottageWalls'){planks(L,box(x-90,y-50,180,100),{x:x-90,y:y-50,w:180,h:100});cottageWalls(L,[[x-20,y+50],[x-90,y+50],[x-90,y-50],[x+90,y-50],[x+90,y+50],[x+20,y+50]]);place(L,'window',x+20,y-50)}
    else if(n==='window'){cottageWalls(L,[[x-100,y+20],[x+100,y+20]]);place(L,'window',x,y+20)}
    else if(n==='hearth'){planks(L,box(x-100,y-40,200,140),{x:x-100,y:y-40,w:200,h:140});cottageWalls(L,[[x-100,y-40],[x+100,y-40]]);place(L,'hearth',x,y-5)}
    else if(n==='stump')place(L,'stump',x,y,{axe:true});
    else if(!['chimneyTop','thatchRoof','coals'].includes(n))place(L,n,x,y)}},
  sprites:{roof:()=>thatchRoof(190,130,{pad:30}),chimney:()=>chimneyTop(),coals:()=>coals(),glass:()=>windowGlass()},
  labels:c=>label(c,OUT),
  environmentLights(){for(let i=0;i<8;i++)light(240+i%4*480,270+(i>>2)*540,190,620,[1,.82,.6],.85,true)},
  animating:()=>false,
  draw(t){const r=cell('thatchRoof'),c=cell('chimneyTop'),k=cell('coals'),h=cell('hearth'),w=cell('window'),cw=cell('cottageWalls');draw('roof',r.x-125,r.y-95,250,190);put('chimney',c.x,c.y);put('coals',k.x,k.y,{glow:1.4});put('coals',h.x,h.y-5,{glow:1.2});for(const q of[[w.x,w.y-1],[cw.x+20,cw.y-71]])put('glass',...q,{glow:1.2})},
  atmosphere(t,dt){const l=cell('lantern'),h=cell('hearth');flame(l.x,l.y,0,t,dt,.42);flame(h.x,h.y-5,1,t,dt,1.1)},
  hits:()=>[],
  dm:()=>'catalogue page three '+btn('bump','Bump '+S.n),commands:{bump(){S.n++;save()}}}
]});
