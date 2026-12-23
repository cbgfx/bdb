/* The Mechanism Works: a diagnostic floor for the declarative mechanism contract.
   works [60,60,1800,600]: pool and sluice (west), lava channel, acid vat and magic basin (middle),
   lift shaft and chasm with ferry and bridge (east). vault [660,660,600,360] behind the portcullis at x 900-1020. */
fill(L,box(0,0,1920,1080),'#1c181b',mat(110,8));
flagstones(L,box(60,60,1800,600),{x:60,y:60,w:1800,h:600});
flagstones(L,box(660,660,600,360),{x:660,y:660,w:600,h:360,tone:[[92,84,96],[86,78,90],[98,90,102]]});
// basins: dry when their liquid is empty
pit(L,box(180,120,360,240,18),{color:'#3a3236',depth:30,rim:'#4a4044'});
pit(L,box(540,222,90,36,6),{color:'#2e282c',depth:24});           // feeder channel to the sluice
pit(L,box(720,90,80,330,10),{color:'#2a2022',depth:20,rim:'#5a3a2a'});   // lava channel
pit(L,circle(1000,240,82),{color:'#2c2a24',depth:24});              // acid vat
pit(L,circle(1200,240,72),{color:'#2a2a34',depth:24});              // magic basin
pit(L,poly([[930,470],[1060,450],[1110,520],[1040,600],[940,590]]),{color:'#2a2224',depth:20});   // blood pool (dry)
pit(L,box(1340,100,180,180,4),{color:'#08060a',depth:4});           // lift shaft
pit(L,box(1600,90,140,570),{color:'#050307',depth:2});               // chasm
