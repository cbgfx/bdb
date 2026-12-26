const [x,y]=links.stairs.data.at;
const [a,b]=links.arch.data.door;
return {
 state:()=>({hatch:false}),
 hits:()=>[
  {id:'westArch',x:a[0]+24,y:(a[1]+b[1])/2,r:21,click:()=>goTo(links.arch.to)},
  ...(S.hatch?[{id:'stairsDown',x,y,r:36,click:()=>goTo(links.stairs.to)}]:[])
 ],
 draw(){
  put('plate',x,y,{glow:S.hatch?.4:0});
 },
 environmentLights(){light(x,y,80,295,[1,.67,.38],.9)},
 animating:()=>false
};
