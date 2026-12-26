(() => {
  const define = registerAssembly;
  const {ashlar, oval} = ConstructionBrush;

  define('surfaces','cosmatiPanel','Cosmati pavement',
    'A repeatable two-square panel of cut tesserae and porphyry medallions.',['lapis','malachite','porphyry'],
    [['tile',[120,120],'static',(L,i) => {
      const accent=[[66,104,130],[76,116,92],[141,78,84]][i];
      fill(L,box(-60,-60,120,120),'#2f292b',mat(121,12));
      for (const x of [-51,-17,17,51]) for (const y of [-51,-17,17,51]) {
        for(const [cx,cy] of [[x*.88,y*.88]]) {
          const r=Math.abs(x)+Math.abs(y)>69?10:15;
          const p=poly([[cx-r,cy],[cx,cy-r],[cx+r,cy],[cx,cy+r]]);
          stone(L,p,cx-r,cy-r,r*2,r*2,accent,{top:143,shine:86,ink:1.1,hatch:0});
        }
      }
      for(const x of [-36,0,36]) for(const y of [-36,0,36]) {
        const p=circle(x,y,x||y?9:16);
        stone(L,p,x-17,y-17,34,34,ashlar[0],{top:146,shine:100,ink:1.3,hatch:1});
        for(let j=0;j<8;j++){
          const a=j*TAU/8,r=x||y?5.5:10;
          fill(L,circle(x+Math.cos(a)*r,y+Math.sin(a)*r,1.45),rgb(accent,1.35),mat(148,102));
        }
      }
      for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]) at(L,0,0,()=>{
        for(let x=-57;x<56;x+=6) {
          const tint=x%4===-1?ashlar[0]:accent;
          fill(L,box(x,-58,5,4,.4),rgb(tint,rr(.88,1.17)),mat(138,65));
        }
        ink(L,line([-53,-52],[53,-52]),.9,'#ab967c',mat(141,58));
      },a);
    }]],'Repeat on 120-unit centres. The border forms a joint between adjacent panels.');

  define('surfaces','veinedMarble','Veined marble slabs',
    'Four polished slabs with branching veins and restrained chipped joints.',['ivory','green serpentine','black nero'],
    [['tile',[120,120],'static',(L,i) => {
      const tone=[[176,172,159],[108,143,121],[85,91,111]][i];
      fill(L,box(-60,-60,120,120),'#302932',mat(117,18));
      for(const x of [-60,0]) for(const y of [-60,0]){
        const p=slab(x+1.2,y+1.2,57.6,57.6,.65,1.8);
        stone(L,p,x,y,60,60,tone,{top:143,shine:168,ink:1.2,hatch:0});
        clipTo(L,p,()=>{
          for(let j=0;j<6;j++){
            const points=[];
            let yy=y+j*14-10;
            for(let xx=x-7;xx<x+71;xx+=6){
              yy+=rr(-5,5)-2.2;
              points.push([xx,yy]);
            }
            ink(L,line(...points),rr(2.3,5.4),i?'#c8d9c222':'#66647929');
            ink(L,line(...points),rr(.6,1.5),i?'#d3d8bd65':'#51495763',mat(139,140));
            const [a,b]=points[6];
            ink(L,line([a,b],[a+7,b+4],[a+13,b+4],[a+24,b+1]),.7,i?'#c5d3c358':'#66637858');
          }
        });
      }
    }]],'Repeat on 120-unit centres or mix finishes as inlay.');

  define('surfaces','looseGround','Loose ground',
    'Packed mineral ground with graded fragments, wet impressions or ripple crests.',['quarry gravel','sluice mud','drift sand'],
    [['tile',[120,120],'static',(L,i) => {
      const base=[[95,99,99],[82,69,55],[158,132,84]][i];
      fill(L,box(-60,-60,120,120),rgb(base),mat(126,i===1?60:10));
      function scatter(make) {
        const x=rr(-60,60),y=rr(-60,60);
        for (const dx of [-120,0,120]) for(const dy of [-120,0,120]){
          if(Math.abs(x+dx)<=79 && Math.abs(y+dy)<=79) at(L,x+dx,y+dy,make);
        }
      }
      for(let j=0;j<72;j++){
        const a=rr(2,18),b=rr(1,a*.7+1);
        const g=rr(.75,1.28);
        scatter(()=>{
          const wash=L.a.createRadialGradient(0,0,0,0,0,a);
          wash.addColorStop(0,rgb(base,g));
          wash.addColorStop(1,'transparent');
          fill(L,oval(0,0,a,b,.28),wash);
        });
      }
      for(let j=0;j<420;j++){
        const r=j<40?rr(1.7,5):rr(.35,1.65),t=rgb(base,rr(.59,1.55));
        const fleck=poly([[-r,0],[-r*.45,-r*.75],[r*.5,-r*.62],[r,r*.17],[0,r*.65]]);
        scatter(()=>{
          if(i===0) {
            fill(L,fleck,t,mat(132+r*3,18));
            if(r>2.4) ink(L,line([-r*.8,-.15],[-r*.4,-r*.52],[r*.4,-r*.47]),.65,'#dedac26b');
          } else if(i===1 || j>67) {
            fill(L,oval(0,0,r*1.3,r*.42,.15),t,mat(127,i===1?85:6));
          } else {
            const p=new Path2D();p.moveTo(-r*2,2);p.quadraticCurveTo(0,-3,r*2,0);
            ink(L,p,.65,'#fbe3a269',mat(134,16));
          }
        });
      }
    }]],'Repeat on 120-unit centres. Features crossing the tile boundary wrap to the opposite edge.');
})();
