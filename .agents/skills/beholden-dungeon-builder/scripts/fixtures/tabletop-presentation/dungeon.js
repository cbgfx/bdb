// Acceptance map. A 2520 by 840 tiled gallery has a revealed hearth room and a concealed gate room.
// A stair below the gate leads to a 960 by 600 cistern. The lever state drives the demo gate.
const gallery=[0,0,2520,840],cistern=[0,0,960,600];
const terrain=(L,area)=>{
 flagstones(L,box(...area),{x:area[0],y:area[1],w:area[2],h:area[3]});
};
const gateX=1380,gateY=270;
function toggleGate(){
 S.open=!S.open;
 save();
}
Dungeon({
 id:'tabletop-presentation',title:'The Lantern Gate',stateVersion:1,
 floors:[
  {id:'gallery',name:'Lantern Gallery',size:[2520,840],fog:true,ambient:[.72,.67,.62],paint:L=>terrain(L,gallery)},
  {id:'cistern',name:'Cistern Level',size:[960,600],ambient:[.66,.69,.76],paint:L=>terrain(L,cistern)}
 ],
 rooms:[
  {id:'hearth',floor:'gallery',name:'Hearth Room',area:[0,0,900,840],revealed:true,state:()=>({}),paint(L){place(L,'hearth',390,270)},
   dmNotes:()=>'<p>The lever in the next room raises the gate.</p>'},
  {id:'gate',floor:'gallery',name:'Gate Room',area:[900,0,1620,840],state:()=>({open:false}),paint(L){stairs(L,1830,450)},
   enter(){anim.gate=S.open?1:0},
   animating(){return (anim.gate??0)!==(S.open?1:0)},
   update(t,dt){
    const before=anim.gate??0,target=S.open?1:0;
    if(before===target)return;
    const value=before+Math.sign(target-before)*Math.min(Math.abs(target-before),dt/1.5);
    anim.gate=value;
   },
   fx(){
    drawDemoGate(gateX,gateY,anim.gate??0);
   },
   hits:()=>[{id:'lever',name:'Gate Lever',x:gateX,y:gateY,w:180,h:96,click:toggleGate},
    {id:'stairs',name:'Cistern Stairs',x:1830,y:450,w:100,h:120,click:()=>goTo('vault')}],
   dmObjects:()=>[{id:'lever',name:'Gate Lever',x:gateX,y:gateY,status:S.open?'Raised':'Lowered',actions:[{cmd:'gate',label:'Toggle gate',primary:true}]}],
   commands:{gate:toggleGate}},
  {id:'vault',floor:'cistern',name:'Cistern',area:cistern,revealed:true,state:()=>({}),paint(L){stairs(L,480,420)},
   hits:()=>[{id:'stairs',name:'Gallery Stairs',x:480,y:420,w:100,h:120,click:()=>goTo('gate')}]}
 ]
});
function drawDemoGate(x,y,open){
 fx.save();
 fx.fillStyle='#211925';fx.fillRect(x-90,y-62,180,124);
 fx.strokeStyle='#be9460';fx.lineWidth=6;fx.strokeRect(x-90,y-62,180,124);
 fx.beginPath();fx.rect(x-87,y-59,174,118);fx.clip();
 fx.strokeStyle='#887980';fx.lineWidth=10;
 for(let i=-70;i<=70;i+=28){
  fx.beginPath();fx.moveTo(x+i,y-52-120*open);fx.lineTo(x+i,y+55-120*open);fx.stroke();
 }
 fx.fillStyle='#f0d6a1';fx.font='bold 18px Georgia';fx.textAlign='center';fx.fillText('Gate Lever',x,y+45);
 fx.restore();
}

