(() => {
  const define = registerAssembly;
  const {oak, ashlar, darkIron, timber, block, stud, strap, oval} = ConstructionBrush;

  define('doors','swingDoor','Framed swing door',
    'A masonry jamb and a separately hinged door with three distinct constructions.',
    ['braced oak','noble walnut','riveted iron'],
    [['jamb',[96,44],'static',(L,i) => {
      for(const x of [-35,35]){
        block(L,x-7,-16,14,32,ashlar[i],204);
        block(L,x-8,-13,16,10,ashlar[i],223);
        block(L,x-8,3,16,10,ashlar[i],215);
      }
      fill(L,box(-28,8,56,6,1),'#62544d',mat(143,22));
      ink(L,line([-27,9],[27,9]),1,'#ac9987',mat(151,32));
    }],['leaf',[62,32],'rotate',(L,i) => {
      const tone=oak[i===1?2:0];
      if(i===2){
        for(let x=-27;x<25;x+=13.7){
          stone(L,box(x,-8,13.6,16,1),x,-8,13.6,16,darkIron[0],{top:188,shine:175,ink:1.1,hatch:2});
        }
      } else {
        for(let x=-27;x<26;x+=9) timber(L,x,-8,8.9,16,tone,186);
      }
      for(const y of [-6,6]){
        if(i===0) timber(L,-26,y-1.6,53,3.3,tone,199);
        else strap(L,line([-26,y],[26,y]),i===1?1.2:2.6,darkIron[i===1?1:0],206);
        for(const x of [-22,-7,7,22]) stud(L,x,y,1.35);
      }
      if(i===1){
        for(const x of [-14,0,14]){
          const diamond=poly([[x-6,0],[x,-4],[x+6,0],[x,4]]);
          ink(L,diamond,1.15,'#dfb674',mat(195,152));
          stud(L,x,0,1.2);
        }
      } else if(i===0) {
        ink(L,line([-20,4],[16,-4]),2.3,'#cc9b61',mat(197,29));
      }
      strap(L,oval(21,0,3.2,2.2),1.1,darkIron[1],211);
      stud(L,-26,0,2.4);
    },[0,0],[-26,0]]],
    'East–west when closed. The hinge sits 26 units left of centre; mirror the layout for a right-hand swing.');

  define('doors','barredGate','Barred swing gate',
    'Rusticated sockets and an open iron grill with individually drawn collars.',
    ['black iron','oxidized iron','patinated fittings'],
    [['jamb',[94,42],'static',(L,i) => {
      for(const x of [-34,34]){
        block(L,x-8,-14,16,28,ashlar[i],211);
        strap(L,line([x,-7],[x,7]),3,darkIron[i],223);
        stud(L,x,-7,1.8);
        stud(L,x,7,1.8);
      }
    }],['grill',[66,34],'rotate',(L,i) => {
      const tone=darkIron[i];
      for(const x of [-25,-16,-8,0,8,16,25]) {
        strap(L,line([x,-8],[x,8]),2.3,tone,189);
        stud(L,x,-8,1.7);
      }
      for(const y of [-6,6]) strap(L,line([-26,y],[26,y]),2.7,tone,212);
      strap(L,line([-24,6],[24,-6]),1.5,tone,202);
      fill(L,box(18,-3,7,6,.7),rgb(tone,1.18),mat(222,165));
      fill(L,circle(21,0,1.3),'#241d25',mat(100));
    },[0,0],[-25,0]]],
    'East–west when closed. Good for cell entries and cage fronts.');

  define('doors','floorHatch','Collared floor hatch',
    'A fixed recessed collar and a latch-ring lid for cellar or ship access.',
    ['oak and bronze','ash and iron','tarred oak'],
    [['collar',[74,74],'static',(L,i) => {
      block(L,-32,-32,64,64,ashlar[i],166);
      fill(L,box(-25,-25,50,50,3),'#14121b',mat(54));
      ink(L,box(-25,-25,50,50,3),2.2,'#4a3f47',mat(122));
      for(const x of [-28,28]) for(const y of [-28,28]) stud(L,x,y,1.8);
    }],['lid',[54,54],'slide',(L,i) => {
      for(let x=-24;x<23;x+=8) timber(L,x,-24,7.9,48,oak[i],175);
      for(const y of [-17,17]){
        strap(L,line([-21,y],[21,y]),3.4,darkIron[i],193);
        for(const x of [-18,0,18]) stud(L,x,y,1.6);
      }
      strap(L,oval(0,9,5.5,4.2),2.2,darkIron[i],206);
      stud(L,0,4,2.6);
    }]],
    'One square. Slide the lid clear in plan view, or translate and foreshorten it for a hinged opening.');
  define('doors','portcullis','Counterweighted portcullis',
    'Deep stone guide slots and a separate toothed iron lattice.',
    ['black iron','oxidized iron','patinated fittings'],
    [['guides',[151,61],'static',(L,i)=>{
      for(const x of [-57,57]){
        block(L,x-13,-23,26,47,ashlar[i],213);
        block(L,x-15,-20,30,14,ashlar[i],222);
        block(L,x-14,9,28,12,ashlar[i],217);
        fill(L,box(x-4,-12,8,24,1.6),'#24212a',mat(88,70));
        strap(L,line([x-3,-9],[x-3,9]),1.3,darkIron[i],176);
        stud(L,x+7,14,2);
      }
    }],['lattice',[128,49],'retract',(L,i)=>{
      const tone=darkIron[i];
      for(let x=-54;x<=54;x+=9){
        strap(L,line([x,-13],[x,10]),2.8,tone,199);
        const tooth=poly([[x-2.8,8],[x+2.8,8],[x+.9,16],[x-.7,18]]);
        fill(L,tooth,rgb(tone,1.27),mat(208,177));
        ink(L,tooth,1.1,'#201821',mat(176,62));
      }
      for(const y of [-10,3]){
        strap(L,line([-56,y],[56,y]),3.9,tone,221);
        for(let x=-54;x<=54;x+=9) stud(L,x,y,1.15);
      }
      for(const x of [-38,38]) strap(L,oval(x,-13,4.2,6.3),2,tone,222);
    }]],
    'Reserve a 108-unit passage. Retract into a north wall clip to represent a vertical lift in plan.');
})();
