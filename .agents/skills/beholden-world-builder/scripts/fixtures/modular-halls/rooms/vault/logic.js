return {
 state:()=>({objects:{keystone:{used:false}}}),
 hits:()=>[
  {id:'keystone',x:400,y:185,r:35,click(){S.objects.keystone.used=true;save()}},
  {id:'stairsUp',x:140,y:180,r:35,click:()=>goTo(links.stairs.to)}
 ],
 environmentLights(){light(400,180,85,338,[.5,.66,1],1.1)},
 lights(){if(S.objects.keystone.used)light(400,185,44,160,[.8,.45,1],1)},
 animating:()=>false
};
