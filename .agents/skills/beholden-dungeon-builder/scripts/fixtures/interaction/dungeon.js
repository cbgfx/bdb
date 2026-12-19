// The least an adventure can write: two hearths and one plain object, with no hooks of its own for the hearths.
Dungeon({
 id:'interaction-fixture',title:'Interaction fixture',
 floors:[{id:'ground',name:'Ground',fog:true,occlusion:true,ambient:[.4,.36,.34]}],
 rooms:[{id:'hall',name:'Hall',floor:'ground',area:[360,180,900,720],shape:[[360,180,900,720]],revealed:true,
  state:()=>({lamp:false}),
  paint(L){planks(L,box(360,180,900,720),{x:360,y:180,w:900,h:720});place(L,'roundTable',800,560,{r:52})},
  assemblies:[hearthAssembly({id:'eastHearth',name:'East hearth',x:1080,y:260}),hearthAssembly({id:'westHearth',name:'West hearth',x:560,y:260,lit:false})],
  dmObjects:()=>[{id:'table',name:'Round table',x:800,y:560,size:[112,112],status:S.lamp?'Marked':'Plain',actions:[{cmd:'mark',label:'Mark'}]}],
  commands:{mark(){S.lamp=!S.lamp;save()}}
 },{id:'side',name:'Side room',floor:'ground',area:[1302,180,420,720],shape:[[1302,180,420,720]],state:()=>({}),paint(L){flagstones(L,box(1302,180,420,720),{x:1302,y:180,w:420,h:720})}}]
});
