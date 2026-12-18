const step=1;
return {
 state:()=>({objects:{lever:{pulls:0}}}),
 hits:()=>[
  {id:'lever',x:300,y:112,r:25,click(){
   S.objects.lever.pulls+=step;
   roomState(links.arch.to).hatch=true;
   save();
  }},
  {id:'eastArch',x:420,y:168,r:21,click:()=>goTo(links.arch.to)}
 ],
 draw(){put('plate',300,112)},
 environmentLights(){light(300,108,70,245,[1,.64,.35],.9)},
 lights(){if(S.objects.lever.pulls)light(414,152,60,190,[.53,.7,1],.8)},
 animating:()=>false
};
