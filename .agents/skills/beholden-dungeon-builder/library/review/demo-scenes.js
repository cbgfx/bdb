const BankScenes = {
  dock: {
    name:'Dockside warehouse', size:[720,420], caption:'Warehouse stores, a loading pier and helm stand on the outer quay.',
    paint(L, placeBank) {
      fill(L,box(0,0,720,420),'#28434b',mat(107,86));
      for(let j=0;j<290;j++){
        const x=rr(0,720),y=rr(0,420);
        ink(L,line([x,y],[x+rr(4,35),y+rr(-.75,1)]),rr(.5,1.7),pick(['#82b2a448','#141e368f','#719caa48']));
      }
      const quay=box(35,38,650,187,4);
      flagstones(L,quay,{x:35,y:38,w:650,h:187,tone:TONE.teal});
      for(let x=49;x<670;x+=33){
        const p=slab(x,202,31,22,1,3);
        stone(L,p,x,202,31,22,[138,144,130],{ink:1.7,top:184});
      }
      for(const x of [115,235,355,475,595]) placeBank('pierDeck',x,264,1);
      for(const x of [115,595]) placeBank('mooringBitts',x,286,1);
      placeBank('bridgeSpan',360,328,1,{rot:Math.PI/2,scale:.75});
      placeBank('hempCoil',155,262,0);
      placeBank('hempCoil',535,230,2,{rot:1.1});
      placeBank('fishingNet',508,275,2,{scale:.8});
      placeBank('shipHelm',605,139,0);
      placeBank('stockAnchor',270,144,2,{rot:-.87});
      for(const [id,x,y,scale] of [
        ['crate',90,102,1],['crate',127,98,.7],['uprightBarrel',184,95,.8],
        ['largeBeerCask',204,145,.85],['sack',102,164,.76],['crate',528,93,1.1],['sack',542,145,.8]
      ]) place(L,id,x,y,{scale});
      placeBank('windlass',438,175,0);
    },
    lamps:[[130,105,120,270],[572,162,105,230]]
  },
  prison: {
    name:'Prison intake', size:[720,420], caption:'Holding cages, a floor hatch and a barred entry beside the guard station.',
    paint(L,placeBank) {
      fill(L,box(0,0,720,420),'#211e23',mat(104));
      const roomFloor=box(45,52,630,318,3);
      flagstones(L,roomFloor,{x:45,y:52,w:630,h:318,tone:TONE.floor});
      for(const [x,y,w,h] of [[33,35,654,27],[29,62,25,310],[666,62,25,310],[32,361,285,28],[403,361,284,28]]){
        const p=box(x,y,w,h);
        clipTo(L,p,()=>{
          for(let yy=y;yy<y+h;yy+=15) for(let xx=x-(yy%2)*12;xx<x+w;xx+=29){
            stone(L,slab(xx,yy,28,14,1,3),xx,yy,28,14,pick(TONE.wall),{top:218,ink:1.7});
          }
        });
      }
      placeBank('masonryArch',360,369,1,{scale:.83,rot:Math.PI});
      placeBank('barredGate',360,360,0);
      placeBank('ironCage',176,160,0);
      placeBank('ironCage',353,160,1);
      placeBank('floorManacles',171,139,0,{rot:-.2});
      placeBank('woodenStocks',548,117,2);
      placeBank('floorHatch',564,271,2);
      placeBank('linkedChain',534,181,1,{rot:.16});
      place(L,'stool',511,225,{scale:.9});
      place(L,'longTable',154,308,{scale:.87});
      place(L,'papers',163,305,{scale:.65});
      place(L,'uprightBarrel',107,262,{scale:.7});
      place(L,'rubble',635,311,{scale:.6});
    },
    lamps:[[117,260,94,240],[521,98,91,203],[360,318,75,180]]
  },
};

function caveGround(L,p,b){const t=groundTexture('cbCaveFloor',240,(L,s)=>{fill(L,box(0,0,s,s),'#3a3338',mat(140,20));
  for(let i=0;i<26;i++){const x=R()*s,y=R()*s,r=rr(20,60),g=L.a.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,R()<.5?'#4d444a90':'#2a242a90');g.addColorStop(1,'#0000');L.a.fillStyle=g;L.a.fillRect(x-r,y-r,2*r,2*r)}
  for(let i=0;i<160;i++){const x=R()*s,y=R()*s,r=rr(1,3.2),q=poly(ngon(5,r,R()*TAU).map(([u,v])=>[x+u,y+v]));fill(L,q,rgb(pick(TONE.rock),rr(.8,1.3)),mat(150+(R()*30|0),20));ink(L,q,.6,'#120c1080')}});
 fillTexture(L,p,t,{bounds:b})}

const cbScene=s=>s;
function cbHall(L,b,floor,tone){fill(L,box(0,0,W,H),'#0b080c',mat(20));floor(L,box(...b));const[x,y,w,h]=b;walls(L,[[[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]]],{tone})}
/* wall-mounted pieces: the artwork's top goes against the wall. side: 'n','s','w','e'; d = how far in from the wall line */
const cbWall=(side,x,y)=>({n:{rot:0},s:{rot:TAU/2},w:{rot:-TAU/4},e:{rot:TAU/4}})[side];

const SCENIC_SCENES=[];
{ /* --- crypt: a burial vault, coffins either side of a central aisle --- */
 const I=[120,120,1680,840],top=167,bot=I[1]+I[3]-47,items=[];
 for(const x of[330,540,1380,1590])items.push(['ossuaryNiche',x,165]);
 for(const x of[435,1485]){items.push(['wallTorch',x,top,cbWall('n')]);items.push(['wallTorch',x,bot,cbWall('s')])}
 items.push(['wallTorch',I[0]+47,540,cbWall('w')],['wallTorch',I[0]+I[2]-47,540,cbWall('e')]);
 for(const x of[400,620,1300,1520])items.push(['ledgerStone',x,540,{rot:TAU/4,v:x%3}]);
 items.push(['brokenTomb',960,520],['pricketStand',960,320,{lit:6}],['canopicJars',960,690]);
 [[300,330],[440,330],[580,330],[1340,330],[1480,330],[1620,330],[300,760],[440,760,1],[580,760],[1340,760],[1480,760,1],[1620,760]].forEach(([x,y,open],i)=>items.push(['coffin',x,y,{lid:open?'open':'closed',v:i%3}]));
 items.push(['funeraryWreath',440,300],['funeraryWreath',1620,300,{ribbon:'black'}],['funeraryWreath',1340,730]);
 items.push(['bonePile',1700,870],['bonePile',220,190,{size:'small'}],['bonePile',1180,880,{size:'small'}],['skull',720,890],['skull',1230,420,{v:2}],['skull',820,250,{v:1}]);
 items.push(['skeleton',780,620,{gear:'sword',rot:.5}],['skeleton',1680,560,{gear:'rags',rot:-.3}]);
 items.push(['orbWeb',190,880,{r:60}],['orbWeb',1730,190,{r:60}]);
 SCENIC_SCENES.push(cbScene({id:'s-crypt',name:'Scene: burial vault',ambient:[.2,.19,.26],area:box(...I),items,
  text:'Coffins in rows either side of an aisle of ledger stones, a broken tomb at the centre, ossuary niches and torches on the walls.',
  paint:L=>cbHall(L,I,(L,p)=>flagstones(L,p,{x:I[0],y:I[1],w:I[2],h:I[3],tone:ScenicBrush.tones.dark,cracks:.4}),ScenicBrush.tones.grey)}))}

{ /* --- temple sanctuary: nave with pews, altar at the head --- */
 const I=[360,120,1200,840],items=[];
 items.push(['templeBanner',560,212,{color:'crimson',emblem:'sun'}],['templeBanner',1360,212,{color:'crimson',emblem:'sun'}]);
 items.push(['altar',960,230,{emblem:'sun'}],['statue',740,250],['statue',1180,250,{v:1}]);
 items.push(['candelabra',470,250],['candelabra',1450,250,{v:1}]);
 items.push(['incenseBurner',850,340],['incenseBurner',1070,340,{v:1}],['offeringBowl',960,335,{gift:'petals'}]);
 items.push(['prayerBench',900,410],['prayerBench',1020,410,{v:1}]);
 items.push(['fireBowl',600,440],['fireBowl',1320,440,{v:1}]);
 [530,620,710,800,890].forEach((y,i)=>{items.push(['pew',730,y,{rot:TAU/2,v:i%4}],['pew',1190,y,{rot:TAU/2,v:(i+2)%4}])});
 items.push(['wayShrine',I[0]+60,700,{rot:-TAU/4}],['wayShrine',I[0]+I[2]-60,700,{rot:TAU/4,v:1}]);
 items.push(['wallTorch',I[0]+47,520,cbWall('w')],['wallTorch',I[0]+I[2]-47,520,cbWall('e')],['wallTorch',I[0]+47,880,cbWall('w')],['wallTorch',I[0]+I[2]-47,880,cbWall('e')]);
 items.push(['chandelier',960,650]);
 SCENIC_SCENES.push(cbScene({id:'s-temple',name:'Scene: temple sanctuary',ambient:[.3,.27,.3],area:box(...I),items,
  text:'A nave of pews facing an altar between two statues, banners behind, fire bowls and censers before it, a chandelier over the aisle.',
  paint:L=>{cbHall(L,I,(L,p)=>flagstones(L,p,{x:I[0],y:I[1],w:I[2],h:I[3],tone:TONE.wall,cracks:.15}),ScenicBrush.tones.grey);ScenicBrush.runner(L,915,460,90,470,CLOTH.crimson)}}))}

{ /* --- ritual chamber: a summoning cage in a carved circle, pillars at its corners --- */
 const I=[240,120,1440,840],items=[];
 items.push(['containmentCage',960,540],['ritualComponents',800,650],['ritualComponents',1120,430,{chalk:'red',v:1}]);
 for(const[x,y]of[[720,300],[1200,300],[720,780],[1200,780]])items.push(['arcanePillar',x,y,{color:'violet',v:(x+y)%3}]);
 items.push(['orbPedestal',960,200,{orb:'violet'}],['scryingBasin',420,300],['floatingTome',420,760,{color:'violet'}],['arcaneMirror',1480,200,{color:'violet'}]);
 items.push(['arcaneConduit',1540,540],['energyReceptacle',1540,780,{color:'violet'}]);
 for(const[x,y]of[[300,180],[1620,180],[300,900],[1620,900]])items.push(['magicLamp',x,y,{color:'violet'}]);
 items.push(['candelabra',600,540,{metal:'iron',rot:-TAU/4}]);
 SCENIC_SCENES.push(cbScene({id:'s-ritual',name:'Scene: ritual chamber',ambient:[.22,.19,.3],area:box(...I),items,
  text:'A summoning cage at the centre of a carved circle, rune pillars at its corners, components laid out; a conduit feeds a charged receptacle.',
  paint:L=>{cbHall(L,I,(L,p)=>flagstones(L,p,{x:I[0],y:I[1],w:I[2],h:I[3],tone:TONE.obsidian,cracks:.12,shine:60}),ScenicBrush.tones.dark);ritualCircle(L,960,540,250);
   pipe(L,[[1540,590],[1540,734]]);pipe(L,[[1490,540],[1290,540]]);pipe(L,[[1540,490],[1540,141]])}}))}

{ /* --- cavern grotto: no walls; the rock mass is painted round an irregular floor --- */
 const items=[];
 items.push(['rimstonePool',560,620],['flowstone',900,210],['cavePillar',1250,420],['cavePillar',700,380,{tone:'ochre'}]);
 for(const[x,y,t]of[[430,420,'limestone'],[1450,720,'dark'],[1110,820,'limestone'],[830,830,'ochre'],[1560,300,'limestone']])items.push(['stalagmite',x,y,{tone:t}]);
 for(const[x,y]of[[1000,520],[1420,470],[620,760]])items.push(['stalactites',x,y]);
 items.push(['crystalCluster',1640,540,{glow:1}],['crystalCluster',1480,330,{color:'amethyst',glow:1}],['crystalCluster',330,720,{color:'emerald',glow:1}],['geode',1300,880]);
 items.push(['giantMushroom',340,470],['giantMushroom',470,360,{r:60}],['glowcaps',520,830],['glowcaps',1640,700,{color:'violet'}],['glowcaps',1040,280],['puffballs',600,300],['shelfFungus',1300,440]);
 items.push(['caveIn',1690,840],['skeleton',1180,640,{rot:2.2}],['bonePile',1240,700,{size:'small'}],['orbWeb',270,330,{r:60}]);
 /* the floor outline: an ellipse with a radius pair every 1/22 turn, so 'inside' can be tested exactly */
 const RAD=Array.from({length:22},(_,i)=>[760+((i*37)%11)*9,380+((i*53)%9)*8]),
  rad=a=>{const u=((a/TAU)%1+1)%1*22,i=Math.floor(u),f=u-i,p=RAD[i%22],q=RAD[(i+1)%22];return[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f]},
  inside=(x,y,k=1)=>{const dx=x-960,dy=y-560,a=Math.atan2(dy/415,dx/810),[rx,ry]=rad(a);return(dx/rx)**2+(dy/ry)**2<k*k},
  floor=smooth(Array.from({length:66},(_,i)=>{const a=i/66*TAU,[rx,ry]=rad(a);return[960+Math.cos(a)*rx,560+Math.sin(a)*ry]}));
 SCENIC_SCENES.push(cbScene({id:'s-cavern',name:'Scene: crystal grotto',ambient:[.26,.24,.32],items,titleY:40,area:floor,
  text:'A cavern with a rimstone pool, flowstone, columns and stalagmites, glowing crystals and fungi, and an old cave-in. The rock round it is the canonical boulder fill.',
  lights:()=>light(980,520,320,1000,[.5,.6,.85],.65,true),
  paint:L=>{caveGround(L,box(0,0,W,H),[0,0,W,H]);
   const rock=new Path2D();rock.rect(0,0,W,H);rock.addPath(floor);L.a.save();L.a.clip(rock,'evenodd');L.m.save();L.m.clip(rock,'evenodd');fill(L,box(0,0,W,H),'#0b080c',mat(20));L.m.restore();L.a.restore();
   const list=[];for(let y=-30;y<H+60;y+=50)for(let x=-40;x<W+50;x+=58){const p=[x+rr(-22,22),y+rr(-18,18),rr(30,62)];if(!inside(p[0],p[1],1+p[2]/900))list.push(p)}
   list.sort((p,q)=>p[2]-q[2]+rr(-14,14));for(const[x,y,r]of list){const big=r>=46;stamp(L,'boulder',x,y,{tones:TONE.rock,big,scale:r/(big?54:36)})}}}))}

{ /* --- woodland glade: a ring of standing stones in a clearing --- */
 const items=[];
 for(let i=0;i<7;i++){const a=i/7*TAU-TAU/4+.2;items.push(['runeStone',960+Math.cos(a)*210,560+Math.sin(a)*170,{glow:i===0?'emerald':'none',sigil:['eye','moon','star','sun','frost','bolt','moon'][i],v:i%4}])}
 items.push(['standingTorch',890,800],['standingTorch',1030,800,{v:1}],['mossCarpet',960,560],['puffballs',1010,520]);
 items.push(['birch',200,220],['birch',390,130,{r:70,v:1}],['birch',1720,190,{v:2}],['birch',1790,450,{r:70,season:'autumn'}],['willow',1620,880],['birch',170,820,{v:3}],['deadTree',1430,240]);
 items.push(['fallenBranch',640,900],['rockOutcrop',1300,760],['rockOutcrop',560,240,{v:1}]);
 items.push(['brambles',760,170],['brambles',1220,150,{v:1}],['brambles',300,600],['tallGrass',480,520],['tallGrass',1440,560,{v:1}],['tallGrass',700,760,{v:2}],['tallGrass',1180,330,{v:3}]);
 items.push(['animalNest',1330,330,{size:'small'}],['carcass',1260,960,{rot:.4}],['orbWeb',1540,300,{r:60}],['vines',420,920],['giantMushroom',300,380,{r:50,cap:'rust'}]);
 for(const[x,y]of[[260,300],[1660,300],[520,700],[1500,940],[120,640],[1830,700],[700,330]])items.push(['fern',x,y]);
 for(const[x,y]of[[640,520],[1240,560],[860,380],[1100,700],[380,860],[1580,620]])items.push(['flowers',x,y]);
 for(const[x,y]of[[90,420],[1840,920],[980,120],[1880,120]])items.push(['bush',x,y]);
 items.push(['mushrooms',1400,380]);
 SCENIC_SCENES.push(cbScene({id:'s-glade',name:'Scene: standing-stone glade',ambient:[.42,.48,.62],items,titleY:40,
  text:'A clearing with a ring of standing stones, two torches at its open side, birches and a willow round its edge, brambles and an old dead tree.',
  paint:L=>{meadow(L,box(0,0,W,H),{x:0,y:0,w:W,h:H});dirtPath(L,[[930,1120],[950,960],[960,830],[960,700]],{w:70})}}))}

// Furnished layouts reuse the original static paint and light placement.
const CAMP_TENTS = [
 { x: 520, y: 340, rot: .12, style: 'crimson', sprite: 'canopyCrimson' },
 { x: 460, y: 615, rot: -.08, style: 'olive', sprite: 'canopyOlive' },
 { x: 640, y: 785, rot: -.28, style: 'patched', sprite: 'canopyPatched' }
];
const BED_OUT = [[480, 240], [1440, 240], [1440, 840], [1020, 840], [1020, 960], [900, 960], [900, 840], [480, 840]];
const TAV_OUT = [[240, 180], [1680, 180], [1680, 900], [240, 900]];
const LIB_OUT = [[360, 180], [1560, 180], [1560, 900], [360, 900]];
const LAB_OUT = [[420, 240], [780, 240], [780, 180], [1140, 180], [1140, 240], [1500, 240], [1500, 840], [420, 840]];
const FORGE_OUT = [[420, 210], [1500, 210], [1500, 870], [420, 870]];
const FurnishedScenes=[
{id:"demo-woodland-camp",name:"Woodland Camp",ambient:[.38, .42, .48],
 paint(L) {
  // 1. Organic forest clearing terrain: lush meadow + leaf litter under canopy + winding dirt road
  meadow(L, box(0, 0, W, H), { x: 0, y: 0, w: W, h: H, density: 20 });
  leafLitter(L, smooth([[-40, -40], [520, -40], [420, 240], [180, 540], [280, 960], [-40, 1120]]), { x: 0, y: 0, w: 600, h: H });
  leafLitter(L, smooth([[1380, -40], [1960, -40], [1960, 1120], [1480, 1120], [1620, 740], [1500, 320]]), { x: 1320, y: 0, w: 640, h: H });
  dirtPath(L, [[960, -40], [920, 200], [990, 480], [940, 780], [980, 1120]], { w: 92 });

  // 2. Feathered trampled bare earth around the central campfire and eastern training lane
  const clearing = smooth([[740, 420], [960, 360], [1220, 420], [1360, 540], [1340, 700], [1080, 740], [780, 660]]);
  softFill(L.a, clearing, 'rgba(86,66,42,.56)', 24, [700, 320, 700, 460]);
  const lane = smooth([[1160, 340], [1440, 380], [1490, 620], [1380, 760], [1160, 700]]);
  softFill(L.a, lane, 'rgba(78,60,38,.48)', 24, [1120, 300, 420, 500]);
  // worn dirt footpaths branching from road to tents
  dirtPath(L, [[940, 460], [740, 400], [600, 360]], { w: 46, pebbles: 90 });
  dirtPath(L, [[950, 560], [720, 580], [560, 610]], { w: 44, pebbles: 90 });

  // 3. Pitched tents (static groundsheet/stakes + interior bedrolls/crates revealed when roofs lift!)
  for (const t of CAMP_TENTS) {
   place(L, 'tentPitch', t.x, t.y, { rot: t.rot });
   at(L, t.x, t.y, () => {
    place(L, 'bedroll', -24, -14, { rot: TAU / 4 });
    place(L, 'bedroll', -24, 16, { rot: TAU / 4 });
    place(L, 'supplyCrate', 28, -14, { scale: .72, open: false });
   }, t.rot);
  }

  // 4. Central campfire living area (firepit, sitting logs, firewood, provisions, bedroll, keg)
  place(L, 'campfirePit', 920, 520);
  place(L, 'log', 835, 575, { l: 110, r: 15, rot: .48 });
  place(L, 'log', 1020, 575, { l: 100, r: 14, rot: -.56 });
  place(L, 'woodpile', 790, 440, { w: 96, d: 34, rot: .2 });
  place(L, 'potsPans', 890, 462);
  place(L, 'smallAleKeg', 795, 520, { rot: .35 });
  place(L, 'tankardCluster', 845, 535);
  place(L, 'bedroll', 860, 665, { rot: -.35 });
  place(L, 'supplyCrate', 720, 480, { open: true });
  place(L, 'supplyCrate', 675, 515, { open: false, rot: .25 });
  place(L, 'uprightBarrel', 670, 445);
  place(L, 'uprightBarrel', 725, 420);
  place(L, 'weatheredBarrel', 360, 480, { horizontal: true, rot: .4 });

  // 5. Eastern medieval training lane (3 varied training dummies + weapon rack + supply crates)
  place(L, 'trainingDummy', 1245, 435, { mode: 'shield', rot: -.3 });
  place(L, 'trainingDummy', 1315, 535, { mode: 'straw', rot: -.18 });
  place(L, 'trainingDummy', 1255, 645, { mode: 'battered', rot: -.45 });
  place(L, 'campRack', 1395, 465, { rot: TAU / 4 + .12 });
  place(L, 'supplyCrate', 1425, 585, { open: false, rot: .15 });
  place(L, 'smallAleKeg', 1415, 645, { rot: .8 });

  // 6. Southern road defensive perimeter (sandbag breastworks + spiked timber barricades + camp lanterns)
  place(L, 'sandbagWall', 810, 885, { rot: .14 });
  place(L, 'spikedBarricade', 1090, 875, { rot: -.16 });
  place(L, 'sandbagWall', 1245, 815, { rot: -.38 });
  place(L, 'spikedBarricade', 790, 210, { rot: Math.PI + .15 });
  place(L, 'lantern', 885, 835);
  place(L, 'lantern', 1110, 415);

  // 7. Woodland border foliage (trees, bushes, ferns, stumps)
  for (const [x, y, r, kind] of [
   [170, 160, 128, 'pine'], [340, 90, 108, 'broad'], [160, 440, 118, 'broad'],
   [150, 820, 132, 'pine'], [360, 965, 112, 'broad'],
   [1710, 175, 134, 'pine'], [1520, 105, 112, 'broad'], [1750, 505, 128, 'broad'],
   [1700, 845, 136, 'pine'], [1480, 975, 106, 'pine']
  ]) place(L, 'tree', x, y, { r, kind });
  for (const [x, y] of [[310, 310], [290, 740], [1560, 310], [1550, 710], [1160, 180]]) place(L, 'bush', x, y, { r: 34 });
  for (const [x, y] of [[650, 250], [1110, 270], [1510, 620], [560, 920]]) place(L, 'fern', x, y);
  place(L, 'stump', 745, 315, { axe: true });
 },
 environmentLights() {
  light(920, 520, 72, 540, [1, .56, .22], 2.1 * .86 * torch);
  light(885, 835, 64, 340, [1, .68, .34], 1.35 * .86 * torch);
  light(1110, 415, 64, 360, [1, .68, .34], 1.35 * .86 * torch);
 }
},
{id:"demo-tavern",name:"Tavern & Cellar",ambient:[.44, .38, .42],
 paint(L) {
  boulders(L);
  planks(L, box(240, 180, 960, 720), { x: 240, y: 180, w: 960, h: 720, tone: TONE.wood });
  flagstones(L, box(1200, 180, 480, 720), { x: 1200, y: 180, w: 480, h: 720, tone: TONE.floor, cracks: .30 });
  wallPath(L, TAV_OUT, { closed: true, quoins: true });
  walls(L, [[[1200, 180], [1200, 480]], [[1200, 620], [1200, 900]]]);

  // Taproom (west): bar counter + refined tapped tavern kegs & small ale keg
  place(L, 'tavernCounter', 490, 345, { w: 230 });
  place(L, 'tavernCounter', 655, 373, { corner: true });
  for (const x of [395, 455, 515, 575]) place(L, 'barStool', x, 402);
  place(L, 'smallAleKeg', 405, 340);
  place(L, 'tankardCluster', 475, 340); place(L, 'servingTray', 565, 340);
  // 3 refined tapped tavern kegs behind the bar!
  place(L, 'tappedTavernKeg', 340, 238);
  place(L, 'tappedTavernKeg', 475, 238);
  place(L, 'tappedTavernKeg', 610, 238);
  place(L, 'noticeBoard', 870, 200);
  place(L, 'tavernSign', 680, 916);

  // Dining tables
  place(L, 'roundTable', 460, 635, { n: 0 }); place(L, 'foodPlatter', 460, 630); place(L, 'tankardCluster', 430, 655);
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .4; place(L, 'chair', 460 + Math.cos(a) * 66, 635 + Math.sin(a) * 66, { rot: a - TAU / 4 }); }
  place(L, 'roundTable', 860, 670, { n: 0 }); place(L, 'diceCards', 860, 670); place(L, 'wineBottles', 892, 654);
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4; place(L, 'stool', 860 + Math.cos(a) * 66, 670 + Math.sin(a) * 66); }
  place(L, 'longTable', 890, 385, { w: 215, h: 66, n: 0 }); place(L, 'foodPlatter', 845, 385); place(L, 'wineBottles', 945, 385);
  place(L, 'uprightBarrel', 300, 825); place(L, 'uprightBarrel', 355, 845);

  // Back Kitchen & Ale Cellar (east): showcases largeBeerCask, cradledKeg, uprightBarrel cluster, weatheredBarrel!
  place(L, 'stoneOven', 1340, 240);
  place(L, 'cookingHearth', 1540, 224);
  place(L, 'longTable', 1420, 490, { w: 176, h: 68, n: 0 });
  place(L, 'cuttingBoard', 1370, 485); place(L, 'breadLoaves', 1430, 490); place(L, 'cheeseWheel', 1485, 490);
  // Ale cellar barrel rack along south-east wall
  place(L, 'largeBeerCask', 1310, 690);
  place(L, 'largeBeerCask', 1440, 690);
  place(L, 'cradledKeg', 1580, 690);
  place(L, 'uprightBarrel', 1295, 815); place(L, 'uprightBarrel', 1352, 830); place(L, 'uprightBarrel', 1408, 810);
  place(L, 'smallAleKeg', 1485, 825, { rot: .22 });
  place(L, 'weatheredBarrel', 1600, 820, { horizontal: true, rot: -.18 });
  for (const [x, y] of [[280, 480], [1160, 220], [1160, 860]]) place(L, 'torch', x, y);
 },
 environmentLights() {
  for (const [x, y] of [[280, 480], [1160, 220], [1160, 860], [1540, 240], [1340, 275]]) {
   light(x, y, 76, 480, [1, .62, .28], 1.5 * .86 * torch);
  }
 }
},
{id:"scene-bedroom",name:"Noble Bedroom",ambient:[.42, .38, .48],
 paint(L) {
  boulders(L);
  planks(L, poly(BED_OUT), { x: 480, y: 240, w: 960, h: 720, tone: TONE.wood });
  wallPath(L, BED_OUT, { closed: true, quoins: true });
  place(L, 'rug', 960, 540, { w: 300, h: 200, color: [108, 36, 56] });
  place(L, 'fourPosterBed', 960, 326);
  place(L, 'sideTable', 858, 290); place(L, 'candles', 858, 290);
  place(L, 'sideTable', 1062, 290, { shape: 'square' }); place(L, 'wineBottles', 1062, 290);
  place(L, 'bench', 960, 426);
  place(L, 'wardrobe', 620, 272);
  place(L, 'tapestry', 780, 252, { color: [48, 72, 114] });
  place(L, 'tapestry', 1140, 252, { color: [118, 40, 54] });
  place(L, 'cabinet', 1320, 270); place(L, 'wallMirror', 1320, 252);
  place(L, 'hearth', 1404, 540, { rot: TAU / 4, pot: false });
  place(L, 'roomDivider', 610, 700, { rot: .45 });
  place(L, 'cushion', 1240, 500); place(L, 'cushion', 1265, 565);
  place(L, 'writingDesk', 560, 520, { rot: TAU / 4 }); place(L, 'chair', 630, 520, { rot: TAU / 4 });
  place(L, 'chest', 1340, 770); place(L, 'coinScatter', 1275, 780);
  place(L, 'abandonedGear', 820, 770);
  for (const [x, y] of [[510, 270], [1410, 810]]) place(L, 'torch', x, y);
 },
 environmentLights() {
  light(1380, 540, 78, 520, [1, .62, .28], 1.7 * .86 * torch);
  light(510, 270, 74, 460, [1, .64, .32], 1.45 * .86 * torch);
  light(1410, 810, 74, 440, [1, .64, .32], 1.35 * .86 * torch);
 }
},
{id:"scene-library",name:"Library & Study",ambient:[.42, .40, .50],
 paint(L) {
  boulders(L);
  planks(L, poly(LIB_OUT), { x: 360, y: 180, w: 1200, h: 720, tone: TONE.darkwood });
  wallPath(L, LIB_OUT, { closed: true, quoins: true });
  place(L, 'rug', 960, 540, { w: 360, h: 240, color: [54, 44, 92] });
  place(L, 'mapTable', 960, 540);
  place(L, 'orrery', 960, 340);
  place(L, 'lectern', 1170, 540, { rot: -TAU / 4 });
  place(L, 'globe', 760, 340);
  // bookcases arranged in study aisles
  place(L, 'bookcase', 540, 360); place(L, 'bookcase', 540, 540); place(L, 'bookcase', 540, 720);
  place(L, 'bookcase', 1380, 360); place(L, 'bookcase', 1380, 720);
  place(L, 'scrollRack', 780, 206); place(L, 'scrollRack', 1140, 206);
  place(L, 'tapestry', 960, 198, { color: [52, 68, 112] });
  place(L, 'writingDesk', 1380, 540); place(L, 'chair', 1380, 600, { rot: TAU / 2 });
  place(L, 'bookStack', 660, 440); place(L, 'bookStack', 1245, 420);
  place(L, 'openBook', 870, 760); place(L, 'inkQuill', 930, 760);
  place(L, 'cushion', 850, 810); place(L, 'cushion', 1070, 810);
  for (const [x, y] of [[400, 220], [1520, 220], [400, 860], [1520, 860]]) place(L, 'torch', x, y);
 },
 environmentLights() {
  for (const [x, y] of [[400, 220], [1520, 220], [400, 860], [1520, 860]]) light(x, y, 76, 520, [1, .66, .34], 1.5 * .86 * torch);
  light(960, 340, 80, 340, [1, .84, .46], 1.1, true);
 }
},
{id:"scene-alchemy",name:"Alchemy Lab",ambient:[.40, .38, .48],
 paint(L) {
  boulders(L);
  flagstones(L, poly(LAB_OUT), { x: 420, y: 180, w: 1080, h: 660, tone: TONE.floor, cracks: .34 });
  ritualCircle(L, 960, 540, 164);
  place(L, 'reagentSpill', 700, 560, { r: 28, color: [52, 138, 80] });
  place(L, 'reagentSpill', 1120, 680, { r: 22, color: [122, 60, 168] });
  wallPath(L, LAB_OUT, { closed: true, quoins: true });
  place(L, 'apothecaryShelf', 875, 204, { w: 164 });
  place(L, 'apothecaryShelf', 1045, 204, { w: 164 });
  place(L, 'alchemistBench', 520, 520, { rot: TAU / 4, mode: 'distillation' });
  place(L, 'alchemistBench', 1400, 480, { rot: -TAU / 4, mode: 'compounding' });
  place(L, 'examTable', 660, 740);
  place(L, 'arcaneApparatus', 1240, 340); place(L, 'arcaneApparatus', 680, 340, { color: [72, 198, 255] });
  place(L, 'brokenApparatus', 1260, 740);
  place(L, 'alembicStill', 1020, 750); place(L, 'reagentJar', 1350, 740); place(L, 'driedHerbs', 1420, 740);
  pipe(L, [[1140, 540], [1020, 540]], { w: 13 });
  place(L, 'cauldronBase', 960, 540, { r: 50 });
  place(L, 'leverBase', 1140, 540);
  for (const [x, y] of [[756, 264], [1164, 264]]) place(L, 'torch', x, y);
 },
 environmentLights() {
  for (const [x, y] of [[756, 264], [1164, 264]]) light(x, y, 74, 480, [1, .62, .28], 1.55 * .86 * torch);
 }
},
{id:"scene-forge",name:"Blacksmith Forge",ambient:[.40, .34, .36],
 paint(L) {
  boulders(L);
  cobbles(L, poly(FORGE_OUT), { x: 420, y: 210, w: 1080, h: 660, tone: [[88, 84, 88], [76, 74, 80], [98, 92, 92]] });
  place(L, 'floorCrack', 740, 580); place(L, 'floorCrack', 1180, 620);
  place(L, 'mossPatch', 475, 810); place(L, 'bloodstain', 1240, 790, { r: 18 });
  wallPath(L, FORGE_OUT, { closed: true, quoins: true });
  place(L, 'forge', 960, 266);
  place(L, 'bellows', 824, 280);
  place(L, 'quenchTrough', 1105, 290);
  place(L, 'anvil', 960, 445);
  place(L, 'smithTools', 880, 460);
  place(L, 'smithWorkbench', 515, 500, { rot: TAU / 4 });
  place(L, 'toolRack', 660, 232);
  place(L, 'grindingWheel', 1365, 420);
  place(L, 'weaponRack', 1420, 620, { rot: TAU / 4 });
  place(L, 'weaponRack', 1260, 240);
  place(L, 'armourStand', 1390, 275); place(L, 'armourStand', 1390, 790);
  place(L, 'ingotStack', 700, 360); place(L, 'ingotStack', 748, 372, { tone: TONE.bronze });
  place(L, 'scrapMetal', 520, 740); place(L, 'brokenFurniture', 620, 790);
  place(L, 'treasurePile', 1020, 780, { r: 28 });
  for (const [x, y] of [[460, 250], [1460, 520]]) place(L, 'torch', x, y);
 },
 environmentLights() {
  light(960, 290, 82, 580, [1, .46, .16], 2.2 * .86 * torch);
  light(460, 250, 74, 460, [1, .62, .28], 1.45 * .86 * torch);
  light(1460, 520, 74, 480, [1, .62, .28], 1.45 * .86 * torch);
 }
}
];
