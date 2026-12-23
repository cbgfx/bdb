(() => {
  const define = registerAssembly;
  const {oak, ashlar, darkIron, timber, block, oval, stud, strap}=ConstructionBrush;
  const metalFinish=['blackened','rust flecked','damp iron'];

  define('prisons','ironCage','Iron holding cage',
    'Three fixed sides, reinforced stone shoes and a separate grill with a hinge pivot.',
    metalFinish,
    [['frame',[146,130],'static',(L,i)=>{
      const tone=darkIron[i];
      for(const [x,y] of [[-58,-49],[58,-49],[-58,49],[58,49]]){
        block(L,x-8,y-8,16,16,ashlar[i],173);
      }
      for(const x of [-58,58]){
        for(let y=-43;y<=43;y+=12) {
          strap(L,line([x-3,y+2],[x+3,y-2]),3,tone,196);
        }
        for(const dx of [-3,3]) strap(L,line([x+dx,-49],[x+dx,49]),1.8,tone,216);
      }
      for(let x=-53;x<=53;x+=11){
        strap(L,line([x,-55],[x,-45]),2.6,tone,190);
        if(x%3) stud(L,x,-55,1.45);
      }
      for(const y of [-53,-46]) strap(L,line([-60,y],[60,y]),2.1,tone,217);
      for(const x of [-58,58]) for(const y of [-49,49]) stud(L,x,y,3.8);
      strap(L,line([-56,48],[-39,48]),3.2,tone,205);
      strap(L,line([39,48],[56,48]),3.2,tone,205);
    }],['grill',[86,30],'rotate',(L,i)=>{
      const tone=darkIron[i];
      for(let x=-37;x<=37;x+=9) strap(L,line([x,-7],[x,7]),2.4,tone,191);
      for(const y of [-6,6]) strap(L,line([-38,y],[38,y]),2.2,tone,221);
      for(const x of [-37,-19,1,19,35]) stud(L,x,-6,1.5);
      fill(L,box(25,-4,10,8,1),rgb(tone,1.22),mat(227,180));
      fill(L,circle(30,0,1.45),'#271c25',mat(100));
      stud(L,-38,0,2.6);
    },[0,48],[-38,0]]],
    'Leave access on the south side. The overhead is open for token placement.');

  define('prisons','woodenStocks','Wooden stocks',
    'Bruised oak frame with separate upper timber and visible half-cut recesses.',
    ['oiled oak','grey oak','smoke-stained'],
    [['stand',[119,74],'static',(L,i)=>{
      const tone=oak[i];
      for(const x of [-43,43]){
        timber(L,x-6,-29,12,58,tone,170);
        timber(L,x-9,-14,18,31,tone,193);
        for(const y of [-11,12]) stud(L,x,y,2.7);
      }
      const edge=[[-49,2],[-32,2],[-28,9],[-19,11],[-11,8],[-9,2],
        [-4,2],[0,11],[8,13],[16,9],[18,2],[22,2],[26,8],[33,8],[38,2],[50,2],
        [50,17],[-49,17]];
      wood(L,poly(edge),-50,2,100,15,tone,{top:196,ink:2.1,knots:1});
      strap(L,line([46,4],[46,15]),3.1,darkIron[i],220);
      stud(L,46,9,2.1);
    }],['upperBar',[109,34],'rotate',(L,i)=>{
      const edge=[[-49,-14],[50,-14],[50,1],[38,1],[33,-5],[26,-5],[22,1],[18,1],
        [16,-6],[8,-10],[0,-8],[-4,1],[-9,1],[-11,-5],[-19,-8],[-28,-6],[-32,1],[-49,1]];
      wood(L,poly(edge),-50,-14,100,16,oak[i],{top:214,ink:1.9,knots:.9});
      strap(L,line([-44,-12],[-44,-1]),3.2,darkIron[i],227);
      stud(L,-44,-6,2.3);
      for(const x of [-20,8,30]) ink(L,line([x-3,-11],[x+4,-11]),.8,'#f4cca175');
    },[0,0],[-44,-6]]],
    'Mount independently from the floor, with room for the bar’s hinge arc.');

  define('prisons','floorManacles','Ring and manacles',
    'Two hinged cuffs on linked iron leads and a square anchor plate.',metalFinish,
    [['anchor',[91,57],'static',(L,i)=>{
      const tone=darkIron[i];
      fill(L,box(-9,-9,18,18,2),rgb(tone,.75),mat(177,125));
      ink(L,box(-9,-9,18,18,2),1.6);
      for(const x of [-5,5]) for(const y of [-5,5]) stud(L,x,y,1.6);
      strap(L,circle(0,0,5),2.3,tone,197);
      for(const sign of [-1,1]) for(let j=0;j<5;j++){
        const x=sign*(j*6+6),y=Math.sin(j*.8)*4+sign*j;
        strap(L,oval(x,y,4,j%2?1.3:2.5,.12*sign),1.25,tone,192);
      }
    }],['cuff',[29,28],'rotate',(L,i)=>{
      const tone=darkIron[i];
      strap(L,oval(0,0,9,7,.3),2.5,tone,200);
      strap(L,line([-2,-7],[2,-9]),2.1,tone,209);
      stud(L,-8,1,2.4);
      stud(L,8,1,1.6);
    },[34,4],[-8,1]]],
    'Use the cuff twice at [34,4] and [-34,-4]. It also works as a loose iron ring.');
})();
