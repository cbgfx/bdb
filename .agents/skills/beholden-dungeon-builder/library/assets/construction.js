(() => {
  const define = registerAssembly;
  const {oak, ashlar, timber, block, stud, oval, strap} = ConstructionBrush;
  const finish = ['limestone', 'blue-grey', 'sandstone'];

  define('architecture','masonryArch','Masonry arch',
    'Bevelled overhead voussoirs above stepped, two-course springers.',finish,
    [['body',[170,100],'static',(L,i) => {
      const tone = ashlar[i];
      for (const side of [-1,1]) at(L,side*61,13,() => {
        block(L,-17,-14,34,39,tone,198);
        block(L,-19,12,38,10,tone,208);
        block(L,-15,-22,30,12,tone,220);
      });
      for (let j=0;j<9;j++) {
        const a=Math.PI+j*Math.PI/9+.014,b=a+Math.PI/9-.028;
        const pt=(rx,ry,t)=>[Math.cos(t)*rx,13+Math.sin(t)*ry];
        const key=j===4;
        const points=[pt(key?76:72,key?54:47,a),pt(key?77:74,key?56:49,(a+b)/2),
          pt(key?76:72,key?54:47,b),pt(48,29,b),pt(48,30,(a+b)/2),pt(48,29,a)];
        stone(L,poly(points),-78,-45,156,61,tone.map(c=>c*(key?1.14:1)),
          {top:key?236:218,ink:1.8,hatch:3});
        if(key) engrave(L,poly([[0,-35],[4,-29],[0,-24],[-4,-29]]),1.2);
      }
    }]],'Centre on a 96-unit passage. Paint the overhead course as part of the map or as a visual overlay.');

  define('architecture','pillar','Dressed pillar',
    'Octagonal plinth with a fluted drum, available intact and broken.',['dressed','mossy','ruined'],
    [['body',[76,76],'static',(L,i) => {
      const tone=ashlar[i];
      for(const [r,h,ry] of [[32,176,31],[28,195,27],[23,212,23]]) {
        stone(L,poly(ngon(8,r,TAU/16,ry)),-r,-ry,r*2,ry*2,tone,{top:h,ink:1.8});
      }
      if(i===2) {
        const edge=[[4,-20],[14,-12],[22,2],[10,8],[4,21],[-13,13],[-20,-1],[-13,-16]];
        stone(L,poly(edge),-23,-23,46,46,tone,{top:217});
        clipTo(L,poly(edge),()=>{crack(L,12,-12,25,2);crack(L,-14,12,21,-.8);});
        block(L,14,17,10,9,tone,173);
      } else {
        for(let j=0;j<12;j++){
          const a=j*TAU/12;
          const p=(r)=>[Math.cos(a)*r,Math.sin(a)*r];
          engrave(L,line(p(15),p(22)),2.4);
        }
        stone(L,circle(0,0,15),-15,-15,30,30,tone,{top:232,ink:1.6});
        engrave(L,circle(0,0,10),1.2);
        if(i===1) for(let j=0;j<35;j++){
          const a=rr(.15,2.9),r=rr(22,29);
          fill(L,circle(Math.cos(a)*r,Math.sin(a)*r,rr(.5,2.4)),pick(['#697344','#444d31','#8b925b']),mat(174,8));
        }
      }
    }]],'One 5-ft square. The broken profile reads best alongside an intact sister pillar.');

  define('architecture','bridgeSpan','Trussed footbridge',
    'A three-square planked crossing with sills, raised rails and pin heads.',['hewn oak','weathered ash','dark larch'],
    [['deck',[192,82],'static',(L,i) => {
      const tone=oak[i];
      for(const y of [-28,22]) timber(L,-89,y,178,9,tone,168);
      for(let x=-88;x<85;x+=11){
        const y=-29+rr(-1.8,1.8);
        timber(L,x,y,10.7,58+rr(-2,2),tone,183);
        for(const yy of [-21,21]) stud(L,x+5,yy,1.2,'#7f8582');
      }
      for(const y of [-32,32]){
        timber(L,-89,y-3,178,6,tone.map(c=>c*1.13),218);
        for(const x of [-83,-28,28,83]){
          timber(L,x-4,y-4,8,8,tone,233);
          stud(L,x,y,1.4);
        }
        strap(L,line([-86,y+1],[-78,y+1]),2,[114,119,114],216);
      }
    }]],'Runs east–west. Set the nearest ground edge 84–89 units from centre.');

  define('architecture','drawWell','Masonry draw well',
    'A dark shaft ringed with dressed coping and a separate swivel beam.',finish,
    [['ring',[106,106],'static',(L,i) => {
      const tone=ashlar[i];
      fill(L,circle(0,0,36),'#101c25',mat(55,48));
      for(let j=0;j<9;j++){
        const x=rr(-22,22),y=rr(-18,19);
        ink(L,line([x-6,y],[x+7,y]),rr(.6,1.3),'#90b5ac38',mat(66,92));
      }
      for(let j=0;j<13;j++){
        const a=j*TAU/13+.018,b=a+TAU/13-.036;
        const p=new Path2D();
        p.arc(0,0,45+rr(-1,1),a,b);p.arc(0,0,30,b,a,true);p.closePath();
        stone(L,p,-47,-47,94,94,tone,{top:217,ink:1.7,hatch:1});
      }
      timber(L,-7,-47,14,14,oak[i],235);
    }],['beam',[22,56],'rotate',(L,i) => {
      timber(L,-5,-25,10,48,oak[i],232);
      strap(L,oval(0,17,5,6),2.1,[126,127,120],220);
      stud(L,0,-20,3);
    },[0,-21],[0,-20]]],
    'The beam rotates around its north bolt. The water is an unanimated recessed surface.');
  define('architecture','rungLadder','Pinned rung ladder',
    'A compact ladder with uneven rung spacing, tenon ends and reinforced rail feet.',
    ['hewn oak','weathered ash','dark larch'],
    [['body',[56,130],'static',(L,i)=>{
      const tone=oak[i];
      for(let y=-47;y<=48;y+=15){
        at(L,0,y+rr(-.8,.8),()=>{
          timber(L,-19,-2.5,38,5.5,tone.map(c=>c*1.08),192);
          ink(L,line([-13,-1.5],[-5,-1.9],[4,-1.1],[14,-1.4]),.75,'#e9c8998e');
        },rr(-.025,.025));
      }
      for(const x of [-16,16]){
        timber(L,x-3,-58,6,116,tone,211);
        for(let y=-47;y<=48;y+=15) stud(L,x,y,1.4,'#d0a77a');
        for(const y of [-54,53]) strap(L,line([x-2,y],[x+2,y]),2.2,[114,119,114],215);
      }
    }]],
    'Along the north–south axis. Place over a hatch, dock edge, or climbing access.');
})();
