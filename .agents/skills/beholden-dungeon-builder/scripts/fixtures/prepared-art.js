/* Tiled colour samples and function-based layer inventory, including hidden variants. */
/* A bush of its own, so that this check measures the compression and not later changes to the library's art */
PROPS.bush=(L,o)=>{const r=o.r||34,c=o.color||[58,96,62];dropShadow(L,circle(0,0,r*.9),14);for(let k=3;k>0;k--){const n=6+k*4;for(let i=0;i<n;i++){const t=i/n*TAU+k*.7+rr(-.12,.12),d=r*k/3.4,x=Math.cos(t)*d,y=Math.sin(t)*d,q=r*rr(.22,.32);at(L,x,y,()=>{const p=smooth([[-q*.9,-q*.5],[0,-q*.8],[q*1.3,0],[0,q*.8],[-q*.9,q*.5]]);fill(L,p,rgb(c,rr(.7,1.1)*(1.35-k*.16)),mat(205-k*28,20));ink(L,p,1.6);ink(L,line([-q*.5,0],[q*.9,0]),.9,'#0a120c88')},t)}}};
reusableProp('bush',{finish:0,box:120,turn:TAU,sizeBy:['r',34,34]});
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
