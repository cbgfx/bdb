(() => {
  const define = registerAssembly;
  const {oak, darkIron, timber, stud, strap, oval, rope} = ConstructionBrush;
  const finish=['oiled iron','bronze fittings','verdigris'];

  define('mechanisms','windlass','Geared windlass',
    'A geared deck winch seen from above: a rope drum between two strapped cheeks, a great toothed wheel on its shaft driven by a pinion on the crank shaft, a pawl, and a separate crank.',finish,
    [['bed',[112,76],'static',(L,i) => {
      const dark=oak[i].map(v=>v*.86),iron=darkIron[i];
      for(const y of [-37,27]) timber(L,-54,y,108,10,dark,150);
      for(const y of [-32,32]) for(const x of [-49,49]) stud(L,x,y,2.2);
      fill(L,box(-29,-26,58,52),'#0c0709b0',mat(100));ink(L,box(-29,-26,58,52),1.4,'#1a1012b0');
      // cheeks that carry both shafts
      for(const s of [-1,1]){
        const x=s*35.5,p=box(x-6.5,-35,13,70,3);dropShadow(L,p,10);
        timber(L,x-6.5,-35,13,70,oak[i].map(v=>v*1.06),200);
        for(const y of [-14,20]){strap(L,line([x-6,y],[x+6,y]),2.8,iron,214);stud(L,x-3,y,1.2);stud(L,x+3,y,1.2)}
      }
      strap(L,line([-54,0],[43,0]),5.5,iron,206);strap(L,line([-54,-24],[46,-24]),4.6,iron,212);
      for(const s of [-1,1]) for(const [y,h] of [[0,14],[-24,11]]){const p=box(s*35.5-7.5,y-h/2,15,h,3);dropShadow(L,p,4);fill(L,p,rgb(iron,.98),mat(236,170));ink(L,box(s*35.5-7.5,y-1.6,15,3.2),.8,'#1a1216a0');ink(L,p,1.7);for(const x of [-5,5]) stud(L,s*35.5+x,y,1.3)}
      // wheels stand on edge: their teeth crowd together toward the rim
      const wheel=(x,w,cy,r,n,k)=>{const p=box(x,cy-r,w,r*2,1.2);dropShadow(L,p,9);fill(L,p,rgb(iron,.42),mat(200,120));
        clipTo(L,p,()=>{for(let j=0;j<=n;j++){const a=-Math.PI/2+(j+.5)*Math.PI/n,y=cy+r*Math.sin(a),h=Math.max(1,Math.PI*r/n*.56*Math.cos(a)),t=box(x-1,y-h/2,w+2,h,.4);fill(L,t,rgb(iron,k*(1.12-.34*Math.sin(a))),mat(210+30*Math.cos(a),190));ink(L,line([x,y+h/2],[x+w,y+h/2]),.9,'#120c10');ink(L,line([x+1,y-h/2+.7],[x+w-1,y-h/2+.7]),.7,'#fff0dc90')}});ink(L,p,1.9)};
      wheel(-54,10,0,18,11,1.12);wheel(-54.6,11.2,-24,6.6,5,1.34);
      strap(L,line([-41,17],[-47,11]),3.4,iron,240);stud(L,-41,17.4,2);
    }],['drum',[66,36],'replace',(L,i) => {
      const hue=i===1?'#c9ab7c':'#b09b72',body=box(-24,-13,48,26,2);
      fill(L,body,'#2c1f1a',mat(176));
      // turns of rope laid side by side across the drum
      clipTo(L,body,()=>{for(let x=-25;x<29;x+=4.6) rope(L,[[x+1.1,-14],[x+.4,-5],[x-.4,5],[x-1.1,14]],3.7,hue);
        const g=L.a.createLinearGradient(0,-13,0,13);g.addColorStop(0,'rgba(18,9,12,.62)');g.addColorStop(.3,'rgba(255,236,190,.12)');g.addColorStop(.55,'rgba(18,9,12,0)');g.addColorStop(1,'rgba(18,9,12,.72)');fill(L,body,g);
        const m=L.m.createLinearGradient(0,-13,0,13);m.addColorStop(0,'rgba(120,20,0,.7)');m.addColorStop(.42,'rgba(236,20,0,.35)');m.addColorStop(1,'rgba(110,20,0,.75)');L.m.fillStyle=m;L.m.fill(body)});
      ink(L,body,1.8);
      for(const x of [-25.5,25.5]){
        const p=box(x-2.6,-16.5,5.2,33,1.6);fill(L,p,rgb(darkIron[i],.95),mat(234,170));ink(L,p,1.6);
        ink(L,line([x-.9,-13],[x-.9,13]),.8,'#f0e8d48c');
      }
    }],['crank',[67,58],'rotate',(L,i) => {
      // squared shaft end, the forged arm and a turned wooden grip
      strap(L,line([2,-20],[9,-20]),5,darkIron[i],226);
      strap(L,line([9,-20],[9,5]),5,darkIron[i],236);
      strap(L,line([9,5],[15,5]),3.2,darkIron[i],236);
      const g=smooth([[13,1.6],[18,.4],[25,1.2],[31,.8],[32,5],[31,9.2],[25,8.8],[18,9.6],[13,8.4]]);dropShadow(L,g,6);
      wood(L,g,13,.4,19,9.2,oak[i].map(v=>v*1.14),{top:244,ink:1.8,knots:0});for(const x of [18.5,27]) ink(L,line([x,1],[x,9]),1,'#2a160eb0');
      const n=box(5.4,-23.6,7.2,7.2,1.2);fill(L,n,rgb(darkIron[i],1.2),mat(246,190));ink(L,n,1.5);stud(L,9,-20,1.7);stud(L,9,5,2.4);
    },[35,-4],[9,-20]]],
    'Seen from above the crank swings toward and away from the bed: move it along y. Its shaft end falls at [44,-24] relative to assembly centre. Keep the drum aligned with its shaft when swapping its artwork.');

  define('mechanisms','snatchBlock','Sling pulley',
    'A sheave and separate forged pin frame with a hooked shackle.',finish,
    [['frame',[66,76],'static',(L,i) => {
      strap(L,oval(0,-24,8,6),3,darkIron[i],188);
      for(const x of [-21,21]){
        timber(L,x-4,-20,8,41,oak[i],212);
        stud(L,x,0,2.8);
      }
      strap(L,line([-21,-18],[0,-25],[21,-18]),3.3,darkIron[i],218);
      const hook=new Path2D();hook.moveTo(0,13);hook.lineTo(0,23);hook.bezierCurveTo(17,31,14,7,6,19);
      strap(L,hook,3,darkIron[i],214);
    }],['sheave',[42,42],'rotate',(L,i) => {
      strap(L,circle(0,0,15),3.6,darkIron[i],209);
      for(let j=0;j<4;j++){
        const a=j*TAU/4;
        strap(L,line([0,0],[14*Math.cos(a),14*Math.sin(a)]),3.3,darkIron[i],202);
      }
      stud(L,0,0,4.2);
    }]],
    'The frame and sheave share their centre. Add a run of rope in whichever direction the load requires.');

  define('mechanisms','linkedChain','Heavy chain',
    'Alternating edge-on and face-on forged links.',['blackened','rusted','salt-worn'],
    [['run',[108,32],'static',(L,i) => {
      for(let j=0;j<7;j++){
        const x=j*13-39,y=Math.sin(j*.75)*3;
        const p=oval(x,y,8,j%2?2.7:5.2,j%2?.12:-.13);
        strap(L,p,j%2?1.7:2.1,darkIron[i],190+j%2*15);
        if(i===1) ink(L,line([x-3,y-3],[x+2,y-3.6]),.8,'#c48256b5');
      }
    }]],'Runs east–west. Overlap successive segments by one link for a longer run.');
})();
