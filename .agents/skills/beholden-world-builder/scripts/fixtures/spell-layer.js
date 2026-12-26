/* Synthetic world-spanning effects on a tiled upper hall and a second floor. */
Dungeon({id:'spell-layer-fixture',title:'Spell Layer Fixture',
 floors:[
  {id:'hall',size:[2160,1020],fog:true,occlusion:true,ambient:[.38,.38,.41],
   paint(L){
    fill(L,box(0,0,2160,1020),'#a29a8d',mat(125,10));
    flagstones(L,box(20,20,1200,360),{x:20,y:20,w:2080,h:360});
    walls(L,[[[820,55],[820,265]]]);
   }},
  {id:'cellar',size:[720,480],ambient:[.45,.43,.4],
   paint(L){flagstones(L,box(0,0,720,480),{x:0,y:0,w:720,h:480});}}
 ],
 rooms:[
  {id:'west',floor:'hall',name:'West Hall',area:[0,0,540,300],revealed:true,state:()=>({}),paint(){},
   layers:{overhead:[{id:'shelf',x:535,y:170,make:()=>spriteLayer(54,28,L=>fill(L,box(-25,-12,50,24),'#16d918',mat(180)))}]},
   environmentLights(){light(440,112,85,250,[1,.67,.42],.9,true)},
   animating:()=>false},
  {id:'east',floor:'hall',name:'East Hall',area:[540,0,540,300],revealed:true,state:()=>({}),paint(){}},
  {id:'hidden',floor:'hall',name:'Concealed Hall',area:[420,300,660,120],state:()=>({}),paint(){}},
  {id:'vault',floor:'cellar',name:'Vault',area:[0,0,720,480],revealed:true,state:()=>({}),paint(){}}
 ]});
