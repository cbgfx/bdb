/* Tiled colour samples and function-based layer inventory, including hidden variants. */
/* A table and a bush of its own, so that this check measures the compression and not later changes to the library's art */
PROPS.longTable=(L,o)=>{const w=o.w||180,h=o.h||60,c=o.color||pick(TONE.wood),b=box(-w/2,-h/2,w,h,4);dropShadow(L,b,20);for(let i=0;i<4;i++){const t=h/4,q=[-w/2,-h/2+i*t,w,t-.8];wood(L,slab(...q,.6,2),...q,c,{top:188,ink:1.8})}for(const s of[-1,1]){const q=[s*(w/2-9)-5,-h/2,10,h];wood(L,box(...q),...q,c.map(v=>v*.8),{top:198,ink:1.8})}ink(L,b,3);if(o.cloth){const q=[-w*.36,-h/2-5,w*.72,h+10];cloth(L,slab(...q,1.5,3),...q,o.cloth,260);ink(L,box(...q,3),2.2);ink(L,box(q[0]+6,q[1]+6,q[2]-12,q[3]-12,2),1.8,'#e0b96a')}fixtureTableware(L,()=>[rr(-w*.42,w*.42),rr(-h*.3,h*.3)],o.n??5)};
function fixtureTableware(L,pos,n){for(let i=0;i<n;i++){const[x,y]=pos(),t=R();if(t<.45){fill(L,circle(x,y,8.5),'#d6cdb8',mat(210,90));ink(L,circle(x,y,8.5),1.6);ink(L,circle(x,y,5.6),1,'#6a5f50');fill(L,circle(x+1,y,3.6),pick(['#8a4a24','#6d7c34','#a8382c']),mat(220))}else if(t<.8){fill(L,circle(x,y,5),rgb(TONE.bronze,.9),mat(230,200));fill(L,circle(x,y,3.4),'#3a1c10',mat(190,160));ink(L,circle(x,y,5),1.5)}else{fill(L,circle(x,y,5.5),'#f0dcae',mat(225,40,110));ink(L,circle(x,y,5.5),1.5);fill(L,circle(x,y,1.8),'#fff3c0',mat(230,0,255))}}}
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
