// 42-unit masonry on shared centre lines. Gaps are finished by the interactive leaves and gate guides.
const wall={tone:[[118,111,96],[94,92,84]],thick:42};
const lines=[
 [[408,720],[300,720],[300,180],[410,180]],
 [[490,180],[1140,180],[1140,780],[720,780],[720,720],[510,720]],
 [[720,180],[720,430]],[[720,543],[720,720]],
 [[960,180],[960,382]],[[960,498],[960,540],[1140,540]],
 [[720,600],[840,600]],[[960,600],[1140,600]]
];
// walls() paints to the left of its directed path. Move only the paint baseline
// half a wall to the right, keeping collision and openings on their centerlines.
const offset=(a,b)=>[-Math.sign(b[1]-a[1])*21,Math.sign(b[0]-a[0])*21];
for(const line of lines){
 occludeRun(line,false);
 const paintLine=line.map(([x,y],i)=>{
  const a=i?offset(line[i-1],line[i]):[0,0];
  const b=i<line.length-1?offset(line[i],line[i+1]):[0,0];
  return [x+a[0]+b[0],y+a[1]+b[1]];
 });
 walls(L,[paintLine],{...wall,occlude:false});
}
