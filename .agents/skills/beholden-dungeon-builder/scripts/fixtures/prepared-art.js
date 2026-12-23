/* Tiled colour samples and function-based layer inventory, including hidden variants. */
Dungeon({
 id:'prepared-art',title:'Prepared artwork fixture',size:[2112,1024],ambient:[.45,.42,.48],
 state:()=>({opened:false}),
 paint(L){
  planks(L,box(0,0,2112,1024),{x:0,y:0,w:2112,h:1024,board:26,repeat:false});
  place(L,'longTable',256,65,{w:146,h:52,n:4,unique:true});
  place(L,'bush',385,76,{r:56,v:2});
  place(L,'hearth',256,183,{unique:true});
 },
 lights(t){light(256+80*Math.sin(t),100,58,280,[1,.62,.32],1.4)},
 animating:()=>true,
 layers:{
  furniture:()=>[
   {id:'closed',x:140,y:155,present:!S.opened,make:()=>fixtureCrate('#975e34')},
   {id:'open',x:140,y:155,present:S.opened,make:()=>fixtureCrate('#462c21')},
   {id:'hidden',x:400,y:170,present:false,make:()=>fixtureCrate('#5e653a')},
   {id:'damaged',x:440,y:180,present:false,make:()=>fixtureCrate('#593131')}
  ]
 }
});
function fixtureCrate(colour){
 const L=layer(36,36);
 fill(L,box(1,1,34,34),colour,mat(145,30));
 return L;
}
