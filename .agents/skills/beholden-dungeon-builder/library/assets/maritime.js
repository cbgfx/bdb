(() => {
  const define = registerAssembly;
  const {oak, darkIron, timber, oval, stud, strap, rope}=ConstructionBrush;
  const finish=['tarred pine','silvered timber','greenheart'];

  define('maritime','pierDeck','Pile pier deck',
    'Two-square dock module with outboard pilings, raised wales and staggered deck seams.',finish,
    [['span',[128,120],'static',(L,i) => {
      const tone=oak[[2,1,0][i]];
      for(const y of [-41,34]) timber(L,-60,y,120,8,tone,159);
      for(const y of [-41,41]) for(const x of [-48,48]){
        timber(L,x-7,y-8,14,16,tone,180);
      }
      for(let y=-37;y<34;y+=9){
        const cut=pick([-32,-9,22,39]);
        timber(L,-59,y,cut+58,8.8,tone,177);
        timber(L,cut,y,59-cut,8.8,tone,177);
        for(const x of [-55,55,cut-3,cut+3]) stud(L,x,y+4.3,1.1,'#9b9e93');
      }
      for(const y of [-39,36]){
        timber(L,-59,y,118,4.2,tone,195);
        for(const x of [-48,48]) stud(L,x,y+2,1.6);
      }
      if(i===1) for(let j=0;j<22;j++){
        const x=rr(-55,50),y=pick([-38,37])+rr(-1,1);
        ink(L,line([x,y],[x+rr(1,5),y]),.8,'#a4bd9c8c',mat(193,15));
      }
    }]],'Runs east–west. Repeat on 120-unit centres. Leaves room for independent cleats and bollards.');

  define('maritime','mooringBitts','Mooring bitts',
    'Twin timber heads in strapped feet, fitted for hemp lines.',finish,
    [['body',[77,50],'static',(L,i) => {
      const tone=oak[[2,1,0][i]];
      timber(L,-33,-13,66,26,tone,165);
      for(const x of [-20,20]){
        timber(L,x-8,-14,16,28,tone,211);
        strap(L,line([x-7,6],[x+7,6]),3,darkIron[i],222);
        wood(L,oval(x,-6,7.6,8.3),x-8,-15,16,18,tone,{top:227,ink:1.5,knots:0});
        for(const r of [2.9,5.4]) ink(L,oval(x,-6,r,r*.9),.7,'#453129ad',mat(216,20));
        stud(L,x,8,1.8);
      }
    }]],'Set along the near edge of a pier and combine with a separate line.');

  define('maritime','hempCoil','Hemp coil',
    'Laid rope with an irregular spiral, crossed lead and a frayed end.',
    ['light hemp','tarred line','salt-bleached'],
    [['coil',[84,66],'static',(L,i) => {
      const tone=['#b49b69','#796854','#c6bea1'][i];
      const pts=[];
      for(let j=0;j<=119;j++){
        const a=j*.196,r=rr(-.27,.27)+4.5+j*.204;
        pts.push([Math.cos(a)*r,Math.sin(a)*r*.68]);
      }
      rope(L,pts,3.65,tone);
      const end=pts.at(-1);
      rope(L,[end,[end[0]+1,end[1]-7],[20,1],[32,8],[34,14]],3.4,tone);
      for(let j=0;j<5;j++) ink(L,line([33,13],[32+j,18+rr(-1,2)]),.66,tone,mat(155,12));
    }]],'A loose coil under one square. Rotate its tail toward a cleat or bitt.');

  define('maritime','shipHelm','Ship helm',
    'A chamfered timber stand and a detachable wheel with turned spokes.',finish,
    [['stand',[60,64],'static',(L,i) => {
      const tone=oak[[2,1,0][i]];
      timber(L,-24,-23,48,46,tone,172);
      timber(L,-16,-17,32,34,tone,197);
      for(const x of [-19,19]) for(const y of [-18,18]) stud(L,x,y,2);
    }],['wheel',[92,92],'rotate',(L,i) => {
      const tone=oak[[2,1,0][i]];
      for(let j=0;j<8;j++) at(L,0,0,()=>{
        timber(L,-2.5,-39,5,32,tone,220);
        timber(L,-3.2,-40,6.4,10,tone,228);
        stud(L,0,-30,1.5);
      },j*TAU/8);
      ink(L,circle(0,0,29),8,'#21151c',mat(173));
      ink(L,circle(0,0,29),5.7,rgb(tone,1.24),mat(219,45));
      ink(L,circle(0,0,31),.95,'#e5c197aa',mat(225,50));
      strap(L,circle(0,0,6),3,darkIron[i],237);
      stud(L,0,0,3.8);
    }]],'Wheel rotates around the exact centre of the stand.');

  define('maritime','stockAnchor','Stock anchor',
    'Forged shank and flukes with a pinned timber stock and loose shackle.',
    ['black iron','rust flecked','salt worn'],
    [['body',[92,104],'static',(L,i) => {
      const tone=darkIron[i];
      strap(L,oval(0,-37,7,7),3,tone,215);
      strap(L,line([0,-31],[0,27]),6.2,tone,198);
      timber(L,-25,-25,50,8,oak[i],199);
      for(const x of [-20,20]){
        strap(L,line([x,-25],[x,-17]),1.8,tone,207);
        stud(L,x,-20,1.4);
      }
      const crown=new Path2D();crown.moveTo(-28,13);crown.quadraticCurveTo(-19,36,0,29);crown.quadraticCurveTo(19,36,28,13);
      strap(L,crown,5.5,tone,199);
      for(const s of [-1,1]) {
        const p=poly([[32*s,7],[20*s,14],[28*s,24],[34*s,20]]);
        stone(L,p,20*s-14,7,34,19,tone,{top:207,ink:1.4,shine:156});
      }
    }]],'Store flat on the deck or orient the shackle end toward a hawsehole.');
  define('maritime','fishingNet','Weighted fishing net',
    'Hand-tied mesh with cork floats and small stone sinkers.',
    ['fresh hemp','tarred mesh','repaired mesh'],
    [['net',[133,88],'static',(L,i)=>{
      const hue=['#a99469','#837564','#b9ab87'][i];
      const rows=Array.from({length:8},(_,y)=>Array.from({length:13},(_,x)=>{
        const u=x/12,v=y/7;
        return [-54+x*9+Math.sin(v*3.1+u*5.2)*5+rr(-1.1,1.1),
          (v-.5)*(43+u*19)+Math.sin(u*4.6)*7+rr(-1,1)];
      }));
      for(let y=0;y<7;y++) for(let x=0;x<13;x++){
        for(const next of [x-1,x+1]){
          if(next<0||next>12) continue;
          const p=line(rows[y][x],rows[y+1][next]);
          const patch=i===2&&x>=6&&x<=9&&y>=3&&y<=5;
          ink(L,p,1.65,'#30232b',mat(145));
          ink(L,p,.86,patch?'#d1a26d':hue,mat(169,11));
        }
        if(x%2===y%2) fill(L,circle(...rows[y][x],.85),hue,mat(176,12));
      }
      rope(L,rows[0],2.6,hue);
      rope(L,rows[7],2,hue);
      for(let x=0;x<13;x+=3){
        const [cx,cy]=rows[0][x];
        timber(L,cx-3,cy-2.4,6,4.8,[159,107,65],191);
        ink(L,line([cx,cy-2],[cx,cy+2]),.8,'#59442e',mat(166));
      }
      for(let x=1;x<13;x+=3){
        const [cx,cy]=rows[7][x];
        fill(L,oval(cx,cy+1,2.4,2,.25),'#99928b',mat(181,38));
        ink(L,oval(cx,cy+1,2.4,2,.25),.9,'#332932',mat(164));
      }
    }]],
    'Drape across planks or spread beside a mooring. Transparent mesh leaves the ground visible.');
})();

PROPS.raft=L=>{const w=150,h=96,b=box(-w/2,-h/2,w,h,6);dropShadow(L,b,16);
 for(let i=0;i<6;i++){const q=[-w/2,-h/2+i*h/6,w,h/6-1.2];wood(L,slab(...q,.8,3),...q,pick(TONE.wood),{top:192,knots:1})}
 for(const x of[-w*.36,0,w*.36]){fill(L,box(x-5,-h/2-4,10,h+8,3),'#6b5238',mat(200));for(let k=-2;k<=2;k++)ink(L,line([x-6,k*h/5],[x+6,k*h/5+3]),1.4,'#c8b088',mat(205))}
 const pole=line([-w/2-10,h/2+16],[w/2+40,h/2+4]);dropShadow(L,pole,8);L.a.lineCap='round';ink(L,pole,7,'#4a3a2c',mat(196));ink(L,pole,4.5,'#8a6c4c',mat(204))};
reusableProp("raft",{n:3,box:[230,150]});

PROPS.brokenRowboat=L=>{const hull=smooth([[-86,0],[-70,-24],[-10,-34],[60,-26],[92,0],[60,26],[-10,34],[-70,24]]);
 dropShadow(L,hull,18);wood(L,hull,-92,-34,184,68,[110,84,62],{top:196,ink:3,knots:2});
 const inner=smooth([[-72,0],[-58,-16],[-6,-24],[52,-18],[76,0],[52,18],[-6,24],[-58,16]]);fill(L,inner,'#3a2a20',mat(150));
 clipTo(L,inner,()=>{fill(L,smooth([[-20,-4],[20,-20],[60,-10],[70,8],[30,22],[-10,18]]),'rgba(30,90,100,.75)',mat(60,220));for(let i=-50;i<60;i+=26)ink(L,line([i,-24],[i+2,24]),4,'#5a4430',mat(170))});
 fill(L,smooth([[8,-34],[24,-38],[34,-30],[28,-22],[14,-24]]),'#120c08',mat(40));for(const[a,b]of[[[10,-30],[0,-46]],[[26,-32],[34,-48]],[[30,-26],[46,-40]]])ink(L,line(a,b),3,'#6e5440',mat(190));
 const oar=line([-40,46],[70,58]);L.a.lineCap='round';ink(L,oar,5,'#5a4632',mat(190));fill(L,box(56,50,30,14,6),'#6e5640',mat(192))};
reusableProp("brokenRowboat",{n:3,box:[220,130]});

/* Seaworthy / astral sailing vessel: planked hull, deck, aft cabin, twin masts with sails and bow lantern */
PROPS.astralVessel = (L, o = {}) => {
 const hulls = { oak: [110, 76, 50], darkwood: [76, 54, 42], cedar: [124, 78, 56] };
 const sails = { silver: [232, 232, 244], cream: [236, 226, 204], dusk: [188, 186, 214] };
 const c = hulls[o.hull || 'oak'] || hulls.oak;
 const sail = sails[o.sail || 'silver'] || sails.silver;
 const hull = smooth([[-170, -6], [-160, -40], [-80, -56], [60, -54], [130, -36], [176, 0], [130, 36], [60, 54], [-80, 56], [-160, 40], [-170, 6]]);
 dropShadow(L, hull, 18);
 wood(L, hull, -176, -56, 352, 112, c, { top: 186, ink: 3.2 });
 const deck = smooth([[-150, -4], [-142, -34], [-70, -44], [56, -42], [118, -26], [150, 0], [118, 26], [56, 42], [-70, 44], [-142, 34], [-150, 4]]);
 fill(L, deck, rgb([150, 112, 74]), mat(196, 30));
 clipTo(L, deck, () => {
  for (let y = -44; y < 46; y += 9) ink(L, line([-160, y], [160, y]), 1.2, '#3a2414a0', mat(190));
  for (let i = 0; i < 40; i++) {
   const y = -40 + (R() * 9 | 0) * 9, x = rr(-150, 140);
   ink(L, line([x, y], [x, y + 9]), 1, '#3a241490', mat(190));
  }
 });
 ink(L, deck, 2.2);
 iron(L, hull, 3, 220);
 const cabin = slab(-138, -26, 52, 52, 1, 5);
 dropShadow(L, cabin, 8);
 wood(L, cabin, -138, -26, 52, 52, [96, 66, 44], { top: 214, ink: 2.4 });
 for (const x of [-96, 20]) fill(L, box(x, -6, 12, 12, 2), '#2a1a10', mat(170));
 fill(L, circle(150, 0, 9), rgb([196, 240, 255]), mat(244, 255, 255));
 ink(L, circle(150, 0, 9), 2);
 for (const mx of [-20, 70]) {
  const s = smooth([[mx - 18, -92], [mx + 6, -60], [mx + 12, 0], [mx + 6, 60], [mx - 18, 92], [mx - 6, 60], [mx - 2, 0], [mx - 6, -60]]);
  dropShadow(L, s, 10);
  fill(L, s, rgb(sail), mat(232, 90));
  clipTo(L, s, () => {
   for (let k = -80; k < 90; k += 16) ink(L, line([mx - 24, k], [mx + 20, k + 4]), 1, '#8a8aa070', mat(226));
  });
  ink(L, s, 2.2);
  ink(L, line([mx - 12, -96], [mx - 12, 96]), 3, '#4a321c', mat(240));
  fill(L, circle(mx - 4, 0, 7), '#5a3c22', mat(250));
  ink(L, circle(mx - 4, 0, 7), 1.8);
 }
 for (const [a, b] of [[[-160, -30], [-24, -88]], [[-160, 30], [-24, 88]], [[170, 0], [66, -88]], [[170, 0], [66, 88]]]) {
  ink(L, line(a, b), 1, '#2a1a10b0', mat(230));
 }
};
reusableProp('astralVessel', { n: 2, box: [410, 224], turn: TAU, shade: [14, 22] });
