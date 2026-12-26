(() => {
  const define = registerAssembly;
  const {oak, ashlar, darkIron, timber, block, stud, strap, oval} = ConstructionBrush;

  /* A whole doorway for a 96-unit gap in a 42-thick wall: stone piers and timber posts either side of one clear square
     (60 units), a worn threshold that stays when the door is open or gone, and a leaf a foot and a half thick at its irons. */
  define('doors','swingDoor','Framed swing door',
    'A complete doorway: dressed stone piers, timber posts and worn threshold around a thick, separately hinged door, in three constructions.',
    ['braced oak','noble walnut','riveted iron'],
    [['jamb',[112,60],'static',(L,i) => {
      const post=oak[i===1?2:0].map(v=>v*.74),sill=ashlar[i].map(v=>v*.86);
      fill(L,box(-48,-22,96,44),INK,mat(70));
      // threshold: three flags hollowed by feet, and the oak saddle the door shuts on
      for(const [y,h,n] of [[-21.5,12.5,2],[9,12.5,3]]){
        for(let k=0;k<n;k++) stone(L,slab(-31+k*62/n,y,62/n-1,h,.7,2.5),-31+k*62/n,y,62/n-1,h,sill,{top:146,ink:1.6,hatch:2});
      }
      const worn=L.a.createRadialGradient(0,0,4,0,0,30);
      worn.addColorStop(0,'#fff0d02e');worn.addColorStop(1,'#fff0d000');
      L.a.fillStyle=worn;L.a.fillRect(-30,-21,60,42);
      timber(L,-31,-9,62,17.5,post.map(v=>v*1.2),154);
      ink(L,line([-29,-5.5],[29,-5.5]),1.3,'#140a0788',mat(128));
      strap(L,line([-29,5],[29,5]),1.2,darkIron[i],168);
      for(const s of [-1,1]){
        // pier: two deep dressed stones, proud of the wall on both faces
        block(L,s>0?35:-50,-25,15,25,ashlar[i],232);
        block(L,s>0?35:-50,.5,15,24.5,ashlar[i].map(v=>v*.94),228);
        // rebated timber post, with its pegs
        const x=s>0?29.5:-37.5;
        timber(L,x,-19,8,38,post,220);
        for(const y of [-14,14]) stud(L,x+4,y,1.5,'#d2a56c');
      }
      // hinge pin plate on one post, keeper for the latch on the other
      fill(L,box(-38,-6.5,8.5,13,1.4),rgb(darkIron[i],.8),mat(232,165));ink(L,box(-38,-6.5,8.5,13,1.4),1.3);
      for(const y of [-4,4]) stud(L,-35,y,1.1);
      fill(L,box(29.5,-5,6,10,1),rgb(darkIron[i],.9),mat(232,165));ink(L,box(29.5,-5,6,10,1),1.2);
      fill(L,box(29.5,-2,3.2,4,.5),'#0b0709',mat(120));
    }],['leaf',[78,42],'rotate',(L,i) => {
      const tone=i===1?[138,82,56]:[178,120,68],metalTone=darkIron[i===1?1:0],body=box(-30,-9.5,60,19,2.2);
      // soft contact shadow, even all round because the leaf turns
      L.a.save();L.a.shadowColor='#000d';L.a.shadowBlur=8*Q;fill(L,body,'#0a060c',mat(150));L.a.restore();
      if(i===2){
        for(const x of [-30,0]) stone(L,box(x,-9.5,30,19,1.6),x,-9.5,30,19,[126,134,142],{top:212,shine:170,ink:1.6,hatch:2});
        for(let x=-24;x<24;x+=8) for(const y of [-6.2,6.2]) stud(L,x,y,1.4);
      } else {
        // the top edge of the door: one heavy rail, with the boards of each face showing as a lighter lip
        wood(L,body,-30,-9.5,60,19,tone.map(v=>v*.82),{top:204,ink:2,knots:0});
        wood(L,box(-30,-6,60,12,1.6),-30,-6,60,12,tone,{top:232,ink:1.5,shine:56,knots:.6});
        if(i===1) for(const x of [-7,7]){
          const diamond=poly([[x-5,0],[x,-3.4],[x+5,0],[x,3.4]]);
          fill(L,diamond,'#d9ab62',mat(240,170));ink(L,diamond,1);
        }
      }
      // two broad wrought straps fold over the top and bolt through
      for(const x of [-17,15]){
        const s=box(x-3.4,-10.8,6.8,21.6,1.2);
        fill(L,s,rgb(metalTone,.82),mat(240,165));ink(L,s,1.5);
        ink(L,line([x-2,-9.6],[x-2,9.4]),1,'#e7eef255');
        for(const y of [-6.6,6.6]) stud(L,x,y,1.7);
      }
      ink(L,body,1.6);
      // ring pull on each face, and the latch that meets the keeper
      for(const s of [-1,1]){
        strap(L,oval(23.5,s*12.2,4.2,3),1.7,metalTone,214);
        fill(L,box(21,s>0?8.4:-11,5,2.6,.6),rgb(metalTone,1),mat(228,170));ink(L,box(21,s>0?8.4:-11,5,2.6,.6),.9);
      }
      fill(L,box(26.5,-2.4,5.6,4.8,.8),rgb(metalTone,1.1),mat(244,185));ink(L,box(26.5,-2.4,5.6,4.8,.8),1.1);
      // hinge barrel turning on its pin
      fill(L,circle(-30,0,6),rgb(metalTone,.82),mat(246,170));ink(L,circle(-30,0,6),1.8);
      stud(L,-30,0,2.7,'#d8c8a8');
    },[0,0],[-30,0]]],
    'East–west when closed, in a 96-unit gap through a 42-thick wall; 60 units clear between the posts. The hinge sits 30 units left of centre; mirror the layout for a right-hand swing. The jamb blocks light and sight at its piers; a door line 9 units outside its centre, between the posts, leaves the leaf in the light of the room. Paint the jamb after the ground on both sides.');

  // the piers of the doorway, joining the blocking lines of the wall on either side (12 units inside its faces)
  ASSET_OCCLUDERS.set('swingDoor.jamb',[-1,1].flatMap(s=>[[30*s,-9,30*s,9],[30*s,-9,49*s,-9],[30*s,9,49*s,9]]));

  /* The same doorway for a timber-framed wall: put it where the jamb of swingDoor would go and hang that door's leaf in it. */
  define('doors','timberDoorway','Timber door frame',
    'A doorway for partitions of timber and daub: two broad posts, a board threshold and the plates for hinge and latch.',
    ['oak','walnut'],
    [['frame',[112,60],'static',(L,i) => {
      const tone=i===1?[104,66,46]:[122,84,54];
      fill(L,box(-48,-22,96,44),INK,mat(70));
      for(let k=0;k<3;k++) wood(L,box(-31,-21+k*14,62,13.4,1),-31,-21+k*14,62,13.4,tone.map(v=>v*(k===1?1.02:.9)),{top:148,ink:1.6,knots:0});
      for(const s of [-1,1]){
        const q=[s>0?30:-49,-24,19,48];
        wood(L,slab(...q,.5,3),...q,tone,{top:236,ink:2.2,knots:0});
        for(const y of [-16,16]) stud(L,s*39.5,y,1.8,'#d2a56c');
      }
      fill(L,box(-39,-6.5,9.5,13,1.4),rgb(darkIron[i],.8),mat(240,165));ink(L,box(-39,-6.5,9.5,13,1.4),1.3);
      fill(L,box(29.5,-5,6,10,1),rgb(darkIron[i],.9),mat(240,165));ink(L,box(29.5,-5,6,10,1),1.2);
    }]],
    'In a 96-unit gap of timberWalls or a timber wallPath, at the same point as the leaf of swingDoor; 60 units clear between the posts.');
  ASSET_OCCLUDERS.set('timberDoorway.frame',ASSET_OCCLUDERS.get('swingDoor.jamb'));

  /* A low, broad doorway of three great stones and a pivoting slab: the same gap, hinge and leaf size as swingDoor, so either hangs in either wall. */
  define('doors','stoneDoor','Pivoting stone door',
    'A low, broad doorway of single dressed blocks with a stepped sill, and a thick stone leaf bound in metal that turns on a pivot.',
    ['granite and iron','basalt and bronze'],
    [['jamb',[112,60],'static',(L,i) => {
      const tone=[[122,124,134],[78,74,84]][i],band=[[96,102,116],[186,134,70]][i];
      fill(L,box(-48,-23,96,46),INK,mat(70));
      stone(L,slab(-31,-21,62,42,.5,2),-31,-21,62,42,tone.map(v=>v*.72),{top:140,ink:1.8,hatch:2});
      stone(L,slab(-30,-9,60,18,.4,1.5),-30,-9,60,18,tone.map(v=>v*.88),{top:156,ink:1.6,hatch:1});
      for(const s of [-1,1]){
        const x=s>0?30:-52,p=slab(x,-28,22,56,.5,5);
        dropShadow(L,p,9);
        stone(L,p,x,-28,22,56,tone.map(v=>v*.82),{top:222,ink:2.6,hatch:2,shine:44});
        Inked.body(L,slab(x+4,-23,14,46,.4,3),tone.map(v=>v*1.08),240,{d:1.5,ink:1.2,drop:0,shine:60});
        for(const y of [-14,14]) Inked.body(L,poly([[x+11,y-5],[x+15.5,y],[x+11,y+5],[x+6.5,y]]),band,246,{d:.8,ink:1.2,drop:0,shine:180});
      }
      Inked.body(L,circle(-30,0,8.5),band.map(v=>v*.8),200,{d:1,ink:1.5,drop:0,shine:170});
    }],['leaf',[78,42],'rotate',(L,i) => {
      const tone=[[146,148,158],[98,92,104]][i],band=[[104,110,126],[200,146,78]][i],body=box(-30,-11,60,22,2.6);
      L.a.save();L.a.shadowColor='#000d';L.a.shadowBlur=8*Q;fill(L,body,'#0a060c',mat(150));L.a.restore();
      stone(L,body,-30,-11,60,22,tone.map(v=>v*.8),{top:206,ink:2.2,hatch:0,shine:50});
      Inked.body(L,box(-27,-7,54,14,2),tone,236,{d:1.4,ink:1.2,drop:0,shine:64});
      for(const x of [-16,16]){Inked.body(L,box(x-4,-12.4,8,24.8,1.2),band,242,{d:1,ink:1.5,drop:0,shine:180});for(const y of [-8,8])stud(L,x,y,1.6,'#d8c8a8')}
      Inked.body(L,poly([[0,-6],[7,0],[0,6],[-7,0]]),band,246,{d:.9,ink:1.3,drop:0,shine:190});
      for(const s of [-1,1]) strap(L,oval(24,s*13,3.8,3),1.9,band,216);
      Inked.body(L,circle(-30,0,6.6),band.map(v=>v*.92),250,{d:1.1,ink:1.7,drop:0,shine:190});
    },[0,0],[-30,0]]],
    'As swingDoor: in a 96-unit gap through a 42-thick wall, 60 units clear, hinge 30 units left of centre, the same leaf size. A door object needs kind "door" and asset "stoneDoor".');
  ASSET_OCCLUDERS.set('stoneDoor.jamb',ASSET_OCCLUDERS.get('swingDoor.jamb'));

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
