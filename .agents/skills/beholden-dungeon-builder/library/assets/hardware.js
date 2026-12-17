(() => {
  const define = registerAssembly;
  const {oak, darkIron, timber, stud, strap, oval, rope} = ConstructionBrush;
  const finish=['oiled iron','bronze fittings','verdigris'];

  define('mechanisms','windlass','Geared windlass',
    'Bed timbers, a wound drum and an independently pivoted offset crank.',finish,
    [['bed',[112,76],'static',(L,i) => {
      for(const y of [-25,19]) timber(L,-50,y,100,8,oak[i],166);
      for(const x of [-34,34]){
        timber(L,x-6,-29,12,58,oak[i],183);
        strap(L,line([x,-12],[x,12]),9,darkIron[i],203);
        for(const y of [-23,23]) stud(L,x,y,2.2);
      }
      strap(L,line([-36,0],[36,0]),7,darkIron[i],211);
    }],['drum',[66,36],'replace',(L,i) => {
      timber(L,-24,-10,48,20,oak[i],198);
      for(let j=-18;j<=18;j+=4){
        const p=new Path2D(); p.moveTo(j+1,-9);p.quadraticCurveTo(j-4,0,j+2,9);
        ink(L,p,4.2,'#47332a',mat(173));
        ink(L,p,2.6,i===1?'#cead7e':'#a49477',mat(209,16));
        ink(L,line([j-1,-1],[j+1,-3]),.7,'#efe1bd89');
      }
      for(const x of [-24,24]){
        strap(L,line([x,-12],[x,12]),4.4,darkIron[i],225);
        stud(L,x,0,2.7);
      }
    }],['crank',[67,58],'rotate',(L,i) => {
      strap(L,line([-20,5],[1,5],[11,-10],[23,-10]),4,darkIron[i],226);
      timber(L,18,-15,9,10,oak[i],235);
      stud(L,-20,5,4.2);
    },[35,-5],[-20,5]]],
    'The crank pivot falls at [15,0] relative to assembly centre. Keep the drum aligned with its shaft when swapping its artwork.');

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
