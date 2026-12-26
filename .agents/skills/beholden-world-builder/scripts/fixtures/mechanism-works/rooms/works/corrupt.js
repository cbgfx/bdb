return spriteLayer(400,260,L=>{
 for(let i=0;i<9;i++){const a=i/9*TAU+.3;crack(L,0,0,90+40*Math.sin(i*1.7),a,2.4)}
 fill(L,circle(0,0,26),'#3a0f2a90');ink(L,circle(0,0,26),2,'#8a2a6a');
});
